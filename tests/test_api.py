import base64
import json
import time

import bcrypt
import pytest
from conftest import TOTP_SECRET, login

from acalpere.security import Totp

PHP_HASH = (
    bcrypt.hashpw(b"altra", bcrypt.gensalt(4)).decode().replace("$2b$", "$2y$", 1)
)  # com els de PHP


def test_health_is_public(client):
    assert client.get("/api/health").json()["status"] == "ok"


def test_api_requires_login(client):
    assert client.get("/api/v1/calendar").status_code == 401
    assert client.get("/api/v1/herencia/pisos").status_code == 401
    assert client.get("/api/v1/hub/sites").status_code == 401


def test_login_wrong_password_and_unknown_user_look_the_same(client):
    a = client.post("/api/v1/auth/login", json={"usuari": "Pere", "clau": "x"})
    b = client.post("/api/v1/auth/login", json={"usuari": "ningu", "clau": "x"})
    assert a.status_code == b.status_code == 401
    assert a.json()["error"] == b.json()["error"] == "Usuari o clau incorrectes."


def test_login_is_case_insensitive_like_the_old_site(client):
    assert login(client, "pere").get("/api/v1/auth/me").json()["role"] == "admin"


def test_old_php_bcrypt_hash_still_works(container, client):
    from acalpere.adapters.persistence import models as m
    from acalpere.adapters.persistence.engine import make_session_factory

    with make_session_factory(container.settings.database_url).begin() as s:
        s.add(m.UserRow(username="Antic", password_hash=PHP_HASH, role="admin"))
    r = client.post("/api/v1/auth/login", json={"usuari": "Antic", "clau": "no-es-aquesta"})
    assert r.status_code == 401  # el hash es llegeix bé i la clau errònia es rebutja


def test_mutations_need_the_csrf_header(client):
    r = client.post("/api/v1/auth/logout", headers={"X-Requested-With": ""})
    assert r.status_code == 403


def test_menu_depends_on_role(admin, client):
    assert [x["name"] for x in client.get("/api/v1/menu").json()] == [
        "Calendari",
        "Herència",
        "Hub",
        "Poemes",
        "Cyrano",
    ]
    client.post("/api/v1/auth/logout")
    login(client, "Jordi", "altra-clau-prova")
    assert [x["name"] for x in client.get("/api/v1/menu").json()] == ["Calendari", "Herència"]


def test_calendar_flow(admin, client):
    day = "2026-02-01"
    r = client.post(
        "/api/v1/calendar/assignment", json={"date": day, "brother_id": 1, "modality_id": 1}
    )
    assert r.json() == {"success": True, "action": "added"}
    # un segon germà al poble: permès
    client.post(
        "/api/v1/calendar/assignment", json={"date": day, "brother_id": 2, "modality_id": 1}
    )
    # a casa amb gent al poble: no
    r = client.post(
        "/api/v1/calendar/assignment", json={"date": day, "brother_id": 3, "modality_id": 2}
    )
    assert r.status_code == 409 and "gent al poble" in r.json()["error"]

    data = client.get("/api/v1/calendar").json()
    assert data["success"] and len(data["assignments"]) == 2
    first = data["assignments"][0]
    assert first["modality_code"] == "poble" and first["nom_germa"] == "Rosa Maria"
    assert first["data_assignacio"] == day
    assert data["last_modification"]["nom_germa"] == "Pere"  # la darrera assignació creada

    # toggle: el mateix germà ho desfà
    r = client.post(
        "/api/v1/calendar/assignment", json={"date": day, "brother_id": 1, "modality_id": 1}
    )
    assert r.json()["action"] == "removed"
    assert len(client.get("/api/v1/calendar").json()["assignments"]) == 1

    actions = [h["accio"] for h in client.get("/api/v1/calendar/history").json()["history"]]
    assert sorted(actions) == ["DELETE", "INSERT", "INSERT"]
    assert client.get("/api/v1/calendar/stats").json()["stats"][0]["total_assignacions"] == 1


def test_calendar_legacy_delete_clears_the_day(admin, client):
    for b in (1, 2):
        client.post(
            "/api/v1/assignment", json={"date": "2026-03-01", "brother_id": b, "modality_id": 1}
        )
    r = client.request("DELETE", "/api/v1/assignment", json={"date": "2026-03-01"})
    assert r.status_code == 200
    assert client.get("/api/v1/calendar").json()["assignments"] == []
    r = client.request("DELETE", "/api/v1/assignment", json={"date": "2026-03-01"})
    assert r.status_code == 404


def test_calendar_export_import_roundtrip(admin, client):
    client.post(
        "/api/v1/assignment", json={"date": "2026-04-01", "brother_id": 1, "modality_id": 1}
    )
    exported = client.get("/api/v1/calendar/export")
    assert "attachment" in exported.headers["content-disposition"]
    client.request("DELETE", "/api/v1/assignment", json={"date": "2026-04-01"})
    r = client.post(
        "/api/v1/calendar/import", files={"file": ("c.json", exported.content, "application/json")}
    )
    assert r.json()["added"] == 1
    assert len(client.get("/api/v1/calendar").json()["assignments"]) == 1


def test_herencia_requires_recent_verification(germa, client, monkeypatch):
    blocked = client.get("/api/v1/herencia/pisos")
    assert blocked.status_code == 403 and blocked.json()["detail"] == "reverify"
    assert client.post("/api/v1/herencia/xat", json={"text": "hola"}).status_code == 403
    bad = client.post("/api/v1/auth/reverify/code", json={"code": "000000"})
    assert bad.status_code == 401
    assert client.get("/api/v1/herencia/pisos").status_code == 403
    ok = client.post("/api/v1/auth/reverify/code", json={"code": Totp().code(TOTP_SECRET)})
    assert ok.status_code == 200
    assert client.get("/api/v1/herencia/pisos").status_code == 200
    # la sessió oberta no n'hi ha prou: passat el temps cal tornar a verificar
    from acalpere.adapters.web import deps

    later = time.time() + 600
    monkeypatch.setattr(deps.time, "time", lambda: later)
    assert client.get("/api/v1/herencia/pisos").status_code == 403


def test_leaving_herencia_revokes_the_verification(germa, client):
    client.post("/api/v1/auth/reverify/code", json={"code": Totp().code(TOTP_SECRET)})
    assert client.get("/api/v1/herencia/pisos").status_code == 200
    client.post("/api/v1/auth/reverify/end")
    assert client.get("/api/v1/herencia/pisos").status_code == 403


def test_reverify_requires_a_session(client):
    assert client.post("/api/v1/auth/reverify/code", json={"code": "123456"}).status_code == 401


