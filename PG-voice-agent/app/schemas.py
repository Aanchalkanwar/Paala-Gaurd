"""Request and response models."""
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

Decision = Literal["WARN", "NO_WARN", "REVIEW"]


class FarmRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)  # extra n8n fields are ignored
    farm_id: UUID
    farmer_id: UUID
    farm_name: str | None = None
    crop: str = Field(min_length=1, max_length=80)
    growth_stage: str | None = Field(default=None, max_length=80)
    location: str | None = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class AgentResponse(BaseModel):
    farm_id: UUID
    farmer_id: UUID
    decision: Decision
    risk_level: Literal["HIGH", "MEDIUM", "LOW", "UNKNOWN"]
    minimum_expected_temperature: float | None = None
    advisory: str
    advisory_language: str
    advisory_source: Literal["gemini", "template"]
    reason: str
    missing_data: list[str] = []
    meteorological_frost: bool | None = None
    agricultural_review_required: bool = True
    threshold_source: str | None = None
    weather_source: str = "Open-Meteo"
    forecast_date: str | None = None
    prediction_timestamp: str
    data_confidence: Literal["HIGH", "MEDIUM", "LOW"]
    idempotency_key: str | None = None
    prediction_id: str | None = None
    persisted: bool = False
    duplicate: bool = False
    warnings: list[str] = []


class OnboardRequest(BaseModel):
    farm_id: UUID
    farmer_id: UUID
