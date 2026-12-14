"""
Wellness planning tools used by the LangGraph agent.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Dict, List, Optional


def generate_wellness_plan(
    focus_area: str = "general",
    sitting_minutes: float = 0,
    active_minutes: float = 0,
    goals: Optional[List[str]] = None,
) -> Dict:
    """
    Generate a deterministic rule-based wellness plan.
    Returns a structured daily plan with time-blocks.
    """
    goals = goals or []

    # Determine focus from activity patterns
    if sitting_minutes > 300 and focus_area == "general":
        focus_area = "activity"
    elif sitting_minutes > 0 and active_minutes < 30 and focus_area == "general":
        focus_area = "posture"

    plans = {
        "activity": [
            {"time": "07:00", "activity": "Morning walk or light jog", "duration_minutes": 15, "category": "exercise", "rationale": "Kickstart metabolism and energy levels"},
            {"time": "09:30", "activity": "Standing desk or walk around the office", "duration_minutes": 5, "category": "movement", "rationale": "Break up early morning sitting"},
            {"time": "11:00", "activity": "Desk stretches — neck, shoulders, wrists", "duration_minutes": 5, "category": "stretching", "rationale": "Reduce tension from prolonged sitting"},
            {"time": "12:30", "activity": "Walk during lunch break", "duration_minutes": 15, "category": "walking", "rationale": "Add steps and improve afternoon focus"},
            {"time": "14:30", "activity": "Stand up and walk to get water", "duration_minutes": 3, "category": "movement", "rationale": "Hydration and movement break"},
            {"time": "16:00", "activity": "5-minute standing or light walk", "duration_minutes": 5, "category": "movement", "rationale": "Afternoon energy reset"},
            {"time": "18:00", "activity": "30-minute moderate exercise", "duration_minutes": 30, "category": "exercise", "rationale": "Meet daily activity goal"},
            {"time": "20:30", "activity": "Evening stretching or yoga", "duration_minutes": 10, "category": "stretching", "rationale": "Wind down and improve flexibility"},
        ],
        "posture": [
            {"time": "08:00", "activity": "Workstation ergonomic check", "duration_minutes": 5, "category": "posture", "rationale": "Start the day with correct setup"},
            {"time": "09:00", "activity": "Core activation exercises", "duration_minutes": 5, "category": "exercise", "rationale": "Strengthen posture-supporting muscles"},
            {"time": "10:30", "activity": "Posture check and shoulder rolls", "duration_minutes": 3, "category": "posture", "rationale": "Reset posture after 90 minutes of sitting"},
            {"time": "12:00", "activity": "Standing lunch break", "duration_minutes": 20, "category": "standing", "rationale": "Give your back a rest from sitting"},
            {"time": "14:00", "activity": "Live Monitor posture session", "duration_minutes": 10, "category": "monitoring", "rationale": "Get real-time posture feedback"},
            {"time": "15:30", "activity": "Back and hip stretches", "duration_minutes": 5, "category": "stretching", "rationale": "Release tension from afternoon sitting"},
            {"time": "17:30", "activity": "Yoga or Pilates", "duration_minutes": 20, "category": "exercise", "rationale": "Improve core strength and flexibility"},
            {"time": "21:00", "activity": "Gentle stretching before bed", "duration_minutes": 8, "category": "stretching", "rationale": "Reduce overnight muscle stiffness"},
        ],
        "general": [
            {"time": "07:00", "activity": "Morning movement — walk, yoga, or stretching", "duration_minutes": 15, "category": "exercise", "rationale": "Establish an active morning habit"},
            {"time": "10:00", "activity": "Hydration and brief standing break", "duration_minutes": 3, "category": "movement", "rationale": "Stay hydrated and avoid sedentary streaks"},
            {"time": "12:30", "activity": "Active lunch — walk or light exercise", "duration_minutes": 15, "category": "walking", "rationale": "Break up the workday with movement"},
            {"time": "14:30", "activity": "Symptom checker or health log review", "duration_minutes": 5, "category": "health_check", "rationale": "Stay aware of your health patterns"},
            {"time": "15:30", "activity": "Desk stretches and posture reset", "duration_minutes": 5, "category": "stretching", "rationale": "Maintain energy and posture in the afternoon"},
            {"time": "17:30", "activity": "Evening exercise session", "duration_minutes": 25, "category": "exercise", "rationale": "Meet recommended daily activity"},
            {"time": "20:00", "activity": "Relaxation or mindfulness", "duration_minutes": 10, "category": "wellness", "rationale": "Support mental health and sleep quality"},
            {"time": "21:30", "activity": "Evening stretching routine", "duration_minutes": 8, "category": "stretching", "rationale": "Prepare body for restful sleep"},
        ],
    }

    items = plans.get(focus_area, plans["general"])

    # Personalise summary based on data
    if sitting_minutes > 300:
        summary = (
            f"This plan focuses on reducing prolonged sitting. "
            f"You logged approximately {sitting_minutes:.0f} minutes of sitting recently. "
            f"Regular movement breaks and active habits are the key priorities."
        )
    elif active_minutes >= 60:
        summary = (
            f"You've been active ({active_minutes:.0f} minutes recently). "
            f"This plan helps you maintain momentum and improve posture alongside activity."
        )
    else:
        summary = (
            "This balanced wellness plan combines movement, posture care, and general health habits "
            "to support your daily wellbeing."
        )

    return {
        "plan_id": str(uuid.uuid4()),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "focus_area": focus_area,
        "items": items,
        "summary": summary,
        "is_fallback": True,
    }