def test_herencia(germa, client):
    client.post("/api/v1/auth/reverify/code", json={"code": Totp().code(TOTP_SECRET)})
    pisos = client.get("/api/v1/herencia/pisos").json()
    assert (
        pisos[0]["Fills_codi"] == 1
        and pisos[0]["nom_fill"] == "Pere"
        and pisos[0]["nom_finca"] == "Finca A"
    )
    assert client.get("/api/v1/herencia/repartiment").json()["1"] == {
        "nom": "Pere",
        "patrimoni": 150,
        "rendiment": 10,
    }
    client.post("/api/v1/herencia/reassignar_pis", json={"pis_id": 1, "nou_fill_id": 2})
    assert client.get("/api/v1/herencia/repartiment").json()["2"]["patrimoni"] == 100

    ok = client.post(
        "/api/v1/herencia/guardar_proposta",
        json={"pis_id": 1, "camp": "propostajordi", "fill_id": 2},
    )
    assert ok.status_code == 200
    assert client.get("/api/v1/herencia/pisos").json()[0]["propostajordi"] == 2
    bad = client.post(
        "/api/v1/herencia/guardar_proposta", json={"pis_id": 1, "camp": "taxacio", "fill_id": 2}
    )
    assert bad.status_code == 400  # només es poden escriure els camps de proposta

    client.post(
        "/api/v1/herencia/guardar_proposta",
        json={
            "pis_id": 1,
            "camp": "propostapere",
            "fill_id": 1,
            "codi_fill": 1,
            "llivia": 1,
            "vol": 1,
            "taxacio": 2,
            "valorVol": 200000,
        },
    )
    assert client.get("/api/v1/herencia/parametres/1").json() == {
        "codiFill": 1,
        "vol": 1,
        "valorVol": 200000,
        "llivia": 1,
        "taxacio": "2",
    }
    assert client.get("/api/v1/herencia/parametres/99").json() == {}


def test_herencia_comments_and_chat(germa, client):
    client.post("/api/v1/auth/reverify/code", json={"code": Totp().code(TOTP_SECRET)})
    client.post("/api/v1/herencia/fills/1/comentari", json={"comentari": "Hola"})
    f = client.get("/api/v1/herencia/fills/1").json()
    assert f["comentari"] == "Hola" and f["diaIHora"]
    assert (
        client.post("/api/v1/herencia/fills/99/comentari", json={"comentari": "x"}).status_code
        == 404
    )
    client.post("/api/v1/herencia/xat", json={"autor": "Jordi", "text": "Bon dia"})
    assert client.get("/api/v1/herencia/xat").json()[0]["text"] == "Bon dia"
    assert client.post("/api/v1/herencia/xat", json={"autor": "", "text": "x"}).status_code == 400


def test_hub_management_is_admin_only(germa, client):
    assert client.get("/api/v1/hub/sites").json() == []  # sense autoritzacions no veu res
    body = {"name": "x", "url": "https://x.cat"}
    assert client.post("/api/v1/hub/sites", json=body).status_code == 403
    assert client.get("/api/v1/users").status_code == 403
    assert client.get("/api/v1/users/1/access").status_code == 403
    assert client.put("/api/v1/users/1/access", json={}).status_code == 403


def test_users_only_see_the_sites_and_agents_they_are_granted(client, container):
    login(client)
    s1 = client.post("/api/v1/hub/sites", json={"name": "A", "url": "https://a.cat"}).json()["id"]
    s2 = client.post("/api/v1/hub/sites", json={"name": "B", "url": "https://b.cat"}).json()["id"]
    a1 = client.post("/api/v1/hub/agents", json={"name": "Ag1", "kind": "k"}).json()["id"]
    client.post("/api/v1/hub/agents", json={"name": "Ag2", "kind": "k"})
    assert len(client.get("/api/v1/hub/sites").json()) == 2 + 6  # ho veu tot (6 de projectes)
    jordi = next(u["id"] for u in client.get("/api/v1/users").json() if u["username"] == "Jordi")
    r = client.put(f"/api/v1/users/{jordi}/access", json={"site_ids": [s1], "agent_ids": [a1]})
    assert r.json() == {
        "site_ids": [s1],
        "agent_ids": [a1],
        "work_agent_ids": [],
        "content_ids": [],
    }
    assert client.put(f"/api/v1/users/{jordi}/access", json={"site_ids": [999]}).status_code == 400
    assert client.put("/api/v1/users/999/access", json={}).status_code == 404
    client.post("/api/v1/auth/logout")

    login(client, "Jordi", "altra-clau-prova")
    assert [s["id"] for s in client.get("/api/v1/hub/sites").json()] == [s1]
    assert [a["id"] for a in client.get("/api/v1/hub/agents").json()] == [a1]
    assert s2 not in [s["id"] for s in client.get("/api/v1/hub/sites").json()]


def test_hub_sites_and_agents(admin, client):
    r = client.post(
        "/api/v1/hub/sites", json={"name": "acalpere.cat", "url": "https://acalpere.cat"}
    )
    assert r.status_code == 201
    site_id = r.json()["id"]
    assert client.post("/api/v1/hub/sites", json={"name": "x", "url": "ftp://x"}).status_code == 400
    r = client.post(
        "/api/v1/hub/agents",
        json={
            "name": "Màrqueting",
            "kind": "marketing",
            "site_id": site_id,
            "config": {"canal": "instagram"},
        },
    )
    assert r.status_code == 201 and r.json()["config"] == {"canal": "instagram"}
    agent_id = r.json()["id"]
    r = client.patch(f"/api/v1/hub/agents/{agent_id}", json={"enabled": False})
    assert r.json()["enabled"] is False and r.json()["name"] == "Màrqueting"
    assert (
        client.post(
            "/api/v1/hub/agents", json={"name": "a", "kind": "k", "site_id": 99}
        ).status_code
        == 400
    )
    assert client.delete(f"/api/v1/hub/sites/{site_id}").status_code == 204
    assert client.get(f"/api/v1/hub/agents/{agent_id}").json()["site_id"] is None  # SET NULL
    assert client.delete("/api/v1/hub/agents/999").status_code == 404


def test_user_management(admin, client):
    r = client.post(
        "/api/v1/users", json={"username": "Nou", "password": "una-clau-llarga", "role": "germa"}
    )
    assert r.status_code == 201
    assert (
        client.post(
            "/api/v1/users",
            json={"username": "nou", "password": "una-clau-llarga", "role": "germa"},
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/v1/users", json={"username": "X", "password": "curta", "role": "germa"}
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/v1/users", json={"username": "Y", "password": "una-clau-llarga", "role": "root"}
        ).status_code
        == 422
    )


def test_change_password(admin, client):
    assert (
        client.post(
            "/api/v1/auth/password", json={"actual": "malament", "nova": "una-clau-nova-1"}
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/password", json={"actual": "clau-de-prova", "nova": "una-clau-nova-1"}
        ).status_code
        == 200
    )
    client.post("/api/v1/auth/logout")
    login(client, "Pere", "una-clau-nova-1")


def test_user_can_update_only_their_own_profile(germa, client):
    r = client.put(
        "/api/v1/auth/profile",
        json={
            "first_name": "Jordi",
            "last_name": "Vilarasau",
            "email": "jordi@example.com",
            "phone": "+34 600 111 222",
        },
    )
    assert r.status_code == 200
    assert r.json()["username"] == "Jordi"
    assert r.json()["role"] == "germa"
    assert r.json()["last_name"] == "Vilarasau"
    assert client.get("/api/v1/auth/me").json()["email"] == "jordi@example.com"
    assert (
        client.put(
            "/api/v1/auth/profile",
            json={"first_name": "Jordi", "email": "no-és-un-correu"},
        ).status_code
        == 400
    )


