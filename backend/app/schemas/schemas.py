import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr


# ── Auth ─────────────────────────────────────────────────────────────────────

class RegisterIn(BaseModel):
    email: EmailStr
    password: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    subscription_tier: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Domain Profile ────────────────────────────────────────────────────────────

class ProfileIn(BaseModel):
    focus_area: str
    keywords: list[str] = []
    sources: list[str] = []
    noise_filters: list[str] = []
    worthy_reads: str | None = None


class ProfileOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    focus_area: str
    keywords: list[str]
    sources: list[str]
    noise_filters: list[str]
    worthy_reads: str | None
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Content Items ─────────────────────────────────────────────────────────────

class ContentItemOut(BaseModel):
    id: uuid.UUID
    title: str
    abstract: str | None
    summary: str | None
    url: str
    source: str
    content_type: str
    tags: list[str]
    published_at: datetime | None
    authors: list[str] = []
    doi: str | None = None
    citation_count: int | None = None
    influential_citation_count: int | None = None
    relevance_score: float | None = None
    similarity: float | None = None

    model_config = {"from_attributes": True}


class FeedPage(BaseModel):
    items: list[ContentItemOut]
    total: int
    page: int
    page_size: int


# ── Digests ───────────────────────────────────────────────────────────────────

class DigestOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    week_of: datetime
    subject: str
    body_html: str
    opening: str | None
    sent_at: datetime | None
    item_count: int
    filtered_count: int

    model_config = {"from_attributes": True}


# ── Search ────────────────────────────────────────────────────────────────────

class SearchResult(BaseModel):
    items: list[ContentItemOut]
    query: str
    total: int


# ── Semantic discovery ─────────────────────────────────────────────────────────

class DiscoverIn(BaseModel):
    text: str  # a draft abstract, idea, or research question
    limit: int = 15
    days: int = 90  # only consider items published within this window


class DiscoverResult(BaseModel):
    items: list[ContentItemOut]
    total: int


# ── Projects / Workspaces ──────────────────────────────────────────────────────

class ProjectIn(BaseModel):
    title: str
    description: str = ""
    keywords: list[str] = []


class ProjectUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    keywords: list[str] | None = None


class ProjectOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    description: str
    keywords: list[str]
    created_at: datetime
    updated_at: datetime
    saved_count: int = 0

    model_config = {"from_attributes": True}


class SaveItemIn(BaseModel):
    item_id: uuid.UUID
    notes: str | None = None


class NoteIn(BaseModel):
    notes: str


class SavedItemOut(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    notes: str | None
    saved_at: datetime
    item: ContentItemOut

    model_config = {"from_attributes": True}


# ── Paper assistant ────────────────────────────────────────────────────────────

class AskIn(BaseModel):
    question: str


class AskOut(BaseModel):
    answer: str


class ExtractOut(BaseModel):
    contributions: list[str]
    method: str
    datasets: list[str]
    limitations: list[str]


class RelateIn(BaseModel):
    project_id: uuid.UUID


class RelateOut(BaseModel):
    relevance: str
