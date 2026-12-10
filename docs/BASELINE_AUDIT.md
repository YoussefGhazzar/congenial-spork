# BASELINE_AUDIT.md

## Context

This audit was performed at the start of the EduMind AI hackathon setup. The workspace did not contain an existing project repository, so a minimal baseline was initialized from the official 48-hour execution plan. This document records the architecture, status, features, dependencies, and missing pieces so the three team members can start from the same shared understanding.

## Repository structure

```
.
├── AGENTS.md                  # Engineering instructions for the coding agent
├── README.md                  # Quick-start guide
├── .env.example               # Environment template (no secrets)
├── .gitignore                 # Excludes .env, node_modules, .venv, etc.
├── frontend/                  # Angular 18 + Tailwind CSS skeleton
├── backend/                   # Python 3.11 + FastAPI skeleton
├── database/                  # PostgreSQL 15 Docker setup and seed scripts
├── docs/                      # Project documentation
├── evaluation/                # Scorecard and results template
└── .zcode/                    # Workspace-scoped Skills and MCP configuration
```

## Architecture

- **Frontend**: Angular 18 standalone components, Tailwind CSS utility classes, proxy to backend.
- **Backend**: FastAPI 0.166 with `/api/v1` routes, Pydantic validation, SQLAlchemy 2 + psycopg.
- **Database**: PostgreSQL 15 running in Docker, minimal schema with `rooms`, `exams`, `students`, `exam_registrations`, `room_bookings`.
- **AI layer**: Provider-agnostic `LLMClient` placeholder to be implemented; Z.ai and Ollama Cloud configured as separate providers.
- **Agentic flow**: Orchestrator → agents (rooms, allocation, proctoring, learning) → deterministic execution → human review.

## Current implementation status

| Layer        | Status      | Notes                                                           |
|--------------|-------------|-----------------------------------------------------------------|
| Git repo     | Ready       | Initialized, `.gitignore` set, baseline commit `09591dd`.       |
| Frontend     | Baseline    | `ng new` scaffold, Tailwind configured, minimal welcome page. |
| Backend      | Baseline    | FastAPI app with `/api/v1/health` and `/api/v1/info`.           |
| Database     | Baseline    | Docker Compose + init scripts, seed data loaded.              |
| AI providers | Configured  | Provider entries added with empty keys, awaiting credentials. |
| Skills       | Installed   | Eight custom skills under `.zcode/skills/`.                     |
| MCP servers  | Connected   | Five MCP servers installed and tool-tested.                   |
| Tests        | Not started | Jest/Karma and pytest suites need feature-level tests.        |

## Existing feature inventory

- `frontend/src/app/app.component.*` — root layout and welcome page.
- `backend/src/backend/main.py` — FastAPI application, CORS, health/info endpoints.
- `database/init/01_baseline.sql` — minimal schema.
- `database/init/02_seed.sql` — demo rooms and students.

## Missing feature inventory

- Authentication and role-based routing.
- Room list, filters, and booking UI.
- Exam creation, registration, and allocation.
- Proctoring evidence upload and review queue.
- Learning summary, mock-exam, correction, and progress.
- LLM adapter, prompts, agents, and deterministic fallback.
- Comprehensive frontend and backend tests.
- Demo replay script.

## Dependency and compatibility report

- **Node.js**: 24.13.1 (Angular 18 officially supports Node 18/20; 24 is marked unsupported but builds successfully).
- **npm**: 11.21.1.
- **Angular CLI**: 18.2.21.
- **Tailwind CSS**: 3.4.x (installed).
- **Python**: 3.11.15.
- **uv**: 0.12.15.
- **FastAPI**: 0.166.0.
- **PostgreSQL**: 15-alpine in Docker.
- **Docker Desktop**: running, daemon available.

## Baseline commit identification

Baseline commit: `09591dd`.

```bash
git show 09591dd --stat
```

## Recommendations

1. Push the baseline to the shared remote before H2.
2. Each member creates feature branches from this baseline and merges back frequently.
3. Update this audit after every major block.
