"""Current-period AI usage + limits for the signed-in user."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.api.quota import usage_summary
from app.db.session import get_db
from app.models.models import User

router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("")
async def get_usage(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await usage_summary(db, current_user)
