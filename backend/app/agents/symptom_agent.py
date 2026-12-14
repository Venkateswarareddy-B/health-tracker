"""
Symptom Analysis Agent — provides guidance around symptom assessment.
Does NOT diagnose — it guides users to the Symptom Checker.
"""
from __future__ import annotations

from app.agents.state import AgentState
from app.services.llm_service import llm_service
from app.tools.assessment_tools import get_assessment_history_summary, get_symptom_analysis_guidance

SYSTEM_PROMPT = """You are HealthTrack AI's symptom guidance specialist. You help users
understand how to use the AI symptom checker effectively and when to seek professional care.

Your responsibilities:
- Guide users to use the Symptom Checker feature for detailed assessment.
- Explain what the symptom checker does and its limitations.
- Identify when users should seek immediate medical care.
- Provide general information about common wellness concerns.

CRITICAL RULES:
- NEVER diagnose medical conditions.
- NEVER prescribe medications or treatments.
- ALWAYS direct to emergency services for serious/emergency symptoms.
- ALWAYS recommend consulting a healthcare professional.
- Be clear that any AI assessment is educational, not diagnostic.
"""


def run(state: AgentState) -> AgentState:
    """Execute the symptom guidance agent."""
    history_info = get_assessment_history_summary()

    # Extract symptoms mentioned in the message (simple keyword extraction)
    msg = state["user_message"].lower()
    common_symptoms = [
        "fever", "headache", "cough", "fatigue", "nausea", "chest pain",
        "shortness of breath", "dizziness", "rash", "vomiting",
    ]
    mentioned = [s for s in common_symptoms if s in msg]

    if mentioned:
        guidance = get_symptom_analysis_guidance(mentioned)
        state["tool_results"]["symptom_guidance"] = guidance
        state["tool_calls"].append("get_symptom_analysis_guidance")

    state["tool_results"]["assessment_history"] = history_info
    state["tool_calls"].append("get_assessment_history_summary")

    context = {
        **state.get("context", {}),
        "mentioned_symptoms": mentioned,
        "assessment_storage": history_info.get("storage_location", "browser"),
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
