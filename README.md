# DeepWave — Technical Intelligence Feed for Developers

DeepWave is a personalized technical intelligence system for developers working in
fast-moving domains (AI/ML, security, systems). It continuously aggregates research
papers (arXiv), software releases (GitHub), and community discussion (Hacker News,
developer blogs), scores each item against your domain profile, summarizes it with
AI, and delivers a concise **weekly digest** of what actually matters — plus a
dashboard for browsing, semantic discovery, and project-based research.

> COMP3080 / COMP3090 — Course Related Project 1, VinUniversity · Group 7
> Do Dinh Phuc · Cao Xuan Cuong · Phung Thien Nhan

## Features

- **Domain profile** — short intake capturing focus area, keywords, sources, noise filters.
- **Automated pipeline** — ingests arXiv, GitHub, Hacker News, Dev.to every 6h, deduplicated.
- **Relevance scoring** — keyword overlap + embedding similarity (pgvector) vs. your profile.
- **AI summaries** — 3-line "what it is / key finding / why it matters" per item.
- **Weekly digest** — AI-composed briefing emailed via Resend, also viewable in-app.
- **Dashboard** — feed, full-text search, digest archive, profile manager.
- **Research workspace** — semantic discovery (paste an abstract → related papers),
  per-project relevance feeds, a paper assistant (ask / extract / relate), and
  one-click BibTeX/RIS citations.
- **Tiered usage quotas** — per-plan limits on metered AI actions.

## Stack

| Layer | Tech |
|---|---|
| Backend API | FastAPI (Python 3.12+), SQLAlchemy (async) |
| Database | PostgreSQL + pgvector |
| Workers / queue | Celery + Redis |
| AI | OpenAI-compatible (GPT-4o-mini + text-embedding-3-small by default) |
| Email | Resend |
| Frontend | Next.js (App Router) + React |

## Quick start

Prerequisites: Docker, [uv](https://docs.astral.sh/uv/), Node.js 20+.

```bash
# 1. Infra (Postgres :5434, Redis :6379)
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env            # fill in OPENAI_API_KEY etc.
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --port 8000     # API at http://localhost:8000

# 3. Run the ingestion pipeline once (ingest → summarize → embed → score)
uv run python -m app.workers.run all

# 4. Frontend
cd ../frontend
cp .env.local.example .env.local
npm install
npm run dev                      # app at http://localhost:3000
```

API docs: http://localhost:8000/docs

## Architecture

```
ingest (arXiv/GitHub/HN/Dev.to)
   → summarize (LLM)
   → embed (pgvector)
   → enrich (Semantic Scholar)
   → score (keyword + embedding vs. profile)
   → weekly digest (LLM narrative → Resend email)
```

Scheduled jobs (Celery beat): ingestion every 6h, digest generation Sundays 08:00 UTC.

## Configuration

All backend config is via `backend/.env` (see `.env.example`). The AI layer is
provider-agnostic — set `LLM_BASE_URL` / `EMBED_BASE_URL` to use a cheaper or local
OpenAI-compatible provider (Groq, Together, Ollama). Without an AI key the pipeline
still runs with deterministic fallbacks.
