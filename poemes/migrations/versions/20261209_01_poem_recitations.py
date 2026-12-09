"""Darrer recitat gravat de cada poema.

Revision ID: 20261209_01
Revises: 20261125_01
Create Date: 2026-12-09
"""

import sqlalchemy as sa
from alembic import op

revision = "20261209_01"
down_revision = "20261125_01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "poem_recitations",
        sa.Column(
            "poem_id",
            sa.Integer(),
            sa.ForeignKey("poems.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("mime", sa.String(length=80), nullable=False),
        sa.Column("audio", sa.LargeBinary(), nullable=False),
        sa.Column("recorded_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("poem_recitations")
