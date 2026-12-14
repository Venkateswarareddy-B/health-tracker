"""
Activity intelligence tools used by the LangGraph agent.
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Dict, List


def get_activity_summary(days: int = 7) -> Dict:
    """Return aggregated activity summary for the past N days."""
    from app.services.data_store import data_store

    sessions = data_store.get_activity_sessions(days=days)

    total_sitting = sum(s["duration_seconds"] for s in sessions if s["session_type"] == "sitting")
    total_standing = sum(s["duration_seconds"] for s in sessions if s["session_type"] == "standing")
    total_walking = sum(s["duration_seconds"] for s in sessions if s["session_type"] == "walking")
    total_exercise = sum(s["duration_seconds"] for s in sessions if s["session_type"] == "exercise")
    total_active = total_standing + total_walking + total_exercise

    return {
        "period_days": days,
        "total_sessions": len(sessions),
        "sitting_minutes": round(total_sitting / 60, 1),
        "standing_minutes": round(total_standing / 60, 1),
        "walking_minutes": round(total_walking / 60, 1),
        "exercise_minutes": round(total_exercise / 60, 1),
        "active_minutes": round(total_active / 60, 1),
        "sitting_ratio": round(total_sitting / max(total_sitting + total_active, 1), 2),
    }


def get_today_summary() -> Dict:
    """Return today's activity summary."""
    from app.services.data_store import data_store
    return data_store.get_activity_summary(date.today())


def get_weekly_points() -> List[Dict]:
    """Return per-day breakdown for the past 7 days."""
    from app.services.data_store import data_store
    return data_store.get_weekly_activity_points()
