:
# IMPLEMENTATION_ROADMAP_48H.md

## Important note on team organization

The original EduMind AI specification assigns each member a primary focus:

- **Member 1 (M1)** — Interface: Angular 18 + Tailwind CSS.
- **Member 2 (M2)** — Socle applicatif: FastAPI + PostgreSQL.
- **Member 3 (M3)** — Intelligence artificielle et systèmes agentiques.

However, the hackathon rule is that **all three members must independently develop the complete project from the same baseline**. The role labels below indicate who **leads** and **owns the quality** of a given layer, not who works on it exclusively. Every member must be able to demonstrate the full stack.

---

## Roadmap principles

1. **Foundation first:** schema, auth, core deterministic APIs before UI or agents.
2. **Contract-driven:** freeze `docs/api-contract.md` at H8 so all three members can work in parallel.
3. **Mocks early:** frontend consumes mock JSON from H4 until the backend endpoint is ready.
4. **Demo-defined:** every task maps to one of the five demo paths or fallback paths.
5. **Merge often:** at least one merge per 6-hour block.
6. **No destructive dependency upgrades:** keep Angular 18, FastAPI 0.166, PostgreSQL 15.

---

## Block 0 — H0 to H2: alignment and foundation

**Goal:** turn the baseline skeleton into a valid starting point for parallel work.

### M1 — Interface lead

- Read `docs/REQUIREMENTS_TRACEABILITY.md` and `docs/BASELINE_GAP_ANALYSIS.md`.
- Create Angular folder structure:
  - `src/app/core/` (services, interceptors, guards, auth store),
  - `src/app/features/admin/`,
  - `src/app/features/teacher/`,
  - `src/app/features/student/`,
  - `src/app/features/proctoring/`,
  - `src/app/features/agent-plan/`,
  - `src/app/shared/` (button, card, table, modal, notification components).
- Implement login screen and role-based navigation shell.
- Create mock JSON files under `src/assets/mocks/` for rooms, exams, plans, incidents.
- **Deliverable:** login screen renders; navigation visible per role; build passes.

### M2 — Socle applicatif lead

- Rewrite `database/init/01_baseline.sql` to match §7.2 exactly (users, rooms, room_bookings, courses, documents, document_chunks, past_exams, exams, exam_registrations, allocations, mock_exams, mock_attempts, skill_scores, proctoring_sessions, proctoring_incidents, audit_log).
- Enable `btree_gist` and add the `no_overlapping_booking` EXCLUDE constraint.
- Expand `database/init/02_seed.sql` to spec volumes: 12 users, 12 rooms, 6 courses, 9 documents (240 chunks), 4 past exams, 3 exams, 180 registrations, 12 incidents, 6 proctoring sessions.
- Implement `users` table, password hashing, JWT login endpoint `POST /api/v1/auth/login`.
- Implement global error handler and audit-log middleware.
- **Deliverable:** `docker compose up` recreates full schema + seed; login returns token.

### M3 — AI and agents lead

- Set up `backend/src/backend/llm/` package:
  - `client.py` — `LLMClient` with provider switch (Z.ai / Ollama / offline),
  - `fallback.py` — deterministic templates for room selection, allocation, summary, mock exam generation, grading,
  - `cache.py` — local response cache by request fingerprint,
  - `config.py` — provider settings from `.env`.
- Create prompt library under `backend/src/backend/prompts/`:
  - `rooms.py`, `allocation.py`, `summary.py`, `mock_exam.py`, `grading.py`, `orchestrator.py`.
- **Deliverable:** `LLMClient.generate()` works offline; cloud calls are wired but untested until keys arrive.

### Cross-member sync (H2, 15 min)

- Review aligned schema and API contract draft.
- Decide: keep repository layout `frontend/`, `backend/`, `database/` (do not rename).
- Agree on demo user credentials and role labels.

---

## Block 1 — H2 to H8: foundations and API contract

**Goal:** core deterministic APIs and frontend mocks are ready; M1 can build UI against mocks.

### M1 — Interface lead

- Build shared component library using Tailwind only:
  - Button, input, select, card, table, modal, toast notification.
- Build admin room-list page with filters (building, capacity, camera).
- Build booking form and conflict display.
- Build exam-list and exam-creation pages.
- Implement HTTP interceptor for JWT and global error display.
- Wire UI to mock JSON first; prepare service switch to real API.
- **Deliverable:** all admin pages render against mocks; build passes.

### M2 — Socle applicatif lead

