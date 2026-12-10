"""Acceptance tests for PostgreSQL schema and seed data (Block 0)."""
import sqlalchemy as sa
from backend.db import engine


def test_all_spec_tables_exist():
    expected = {
        "users",
        "rooms",
        "room_bookings",
        "courses",
        "documents",
        "document_chunks",
        "past_exams",
        "exams",
        "exam_registrations",
        "allocations",
        "mock_exams",
        "mock_attempts",
        "skill_scores",
        "proctoring_sessions",
        "proctoring_incidents",
        "audit_log",
    }
    with engine.connect() as conn:
        result = conn.execute(
            sa.text(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
            )
        )
        tables = {row[0] for row in result}
    assert expected.issubset(tables)


def test_room_booking_exclude_constraint_exists():
    with engine.connect() as conn:
        result = conn.execute(
            sa.text(
                "SELECT conname FROM pg_constraint WHERE conname = 'no_overlapping_booking'"
            )
        )
        rows = result.all()
    assert len(rows) == 1


def test_named_user_roles():
    with engine.connect() as conn:
        result = conn.execute(
            sa.text(
                """
                SELECT role, COUNT(*) FROM users
                WHERE email LIKE '%@edumind.demo'
                  AND email !~ '^s[0-9]{3}@edumind\.demo$'
                GROUP BY role
                """
            )
        )
        counts = {row[0]: row[1] for row in result}
    assert counts.get("admin") == 1
    assert counts.get("teacher") == 4  # 1 demo + 3 teachers
    assert counts.get("student") == 7  # 1 demo + 6 named students


def test_demo_exam_has_120_registrations():
    with engine.connect() as conn:
        result = conn.execute(
            sa.text(
                """
                SELECT COUNT(*) FROM exam_registrations
                WHERE exam_id = (SELECT id FROM exams WHERE title = 'Examen Programmation Web')
                """
            )
        )
        count = result.scalar()
    assert count == 120


def test_total_registrations_is_180():
    with engine.connect() as conn:
        result = conn.execute(sa.text("SELECT COUNT(*) FROM exam_registrations"))
        count = result.scalar()
    assert count == 180


def test_proctoring_incidents_have_allowed_statuses_and_types():
    with engine.connect() as conn:
        result = conn.execute(
            sa.text(
                "SELECT type, status FROM proctoring_incidents"
            )
        )
        rows = result.all()

    allowed_types = {"second_presence", "silhouette_absent", "prolonged_inactivity", "place_occlusion"}
    allowed_statuses = {"pending", "confirmed", "dismissed"}

    assert len(rows) == 12
    for t, s in rows:
        assert t in allowed_types
        assert s in allowed_statuses
