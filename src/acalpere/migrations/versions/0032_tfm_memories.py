"""Memòria del TFM pujada des de la web: versions, figures i contingut adaptat

Additiva: tres taules noves. Mentre no se'n puja cap, val la memòria que porta el codi.

Revision ID: 0032
Revises: 0031
Create Date: 2026-12-24 17:00:00
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0032"
down_revision = "0031"
branch_labels = None
depends_on = None

Json = sa.JSON().with_variant(JSONB(), "postgresql")


def upgrade() -> None:
    op.create_table(
        "tfm_memories",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("filename", sa.String(length=200), nullable=False),
        sa.Column("saved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.Column("activated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("data", Json, nullable=False),
    )
    op.create_table(
        "tfm_memory_figures",
        sa.Column(
            "memory_id",
            sa.Integer(),
            sa.ForeignKey("tfm_memories.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("file", sa.String(length=60), primary_key=True),
        sa.Column("png", sa.LargeBinary(), nullable=False),
    )
    op.create_table(
        "tfm_memory_derived",
        sa.Column(
            "memory_id",
            sa.Integer(),
            sa.ForeignKey("tfm_memories.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("part", sa.String(length=120), primary_key=True),
        sa.Column("items", Json, nullable=False),
        sa.Column("changes", Json, nullable=False),
        sa.Column("reviewed", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_table("tfm_memory_derived")
    op.drop_table("tfm_memory_figures")
    op.drop_table("tfm_memories")
