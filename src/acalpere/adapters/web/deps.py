"""Dependències de FastAPI: contenidor, usuari de la sessió i comprovació de rol."""

from __future__ import annotations

import time

from fastapi import Depends, HTTPException, Request

from ...bootstrap import Container
from ...domain.identity import User

SESSION_VERSION = 2  # les sessions anteriors (sense segon factor) deixen de valdre

# Sessió oberta amb l'enllaç personal del calendari: només pot fer servir el calendari.
CALENDAR_SCOPE = "calendari"
CALENDAR_URL = "/apps/calendari/"
CALENDAR_PATHS = (
    "/api/v1/calendar",
    "/api/v1/assignment",
    "/api/v1/auth/me",
    "/api/v1/auth/logout",
    "/api/v1/menu",
    "/api/v1/verses/random",
    "/api/v1/verses/settings",
)


def container(request: Request) -> Container:
    return request.app.state.container


def current_user(request: Request, c: Container = Depends(container)) -> User:
    session = request.session
    fresh = (
        session.get("v") == SESSION_VERSION
        and time.time() - session.get("at", 0) < c.settings.session_hours * 3600
    )
    uid = session.get("uid") if fresh else None
    user = c.auth.get(uid) if uid else None
    if user is None:
        request.session.pop("uid", None)  # compte eliminat des que es va iniciar la sessió
        raise HTTPException(status_code=401, detail="Cal iniciar sessió")
    if session.get("scope") == CALENDAR_SCOPE and not request.url.path.startswith(CALENDAR_PATHS):
        raise HTTPException(status_code=403, detail="Aquest enllaç només obre el calendari")
    return user


def calendar_only(request: Request) -> bool:
    return request.session.get("scope") == CALENDAR_SCOPE


def admin_user(user: User = Depends(current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Cal ser administrador")
    return user


REVERIFY = "reverify"  # `detail` de l'error 403 que fa demanar la verificació addicional


def recent_verification(request: Request, c: Container = Depends(container)) -> None:
    """Contingut delicat: cal haver confirmat petjada o codi fa poc, amb la sessió oberta o no."""
    now = time.time()
    if now - request.session.get("verified_at", 0) > c.settings.reverify_minutes * 60:
        raise HTTPException(status_code=403, detail=REVERIFY)
    request.session["verified_at"] = int(now)  # finestra lliscant: mentre s'hi treballa, no caduca


def app_access(url: str):
    """Dependència: l'usuari ha de tenir aquesta app autoritzada (rol o autorització expressa)."""

    def check(
        request: Request, user: User = Depends(current_user), c: Container = Depends(container)
    ) -> User:
        if not c.menu.can_open(user, url) or (calendar_only(request) and url != CALENDAR_URL):
            raise HTTPException(status_code=403, detail="No tens accés a aquesta aplicació")
        return user

    return check
