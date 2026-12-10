"""EduMind AI FastAPI backend baseline."""
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Baseline: no persistent connections at startup.
    yield


app = FastAPI(
    title="EduMind AI API",
    description="API REST pour le prototype agentique de gestion des examens et d'aide à l'apprentissage.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health", tags=["Health"])
async def health() -> dict:
    return {"status": "ok", "service": "edumind-api"}


@app.get("/api/v1/info", tags=["Meta"])
async def info() -> dict:
    return {
        "project": "EduMind AI",
        "stack": "Python 3.11 + FastAPI + PostgreSQL 15",
        "providers": ["z.ai", "ollama-cloud"],
        "offline_fallback": True,
    }