def test_set_role_removes_admin_access(container, client):
    login(client, "Jordi", "altra-clau-prova")
    assert client.get("/api/v1/users").status_code == 403
    container.auth.set_role("jordi", "admin")
    assert client.get("/api/v1/users").status_code == 200
    container.auth.set_role("Jordi", "germa")
    assert client.get("/api/v1/users").status_code == 403


def test_admin_password_reset(container, client):
    container.auth.reset_password("jordi", "una-clau-nova-2")
    assert (
        client.post(
            "/api/v1/auth/login", json={"usuari": "Jordi", "clau": "altra-clau-prova"}
        ).status_code
        == 401
    )
    login(client, "Jordi", "una-clau-nova-2")


def test_password_alone_does_not_open_a_session(client):
    r = client.post("/api/v1/auth/login", json={"usuari": "Pere", "clau": "clau-de-prova"})
    assert r.json() == {"status": "mfa_required"}
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.post("/api/v1/auth/mfa", json={"code": "000000"}).status_code == 401
    assert client.get("/api/v1/auth/me").status_code == 401


def test_mfa_without_password_is_rejected(client):
    assert client.post("/api/v1/auth/mfa", json={"code": "123456"}).status_code == 401


def test_mfa_attempts_are_limited(client):
    client.post("/api/v1/auth/login", json={"usuari": "Pere", "clau": "clau-de-prova"})
    for _ in range(5):
        client.post("/api/v1/auth/mfa", json={"code": "000000"})
    good = Totp().code(TOTP_SECRET)
    assert client.post("/api/v1/auth/mfa", json={"code": good}).status_code == 401


def test_user_without_totp_must_enroll_before_getting_in(container, client):
    user = container.auth.create("Nova", "clau-nova-1234", "germa")
    r = client.post("/api/v1/auth/login", json={"usuari": "Nova", "clau": "clau-nova-1234"})
    assert r.json() == {"status": "mfa_setup"}
    assert client.get("/api/v1/auth/me").status_code == 401
    secret = client.post("/api/v1/auth/mfa/setup").json()["secret"]
    assert client.post("/api/v1/auth/mfa/enable", json={"code": "000000"}).status_code == 401
    r = client.post("/api/v1/auth/mfa/enable", json={"code": Totp().code(secret)})
    assert r.status_code == 200 and r.json()["id"] == user.id
    assert client.get("/api/v1/auth/me").status_code == 200


def test_totp_matches_rfc6238_vector():
    # RFC 6238, SHA-1, T=59 s: 94287082 (8 xifres) -> els 6 últims: 287082
    assert Totp().code("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", at=59) == "287082"


def test_passkey_login_needs_a_known_origin_and_challenge(client):
    assert client.post("/api/v1/auth/passkey/options").status_code == 401  # sense Origin
    r = client.post("/api/v1/auth/passkey/options", headers={"Origin": "https://acalpere.cat"})
    assert r.status_code == 200 and r.json()["rpId"] == "acalpere.cat"
    bad = client.post(
        "/api/v1/auth/passkey/login",
        json={"credential": {"id": "desconeguda"}},
        headers={"Origin": "https://acalpere.cat"},
    )
    assert bad.status_code == 401
    assert client.get("/api/v1/auth/me").status_code == 401


def test_passkey_management_requires_login(client):
    assert client.get("/api/v1/auth/passkeys").status_code == 401
    assert client.post("/api/v1/auth/passkeys/options").status_code == 401


def test_new_user_role_sees_only_what_is_granted(client, container):
    container.auth.create("Visita", "clau-visita-1234", "usuari")
    from conftest import TOTP_SECRET

    container.mfa._users.set_totp_secret(container.auth.list_users()[-1].id, TOTP_SECRET)
    login(client)
    uid = next(u["id"] for u in client.get("/api/v1/users").json() if u["username"] == "Visita")
    cal = next(c["id"] for c in client.get("/api/v1/contents").json() if c["name"] == "Calendari")
    ag = client.post("/api/v1/hub/agents", json={"name": "Ag", "kind": "k"}).json()["id"]
    client.post("/api/v1/auth/logout")

    login(client, "Visita", "clau-visita-1234")
    assert client.get("/api/v1/menu").json() == []
    assert client.get("/api/v1/calendar").status_code == 403
    client.post("/api/v1/auth/logout")

    login(client)
    body = {"content_ids": [cal], "work_agent_ids": [ag]}
    assert client.put(f"/api/v1/users/{uid}/access", json=body).json()["agent_ids"] == [ag]
    client.post("/api/v1/auth/logout")

    login(client, "Visita", "clau-visita-1234")
    assert [c["name"] for c in client.get("/api/v1/menu").json()] == ["Calendari"]
    assert client.get("/api/v1/calendar").status_code == 200
    r = client.put(f"/api/v1/hub/agents/{ag}/enabled", json={"enabled": False})
    assert r.status_code == 200 and r.json()["enabled"] is False
    assert client.patch(f"/api/v1/hub/agents/{ag}", json={"name": "x"}).status_code == 403


def test_viewing_an_agent_does_not_allow_working_with_it(client, container):
    login(client)
    ag = client.post("/api/v1/hub/agents", json={"name": "Ag", "kind": "k"}).json()["id"]
    jordi = next(u["id"] for u in client.get("/api/v1/users").json() if u["username"] == "Jordi")
    client.put(f"/api/v1/users/{jordi}/access", json={"agent_ids": [ag]})
    client.post("/api/v1/auth/logout")
    login(client, "Jordi", "altra-clau-prova")
    assert len(client.get("/api/v1/hub/agents").json()) == 1
    assert (
        client.put(f"/api/v1/hub/agents/{ag}/enabled", json={"enabled": False}).status_code == 403
    )


def test_edit_user_profile_and_keep_one_admin(client):
    login(client)
    users = {u["username"]: u["id"] for u in client.get("/api/v1/users").json()}
    body = {
        "username": "Jordi V",
        "role": "germa",
        "first_name": "Jordi",
        "last_name": "Vilarasau",
        "email": "jordi@example.com",
        "phone": "+34 600 111 222",
    }
    r = client.put(f"/api/v1/users/{users['Jordi']}", json=body)
    assert r.status_code == 200 and r.json()["last_name"] == "Vilarasau"
    assert client.get("/api/v1/users").json()[1]["email"] == "jordi@example.com"
    assert (
        client.put(f"/api/v1/users/{users['Jordi']}", json={**body, "email": "no"}).status_code
        == 400
    )
    assert (
        client.put(f"/api/v1/users/{users['Jordi']}", json={**body, "phone": "abc"}).status_code
        == 400
    )
    assert (
        client.put(f"/api/v1/users/{users['Jordi']}", json={**body, "username": "pere"}).status_code
        == 409
    )
    assert client.put("/api/v1/users/999", json=body).status_code == 404
    # l'únic administrador no es pot degradar
    assert (
        client.put(f"/api/v1/users/{users['Pere']}", json={**body, "username": "Pere"}).status_code
        == 400
    )
    # només administradors
    client.post("/api/v1/auth/logout")
    login(client, "Jordi V", "altra-clau-prova")
    assert client.put(f"/api/v1/users/{users['Jordi']}", json=body).status_code == 403


