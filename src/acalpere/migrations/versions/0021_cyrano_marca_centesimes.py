"""Cyrano: marques de temps amb centèsimes («00:05:58.47»)

Additiva: només eixampla les columnes `stamp` de 10 a 12 caràcters. Les marques antigues
(«00:05:58») continuen valent i la versió anterior del codi hi pot seguir escrivint.

Revision ID: 0021
Revises: 0020
Create Date: 2026-12-03 18:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0021"
down_revision = "0020"
branch_labels = None
depends_on = None

_TABLES = ("cyrano_lines", "cyrano_revisions")


def upgrade() -> None:
    for table in _TABLES:
        with op.batch_alter_table(table) as batch:
            batch.alter_column(
                "stamp",
                existing_type=sa.String(length=10),
                type_=sa.String(length=12),
                existing_nullable=True,
            )


def downgrade() -> None:
    for table in _TABLES:
        with op.batch_alter_table(table) as batch:
            batch.alter_column(
                "stamp",
                existing_type=sa.String(length=12),
                type_=sa.String(length=10),
                existing_nullable=True,
            )
