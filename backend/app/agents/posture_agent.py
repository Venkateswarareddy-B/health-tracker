"""
Posture Monitoring Agent — analyses posture data and provides ergonomic guidance.
"""
from __future__ import annotations

from app.agents.state import AgentState
from app.services.llm_service import llm_service
from app.tools.posture_tools import get_posture_summary, get_posture_recommendations

SYSTEM_PROMPT = """You are HealthTrack AI's posture and ergonomics specialist. You help
users understand their posture habits detected by the computer vision monitoring system
and provide practical ergonomic improvements.

Your responsibilities:
- Explain what the posture data shows.
- Provide specific, actionable ergonomic improvements.
- Explain the importance of posture for long-term wellbeing.
- Suggest exercises that support good posture.

RULES:
- Base insights on actual posture data provided.
- Do not diagnose back conditions or musculoskeletal disorders.
- Recommend professional assessment for persistent pain.
- Be supportive, not alarming.
"""


def run(state: AgentState) -> AgentState:
    """Execute the posture agent with real data context."""
    # Fetch posture data
    summary = get_posture_summary(days=7)
    dominant = summary.get("dominant_posture", "unknown")
    recs = get_posture_recommendations(dominant)

    state["tool_results"]["posture_summary"] = summary
    state["tool_results"]["posture_recommendations"] = recs
    state["tool_calls"].extend(["get_posture_summary", "get_posture_recommendations"])

    context = {
        **state.get("context", {}),
        "dominant_posture": dominant,
        "total_posture_alerts": summary.get("total_alerts", 0),
        "average_confidence": summary.get("average_confidence", 0),
        "posture_severity": recs.get("severity", "unknown"),
        "recommended_action": recs.get("action", ""),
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