def test_create_user_with_profile(admin, client):
    r = client.post(
        "/api/v1/users",
        json={
            "username": "Laia",
            "password": "una-clau-llarga",
            "role": "usuari",
            "first_name": "Laia",
            "last_name": "Puig",
            "email": "laia@example.com",
            "phone": "600123123",
        },
    )
    assert r.status_code == 201 and r.json()["first_name"] == "Laia"


def test_old_sessions_without_mfa_are_not_valid(client):
    import base64
    import json

    from itsdangerous import TimestampSigner

    login(client)
    assert client.get("/api/v1/auth/me").status_code == 200
    # una galeta antiga: només `uid`, sense la versió de sessió
    signer = TimestampSigner("test")
    data = base64.b64encode(json.dumps({"uid": 1}).encode())
    client.cookies.set("acalpere_session", signer.sign(data).decode())
    assert client.get("/api/v1/auth/me").status_code == 401


def test_passkeys_are_admin_only(germa, client):
    assert client.get("/api/v1/auth/passkeys").status_code == 403
    assert client.post("/api/v1/auth/passkeys/options").status_code == 403


def test_passkey_origin_accepts_the_domain_and_its_subdomains_only(settings, container):
    from fastapi.testclient import TestClient

    from acalpere.adapters.web.app import create_app

    container.settings = settings.model_copy(update={"rp_id": "acalpere.cat"})
    c = TestClient(
        create_app(container.settings, container), headers={"X-Requested-With": "acalpere"}
    )

    def options(origin):
        return c.post("/api/v1/auth/passkey/options", headers={"Origin": origin})

    for origin in ("https://acalpere.cat", "https://www.acalpere.cat"):
        r = options(origin)
        assert r.status_code == 200 and r.json()["rpId"] == "acalpere.cat"
    for origin in (
        "https://dev.acalpere.com",
        "https://malacalpere.cat",
        "https://x.cloudfront.net",
    ):
        r = options(origin)
        assert r.status_code == 401 and "acalpere.cat" in r.json()["error"]


def test_verses_crud_and_random(admin, client):
    assert client.get("/api/v1/verses/random").json() is None
    a = client.post("/api/v1/verses", json={"text": "  El nas que quan arribo   ja fa un quart  "})
    assert a.status_code == 201 and a.json()["text"] == "El nas que quan arribo ja fa un quart"
    b = client.post("/api/v1/verses", json={"text": "Un petó de maduixa"}).json()
    assert client.post("/api/v1/verses", json={"text": "  "}).status_code == 400
    # amb dos versos, el que ja es veu no es repeteix
    for _ in range(10):
        assert client.get(f"/api/v1/verses/random?exclude={b['id']}").json()["id"] == a.json()["id"]
    r = client.put(f"/api/v1/verses/{b['id']}", json={"text": "Canviat"})
    assert r.json()["text"] == "Canviat"
    assert len(client.get("/api/v1/verses").json()) == 2
    assert client.delete(f"/api/v1/verses/{b['id']}").status_code == 204
    assert client.delete(f"/api/v1/verses/{b['id']}").status_code == 404


def test_verses_are_managed_only_by_admins(germa, client):
    assert client.get("/api/v1/verses/random").status_code == 200  # el veu tothom
    assert client.get("/api/v1/verses").status_code == 403
    assert client.post("/api/v1/verses", json={"text": "x"}).status_code == 403


def test_mfa_key_can_be_shown_again_with_a_valid_code(admin, client):
    assert client.post("/api/v1/auth/mfa/key", json={"code": "000000"}).status_code == 401
    r = client.post("/api/v1/auth/mfa/key", json={"code": Totp().code(TOTP_SECRET)})
    assert r.status_code == 200
    assert r.json()["secret"] == TOTP_SECRET and TOTP_SECRET in r.json()["uri"]


class FakeTutor:
    def __init__(self):
        self.calls = []

    reply = "Resposta"

    def answer(self, service, concept, question, history, max_tokens=900):
        self.calls.append((service, concept, question, history))
        return self.reply


def test_study_tutors_accept_selected_fragments(admin, client, container):
    """«Explica-m'ho» envia fins a tres fragments de 1500 caràcters a qualsevol app d'estudi."""
    question = "Explica'm això.\n\n" + "\n\n".join(f"FRAGMENT:\n«{'a' * 1500}»" for _ in range(3))
    for path, service in (
        ("/api/v1/aws/tutor", container.tutor),
        ("/api/v1/gci/tutor", container.gci_tutor),
        ("/api/v1/tfm/tutor", container.tfm_tutor),
    ):
        tutor = FakeTutor()
        service._tutor = tutor
        response = client.post(path, json={"question": question})
        assert response.status_code == 200, (path, response.text)
        assert question in tutor.calls[-1][2]


def test_aws_tutor_answers_and_is_admin_only(admin, client, container):
    tutor = FakeTutor()
    container.tutor._tutor = tutor
    body = {"service": "VPC", "concept": "Taules de rutes", "question": "", "history": []}
    r = client.post("/api/v1/aws/tutor", json=body)
    assert r.status_code == 200 and r.json() == {"answer": "Resposta"}
    assert tutor.calls[0][2].startswith("Explica-ho amb més detall")  # pregunta per defecte
    body = {**body, "question": "I amb NAT?", "history": [{"role": "assistant", "text": "x"}]}
    assert client.post("/api/v1/aws/tutor", json=body).status_code == 200
    assert tutor.calls[1][3] == [("assistant", "x")]
    # sense concepte ni pregunta no hi ha res a respondre; amb pregunta és una consulta lliure
    assert client.post("/api/v1/aws/tutor", json={"question": " "}).status_code == 400
    free = {"question": "Què és un NAT?", "level": "basic"}
    assert client.post("/api/v1/aws/tutor", json=free).status_code == 200
    assert "bàsic" in tutor.calls[-1][2] and tutor.calls[-1][0] == "AWS"
    assert client.post("/api/v1/aws/tutor", json={**free, "level": "x"}).status_code == 400


def test_aws_tutor_unavailable_is_a_503(admin, client, container):
    from acalpere.domain.errors import Unavailable

    class Broken:
        def answer(self, *a, **k):
            raise Unavailable("no")

    container.tutor._tutor = Broken()
    body = {"service": "VPC", "concept": "x"}
    assert client.post("/api/v1/aws/tutor", json=body).status_code == 503


def test_aws_tutor_is_closed_to_non_admins(germa, client):
    assert (
        client.post("/api/v1/aws/tutor", json={"service": "a", "concept": "b"}).status_code == 403
    )


