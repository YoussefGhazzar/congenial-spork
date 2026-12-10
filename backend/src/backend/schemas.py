"""Pydantic request/response schemas."""
import uuid
from datetime import datetime, time, date
from typing import Optional, List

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


# -----------------------------------------------------------------------------
# Bookings
# -----------------------------------------------------------------------------
class RoomBookingCreate(BaseModel):
    room_id: uuid.UUID
    booking_date: date
    start_time: datetime
    end_time: datetime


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
