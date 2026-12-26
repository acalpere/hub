"""«Decisions» del TFM: H1 es calcula amb sis camps, i no amb vuit

Només dades. L'adaptació automàtica no va corregir aquestes respostes en pujar la memòria v8.4.
Toca les versions pujades que ja diuen que H1 són sis camps, i només si la resposta és la d'abans.

Revision ID: 0036
Revises: 0035
Create Date: 2026-12-26 10:00:00
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0036"
down_revision = "0035"
branch_labels = None
depends_on = None

SIX_FIELDS = "H1 es calcula amb els sis de classificació"
FIXES = {
    "Per què aquests camps i no uns altres?": (
        "L'esquema té onze camps, i aquests vuit són els que s'avaluen a H1.",
        "L'esquema té onze camps: se n'avaluen vuit, i H1 es calcula amb els sis de classificació, "
        "tots menys l'extensió i el termini.",
    ),
    "Per què la referència de H1 són unes regles?": (
        "0,506 contra 0,406 del millor model entrenat",
        "0,518 contra 0,385 del millor model entrenat",
    ),
    "Per què la plataforma fa servir M3 i no les regles?": (
        "Perquè és el millor extractor (0,634 contra 0,506) i, amb uns centenars de convocatòries "
        "l'any, costa pocs dòlars.",
        "Perquè és el millor extractor i, amb uns centenars de convocatòries l'any, costa pocs "
        "dòlars. On guanya clarament és traient valors, com el termini i l'extensió; als sis camps "
        "de classificació, l'avantatge sobre les regles (+0,042) no és significatiu.",
    ),
}


def upgrade() -> None:
    json = sa.JSON().with_variant(JSONB(), "postgresql")
    memories = sa.table("tfm_memories", sa.column("id", sa.Integer), sa.column("data", json))
    derived = sa.table(
        "tfm_memory_derived",
        sa.column("memory_id", sa.Integer),
        sa.column("part", sa.String),
        sa.column("items", json),
        sa.column("changes", json),
    )
    db = op.get_bind()
    for memory_id, data in db.execute(sa.select(memories.c.id, memories.c.data)).all():
        if not any(SIX_FIELDS in section.get("text", "") for section in data["sections"]):
            continue
        rows = db.execute(
            sa.select(derived.c.part, derived.c["items"], derived.c.changes).where(
                derived.c.memory_id == memory_id, derived.c.part.like("decisions/%")
            )
        ).all()
        for part, items, changes in rows:
            fixed = []
            changed = list(changes.get("changed", []))
            for item in items:
                old, new = FIXES.get(item["q"], ("", ""))
                if old and old in item["a"]:
                    item = {**item, "a": item["a"].replace(old, new)}
                    if item["q"] not in changed:
                        changed.append(item["q"])
                fixed.append(item)
            if fixed != items:
                db.execute(
                    sa.update(derived)
                    .where(derived.c.memory_id == memory_id, derived.c.part == part)
                    .values(items=fixed, changes={**changes, "changed": changed})
                )


def downgrade() -> None:
    """Les respostes d'abans eren falses: no es tornen a posar."""
