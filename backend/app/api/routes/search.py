from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.models import ContentItem, User, UserItemScore
from app.schemas.schemas import ContentItemOut, SearchResult

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=SearchResult)
async def search(
    q: str = Query(..., min_length=1),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    term = f"%{q.lower()}%"

    result = await db.execute(
        select(ContentItem, UserItemScore.relevance_score)
        .join(UserItemScore, UserItemScore.item_id == ContentItem.id)
        .where(UserItemScore.user_id == current_user.id)
        .where(
            or_(
                ContentItem.title.ilike(term),
                ContentItem.summary.ilike(term),
                ContentItem.abstract.ilike(term),
            )
        )
        .order_by(UserItemScore.relevance_score.desc())
        .limit(50)
    )

    items = []
    for item, score in result.all():
        out = ContentItemOut.model_validate(item)
        out.relevance_score = score
        items.append(out)

    return SearchResult(items=items, query=q, total=len(items))
