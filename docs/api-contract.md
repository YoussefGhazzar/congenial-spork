# EduMind AI — API Contract v0 (Block 1)

This document freezes the HTTP contract for the Block 1 deterministic APIs. It is derived from the actual FastAPI routers and Pydantic schemas in `backend/src/backend/routers/` and `backend/src/backend/schemas.py`.

Base URL: `http://localhost:8000/api/v1`

Authentication: Bearer JWT in `Authorization` header. Demo accounts are documented in `docs/DEMO_SCENARIO.md`.

Error schema (all error responses):

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable description",
    "details": {} // optional, route-specific
  }
}
```

---

## Auth

### POST /auth/login

Issue a JWT access token.

**Request:**

```json
{
  "email": "admin@edumind.demo",
  "password": "demo-admin-48"
}
```

**Response 200:**

```json
{
  "access_token": "eyJ...",
  "token_type": "bearer"
}
```

**Response 401:** `AUTH_REQUIRED`

### GET /auth/me

Return the authenticated user.

**Response 200:** `UserMe` — `{ id, email, full_name, role, group_label }`

**Response 401:** `AUTH_REQUIRED`

---

## Users

### GET /users

List all users. Admin only.

**Response 200:** `[UserRead]`

**Response 403:** `FORBIDDEN`

---

## Rooms

### GET /rooms

List active rooms with optional filters.

**Query parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `building` | string | Case-insensitive substring match |
| `camera` | boolean | Filter by camera availability |
| `min_capacity` | integer ≥ 1 | Minimum room capacity |
| `features` | string | Comma-separated required features (all must be present) |
| `available_from` | ISO 8601 datetime | Availability window start |
| `available_until` | ISO 8601 datetime | Availability window end |

When `available_from` and `available_until` are both provided, each returned room includes `available: true/false` for that window.

**Auth:** any authenticated user (`admin`, `teacher`, `student`).

**Response 200:** `[RoomAvailabilityRead]`

---

## Room bookings

### POST /room-bookings

Create a confirmed room booking. Teachers and admins only.

**Request:** `RoomBookingCreate`

```json
{
  "room_id": "uuid",
  "start_time": "2030-01-01T09:00:00+00:00",
  "end_time": "2030-01-01T11:00:00+00:00",
  "booking_date": "2030-01-01" // optional, defaults to start_time.date()
}
```

**Response 201:** `RoomBookingRead`

**Response 400:** `INVALID_TIME_WINDOW`

**Response 404:** `ROOM_NOT_FOUND`

**Response 409:** `ROOM_BOOKING_CONFLICT` — details include `conflicting_booking_id`, `conflicting_start`, `conflicting_end` when detected by the pre-insert check.

### GET /room-bookings/{booking_id}

Retrieve a single booking.

**Auth:** teachers and admins.

**Response 200:** `RoomBookingRead`

**Response 404:** `BOOKING_NOT_FOUND`

---

## Exams

### GET /exams

List non-archived exams.

**Query parameters:** `course_id` (uuid), `status` (string)

**Auth:** teachers and admins.

**Response 200:** `[ExamRead]`

### POST /exams

Create a new exam.

**Request:** `ExamCreate`

```json
{
  "title": "Examen de test",
  "course_id": "uuid", // optional
  "starts_at": "2030-01-15T09:00:00+00:00",
  "duration_min": 120,
  "status": "draft" // default "draft"
}
```

**Response 201:** `ExamRead`

**Response 404:** `COURSE_NOT_FOUND`

### GET /exams/{exam_id}

Retrieve a single exam.

**Response 200:** `ExamRead`

**Response 404:** `EXAM_NOT_FOUND`

### POST /exams/{exam_id}/registrations

Register students for an exam.

**Request:** `ExamRegistrationCreate`

```json
{
  "user_ids": ["uuid", "uuid"]
}
```

**Response 201:** `[ExamRegistrationRead]` — only newly created registrations are returned.

**Response 400:** `EMPTY_REGISTRATION`, `USER_NOT_FOUND`, `INVALID_STUDENT`

**Response 404:** `EXAM_NOT_FOUND`

**Response 409:** `ALREADY_REGISTERED` — all provided students are already registered.

### GET /exams/{exam_id}/registrations

List all registrations for an exam.

**Response 200:** `[ExamRegistrationRead]`

**Response 404:** `EXAM_NOT_FOUND`

---

## Allocations

### POST /exams/{exam_id}/allocations

Run deterministic allocation for all registered students.

**Auth:** teachers and admins.

**Response 201:** `[AllocationRead]` — one row per allocated student.

**Response 400:** `NO_REGISTRATIONS`

**Response 404:** `EXAM_NOT_FOUND`

**Response 409:** `CAPACITY_EXCEEDED` — total active room capacity is lower than the number of registered students.

### GET /exams/{exam_id}/allocations/seating-plan

Return the seating plan grouped by room.

**Response 200:** `SeatingPlanRead`

```json
{
  "exam_id": "uuid",
  "exam_title": "...",
  "total_students": 3,
  "rooms": [
    {
      "room_id": "uuid",
      "room_code": "AMPHI-A",
      "capacity": 120,
      "seats": [
        { "seat_label": "AMPHI-A-001", "user_id": "uuid", "full_name": "...", "group_label": "G1" }
      ]
    }
  ]
}
```

**Response 404:** `EXAM_NOT_FOUND`

### GET /exams/{exam_id}/allocations/attendance.csv

Export attendance CSV.

**Response 200:** `text/csv` with columns `seat_label,full_name,group_label,present`

**Response 404:** `EXAM_NOT_FOUND`

---

## Status codes summary

| Code | Routes | Meaning |
|------|--------|---------|
| `AUTH_REQUIRED` | all protected | Missing, invalid, or expired token |
| `FORBIDDEN` | all protected | Insufficient role |
| `INVALID_TIME_WINDOW` | POST /room-bookings | `start_time` ≥ `end_time` |
| `ROOM_NOT_FOUND` | POST /room-bookings | Room inactive or missing |
| `ROOM_BOOKING_CONFLICT` | POST /room-bookings | Overlapping confirmed booking |
| `COURSE_NOT_FOUND` | POST /exams | Course missing or archived |
| `EXAM_NOT_FOUND` | exam sub-resources | Exam missing or archived |
| `EMPTY_REGISTRATION` | POST /exams/{id}/registrations | Empty `user_ids` list |
| `USER_NOT_FOUND` | POST /exams/{id}/registrations | Provided UUID does not exist |
| `INVALID_STUDENT` | POST /exams/{id}/registrations | User is not an active student |
| `ALREADY_REGISTERED` | POST /exams/{id}/registrations | All provided students already registered |
| `NO_REGISTRATIONS` | POST /exams/{id}/allocations | Exam has no registrations |
| `CAPACITY_EXCEEDED` | POST /exams/{id}/allocations | Insufficient room capacity |
