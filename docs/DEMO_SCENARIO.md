# DEMO_SCENARIO.md

## Demo identity

- **Name:** EduMind AI
- **Tagline:** Agentic exam management and learning assistance, transparent and under human control.
- **Duration:** 8 minutes (hard ceiling).
- **Mode:** Offline deterministic fallback only — no live Z.ai or Ollama Cloud calls.
- **Baseline:** commit `8454a0d`.

---

## Pre-demo checklist (2 minutes before start)

1. `docker compose up -d` in `database/` (PostgreSQL 15 up + seed loaded).
2. `cd backend && uv run uvicorn backend.main:app --reload` (or production command).
3. `cd frontend && ng serve` (or `npm run start:demo`).
4. Verify `.env` contains `LLM_MODE=offline`.
5. Open browser at `http://localhost:4200`.
6. Have the demo cheat sheet visible (next slide or printed).
7. Projector: high-contrast mode, text ≥14 pt.
8. No live AI API keys are required or loaded.

---

## Demo accounts

| Role | Email | Password | Purpose |
|------|-------|----------|---------|
| Admin | `admin@edumind.demo` | `demo-admin-48` | Orchestrator + exam planning + proctoring review |
| Teacher | `teacher@edumind.demo` | `demo-teacher-48` | Course/document upload (optional, H16+) |
| Student | `student@edumind.demo` | `demo-student-48` | Learning summary + mock exam |

All accounts are seeded in `database/init/02_seed.sql` and are fictional.

---

## One coherent 8-minute scenario

### Narrative arc

An administrator uses EduMind AI to plan an exam for 120 students. The orchestrator proposes a plan, encounters a room-booking conflict, switches rooms, and finally allocates every student. The administrator reviews pre-recorded proctoring incidents. A student then opens a course summary, takes a generated mock exam, and receives graded feedback. Finally, the audit log proves every action was traced.

### Minute 0:00–0:45 — Welcome and framing

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 0:00 | Presenter | Title slide | "EduMind AI — agentic exam management with human oversight." | Audience sees title. |
| 0:15 | Presenter | Login page | Log in as **Admin**. | Role-specific navigation appears (Admin). |
| 0:30 | Presenter | Admin dashboard | Brief framing: "Today the AI proposes, the human decides, and every action is logged." | Dashboard loads with zero errors. |

**Key line:** *"No facial recognition, no automatic verdict, no live AI API — the demo runs entirely offline."*

---

### Minute 0:45–2:00 — Orchestrator: plan an exam

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 0:45 | Presenter | Agent plan page | Type intent: *"Organise l'examen de Programmation Web du 15 janvier pour 120 étudiants."* | Orchestrator returns a plan with ≥3 traceable steps. |
| 1:00 | Presenter | Plan viewer | Expand steps: (1) select rooms, (2) book rooms, (3) allocate students, (4) verify coverage. | Each step shows agent, estimated duration, attention point. |
| 1:20 | Presenter | Plan viewer | Point out `requires_human_approval = true`. | Approve button is enabled; no DB write has happened yet. |
| 1:35 | Presenter | Plan viewer | Click **Approve**. | Plan status changes to `executing`. |

**Requirement hit:** R-2.14, R-2.15, AC-I1, AC-I2.

---

### Minute 2:00–3:15 — Booking conflict fallback

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 2:00 | Presenter | Plan viewer | Step 2 (`book_rooms`) turns red: 409 conflict. | Error body shows `{error: {code: "ROOM_BOOKING_CONFLICT", details: {room_id, conflicting_window}}}`. |
| 2:15 | Presenter | Plan viewer | Narration: "The agent did not overwrite the existing booking; it stopped and explained why." | Existing booking remains untouched in DB. |
| 2:30 | Presenter | Agent plan page | Type fallback intent: *"Planifie le même examin dans les salles alternatives."* | Orchestrator returns a new plan with different rooms. |
| 2:50 | Presenter | Plan viewer | Approve the revised plan. | Steps turn green one by one; rooms booked. |
| 3:05 | Presenter | Admin → room schedule | Show the newly booked slots. | Bookings appear for the chosen rooms and time window. |

**Requirement hit:** R-2.2, R-2.3, R-6.5, AC-S2, AC-S3, R-9.6 fallback #1.

---

### Minute 3:15–4:15 — Allocation and seating plan

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 3:15 | Presenter | Exam detail page | Click **Run allocation**. | Allocation completes; stats show 120/120 assigned. |
| 3:30 | Presenter | Seating plan | Open seating plan: room, row, seat labels. | No duplicate seats; groups optionally separated. |
| 3:50 | Presenter | Seating plan | Click **Export attendance list (CSV)**. | CSV download contains `name, group, seat_label`. |
| 4:05 | Presenter | CSV preview | Narration: "Every student has a unique seat; the system never leaves anyone behind." | 120 rows in CSV. |

**Requirement hit:** R-2.5, R-2.6, R-6.6, AC-E2, AC-E3, AC-E4.

---