def test_verse_limit_and_font_sizes_are_configurable(admin, client):
    cfg = client.get("/api/v1/verses/settings").json()
    assert cfg == {"max_length": 70, "font_large": 1.05, "font_small": 0.8}
    assert client.post("/api/v1/verses", json={"text": "a" * 70}).status_code == 201
    r = client.post("/api/v1/verses", json={"text": "a" * 71})
    assert r.status_code == 400 and "70" in r.json()["error"]
    new = {"max_length": 120, "font_large": 1.2, "font_small": 0.7}
    assert client.put("/api/v1/verses/settings", json=new).json() == new
    assert client.get("/api/v1/verses/settings").json() == new
    assert (
        client.post("/api/v1/verses", json={"text": "a" * 120}).status_code == 201
    )  # pren el camp
    assert client.post("/api/v1/verses", json={"text": "a" * 121}).status_code == 400
    for bad in ({**new, "max_length": 5}, {**new, "font_small": 9}, {**new, "font_large": 0.1}):
        assert client.put("/api/v1/verses/settings", json=bad).status_code == 400


def test_verse_settings_are_read_by_all_but_changed_by_admins(germa, client):
    assert client.get("/api/v1/verses/settings").status_code == 200
    body = {"max_length": 50, "font_large": 1, "font_small": 1}
    assert client.put("/api/v1/verses/settings", json=body).status_code == 403


def test_aws_explain_uses_the_chosen_level(admin, client, container):
    tutor = FakeTutor()
    container.tutor._tutor = tutor
    r = client.post("/api/v1/aws/explain", json={"topic": "VPC", "level": "pro"})
    assert r.status_code == 200 and r.json() == {"answer": "Resposta"}
    assert "professional" in tutor.calls[0][2]
    assert (
        client.post("/api/v1/aws/explain", json={"topic": "VPC", "level": "x"}).status_code == 400
    )
    assert (
        client.post("/api/v1/aws/explain", json={"topic": " ", "level": "pro"}).status_code == 400
    )


def test_aws_quiz_returns_question_and_answer_cards(admin, client, container):
    tutor = FakeTutor()
    tutor.reply = (
        'Aquí tens:\n```json\n[{"pregunta": "P1", "resposta": "R1"},'
        ' {"pregunta": "P2", "resposta": "R2"}, {"pregunta": "P3", "resposta": "R3"}]\n```'
    )
    container.tutor._tutor = tutor
    body = {"topic": "S3", "level": "pro", "count": 2}
    r = client.post("/api/v1/aws/quiz", json=body)
    assert r.status_code == 200
    assert r.json()["cards"] == [
        {"question": "P1", "answer": "R1"},
        {"question": "P2", "answer": "R2"},
    ]
    assert client.post("/api/v1/aws/quiz", json={**body, "count": 99}).status_code == 400
    tutor.reply = "no és json"
    assert client.post("/api/v1/aws/quiz", json=body).status_code == 503


def test_tutor_messages_alternate_roles():
    from acalpere.adapters.tutor import build_messages

    msgs = build_messages("VPC", "Rutes", "I amb NAT?", [("assistant", "Resposta 1")])
    assert [r for r, _ in msgs] == ["user", "assistant", "user"]
    first = build_messages("VPC", "Rutes", "Q", [])  # context i pregunta, units en un sol missatge
    assert len(first) == 1 and first[0][1].endswith("Q")
    assert [r for r, _ in build_messages("a", "b", "c", [("user", "x"), ("assistant", "y")])] == [
        "user",
        "assistant",
        "user",
    ]


NEED_JSON = (
    '{"frase": "Poca latència", "explicacio": "Respondre ràpid.", "serveis": ['
    '{"nom": "CloudFront", "per_que": "Cau a la vora."}, {"nom": "", "per_que": "x"}]}'
)


def test_aws_custom_needs_are_created_with_the_tutor(admin, client, container):
    tutor = FakeTutor()
    tutor.reply = "Aquí va:\n" + NEED_JSON
    container.aws_notes._tutor = tutor
    r = client.post("/api/v1/aws/needs", json={"name": "  Latència   extrema "})
    assert r.status_code == 201
    need = r.json()
    assert need["name"] == "Latència extrema" and need["slug"] == f"x{need['id']}"
    assert need["services"] == [{"name": "CloudFront", "why": "Cau a la vora."}]
    assert client.get("/api/v1/aws/needs").json()[0]["id"] == need["id"]
    assert client.post("/api/v1/aws/needs", json={"name": "latència EXTREMA"}).status_code == 409
    assert client.post("/api/v1/aws/needs", json={"name": "ab"}).status_code == 400
    tutor.reply = "res"
    assert client.post("/api/v1/aws/needs", json={"name": "Una altra"}).status_code == 503
    assert client.delete(f"/api/v1/aws/needs/{need['id']}").status_code == 204
    assert client.delete(f"/api/v1/aws/needs/{need['id']}").status_code == 404


def test_aws_marks_are_saved_per_user_and_validated(admin, client):
    assert client.get("/api/v1/aws/marks").json() == {}
    assert client.put("/api/v1/aws/marks", json={"key": "need:latencia", "level": 4}).json() == {
        "need:latencia": 4
    }
    client.put("/api/v1/aws/marks", json={"key": "need:latencia", "level": 1})
    assert client.get("/api/v1/aws/marks").json() == {"need:latencia": 1}
    assert (
        client.put("/api/v1/aws/marks", json={"key": "need:latencia", "level": 9}).status_code
        == 400
    )
    assert client.put("/api/v1/aws/marks", json={"key": "altre", "level": 1}).status_code == 400
    client.put("/api/v1/aws/marks", json={"key": "need:latencia", "level": 0})
    assert client.get("/api/v1/aws/marks").json() == {}


def test_aws_saved_answers_drawer(admin, client):
    r = client.post(
        "/api/v1/aws/saved", json={"question": "  Què és un NAT? ", "answer": "Tradueix adreces."}
    )
    assert r.status_code == 201 and r.json()["question"] == "Què és un NAT?"
    saved = client.get("/api/v1/aws/saved").json()
    assert [s["answer"] for s in saved] == ["Tradueix adreces."]
    assert (
        client.post("/api/v1/aws/saved", json={"question": " ", "answer": "x"}).status_code == 400
    )
    assert client.delete(f"/api/v1/aws/saved/{saved[0]['id']}").status_code == 204
    assert client.delete(f"/api/v1/aws/saved/{saved[0]['id']}").status_code == 404
    assert client.get("/api/v1/aws/saved").json() == []


def test_aws_saved_answers_are_closed_to_non_admins(germa, client):
    assert client.get("/api/v1/aws/saved").status_code == 403


def test_tfm_tutor_uses_memory_context_and_is_admin_only(admin, client, container):
    tutor = FakeTutor()
    container.tfm_tutor._tutor = tutor
    body = {
        "topic": "Athena o Redshift",
        "concept": "decisió d'arquitectura",
        "question": "Per què no Redshift?",
        "history": [],
    }
    response = client.post("/api/v1/tfm/tutor", json=body)
    assert response.status_code == 200 and response.json() == {"answer": "Resposta"}
    assert tutor.calls[-1][0] == "TFM Arseligendi"
    assert "Athena" in tutor.calls[-1][1] and "memòria" in tutor.calls[-1][1]
    assert client.post("/api/v1/tfm/tutor", json={"question": " "}).status_code == 400


