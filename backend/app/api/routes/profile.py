from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.models import DomainProfile, User
from app.schemas.schemas import ProfileIn, ProfileOut

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileOut)
async def get_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DomainProfile).where(DomainProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found — complete onboarding first")
    return profile


@router.post("", response_model=ProfileOut, status_code=201)
async def create_or_update_profile(
    body: ProfileIn,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(DomainProfile).where(DomainProfile.user_id == current_user.id)
    )
    profile = result.scalar_one_or_none()

    if profile:
        profile.focus_area = body.focus_area
        profile.keywords = body.keywords
        profile.sources = body.sources
        profile.noise_filters = body.noise_filters
        profile.worthy_reads = body.worthy_reads
    else:
        profile = DomainProfile(
            user_id=current_user.id,
            focus_area=body.focus_area,
            keywords=body.keywords,
            sources=body.sources,
            noise_filters=body.noise_filters,
            worthy_reads=body.worthy_reads,
        )
        db.add(profile)

    await db.commit()
    await db.refresh(profile)
    return profile
