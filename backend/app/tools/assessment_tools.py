"""
Assessment history tools used by the LangGraph agent.
"""
from __future__ import annotations

from typing import Dict, List


def get_assessment_history_summary() -> Dict:
    """
    Return a summary of assessment data stored in the agent conversations.
    In this prototype, assessments live in localStorage (browser-side).
    The agent uses this tool to acknowledge the limitation and guide the user.
    """
    return {
        "storage_location": "browser_localStorage",
        "note": (
            "Symptom assessment history is stored in your browser. "
            "To analyse your assessment history, navigate to the History page."
        ),
        "recommendation": (
            "If you have recent assessments, the results can help identify "
            "patterns. Consider discussing recurring symptoms with a healthcare professional."
        ),
    }


def get_symptom_analysis_guidance(symptoms: List[str]) -> Dict:
    """Return guidance for a set of reported symptoms."""
    HIGH_RISK = {"chest pain", "shortness of breath", "severe headache", "loss of consciousness"}
    mentioned_high_risk = [s for s in symptoms if s.lower() in HIGH_RISK]

    if mentioned_high_risk:
        return {
            "urgency": "high",
            "message": (
                f"You mentioned {', '.join(mentioned_high_risk)}. These symptoms can "
                "sometimes indicate serious conditions. Please seek immediate medical "
                "attention if symptoms are severe or worsening."
            ),
            "action": "seek_medical_attention",
        }

    return {
        "urgency": "routine",
        "message": (
            "Use the Symptom Checker for a detailed AI-assisted assessment of your symptoms. "
            "Remember, this tool provides educational information only — not a diagnosis."
        ),
        "action": "use_symptom_checker",
    }
