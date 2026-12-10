# REUSE_REGISTER.md

## Purpose

This register records the **reuse-before-build** assessment for every EduMind AI feature. Before creating new code, components, services, APIs, or agents, the team searches existing repository assets, installed dependencies, official documentation, Skills, MCP tools, and open-source solutions. The outcome is documented here.

---

## Assessment format

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|

**Decision codes:**

- **REUSE** — use existing implementation as-is.
- **EXTEND** — improve or wrap an existing implementation.
- **INTEGRATE** — adopt an external library or service.
- **BUILD** — create custom code because no suitable solution exists.

---

## Block 0 — Foundation

### Backend framework and configuration

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| FastAPI app | EXTEND | `backend/src/backend/main.py` | Already creates app with CORS and `/api/v1/health`. Will add routers, lifespan DB check, and global exception handler. | None |
| Settings / `.env` loading | REUSE | `pydantic-settings` in `pyproject.toml` | Standard FastAPI config pattern; already installed. | None |
| PostgreSQL driver | EXTEND | `psycopg[binary]` (v3) | Base `psycopg` requires a system libpq, which is missing on Windows. Binary extra bundles libpq for reproducible cross-platform startup. | `psycopg[binary]` |
| ORM / models | REUSE | `sqlalchemy>=2.1.10` | Use SQLAlchemy 2.0 declarative mapping for all tables. No Alembic needed because schema is managed by Docker init scripts for the prototype. | None |
| Database session | REUSE | SQLAlchemy `sessionmaker` + FastAPI dependency | Standard pattern; already available. | None |

### Authentication and RBAC

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Password hashing | INTEGRATE | `passlib[bcrypt]` | Established, maintained, and FastAPI official docs recommend bcrypt via passlib. No custom crypto. | `passlib[bcrypt]` |
| JWT encoding/decoding | INTEGRATE | `python-jose[cryptography]` | FastAPI official tutorial uses python-jose for JWT. Cryptography backend is secure and maintained. | `python-jose[cryptography]` |
| Role-based access | BUILD | FastAPI dependency functions | Roles are simple (`admin`, `teacher`, `student`) and project-specific. A small custom dependency is clearer than a generic RBAC library. | None |
| Auth router | BUILD | FastAPI APIRouter | Project-specific endpoints (`/auth/login`, `/auth/me`) and token logic. | None |

**Reuse rationale:** No existing auth code exists in the baseline. `passlib` and `python-jose` are the de-facto standard pair for FastAPI auth; they are small, well-maintained, and avoid building custom security primitives.

### Audit logging

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Audit middleware/dependency | BUILD | FastAPI dependency + SQLAlchemy model | Audit rules are project-specific (append-only, actor, entity, payload). A custom dependency is simpler than a generic audit framework. | None |
| Append-only enforcement | BUILD | Schema + router design | Only POST into `audit_log`; no UPDATE/DELETE routes. | None |

### LLM client and offline fallback

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| HTTP client for providers | REUSE | `httpx` in `pyproject.toml` | Already installed. OpenAI-compatible endpoints are simple JSON POST calls; httpx + Pydantic validation is sufficient and keeps dependencies minimal. | None |
| OpenAI SDK | NOT USED | `openai` package | Avoided because `httpx` already covers the required calls and adding another dependency is unnecessary for the prototype. Documented here as an explicit decision. | None (avoided) |
| LLMClient abstraction | BUILD | Custom class | Needs project-specific provider switch (Z.ai / Ollama Cloud / offline), caching, schema validation, and latency/cost logging. | None |
| Offline fallback templates | BUILD | Python string templates + deterministic functions | Required by the demo to work without API keys. Domain-specific templates for room selection, allocation, summary, mock exam, grading. | None |
| Local response cache | EXTEND | `functools.lru_cache` or simple dict keyed by fingerprint | Simple, dependency-free cache for deterministic offline responses. | None |

### Frontend structure, login, and role navigation

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Component framework | REUSE | Angular 18 standalone components | Already installed and configured. | None |
| Styling | REUSE | Tailwind CSS | Already installed and configured in `frontend/tailwind.config.js` and `styles.scss`. | None |
| Routing | REUSE | Angular Router | Already installed; no additional routing library needed. | None |
| HTTP client | REUSE | Angular `HttpClient` | Already part of `@angular/common/http`. | None |
| Forms | REUSE | Angular Reactive Forms | Already part of `@angular/forms`. | None |
| Authentication state | BUILD | Angular signal-based service | Small custom `AuthService` using signals and `HttpClient`. No need for a third-party auth library for a simple JWT + role flow. | None |
| Route guards | BUILD | Angular `CanActivateFn` guards | Project-specific role checks. | None |
| HTTP interceptor | BUILD | Angular `HttpInterceptorFn` | Adds Bearer token to outgoing requests. | None |
| Login page | BUILD | Standalone component | Project-specific UI. | None |
| Role navigation shell | BUILD | Standalone component | Project-specific layout. | None |

