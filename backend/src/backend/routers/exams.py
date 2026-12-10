"""Exam management router: create exams and manage student registrations."""
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session

from backend.audit import log_audit
from backend.auth import require_teacher
from backend.db import get_db
from backend.models import Course, Exam, ExamRegistration, User
from backend.schemas import (
    ExamCreate,
    ExamRead,
    ExamRegistrationCreate,
    ExamRegistrationRead,
)

router = APIRouter(prefix="/exams", tags=["Exams"])


@router.get("", response_model=List[ExamRead])
async def list_exams(
    course_id: Optional[UUID] = Query(None),
    status: Optional[str] = Query(None),
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """List exams with optional filters."""
    query = db.query(Exam).filter(Exam.archived_at.is_(None))
    if course_id:
        query = query.filter(Exam.course_id == course_id)
    if status:
        query = query.filter(Exam.status == status)
    return query.order_by(Exam.starts_at).all()


@router.post("", response_model=ExamRead, status_code=status.HTTP_201_CREATED)
async def create_exam(
    request: Request,
    payload: ExamCreate,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Create a new exam. Teachers can create exams for any course; admins too."""
    if payload.course_id:
        course = db.get(Course, payload.course_id)
        if course is None or course.archived_at is not None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "COURSE_NOT_FOUND", "message": "Course not found"},
            )

    exam = Exam(
        course_id=payload.course_id,
        title=payload.title,
        starts_at=payload.starts_at,
        duration_min=payload.duration_min,
        status=payload.status,
        created_by=current_user.id,
    )
    db.add(exam)
    db.flush()

    log_audit(
        db,
        current_user,
        "EXAM_CREATED",
        "exam",
        exam.id,
        {
            "title": exam.title,
            "course_id": str(payload.course_id) if payload.course_id else None,
            "starts_at": exam.starts_at.isoformat(),
            "duration_min": exam.duration_min,
            "status": exam.status,
        },
    )
    db.commit()
    db.refresh(exam)
    return exam


@router.get("/{exam_id}", response_model=ExamRead)
async def get_exam(
    exam_id: UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Retrieve a single exam by ID."""
    exam = db.get(Exam, exam_id)
    if exam is None or exam.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "EXAM_NOT_FOUND", "message": "Exam not found"},
        )
    return exam


@router.post(
    "/{exam_id}/registrations",
    response_model=List[ExamRegistrationRead],
    status_code=status.HTTP_201_CREATED,
)
async def register_students(
    request: Request,
    exam_id: UUID,
    payload: ExamRegistrationCreate,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Register a list of students for an exam."""
    exam = db.get(Exam, exam_id)
    if exam is None or exam.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "EXAM_NOT_FOUND", "message": "Exam not found"},
        )

    if not payload.user_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "EMPTY_REGISTRATION",
                "message": "At least one student must be provided",
            },
        )

    # Validate that all users exist, are students, and not archived
    users = db.query(User).filter(User.id.in_(payload.user_ids)).all()
    user_map = {u.id: u for u in users}
    missing = [str(uid) for uid in payload.user_ids if uid not in user_map]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "USER_NOT_FOUND",
                "message": "Some students do not exist",
                "details": {"missing_user_ids": missing},
            },
        )

    invalid = [
        str(uid)
        for uid in payload.user_ids
        if user_map[uid].role != "student" or user_map[uid].archived_at is not None
    ]
    if invalid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_STUDENT",
                "message": "Some users are not active students",
                "details": {"invalid_user_ids": invalid},
            },
        )

    # Skip already-registered users
    existing_user_ids = {
        r.user_id
        for r in db.query(ExamRegistration).filter(ExamRegistration.exam_id == exam_id).all()
    }

    registrations: List[ExamRegistration] = []
    for uid in payload.user_ids:
        if uid in existing_user_ids:
            continue
        user = user_map[uid]
        registration = ExamRegistration(
            exam_id=exam_id,
            user_id=uid,
            group_label=user.group_label,
        )
        db.add(registration)
        registrations.append(registration)

    if not registrations:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "ALREADY_REGISTERED",
                "message": "All provided students are already registered",
            },
        )

    db.flush()
    log_audit(
        db,
        current_user,
        "STUDENTS_REGISTERED",
        "exam",
        exam_id,
        {
            "registered_count": len(registrations),
            "user_ids": [str(r.user_id) for r in registrations],
        },
    )
    db.commit()
    for registration in registrations:
        db.refresh(registration)
    return registrations


@router.get("/{exam_id}/registrations", response_model=List[ExamRegistrationRead])
async def list_registrations(
    exam_id: UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """List all registrations for an exam."""
    exam = db.get(Exam, exam_id)
    if exam is None or exam.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "EXAM_NOT_FOUND", "message": "Exam not found"},
        )
    return (
        db.query(ExamRegistration)
        .filter(ExamRegistration.exam_id == exam_id)
        .order_by(ExamRegistration.registered_at)
        .all()
    )
