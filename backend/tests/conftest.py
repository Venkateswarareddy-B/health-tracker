"""
Pytest configuration and fixtures for HealthTrack AI backend tests.
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.ml_service import ml_service


@pytest.fixture(scope="session")
def client():
    """TestClient with the FastAPI app."""
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session", autouse=True)
def load_model():
    """Ensure the ML model is loaded before tests run."""
    ml_service.load()
