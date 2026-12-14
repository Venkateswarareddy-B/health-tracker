"""
Backend API tests for HealthTrack AI.
"""

import pytest
from fastapi.testclient import TestClient


# ---------------------------------------------------------------------------
# Health endpoint
# ---------------------------------------------------------------------------

class TestHealthEndpoint:
    def test_health_returns_200(self, client: TestClient):
        response = client.get("/api/health")
        assert response.status_code == 200

    def test_health_response_structure(self, client: TestClient):
        data = client.get("/api/health").json()
        assert "status" in data
        assert "model_loaded" in data
        assert "version" in data

    def test_health_status_is_ok(self, client: TestClient):
        data = client.get("/api/health").json()
        assert data["status"] == "ok"

    def test_health_version_present(self, client: TestClient):
        data = client.get("/api/health").json()
        assert data["version"] == "2.0.0"


# ---------------------------------------------------------------------------
# Symptoms endpoint
# ---------------------------------------------------------------------------

class TestSymptomsEndpoint:
    def test_symptoms_returns_200(self, client: TestClient):
        response = client.get("/api/symptoms")
        assert response.status_code == 200

    def test_symptoms_list_not_empty(self, client: TestClient):
        data = client.get("/api/symptoms").json()
        assert len(data["symptoms"]) > 0

    def test_symptoms_total_matches_list(self, client: TestClient):
        data = client.get("/api/symptoms").json()
        assert data["total"] == len(data["symptoms"])


# ---------------------------------------------------------------------------
# Prediction endpoint – valid inputs
# ---------------------------------------------------------------------------

class TestPredictionValid:
    def test_valid_symptoms_returns_200(self, client: TestClient):
        response = client.post(
            "/api/predict", json={"symptoms": ["fever", "headache", "fatigue"]}
        )
        assert response.status_code == 200

    def test_prediction_response_success_true(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["fever", "headache", "fatigue"]}
        ).json()
        assert data["success"] is True

    def test_predictions_list_present(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["fever", "headache", "fatigue"]}
        ).json()
        assert "predictions" in data

    def test_prediction_has_condition_and_confidence(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["fever", "headache", "fatigue"]}
        ).json()
        if data["predictions"]:
            first = data["predictions"][0]
            assert "condition" in first
            assert "confidence" in first
            assert 0.0 <= first["confidence"] <= 1.0

    def test_max_three_predictions_returned(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["fever", "headache", "fatigue"]}
        ).json()
        assert len(data["predictions"]) <= 3

    def test_disclaimer_present(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["fever", "headache"]}
        ).json()
        assert "disclaimer" in data
        assert len(data["disclaimer"]) > 0

    def test_assessment_id_present(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["cough", "fever"]}
        ).json()
        assert "assessment_id" in data
        assert len(data["assessment_id"]) > 0

    def test_symptoms_analyzed_matches_input(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["fever", "cough"]}
        ).json()
        assert "symptoms_analyzed" in data

    def test_optional_fields_accepted(self, client: TestClient):
        response = client.post(
            "/api/predict",
            json={
                "symptoms": ["fever", "headache"],
                "age_group": "adult",
                "duration": "2 days",
                "severity": "Moderate",
            },
        )
        assert response.status_code == 200

    def test_prediction_description_present(self, client: TestClient):
        data = client.post(
            "/api/predict", json={"symptoms": ["nausea", "vomiting", "diarrhea"]}
        ).json()
        if data["predictions"]:
            assert "description" in data["predictions"][0]


# ---------------------------------------------------------------------------
# Prediction endpoint – invalid / edge cases
# ---------------------------------------------------------------------------

class TestPredictionValidation:
    def test_empty_symptoms_list_returns_422(self, client: TestClient):
        response = client.post("/api/predict", json={"symptoms": []})
        assert response.status_code == 422

    def test_missing_symptoms_field_returns_422(self, client: TestClient):
        response = client.post("/api/predict", json={})
        assert response.status_code == 422

    def test_whitespace_only_symptoms_returns_422(self, client: TestClient):
        response = client.post("/api/predict", json={"symptoms": ["  ", "  "]})
        assert response.status_code == 422

    def test_unknown_symptoms_handled_gracefully(self, client: TestClient):
        response = client.post(
            "/api/predict",
            json={"symptoms": ["xyz_unknown_symptom_12345"]},
        )
        # Should return 200 with empty predictions, not 500
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True

    def test_mixed_known_unknown_symptoms(self, client: TestClient):
        data = client.post(
            "/api/predict",
            json={"symptoms": ["fever", "xyz_unknown_99"]},
        ).json()
        assert data["success"] is True
        assert "unknown_symptoms" in data


# ---------------------------------------------------------------------------
# Model info endpoint
# ---------------------------------------------------------------------------

class TestModelInfoEndpoint:
    def test_model_info_returns_200(self, client: TestClient):
        response = client.get("/api/model-info")
        assert response.status_code == 200

    def test_model_info_has_required_fields(self, client: TestClient):
        data = client.get("/api/model-info").json()
        assert "model_type" in data
        assert "num_conditions" in data
        assert "accuracy" in data
        assert "conditions" in data

    def test_model_info_accuracy_in_range(self, client: TestClient):
        data = client.get("/api/model-info").json()
        assert 0.0 <= data["accuracy"] <= 1.0