- Implement and test:
  - `GET /api/v1/rooms` with filters,
  - `POST /api/v1/room-bookings` with 409 conflict response,
  - `POST /api/v1/exams`,
  - exam registration endpoints,
  - `POST /api/v1/exams/{id}/allocate` deterministic algorithm,
  - `GET /api/v1/exams/{id}/seating-plan`,
  - `GET /api/v1/exams/{id}/attendance-list` export (CSV).
- Add role-based access control dependencies.
- Write pytest tests for conflict detection, allocation, capacity, unique seats.
- Freeze `docs/api-contract.md` v0 at H8.
- **Deliverable:** all above endpoints tested; contract document committed.

### M3 — AI and agents lead

- Implement agent tool functions (deterministic wrappers):
  - `select_rooms` (calls rooms API),
  - `propose_allocation` (calls allocation API),
  - `verify_coverage` (checks camera availability),
  - `summarize_course` (placeholder using LLM),
  - `generate_mock_exam` (placeholder using LLM),
  - `grade_mock_exam` (placeholder using LLM).
- Implement orchestrator intent classification and plan builder.
- Implement `POST /api/v1/agents/plans` returning structured plan with steps and attention points.
- **Deliverable:** orchestrator returns a plan for the demo intent; no DB writes yet.

### Cross-member sync (H4, 15 min)

- M2 shares API contract v0 and mock-compatible payload shapes.
- M3 shares orchestrator step schema.
- M1 confirms UI can consume mocks.

### Cross-member sync (H8, 15 min)

- Contract v0 is frozen.
- Commit to main and tag `milestone-h8`.

---

## Block 2 — H8 to H16: core administrative and learning backend + UI integration

**Goal:** admin and teacher flows work end-to-end on real data.

### M1 — Interface lead

- Switch admin services from mocks to real API for rooms, bookings, exams, allocation.
- Implement seating-plan viewer and attendance-list export button.
- Implement teacher course-list and document upload UI.
- Implement student dashboard skeleton.
- **Deliverable:** admin can create an exam, book rooms, run allocation, and view seating plan.

### M2 — Socle applicatif lead

- Implement `courses`, `documents`, `document_chunks` endpoints (CRUD, text chunking).
- Implement `past_exams` endpoints.
- Implement `audit_log` viewer endpoint.
- Add `GET /api/v1/proctoring/reports/{exam_id}` aggregate endpoint (prepared for later use).
- Continue expanding seed data for realistic volumes.
- **Deliverable:** learning content and audit APIs tested.

### M3 — AI and agents lead

- Integrate agent tools with real endpoints (rooms, allocation).
- Implement plan execution engine with human-approval gate.
- Add schema validation for every agent output; reject invalid outputs without DB writes.
- Add latency/cost logging for every LLM call.
- **Deliverable:** approved plan triggers actual room booking and allocation.

### Cross-member sync (H12, 15 min)

- Demo first end-to-end flow: login → create exam → allocate → view seating plan.
- Identify any contract mismatch and fix immediately.

---

## Block 3 — H16 to H26: agentic layer, proctoring, and learning integration

**Goal:** the agentic plan and review console are functional; learning loop works.

### M1 — Interface lead

- Implement agent-plan viewer component (steps, status, duration, outputs, attention points, approve button).
- Implement proctoring review console:
  - incident queue with severity,
  - sample clip/fragment placeholder viewer,
  - decision form (confirm/dismiss with comment),
  - 5-second polling for new incidents.
- Implement student learning UI:
  - course summary display,
  - mock exam page with timer,
  - results/correction page with per-question feedback,
  - progress chart (hand-drawn SVG as required).
- **Deliverable:** plan viewer and review console render real data; learning UI navigable.

### M2 — Socle applicatif lead

- Implement proctoring tables and endpoints:
  - `POST /api/v1/proctoring/sessions`,
  - `GET /api/v1/proctoring/incidents`,
  - `PATCH /api/v1/proctoring/incidents/{id}`.
- Implement non-biometric detector logic on sample clips (simple rule-based event generator).
- Implement retention/purge logic for expired fragments.
- Implement `GET /api/v1/audit-log`.
- **Deliverable:** proctoring API tested; review decisions immutable; purge job runs.

### M3 — AI and agents lead

- Implement learning LLM workflows:
  - `POST /api/v1/learning/summarize`,
  - `POST /api/v1/learning/mock-exams`,
  - `POST /api/v1/learning/mock-exams/{id}/grade`,
  - progress analysis and `skill_scores` update.
- Ensure all LLM outputs validate against Pydantic schemas.
- Ensure offline fallback produces deterministic but plausible results.
- **Deliverable:** a student can request a summary, take a mock exam, and receive graded feedback offline.

### Cross-member sync (H20, 15 min)

- Review privacy guardrails: confirm no biometric or sanction fields exist.
- Test offline fallback end-to-end.

