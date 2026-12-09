"""Poemes: darrer recitat gravat de cada poema

Additiva: una taula nova; la versió anterior del codi la ignora.

Revision ID: 0027
Revises: 0026
Create Date: 2026-12-09 10:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0027"
down_revision = "0026"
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
