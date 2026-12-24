"""Documentació de cada aprenentatge: documents afegits i fonts apagades

Additiva: dues taules noves.

Revision ID: 0033
Revises: 0032
Create Date: 2026-12-24 18:10:00
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0033"
down_revision = "0032"
branch_labels = None
depends_on = None

Json = sa.JSON().with_variant(JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "study_documents",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("area", sa.String(length=20), nullable=False, index=True),
        sa.Column("filename", sa.String(length=200), nullable=False),
        sa.Column("enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("chars", sa.Integer(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("sections", Json, nullable=False),
    )
    op.create_table(
        "study_sources_off",
        sa.Column("area", sa.String(length=20), primary_key=True),
        sa.Column("key", sa.String(length=60), primary_key=True),
    )


def downgrade() -> None:
    op.drop_table("study_sources_off")
    op.drop_table("study_documents")
