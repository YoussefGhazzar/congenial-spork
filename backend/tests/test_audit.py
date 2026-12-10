"""Acceptance tests for the append-only audit log (Block 0)."""
import pytest
from fastapi.testclient import TestClient

from backend.db import SessionLocal
from backend.main import app
from backend.models import AuditLog

client = TestClient(app)


@pytest.fixture
def admin_token():
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@edumind.demo", "password": "demo-admin-48"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def test_login_creates_audit_row(admin_token):
    db = SessionLocal()
    before = db.query(AuditLog).filter(AuditLog.action == "LOGIN").count()

    client.post(
        "/api/v1/auth/login",
        json={"email": "admin@edumind.demo", "password": "demo-admin-48"},
    )

    after = db.query(AuditLog).filter(AuditLog.action == "LOGIN").count()
    db.close()

    assert after == before + 1


def test_audit_log_has_no_update_or_delete_routes():
    """The API must never expose UPDATE/DELETE on audit_log."""
    openapi = client.get("/openapi.json").json()
    audit_paths = [
        path for path in openapi["paths"] if "audit" in path.lower()
    ]
    for path in audit_paths:
        methods = openapi["paths"][path].keys()
        assert "put" not in methods
        assert "patch" not in methods
        assert "delete" not in methods
