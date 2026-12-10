"""Deterministic student allocation, seating plan, and CSV export."""
import csv
import io
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from backend.audit import log_audit
from backend.auth import require_teacher
from backend.db import get_db
from backend.models import Allocation, Exam, ExamRegistration, Room, User
from backend.schemas import AllocationRead, SeatingPlanRead, RoomSeatingRead, SeatRead

router = APIRouter(prefix="/exams/{exam_id}/allocations", tags=["Allocations"])


def _allocate_students(
    db: Session,
    exam_id: UUID,
) -> List[Allocation]:
    """Deterministically allocate registered students to active rooms.

    Algorithm:
      1. Load all registrations for the exam, sorted by (group_label, user_id).
      2. Load active rooms, sorted by code for deterministic ordering.
      3. Fill rooms to capacity; seat labels are `{room_code}-{n:03d}`.
      4. If total active capacity is insufficient, raise CAPACITY_EXCEEDED.
    """
    registrations = (
        db.query(ExamRegistration)
        .filter(ExamRegistration.exam_id == exam_id)
        .all()
    )
    if not registrations:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "NO_REGISTRATIONS",
                "message": "No students registered for this exam",
            },
        )

    rooms = (
        db.query(Room)
        .filter(Room.active.is_(True), Room.archived_at.is_(None))
        .order_by(Room.code)
        .all()
    )
    total_capacity = sum(r.capacity for r in rooms)
    if len(registrations) > total_capacity:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "CAPACITY_EXCEEDED",
                "message": "Total room capacity is insufficient for registered students",
                "details": {
                    "registered": len(registrations),
                    "total_capacity": total_capacity,
                },
            },
        )

    # Deterministic order: group first, then user id
    sorted_registrations = sorted(
        registrations,
        key=lambda r: (r.group_label or "", str(r.user_id)),
    )

    user_ids = [r.user_id for r in sorted_registrations]
    users = db.query(User).filter(User.id.in_(user_ids)).all()
    user_map = {u.id: u for u in users}

    # Remove any previous allocations for this exam (idempotent)
    db.query(Allocation).filter(Allocation.exam_id == exam_id).delete(synchronize_session=False)

    allocations: List[Allocation] = []
    reg_index = 0
    for room in rooms:
        if reg_index >= len(sorted_registrations):
            break
        seats_to_fill = min(room.capacity, len(sorted_registrations) - reg_index)
        for seat_number in range(1, seats_to_fill + 1):
            registration = sorted_registrations[reg_index]
            user = user_map[registration.user_id]
            allocation = Allocation(
                exam_id=exam_id,
                user_id=registration.user_id,
                room_id=room.id,
                seat_label=f"{room.code}-{seat_number:03d}",
                group_label=registration.group_label or user.group_label,
            )
            db.add(allocation)
            allocations.append(allocation)
            reg_index += 1

    db.flush()
    return allocations


@router.post("", response_model=List[AllocationRead], status_code=status.HTTP_201_CREATED)
async def allocate_exam(
    request: Request,
    exam_id: UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Run deterministic allocation for an exam."""
    exam = db.get(Exam, exam_id)
    if exam is None or exam.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "EXAM_NOT_FOUND", "message": "Exam not found"},
        )

    allocations = _allocate_students(db, exam_id)
    db.flush()

    log_audit(
        db,
        current_user,
        "ALLOCATION_CREATED",
        "exam",
        exam_id,
        {"allocated_count": len(allocations)},
    )
    db.commit()

    # Build response with room codes and names
    room_ids = {a.room_id for a in allocations}
    rooms = db.query(Room).filter(Room.id.in_(room_ids)).all()
    room_map = {r.id: r for r in rooms}
    user_ids = {a.user_id for a in allocations}
    users = db.query(User).filter(User.id.in_(user_ids)).all()
    user_map = {u.id: u for u in users}

    result = []
    for a in allocations:
        room = room_map[a.room_id]
        user = user_map[a.user_id]
        result.append(
            AllocationRead(
                id=a.id,
                exam_id=a.exam_id,
                user_id=a.user_id,
                room_id=a.room_id,
                room_code=room.code,
                seat_label=a.seat_label,
                group_label=a.group_label,
                full_name=user.full_name,
            )
        )
    return result


@router.get("/seating-plan", response_model=SeatingPlanRead)
async def seating_plan(
    exam_id: UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Return the seating plan for an exam, grouped by room."""
    exam = db.get(Exam, exam_id)
    if exam is None or exam.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "EXAM_NOT_FOUND", "message": "Exam not found"},
        )

    allocations = (
        db.query(Allocation)
        .filter(Allocation.exam_id == exam_id)
        .order_by(Allocation.seat_label)
        .all()
    )

    room_ids = {a.room_id for a in allocations}
    rooms = db.query(Room).filter(Room.id.in_(room_ids)).order_by(Room.code).all()
    room_map = {r.id: r for r in rooms}

    user_ids = {a.user_id for a in allocations}
    users = db.query(User).filter(User.id.in_(user_ids)).all()
    user_map = {u.id: u for u in users}

    rooms_out: List[RoomSeatingRead] = []
    for room in rooms:
        room_allocs = [a for a in allocations if a.room_id == room.id]
        seats = []
        for a in room_allocs:
            user = user_map[a.user_id]
            seats.append(
                SeatRead(
                    seat_label=a.seat_label,
                    user_id=a.user_id,
                    full_name=user.full_name,
                    group_label=a.group_label,
                )
            )
        rooms_out.append(
            RoomSeatingRead(
                room_id=room.id,
                room_code=room.code,
                capacity=room.capacity,
                seats=seats,
            )
        )

    return SeatingPlanRead(
        exam_id=exam_id,
        exam_title=exam.title,
        total_students=len(allocations),
        rooms=rooms_out,
    )


@router.get("/attendance.csv")
async def export_attendance_csv(
    exam_id: UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Export attendance CSV with name, group, and seat label."""
    exam = db.get(Exam, exam_id)
    if exam is None or exam.archived_at is not None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "EXAM_NOT_FOUND", "message": "Exam not found"},
        )

    allocations = (
        db.query(Allocation)
        .filter(Allocation.exam_id == exam_id)
        .order_by(Allocation.seat_label)
        .all()
    )

    user_ids = {a.user_id for a in allocations}
    users = db.query(User).filter(User.id.in_(user_ids)).all()
    user_map = {u.id: u for u in users}

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["seat_label", "full_name", "group_label", "present"])
    for a in allocations:
        user = user_map[a.user_id]
        writer.writerow(
            [
                a.seat_label,
                user.full_name,
                a.group_label or user.group_label or "",
                "",
            ]
        )

    filename = f"attendance_{exam.title.replace(' ', '_')}_{str(exam_id)[:8]}.csv"
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
