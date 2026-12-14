"""
HealthTrack AI – FastAPI Application Entry Point (v2)
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from pathlib import Path

# Load .env from the backend/ directory before anything else
from dotenv import load_dotenv  # type: ignore
load_dotenv(Path(__file__).parent.parent / ".env")

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.routes import (
    prediction_router,
    activity_router,
    posture_router,
    analytics_router,
    agent_router,
)
from app.services.ml_service import ml_service

log = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lifespan – load ML model at startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    log.info("Starting HealthTrack AI backend …")
    loaded = ml_service.load()
    if not loaded:
        log.warning(
            "ML model artifacts not found. "
            "Run `python ml/train.py` to generate them."
        )
    yield
    log.info("Shutting down.")


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="HealthTrack AI API",
    description=(
        "Agentic AI healthcare & fitness intelligence platform. "
        "Returns educational insights only – not a medical diagnostic tool."
    ),
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Global exception handler
# ---------------------------------------------------------------------------

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    log.error(f"Unhandled exception on {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": "Internal server error", "detail": str(exc)},
    )


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

app.include_router(prediction_router)
app.include_router(activity_router)
app.include_router(posture_router)
app.include_router(analytics_router)
app.include_router(agent_router)


@app.get("/", include_in_schema=False)
async def root():
    return {
        "message": "HealthTrack AI API",
        "docs": "/docs",
        "health": "/api/health",
    }