def test_tfm_study_state_is_separate_from_aws(admin, client):
    assert client.put("/api/v1/tfm/marks", json={"key": "concept:bm25", "level": 3}).json() == {
        "concept:bm25": 3
    }
    assert client.get("/api/v1/aws/marks").json() == {}
    saved = client.post(
        "/api/v1/tfm/saved",
        json={"question": "Què mesura NDCG?", "answer": "La qualitat del rànquing."},
    ).json()
    assert client.get("/api/v1/tfm/saved").json()[0]["id"] == saved["id"]
    assert client.get("/api/v1/aws/saved").json() == []
    assert client.delete(f"/api/v1/tfm/saved/{saved['id']}").status_code == 204


def test_tfm_quiz_is_grounded_in_the_memory(admin, client, container):
    tutor = FakeTutor()
    tutor.reply = '[{"pregunta": "Per què BM25?", "resposta": "És el baseline."}]'
    container.tfm_tutor._tutor = tutor
    response = client.post(
        "/api/v1/tfm/quiz", json={"topic": "P2", "level": "pro", "count": 1}
    )
    assert response.status_code == 200
    assert response.json()["cards"] == [
        {"question": "Per què BM25?", "answer": "És el baseline."}
    ]
    assert "Memòria del TFM" in tutor.calls[-1][1]


def test_tfm_is_closed_to_non_admins(germa, client):
    assert client.get("/api/v1/tfm/marks").status_code == 403
    assert client.post("/api/v1/tfm/tutor", json={"question": "Què és P1?"}).status_code == 403


def test_gci_tutor_uses_program_context(admin, client, container):
    tutor = FakeTutor()
    container.gci_tutor._tutor = tutor
    body = {
        "topic": "Bloc 4 · Tema 12 · Seguretat en xarxes",
        "concept": "criptografia, signatura i VPN",
        "question": "Què he de dominar per a l'examen?",
        "history": [],
    }
    response = client.post("/api/v1/gci/tutor", json=body)
    assert response.status_code == 200 and response.json() == {"answer": "Resposta"}
    assert tutor.calls[-1][0] == "Oposicions GSI A2 2026"
    assert "Seguretat en xarxes" in tutor.calls[-1][1]
    assert "FONT OFICIAL" in tutor.calls[-1][1]


def test_gci_study_state_is_separate_from_aws_and_tfm(admin, client):
    result = client.put(
        "/api/v1/gci/marks", json={"key": "topic:b2-t8", "level": 3}
    ).json()
    assert result == {"topic:b2-t8": 3}
    assert client.get("/api/v1/aws/marks").json() == {}
    assert client.get("/api/v1/tfm/marks").json() == {}
    saved = client.post(
        "/api/v1/gci/saved",
        json={"question": "Què diferencia OSI i TCP/IP?", "answer": "Les capes i el model."},
    ).json()
    assert client.get("/api/v1/gci/saved").json()[0]["id"] == saved["id"]
    assert client.get("/api/v1/aws/saved").json() == []
    assert client.get("/api/v1/tfm/saved").json() == []
    assert client.delete(f"/api/v1/gci/saved/{saved['id']}").status_code == 204


def test_gci_quiz_is_grounded_in_the_program(admin, client, container):
    tutor = FakeTutor()
    tutor.reply = '[{"pregunta": "Què és CIDR?", "resposta": "Adreçament per prefix."}]'
    container.gci_tutor._tutor = tutor
    response = client.post(
        "/api/v1/gci/quiz", json={"topic": "Models TCP/IP i OSI", "level": "pro", "count": 1}
    )
    assert response.status_code == 200
    assert response.json()["cards"] == [
        {"question": "Què és CIDR?", "answer": "Adreçament per prefix."}
    ]
    assert "Programa i mapa d'estudi" in tutor.calls[-1][1]


def test_gci_highlights_are_kept_per_user(admin, client):
    created = client.post(
        "/api/v1/gci/highlights",
        json={"topic": "b1-t1", "part": 2, "text": "  El Rei   sanciona les lleis "},
    )
    assert created.status_code == 201
    item = created.json()
    assert (item["topic"], item["part"], item["text"]) == ("b1-t1", 2, "El Rei sanciona les lleis")
    assert [h["id"] for h in client.get("/api/v1/gci/highlights").json()] == [item["id"]]
    bad = client.post("/api/v1/gci/highlights", json={"topic": "x", "part": 0, "text": "abc"})
    assert bad.status_code == 400
    assert client.delete(f"/api/v1/gci/highlights/{item['id']}").status_code == 204
    assert client.get("/api/v1/gci/highlights").json() == []


def test_gci_test_from_highlights_returns_checked_questions(admin, client, container):
    tutor = FakeTutor()
    tutor.reply = (
        '[{"pregunta": "Qui sanciona les lleis?", "opcions": ["El Rei", "Les Corts", '
        '"El Govern", "El TC"], "correcta": 0, "explicacions": ["Art. 62 CE.", "No.", "No.", '
        '"No."], "tema": "Bloc 1 · Tema 1"}, {"pregunta": "Incompleta", "opcions": ["a"]}]'
    )
    container.gci_tutor._tutor = tutor
    body = {"material": "Tema 1: El Rei sanciona i promulga les lleis.", "count": 2,
            "avoid": ["Qui convoca eleccions?"]}
    response = client.post("/api/v1/gci/test", json=body)
    assert response.status_code == 200
    questions = response.json()["questions"]
    assert len(questions) == 1 and questions[0]["correct"] == 0
    assert questions[0]["options"][0] == "El Rei"
    assert "FRAGMENTS SUBRATLLATS" in tutor.calls[-1][1]
    assert "Qui convoca eleccions?" in tutor.calls[-1][2]
    assert "nivell" in tutor.calls[-1][2].lower()
    empty = client.post("/api/v1/gci/test", json={"material": " ", "count": 2})
    assert empty.status_code == 400


def test_aws_highlights_and_review_test(admin, client, container):
    created = client.post(
        "/api/v1/aws/highlights",
        json={"topic": "service:ec2", "part": 1, "text": "Les Spot poden ser interrompudes"},
    )
    assert created.status_code == 201
    item = created.json()
    assert [h["id"] for h in client.get("/api/v1/aws/highlights").json()] == [item["id"]]
    assert client.get("/api/v1/gci/highlights").json() == []
    bad = client.post("/api/v1/aws/highlights", json={"topic": "b1-t1", "part": 0, "text": "abc"})
    assert bad.status_code == 400
    tutor = FakeTutor()
    tutor.reply = (
        '[{"pregunta": "Quina opció redueix cost?", "opcions": ["Spot", "On-Demand", '
        '"Dedicated Hosts", "Reserved"], "correcta": 0, "explicacions": ["Sí.", "No.", "No.", '
        '"No."], "tema": "EC2"}]'
    )
    container.tutor._tutor = tutor
    response = client.post(
        "/api/v1/aws/test", json={"material": "EC2: Spot", "count": 1, "avoid": []}
    )
    assert response.status_code == 200
    assert response.json()["questions"][0]["options"][0] == "Spot"
    assert "Solutions Architect" in tutor.calls[-1][2]
    assert client.delete(f"/api/v1/aws/highlights/{item['id']}").status_code == 204


