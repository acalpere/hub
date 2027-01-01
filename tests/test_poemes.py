"""Poemes (paquet motfinal) incrustat al hub: usa la sessió, els rols i la base de dades del hub."""

import pytest

from acalpere.domain.errors import Unavailable

API = "/api/v1/poemes"


@pytest.fixture(autouse=True)
def poems_writer(container):
    """Cap prova crida el model de debò: per defecte, no està disponible."""

    def closed(system, prompt):
        raise Unavailable("tancat")

    container.poems_writer = closed


def test_poemes_requires_login(client):
    assert client.get(f"{API}/poems").status_code == 401
    assert client.get(f"{API}/words/synonyms?word=feina").status_code == 401


def test_poemes_is_not_open_to_users_without_the_app(germa, client):
    assert client.get(f"{API}/poems").status_code == 403


def test_admin_writes_and_reads_poems(admin, client):
    created = client.post(
        f"{API}/poems", json={"title": "", "body": "\nCom un mar de sal,\nvers dos"}
    )
    assert created.status_code == 201
    poem = created.json()
    assert poem["title"] == "Com un mar de sal"  # títol provisional del primer vers
    saved = client.put(
        f"{API}/poems/{poem['id']}",
        json={"title": "Mar", "body": poem["body"], "status": "finished"},
    )
    assert saved.json()["finished_at"] is not None
    assert [p["title"] for p in client.get(f"{API}/poems").json()] == ["Mar"]
    assert client.delete(f"{API}/poems/{poem['id']}").status_code == 204


def test_a_poem_can_be_prose(admin, client):
    poem = client.post(f"{API}/poems", json={"body": "Un text lligat.", "prose": True}).json()
    assert poem["prose"] is True
    saved = client.put(f"{API}/poems/{poem['id']}", json={"body": "Ara, versos", "prose": False})
    assert saved.json()["prose"] is False


def test_poems_writes_need_the_hub_csrf_header(admin, client):
    r = client.post(f"{API}/poems", json={}, headers={"X-Requested-With": ""})
    assert r.status_code == 403


def test_synonyms_come_from_the_packaged_dictionary(admin, client):
    data = client.get(f"{API}/words/synonyms?word=feina").json()
    assert "tasca" in data["synonyms"]


def test_synonyms_of_a_phrase_come_from_the_model(admin, client, container):
    container.poems_writer = lambda system, prompt: "tendresa\namorosiment\nbon tracte"
    data = client.get(f"{API}/words/synonyms", params={"word": " atenció amable. "}).json()
    assert data["word"] == "atenció amable" and data["poetic"] is True
    assert data["synonyms"] == ["tendresa", "amorosiment", "bon tracte"]


def test_synonyms_of_a_phrase_without_the_model(admin, client):
    url = f"{API}/words/synonyms"
    assert client.get(url, params={"word": "atenció amable"}).status_code == 503
    assert client.get(url, params={"word": "?!"}).status_code == 422


def test_admin_records_and_plays_the_latest_recitation(admin, client):
    poem = client.post(f"{API}/poems", json={"title": "Mar", "body": "vers"}).json()
    url = f"{API}/poems/{poem['id']}/recitation"
    assert client.get(url).status_code == 404
    saved = client.put(url, content=b"OggS-u", headers={"Content-Type": "audio/ogg"})
    assert saved.status_code == 200 and saved.json()["recited_at"]
    client.put(url, content=b"OggS-dos", headers={"Content-Type": "audio/ogg"})
    played = client.get(url)
    assert played.content == b"OggS-dos" and played.headers["content-type"] == "audio/ogg"
    assert client.get(f"{API}/poems").json()[0]["recited_at"]
    bad = client.put(url, content=b"x", headers={"Content-Type": "text/plain"})
    assert bad.status_code == 422
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404


def test_admin_opens_saves_and_closes_a_reference_poem(admin, client):
    poem = client.post(f"{API}/poems", json={"title": "Meu", "body": "vers"}).json()
    created = client.post(f"{API}/poems/{poem['id']}/reference", json={"body": "model"})
    assert created.status_code == 201
    reference = created.json()
    assert reference["status"] == "reference"
    assert client.get(f"{API}/poems/{poem['id']}").json()["reference_id"] == reference["id"]
    again = client.post(f"{API}/poems/{poem['id']}/reference", json={})
    assert again.status_code == 409
    saved = client.put(
        f"{API}/poems/{reference['id']}", json={"title": "Model", "body": "canviat"}
    )
    assert saved.json()["status"] == "reference" and saved.json()["body"] == "canviat"
    assert client.delete(f"{API}/poems/{poem['id']}/reference").status_code == 204
    assert client.get(f"{API}/poems/{poem['id']}").json()["reference_id"] is None
    assert client.delete(f"{API}/poems/{poem['id']}/reference").status_code == 404
    # la referència es queda al repositori, utilitzada per aquest poema
    pool = client.get(f"{API}/references").json()
    assert [(r["id"], r["used_by_title"]) for r in pool] == [(reference["id"], "Meu")]


def test_admin_manages_the_reference_pool(admin, client):
    created = client.post(
        f"{API}/references", json={"title": "Oda", "author": "Aribau", "body": "Adéu-siau"}
    )
    assert created.status_code == 201
    ref = created.json()
    assert ref["author"] == "Aribau" and ref["used_at"] is None
    changed = client.put(
        f"{API}/references/{ref['id']}", json={"title": "Oda", "author": "Aribau", "used": True}
    )
    assert changed.json()["used_at"] is not None
    poem = client.post(f"{API}/poems", json={"title": "Meu", "body": "vers"}).json()
    taken = client.put(f"{API}/poems/{poem['id']}/reference/{ref['id']}")
    assert taken.status_code == 409  # ja utilitzada
    client.put(f"{API}/references/{ref['id']}", json={"title": "Oda", "used": False})
    taken = client.put(f"{API}/poems/{poem['id']}/reference/{ref['id']}")
    assert taken.status_code == 200 and taken.json()["used_by_id"] == poem["id"]
    assert client.delete(f"{API}/references/{ref['id']}").status_code == 204
    assert client.get(f"{API}/poems/{poem['id']}").json()["reference_id"] is None
    assert client.get(f"{API}/references").json() == []
    assert client.delete(f"{API}/references/{poem['id']}").status_code == 404
