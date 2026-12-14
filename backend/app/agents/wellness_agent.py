"""
Wellness Planning Agent — generates personalised daily wellness plans.
"""
from __future__ import annotations

from app.agents.state import AgentState
from app.services.llm_service import llm_service
from app.tools.activity_tools import get_activity_summary
from app.tools.wellness_tools import generate_wellness_plan

SYSTEM_PROMPT = """You are HealthTrack AI's wellness planning specialist. You create
personalised, practical daily wellness plans that fit into users' real lifestyles.

Your responsibilities:
- Create realistic, achievable daily wellness schedules.
- Base plans on the user's actual activity and posture data.
- Explain the rationale behind each recommended activity.
- Balance exercise, rest, posture care, and healthy habits.
- Adapt plans based on user goals and preferences.

RULES:
- Do not create medical treatment plans.
- Do not prescribe medications or medical procedures.
- Focus on movement, posture, hydration, sleep hygiene, and stress management.
- Be specific with times, durations, and activities.
- Keep plans achievable for a typical working adult.
"""


def run(state: AgentState) -> AgentState:
    """Execute the wellness planning agent."""
    activity_data = get_activity_summary(days=7)

    plan = generate_wellness_plan(
        focus_area=state.get("context", {}).get("focus_area", "general"),
        sitting_minutes=activity_data["sitting_minutes"],
        active_minutes=activity_data["active_minutes"],
        goals=state.get("context", {}).get("goals", []),
    )

    state["tool_results"]["wellness_plan"] = plan
    state["tool_results"]["activity_data"] = activity_data
    state["tool_calls"].extend(["get_activity_summary", "generate_wellness_plan"])

    context = {
        **state.get("context", {}),
        "sitting_minutes_this_week": activity_data["sitting_minutes"],
        "active_minutes_this_week": activity_data["active_minutes"],
        "plan_focus": plan["focus_area"],
        "plan_items_count": len(plan["items"]),
    }

    result = llm_service.chat(
        message=state["user_message"],
        system_prompt=SYSTEM_PROMPT,
        context=context,
    )

    state["response_text"] = result["text"]
    state["is_fallback"] = result["is_fallback"]
    state["provider"] = result["provider"]
    return state
