"""Scoring worker.

For each active user's domain profile, score content items by relevance and write
user_item_scores rows. Relevance = keyword overlap (always) blended with embedding
similarity (when an LLM key is configured). Noise filters penalize matches.
"""
from __future__ import annotations

import logging
import math
import re
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.models.models import ContentItem, DomainProfile, UserItemScore
from app.workers.celery_app import celery_app
from app.workers.db import session_scope
from app.workers.llm import embed, has_embeddings

logger = logging.getLogger(__name__)

# Only score reasonably fresh content; older items stay searchable but aren't rescored.
SCORE_WINDOW_DAYS = 21
_WORD_RE = re.compile(r"[a-z0-9][a-z0-9\-\+\.#]*")


def _tokens(text: str) -> set[str]:
    return set(_WORD_RE.findall((text or "").lower()))


def _item_text(item: ContentItem) -> str:
    return " ".join(
        filter(None, [item.title, item.abstract, item.summary, " ".join(item.tags or [])])
    )


def _profile_terms(profile: DomainProfile) -> set[str]:
    terms: set[str] = set()
    terms |= _tokens(profile.focus_area)
    for kw in profile.keywords or []:
        terms |= _tokens(kw)
    return terms


def _keyword_score(profile_terms: set[str], item_tokens: set[str]) -> float:
    if not profile_terms:
        return 0.0
    overlap = profile_terms & item_tokens
    # Saturating overlap: a handful of strong matches is enough for high relevance.
    return 1.0 - math.exp(-len(overlap) / 2.0)


def _noise_penalty(noise_filters: list[str], item_text_lower: str) -> float:
    for nf in noise_filters or []:
        nf = nf.strip().lower()
        if nf and nf in item_text_lower:
            return 0.4  # multiplicative penalty
    return 1.0


def _cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        return 0.0
    return dot / (na * nb)


@celery_app.task(name="app.workers.score.score_all_users")
def score_all_users() -> dict[str, int]:
    cutoff = datetime.now(timezone.utc) - timedelta(days=SCORE_WINDOW_DAYS)
    use_embeddings = has_embeddings()
    item_embed_cache: dict[str, list[float] | None] = {}
    new_scores = 0

    with session_scope() as db:
        profiles = db.execute(select(DomainProfile)).scalars().all()
        if not profiles:
            return {"profiles": 0, "scores": 0}

        items = db.execute(
            select(ContentItem).where(
                (ContentItem.published_at.is_(None))
                | (ContentItem.published_at >= cutoff)
            )
        ).scalars().all()

        for profile in profiles:
            p_terms = _profile_terms(profile)
            p_embed = embed(profile.focus_area + " " + " ".join(profile.keywords or [])) if use_embeddings else None

            for item in items:
                exists = db.execute(
                    select(UserItemScore.id).where(
                        UserItemScore.user_id == profile.user_id,
                        UserItemScore.item_id == item.id,
                    )
                ).scalar_one_or_none()
                if exists:
                    continue

                text = _item_text(item)
                kw = _keyword_score(p_terms, _tokens(text))

                sim = 0.0
                # Prefer the stored item embedding; fall back to computing one.
                i_embed = item.embedding if item.embedding is not None else None
                if use_embeddings and p_embed is not None:
                    if i_embed is None:
                        key = str(item.id)
                        if key not in item_embed_cache:
                            item_embed_cache[key] = embed(text)
                        i_embed = item_embed_cache[key]
                    if i_embed is not None:
                        sim = max(0.0, _cosine(p_embed, list(i_embed)))
                    score = 0.45 * kw + 0.55 * sim
                else:
                    score = kw

                score *= _noise_penalty(profile.noise_filters, text.lower())

                db.add(
                    UserItemScore(
                        user_id=profile.user_id,
                        item_id=item.id,
                        relevance_score=round(score, 4),
                    )
                )
                new_scores += 1

    logger.info("Scored %d new (user, item) pairs across %d profiles", new_scores, len(profiles))
    return {"profiles": len(profiles), "scores": new_scores}
