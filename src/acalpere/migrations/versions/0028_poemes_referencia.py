"""Poemes: poema de referència enllaçat a un poema

Additiva: una columna nul·la nova; la versió anterior del codi la ignora.

Revision ID: 0028
Revises: 0027
Create Date: 2026-12-19 18:30:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0028"
down_revision = "0027"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("poems", sa.Column("reference_id", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("poems", "reference_id")
