# ACCEPTANCE_TESTS.md

## Test philosophy

Every feature delivered during the 48-hour phase must have at least one test in each applicable layer:

- **Backend (B):** `pytest` in `backend/tests/`. Tests HTTP contracts, business rules, and side effects.
- **Frontend (F):** Angular unit/integration tests with Karma/Jest. Tests component rendering, service calls, guards, and user interactions.
- **Database (D):** SQL assertions run via `pytest` against the seeded PostgreSQL container. Tests schema constraints, indexes, and seed volumes.

A feature is **not done** until its acceptance tests pass on all three independent copies.

---

## Test commands

```bash
# Backend
cd backend
uv run pytest -q

# Frontend
cd frontend
ng test --watch=false --browsers=ChromeHeadless

# Database schema + seed (run from repository root)
cd database
docker compose up -d
sleep 5
psql "postgresql://edumind:edumind@localhost:5432/edumind" -c "\dt"
```

---

## Feature: Schema and seed data

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-SCHEMA-01 | R-7.1–R-7.11 | D | All 16 tables exist. | `\dt` in psql | 16 tables listed. |
| T-SCHEMA-02 | R-7.4 | D | EXCLUDE constraint active. | `SELECT conname FROM pg_constraint WHERE conname = 'no_overlapping_booking';` | One row. |
| T-SEED-01 | R-7.11 | D | 12 named demo users exist (3 demo + 3 teachers + 6 students). | `SELECT role, COUNT(*) FROM users WHERE email !~ '^s[0-9]{3}@edumind\.demo$' GROUP BY role;` | admin=1, teacher=4, student=7. |
| T-SEED-02 | R-7.11 | D | Room volumes match spec. | `SELECT COUNT(*) FROM rooms;` | 12. |
| T-SEED-03 | R-7.11 | D | Document chunk volumes match spec. | `SELECT COUNT(*) FROM document_chunks;` | ~240. |
| T-SEED-04 | R-7.11 | D | Registration volumes match spec. | `SELECT COUNT(*) FROM exam_registrations;` | 180. |

---

## Feature: Authentication and RBAC

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-AUTH-01 | R-3.1, R-6.2 | B | Login returns signed JWT. | `pytest tests/test_auth.py::test_login_returns_token` | 200 + `access_token` + role claim. |
| T-AUTH-02 | R-6.2 | B | Token expires after 8 hours. | `pytest tests/test_auth.py::test_token_expiry` | Decoded `exp - iat` ≈ 28800 s. |
| T-AUTH-03 | R-10.10 | B | Passwords are hashed, not stored plaintext. | `pytest tests/test_auth.py::test_password_hashed` | `password_hash` starts with `$2b$` or argon prefix. |
| T-AUTH-04 | R-6.14 | B | Missing token returns `AUTH_REQUIRED`. | `pytest tests/test_auth.py::test_missing_token` | 401, code `AUTH_REQUIRED`. |
| T-AUTH-05 | R-6.14 | B | Cross-role access returns `FORBIDDEN`. | `pytest tests/test_auth.py::test_student_cannot_admin` | 403, code `FORBIDDEN`. |
| T-AUTH-06 | F | F | Login form renders and submits. | `ng test --testNamePattern="LoginComponent"` | Component created, service called. |
| T-AUTH-07 | F | F | Role guard redirects anonymous users. | `ng test --testNamePattern="AuthGuard"` | Router navigates to `/login`. |

---

## Feature: Rooms and booking

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-ROOM-01 | R-6.4, AC-S1 | B | Room list filters by building and camera. | `pytest tests/test_rooms.py::test_list_rooms_filtered` | Returns only matching rooms. |
| T-ROOM-02 | R-6.4 | B | Availability slots returned for free rooms. | `pytest tests/test_rooms.py::test_room_availability` | Free room has `available=true`. |
| T-ROOM-03 | R-6.5, AC-S2 | B | Free booking returns 201. | `pytest tests/test_bookings.py::test_create_booking` | 201, row in `room_bookings`. |
| T-ROOM-04 | R-6.5, AC-S3 | B | Overlapping booking returns 409 with conflict details. | `pytest tests/test_bookings.py::test_booking_conflict` | 409, code `ROOM_BOOKING_CONFLICT`, details contain conflicting window. |
| T-ROOM-05 | R-4.8, AC-S4 | D | Concurrent bookings result in one confirmation. | Run two overlapping inserts in parallel via pytest | Exactly one commit succeeds. |
| T-ROOM-06 | F | F | Room list renders mock data and filters. | `ng test --testNamePattern="RoomListComponent"` | Table rows match filtered mock count. |
| T-ROOM-07 | F | F | Booking form shows conflict message. | `ng test --testNamePattern="BookingFormComponent"` | Error toast displays conflict code. |

