"""AI Agent routes — chat and wellness plan generation."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status

from app.schemas.agent_schemas import (
    AgentChatRequest,
    AgentChatResponse,
    WellnessPlanRequest,
    WellnessPlan,
    WellnessPlanItem,
    AgentStatusResponse,
    NotificationOut,
)
from app.agents.graph import run_agent
from app.services.llm_service import llm_service
from app.services.data_store import data_store
from app.tools.wellness_tools import generate_wellness_plan
from app.tools.activity_tools import get_activity_summary

router = APIRouter(prefix="/api/agent", tags=["AI Agent"])


@router.post("/chat", response_model=AgentChatResponse, summary="Chat with the AI health assistant")
async def agent_chat(body: AgentChatRequest) -> AgentChatResponse:
    try:
        result = run_agent(
            message=body.message,
            conversation_id=body.conversation_id,
            context=body.context or {},
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Agent error: {str(exc)}",
        )

    return AgentChatResponse(
        success=True,
        conversation_id=result["conversation_id"],
        response=result["response"],
        agent_used=result["agent_used"],
        tool_calls=result["tool_calls"],
        is_fallback=result["is_fallback"],
    )


@router.post("/wellness-plan", response_model=WellnessPlan, summary="Generate a personalised wellness plan")
async def generate_plan(body: WellnessPlanRequest) -> WellnessPlan:
    activity = get_activity_summary(days=7)

    plan_dict = generate_wellness_plan(
        focus_area=body.focus_area or "general",
        sitting_minutes=activity["sitting_minutes"],
        active_minutes=activity["active_minutes"],
        goals=body.goals or [],
    )

    items = [WellnessPlanItem(**item) for item in plan_dict["items"]]

    plan = WellnessPlan(
        plan_id=plan_dict["plan_id"],
        generated_at=datetime.fromisoformat(plan_dict["generated_at"]),
        focus_area=plan_dict["focus_area"],
        items=items,
        summary=plan_dict["summary"],
        is_fallback=plan_dict["is_fallback"],
    )

    # Persist plan
    data_store.save_plan(plan.model_dump(mode="json"))

    # Create notification
    data_store.add_notification(
        ntype="wellness_plan",
        title="New Wellness Plan Ready",
        message=f"Your {plan.focus_area} wellness plan has been generated.",
    )

    return plan


@router.get("/status", response_model=AgentStatusResponse, summary="Agent system status")
async def agent_status() -> AgentStatusResponse:
    return AgentStatusResponse(
        llm_available=llm_service.is_available,
        llm_provider=llm_service.provider,
        agents_registered=["health_agent", "activity_agent", "posture_agent", "symptom_agent", "wellness_agent"],
        tools_registered=[
            "get_activity_summary", "get_today_summary", "get_weekly_points",
            "get_posture_summary", "get_posture_recommendations",
            "get_assessment_history_summary", "get_symptom_analysis_guidance",
            "generate_wellness_plan",
        ],
        fallback_active=not llm_service.is_available,
    )


@router.get("/notifications", response_model=list, summary="Get in-app notifications")
async def get_notifications():
    notifications = data_store.get_notifications(limit=20)
    return [NotificationOut(**n) for n in notifications]


@router.post("/notifications/{nid}/read", summary="Mark notification as read")
async def mark_read(nid: str):
    success = data_store.mark_notification_read(nid)
    return {"success": success}


@router.post("/notifications/{nid}/dismiss", summary="Dismiss a notification")
async def dismiss(nid: str):
    success = data_store.dismiss_notification(nid)
    return {"success": success}


@router.get("/notifications/unread-count", summary="Unread notification count")
async def unread_count():
    return {"count": data_store.unread_count()}
