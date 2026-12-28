"""Costos d'AWS per projecte (Gestió › Costos, només administradors)."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from ....application.costs import KEEP
from ....bootstrap import Container
from ....domain.costs import PROJECTS
from ..deps import admin_user, container

router = APIRouter(prefix="/costs", tags=["costs"], dependencies=[Depends(admin_user)])


def _shape(c: Container, refresh: bool) -> dict:
    costs, fresh = c.costs.current(refresh)
    return {
        "projects": [{"key": key, "name": name} for key, name in PROJECTS.items()],
        "lines": [
            {
                "month": x.month,
                "project": x.project,
                "service": x.service,
                "usage": x.usage,
                "dollars": round(x.dollars, 6),
                "deduced": x.deduced,
            }
            for x in costs.lines
        ],
        "charges": [
            {"month": x.month, "kind": x.kind, "dollars": round(x.dollars, 6)}
            for x in costs.charges
        ],
        "fetched_at": costs.fetched_at,
        "next_at": costs.fetched_at + KEEP,
        "fresh": fresh,
        "dollars_per_euro": c.costs.dollars_per_euro(),
    }


@router.get("")
def costs(c: Container = Depends(container)):
    return _shape(c, refresh=False)


@router.post("/refresh")
def refresh(c: Container = Depends(container)):
    return _shape(c, refresh=True)
