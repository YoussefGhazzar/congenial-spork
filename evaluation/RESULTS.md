# RESULTS.md

Use this file to compare the three independent implementations against the agreed criteria.

## How to use

Each member fills in their column in `SCORECARD.csv` and adds notes below.

## Member 1 — Interface (Angular + Tailwind)

- Status: baseline initialized
- Completed:
- Blocked on:
- Notes:

## Member 2 — Socle applicatif (FastAPI + PostgreSQL)

- Status: baseline initialized
- Completed:
- Blocked on:
- Notes:

## Member 3 — IA et systèmes agentiques

- Status: baseline initialized
- Completed:
- Blocked on:
- Notes:

## Cross-cutting tests

| Test | Result | Evidence |
|------|--------|----------|
| Frontend builds | OK | `ng build` succeeded |
| Backend starts | OK | `/api/v1/health` returned ok |
| Backend tests | OK | `uv run pytest` — 2 passed |
| Database connects | OK | `pg_isready` accepting connections |
| MCP servers work | OK | All five tool-tested |
| Z.ai live request | Pending | Waiting for API key |
| Ollama Cloud live request | Pending | Waiting for API key + model ID |
