"""Repositori de poemes de referència: autor i si ja s'ha fet servir (i per a quin poema).

Revision ID: 20261219_02
Revises: 20261219_01
Create Date: 2026-12-19
"""

import sqlalchemy as sa
from alembic import op

revision = "20261219_02"
down_revision = "20261219_01"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("poems", sa.Column("author", sa.String(length=200), nullable=True))
    op.add_column("poems", sa.Column("used_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("poems", sa.Column("used_by_id", sa.Integer(), nullable=True))
    # Les referències que ja estan enllaçades a un poema compten com a utilitzades per aquest poema.
    op.execute(
        "UPDATE poems SET used_by_id = (SELECT p.id FROM poems p WHERE p.reference_id = poems.id), "
        "used_at = updated_at "
        "WHERE status = 'reference' "
        "AND EXISTS (SELECT 1 FROM poems p WHERE p.reference_id = poems.id)"
    )


def downgrade() -> None:
    op.drop_column("poems", "used_by_id")
    op.drop_column("poems", "used_at")
    op.drop_column("poems", "author")
