"""Provider-agnostic LLM wrapper (OpenAI-compatible) with graceful degradation.

Chat and embeddings each have their own configurable endpoint/model/key, so you
can run generation on a cheap provider (Groq, Together, OpenRouter, local Ollama)
while keeping embeddings on another — all via env vars, no code change. When a
side is unconfigured, callers fall back to deterministic non-LLM behavior so the
pipeline still runs end-to-end.
"""
from __future__ import annotations

import logging

from app.core.config import settings

logger = logging.getLogger(__name__)

_chat_client = None
_embed_client = None

_PLACEHOLDERS = {"", "sk-...", "re_..."}


def _valid_key(k: str) -> bool:
    return bool(k) and k not in _PLACEHOLDERS and not k.endswith("...")


def _chat_key() -> str:
    return settings.LLM_API_KEY or settings.OPENAI_API_KEY


def _embed_key() -> str:
    return settings.EMBED_API_KEY or settings.LLM_API_KEY or settings.OPENAI_API_KEY


def has_chat() -> bool:
    # A custom base_url (e.g. local Ollama) may need no key; otherwise require a real key.
    return bool(settings.LLM_BASE_URL) or _valid_key(_chat_key())


def has_embeddings() -> bool:
    return bool(settings.EMBED_BASE_URL) or _valid_key(_embed_key())


def _get_chat_client():
    global _chat_client
    if _chat_client is None:
        from openai import OpenAI

        _chat_client = OpenAI(
            api_key=_chat_key() or "not-needed",
            base_url=settings.LLM_BASE_URL or None,
        )
    return _chat_client


def _get_embed_client():
    global _embed_client
    if _embed_client is None:
        from openai import OpenAI

        _embed_client = OpenAI(
            api_key=_embed_key() or "not-needed",
            base_url=settings.EMBED_BASE_URL or None,
        )
    return _embed_client


def chat(system: str, user: str, max_tokens: int = 400, temperature: float = 0.4) -> str | None:
    if not has_chat():
        return None
    try:
        resp = _get_chat_client().chat.completions.create(
            model=settings.LLM_CHAT_MODEL,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            max_tokens=max_tokens,
            temperature=temperature,
        )
        return resp.choices[0].message.content.strip()
    except Exception as exc:  # noqa: BLE001
        logger.warning("LLM chat failed (%s): %s", settings.LLM_CHAT_MODEL, exc)
        return None


def embed(text: str) -> list[float] | None:
    if not has_embeddings():
        return None
    try:
        resp = _get_embed_client().embeddings.create(model=settings.EMBED_MODEL, input=text[:8000])
        return resp.data[0].embedding
    except Exception as exc:  # noqa: BLE001
        logger.warning("Embedding failed (%s): %s", settings.EMBED_MODEL, exc)
        return None