---

## Feature: Exams, registration, allocation

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-EXAM-01 | R-2.4, AC-E1 | B | Create exam and list includes it. | `pytest tests/test_exams.py::test_create_and_list_exam` | Exam row with date/duration. |
| T-EXAM-02 | R-2.4 | B | Register students to exam. | `pytest tests/test_exams.py::test_register_students` | Count matches registered list. |
| T-ALLOC-01 | R-2.5, AC-E2 | B | Allocation covers all registered students. | `pytest tests/test_allocation.py::test_allocation_coverage` | `allocations` count = registrations count. |
| T-ALLOC-02 | R-2.5, AC-E3 | D | No duplicate seat labels per exam. | `SELECT exam_id, seat_label FROM allocations GROUP BY exam_id, seat_label HAVING COUNT(*) > 1;` | Empty result. |
| T-ALLOC-03 | R-2.5 | B | Allocation rejects capacity overflow. | `pytest tests/test_allocation.py::test_capacity_exceeded` | 400/409, code `CAPACITY_EXCEEDED`. |
| T-ALLOC-04 | R-2.6, AC-E4 | B | Attendance CSV export content. | `pytest tests/test_allocation.py::test_attendance_csv` | CSV contains name, group, seat_label. |
| T-ALLOC-05 | F | F | Allocation button triggers service call. | `ng test --testNamePattern="ExamDetailComponent"` | Service `allocate` called once. |
| T-ALLOC-06 | F | F | Seating plan renders seats. | `ng test --testNamePattern="SeatingPlanComponent"` | Number of seat elements ≥ 1. |

---

## Feature: Orchestrator and agent plan

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-ORCH-01 | R-2.14, AC-I1 | B | Natural-language intent returns ≥3 steps. | `pytest tests/test_orchestrator.py::test_intent_produces_plan` | `len(plan.steps) >= 3`. |
| T-ORCH-02 | R-2.15 | B | Plan trace includes agent, status, duration, output. | `pytest tests/test_orchestrator.py::test_plan_trace_fields` | All fields present. |
| T-ORCH-03 | R-2.15, AC-I2 | B | Execution without approval is rejected. | `pytest tests/test_orchestrator.py::test_unapproved_execution_fails` | 403/409, no DB writes. |
| T-ORCH-04 | AC-I3 | B | Invalid agent output is rejected with no side effect. | `pytest tests/test_orchestrator.py::test_invalid_output_rejected` | Code `LLM_OUTPUT_INVALID`, DB unchanged. |
| T-ORCH-05 | AC-I4 | D | LLM call latency/cost logged. | `SELECT COUNT(*) FROM audit_log WHERE action='LLM_CALL';` | ≥1 row after orchestrator call. |
| T-ORCH-06 | F | F | Plan viewer renders steps and approve button. | `ng test --testNamePattern="PlanViewerComponent"` | Steps rendered; approve button present. |

---

## Feature: Proctoring

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-PROC-01 | R-6.11 | B | Start proctoring session with consent. | `pytest tests/test_proctoring.py::test_start_session` | Session row created. |
| T-PROC-02 | R-6.12, AC-P1 | B | Incident queue lists pending incidents. | `pytest tests/test_proctoring.py::test_list_incidents` | Returns seeded incidents. |
| T-PROC-03 | R-6.13, AC-P2 | B | Review decision is immutable and traced. | `pytest tests/test_proctoring.py::test_review_decision` | Status updated; audit row created; second PATCH fails or is rejected. |
| T-PROC-04 | R-10.2, R-10.4 | D | Incident table has no biometric/person-id/sanction fields. | `\d proctoring_incidents` in psql | No `face_id`, `biometric_*`, `sanction`, `score` columns. |
| T-PROC-05 | R-10.3 | B | Student cannot review incidents of others. | `pytest tests/test_proctoring.py::test_student_cannot_review_others` | 403. |
| T-PROC-06 | R-2.9, AC-P4 | B | Session report aggregates without PII. | `pytest tests/test_proctoring.py::test_session_report` | Counts by type/room; no `full_name` field. |
| T-PROC-07 | R-10.9 | D | Expired fragments are purged. | `pytest tests/test_proctoring.py::test_purge_expired_fragments` | Rows with `retention_until < now()` removed. |
| T-PROC-08 | F | F | Review console polls and renders queue. | `ng test --testNamePattern="ReviewConsoleComponent"` | Incident rows rendered; decision form present. |

