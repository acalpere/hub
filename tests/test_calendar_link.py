from fastapi.testclient import TestClient

from acalpere.adapters.web.app import create_app


def _link(admin, user_id=2):
    r = admin.get(f"/api/v1/users/{user_id}/calendar-link")
    assert r.status_code == 200, r.text
    return r.json()["path"].removeprefix("/mare/")


def _fresh(settings, container):
    return TestClient(create_app(settings, container), headers={"X-Requested-With": "acalpere"})


def test_calendar_link_opens_only_the_calendar(admin, settings, container):
    token = _link(admin)
    sib = _fresh(settings, container)
    r = sib.post("/api/v1/auth/calendar-link", json={"token": token})
    assert r.status_code == 200, r.text
    assert r.json()["username"] == "Jordi" and r.json()["calendar_only"] is True
    assert sib.get("/api/v1/auth/me").json()["calendar_only"] is True
    assert sib.get("/api/v1/calendar").status_code == 200
    r = sib.post(
        "/api/v1/calendar/assignment",
        json={"date": "2030-01-05", "brother_id": 3, "modality_id": 1},
    )
    assert r.status_code == 200, r.text
    assert [m["url"] for m in sib.get("/api/v1/menu").json()] == ["/apps/calendari/"]
    # Jordi té Herència autoritzada, però l'enllaç no hi dona accés; ni a res més.
    for path in (
        "/api/v1/herencia/pisos",
        "/api/v1/hub/sites",
        "/api/v1/highlights",
        "/api/v1/cyrano/outline",
        "/api/v1/users",
    ):
        assert sib.get(path).status_code == 403, path
    assert sib.put("/api/v1/auth/profile", json={"first_name": "x"}).status_code == 403


def test_bad_or_tampered_link_is_rejected(admin, settings, container):
    token = _link(admin)
    sib = _fresh(settings, container)
    for bad in (
        token[:-1] + ("A" if token[-1] != "A" else "B"),
        "1-" + token.split("-", 1)[1],
        "abc",
        "",
        "999-xyz",
    ):
        assert sib.post("/api/v1/auth/calendar-link", json={"token": bad}).status_code == 401
    assert sib.get("/api/v1/calendar").status_code == 401


def test_no_link_for_admins_or_without_calendar(admin, container):
    assert admin.get("/api/v1/users/1/calendar-link").status_code == 400
    container.hub.set_access(2, [], [], [], [])
    assert admin.get("/api/v1/users/2/calendar-link").status_code == 400


def test_link_dies_when_calendar_access_is_removed(admin, settings, container):
    token = _link(admin)
    sib = _fresh(settings, container)
    assert sib.post("/api/v1/auth/calendar-link", json={"token": token}).status_code == 200
    container.hub.set_access(2, [], [], [], [])
    assert sib.get("/api/v1/calendar").status_code == 403
    assert (
        _fresh(settings, container)
        .post("/api/v1/auth/calendar-link", json={"token": token})
        .status_code
        == 401
    )


def test_link_is_admin_only(germa):
    assert germa.get("/api/v1/users/2/calendar-link").status_code == 403


def test_manifest_opens_the_personal_link(admin, settings, container):
    token = _link(admin)
    anon = _fresh(settings, container)
    r = anon.get(f"/api/v1/auth/calendar-link/{token}/manifest")
    assert r.status_code == 200
    assert r.json()["start_url"] == f"/mare/{token}"
    assert anon.get("/api/v1/auth/calendar-link/2-nope/manifest").status_code == 404
    assert anon.get("/api/v1/calendar").status_code == 401  # el manifest no obre cap sessió


def test_siblings_only_act_in_their_own_name(germa):
    # Jordi és el germà 3: el calendari li ho diu perquè amagui el selector.
    assert germa.get("/api/v1/calendar").json()["me"] == 3
    body = {"date": "2030-02-02", "modality_id": 1}
    assert (
        germa.post("/api/v1/calendar/assignment", json={**body, "brother_id": 1}).status_code == 403
    )
    assert germa.post("/api/v1/assignment", json={**body, "brother_id": 2}).status_code == 403
    r = germa.post("/api/v1/calendar/assignment", json={**body, "brother_id": 3})
    assert r.status_code == 200, r.text
    rows = germa.get("/api/v1/calendar").json()["assignments"]
    assert [(a["germa_id"], a["creat_per"]) for a in rows] == [(3, 3)]
    files = {"file": ("c.json", b"{}", "application/json")}
    assert germa.post("/api/v1/calendar/import", files=files).status_code == 403


def test_admin_keeps_the_selector(admin):
    assert admin.get("/api/v1/calendar").json()["me"] is None
    r = admin.post(
        "/api/v1/calendar/assignment",
        json={"date": "2030-02-03", "brother_id": 1, "modality_id": 1},
    )
    assert r.status_code == 200
