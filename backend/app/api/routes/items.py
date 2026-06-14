"""Item-centric researcher endpoints: semantic discovery, citation export, assistant."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import PlainTextResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.api.quota import assert_quota, record_usage
from app.core.limits import ASSISTANT, DISCOVER
from app.db.session import get_db
from app.models.models import ContentItem, Project, User
from app.schemas.schemas import (
    AskIn,
    AskOut,
    ContentItemOut,
    DiscoverIn,
    DiscoverResult,
    ExtractOut,
    RelateIn,
    RelateOut,
)
from app.workers.llm import chat, embed

router = APIRouter(prefix="/items", tags=["items"])


def _item_out(item: ContentItem, similarity: float | None = None) -> ContentItemOut:
    out = ContentItemOut.model_validate(item)
    if similarity is not None:
        out.similarity = round(similarity, 4)
    return out


# ── Semantic discovery ─────────────────────────────────────────────────────────

@router.get("/{item_id}/similar", response_model=DiscoverResult)
async def similar_items(
    item_id: uuid.UUID,
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(ContentItem, item_id)
    if not item or item.embedding is None:
        raise HTTPException(status_code=404, detail="Item not found or not yet embedded")

    dist = ContentItem.embedding.cosine_distance(item.embedding)
    rows = await db.execute(
        select(ContentItem, dist.label("dist"))
        .where(ContentItem.id != item_id, ContentItem.embedding.isnot(None))
        .order_by(dist)
        .limit(limit)
    )
    items = [_item_out(it, 1.0 - d) for it, d in rows.all()]
    return DiscoverResult(items=items, total=len(items))


@router.post("/discover", response_model=DiscoverResult)
async def discover(
    body: DiscoverIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Paste a draft abstract / idea → nearest recent papers by meaning."""
    await assert_quota(db, current_user, DISCOVER)
    vec = await run_in_threadpool(embed, body.text)
    if vec is None:
        raise HTTPException(status_code=503, detail="Embeddings unavailable (no LLM key)")
    await record_usage(db, current_user, DISCOVER)

    cutoff = datetime.now(timezone.utc) - timedelta(days=body.days)
    dist = ContentItem.embedding.cosine_distance(vec)
    rows = await db.execute(
        select(ContentItem, dist.label("dist"))
        .where(
            ContentItem.embedding.isnot(None),
            (ContentItem.published_at.is_(None)) | (ContentItem.published_at >= cutoff),
        )
        .order_by(dist)
        .limit(body.limit)
    )
    items = [_item_out(it, 1.0 - d) for it, d in rows.all()]
    return DiscoverResult(items=items, total=len(items))


# ── Citation export ────────────────────────────────────────────────────────────

def _citekey(item: ContentItem) -> str:
    first = (item.authors[0].split()[-1].lower() if item.authors else item.source)
    year = item.published_at.year if item.published_at else "n.d."
    return f"{first}{year}"


def _bibtex(item: ContentItem) -> str:
    authors = " and ".join(item.authors) if item.authors else ""
    year = item.published_at.year if item.published_at else ""
    fields = [f"  title = {{{item.title}}}"]
    if authors:
        fields.append(f"  author = {{{authors}}}")
    if year:
        fields.append(f"  year = {{{year}}}")
    if item.doi:
        fields.append(f"  doi = {{{item.doi}}}")
    fields.append(f"  url = {{{item.url}}}")
    entry_type = "article" if item.content_type == "paper" else "misc"
    return f"@{entry_type}{{{_citekey(item)},\n" + ",\n".join(fields) + "\n}\n"


def _ris(item: ContentItem) -> str:
    ty = "JOUR" if item.content_type == "paper" else "ELEC"
    lines = [f"TY  - {ty}", f"TI  - {item.title}"]
    for a in item.authors or []:
        lines.append(f"AU  - {a}")
    if item.published_at:
        lines.append(f"PY  - {item.published_at.year}")
    if item.doi:
        lines.append(f"DO  - {item.doi}")
    lines.append(f"UR  - {item.url}")
    lines.append("ER  - ")
    return "\n".join(lines) + "\n"


