"""Room booking router with PostgreSQL EXCLUDE conflict detection."""
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from backend.audit import log_audit
from backend.auth import require_teacher
from backend.db import get_db
from backend.models import RoomBooking, User
from backend.schemas import RoomBookingCreate, RoomBookingRead
from backend.services.booking import BookingError, create_booking

router = APIRouter(prefix="/room-bookings", tags=["Room bookings"])


@router.post(
    "",
    response_model=RoomBookingRead,
    status_code=status.HTTP_201_CREATED,
)
async def create_room_booking(
    request: Request,
    payload: RoomBookingCreate,
    current_user: User = Depends(require_teacher),
    db: Session = Depends(get_db),
):
    """Create a confirmed room booking if the requested slot is free.

    Conflicts are prevented at the database level by the `no_overlapping_booking`
    EXCLUDE constraint and at the application level by a pre-insert check under a
    row-level lock on the room.
    """
    try:
        booking = create_booking(
            db,
            current_user,
            payload.room_id,
            payload.start_time,
            payload.end_time,
            payload.booking_date,
        )
    except BookingError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message, "details": exc.details},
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
