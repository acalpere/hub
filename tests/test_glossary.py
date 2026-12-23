"""Glossari de les apps d'estudi: termes inicials, afegir, avisar si ja hi és, editar i treure."""

import pytest
from conftest import login

from acalpere.application.glossary import MAX_MEANING, MAX_TERM, seed_terms
from acalpere.domain.errors import Unavailable
from acalpere.domain.glossary import SECTIONS, term_key


class FakeTutor:
    reply = "«Una definició  breu.»"

    def __init__(self):
        self.calls = []

    def answer(self, service, concept, question, history, max_tokens=900):
        self.calls.append((concept, question))
        if self.reply is None:
            raise Unavailable("El tutor no està disponible ara mateix.")
        return self.reply


@pytest.fixture
def tutor(container, client):
    login(client)
    fake = FakeTutor()
    container.glossary._tutor = fake
    return fake


def terms(client, section="tfm"):
    return {t["term"]: t["meaning"] for t in client.get(f"/api/v1/glossary/{section}").json()}


@pytest.mark.parametrize("section", SECTIONS)
def test_seed_terms_are_short_and_not_repeated(section):
    seeds = seed_terms(section)
    names = [term_key(n) for t in seeds for n in {t.term, *t.aliases}]
    repeated = {n for n in names if names.count(n) > 1 and n}
    assert len(seeds) > 40
    assert not repeated
    assert all(0 < len(t.term) <= MAX_TERM and 0 < len(t.meaning) <= 160 for t in seeds)


def test_added_term_gets_a_brief_explanation(tutor, client):
    body = {"term": " Kruskal-Wallis ", "context": "La prova de Kruskal-Wallis per idioma."}
    created = client.post("/api/v1/glossary/tfm", json=body)
    assert created.status_code == 201
    assert created.json()["meaning"] == "Una definició breu."
    concept, question = tutor.calls[-1]
    assert "Material de consulta" in concept and "per idioma" in question
    assert terms(client)["Kruskal-Wallis"] == "Una definició breu."
    assert "Kruskal-Wallis" not in terms(client, "aws")  # cada app té el seu glossari


def test_a_term_already_there_is_not_repeated(tutor, client):
    for term in ("ndcg@5", "Embeddings", "Best Matching 25", "bm 25"):
        again = client.post("/api/v1/glossary/tfm", json={"term": term})
        assert again.status_code == 409 and "ja és al glossari" in again.json()["error"]
    assert tutor.calls == []


def test_removed_seed_stays_out_and_can_come_back(tutor, client):
    meaning = terms(client)["BM25"]
    url = "/api/v1/glossary/tfm"
    assert client.delete(url, params={"term": "BM25"}).status_code == 204
    assert "BM25" not in terms(client)
    assert client.delete(url, params={"term": "BM25"}).status_code == 404
    assert client.post(url, json={"term": "bm25"}).json() == {
        "term": "BM25", "meaning": meaning, "aliases": []
    }
    assert terms(client)["BM25"] == meaning and tutor.calls == []


def test_own_term_and_edited_meaning(tutor, client):
    url = "/api/v1/glossary/aws"
    client.post(url, json={"term": "Outposts", "meaning": "AWS a casa teva."})
    assert client.put(url, json={"term": "Outposts", "meaning": "Maquinari d'AWS."}).status_code == 200
    assert client.put(url, json={"term": "S3", "meaning": "El meu disc."}).status_code == 200
    assert terms(client, "aws")["Outposts"] == "Maquinari d'AWS."
    assert terms(client, "aws")["S3"] == "El meu disc."
    assert client.delete(url, params={"term": "Outposts"}).status_code == 204
    assert "Outposts" not in terms(client, "aws")


def test_term_is_kept_when_the_tutor_is_down(tutor, client):
    tutor.reply = None
    url = "/api/v1/glossary/gci"
    assert client.post(url, json={"term": "Quòrum"}).json()["meaning"] == ""
    assert client.put(url, json={"term": "Quòrum", "meaning": ""}).status_code == 503
    tutor.reply = "Mínim d'assistents."
    assert client.put(url, json={"term": "Quòrum", "meaning": ""}).json()["meaning"] == "Mínim d'assistents."


def test_bad_requests(tutor, client):
    url = "/api/v1/glossary/tfm"
    assert client.post(url, json={"term": " ?! "}).status_code == 400
    assert client.post(url, json={"term": "a" * (MAX_TERM + 1)}).status_code == 400
    assert client.post(url, json={"term": "Nou", "meaning": "a" * (MAX_MEANING + 1)}).status_code == 400
    assert client.get("/api/v1/glossary/cuina").status_code == 404


def test_only_admins(client):
    assert client.get("/api/v1/glossary/tfm").status_code == 401
    login(client, "Jordi", "altra-clau-prova")
    assert client.get("/api/v1/glossary/tfm").status_code == 403
