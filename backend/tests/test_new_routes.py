"""
Tests for new v2 routes: activity, posture, analytics, agent.
"""
import pytest
from fastapi.testclient import TestClient


class TestActivityRoutes:
    def test_create_session_returns_200(self, client: TestClient):
        resp = client.post(
            "/api/activity/session",
            json={"session_type": "sitting", "duration_seconds": 1800},
        )
        assert resp.status_code == 200

    def test_create_session_response_has_id(self, client: TestClient):
        data = client.post(
            "/api/activity/session",
            json={"session_type": "standing", "duration_seconds": 300},
        ).json()
        assert "id" in data

    def test_create_session_records_session_type(self, client: TestClient):
        data = client.post(
            "/api/activity/session",
            json={"session_type": "walking", "duration_seconds": 600},
        ).json()
        assert data["session_type"] == "walking"

    def test_get_summary_returns_200(self, client: TestClient):
        resp = client.get("/api/activity/summary")
        assert resp.status_code == 200

    def test_get_summary_has_required_fields(self, client: TestClient):
        data = client.get("/api/activity/summary").json()
        for field in ["date", "total_seconds", "sitting_seconds", "standing_seconds"]:
            assert field in data

    def test_get_history_returns_list(self, client: TestClient):
        data = client.get("/api/activity/history").json()
        assert isinstance(data, list)

    def test_get_history_has_7_days(self, client: TestClient):
        data = client.get("/api/activity/history").json()
        assert len(data) == 7

    def test_history_items_have_date(self, client: TestClient):
        data = client.get("/api/activity/history").json()
        assert all("date" in item for item in data)

    def test_invalid_session_type_still_recorded(self, client: TestClient):
        # We allow any string for session_type for flexibility
        resp = client.post(
            "/api/activity/session",
            json={"session_type": "unknown_type", "duration_seconds": 100},
        )
        assert resp.status_code == 200

    def test_negative_duration_rejected(self, client: TestClient):
        resp = client.post(
            "/api/activity/session",
            json={"session_type": "sitting", "duration_seconds": -10},
        )
        assert resp.status_code == 422


class TestPostureRoutes:
    def test_create_posture_event_returns_200(self, client: TestClient):
        resp = client.post(
            "/api/posture/event",
            json={"posture_label": "upright", "confidence": 0.92},
        )
        assert resp.status_code == 200

    def test_posture_event_has_success_flag(self, client: TestClient):
        data = client.post(
            "/api/posture/event",
            json={"posture_label": "slouching", "confidence": 0.75, "is_alert": True},
        ).json()
        assert data["success"] is True

    def test_posture_event_generates_notification_on_alert(self, client: TestClient):
        client.post(
            "/api/posture/event",
            json={"posture_label": "slouching", "confidence": 0.8, "is_alert": True, "feedback": "Sit up straight"},
        )
        notifs = client.get("/api/agent/notifications").json()
        # At least one posture_alert notification should exist
        types = [n["type"] for n in notifs]
        assert "posture_alert" in types

    def test_posture_summary_returns_200(self, client: TestClient):
        resp = client.get("/api/posture/summary")
        assert resp.status_code == 200

    def test_posture_summary_has_required_fields(self, client: TestClient):
        data = client.get("/api/posture/summary").json()
        for field in ["date", "dominant_posture", "total_alerts", "average_confidence"]:
            assert field in data


class TestAnalyticsRoutes:
    def test_weekly_analytics_returns_200(self, client: TestClient):
        resp = client.get("/api/analytics/weekly")
        assert resp.status_code == 200

    def test_weekly_analytics_has_7_daily_points(self, client: TestClient):
        data = client.get("/api/analytics/weekly").json()
        assert len(data["daily_points"]) == 7

    def test_weekly_analytics_has_totals(self, client: TestClient):
        data = client.get("/api/analytics/weekly").json()
        assert "total_sitting_minutes" in data
        assert "total_active_minutes" in data

    def test_posture_improvement_score_in_range(self, client: TestClient):
        data = client.get("/api/analytics/weekly").json()
        score = data["posture_improvement_score"]
        assert 0.0 <= score <= 100.0


class TestAgentRoutes:
    def test_agent_chat_returns_200(self, client: TestClient):
        resp = client.post(
            "/api/agent/chat",
            json={"message": "How was my activity this week?"},
        )
        assert resp.status_code == 200

    def test_agent_chat_has_response_field(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "Give me posture tips"},
        ).json()
        assert "response" in data
        assert len(data["response"]) > 0

    def test_agent_chat_has_conversation_id(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "How active was I?"},
        ).json()
        assert "conversation_id" in data

    def test_agent_chat_has_agent_used(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "Tell me about activity patterns"},
        ).json()
        assert "agent_used" in data

    def test_agent_routes_activity_intent_correctly(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "How active was I this week?"},
        ).json()
        # The activity agent should be selected
        assert "activity" in data["agent_used"]

    def test_agent_routes_posture_intent(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "Tell me about my posture habits"},
        ).json()
        assert "posture" in data["agent_used"]

    def test_agent_routes_wellness_intent(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "Create a daily wellness plan for me"},
        ).json()
        assert "wellness" in data["agent_used"]

    def test_agent_fallback_flag_present(self, client: TestClient):
        data = client.post(
            "/api/agent/chat",
            json={"message": "Hello"},
        ).json()
        assert "is_fallback" in data

    def test_agent_empty_message_rejected(self, client: TestClient):
        resp = client.post("/api/agent/chat", json={"message": ""})
        assert resp.status_code == 422

    def test_wellness_plan_returns_200(self, client: TestClient):
        resp = client.post("/api/agent/wellness-plan", json={})
        assert resp.status_code == 200

    def test_wellness_plan_has_items(self, client: TestClient):
        data = client.post("/api/agent/wellness-plan", json={"focus_area": "activity"}).json()
        assert len(data["items"]) > 0

    def test_wellness_plan_items_have_required_fields(self, client: TestClient):
        data = client.post("/api/agent/wellness-plan", json={}).json()
        item = data["items"][0]
        for field in ["time", "activity", "duration_minutes", "category", "rationale"]:
            assert field in item

    def test_agent_status_returns_200(self, client: TestClient):
        resp = client.get("/api/agent/status")
        assert resp.status_code == 200

    def test_agent_status_lists_agents(self, client: TestClient):
        data = client.get("/api/agent/status").json()
        assert len(data["agents_registered"]) == 5

    def test_notifications_endpoint_returns_list(self, client: TestClient):
        resp = client.get("/api/agent/notifications")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_unread_count_returns_integer(self, client: TestClient):
        data = client.get("/api/agent/notifications/unread-count").json()
        assert isinstance(data["count"], int)
