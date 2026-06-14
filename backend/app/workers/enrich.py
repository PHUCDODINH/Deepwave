"""Citation enrichment via the Semantic Scholar Graph API (free, no key required).

Enriches arXiv papers with authors, DOI, and citation counts. Non-paper items are
marked enriched (nothing to fetch) so they aren't retried.
"""
from __future__ import annotations

import logging
import re
import time

import httpx
from sqlalchemy import select

from app.core.config import settings
from app.models.models import ContentItem
from app.workers.celery_app import celery_app
from app.workers.db import session_scope

logger = logging.getLogger(__name__)

S2_URL = "https://api.semanticscholar.org/graph/v1/paper/arXiv:{arxiv_id}"
S2_FIELDS = "title,authors,citationCount,influentialCitationCount,externalIds"
_ARXIV_RE = re.compile(r"arxiv\.org/abs/([0-9]+\.[0-9]+)")


def _arxiv_id(url: str) -> str | None:
    m = _ARXIV_RE.search(url or "")
    return m.group(1) if m else None


# Status returned by _enrich_one so the caller knows whether to mark the item done.
OK, NOT_FOUND, RETRY = "ok", "not_found", "retry"


def _enrich_one(item: ContentItem) -> str:
    arxiv_id = _arxiv_id(item.url) if item.source == "arxiv" else None
    if not arxiv_id:
        return NOT_FOUND  # nothing to fetch; don't keep retrying
    headers = {"User-Agent": "DeepWave/0.1"}
    if settings.SEMANTIC_SCHOLAR_API_KEY:
        headers["x-api-key"] = settings.SEMANTIC_SCHOLAR_API_KEY
    try:
        resp = httpx.get(
            S2_URL.format(arxiv_id=arxiv_id),
            params={"fields": S2_FIELDS},
            timeout=20,
            headers=headers,
        )
        if resp.status_code == 404:
            return NOT_FOUND
        if resp.status_code == 429:
            return RETRY  # rate limited — leave unenriched so a later run picks it up
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:  # noqa: BLE001
        logger.warning("Semantic Scholar enrich failed for %s: %s", arxiv_id, exc)
        return RETRY

    item.authors = [a.get("name") for a in data.get("authors", []) if a.get("name")][:25]
    item.citation_count = data.get("citationCount")
    item.influential_citation_count = data.get("influentialCitationCount")
    ext = data.get("externalIds") or {}
    if ext.get("DOI"):
        item.doi = ext["DOI"]
    return OK


@celery_app.task(name="app.workers.enrich.enrich_pending")
def enrich_pending(limit: int = 50, delay: float = 1.1) -> dict[str, int]:
    """Enrich unenriched items. Polite delay keeps us under S2's anonymous rate limit.

    Items are marked enriched on success or a definitive 404; transient failures
    (429 / network) are left unenriched so a later run retries them.
    """
    enriched = retried = 0
    with session_scope() as db:
        rows = db.execute(
            select(ContentItem)
            .where(ContentItem.enriched.is_(False))
            .order_by(ContentItem.ingested_at.desc())
            .limit(limit)
        ).scalars().all()
        for item in rows:
            status = _enrich_one(item)
            if status == RETRY:
                retried += 1
                continue
            if status == OK:
                enriched += 1
            item.enriched = True
            time.sleep(delay)
    logger.info("Enriched %d items, %d deferred (rate limit)", enriched, retried)
    return {"enriched": enriched, "deferred": retried, "processed": len(rows)}
