"""Item summarization worker.

For each unsummarized item, generate a 3-sentence peer-to-peer summary:
  1. What it is
  2. Key finding or change
  3. Why it matters
Falls back to a trimmed abstract when no LLM is configured.
"""
from __future__ import annotations

import logging
import re

from sqlalchemy import select

from app.models.models import ContentItem
from app.workers.celery_app import celery_app
from app.workers.db import session_scope
from app.workers.llm import chat

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are an engineer summarizing technical content for a peer. Write exactly "
    "three sentences, plain and direct, no corporate tone, no hype. "
    "Sentence 1: what it is. Sentence 2: the key finding or change. "
    "Sentence 3: why it matters to a developer working in this space."
)


_TAG_RE = re.compile(r"<[^>]+>")
_WS_RE = re.compile(r"\s+")


def _strip_html(text: str) -> str:
    return _WS_RE.sub(" ", _TAG_RE.sub(" ", text)).strip()


def _fallback_summary(item: ContentItem) -> str:
    base = _strip_html(item.abstract or item.title or "").strip()
    if not base:
        return item.title
    # Trim to roughly three sentences worth of text.
    sentences = base.split(". ")
    return ". ".join(sentences[:3]).strip().rstrip(".") + "."


def summarize_item(item: ContentItem) -> str:
    user = f"Title: {item.title}\nSource: {item.source}\n\nContent:\n{(item.abstract or '')[:3000]}"
    result = chat(SYSTEM_PROMPT, user, max_tokens=220, temperature=0.4)
    return result or _fallback_summary(item)


@celery_app.task(name="app.workers.summarize.summarize_pending")
def summarize_pending(limit: int = 100) -> dict[str, int]:
    count = 0
    with session_scope() as db:
        rows = db.execute(
            select(ContentItem).where(ContentItem.summarized.is_(False)).limit(limit)
        ).scalars().all()
        for item in rows:
            item.summary = summarize_item(item)
            item.summarized = True
            count += 1
    logger.info("Summarized %d items", count)
    return {"summarized": count}
