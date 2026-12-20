from typing import Any
from pydantic import BaseModel, Field


class FarmParticipant(BaseModel):
    """
    Response item – field names below are PLACEHOLDERS.
    Replace with the exact column names from your Supabase tables.
    """

    farm_id: str = Field(..., description="Primary key of the farm")
    farmer_id: str | None = Field(None, description="Farmer / user id")
    farm_name: str | None = None
    crop: str | None = None
    growth_stage: str | None = None
    location: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    telegram_chat_id: str | None = None
    conversation_id: str | None = Field(
        None, description="Thread / conversation id if your system stores one"
    )
    # Extra raw fields from the evening monitoring record if useful downstream
    evening_monitoring_id: str | None = None
    monitoring_date: str | None = None  # Asia/Kolkata date that was used


class EveningParticipantsResponse(BaseModel):
    success: bool = True
    total: int
    previous_evening_date: str  # YYYY-MM-DD in Asia/Kolkata
    farms: list[FarmParticipant]
    message: str | None = None


class ErrorResponse(BaseModel):
    success: bool = False
    detail: str
    total: int = 0
    farms: list[Any] = []