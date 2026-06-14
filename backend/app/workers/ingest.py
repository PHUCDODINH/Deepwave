"""Content ingestion: fetch from public sources, dedupe by URL, store items.

Intentionally boring and reliable — RSS feeds + public REST APIs only, no
autonomous browsing. Each fetcher returns a list of normalized dicts; the
ingest task upserts them into content_items, skipping URLs already seen.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from time import mktime
from typing import Any

import feedparser
import httpx
from sqlalchemy import select

from app.models.models import ContentItem
from app.workers.celery_app import celery_app
from app.workers.db import session_scope

logger = logging.getLogger(__name__)

USER_AGENT = "DeepWave/0.1 (+https://deepwave.app)"

# Default sources. These are deliberately AI/ML + systems leaning to match the
# initial target niche; expand per-deployment as needed.
ARXIV_CATEGORIES = ["cs.AI", "cs.LG", "cs.CL", "cs.CR"]
GITHUB_REPOS = [
    "vllm-project/vllm",
    "ggml-org/llama.cpp",
    "huggingface/transformers",
    "pytorch/pytorch",
]
DEVTO_TAGS = ["ai", "machinelearning", "security", "rust"]
HN_MIN_POINTS = 50


def _struct_to_dt(struct_time) -> datetime | None:
    if not struct_time:
        return None
    try:
        return datetime.fromtimestamp(mktime(struct_time), tz=timezone.utc)
    except Exception:
        return None


def fetch_arxiv(max_results: int = 25) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    cats = "+OR+".join(f"cat:{c}" for c in ARXIV_CATEGORIES)
    url = (
        "http://export.arxiv.org/api/query"
        f"?search_query={cats}&sortBy=submittedDate&sortOrder=descending"
        f"&max_results={max_results}"
    )
    try:
        resp = httpx.get(url, timeout=30, headers={"User-Agent": USER_AGENT}, follow_redirects=True)
        resp.raise_for_status()
        feed = feedparser.parse(resp.text)
    except Exception as exc:  # noqa: BLE001
        logger.warning("arXiv fetch failed: %s", exc)
        return items

    for e in feed.entries:
        link = getattr(e, "link", None)
        if not link:
            continue
        items.append(
            {
                "title": e.title.strip().replace("\n", " "),
                "abstract": getattr(e, "summary", "").strip(),
                "url": link,
                "source": "arxiv",
                "content_type": "paper",
                "tags": [t.term for t in getattr(e, "tags", [])][:5],
                "authors": [a.get("name") for a in getattr(e, "authors", []) if a.get("name")][:25],
                "published_at": _struct_to_dt(getattr(e, "published_parsed", None)),
            }
        )
    return items


def fetch_github_releases() -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for repo in GITHUB_REPOS:
        url = f"https://github.com/{repo}/releases.atom"
        try:
            resp = httpx.get(url, timeout=30, headers={"User-Agent": USER_AGENT}, follow_redirects=True)
            resp.raise_for_status()
            feed = feedparser.parse(resp.text)
        except Exception as exc:  # noqa: BLE001
            logger.warning("GitHub releases fetch failed for %s: %s", repo, exc)
            continue
        for e in feed.entries[:5]:
            link = getattr(e, "link", None)
            if not link:
                continue
            items.append(
                {
                    "title": f"{repo}: {e.title.strip()}",
                    "abstract": getattr(e, "summary", "").strip()[:2000],
                    "url": link,
                    "source": "github",
                    "content_type": "release",
                    "tags": [repo],
                    "published_at": _struct_to_dt(getattr(e, "updated_parsed", None)),
                }
            )
    return items


def fetch_hackernews(max_results: int = 25) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    url = (
        "https://hn.algolia.com/api/v1/search"
        f"?tags=front_page&hitsPerPage={max_results}&numericFilters=points>{HN_MIN_POINTS}"
    )
    try:
        resp = httpx.get(url, timeout=30, headers={"User-Agent": USER_AGENT}, follow_redirects=True)
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Hacker News fetch failed: %s", exc)
        return items

    for hit in data.get("hits", []):
        link = hit.get("url") or f"https://news.ycombinator.com/item?id={hit.get('objectID')}"
        if not hit.get("title"):
            continue
        published = None
        if hit.get("created_at_i"):
            published = datetime.fromtimestamp(hit["created_at_i"], tz=timezone.utc)
        items.append(
            {
                "title": hit["title"].strip(),
                "abstract": (hit.get("story_text") or "").strip()[:2000] or None,
                "url": link,
                "source": "hackernews",
                "content_type": "discussion",
                "tags": hit.get("_tags", [])[:5],
                "published_at": published,
            }
        )
    return items


def fetch_devto() -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = []
    for tag in DEVTO_TAGS:
        url = f"https://dev.to/feed/tag/{tag}"
        try:
            resp = httpx.get(url, timeout=30, headers={"User-Agent": USER_AGENT}, follow_redirects=True)
            resp.raise_for_status()
            feed = feedparser.parse(resp.text)
        except Exception as exc:  # noqa: BLE001
            logger.warning("Dev.to fetch failed for tag %s: %s", tag, exc)
            continue
        for e in feed.entries[:8]:
            link = getattr(e, "link", None)
            if not link:
                continue
            items.append(
                {
                    "title": e.title.strip(),
                    "abstract": getattr(e, "summary", "").strip()[:2000],
                    "url": link,
                    "source": "devto",
                    "content_type": "post",
                    "tags": [tag],
                    "published_at": _struct_to_dt(getattr(e, "published_parsed", None)),
                }
            )
    return items


def fetch_all() -> list[dict[str, Any]]:
    collected: list[dict[str, Any]] = []
    for fetcher in (fetch_arxiv, fetch_github_releases, fetch_hackernews, fetch_devto):
        try:
            collected.extend(fetcher())
        except Exception as exc:  # noqa: BLE001
            logger.exception("Fetcher %s crashed: %s", fetcher.__name__, exc)
    return collected


@celery_app.task(name="app.workers.ingest.ingest_items")
def ingest_items() -> dict[str, int]:
    """Fetch from all sources and store new items, deduping by URL."""
    candidates = fetch_all()
    new_ids: list[str] = []

    with session_scope() as db:
        for c in candidates:
            url = c["url"]
            exists = db.execute(
                select(ContentItem.id).where(ContentItem.url == url)
            ).scalar_one_or_none()
            if exists:
                continue
            item = ContentItem(
                title=c["title"][:4000],
                abstract=c.get("abstract"),
                url=url[:2048],
                source=c["source"],
                content_type=c["content_type"],
                tags=c.get("tags") or [],
                authors=c.get("authors") or [],
                published_at=c.get("published_at"),
            )
            db.add(item)
            db.flush()
            new_ids.append(str(item.id))

    logger.info("Ingested %d new items (%d fetched)", len(new_ids), len(candidates))
    return {"fetched": len(candidates), "new": len(new_ids)}


@celery_app.task(name="app.workers.ingest.run_pipeline")
def run_pipeline() -> dict[str, Any]:
    """Full ingestion pipeline: ingest -> summarize -> embed -> score for all users."""
    from app.workers.embed import embed_pending
    from app.workers.enrich import enrich_pending
    from app.workers.score import score_all_users
    from app.workers.summarize import summarize_pending

    result = ingest_items()
    summarized = summarize_pending()
    embedded = embed_pending()
    enriched = enrich_pending()
    scored = score_all_users()
    return {
        "ingest": result,
        "summarized": summarized,
        "embedded": embedded,
        "enriched": enriched,
        "scored": scored,
    }
