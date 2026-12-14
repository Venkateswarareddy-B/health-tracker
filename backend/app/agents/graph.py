"""
LangGraph workflow definition for HealthTrack AI.

Graph topology:
  START → validate_input → route → [specialized agent] → validate_output → END

If langgraph is not installed, falls back to a linear function-call pipeline
so the application still works without the optional dependency.
"""
from __future__ import annotations

import logging
import uuid
from typing import Any, Dict, Optional

from app.agents.state import AgentState
from app.agents import router, safety
from app.agents import (
    health_agent,
    activity_agent,
    posture_agent,
    symptom_agent,
    wellness_agent,
)

log = logging.getLogger(__name__)

AGENT_MAP = {
    "health_agent": health_agent.run,
    "activity_agent": activity_agent.run,
    "posture_agent": posture_agent.run,
    "symptom_agent": symptom_agent.run,
    "wellness_agent": wellness_agent.run,
}

# ---------------------------------------------------------------------------
# Try to build a real LangGraph workflow
# ---------------------------------------------------------------------------

def _build_langgraph():
    try:
        from langgraph.graph import StateGraph, END  # type: ignore

        def validate_input_node(state: AgentState) -> AgentState:
            return safety.validate_input(state)

        def route_node(state: AgentState) -> AgentState:
            return router.route(state)

        def dispatch_agent(state: AgentState) -> AgentState:
            agent_fn = AGENT_MAP.get(state["selected_agent"], health_agent.run)
            return agent_fn(state)

        def validate_output_node(state: AgentState) -> AgentState:
            return safety.validate_output(state)

        graph = StateGraph(AgentState)
        graph.add_node("validate_input", validate_input_node)
        graph.add_node("route", route_node)
        graph.add_node("dispatch", dispatch_agent)
        graph.add_node("validate_output", validate_output_node)

        graph.set_entry_point("validate_input")
        graph.add_edge("validate_input", "route")
        graph.add_edge("route", "dispatch")
        graph.add_edge("dispatch", "validate_output")
        graph.add_edge("validate_output", END)

        compiled = graph.compile()
        log.info("LangGraph workflow compiled successfully.")
        return compiled, True
    except ImportError:
        log.info("langgraph not installed — using sequential fallback pipeline.")
        return None, False
    except Exception as exc:
        log.warning(f"LangGraph compilation failed: {exc} — using fallback.")
        return None, False


_compiled_graph, _using_langgraph = _build_langgraph()


# ---------------------------------------------------------------------------
# Execution entry point
# ---------------------------------------------------------------------------

def run_agent(
    message: str,
    conversation_id: Optional[str] = None,
    context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Execute the agent workflow and return a structured result dict.
    """
    if conversation_id is None:
        conversation_id = str(uuid.uuid4())

    # Load conversation history
    from app.services.data_store import data_store
    history = data_store.get_conversation(conversation_id)

    initial_state: AgentState = {
        "user_message": message,
        "conversation_id": conversation_id,
        "context": context or {},
        "intent": "",
        "selected_agent": "",
        "tool_results": {},
        "tool_calls": [],
        "response_text": "",
        "is_fallback": False,
        "provider": "",
        "safety_passed": False,
        "safety_note": None,
        "error": None,
    }

    try:
        if _using_langgraph and _compiled_graph is not None:
            result_state = _compiled_graph.invoke(initial_state)
        else:
            # Sequential fallback
            result_state = safety.validate_input(initial_state)
            result_state = router.route(result_state)
            agent_fn = AGENT_MAP.get(result_state["selected_agent"], health_agent.run)
            result_state = agent_fn(result_state)
            result_state = safety.validate_output(result_state)

    except Exception as exc:
        log.error(f"Agent execution error: {exc}", exc_info=True)
        result_state = initial_state.copy()
        result_state["response_text"] = (
            "I encountered an issue processing your request. Please try again. "
            "If you have a medical concern, please consult a healthcare professional."
        )
        result_state["is_fallback"] = True
        result_state["provider"] = "error-fallback"
        result_state["error"] = str(exc)

    # Persist conversation
    data_store.append_message(conversation_id, "user", message)
    data_store.append_message(
        conversation_id,
        "assistant",
        result_state.get("response_text", ""),
        {"agent": result_state.get("selected_agent"), "is_fallback": result_state.get("is_fallback")},
    )

    return {
        "conversation_id": conversation_id,
        "response": result_state.get("response_text", ""),
        "agent_used": result_state.get("selected_agent", "unknown"),
        "intent": result_state.get("intent", "general"),
        "tool_calls": result_state.get("tool_calls", []),
        "is_fallback": result_state.get("is_fallback", True),
        "provider": result_state.get("provider", "rule-based-fallback"),
        "tool_results": result_state.get("tool_results", {}),
    }
