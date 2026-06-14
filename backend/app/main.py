from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, digests, feed, items, profile, projects, search, usage
from app.core.config import settings

app = FastAPI(title="DeepWave API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(feed.router, prefix="/api")
app.include_router(digests.router, prefix="/api")
app.include_router(search.router, prefix="/api")
app.include_router(items.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(usage.router, prefix="/api")


@app.get("/health")
async def health():
    return {"status": "ok"}
