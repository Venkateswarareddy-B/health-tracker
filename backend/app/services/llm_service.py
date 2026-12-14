"""
LLM Service – configurable provider adapter with rule-based fallback.

Supported providers (checked in order):
  1. GOOGLE_API_KEY  → Gemini 2.0 Flash via langchain-google-genai
  2. OPENAI_API_KEY  → GPT-4o-mini via langchain-openai  (optional)
  3. ANTHROPIC_API_KEY → Claude Haiku via langchain-anthropic (optional)

If no key is configured, or the LLM call fails, the service falls back to a
deterministic rule-based responder. The UI always shows which mode is active.

The caller always receives a dict with:
  { "text": str, "is_fallback": bool, "provider": str }

NEVER expose API keys in responses or logs.
"""
from __future__ import annotations

import logging
import os
from typing import Dict, List, Optional

log = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Provider detection  (Gemini is checked first)
# ---------------------------------------------------------------------------

def _detect_provider() -> Optional[str]:
    if os.getenv("GOOGLE_API_KEY"):
        return "gemini"
    if os.getenv("OPENAI_API_KEY"):
        return "openai"
    if os.getenv("ANTHROPIC_API_KEY"):
        return "anthropic"
    return None


def _build_llm(provider: str):
    """Return a LangChain chat model or raise ImportError / ValueError."""
    if provider == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI  # type: ignore
        return ChatGoogleGenerativeAI(
            model="gemini-2.0-flash",
            temperature=0.4,
            max_output_tokens=800,
        )
    if provider == "openai":
        from langchain_openai import ChatOpenAI  # type: ignore
        return ChatOpenAI(model="gpt-4o-mini", temperature=0.4, max_tokens=800)
    if provider == "anthropic":
        from langchain_anthropic import ChatAnthropic  # type: ignore
        return ChatAnthropic(model="claude-3-haiku-20240307", temperature=0.4, max_tokens=800)
    raise ValueError(f"Unsupported provider: {provider}")


# ---------------------------------------------------------------------------
# Rule-based fallback
# ---------------------------------------------------------------------------

_FALLBACK_RULES = [
    (
        ["how active", "activity", "active this week", "step", "exercise"],
        (
            "Based on your current session data, I can see your recent activity patterns. "
            "To improve your activity level, try scheduling short 5-minute movement breaks "
            "every hour, aim for at least 30 minutes of moderate activity daily, and use "
            "the Live Monitor to track your posture and movement in real time."
        ),
    ),
    (
        ["posture", "slouch", "back", "spine", "sitting posture"],
        (
            "Good posture is key to long-term musculoskeletal health. Based on your "
            "monitoring data, consider: keeping your screen at eye level, sitting with "
            "your back supported, taking standing breaks every 30-45 minutes, and "
            "doing gentle neck and shoulder stretches. The Live Monitor can provide "
            "real-time posture feedback."
        ),
    ),
    (
        ["sitting", "prolonged sitting", "sit too long", "sedentary"],
        (
            "Prolonged sitting is associated with various health risks. I recommend: "
            "setting a timer for a 2-minute standing break every 30 minutes, alternating "
            "between sitting and standing throughout the day, taking short walks during "
            "breaks, and doing seated stretches like ankle rotations and shoulder rolls."
        ),
    ),
    (
        ["wellness plan", "daily plan", "routine", "schedule", "healthy habits"],
        (
            "A balanced daily wellness routine might include: morning stretching or light "
            "exercise (10-15 min), hourly movement breaks (2-5 min), a midday walk, "
            "afternoon posture check using the Live Monitor, hydration reminders, and "
            "evening wind-down stretches. Use the Wellness Plan feature to generate a "
            "personalized plan based on your activity data."
        ),
    ),
    (
        ["symptom", "sick", "illness", "condition", "health concern"],
        (
            "I noticed you may have a health concern. While I can help with general "
            "wellness guidance, please use the Symptom Checker for a more detailed "
            "AI-assisted symptom assessment. For any serious symptoms or emergencies, "
            "please consult a qualified healthcare professional immediately."
        ),
    ),
    (
        ["recommend", "suggestion", "advice", "improve", "better"],
        (
            "Here are some general wellness recommendations based on best practices: "
            "1) Aim for 150 minutes of moderate activity per week, 2) Take regular "
            "breaks from prolonged sitting, 3) Maintain good posture during screen time, "
            "4) Stay hydrated throughout the day, 5) Prioritize consistent sleep, and "
            "6) Track your symptoms and activity patterns using this app."
        ),
    ),
]

_DEFAULT_FALLBACK = (
    "I'm your HealthTrack AI wellness assistant. I can help you understand your "
    "activity patterns, posture habits, and general wellness. Try asking me: "
    "\"How was my activity this week?\", \"Give me posture improvement tips\", "
    "\"Create a daily wellness plan\", or \"What are my sitting patterns?\". "
    "For medical concerns, please consult a healthcare professional."
)


def _rule_based_response(message: str) -> str:
    msg_lower = message.lower()
    for keywords, response in _FALLBACK_RULES:
        if any(kw in msg_lower for kw in keywords):
            return response
    return _DEFAULT_FALLBACK


# ---------------------------------------------------------------------------
# LLM Service
# ---------------------------------------------------------------------------

class LLMService:
    def __init__(self) -> None:
        self._provider = _detect_provider()
        self._llm = None
        self._available = False

        if self._provider:
            try:
                self._llm = _build_llm(self._provider)
                self._available = True
                log.info(f"LLM provider configured: {self._provider}")
            except Exception as exc:
                log.warning(f"LLM provider '{self._provider}' failed to initialise: {exc}")
                self._available = False
        else:
            log.info("No LLM API key detected. Rule-based fallback will be used.")

    @property
    def is_available(self) -> bool:
        return self._available

    @property
    def provider(self) -> str:
        return self._provider or "rule-based-fallback"

    def chat(
        self,
        message: str,
        system_prompt: str,
        context: Optional[Dict] = None,
        history: Optional[List[Dict]] = None,
    ) -> Dict[str, object]:
        """
        Generate a response. Returns:
          { "text": str, "is_fallback": bool, "provider": str }
        """
        if not self._available:
            return {
                "text": _rule_based_response(message),
                "is_fallback": True,
                "provider": "rule-based-fallback",
            }

        try:
            from langchain_core.messages import HumanMessage, SystemMessage, AIMessage  # type: ignore

            messages = [SystemMessage(content=system_prompt)]

            if history:
                for h in history[-6:]:  # last 6 turns for context
                    if h["role"] == "user":
                        messages.append(HumanMessage(content=h["content"]))
                    elif h["role"] == "assistant":
                        messages.append(AIMessage(content=h["content"]))

            # Inject context summary into the user message
            user_content = message
            if context:
                ctx_lines = [f"- {k}: {v}" for k, v in context.items() if v is not None]
                if ctx_lines:
                    user_content = (
                        f"[Context]\n" + "\n".join(ctx_lines) + f"\n\n[User question]\n{message}"
                    )

            messages.append(HumanMessage(content=user_content))
            response = self._llm.invoke(messages)
            return {
                "text": response.content,
                "is_fallback": False,
                "provider": self._provider,
            }
        except Exception as exc:
            log.error(f"LLM call failed, using fallback: {exc}")
            return {
                "text": _rule_based_response(message),
                "is_fallback": True,
                "provider": "rule-based-fallback",
            }


# Singleton
llm_service = LLMService()
