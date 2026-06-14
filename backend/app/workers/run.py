"""Manual pipeline runner — invoke tasks synchronously without Celery/Redis.

Usage:
    uv run python -m app.workers.run ingest      # fetch + store new items
    uv run python -m app.workers.run summarize    # summarize pending items
    uv run python -m app.workers.run score        # score items for all profiles
    uv run python -m app.workers.run digest        # generate digests (no email send)
    uv run python -m app.workers.run pipeline      # ingest -> summarize -> score
    uv run python -m app.workers.run all           # pipeline + digests
"""
import sys

from app.workers.digest import generate_all_digests
from app.workers.embed import embed_pending
from app.workers.enrich import enrich_pending
from app.workers.ingest import ingest_items, run_pipeline
from app.workers.score import score_all_users
from app.workers.summarize import summarize_pending


def main() -> None:
    cmd = sys.argv[1] if len(sys.argv) > 1 else "pipeline"
    if cmd == "ingest":
        print(ingest_items())
    elif cmd == "summarize":
        print(summarize_pending())
    elif cmd == "embed":
        print(embed_pending())
    elif cmd == "enrich":
        print(enrich_pending())
    elif cmd == "score":
        print(score_all_users())
    elif cmd == "digest":
        print(generate_all_digests(send=False))
    elif cmd == "pipeline":
        print(run_pipeline())
    elif cmd == "all":
        print(run_pipeline())
        print(generate_all_digests(send=False))
    else:
        print(f"Unknown command: {cmd}")
        print(__doc__)
        sys.exit(1)


if __name__ == "__main__":
    main()
