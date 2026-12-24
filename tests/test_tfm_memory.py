"""Pujar una memòria nova del TFM: tot en surt, i el contingut d'estudi s'hi adapta."""

import base64
import json

import pytest
from conftest import login
from test_tutor_models import TEXT, FakeBedrock, _tutor

from acalpere.application.tfm_memory import KEEP

URL = "/api/v1/tfm/memory"
PNG = b"\x89PNG\r\n\x1a\n" + b"figura nova"


class FakeModel:
    """Fa de tutor i de repassador."""

    reply: dict | str = {"canvis": []}

    def __init__(self):
        self.asked, self.reviewed, self.images = [], [], None

    def answer(self, service, concept, question, history, images=None, **_):
        self.asked.append(concept)
        self.images = images
        return "Resposta."

    def review(self, document, prompt, max_tokens=4000):
        self.reviewed.append((document, prompt))
        return self.reply if isinstance(self.reply, str) else json.dumps(self.reply)


@pytest.fixture
def model(container, client):
    login(client)
    fake = FakeModel()
    container.tfm_tutor._tutor = fake
    container.tfm_memory._reviewer = fake
    return fake


def body(text="El sistema Zirconi obté un F1 de 0,91."):
    return {
        "filename": "TFM_v9.odt",
        "saved_at": "2026-12-24T10:00:00Z",
        "sections": [
            {"slug": "resum", "title": "Resum", "level": 1, "parent": None, "text": text},
            {"slug": "5-resultats", "title": "5. Resultats", "level": 1, "parent": None, "text": text},
        ],
        "figures": [
            {"id": "5.1", "caption": "Figura 5.1: Zirconi", "section": "5-resultats", "file": "figura-5-1.png"}
        ],
    }


def upload(client, **kwargs):
    version = client.post(URL, json=body(**kwargs)).json()["id"]
    png = {"png": base64.b64encode(PNG).decode()}
    assert client.put(f"{URL}/{version}/figures/figura-5-1.png", json=png).status_code == 204
    assert client.post(f"{URL}/{version}/activate").status_code == 204
    return version


DECISION = {"q": "Per què Zirconi?", "a": "Perquè obté un F1 de 0,80.", "section": "5-resultats"}


def test_the_assistant_answers_from_the_uploaded_memory(model, client):
    assert client.get(URL).json() is None
    version = upload(client)
    assert client.get(URL).json()["knowledge"]["source"] == "TFM_v9.odt"
    client.post("/api/v1/tfm/tutor", json={"question": "Comenta'm la figura 5.1", "history": []})
    assert "F1 de 0,91" in model.asked[-1] and "Figura 5.1: Zirconi" in model.asked[-1]
    assert model.images == [PNG]
    shown = client.get(f"{URL}/{version}/figures/figura-5-1.png")
    assert shown.content == PNG and shown.headers["content-type"] == "image/png"

    upload(client, text="Ara Zirconi obté 0,95.")
    client.post("/api/v1/tfm/tutor", json={"question": "Què és Zirconi?", "history": []})
    assert "0,95" in model.asked[-1] and "0,91" not in model.asked[-1]


def test_it_is_not_used_until_every_figure_is_there(model, client):
    version = client.post(URL, json=body()).json()["id"]
    refused = client.post(f"{URL}/{version}/activate")
    assert refused.status_code == 400 and "figura-5-1.png" in refused.json()["error"]
    assert client.get(URL).json() is None
    assert client.get(f"{URL}/versions").json() == []


QUOTE = "El sistema Zirconi obté un F1 de 0,91"


def review(client, version, model, items, canvis):
    model.reply = {"canvis": canvis}
    ask = {"part": "decisions/Dades", "items": items}
    return client.post(f"{URL}/{version}/review", json=ask).json()


def test_review_changes_only_what_the_memory_contradicts(model, client):
    version = upload(client)
    other = {"q": "Per què en català?", "a": "Perquè sí.", "section": "resum", "extra": True}
    result = review(client, version, model, [DECISION, other], [
        {"id": 1, "fals": "0,80", "nou": "0,91", "cita": QUOTE},
        {"id": 2, "fals": "Perquè sí", "nou": "Per la llengua", "cita": "Això no surt enlloc de la memòria"},
        {"id": 2, "fals": "no hi és", "nou": "x", "cita": QUOTE},
        {"id": 9, "fals": "0,80", "nou": "x", "cita": QUOTE},
        "res",
    ])  # fmt: skip
    assert result["items"] == [{**DECISION, "a": "Perquè obté un F1 de 0,91."}, other]
    assert result["changes"] == {"changed": [DECISION["q"]]}
    document, prompt = model.reviewed[-1]
    assert "[5-resultats] 5. Resultats" in document and DECISION["q"] in prompt
    assert "ARA HI SÓN I ABANS NO:\n- El sistema Zirconi obté un F1 de 0,91." in document

    saved = {"part": "decisions/Dades", "items": result["items"], "changes": result["changes"]}
    assert client.put(f"{URL}/{version}/parts", json=saved).status_code == 204
    [part] = client.get(URL).json()["derived"]
    assert part["reviewed"] and part["items"] == result["items"]

    # La versió següent parteix del que hi havia, pendent de repassar.
    upload(client, text="Zirconi, 0,95.")
    [part] = client.get(URL).json()["derived"]
    assert part["items"] == result["items"] and not part["reviewed"]


