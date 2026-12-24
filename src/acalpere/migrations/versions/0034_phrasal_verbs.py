"""Phrasal verbs: progrés, verbs afegits i calaix

Additiva: tres taules noves.

Revision ID: 0034
Revises: 0033
Create Date: 2026-12-24 18:40:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0034"
down_revision = "0033"
branch_labels = None
depends_on = None


def _user(**extra) -> sa.Column:
    return sa.Column(
        "user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), **extra
    )


def _created() -> sa.Column:
    return sa.Column(
        "created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()
    )


def upgrade() -> None:
    op.create_table(
        "phrasal_cards",
        _user(primary_key=True),
        sa.Column("key", sa.String(length=60), primary_key=True),
        sa.Column("box", sa.Integer(), nullable=False),
        sa.Column("due", sa.Date(), nullable=False),
        sa.Column("seen", sa.Integer(), nullable=False),
        sa.Column("started", sa.Date(), nullable=True),
    )
    op.create_table(
        "phrasal_verbs",
        _user(primary_key=True),
        sa.Column("key", sa.String(length=60), primary_key=True),
        sa.Column("data", sa.JSON(), nullable=False),
        _created(),
    )
    op.create_table(
        "phrasal_saved",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        _user(nullable=False, index=True),
        sa.Column("question", sa.String(length=300), nullable=False),
        sa.Column("answer", sa.Text(), nullable=False),
        _created(),
    )


def downgrade() -> None:
    op.drop_table("phrasal_saved")
    op.drop_table("phrasal_verbs")
    op.drop_table("phrasal_cards")
