"""Anglès: cada apartat (phrasal verbs, preposicions…) té el seu calaix de sastre

Additiva: una columna nova amb valor per defecte. El que ja hi havia queda a phrasal verbs.

Revision ID: 0039
Revises: 0038
Create Date: 2026-12-28 16:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0039"
down_revision = "0038"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "phrasal_saved",
        sa.Column("section", sa.String(length=20), nullable=False, server_default="phrasal"),
    )


def downgrade() -> None:
    op.drop_column("phrasal_saved", "section")
