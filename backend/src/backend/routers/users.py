"""User management endpoints (admin only in the prototype)."""
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.auth import require_admin
from backend.db import get_db
from backend.models import User
from backend.schemas import UserRead

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=List[UserRead])
def list_users(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return (
        db.query(User)
        .filter(User.archived_at.is_(None))
        .order_by(User.role, User.email)
        .all()
    )
