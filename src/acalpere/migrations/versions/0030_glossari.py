"""Glossari de les apps d'estudi (TFM, AWS, GSI)

Additiva: una taula nova amb els termes que cada usuari afegeix, edita o treu. Els termes inicials
surten del codi (acalpere/glossary/*.json).

Revision ID: 0030
Revises: 0029
Create Date: 2026-12-23 17:30:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0030"
down_revision = "0029"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "glossary_terms",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "user_id",
            sa.Integer(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("section", sa.String(length=20), nullable=False),
        sa.Column("key", sa.String(length=100), nullable=False),
        sa.Column("term", sa.String(length=100), nullable=False),
        sa.Column("meaning", sa.String(length=600), nullable=False),
        sa.Column("hidden", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column(
            "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
        ),
        sa.UniqueConstraint("user_id", "section", "key", name="uq_glossary_terms_user_key"),
    )


def downgrade() -> None:
    op.drop_table("glossary_terms")
