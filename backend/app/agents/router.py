"""
Agent router — classifies user intent and selects the appropriate agent.
"""
from __future__ import annotations

import re
from typing import Dict

from app.agents.state import AgentState


# ---------------------------------------------------------------------------
# Intent classification rules
# ---------------------------------------------------------------------------

_INTENT_PATTERNS: Dict[str, list] = {
    "activity": [
        r"how active",
        r"activity\b",
        r"active this week",
        r"step count",
        r"exercise",
        r"walking",
        r"movement",
        r"workout",
        r"sedentary",
        r"sit(ting)? too (long|much)",
    ],
    "posture": [
        r"posture",
        r"slouch",
        r"back pain",
        r"spine",
        r"ergonomic",
        r"neck pain",
        r"shoulder",
        r"lean(ing)? forward",
        r"monitor(ing)? session",
    ],
    "symptom": [
        r"symptom",
        r"sick",
        r"feel(ing)? (ill|unwell|bad)",
        r"head(ache)?",
        r"fever",
        r"nausea",
        r"cough",
        r"diagnosis",
        r"condition",
        r"illness",
    ],
    "wellness": [
        r"wellness plan",
        r"daily plan",
        r"routine",
        r"schedule",
        r"healthy habit",
        r"goal",
        r"recommend",
        r"suggestion",
        r"improve my health",
        r"what (should|can) i do",
    ],
}


def classify_intent(message: str) -> str:
    msg = message.lower()
    scores: Dict[str, int] = {k: 0 for k in _INTENT_PATTERNS}

    for intent, patterns in _INTENT_PATTERNS.items():
        for pat in patterns:
            if re.search(pat, msg):
                scores[intent] += 1

    best = max(scores, key=lambda k: scores[k])
    return best if scores[best] > 0 else "general"


def route(state: AgentState) -> AgentState:
    """Classify intent and assign the agent to execute."""
    intent = classify_intent(state["user_message"])
    agent_map = {
        "activity": "activity_agent",
        "posture": "posture_agent",
        "symptom": "symptom_agent",
        "wellness": "wellness_agent",
        "general": "health_agent",
    }
    state["intent"] = intent
    state["selected_agent"] = agent_map[intent]
    return state
