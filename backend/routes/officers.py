from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from api.dependencies import require_current_officer
from database.db import fetch_officers, fetch_officer_metrics
from models.schemas import OfficerProfile

router = APIRouter(prefix="/officers", tags=["officers"])

class OfficerMetrics(BaseModel):
    active_cases: int
    risk_alerts: int

@router.get("", response_model=list[OfficerProfile])
def list_officers(_: dict = Depends(require_current_officer)) -> list[OfficerProfile]:
    return [OfficerProfile(**officer) for officer in fetch_officers()]

@router.get("/me/metrics", response_model=OfficerMetrics)
def get_metrics(officer: dict = Depends(require_current_officer)) -> OfficerMetrics:
    # Fetch live counts using the officer's exact name
    metrics = fetch_officer_metrics(officer.get("name", ""))
    return OfficerMetrics(**metrics)