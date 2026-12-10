"""Room booking router with PostgreSQL EXCLUDE conflict detection."""
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from backend.audit import log_audit
from backend.auth import require_teacher
from backend.db import get_db
from backend.models import Room, RoomBooking, User
from backend.schemas import BookingConflictDetail, RoomBookingCreate, RoomBookingRead

router = APIRouter(prefix="/room-bookings", tags=["Room bookings"])


def _find_conflicting_booking(
    db: Session,
    room_id: UUID,
    start: datetime,
    end: datetime,
) -> RoomBooking | None:
    """Return the first confirmed booking overlapping the requested window."""
    return (
        db.query(RoomBooking)
        .filter(
            RoomBooking.room_id == room_id,
            RoomBooking.status == "confirmed",
            RoomBooking.start_time < end,
            RoomBooking.end_time > start,
        )
        .order_by(RoomBooking.start_time)
        .first()
    )


@router.post(
    "",
    response_model=RoomBookingRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_booking(
    request: Request,
    payload: RoomBookingCreate,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Create a confirmed room booking if the requested slot is free.

    Conflicts are prevented at the database level by the `no_overlapping_booking`
    EXCLUDE constraint and at the application layer by a pre-insert check under a
    row-level lock on the room.
    """
    if payload.start_time >= payload.end_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_TIME_WINDOW",
                "message": "start_time must be earlier than end_time",
            },
        )

    room = (
        db.query(Room)
        .filter(
            Room.id == payload.room_id,
            Room.active.is_(True),
            Room.archived_at.is_(None),
        )
        .with_for_update()
        .first()
    )

    if room is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "ROOM_NOT_FOUND",
                "message": "Room not found or inactive",
            },
        )

    existing = _find_conflicting_booking(
        db, payload.room_id, payload.start_time, payload.end_time
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "ROOM_BOOKING_CONFLICT",
                "message": "Requested slot overlaps an existing confirmed booking",
                "details": BookingConflictDetail(
                    room_id=payload.room_id,
                    requested_start=payload.start_time,
                    requested_end=payload.end_time,
                    conflicting_booking_id=existing.id,
                    conflicting_start=existing.start_time,
                    conflicting_end=existing.end_time,
                ).model_dump(mode="json"),
            },
        )

    booking = RoomBooking(
        room_id=payload.room_id,
        booked_by=current_user.id,
        booking_date=payload.booking_date or payload.start_time.date(),
        start_time=payload.start_time,
        end_time=payload.end_time,
        status="confirmed",
    )
    db.add(booking)

    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "ROOM_BOOKING_CONFLICT",
                "message": "Requested slot overlaps an existing confirmed booking",
                "details": BookingConflictDetail(
                    room_id=payload.room_id,
                    requested_start=payload.start_time,
                    requested_end=payload.end_time,
                ).model_dump(mode="json"),
            },
        ) from exc

    log_audit(
        db,
        current_user,
        "BOOKING_CREATED",
        "room_booking",
        booking.id,
        {
            "room_id": str(payload.room_id),
            "booking_date": str(booking.booking_date),
            "start_time": payload.start_time.isoformat(),
            "end_time": payload.end_time.isoformat(),
        },
    )
    db.commit()
    db.refresh(booking)
    return booking


@router.get("/{booking_id}", response_model=RoomBookingRead)
async def get_booking(
    booking_id: UUID,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Retrieve a single booking by ID."""
    booking = db.get(RoomBooking, booking_id)
    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "BOOKING_NOT_FOUND",
                "message": "Booking not found",
            },
        )
    return booking
