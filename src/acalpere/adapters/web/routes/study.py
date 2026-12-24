"""Ajustos comuns de les apps d'estudi (només administradors, com les apps)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from ....bootstrap import Container
from .. import shapes
from ..deps import admin_user, container

router = APIRouter(prefix="/study", tags=["study"], dependencies=[Depends(admin_user)])


class ModelIn(BaseModel):
    model: str = Field(max_length=40)


@router.get("/models")
def models(c: Container = Depends(container)):
    return {
        "current": c.tutor_models.current().key,
        "models": [shapes.tutor_model(x) for x in c.tutor_models.all()],
    }


@router.put("/model")
def choose(body: ModelIn, c: Container = Depends(container)):
    return {"current": c.tutor_models.choose(body.model).key}