---

## Feature: Learning (summary, mock exam, grading, progress)

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-LEARN-01 | R-6.7, AC-A1 | B | Course summary matches output schema. | `pytest tests/test_learning.py::test_summarize_schema` | Pydantic validation passes. |
| T-LEARN-02 | R-6.8, AC-A2 | B | Mock exam generation respects blueprint. | `pytest tests/test_learning.py::test_mock_exam_blueprint` | Question counts match blueprint. |
| T-LEARN-03 | R-6.9, AC-A3 | B | Grading returns score + per-question feedback. | `pytest tests/test_learning.py::test_grade_mock_exam` | Score between 0 and max; feedback for each question. |
| T-LEARN-04 | R-2.13, AC-A4 | B | Progress analysis returns weakness + recommendation. | `pytest tests/test_learning.py::test_progress_analysis` | `weaknesses` non-empty; `recommendation` non-empty. |
| T-LEARN-05 | R-4.4, AC-A5 | B | Offline fallback produces deterministic output. | `pytest tests/test_llm.py::test_offline_fallback_deterministic` | Same input → same output; no external call. |
| T-LEARN-06 | F | F | Course summary page renders sections. | `ng test --testNamePattern="CourseSummaryComponent"` | Key concepts and flashcards visible. |
| T-LEARN-07 | F | F | Mock exam timer submits and results page shows feedback. | `ng test --testNamePattern="MockExamComponent"` | Results component receives graded output. |

---

## Feature: Audit log and security

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-AUDIT-01 | R-6.3, AC-T3 | B | Every business POST/PATCH creates audit row. | `pytest tests/test_audit.py::test_audit_traces_writes` | Audit row count increases for each write. |
| T-AUDIT-02 | R-10.5 | B | Audit log has no UPDATE/DELETE routes. | `grep -R "audit_log" backend/src/backend/routers` | Only GET/POST references. |
| T-SEC-01 | R-10.10 | B | Parameterized SQL only (no string formatting). | `grep -R "f\".*SELECT\|f'.*SELECT" backend/src/backend` | No raw f-string SQL. |
| T-SEC-02 | R-10.10 | B | Secrets loaded from `.env`, not committed. | `git grep -n "sk-\|password\|api_key" backend/src` | Only placeholder/example references. |
| T-SEC-03 | R-10.6 | B | No facial recognition / biometric code. | `grep -R -i "face\|biometric\|facial" backend frontend` | Only documentation references; no functional code. |

---

## Feature: Demo scenario and reproducibility

| ID | Req. | Layer | Test | Command / Query | Pass criteria |
|----|------|-------|------|-----------------|---------------|
| T-DEMO-01 | R-9.4, R-9.5 | B | Offline mode flag active. | `curl -s http://localhost:8000/api/v1/info` | Response contains `llm_mode: offline`. |
| T-DEMO-02 | AC-T2 | D | Single-command startup completes. | Run `start-demo.sh` or `docker compose up` from root | All services healthy within 60 s. |
| T-DEMO-03 | AC-T4 | E2E | Full demo scenario under 8 minutes. | Manual timed run or Playwright script | ≤8 minutes. |
| T-DEMO-04 | R-9.1 | B | Demo accounts authenticate. | `pytest tests/test_auth.py::test_demo_accounts` | All three roles log in successfully. |

---

## Test result tracking

Record results in `evaluation/RESULTS.md` and `evaluation/SCORECARD.csv` per member. A feature passes when all its listed tests pass on that member's copy.

| Member | Backend pass | Frontend pass | DB pass | E2E pass |
|--------|--------------|---------------|---------|----------|
| M1 | — | — | — | — |
| M2 | — | — | — | — |
| M3 | — | — | — | — |
