"""
Posture intelligence tools used by the LangGraph agent.
"""
from __future__ import annotations

from datetime import date
from typing import Dict


def get_posture_summary(days: int = 1) -> Dict:
    """Return posture summary for today (or more days if requested)."""
    from app.services.data_store import data_store

    summaries = []
    for i in range(days):
        d = date.today() - __import__("datetime").timedelta(days=i)
        summaries.append(data_store.get_posture_summary(d))

    if not summaries:
        return {"dominant_posture": "unknown", "total_alerts": 0}

    # Aggregate
    total_alerts = sum(s["total_alerts"] for s in summaries)
    confidences = [s["average_confidence"] for s in summaries if s["average_confidence"] > 0]
    avg_conf = round(sum(confidences) / len(confidences), 3) if confidences else 0.0

    # Find most common dominant posture across days
    from collections import Counter
    posture_counts = Counter(s["dominant_posture"] for s in summaries if s["dominant_posture"] != "unknown")
    dominant = posture_counts.most_common(1)[0][0] if posture_counts else "unknown"

    return {
        "period_days": days,
        "dominant_posture": dominant,
        "total_alerts": total_alerts,
        "average_confidence": avg_conf,
        "daily_summaries": summaries,
    }


def get_posture_recommendations(dominant_posture: str) -> Dict:
    """Return posture-specific recommendations."""
    recs = {
        "slouching": {
            "tips": [
                "Sit with your back fully supported by the chair",
                "Keep your shoulders relaxed but back",
                "Position your screen at eye level",
                "Take a 2-minute posture break every 30 minutes",
            ],
            "severity": "moderate",
            "action": "Set up a posture reminder every 25 minutes",
        },
        "forward_lean": {
            "tips": [
                "Move your screen closer to avoid leaning forward",
                "Check your chair height — feet should be flat on the floor",
                "Strengthen your core with daily exercises",
                "Consider an ergonomic chair or lumbar support",
            ],
            "severity": "moderate",
            "action": "Adjust your workstation ergonomics",
        },
        "sitting": {
            "tips": [
                "Stand up for at least 5 minutes every hour",
                "Try a sit-stand desk if possible",
                "Walk during phone calls",
                "Do seated leg raises or calf raises periodically",
            ],
            "severity": "low",
            "action": "Enable hourly movement reminders",
        },
        "upright": {
            "tips": [
                "Great posture! Keep maintaining this position",
                "Continue taking regular movement breaks",
                "Stay hydrated to support muscle function",
            ],
            "severity": "none",
            "action": "Maintain current habits",
        },
    }
    return recs.get(dominant_posture, {
        "tips": ["Use the Live Monitor to track your posture in real time"],
        "severity": "unknown",
        "action": "Start a monitoring session",
    })
