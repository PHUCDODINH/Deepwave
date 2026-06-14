"""Weekly digest generation + email delivery.

For each user: pick the week's top-scored items, write a narrative opening + an
"if you read one thing" pick (GPT-4o-mini, with a deterministic fallback), render
a plain HTML email, persist a WeeklyDigest row, and send via Resend.
"""
from __future__ import annotations

import html
import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.config import settings
from app.models.models import ContentItem, DomainProfile, User, UserItemScore, WeeklyDigest
from app.workers.celery_app import celery_app
from app.workers.db import session_scope
from app.workers.llm import chat

logger = logging.getLogger(__name__)

TOP_N = 7
MIN_SCORE = 0.15

OPENING_SYSTEM = (
    "You are an analyst writing the opening of a weekly technical digest for a "
    "developer. One short paragraph (2-3 sentences), peer-to-peer tone, no hype. "
    "Summarize what moved in their space this week based on the item titles given."
)


def _week_start(now: datetime) -> datetime:
    monday = now - timedelta(days=now.weekday())
    return monday.replace(hour=0, minute=0, second=0, microsecond=0)


def _fallback_opening(profile: DomainProfile, items: list[ContentItem]) -> str:
    n = len(items)
    focus = profile.focus_area or "your space"
    return (
        f"This week in {focus}: {n} item{'s' if n != 1 else ''} crossed the relevance "
        f"threshold, spanning papers, releases, and discussion. Here's what stood out."
    )


def _build_opening(profile: DomainProfile, items: list[ContentItem]) -> str:
    titles = "\n".join(f"- {i.title}" for i in items[:TOP_N])
    user = f"Focus area: {profile.focus_area}\nKeywords: {', '.join(profile.keywords or [])}\n\nTop items:\n{titles}"
    return chat(OPENING_SYSTEM, user, max_tokens=180, temperature=0.5) or _fallback_opening(profile, items)


def _render_html(opening: str, items: list[ContentItem], top_pick: ContentItem | None,
                 filtered_count: int, week_of: datetime) -> str:
    def esc(s: str) -> str:
        return html.escape(s or "")

    rows = []
    for idx, item in enumerate(items, 1):
        rows.append(
            f"""
            <tr><td style="padding:16px 0;border-bottom:1px solid #eee;">
              <div style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:.5px;">
                {idx}. {esc(item.source)} &middot; {esc(item.content_type)}
              </div>
              <a href="{esc(item.url)}" style="font-size:17px;font-weight:600;color:#111;text-decoration:none;">
                {esc(item.title)}
              </a>
              <p style="font-size:14px;color:#444;line-height:1.5;margin:8px 0 0;">{esc(item.summary or item.abstract or '')}</p>
            </td></tr>"""
        )

    pick_html = ""
    if top_pick is not None:
        pick_html = f"""
        <div style="background:#f5f8ff;border-left:3px solid #3b6cff;padding:16px;margin:24px 0;border-radius:4px;">
          <div style="font-size:12px;font-weight:700;color:#3b6cff;text-transform:uppercase;">If you read one thing this week</div>
          <a href="{esc(top_pick.url)}" style="font-size:16px;font-weight:600;color:#111;text-decoration:none;display:block;margin-top:6px;">{esc(top_pick.title)}</a>
        </div>"""

    return f"""<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#fafafa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafafa;padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;padding:32px;max-width:600px;">
        <tr><td>
          <div style="font-size:22px;font-weight:800;color:#3b6cff;">DeepWave</div>
          <div style="font-size:13px;color:#999;margin-top:2px;">Week of {week_of.strftime('%B %d, %Y')}</div>
          <p style="font-size:15px;color:#333;line-height:1.6;margin:20px 0;">{esc(opening)}</p>
          {pick_html}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">{''.join(rows)}</table>
          <p style="font-size:12px;color:#aaa;margin-top:24px;border-top:1px solid #eee;padding-top:16px;">
            {filtered_count} lower-signal item{'s' if filtered_count != 1 else ''} were filtered out to keep this focused.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>"""


def _send_email(to: str, subject: str, body_html: str) -> bool:
    key = settings.RESEND_API_KEY
    if not key or key == "re_..." or not key.startswith("re_"):
        logger.info("Resend not configured — skipping send to %s (digest stored)", to)
        return False
    try:
        import httpx

        resp = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            json={
                "from": settings.EMAIL_FROM,
                "to": [to],
                "subject": subject,
                "html": body_html,
            },
            timeout=30,
        )
        resp.raise_for_status()
        return True
    except Exception as exc:  # noqa: BLE001
        logger.warning("Resend send failed for %s: %s", to, exc)
        return False


@celery_app.task(name="app.workers.digest.generate_digest_for_user")
def generate_digest_for_user(user_id: str, send: bool = True) -> dict:
    import uuid

    now = datetime.now(timezone.utc)
    week_of = _week_start(now)
    since = now - timedelta(days=7)

    with session_scope() as db:
        user = db.get(User, uuid.UUID(user_id))
        if not user:
            return {"error": "user not found"}
        profile = db.execute(
            select(DomainProfile).where(DomainProfile.user_id == user.id)
        ).scalar_one_or_none()
        if not profile:
            return {"error": "no profile"}

        existing = db.execute(
            select(WeeklyDigest.id).where(
                WeeklyDigest.user_id == user.id, WeeklyDigest.week_of == week_of
            )
        ).scalar_one_or_none()
        if existing:
            return {"skipped": "digest already exists for this week"}

        scored = db.execute(
            select(ContentItem, UserItemScore)
            .join(UserItemScore, UserItemScore.item_id == ContentItem.id)
            .where(
                UserItemScore.user_id == user.id,
                UserItemScore.relevance_score >= MIN_SCORE,
                (ContentItem.published_at.is_(None)) | (ContentItem.published_at >= since),
            )
            .order_by(UserItemScore.relevance_score.desc())
        ).all()

        if not scored:
            return {"skipped": "no relevant items this week"}

        top = scored[:TOP_N]
        top_items = [row[0] for row in top]
        filtered_count = max(0, len(scored) - len(top))

        opening = _build_opening(profile, top_items)
        top_pick = top_items[0] if top_items else None
        body_html = _render_html(opening, top_items, top_pick, filtered_count, week_of)
        subject = f"DeepWave · {profile.focus_area} — week of {week_of.strftime('%b %d')}"

        for _, score in top:
            score.included_in_digest = True

        sent_ok = _send_email(user.email, subject, body_html) if send else False

        digest = WeeklyDigest(
            user_id=user.id,
            week_of=week_of,
            subject=subject,
            body_html=body_html,
            opening=opening,
            item_count=len(top_items),
            filtered_count=filtered_count,
            sent_at=now if sent_ok else None,
        )
        db.add(digest)
        db.flush()
        digest_id = str(digest.id)

    return {"digest_id": digest_id, "items": len(top_items), "sent": sent_ok}


@celery_app.task(name="app.workers.digest.generate_all_digests")
def generate_all_digests(send: bool = True) -> dict:
    with session_scope() as db:
        user_ids = [
            str(uid)
            for uid in db.execute(
                select(DomainProfile.user_id).distinct()
            ).scalars().all()
        ]

    results = [generate_digest_for_user(uid, send=send) for uid in user_ids]
    return {"users": len(user_ids), "results": results}
