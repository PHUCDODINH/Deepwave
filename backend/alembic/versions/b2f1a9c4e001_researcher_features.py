"""researcher features: embeddings, citations, projects, saved items

Revision ID: b2f1a9c4e001
Revises: 8745b5e2a66a
Create Date: 2026-06-09

"""
from typing import Sequence, Union

import pgvector.sqlalchemy
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "b2f1a9c4e001"
down_revision: Union[str, None] = "8745b5e2a66a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

EMBED_DIM = 1536


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")

    # content_items: embedding + citation enrichment
    op.add_column("content_items", sa.Column("embedding", pgvector.sqlalchemy.Vector(EMBED_DIM), nullable=True))
    op.add_column("content_items", sa.Column("authors", postgresql.ARRAY(sa.String()), server_default="{}", nullable=False))
    op.add_column("content_items", sa.Column("doi", sa.String(length=255), nullable=True))
    op.add_column("content_items", sa.Column("citation_count", sa.Integer(), nullable=True))
    op.add_column("content_items", sa.Column("influential_citation_count", sa.Integer(), nullable=True))
    op.add_column("content_items", sa.Column("enriched", sa.Boolean(), server_default=sa.false(), nullable=False))

    op.execute(
        "CREATE INDEX ix_content_items_embedding ON content_items "
        "USING hnsw (embedding vector_cosine_ops)"
    )

    # projects
    op.create_table(
        "projects",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("keywords", postgresql.ARRAY(sa.String()), server_default="{}", nullable=False),
        sa.Column("embedding", pgvector.sqlalchemy.Vector(EMBED_DIM), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_projects_user_id", "projects", ["user_id"])

    # saved_items
    op.create_table(
        "saved_items",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("project_id", sa.UUID(), nullable=False),
        sa.Column("item_id", sa.UUID(), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("saved_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["item_id"], ["content_items.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("project_id", "item_id", name="uq_saved_project_item"),
    )
    op.create_index("ix_saved_items_project_id", "saved_items", ["project_id"])
    op.create_index("ix_saved_items_item_id", "saved_items", ["item_id"])


def downgrade() -> None:
    op.drop_table("saved_items")
    op.drop_index("ix_projects_user_id", table_name="projects")
    op.drop_table("projects")
    op.drop_index("ix_content_items_embedding", table_name="content_items")
    for col in ("enriched", "influential_citation_count", "citation_count", "doi", "authors", "embedding"):
        op.drop_column("content_items", col)
