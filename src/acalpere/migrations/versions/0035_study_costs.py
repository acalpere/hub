"""Cost dels assistents d'estudi, per dia

Additiva: una taula nova.

Revision ID: 0035
Revises: 0034
Create Date: 2026-12-25 12:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0035"
down_revision = "0034"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "study_costs",
        sa.Column("day", sa.Date(), primary_key=True),
        sa.Column("item", sa.String(length=40), primary_key=True),
        sa.Column("dollars", sa.Float(), nullable=False),
        sa.Column("questions", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_table("study_costs")
