"""
Safety validation node — screens input and output for inappropriate content.
"""
from __future__ import annotations

import re
from typing import List

from app.agents.state import AgentState

# Terms that require an escalation disclaimer
_HIGH_RISK_TERMS = [
    "emergency", "chest pain", "can't breathe", "cannot breathe",
    "unconscious", "suicidal", "overdose", "severe bleeding",
    "stroke", "heart attack", "anaphylaxis",
]

_ESCALATION_MESSAGE = (
    "\n\n⚠️ **Important**: If you are experiencing a medical emergency, "
    "please call your local emergency services (e.g. 911, 999, 112) immediately. "
    "This AI assistant cannot provide emergency medical guidance."
)


def validate_input(state: AgentState) -> AgentState:
    """Check for emergency terms in user input."""
    msg = state["user_message"].lower()
    for term in _HIGH_RISK_TERMS:
        if term in msg:
            state["safety_note"] = (
                f"Message contains potential emergency term: '{term}'. "
                "Escalation disclaimer will be appended."
            )
            break
    state["safety_passed"] = True
    return state


def validate_output(state: AgentState) -> AgentState:
    """Append escalation message if a high-risk term was detected in input."""
    if state.get("safety_note") and state.get("response_text"):
        state["response_text"] = state["response_text"] + _ESCALATION_MESSAGE
    return state
