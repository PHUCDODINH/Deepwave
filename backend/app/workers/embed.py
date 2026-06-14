"""Embedding worker — persist vector embeddings on content_items.

Runs after summarization so the embedding captures the clean summary. Stored
embeddings power semantic discovery and per-project relevance via pgvector.
"""
from __future__ import annotations

import logging

from sqlalchemy import select

from app.models.models import ContentItem
from app.workers.celery_app import celery_app
from app.workers.db import session_scope
from app.workers.llm import embed, has_embeddings

logger = logging.getLogger(__name__)


def item_embed_text(item: ContentItem) -> str:
    parts = [item.title, item.summary or item.abstract or "", " ".join(item.tags or [])]
    return " ".join(p for p in parts if p)[:8000]


@celery_app.task(name="app.workers.embed.embed_pending")
def embed_pending(limit: int = 200) -> dict[str, int]:
    if not has_embeddings():
        logger.info("No OpenAI key — skipping embedding")
        return {"embedded": 0, "skipped": "no key"}

    count = 0
    with session_scope() as db:
        rows = db.execute(
            select(ContentItem).where(ContentItem.embedding.is_(None)).limit(limit)
        ).scalars().all()
        for item in rows:
            vec = embed(item_embed_text(item))
            if vec is not None:
                item.embedding = vec
                count += 1
    logger.info("Embedded %d items", count)
    return {"embedded": count}