def test_review_needs_a_quote_that_really_changed(model, client):
    upload(client)
    version = upload(client, text="El sistema Zirconi obté un F1 de 0,91. Ara fem servir 304 bases netes.")
    fix = {"id": 1, "fals": "0,80", "nou": "0,91"}
    # La frase ja hi era a la versió d'on venen les fitxes: no és cap canvi.
    assert review(client, version, model, [DECISION], [{**fix, "cita": QUOTE}])["items"] == [DECISION]
    quote = "Ara fem servir 304 bases netes"
    assert review(client, version, model, [DECISION], [{**fix, "cita": quote}])["items"] != [DECISION]
    # Una xifra que no surt a la memòria, o un tros que només és part d'una altra xifra.
    invented = [{**fix, "nou": "0,97", "cita": quote}, {**fix, "fals": "80", "nou": "304", "cita": quote}]
    assert review(client, version, model, [DECISION], invented[:1])["items"] == [DECISION]
    assert review(client, version, model, [DECISION], invented[1:])["items"] == [DECISION]


@pytest.mark.parametrize(
    ("answer", "wrong", "right"),
    [  # casos reals: el tros nou repetia el que ja hi havia abans o després
        (
            "Gènere, idiomes i premi. L'esquema té onze camps, i aquests vuit són els que s'avaluen a H1.",
            "aquests vuit són els que s'avaluen a H1",
            "l'esquema té onze camps, vuit s'avaluen i H1 es calcula amb els sis de classificació.",
        ),
        (
            "Amb filtres perfectes hi ha un 0 % d'incompatibles i sense filtres un 41 %.",
            "Amb filtres perfectes hi ha un 0 % d'incompatibles",
            "Amb filtres de referència hi ha un 0 % d'incompatibles i sense filtres un 41 %.",
        ),
        ("Guanyen les regles. És clar.", "les regles", "els models."),
        ("Guanyen les regles escrites a mà.", "les regles", "les regles."),
        ("Guanyen les regles escrites a mà.", "les regles", "les regles escrites"),
    ],
)
def test_review_rejects_a_fix_that_does_not_read_well(model, client, answer, wrong, right):
    version = upload(client, text=f"El sistema Zirconi obté un F1 de 0,91. {right} 0 41")
    item = {**DECISION, "a": answer}
    fix = {"id": 1, "fals": wrong, "nou": right, "cita": QUOTE}
    assert review(client, version, model, [item], [fix]) == {"items": [item], "changes": {"changed": []}}
    good = {**fix, "fals": answer, "nou": "Amb filtres hi ha un 0 % i sense, un 41 %."}
    assert review(client, version, model, [item], [good])["changes"]["changed"] == [item["q"]]


def test_a_decision_follows_its_section_when_the_number_changes(model, client):
    version = upload(client)
    items = [{**DECISION, "section": "6-resultats"}, {**DECISION, "q": "Altra?", "section": "treta"}]
    client.put(f"{URL}/{version}/parts", json={"part": "decisions/Dades", "items": items})
    [part] = client.get(URL).json()["derived"]
    assert [item["section"] for item in part["items"]] == ["5-resultats", ""]


def test_review_does_not_accept_nonsense(model, client):
    version = upload(client)
    ask = {"part": "decisions/Dades", "items": [DECISION]}
    model.reply = "Ho sento, no puc."
    assert client.post(f"{URL}/{version}/review", json=ask).status_code == 503
    assert client.post(f"{URL}/{version}/review", json={**ask, "part": "altres"}).status_code == 400
    bad = {"part": "decisions/Dades", "items": [{"q": "Sola"}]}
    assert client.put(f"{URL}/{version}/parts", json=bad).status_code == 400


def test_glossary_follows_the_memory_but_keeps_your_own_edits(model, client):
    glossary = "/api/v1/glossary/tfm"
    mine = {"term": "BM25", "meaning": "La meva."}
    assert client.put(glossary, json=mine).status_code == 200
    version = upload(client)
    items = [{"term": "Zirconi", "meaning": "El sistema que guanya.", "aliases": ["zr"]}]
    client.put(f"{URL}/{version}/parts", json={"part": "glossary", "items": items})
    terms = {t["term"]: t["meaning"] for t in client.get(glossary).json()}
    assert terms["BM25"] == "La meva."
    assert terms["Zirconi"] == "El sistema que guanya."
    assert client.post(glossary, json={"term": "ZR", "meaning": "x"}).status_code == 409
    assert client.get("/api/v1/glossary/aws").json()


def test_you_can_go_back(model, client):
    first = upload(client)
    second = upload(client, text="Una altra.")
    client.post(f"{URL}/{first}/activate")
    assert client.get(URL).json()["id"] == first
    assert [(v["id"], v["active"]) for v in client.get(f"{URL}/versions").json()] == [(second, False), (first, True)]
    client.delete(f"{URL}/active")
    assert client.get(URL).json() is None
    for _ in range(KEEP + 1):
        last = upload(client)
    kept = client.get(f"{URL}/versions").json()
    assert len(kept) == KEEP and kept[0]["id"] == last


def test_a_memory_published_later_with_the_app_does_not_replace_the_uploaded_one(
    model, client, container
):
    uploaded = upload(client)
    container.tfm_memory._baked.data["imported_at"] = "2999-01-01T00:00:00+00:00"
    assert client.get(URL).json()["id"] == uploaded


def test_only_admins(germa, client):
    assert client.get(URL).status_code == 403
    assert client.post(URL, json=body()).status_code == 403


def test_bedrock_caches_the_document():
    fake = FakeBedrock(TEXT)
    assert _tutor(fake, "haiku-5-5").review("LA MEMÒRIA", "Repassa") == "Hola món"
    [(_, request)] = fake.requests
    cached = {"type": "text", "text": "LA MEMÒRIA", "cache_control": {"type": "ephemeral"}}
    assert request["system"][1] == cached
