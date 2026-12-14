"""Posture monitoring routes."""
from __future__ import annotations

from fastapi import APIRouter

from app.schemas.agent_schemas import PostureEventCreate, PostureSummary
from app.services.data_store import data_store

router = APIRouter(prefix="/api/posture", tags=["Posture"])


@router.post("/event", summary="Record a posture event")
async def create_posture_event(body: PostureEventCreate) -> dict:
    record = data_store.add_posture_event(
        posture_label=body.posture_label,
        confidence=body.confidence,
        feedback=body.feedback,
        is_alert=body.is_alert,
    )
    # Optionally fire a notification for alerts
    if body.is_alert:
        data_store.add_notification(
            ntype="posture_alert",
            title="Posture Reminder",
            message=f"Poor posture detected: {body.posture_label}. {body.feedback or ''}",
        )
    return {"success": True, "id": record["id"]}


@router.get("/summary", response_model=PostureSummary, summary="Get today's posture summary")
async def get_posture_summary() -> PostureSummary:
    summary = data_store.get_posture_summary()
    return PostureSummary(**summary)
