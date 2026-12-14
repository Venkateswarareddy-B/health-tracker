"""
In-memory data store for HealthTrack AI.

This module provides a lightweight, thread-safe in-memory store for the
prototype. It is intentionally not a database — no data persists between
server restarts. A migration path to PostgreSQL/SQLAlchemy is straightforward.
"""
from __future__ import annotations

import threading
import uuid
from collections import defaultdict
from datetime import datetime, timezone, date, timedelta
from typing import Dict, List, Optional

from app.schemas.agent_schemas import (
    ActivitySessionOut,
    PostureEventCreate,
    NotificationOut,
    WellnessPlan,
)


class DataStore:
    """Thread-safe in-memory store."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        # activity sessions: list of dicts
        self._activity: List[Dict] = []
        # posture events: list of dicts
        self._posture: List[Dict] = []
        # notifications: list of dicts
        self._notifications: List[Dict] = []
        # wellness plans: list of dicts
        self._plans: List[Dict] = []
        # agent conversations: {conv_id: [messages]}
        self._conversations: Dict[str, List[Dict]] = defaultdict(list)

    # ------------------------------------------------------------------ activity

    def add_activity_session(
        self,
        session_type: str,
        duration_seconds: int,
        posture_label: Optional[str] = None,
        notes: Optional[str] = None,
    ) -> Dict:
        record = {
            "id": str(uuid.uuid4()),
            "session_type": session_type,
            "duration_seconds": duration_seconds,
            "posture_label": posture_label,
            "notes": notes,
            "created_at": datetime.now(timezone.utc),
        }
        with self._lock:
            self._activity.append(record)
        return record

    def get_activity_sessions(self, days: int = 7) -> List[Dict]:
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        with self._lock:
            return [a for a in self._activity if a["created_at"] >= cutoff]

    def get_activity_summary(self, target_date: Optional[date] = None) -> Dict:
        if target_date is None:
            target_date = date.today()
        with self._lock:
            sessions = [
                a for a in self._activity
                if a["created_at"].date() == target_date
            ]

        totals = {
            "date": target_date.isoformat(),
            "total_seconds": 0,
            "sitting_seconds": 0,
            "standing_seconds": 0,
            "walking_seconds": 0,
            "exercise_seconds": 0,
            "monitoring_sessions": len(sessions),
            "posture_alerts": 0,
        }
        for s in sessions:
            secs = s["duration_seconds"]
            totals["total_seconds"] += secs
            st = s["session_type"].lower()
            if st == "sitting":
                totals["sitting_seconds"] += secs
            elif st == "standing":
                totals["standing_seconds"] += secs
            elif st == "walking":
                totals["walking_seconds"] += secs
            elif st == "exercise":
                totals["exercise_seconds"] += secs

        with self._lock:
            totals["posture_alerts"] = sum(
                1 for p in self._posture
                if p.get("is_alert") and p["created_at"].date() == target_date
            )
        return totals

    def get_weekly_activity_points(self) -> List[Dict]:
        """Return per-day activity breakdown for the past 7 days."""
        points = []
        for i in range(6, -1, -1):
            day = date.today() - timedelta(days=i)
            summary = self.get_activity_summary(day)
            points.append({
                "date": summary["date"],
                "sitting_minutes": round(summary["sitting_seconds"] / 60, 1),
                "standing_minutes": round(summary["standing_seconds"] / 60, 1),
                "walking_minutes": round(summary["walking_seconds"] / 60, 1),
                "exercise_minutes": round(summary["exercise_seconds"] / 60, 1),
            })
        return points

    # ------------------------------------------------------------------ posture

    def add_posture_event(
        self,
        posture_label: str,
        confidence: float,
        feedback: Optional[str] = None,
        is_alert: bool = False,
    ) -> Dict:
        record = {
            "id": str(uuid.uuid4()),
            "posture_label": posture_label,
            "confidence": confidence,
            "feedback": feedback,
            "is_alert": is_alert,
            "created_at": datetime.now(timezone.utc),
        }
        with self._lock:
            self._posture.append(record)
        return record

    def get_posture_summary(self, target_date: Optional[date] = None) -> Dict:
        if target_date is None:
            target_date = date.today()
        with self._lock:
            events = [
                p for p in self._posture
                if p["created_at"].date() == target_date
            ]
        if not events:
            return {
                "date": target_date.isoformat(),
                "dominant_posture": "unknown",
                "upright_seconds": 0,
                "slouch_seconds": 0,
                "forward_lean_seconds": 0,
                "total_alerts": 0,
                "average_confidence": 0.0,
            }
        from collections import Counter
        label_counts = Counter(e["posture_label"] for e in events)
        dominant = label_counts.most_common(1)[0][0]
        alerts = sum(1 for e in events if e.get("is_alert"))
        avg_conf = sum(e["confidence"] for e in events) / len(events)
        return {
            "date": target_date.isoformat(),
            "dominant_posture": dominant,
            "upright_seconds": label_counts.get("upright", 0) * 5,
            "slouch_seconds": label_counts.get("slouching", 0) * 5,
            "forward_lean_seconds": label_counts.get("forward_lean", 0) * 5,
            "total_alerts": alerts,
            "average_confidence": round(avg_conf, 3),
        }

    # ------------------------------------------------------------------ notifications

    def add_notification(self, ntype: str, title: str, message: str) -> Dict:
        record = {
            "id": str(uuid.uuid4()),
            "type": ntype,
            "title": title,
            "message": message,
            "created_at": datetime.now(timezone.utc),
            "read": False,
            "dismissed": False,
        }
        with self._lock:
            self._notifications.append(record)
        return record

    def get_notifications(self, limit: int = 20) -> List[Dict]:
        with self._lock:
            active = [n for n in self._notifications if not n["dismissed"]]
        return sorted(active, key=lambda x: x["created_at"], reverse=True)[:limit]

    def mark_notification_read(self, nid: str) -> bool:
        with self._lock:
            for n in self._notifications:
                if n["id"] == nid:
                    n["read"] = True
                    return True
        return False

    def dismiss_notification(self, nid: str) -> bool:
        with self._lock:
            for n in self._notifications:
                if n["id"] == nid:
                    n["dismissed"] = True
                    return True
        return False

    # ------------------------------------------------------------------ wellness plans

    def save_plan(self, plan: Dict) -> None:
        with self._lock:
            self._plans.append(plan)

    def get_latest_plan(self) -> Optional[Dict]:
        with self._lock:
            return self._plans[-1] if self._plans else None

    # ------------------------------------------------------------------ conversations

    def append_message(self, conv_id: str, role: str, content: str, metadata: Optional[Dict] = None) -> None:
        with self._lock:
            self._conversations[conv_id].append({
                "role": role,
                "content": content,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "metadata": metadata or {},
            })

    def get_conversation(self, conv_id: str) -> List[Dict]:
        with self._lock:
            return list(self._conversations.get(conv_id, []))

    def unread_count(self) -> int:
        with self._lock:
            return sum(1 for n in self._notifications if not n["read"] and not n["dismissed"])


# Singleton
data_store = DataStore()
