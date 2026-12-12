from __future__ import annotations

import json
from datetime import date, datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from ....bootstrap import Container
from ....domain.errors import InvalidInput
from ....domain.identity import User
from .. import shapes
from ..deps import app_access, container, current_user

router = APIRouter(tags=["calendari"], dependencies=[Depends(app_access("/apps/calendari/"))])


def _own_germa(user: User, c: Container) -> int | None:
    """Germà que correspon a l'usuari, pel nom (None si cap, o si és administrador)."""
    if user.is_admin:
        return None
    names = {user.username.strip().lower()}
    full = " ".join(x for x in (user.first_name, user.last_name) if x).strip().lower()
    if full:
        names.add(full)
    germans = c.calendar.snapshot().germans
    return next((g.id for g in germans if g.nom.strip().lower() in names), None)


def _as_self(user: User, c: Container, brother_id: int | None) -> int | None:
    """Els germans només poden fer canvis al seu nom; l'administrador, al de qualsevol."""
    if user.is_admin:
        return brother_id
    own = _own_germa(user, c)
    if own is None:
        raise HTTPException(status_code=403, detail="El teu usuari no és cap germà del calendari")
    if brother_id is not None and brother_id != own:
        raise HTTPException(status_code=403, detail="Només pots fer canvis al teu nom")
    return own


class AssignmentIn(BaseModel):
    date: date
    brother_id: int
    modality_id: int
    action: str = "toggle"  # add | remove | toggle
    remove_modality_id: int | None = None


class RemoveIn(BaseModel):
    date: date
    brother_id: int | None = None


@router.get("/calendar")
def get_calendar(user: User = Depends(current_user), c: Container = Depends(container)):
    data = shapes.calendar_snapshot(c.calendar.snapshot())
    # Germà amb qui actua l'usuari: si n'hi ha, la pàgina amaga el selector de germà.
    data["me"] = _own_germa(user, c)
    return data


@router.post("/calendar/assignment")
def manage_assignment(
    body: AssignmentIn, user: User = Depends(current_user), c: Container = Depends(container)
):
    brother_id = _as_self(user, c, body.brother_id)
    action = c.calendar.apply(
        body.date, brother_id, body.modality_id, body.action, body.remove_modality_id
    )
    return {"success": True, "action": action}


# Rutes de compatibilitat de l'aplicació antiga
@router.post("/assignment")
def add_assignment(
    body: AssignmentIn, user: User = Depends(current_user), c: Container = Depends(container)
):
    c.calendar.apply(body.date, _as_self(user, c, body.brother_id), body.modality_id, "add")
    return {"success": True, "action": "added"}


@router.delete("/assignment")
def remove_assignment(
    body: RemoveIn, user: User = Depends(current_user), c: Container = Depends(container)
):
    c.calendar.clear_day(body.date, _as_self(user, c, body.brother_id))
    return {"success": True, "action": "removed"}


@router.get("/calendar/stats")
def stats(c: Container = Depends(container)):
    return {"success": True, "stats": c.calendar.stats()}


@router.get("/calendar/history")
def history(limit: int = 50, c: Container = Depends(container)):
    return {
        "success": True,
        "history": [shapes.history_entry(h) for h in c.calendar.history(limit)],
    }


@router.get("/calendar/export")
def export(c: Container = Depends(container)):
    data = shapes.calendar_snapshot(c.calendar.snapshot())
    data.pop("success")
    data["export_date"] = datetime.now().isoformat()
    name = f"calendari_cura_{datetime.now():%Y%m%d_%H%M%S}.json"
    return JSONResponse(data, headers={"Content-Disposition": f'attachment; filename="{name}"'})


@router.post("/calendar/import")
async def import_calendar(
    file: UploadFile = File(...),
    user: User = Depends(current_user),
    c: Container = Depends(container),
):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Només l'administrador pot importar")
    if not (file.filename or "").lower().endswith(".json"):
        raise InvalidInput("El fitxer ha de ser en format JSON")
    try:
        data = json.loads(await file.read())
    except ValueError as e:
        raise InvalidInput("Format JSON no vàlid") from e
    for key in ("assignments", "brothers", "modalities"):
        if key not in data:
            raise InvalidInput(f"Clau requerida no trobada: {key}")
    try:
        items = [
            (
                date.fromisoformat(str(a["data_assignacio"])[:10]),
                int(a["germa_id"]),
                int(a["modalitat_id"]),
            )
            for a in data["assignments"]
        ]
    except (KeyError, TypeError, ValueError) as e:
        raise InvalidInput("Assignacions mal formades") from e
    added, skipped = c.calendar.import_assignments(items)
    return {
        "success": True,
        "message": f"Calendari importat: {added} assignacions noves, {skipped} omeses",
        "added": added,
        "skipped": skipped,
    }
