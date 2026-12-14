from .api import router as prediction_router
from .activity import router as activity_router
from .posture import router as posture_router
from .analytics import router as analytics_router
from .agent import router as agent_router

# keep legacy name for backward compat
router = prediction_router

__all__ = [
    "prediction_router",
    "activity_router",
    "posture_router",
    "analytics_router",
    "agent_router",
    "router",
]
