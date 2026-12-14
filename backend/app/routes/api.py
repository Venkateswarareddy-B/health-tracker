"""
API routes for HealthTrack AI backend.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status

from app.schemas import (
    HealthResponse,
    ModelInfoResponse,
    PredictionRequest,
    PredictionResponse,
    PredictionResult,
    SymptomsResponse,
    ErrorResponse,
)
from app.services.ml_service import ml_service

router = APIRouter(prefix="/api", tags=["HealthTrack AI"])

# Human-readable display symptom list (UI-facing)
DISPLAY_SYMPTOMS = [
    "Fever",
    "Headache",
    "Cough",
    "Fatigue",
    "Sore Throat",
    "Nausea",
    "Vomiting",
    "Diarrhea",
    "Chest Pain",
    "Shortness of Breath",
    "Body Pain",
    "Dizziness",
    "Runny Nose",
    "Sneezing",
    "Muscle Pain",
    "Joint Pain",
    "Abdominal Pain",
    "Skin Rash",
    "Chills",
    "Loss of Appetite",
]


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Server health check",
)
async def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        model_loaded=ml_service.is_loaded,
        version="2.0.0",
    )


# ---------------------------------------------------------------------------
# Symptom list
# ---------------------------------------------------------------------------

@router.get(
    "/symptoms",
    response_model=SymptomsResponse,
    summary="Retrieve supported symptoms",
)
async def get_symptoms() -> SymptomsResponse:
    return SymptomsResponse(
        symptoms=DISPLAY_SYMPTOMS,
        total=len(DISPLAY_SYMPTOMS),
    )


# ---------------------------------------------------------------------------
# Prediction
# ---------------------------------------------------------------------------

@router.post(
    "/predict",
    response_model=PredictionResponse,
    summary="Predict potential conditions from symptoms",
    responses={
        422: {"model": ErrorResponse, "description": "Validation error"},
        503: {"model": ErrorResponse, "description": "Model not available"},
    },
)
async def predict(body: PredictionRequest) -> PredictionResponse:
    if not ml_service.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML model is not available. Please contact support.",
        )

    # Normalize: replace spaces with underscores for model lookup
    normalized = [s.replace(" ", "_") for s in body.symptoms]

    try:
        result = ml_service.predict(normalized, top_n=3)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Prediction failed: {str(exc)}",
        )

    if not result["predictions"]:
        # Return empty predictions rather than 500 — let the UI handle this
        return PredictionResponse(
            success=True,
            predictions=[],
            symptoms_analyzed=body.symptoms,
            unknown_symptoms=result.get("unknown_symptoms", []),
            assessment_id=str(uuid.uuid4()),
            timestamp=datetime.now(timezone.utc),
        )

    predictions = [
        PredictionResult(
            condition=p["condition"],
            confidence=p["confidence"],
            description=p["description"],
            associated_symptoms=p["associated_symptoms"],
        )
        for p in result["predictions"]
    ]

    return PredictionResponse(
        success=True,
        predictions=predictions,
        symptoms_analyzed=body.symptoms,
        unknown_symptoms=result.get("unknown_symptoms", []),
        assessment_id=str(uuid.uuid4()),
        timestamp=datetime.now(timezone.utc),
    )


# ---------------------------------------------------------------------------
# Model info
# ---------------------------------------------------------------------------

@router.get(
    "/model-info",
    response_model=ModelInfoResponse,
    summary="Retrieve trained model information",
    responses={503: {"model": ErrorResponse, "description": "Model not available"}},
)
async def model_info() -> ModelInfoResponse:
    if not ml_service.is_loaded:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML model is not available.",
        )

    info = ml_service.get_model_info()
    return ModelInfoResponse(**info)
