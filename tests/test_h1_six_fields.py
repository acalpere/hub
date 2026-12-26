"""La migració 0036 corregeix «Decisions» només a les memòries que calculen H1 amb sis camps."""

import json
import sqlite3

from acalpere.migrate import upgrade

Q = "Per què aquests camps i no uns altres?"
OLD = "Gènere i premi. L'esquema té onze camps, i aquests vuit són els que s'avaluen a H1."
MINE = {"q": "Per què la referència de H1 són unes regles?", "a": "Una resposta meva."}


def test_only_memories_with_six_fields_are_fixed(tmp_path):
    path = tmp_path / "hub.db"
    upgrade(f"sqlite:///{path}", "0035")
    db = sqlite3.connect(path)
    for memory_id, text in ((1, "Els vuit camps."), (2, "H1 es calcula amb els sis de classificació.")):
        db.execute(
            "insert into tfm_memories (id, filename, data) values (?, 'x.odt', ?)",
            (memory_id, json.dumps({"sections": [{"text": text}]})),
        )
        db.execute(
            "insert into tfm_memory_derived (memory_id, part, items, changes, reviewed) values (?, ?, ?, '{}', 1)",
            (memory_id, "decisions/Anotació", json.dumps([{"q": Q, "a": OLD, "section": "s"}, MINE])),
        )
    db.commit()
    upgrade(f"sqlite:///{path}")
    rows = db.execute("select items, changes from tfm_memory_derived order by memory_id").fetchall()
    (before, _), (after, changes) = [(json.loads(items), json.loads(changes)) for items, changes in rows]
    assert before == [{"q": Q, "a": OLD, "section": "s"}, MINE]
    assert "amb els sis de classificació" in after[0]["a"] and "aquests vuit" not in after[0]["a"]
    assert after[0]["section"] == "s" and after[1] == MINE and changes == {"changed": [Q]}
