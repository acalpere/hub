"""Costos d'AWS: l'última lectura de Cost Explorer

Additiva: una taula nova, amb una sola fila.

Revision ID: 0037
Revises: 0036
Create Date: 2026-12-28 11:00:00
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0037"
down_revision = "0036"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "aws_costs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("data", sa.JSON().with_variant(JSONB(), "postgresql"), nullable=False),
        sa.Column("fetched_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("aws_costs")
