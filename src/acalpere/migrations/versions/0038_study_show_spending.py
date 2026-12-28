"""Interruptor de la despesa dels assistents d'estudi (Gestió › General), apagat per defecte

Additiva: una columna nova amb valor per defecte.

Revision ID: 0038
Revises: 0037
Create Date: 2026-12-28 13:15:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0038"
down_revision = "0037"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "study_settings",
        sa.Column("show_spending", sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column("study_settings", "show_spending")
