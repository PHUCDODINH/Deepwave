"""Celery application + beat schedule.

Two recurring jobs per the spec:
  - Ingestion pipeline every 6 hours (fetch -> summarize -> score)
  - Weekly digest generation Sunday 08:00 UTC
"""
from celery import Celery
from celery.schedules import crontab

from app.core.config import settings

celery_app = Celery(
    "deepwave",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=[
        "app.workers.ingest",
        "app.workers.summarize",
        "app.workers.score",
        "app.workers.digest",
    ],
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    broker_connection_retry_on_startup=True,
)

celery_app.conf.beat_schedule = {
    "ingest-every-6-hours": {
        "task": "app.workers.ingest.run_pipeline",
        "schedule": crontab(minute=0, hour="*/6"),
    },
    "weekly-digest-sunday-8am": {
        "task": "app.workers.digest.generate_all_digests",
        "schedule": crontab(minute=0, hour=8, day_of_week="sunday"),
    },
}
