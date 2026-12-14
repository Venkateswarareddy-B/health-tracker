"""
Pydantic schemas for prediction request / response.
"""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Request
# ---------------------------------------------------------------------------

class PredictionRequest(BaseModel):
    symptoms: List[str] = Field(
        ...,
        min_length=1,
        description="List of symptom identifiers selected by the user.",
        examples=[["fever", "headache", "fatigue"]],
    )
    age_group: Optional[str] = Field(
        None,
        description="Optional age group: child | adult | elderly",
        examples=["adult"],
    )
    duration: Optional[str] = Field(
        None,
        description="Symptom duration, e.g. '2 days'",
        examples=["2 days"],
    )
    severity: Optional[str] = Field(
        None,
        description="Symptom severity: Mild | Moderate | Severe",
        examples=["Moderate"],
    )

    @field_validator("symptoms")
    @classmethod
    def symptoms_not_empty(cls, v: List[str]) -> List[str]:
        cleaned = [s.strip().lower() for s in v if s.strip()]
        if not cleaned:
            raise ValueError("At least one symptom must be provided.")
        return cleaned


# ---------------------------------------------------------------------------
# Response
# ---------------------------------------------------------------------------

class PredictionResult(BaseModel):
    condition: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    description: str
    associated_symptoms: List[str]


class PredictionResponse(BaseModel):
    success: bool
    predictions: List[PredictionResult]
    symptoms_analyzed: List[str]
    unknown_symptoms: List[str]
    assessment_id: str
    timestamp: datetime
    disclaimer: str = (
        "These results are for educational purposes only and are not a "
        "medical diagnosis. Please consult a qualified healthcare "
        "professional for any health concerns."
    )


# ---------------------------------------------------------------------------
# Symptoms list
# ---------------------------------------------------------------------------

class SymptomsResponse(BaseModel):
    symptoms: List[str]
    total: int


# ---------------------------------------------------------------------------
# Model info
# ---------------------------------------------------------------------------

class ModelInfoResponse(BaseModel):
    model_type: str
    dataset_description: str
    num_features: int
    num_conditions: int
    conditions: List[str]
    accuracy: float
    hamming_loss: float
    training_note: str


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    version: str


# ---------------------------------------------------------------------------
# Error
# ---------------------------------------------------------------------------

class ErrorResponse(BaseModel):
    success: bool = False
    error: str
    detail: Optional[str] = None