@router.get("/{item_id}/cite", response_class=PlainTextResponse)
async def cite(
    item_id: uuid.UUID,
    format: str = Query("bibtex", pattern="^(bibtex|ris)$"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(ContentItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return _bibtex(item) if format == "bibtex" else _ris(item)


# ── Paper assistant (GPT) ──────────────────────────────────────────────────────

def _paper_context(item: ContentItem) -> str:
    return (
        f"Title: {item.title}\n"
        f"Authors: {', '.join(item.authors) if item.authors else 'unknown'}\n"
        f"Source: {item.source}\n\n"
        f"Abstract/Content:\n{(item.abstract or item.summary or '')[:6000]}"
    )


@router.post("/{item_id}/ask", response_model=AskOut)
async def ask_paper(
    item_id: uuid.UUID,
    body: AskIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(ContentItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    await assert_quota(db, current_user, ASSISTANT)

    system = (
        "You are a research assistant. Answer the user's question about the paper "
        "using ONLY the provided abstract/content. If the answer isn't in the text, "
        "say so plainly. Be concise and technical."
    )
    user = f"{_paper_context(item)}\n\nQuestion: {body.question}"
    answer = await run_in_threadpool(chat, system, user, 500, 0.3)
    if answer is None:
        raise HTTPException(status_code=503, detail="Assistant unavailable (no LLM key)")
    await record_usage(db, current_user, ASSISTANT)
    return AskOut(answer=answer)


@router.post("/{item_id}/extract", response_model=ExtractOut)
async def extract_paper(
    item_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(ContentItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # Cached extraction is global (deterministic per paper) — serve free, no quota.
    if item.extracted:
        return ExtractOut(**item.extracted)

    await assert_quota(db, current_user, ASSISTANT)
    system = (
        "Extract structured info from the paper text. Respond with ONLY valid JSON "
        'matching: {"contributions": [str], "method": str, "datasets": [str], '
        '"limitations": [str]}. Use [] or "" when not stated. No prose, no code fences.'
    )
    raw = await run_in_threadpool(chat, system, _paper_context(item), 600, 0.2)
    if raw is None:
        raise HTTPException(status_code=503, detail="Assistant unavailable (no LLM key)")
    try:
        data = json.loads(raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip())
        result = ExtractOut(
            contributions=data.get("contributions", []) or [],
            method=data.get("method", "") or "",
            datasets=data.get("datasets", []) or [],
            limitations=data.get("limitations", []) or [],
        )
    except (json.JSONDecodeError, AttributeError):
        raise HTTPException(status_code=502, detail="Could not parse model output")

    item.extracted = result.model_dump()
    await record_usage(db, current_user, ASSISTANT)  # commits
    return result


@router.post("/{item_id}/relate", response_model=RelateOut)
async def relate_to_project(
    item_id: uuid.UUID,
    body: RelateIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    item = await db.get(ContentItem, item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    project = await db.get(Project, body.project_id)
    if not project or project.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    await assert_quota(db, current_user, ASSISTANT)

    system = (
        "You advise a researcher on how a paper relates to their current project. "
        "In 2-4 sentences, explain whether and how this paper is relevant — methods to "
        "borrow, results that matter, or why it can be skipped. Be direct and specific."
    )
    user = (
        f"My project: {project.title}\n{project.description}\n\n"
        f"Paper:\n{_paper_context(item)}"
    )
    answer = await run_in_threadpool(chat, system, user, 350, 0.4)
    if answer is None:
        raise HTTPException(status_code=503, detail="Assistant unavailable (no LLM key)")
    await record_usage(db, current_user, ASSISTANT)
    return RelateOut(relevance=answer)
