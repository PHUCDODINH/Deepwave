"""Per-tier usage limits.

`None` means unlimited. `assistant` covers ask/extract/relate (combined monthly
bucket); `discover` is semantic search; `projects` is a hard count cap (not metered).
Limits are monthly except `projects` which is an absolute cap. Founding members map
to the Pro tier.
"""
from __future__ import annotations

from datetime import datetime, timezone

# Metered AI actions tracked in ai_usage.
ASSISTANT = "assistant"
DISCOVER = "discover"

TIER_LIMITS: dict[str, dict[str, int | None]] = {
    "free":     {ASSISTANT: 10,   DISCOVER: 30,   "projects": 1},
    "pro":      {ASSISTANT: 500,  DISCOVER: None, "projects": None},
    "founding": {ASSISTANT: 500,  DISCOVER: None, "projects": None},
    "team":     {ASSISTANT: 2000, DISCOVER: None, "projects": None},
}

DEFAULT_TIER = "free"


def limit_for(tier: str, action: str) -> int | None:
    return TIER_LIMITS.get(tier, TIER_LIMITS[DEFAULT_TIER]).get(action)


def current_period() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m")