### Testing

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Backend tests | REUSE | `pytest` in `pyproject.toml` | Already installed. Add integration tests against PostgreSQL container. | None |
| Frontend tests | REUSE | Karma + Jasmine (via Angular CLI) | Already configured by `ng new`. | None |
| Browser E2E | REUSE | `@playwright/test` in `frontend/package.json` | Already installed for MCP/browser validation. Use for demo scenario if time permits. | None |

---

## Block 1 — Core deterministic APIs

### Rooms, availability, and booking

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Room list + filters | EXTEND | Existing `Room` model + `RoomRead` schema + FastAPI app | `Room` and `RoomRead` already exist; add query-parameter filters and an availability flag. | None |
| Availability window | BUILD | SQLAlchemy query over `room_bookings` | Domain-specific business rule (is room free between start/end?). No generic scheduler library needed. | None |
| Booking creation | BUILD | FastAPI router + SQLAlchemy transaction | Needs project-specific EXCLUDE-constraint error handling, audit logging, and conflict response format. | None |
| Conflict detection | INTEGRATE | PostgreSQL EXCLUDE constraint already in schema | Database-level enforcement via `no_overlapping_booking`; application layer maps `IntegrityError` to 409 response. | None |
| Concurrent booking safety | INTEGRATE | PostgreSQL row-level locking + EXCLUDE constraint | Use `SELECT FOR UPDATE` on room and rely on EXCLUDE to guarantee only one overlapping confirmed booking persists. | None |

### Exams, registration, and allocation

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Exam CRUD | BUILD | FastAPI router + existing `Exam`/`ExamRead` schemas | Project-specific fields (`starts_at`, `duration_min`, `status`) and RBAC. | None |
| Student registration | BUILD | SQLAlchemy bulk insert into `exam_registrations` | Simple domain-specific logic; generic registration libraries are overkill. | None |
| Deterministic allocation | BUILD | Python deterministic algorithm + `allocations` table | Required for reproducible seating plans; no external allocation framework needed for a prototype. | None |
| Seating plan | BUILD | JSON response derived from `allocations` | Simple aggregation by room/seat. | None |
| CSV export | BUILD | Python `csv` standard library | No third-party CSV library required. | None |

### Frontend admin pages

| Feature | Decision | Existing solution | Why chosen / why custom | Dependencies added |
|---------|----------|-------------------|-------------------------|--------------------|
| Admin exam/room UI | BUILD | Extend existing `admin-dashboard.component.ts` + `AuthService` | Need real API-backed room/exam/allocation pages. Existing shell only shows cards. | None |
| HTTP services for rooms/exams | BUILD | Extend `HttpClient` + existing `AuthService` pattern | Project-specific endpoints; small services follow existing signal-based pattern. | None |

**Reuse rationale:** Block 1 reuses all Block 0 infrastructure (models, schemas, auth, audit, main.py) and only adds thin routers/services. No new dependencies are required. The EXCLUDE constraint in PostgreSQL is the canonical conflict-detection mechanism, so we integrate it rather than building a custom overlapping-window check in Python.

---

## Dependencies added in Block 0

| Dependency | Version | License | Purpose | Compatibility |
|------------|---------|---------|---------|---------------|
| `passlib[bcrypt]` | latest compatible | BSD | Password hashing | Python 3.11, FastAPI |
| `python-jose[cryptography]` | latest compatible | MIT | JWT signing/validation | Python 3.11, FastAPI |
| `psycopg[binary]` | 3.3.10 | LGPL | PostgreSQL driver with bundled libpq | Python 3.11, SQLAlchemy 2 |
| `email-validator` | 2.2.0 | MIT | Email validation for Pydantic `EmailStr` | Python 3.11, Pydantic v2 |

---

## Open-source alternatives considered

### Auth

- **Authlib / OAuth**: too heavy; we only need simple JWT login, not OAuth.
- **FastAPI-Users**: excellent but opinionated and adds an abstraction layer we do not need for three roles.
- **Starlette's built-in auth**: insufficient for JWT + role guards.

### LLM

- **OpenAI Python SDK**: standard but adds a dependency. Rejected because `httpx` already installed and OpenAI-compatible endpoints are trivial to call directly.
- **LangChain / LlamaIndex**: too heavy for deterministic offline templates and simple provider calls.

### Frontend auth

- **@auth0/auth0-angular**, **angular-oauth2-oidc**: overkill for local JWT + role guards.

---

## How to update this register

When implementing a new feature:

1. Search existing code, dependencies, Skills, MCPs, and docs.
2. Choose REUSE / EXTEND / INTEGRATE / BUILD.
3. Add a row to the relevant block table.
4. If a dependency is added, record name, version, license, purpose, and compatibility.
5. If custom code is created, explain why existing solutions were unsuitable.