def test_highlights_work_on_any_page_for_any_user(germa, client):
    created = client.post("/api/v1/highlights", json={"page": "/cyrano", "text": " Mon  panache "})
    assert created.status_code == 201
    item = created.json()
    assert (item["topic"], item["text"]) == ("/cyrano", "Mon panache")
    assert [h["id"] for h in client.get("/api/v1/highlights").json()] == [item["id"]]
    bad = client.post("/api/v1/highlights", json={"page": "http://x", "text": "abc"})
    assert bad.status_code == 400
    # la mateixa frase pot sortir més avall: cada aparició és un subratllat diferent, però no es repeteix
    second = client.post("/api/v1/highlights", json={"page": "/cyrano", "text": "Mon panache", "part": 2})
    assert second.status_code == 201 and second.json()["part"] == 2
    again = client.post("/api/v1/highlights", json={"page": "/cyrano", "text": "Mon panache", "part": 2})
    assert again.status_code == 400
    client.delete(f"/api/v1/highlights/{second.json()['id']}")
    assert client.delete(f"/api/v1/highlights/{item['id']}").status_code == 204
    assert client.get("/api/v1/highlights").json() == []


def test_highlights_work_on_assistant_answers(germa, client):
    page = "/tfm/repas#assistent"
    text = "B1 supera tots els models entrenats a validació creuada (F1 macro de 0,516)"
    created = client.post("/api/v1/highlights", json={"page": page, "text": text, "part": 1})
    assert created.status_code == 201
    assert (created.json()["topic"], created.json()["text"]) == (page, text)
    assert [h["topic"] for h in client.get("/api/v1/highlights").json()] == [page]
    popup = {"page": "/gci/temari/b1-t1#finestra", "text": "Article 62"}
    assert client.post("/api/v1/highlights", json=popup).status_code == 201
    bad = client.post("/api/v1/highlights", json={"page": "/tfm/repas#altre", "text": "abc"})
    assert bad.status_code == 400


def test_gci_is_closed_to_non_admins(germa, client):
    assert client.get("/api/v1/gci/marks").status_code == 403
    assert client.post("/api/v1/gci/tutor", json={"question": "Què és TCP?"}).status_code == 403


def test_aws_professional_exam_questions_and_misses(admin, client, container):
    tutor = FakeTutor()
    tutor.reply = (
        '[{"pregunta": "Una empresa amb 40 comptes vol...", "opcions": ["Transit Gateway", '
        '"VPC peering", "VPN", "PrivateLink"], "correcta": 0, "explicacions": ["Sí.", "No.", '
        '"No.", "No."], "tema": "Transit Gateway"}]'
    )
    container.tutor._tutor = tutor
    body = {"domain": "org", "count": 1, "seed": 0, "avoid": ["Una altra pregunta"]}
    response = client.post("/api/v1/aws/exam", json=body)
    assert response.status_code == 200
    question = response.json()["questions"][0]
    assert question["domain"] == "org" and question["correct"] == 0
    prompt = tutor.calls[-1][2]
    assert "SAP-C02" in prompt and "Transit Gateway" in prompt and "Una altra pregunta" in prompt
    assert client.post("/api/v1/aws/exam", json={**body, "domain": "x"}).status_code == 400
    assert client.post("/api/v1/aws/exam", json={**body, "count": 9}).status_code == 400
    # les fallades es guarden una sola vegada i es poden treure
    miss = {"domain": "org", "question": {k: question[k] for k in (
        "question", "options", "correct", "explanations", "topic")}}  # fmt: skip
    first = client.post("/api/v1/aws/exam/misses", json=miss)
    assert first.status_code == 201
    assert client.post("/api/v1/aws/exam/misses", json=miss).json()["id"] == first.json()["id"]
    listed = client.get("/api/v1/aws/exam/misses").json()
    assert [m["id"] for m in listed] == [first.json()["id"]] and listed[0]["domain"] == "org"
    bad = {**miss, "domain": "x"}
    assert client.post("/api/v1/aws/exam/misses", json=bad).status_code == 400
    assert client.delete(f"/api/v1/aws/exam/misses/{first.json()['id']}").status_code == 204
    assert client.get("/api/v1/aws/exam/misses").json() == []


def test_aws_professional_exam_is_closed_to_non_admins(germa, client):
    assert client.post("/api/v1/aws/exam", json={"domain": "org"}).status_code == 403
    assert client.get("/api/v1/aws/exam/misses").status_code == 403


def test_speech_reads_text_with_the_catalan_voice(admin, client, container):
    class FakeSpeaker:
        def __init__(self):
            self.calls: list[str] = []

        def synthesize(self, text: str) -> bytes:
            self.calls.append(text)
            return b"ID3fake"

    speaker = FakeSpeaker()
    container.speech._speaker = speaker
    response = client.post("/api/v1/speech", json={"text": "  Hola,\n  Pere.  "})
    assert response.status_code == 200
    assert response.headers["content-type"] == "audio/mpeg"
    assert response.content == b"ID3fake"
    assert speaker.calls == ["Hola, Pere."]
    assert client.post("/api/v1/speech", json={"text": " "}).status_code == 400
    assert client.post("/api/v1/speech", json={"text": "a" * 1600}).status_code == 400


def test_speech_is_closed_to_non_admins(germa, client):
    assert client.post("/api/v1/speech", json={"text": "Hola"}).status_code == 403


def test_tfm_tutor_sees_the_figure_it_is_asked_about(admin, client, container):
    class SeeingTutor:
        def __init__(self):
            self.images: list[bytes] = []
            self.prompts: list[str] = []
            self.questions: list[str] = []

        def answer(self, service, concept, question, history, max_tokens=900, images=None):
            self.images = images or []
            self.questions.append(question)
            self.prompts.append(concept)
            return "A la Figura 5.3 es veu que M3 guanya."

    tutor = SeeingTutor()
    container.tfm_tutor._tutor = tutor
    r = client.post("/api/v1/tfm/tutor", json={"question": "Comenta'm la figura 5.3", "history": []})
    assert r.status_code == 200
    assert len(tutor.images) == 1 and tutor.images[0][:4] == b"\x89PNG"
    assert "Figura 5.3:" in tutor.prompts[-1]  # el tutor coneix la llista de figures
    history = [{"role": "assistant", "text": "Mira la Figura 5.8."}]
    body = {"question": "Què es veu a la gràfica?", "history": history}
    client.post("/api/v1/tfm/tutor", json=body)
    assert len(tutor.images) >= 1
    client.post("/api/v1/tfm/tutor", json={"question": "Què és el F1 macro?", "history": []})
    assert tutor.images == []

    # Un retall fet amb el rectangle arriba com a imatge, abans de les figures.
    png = b"\x89PNG\r\n\x1a\n" + b"retall"
    crop = base64.b64encode(png).decode()
    body = {"question": "Explica'm això", "history": [], "images": [crop]}
    r = client.post("/api/v1/tfm/tutor", json=body)
    assert r.status_code == 200 and tutor.images[0] == png
    assert "imatge 1: el retall que acabo de fer" in tutor.questions[-1]
    # En una continuació es torna a enviar i es diu que és el d'abans; la figura citada va darrere.
    body = {"question": "I la figura 1.1?", "history": [], "images": [crop], "images_again": True}
    assert client.post("/api/v1/tfm/tutor", json=body).status_code == 200
    assert len(tutor.images) == 2 and tutor.images[0] == png
    assert "imatge 1: retall d'una pregunta anterior" in tutor.questions[-1]
    assert "imatge 2: Figura 1.1 sencera" in tutor.questions[-1]
    bad = {"question": "Explica'm això", "history": [], "images": ["no és un png"]}
    assert client.post("/api/v1/tfm/tutor", json=bad).status_code in (400, 422)


