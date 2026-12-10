"""Pydantic request/response schemas."""
import uuid
from datetime import datetime, time, date
from typing import Optional, List, Literal

from pydantic import BaseModel, EmailStr, Field, ConfigDict


# -----------------------------------------------------------------------------
# Auth
# -----------------------------------------------------------------------------
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[uuid.UUID] = None
    role: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str


# -----------------------------------------------------------------------------
# Users
# -----------------------------------------------------------------------------
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    role: str
    group_label: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserRead(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime


class UserMe(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: str
    full_name: str
    role: str
    group_label: Optional[str] = None


# -----------------------------------------------------------------------------
# Rooms
# -----------------------------------------------------------------------------
class RoomBase(BaseModel):
    code: str
    building: str
    capacity: int = Field(gt=0)
    features: List[str] = []
    camera: bool = False
    active: bool = True


class RoomRead(RoomBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime


class RoomAvailabilityRead(RoomRead):
    available: Optional[bool] = None


# -----------------------------------------------------------------------------
# Bookings
# -----------------------------------------------------------------------------
class BookingConflictDetail(BaseModel):
    room_id: uuid.UUID
    requested_start: datetime
    requested_end: datetime
    conflicting_booking_id: Optional[uuid.UUID] = None
    conflicting_start: Optional[datetime] = None
    conflicting_end: Optional[datetime] = None



class RoomBookingCreate(BaseModel):
    room_id: uuid.UUID
    start_time: datetime
    end_time: datetime
    booking_date: Optional[date] = None


class RoomBookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    room_id: uuid.UUID
    booked_by: Optional[uuid.UUID]
    booking_date: date
    start_time: datetime
    end_time: datetime
    status: str


# -----------------------------------------------------------------------------
# Exams
# -----------------------------------------------------------------------------
class ExamBase(BaseModel):
    title: str
    starts_at: datetime
    duration_min: int = Field(gt=0)
    status: str = "draft"


class ExamRead(ExamBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    course_id: Optional[uuid.UUID]
    created_by: Optional[uuid.UUID]
    created_at: datetime


class ExamCreate(ExamBase):
    course_id: Optional[uuid.UUID] = None


# -----------------------------------------------------------------------------
# Exam registrations
# -----------------------------------------------------------------------------
class ExamRegistrationCreate(BaseModel):
    user_ids: List[uuid.UUID]


class ExamRegistrationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    exam_id: uuid.UUID
    user_id: uuid.UUID
    group_label: Optional[str] = None
    registered_at: datetime


# -----------------------------------------------------------------------------
# Allocations
# -----------------------------------------------------------------------------
class SeatRead(BaseModel):
    seat_label: str
    user_id: uuid.UUID
    full_name: str
    group_label: Optional[str] = None


class RoomSeatingRead(BaseModel):
    room_id: uuid.UUID
    room_code: str
    capacity: int
    seats: List[SeatRead]


class SeatingPlanRead(BaseModel):
    exam_id: uuid.UUID
    exam_title: str
    total_students: int
    rooms: List[RoomSeatingRead]


class AllocationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    exam_id: uuid.UUID
    user_id: uuid.UUID
    room_id: uuid.UUID
    room_code: str
    seat_label: str
    group_label: Optional[str] = None
    full_name: str


# -----------------------------------------------------------------------------
# Agent plans (orchestrator)
# -----------------------------------------------------------------------------
class AgentPlanCreate(BaseModel):
    intent: Optional[str] = None
    text: str
    payload: dict = {}


class AgentPlanApproval(BaseModel):
    decision: Literal["approve", "reject"]
    comment: Optional[str] = None


# -----------------------------------------------------------------------------
# Audit
# -----------------------------------------------------------------------------
class AuditLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    actor_id: Optional[uuid.UUID]
    action: str
    entity: str
    entity_id: Optional[uuid.UUID]
    payload: dict
    created_at: datetime


# -----------------------------------------------------------------------------
# Errors
# -----------------------------------------------------------------------------
class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Optional[dict] = None


class ErrorResponse(BaseModel):
    error: ErrorDetail
