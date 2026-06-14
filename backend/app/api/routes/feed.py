from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.models import ContentItem, User, UserItemScore
from app.schemas.schemas import ContentItemOut, FeedPage

router = APIRouter(prefix="/feed", tags=["feed"])


@router.get("", response_model=FeedPage)
async def get_feed(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    source: str | None = Query(None),
    content_type: str | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    offset = (page - 1) * page_size

    # Join scored items for this user, ordered by relevance
    base_q = (
        select(ContentItem, UserItemScore.relevance_score)
        .join(UserItemScore, UserItemScore.item_id == ContentItem.id)
        .where(UserItemScore.user_id == current_user.id)
    )

    if source:
        base_q = base_q.where(ContentItem.source == source)
    if content_type:
        base_q = base_q.where(ContentItem.content_type == content_type)

    count_q = select(func.count()).select_from(base_q.subquery())
    total = (await db.execute(count_q)).scalar_one()

    rows = await db.execute(
        base_q.order_by(UserItemScore.relevance_score.desc()).offset(offset).limit(page_size)
    )

    items = []
    for item, score in rows.all():
        out = ContentItemOut.model_validate(item)
        out.relevance_score = score
        items.append(out)

    return FeedPage(items=items, total=total, page=page, page_size=page_size)
