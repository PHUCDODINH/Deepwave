"""Quota enforcement helpers for metered AI endpoints.

Pattern at call sites:
    await assert_quota(db, user, ASSISTANT)   # raises 402 if over limit
    ... call the model ...
    await record_usage(db, user, ASSISTANT)   # only count successful, billable work
"""
from __future__ import annotations

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.limits import current_period, limit_for
from app.models.models import AIUsage, User


async def _get_count(db: AsyncSession, user_id, action: str, period: str) -> int:
    row = await db.scalar(
        select(AIUsage).where(
            AIUsage.user_id == user_id, AIUsage.period == period, AIUsage.action == action
        )
    )
    return row.count if row else 0


async def assert_quota(db: AsyncSession, user: User, action: str) -> None:
    limit = limit_for(user.subscription_tier, action)
    if limit is None:
        return
    used = await _get_count(db, user.id, action, current_period())
    if used >= limit:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail={
                "error": "quota_exceeded",
                "action": action,
                "limit": limit,
                "used": used,
                "tier": user.subscription_tier,
                "message": f"You've hit your {action} limit ({limit}/mo) on the "
                           f"{user.subscription_tier} plan. Upgrade to Pro for more.",
            },
        )


async def record_usage(db: AsyncSession, user: User, action: str) -> None:
    period = current_period()
    row = await db.scalar(
        select(AIUsage).where(
            AIUsage.user_id == user.id, AIUsage.period == period, AIUsage.action == action
        )
    )
    if row:
        row.count += 1
    else:
        db.add(AIUsage(user_id=user.id, period=period, action=action, count=1))
    await db.commit()


async def usage_summary(db: AsyncSession, user: User) -> dict:
    period = current_period()
    rows = (await db.execute(
        select(AIUsage).where(AIUsage.user_id == user.id, AIUsage.period == period)
    )).scalars().all()
    counts = {r.action: r.count for r in rows}
    out = {"tier": user.subscription_tier, "period": period, "usage": {}}
    for action in ("assistant", "discover"):
        limit = limit_for(user.subscription_tier, action)
        out["usage"][action] = {"used": counts.get(action, 0), "limit": limit}
    return out
