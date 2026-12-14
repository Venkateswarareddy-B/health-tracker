"""Analytics routes — weekly and monthly summaries."""
from __future__ import annotations

from datetime import date, timedelta

from fastapi import APIRouter

from app.schemas.agent_schemas import WeeklyAnalytics, DailyActivityPoint
from app.services.data_store import data_store

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/weekly", response_model=WeeklyAnalytics, summary="Weekly activity analytics")
async def weekly_analytics() -> WeeklyAnalytics:
    points_raw = data_store.get_weekly_activity_points()
    points = [DailyActivityPoint(**p) for p in points_raw]

    today = date.today()
    week_start = today - timedelta(days=6)

    total_sitting = sum(p.sitting_minutes for p in points)
    total_active = sum(
        p.standing_minutes + p.walking_minutes + p.exercise_minutes for p in points
    )
    # Simple posture improvement score: ratio of active to total minutes (0-100)
    total_minutes = total_sitting + total_active
    posture_score = round((total_active / total_minutes) * 100, 1) if total_minutes > 0 else 0.0

    return WeeklyAnalytics(
        week_start=week_start.isoformat(),
        week_end=today.isoformat(),
        daily_points=points,
        total_sitting_minutes=total_sitting,
        total_active_minutes=total_active,
        posture_improvement_score=posture_score,
        assessment_count=0,  # assessments are stored client-side
    )
