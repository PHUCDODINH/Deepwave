"""Synchronous DB session for Celery workers.

The API layer is async (asyncpg); Celery tasks are synchronous, so workers use a
separate sync engine (psycopg2) sharing the same models and metadata.
"""
from contextlib import contextmanager

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

# Convert the async DSN to a sync one: postgresql+asyncpg:// -> postgresql+psycopg2://
SYNC_DATABASE_URL = settings.DATABASE_URL.replace("+asyncpg", "+psycopg2")

engine = create_engine(SYNC_DATABASE_URL, echo=False, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False, class_=Session)


@contextmanager
def session_scope():
    """Provide a transactional scope around a series of operations."""
    session = SessionLocal()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
