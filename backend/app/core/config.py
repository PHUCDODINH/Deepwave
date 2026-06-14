from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str
    REDIS_URL: str = "redis://localhost:6379/0"
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days
    ALGORITHM: str = "HS256"

    OPENAI_API_KEY: str = ""
    RESEND_API_KEY: str = ""
    SEMANTIC_SCHOLAR_API_KEY: str = ""

    # ── LLM provider (OpenAI-compatible) ────────────────────────────────────────
    # Leave *_BASE_URL empty to use OpenAI. Point at any OpenAI-compatible endpoint
    # for a cheaper/local provider, e.g.:
    #   Groq:     LLM_BASE_URL=https://api.groq.com/openai/v1     LLM_CHAT_MODEL=llama-3.3-70b-versatile
    #   Together: LLM_BASE_URL=https://api.together.xyz/v1        LLM_CHAT_MODEL=meta-llama/Llama-3.3-70B-Instruct-Turbo
    #   Ollama:   LLM_BASE_URL=http://localhost:11434/v1          LLM_CHAT_MODEL=qwen2.5:7b   (no key needed)
    # Chat (generation): summaries, digest narrative, ask/extract/relate.
    LLM_BASE_URL: str = ""
    LLM_API_KEY: str = ""  # falls back to OPENAI_API_KEY when empty
    LLM_CHAT_MODEL: str = "gpt-4o-mini"
    # Embeddings: scoring, semantic discovery, project feed. Can use a separate provider.
    EMBED_BASE_URL: str = ""
    EMBED_API_KEY: str = ""  # falls back to LLM_API_KEY / OPENAI_API_KEY when empty
    EMBED_MODEL: str = "text-embedding-3-small"
    # Resend requires a verified domain for custom senders; onboarding@resend.dev
    # works out of the box but only delivers to the account owner's own email.
    EMAIL_FROM: str = "DeepWave <onboarding@resend.dev>"
    FRONTEND_URL: str = "http://localhost:3000"


settings = Settings()