### Minute 4:15–5:30 — Proctoring review

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 4:15 | Presenter | Proctoring → incidents | Switch to proctoring review console. | Pending incident queue loads (pre-seeded). |
| 4:30 | Presenter | Incident queue | Select an incident: type `second_presence`, confidence 0.72, seat label only. | No student identity, no face, no biometric data. |
| 4:45 | Presenter | Incident detail | Narration: "The system observes and signals; it does not condemn." | Decision choices are only **Confirm** or **Dismiss** with comment. |
| 5:00 | Presenter | Incident detail | Click **Confirm** and add comment: *"Deux silhouettes visibles sur le clip de référence."* | Decision saved; status becomes `confirmed`. |
| 5:15 | Presenter | Session report | Open session report: counts by indicator type and room, no PII. | Report aggregates without names. |

**Requirement hit:** R-2.7, R-2.8, R-2.9, R-6.11–R-6.13, AC-P1–AC-P4, R-10.1–R-10.4.

---

### Minute 5:30–6:45 — Student learning loop

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 5:30 | Presenter | Login page | Log out, then log in as **Student**. | Student dashboard appears. |
| 5:45 | Presenter | Course list | Open course *"Bases de données"*. | Summary loads: key concepts, Q/A, flashcards, sources. |
| 6:00 | Presenter | Course summary | Narration: "The summary is generated offline from seeded course documents." | Network tab shows no external LLM calls. |
| 6:15 | Presenter | Mock exam | Click **Generate mock exam** (10 questions). | Mock exam appears with timer. |
| 6:30 | Presenter | Mock exam | Submit answers. | Results page shows score, per-question feedback, weaknesses, recommendation. |

**Requirement hit:** R-2.10–R-2.13, R-6.7–R-6.9, AC-A1–AC-A4, AC-A5.

---

### Minute 6:45–7:45 — Audit trail and ethical limits

| Time | Speaker | Screen | Action | Verification |
|------|---------|--------|--------|--------------|
| 6:45 | Presenter | Admin → audit log | Log back in as **Admin** and open **Audit log**. | List shows every business action from the demo. |
| 7:00 | Presenter | Audit log | Filter by action `ALLOCATE` or `INCIDENT_REVIEW`. | Each row shows actor, action, entity, timestamp. |
| 7:15 | Presenter | Audit log | Narration: "Every decision is append-only: no edit, no delete." | No UPDATE/DELETE API routes exist for `audit_log`. |
| 7:30 | Presenter | Ethical limits slide | Show guardrails: no facial recognition, no automatic verdict, no biometric scoring, no automated exam grade. | Slide lists R-3.4, R-10.6, R-10.7. |
| 7:45 | Presenter | Closing slide | "EduMind AI: propose, assist, trace, leave the decision to humans." | Demo ends on time. |

**Requirement hit:** R-6.3, R-7.9, R-10.5, AC-T3.

---

## Fallback paths (rehearse all three)

### Fallback A — Motivated booking refusal

**Trigger:** orchestrator selects a room already booked.  
**Demonstration:** show 409 response with conflict details; re-plan with alternative rooms; no overwrite.  
**Time budget:** 30 seconds (already embedded in the main scenario).

### Fallback B — Invalid agent output

**Trigger:** manually inject an allocation JSON with duplicate seat labels.  
**Demonstration:** schema validation rejects the output; plan step fails; no DB write; error code `LLM_OUTPUT_INVALID`.  
**Time budget:** 30 seconds (optional reserve at minute 3:15 if main allocation is too fast).

### Fallback C — Offline demo

**Trigger:** `.env` has `LLM_MODE=offline` and no API keys.  
**Demonstration:** the entire main scenario runs this way by design. If a network issue occurs, point to the `.env` flag and continue.  
**Time budget:** 0 seconds (built-in).

---

## Timing cheat sheet

| Minute | Segment | Fallback reserve |
|--------|---------|------------------|
| 0:00–0:45 | Welcome + login | — |
| 0:45–2:00 | Orchestrator plan | — |
| 2:00–3:15 | Booking conflict + re-plan | Fallback A |
| 3:15–4:15 | Allocation + seating plan | Fallback B |
| 4:15–5:30 | Proctoring review | — |
| 5:30–6:45 | Student learning loop | — |
| 6:45–7:45 | Audit log + ethical limits | — |
| 7:45 | Hard stop | — |

If running long, cut the optional teacher segment and the session report detail. Never cut login, orchestrator, allocation, audit log, or ethical limits.

---

## Verification commands (for dry runs)

```bash
# 1. Start stack offline
cd database && docker compose up -d
cd ../backend && uv run uvicorn backend.main:app --port 8000
cd ../frontend && ng serve

# 2. Confirm offline mode
curl -s http://localhost:8000/api/v1/info | grep -i offline

# 3. Run acceptance tests
cd backend && uv run pytest
cd frontend && ng test --watch=false --browsers=ChromeHeadless
```

---

## Success criteria

- [ ] Demo starts from a clean environment in ≤2 minutes.
- [ ] No live AI API key is used.
- [ ] All three roles log in successfully.
- [ ] Orchestrator produces a ≥3-step plan requiring human approval.
- [ ] Booking conflict is handled with a motivated refusal and re-plan.
- [ ] 120 students are allocated with unique seats.
- [ ] Proctoring incident review uses only seat labels, no biometric data.
- [ ] Student receives course summary, mock exam, and graded feedback offline.
- [ ] Audit log shows every business action.
- [ ] Demo finishes in exactly 8 minutes.
