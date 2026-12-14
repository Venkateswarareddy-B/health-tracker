"""
General Health Assistant Agent — handles general wellness queries.
"""
from __future__ import annotations

from app.agents.state import AgentState
from app.services.llm_service import llm_service

SYSTEM_PROMPT = """You are HealthTrack AI's general wellness assistant. You provide
friendly, evidence-based general health and wellness guidance. You help users understand
their activity patterns, posture habits, and general wellbeing.

IMPORTANT RULES:
- Never diagnose medical conditions.
- Never prescribe medications or treatments.
- Always recommend consulting a healthcare professional for medical concerns.
- Base responses on the user's actual data when available.
- Be concise, warm, and actionable.
- For emergencies, always direct to emergency services.
"""


def run(state: AgentState) -> AgentState:
    """Execute the health agent."""
    context = state.get("context", {})

    result = llm_service.chat(
        message=state["user_message"],
        system_prompt=SYSTEM_PROMPT,
        context=context,
    )

    state["response_text"] = result["text"]
    state["is_fallback"] = result["is_fallback"]
    state["provider"] = result["provider"]
    state["tool_calls"].append("health_agent")
    return state
