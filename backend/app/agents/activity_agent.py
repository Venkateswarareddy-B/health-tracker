"""
Activity Intelligence Agent — analyses user activity data and provides insights.
"""
from __future__ import annotations

from app.agents.state import AgentState
from app.services.llm_service import llm_service
from app.tools.activity_tools import get_activity_summary, get_today_summary

SYSTEM_PROMPT = """You are HealthTrack AI's activity intelligence specialist. You analyse
users' physical activity data and provide personalised, actionable insights to help them
become more active and reduce sedentary behaviour.

Your responsibilities:
- Summarise activity patterns from the data provided.
- Identify trends in sitting, standing, walking, and exercise.
- Suggest practical improvements.
- Set realistic activity goals.
- Celebrate progress.

RULES:
- Base ALL insights on the actual data provided in the context.
- Never invent activity data.
- Do not make medical claims about activity levels.
- Be encouraging, not judgmental.
"""


def run(state: AgentState) -> AgentState:
    """Execute the activity agent with real data context."""
    # Fetch actual activity data
    weekly = get_activity_summary(days=7)
    today = get_today_summary()

    state["tool_results"]["activity_weekly"] = weekly
    state["tool_results"]["activity_today"] = today
    state["tool_calls"].extend(["get_activity_summary", "get_today_summary"])

    # Build enriched context
    context = {
        **state.get("context", {}),
        "weekly_sitting_minutes": weekly["sitting_minutes"],
        "weekly_active_minutes": weekly["active_minutes"],
        "weekly_exercise_minutes": weekly["exercise_minutes"],
        "today_total_seconds": today["total_seconds"],
        "today_monitoring_sessions": today["monitoring_sessions"],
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
