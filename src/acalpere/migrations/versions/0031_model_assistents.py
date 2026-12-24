"""Model de Claude que fan servir els assistents d'estudi

Additiva: una taula nova d'una sola fila. Sense fila, val el model per defecte del codi.

Revision ID: 0031
Revises: 0030
Create Date: 2026-12-24 18:00:00
"""

import sqlalchemy as sa
from alembic import op

revision = "0031"
down_revision = "0030"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "study_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("tutor_model", sa.String(length=40), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("study_settings")
