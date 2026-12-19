"""Poema de referència enllaçat a un poema.

Revision ID: 20261219_01
Revises: 20261209_01
Create Date: 2026-12-19
"""

import sqlalchemy as sa
from alembic import op

revision = "20261219_01"
down_revision = "20261209_01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("poems", sa.Column("reference_id", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("poems", "reference_id")