### Cross-member sync (H26, 15 min)

- Feature freeze for new scope; only fixes and polish from here.
- Commit `milestone-h26`.

---

## Block 4 — H26 to H36: end-to-end integration and demo data

**Goal:** all five demo paths reachable from the UI; demo dataset complete.

### All members

- Run through the 8-minute demo script together.
- Fix any integration bug immediately.
- Complete seed data:
  - stable demo accounts,
  - 120-student exam,
  - pre-recorded incidents with review decisions,
  - sample course and mock exam.
- Implement `docs/demo-script.md` and presenter cheat sheet.
- Implement single-command startup script (`start-demo.sh` or root `docker-compose.yml`).
- Add audit-log viewer UI.

### M1 — Interface lead

- Polish all UI states: loading, empty, error, network error, action-in-progress.
- Projector-ready contrast and minimum 14 pt text.
- Keyboard navigation and responsive layout.

### M2 — Socle applicatif lead

- Write integration tests for the five demo paths.
- Ensure all acceptance criteria from §8 are covered by tests.
- Implement `LLM_UNAVAILABLE` fallback handling in orchestrator.

### M3 — AI and agents lead

- Build fallback formulations for the demo intent.
- Prepare the invalid-agent-output test case.
- Measure and record latency/cost for typical calls.

### Cross-member sync (H32, 15 min)

- Full demo run-through on a clean environment.

---

## Block 5 — H36 to H44: hardening, tests, and rehearsals

**Goal:** the demo is reliable and the repository is reproducible.

### All members

- Security scan: confirm no secrets committed, run `npm audit`, run `pip-audit` if available.
- Dependency freeze: no new major versions.
- Run full test suites:
  - `frontend`: `ng test --watch=false --browsers=ChromeHeadless`,
  - `backend`: `uv run pytest`.
- Perform timed demo rehearsals (target < 8 minutes).
- Rehearse three fallback paths:
  1. Motivated booking refusal,
  2. Invalid agent output,
  3. Offline demo.
- Create `demo-v1` tag at H44.

### M1 — Interface lead

- Final UI polish and labels.
- Prepare presenter cheat sheet and on-screen timing cues.

### M2 — Socle applicatif lead

- Final schema verification and seed reproducibility.
- Ensure single-command startup works on a clean machine.

### M3 — AI and agents lead

- Final fallback and guardrail verification.
- Confirm offline mode is default-ready.

---

## Block 6 — H44 to H48: final demo and closure

**Goal:** deliver the 8-minute demo and close the repository.

### H44–H46

- Final technical check:
  - PostgreSQL container up,
  - backend `uvicorn` running,
  - frontend `ng serve` or production build served,
  - offline mode enabled,
  - demo credentials visible.

### H46–H48

- Demo delivery.
- Post-demo:
  - Final commit any last fixes.
  - Fill `evaluation/RESULTS.md` and `evaluation/SCORECARD.csv`.
  - Update `docs/DECISIONS.md` with any last-minute arbitrages.
  - Push `main` and `demo-v1` tag to shared remote.

---

## Risk-adjusted fallback plan

If the team falls behind, drop features in this order (never drop security or privacy guardrails):

1. **P3 polish:** repository layout discussion, advanced progress charts, presenter cheat-sheet extras.
2. **P2 nice-to-haves:** progress analysis recommendations, model-call cost dashboard, session report aggregates.
3. **P1 secondary:** attendance-list export format variety (keep CSV only), audit-log advanced filters.
4. **Never drop:** authentication, room booking conflict, allocation, plan viewer, review queue, offline fallback, privacy constraints, audit log.

---

## Definition of done per block

| Block | Definition of done |
|-------|--------------------|
| H0–H2 | Schema matches spec; login returns token; UI shell renders; LLM client skeleton works offline. |
| H2–H8 | All core admin APIs tested and documented; UI uses mocks; orchestrator returns plan. |
| H8–H16 | Admin flows end-to-end on real data; plan execution with approval works. |
| H16–H26 | Proctoring and learning loops functional; review console and plan viewer real. |
| H26–H36 | Five demo paths reachable; demo dataset complete; single-command startup. |
| H36–H44 | Tests pass; rehearsals under 8 min; fallback paths rehearsed. |
| H44–H48 | Demo delivered; repository closed and tagged. |

---

## Key files to keep updated

- `docs/DECISIONS.md` — every technical arbitrage.
- `docs/api-contract.md` — contract v0 at H8.
- `docs/demo-script.md` — minute-by-minute demo.
- `evaluation/RESULTS.md` — cross-member test results.
- `evaluation/SCORECARD.csv` — acceptance tracking.
- `AGENTS.md` — update if engineering rules change.
