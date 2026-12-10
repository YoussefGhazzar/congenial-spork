# DECISIONS.md

## Recorded technical decisions

### 1. Baseline repository initialization
- **Decision**: Initialize a minimal baseline repository in the workspace because no existing project code was found.
- **Reason**: The mission requires a working environment and shared baseline. Without code, environment validation (build, run, test) could not be performed.
- **Scope**: Skeleton only; no feature implementation beyond welcome and health endpoints.

### 2. PostgreSQL via Docker
- **Decision**: Run PostgreSQL 15 in a Docker container rather than installing a system service.
- **Reason**: Keeps the development environment isolated and reproducible across the three team machines without changing system configuration.
- **Trade-off**: Requires Docker Desktop to be running.

### 3. Tailwind CSS for styling
- **Decision**: Use Tailwind CSS as the single styling approach in Angular.
- **Reason**: Rapid, consistent UI composition without writing custom CSS; aligns with the hackathon plan.
- **Consequence**: Team must avoid custom CSS except in `styles.scss`.

### 4. Skills as workspace-scoped custom instructions
- **Decision**: Create all eight required Skills as custom `SKILL.md` files under `.zcode/skills/` instead of searching for external packages.
- **Reason**: None of the exact skill names existed in trusted sources, and the project needs precise, domain-specific instructions.

### 5. MCP servers as workspace-scoped stdio servers
- **Decision**: Configure all five MCP servers in `.zcode/config.json` using `cmd /c npx -y ...` for npm-based packages and `uvx` for the Git server.
- **Reason**: Windows requires `cmd /c` wrapper to resolve `npx`; workspace scope keeps the configuration versioned with the project.

### 6. AI providers kept separately configurable
- **Decision**: Add distinct `edumind-zai` and `edumind-ollama-cloud` OpenAI-compatible providers with empty API keys.
- **Reason**: The user must supply real keys and model IDs; the setup must not silently substitute one provider for the other.

### 7. No facial/biometric proctoring
- **Decision**: Proctoring will use only non-biometric indicators and require human review.
- **Reason**: Ethical guardrails required by the project brief and hackathon evaluation criteria.

### 8. Three independent implementations from one baseline
- **Decision**: All three members will independently build the complete EduMind AI stack from the same validated baseline (`8454a0d`). The original M1/M2/M3 labels become quality leads, not module owners.
- **Reason**: The hackathon rules explicitly forbid dividing modules. Each member must be able to run and demo the full project. Independent copies also reduce single points of failure and make merges safer.
- **Scope / consequence**: Every feature (schema, auth, API, UI, LLM adapter, agents, tests) is implemented in each member's branch. Contract and schema changes are synchronized at cross-member syncs; no member waits for another to finish a layer.
- **Date**: 2026-12-10.

### 9. Acceptance tests required for every feature
- **Decision**: No feature is considered delivered until it has a backend pytest, a frontend Angular test, and a DB assertion where applicable, all passing on every independent copy.
- **Reason**: The 48-hour phase is short and integration-heavy. Tests are the only reliable way to keep three independent implementations aligned and to prove demo readiness.
- **Scope / consequence**: `docs/ACCEPTANCE_TESTS.md` is the source of truth. Test failures block the next block. P3 polish can be dropped, but not tests for delivered features.
- **Date**: 2026-12-10.

### 10. 8-minute demo scenario runs offline only
- **Decision**: The single demo scenario is designed to run entirely with `LLM_MODE=offline`. No live Z.ai or Ollama Cloud API calls are required.
- **Reason**: Network failures and missing API keys are the highest demo risks. Offline deterministic fallback neutralizes them and keeps the demo reproducible in every independent copy.
- **Scope / consequence**: `docs/DEMO_SCENARIO.md` describes the script. Cloud-provider keys remain optional; the orchestrator, agents, summary, mock-exam generation, and grading all use local templates.
- **Date**: 2026-12-10.

### 11. Dependency-aware implementation sequence
- **Decision**: The team follows the order schema + seed → auth/RBAC → audit logging → LLMClient + offline fallback → Angular structure/login/role navigation → core deterministic workflows → agentic layer → demo hardening.
- **Reason**: Many features depend on schema, auth, and the offline fallback. Building them in the wrong order produces throwaway mock code and integration bugs.
- **Scope / consequence**: `docs/IMPLEMENTATION_ROADMAP_48H.md` is updated with this sequence. Block 0 is extended from H0–H2 to H0–H4 to accommodate the full foundation.
- **Date**: 2026-12-10.

### 12. Keep repository layout
- **Decision**: Keep the current `frontend/`, `backend/`, `database/`, `docs/`, `evaluation/` layout rather than renaming to `apps/web/`, `apps/api/`, `db/`.
- **Reason**: The baseline is already initialized and working. Renaming folders mid-hackathon creates churn and breaks configured tooling with no functional benefit.
- **Scope / consequence**: Documented in `docs/TEAM_REPRODUCTION_GUIDE.md`. The spec's preferred layout is noted as a future alignment, not a prototype requirement.
- **Date**: 2026-12-10.

### 13. Room booking columns for immutable EXCLUDE constraint
- **Decision**: `room_bookings` stores `booking_date DATE`, `start_time TIMESTAMPTZ`, and `end_time TIMESTAMPTZ`. The PostgreSQL EXCLUDE constraint uses `tstzrange(start_time, end_time)` to enforce immutable overlap detection.
- **Reason**: PostgreSQL requires immutable expressions in EXCLUDE constraints. Combining a `DATE` and a `TIME` into a `timestamptz` inside the constraint is not immutable because of timezone. Storing the full timestamp keeps the constraint valid while still exposing the spec's `booking_date` column.
- **Scope / consequence**: API consumers must provide `start_time` and `end_time` as full ISO-8601 timestamps; `booking_date` is stored explicitly and should match `start_time::date`. Documented here and in the schema.
- **Date**: 2026-12-10.

### 14. psycopg binary extra for cross-platform reproducibility
- **Decision**: Use `psycopg[binary]` instead of plain `psycopg`.
- **Reason**: The plain package requires a system `libpq` installation, which was missing in the Windows development environment and would likely be missing on other team machines. The binary extra bundles libpq and makes Docker + local pytest reproducible without extra system setup.
- **Scope / consequence**: Dependency recorded in `backend/pyproject.toml` and `docs/REUSE_REGISTER.md`.
- **Date**: 2026-12-10.

## How to add a decision

When a new technical choice is made, append an entry with:

- Decision
- Reason
- Scope / consequence
- Date and author (optional)
