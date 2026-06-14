import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.models import User, WeeklyDigest
from app.schemas.schemas import DigestOut

router = APIRouter(prefix="/digests", tags=["digests"])


@router.get("", response_model=list[DigestOut])
async def list_digests(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WeeklyDigest)
        .where(WeeklyDigest.user_id == current_user.id)
        .order_by(WeeklyDigest.week_of.desc())
    )
    return result.scalars().all()


@router.get("/{digest_id}", response_model=DigestOut)
async def get_digest(
    digest_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(WeeklyDigest).where(
            WeeklyDigest.id == digest_id,
            WeeklyDigest.user_id == current_user.id,
        )
    )
    digest = result.scalar_one_or_none()
    if not digest:
        raise HTTPException(status_code=404, detail="Digest not found")
    return digest
