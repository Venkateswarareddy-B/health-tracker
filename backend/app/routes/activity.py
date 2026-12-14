"""Activity tracking routes."""
from __future__ import annotations

from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Query

from app.schemas.agent_schemas import (
    ActivitySessionCreate,
    ActivitySessionOut,
    ActivitySummary,
    DailyActivityPoint,
    WeeklyAnalytics,
)
from app.services.data_store import data_store

router = APIRouter(prefix="/api/activity", tags=["Activity"])


@router.post("/session", response_model=ActivitySessionOut, summary="Record an activity session")
async def create_session(body: ActivitySessionCreate) -> ActivitySessionOut:
    record = data_store.add_activity_session(
        session_type=body.session_type,
        duration_seconds=body.duration_seconds,
        posture_label=body.posture_label,
        notes=body.notes,
    )
    return ActivitySessionOut(**record)


@router.get("/summary", response_model=ActivitySummary, summary="Get today's activity summary")
async def get_summary(target_date: Optional[str] = Query(None)) -> ActivitySummary:
    d = date.fromisoformat(target_date) if target_date else None
    summary = data_store.get_activity_summary(d)
    return ActivitySummary(**summary)


@router.get("/history", response_model=List[DailyActivityPoint], summary="Weekly activity breakdown")
async def get_history() -> List[DailyActivityPoint]:
    points = data_store.get_weekly_activity_points()
    return [DailyActivityPoint(**p) for p in points]
