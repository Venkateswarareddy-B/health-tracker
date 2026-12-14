"""
LangGraph agent state definitions.
All state is typed to enable structured agent communication.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional, TypedDict


class AgentState(TypedDict):
    """Central state passed between all graph nodes."""
    # Input
    user_message: str
    conversation_id: str
    context: Dict[str, Any]

    # Routing
    intent: str                     # activity|posture|symptom|wellness|general
    selected_agent: str

    # Tool results
    tool_results: Dict[str, Any]
    tool_calls: List[str]

    # Output
    response_text: str
    is_fallback: bool
    provider: str

    # Safety
    safety_passed: bool
    safety_note: Optional[str]

    # Error
    error: Optional[str]