def test_dictation_gives_a_signed_transcribe_link(admin, client, container):
    class FakeTranscriber:
        def stream_url(self, language: str, sample_rate: int) -> str:
            return f"wss://transcribe.example/?language-code={language}&sample-rate={sample_rate}"

    container.speech._transcriber = FakeTranscriber()
    response = client.post("/api/v1/speech/dictat", json={"sample_rate": 16000})
    assert response.status_code == 200
    body = response.json()
    assert body["language"] == "ca-ES" and body["sample_rate"] == 16000
    assert body["url"].startswith("wss://") and "language-code=ca-ES" in body["url"]
    assert client.post("/api/v1/speech/dictat", json={"sample_rate": 44100}).status_code == 400


def test_dictation_is_unavailable_without_transcribe(admin, client, container):
    container.speech._transcriber = None
    assert client.post("/api/v1/speech/dictat", json={}).status_code == 503


def test_dictation_is_closed_to_non_admins(germa, client):
    assert client.post("/api/v1/speech/dictat", json={}).status_code == 403


def test_transcribe_link_is_signed_for_catalan():
    pytest.importorskip("botocore")
    from botocore.credentials import Credentials

    from acalpere.adapters.transcribe import TranscribeStreaming

    url = TranscribeStreaming("eu-west-1", Credentials("AKIDEXAMPLE", "secret")).stream_url(
        "ca-ES", 16000
    )
    assert url.startswith("wss://transcribestreaming.eu-west-1.amazonaws.com:8443/")
    assert "language-code=ca-ES" in url and "media-encoding=pcm" in url
    assert "X-Amz-Signature=" in url and "X-Amz-Expires=300" in url


STREAM_PATHS = ("/api/v1/aws/tutor", "/api/v1/gci/tutor", "/api/v1/tfm/tutor")


class StreamingTutor:
    """Escriu «Hola món» a trossos; amb `breaks`, falla després d'aquest nombre de trossos."""

    def __init__(self, breaks: int | None = None):
        self.breaks = breaks
        self.calls = []
        self.warmed = 0

    def stream(self, *args, **extra):
        from acalpere.domain.errors import Unavailable

        self.calls.append((args, extra))
        for n, chunk in enumerate(("Hola", " ", "món")):
            if n == self.breaks:
                raise Unavailable("no")
            yield chunk

    def answer(self, *args, **extra):
        self.calls.append((args, extra))
        return "Hola món"

    def warm(self):
        self.warmed += 1


def _use_everywhere(container, tutor):
    for service in (container.tutor, container.gci_tutor, container.tfm_tutor):
        service._tutor = tutor


@pytest.mark.parametrize("path", STREAM_PATHS)
def test_study_tutors_stream_the_same_question_in_pieces(admin, client, container, path):
    tutor = StreamingTutor()
    _use_everywhere(container, tutor)
    body = {"question": "Què és?", "history": [{"role": "assistant", "text": "x"}], "level": "pro"}
    r = client.post(f"{path}/stream", json=body)
    assert r.status_code == 200 and r.headers["content-type"].startswith("application/x-ndjson")
    lines = [json.loads(line) for line in r.text.splitlines()]
    assert lines == [{"t": "Hola"}, {"t": " "}, {"t": "món"}, {"done": True}]
    assert client.post(path, json=body).json() == {"answer": "Hola món"}
    assert tutor.calls[0] == tutor.calls[1]  # al model li arriba exactament el mateix
    assert client.post(f"{path}/stream", json={"question": " "}).status_code == 400


@pytest.mark.parametrize("path", STREAM_PATHS)
def test_streamed_answer_says_when_the_model_fails(admin, client, container, path):
    _use_everywhere(container, StreamingTutor(breaks=0))
    r = client.post(f"{path}/stream", json={"question": "Q"})
    assert r.status_code == 503 and r.json()["error"] == "no"
    _use_everywhere(container, StreamingTutor(breaks=1))
    lines = client.post(f"{path}/stream", json={"question": "Q"}).text.splitlines()
    assert [json.loads(line) for line in lines] == [{"t": "Hola"}, {"error": "no"}]  # sense «done»


def test_tfm_stream_carries_the_crop(admin, client, container):
    tutor = StreamingTutor()
    _use_everywhere(container, tutor)
    png = b"\x89PNG\r\n\x1a\n" + b"retall"
    body = {"question": "Q", "images": [base64.b64encode(png).decode()]}
    assert client.post("/api/v1/tfm/tutor/stream", json=body).status_code == 200
    assert tutor.calls[0][1]["images"][0] == png


@pytest.mark.parametrize("path", STREAM_PATHS)
def test_waking_the_tutor_does_not_ask_the_model(admin, client, container, path):
    tutor = StreamingTutor()
    _use_everywhere(container, tutor)
    assert client.get(f"{path}/stream").status_code == 204
    assert tutor.warmed == 1 and tutor.calls == []


@pytest.mark.parametrize("path", STREAM_PATHS)
def test_streamed_tutors_are_closed_to_non_admins(germa, client, path):
    assert client.post(f"{path}/stream", json={"question": "Q"}).status_code == 403
    assert client.get(f"{path}/stream").status_code == 403


def test_bedrock_answers_whole_and_in_pieces_with_the_same_request():
    from acalpere.adapters.tutor import BedrockTutor
    from acalpere.domain.errors import Unavailable

    class FakeBedrock:
        requests: list[dict] = []

        def converse(self, **request):
            self.requests.append(request)
            return {"output": {"message": {"content": [{"text": " Hola món "}]}}}

        def converse_stream(self, **request):
            self.requests.append(request)
            yes = [{"contentBlockDelta": {"delta": {"text": t}}} for t in ("Hola", " món")]
            return {"stream": iter([{"messageStart": {}}, *yes, {"messageStop": {}}])}

    fake = FakeBedrock()
    tutor = BedrockTutor("model", "eu-west-1", client=fake)
    args = ("S3", "Classes", "Q", [], 900, [b"png"])
    assert tutor.answer(*args) == "Hola món"
    assert list(tutor.stream(*args)) == ["Hola", " món"]
    assert fake.requests[0] == fake.requests[1]
    broken = BedrockTutor("model", "eu-west-1", client=object())
    with pytest.raises(Unavailable):
        list(broken.stream(*args))
