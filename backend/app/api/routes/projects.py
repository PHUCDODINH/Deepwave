"""Project workspaces: a research project with its own semantic feed + saved library."""
from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.limits import limit_for
from app.db.session import get_db
from app.models.models import ContentItem, Project, SavedItem, User
from app.schemas.schemas import (
    ContentItemOut,
    DiscoverResult,
    NoteIn,
    ProjectIn,
    ProjectOut,
    ProjectUpdate,
    SaveItemIn,
    SavedItemOut,
)
from app.workers.llm import embed

router = APIRouter(prefix="/projects", tags=["projects"])


def _project_text(p: Project) -> str:
    return " ".join(filter(None, [p.title, p.description, " ".join(p.keywords or [])]))


async def _embed_project(project: Project) -> None:
    vec = await run_in_threadpool(embed, _project_text(project))
    if vec is not None:
        project.embedding = vec


async def _get_owned_project(db: AsyncSession, project_id: uuid.UUID, user: User) -> Project:
    project = await db.get(Project, project_id)
    if not project or project.user_id != user.id:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


async def _to_out(db: AsyncSession, project: Project) -> ProjectOut:
    count = await db.scalar(
        select(func.count()).select_from(SavedItem).where(SavedItem.project_id == project.id)
    )
    out = ProjectOut.model_validate(project)
    out.saved_count = count or 0
    return out


@router.get("", response_model=list[ProjectOut])
async def list_projects(
    current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    rows = await db.execute(
        select(Project).where(Project.user_id == current_user.id).order_by(Project.updated_at.desc())
    )
    return [await _to_out(db, p) for p in rows.scalars().all()]


@router.post("", response_model=ProjectOut, status_code=201)
async def create_project(
    body: ProjectIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    cap = limit_for(current_user.subscription_tier, "projects")
    if cap is not None:
        existing = await db.scalar(
            select(func.count()).select_from(Project).where(Project.user_id == current_user.id)
        )
        if (existing or 0) >= cap:
            raise HTTPException(
                status_code=402,
                detail={
                    "error": "quota_exceeded", "action": "projects", "limit": cap,
                    "tier": current_user.subscription_tier,
                    "message": f"Your {current_user.subscription_tier} plan allows {cap} project(s). Upgrade to Pro for unlimited.",
                },
            )

    project = Project(
        user_id=current_user.id,
        title=body.title,
        description=body.description,
        keywords=body.keywords,
    )
    await _embed_project(project)
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return await _to_out(db, project)


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: uuid.UUID,
    body: ProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = await _get_owned_project(db, project_id, current_user)
    changed = False
    if body.title is not None:
        project.title = body.title
        changed = True
    if body.description is not None:
        project.description = body.description
        changed = True
    if body.keywords is not None:
        project.keywords = body.keywords
        changed = True
    if changed:
        await _embed_project(project)
    await db.commit()
    await db.refresh(project)
    return await _to_out(db, project)


@router.delete("/{project_id}", status_code=204)
async def delete_project(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    project = await _get_owned_project(db, project_id, current_user)
    await db.delete(project)
    await db.commit()


@router.get("/{project_id}/feed", response_model=DiscoverResult)
async def project_feed(
    project_id: uuid.UUID,
    limit: int = Query(20, ge=1, le=100),
    days: int = Query(60, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Items most relevant to this project, by embedding similarity to its description."""
    project = await _get_owned_project(db, project_id, current_user)
    if project.embedding is None:
        raise HTTPException(status_code=503, detail="Project not embedded (add a description / set OpenAI key)")

    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    dist = ContentItem.embedding.cosine_distance(project.embedding)
    rows = await db.execute(
        select(ContentItem, dist.label("dist"))
        .where(
            ContentItem.embedding.isnot(None),
            (ContentItem.published_at.is_(None)) | (ContentItem.published_at >= cutoff),
        )
        .order_by(dist)
        .limit(limit)
    )
    items = []
    for it, d in rows.all():
        out = ContentItemOut.model_validate(it)
        out.similarity = round(1.0 - d, 4)
        items.append(out)
    return DiscoverResult(items=items, total=len(items))


# ── Saved library ──────────────────────────────────────────────────────────────

@router.get("/{project_id}/saved", response_model=list[SavedItemOut])
async def list_saved(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned_project(db, project_id, current_user)
    rows = await db.execute(
        select(SavedItem)
        .where(SavedItem.project_id == project_id)
        .options(selectinload(SavedItem.item))
        .order_by(SavedItem.saved_at.desc())
    )
    return rows.scalars().all()


@router.post("/{project_id}/saved", response_model=SavedItemOut, status_code=201)
async def save_item(
    project_id: uuid.UUID,
    body: SaveItemIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned_project(db, project_id, current_user)
    item = await db.get(ContentItem, body.item_id)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    existing = await db.scalar(
        select(SavedItem).where(
            SavedItem.project_id == project_id, SavedItem.item_id == body.item_id
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="Item already saved to this project")

    saved = SavedItem(project_id=project_id, item_id=body.item_id, notes=body.notes)
    db.add(saved)
    await db.commit()
    saved = await db.scalar(
        select(SavedItem).where(SavedItem.id == saved.id).options(selectinload(SavedItem.item))
    )
    return saved


@router.patch("/{project_id}/saved/{saved_id}", response_model=SavedItemOut)
async def update_note(
    project_id: uuid.UUID,
    saved_id: uuid.UUID,
    body: NoteIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned_project(db, project_id, current_user)
    saved = await db.scalar(
        select(SavedItem)
        .where(SavedItem.id == saved_id, SavedItem.project_id == project_id)
        .options(selectinload(SavedItem.item))
    )
    if not saved:
        raise HTTPException(status_code=404, detail="Saved item not found")
    saved.notes = body.notes
    await db.commit()
    await db.refresh(saved)
    return saved


@router.delete("/{project_id}/saved/{saved_id}", status_code=204)
async def unsave_item(
    project_id: uuid.UUID,
    saved_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _get_owned_project(db, project_id, current_user)
    saved = await db.scalar(
        select(SavedItem).where(SavedItem.id == saved_id, SavedItem.project_id == project_id)
    )
    if not saved:
        raise HTTPException(status_code=404, detail="Saved item not found")
    await db.delete(saved)
    await db.commit()
