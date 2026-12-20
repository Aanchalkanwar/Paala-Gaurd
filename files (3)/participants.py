"""WF3 Morning Follow-up: which farms took part in the previous evening's frost check.

Read-only. A farm "participated" when WF2 persisted a frost_predictions row for that
evening's forecast_date (the date the night started, as set by weather_service).
"""
import logging
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel

log = logging.getLogger(__name__)

try:
    IST = ZoneInfo("Asia/Kolkata")
except ZoneInfoNotFoundError:  # slim runtimes without tzdata; India has no DST
    IST = timezone(timedelta(hours=5, minutes=30), "IST")

FARM_COLUMNS = "id,farmer_id,farm_name,location,latitude,longitude,crop,growth_stage"
FARMER_COLUMNS = "id,name,telegram_chat_id,preferred_language"


def today_ist(now: datetime | None = None) -> date:
    return (now or datetime.now(timezone.utc)).astimezone(IST).date()


def previous_evening_date(now: datetime | None = None) -> date:
    """Evening date (IST) whose overnight check the morning run follows up on."""
    return today_ist(now) - timedelta(days=1)


class EveningParticipant(BaseModel):
    farm_id: str
    farmer_id: str
    farm_name: str
    farmer_name: str | None = None
    crop: str | None = None
    growth_stage: str | None = None
    location: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    telegram_chat_id: int | None = None
    preferred_language: str | None = None
    prediction_id: str
    agent_decision: str | None = None
    risk_level: str | None = None
    prediction_at: str | None = None


class EveningParticipants(BaseModel):
    forecast_date: str
    total: int
    skipped: int
    farms: list[EveningParticipant]


def build_participants(predictions: list[dict], farms: dict[str, dict],
                       farmers: dict[str, dict]) -> tuple[list[dict], int]:
    """Join predictions to farm + farmer. Returns (participants, skipped_count).

    One entry per farm (latest prediction wins). Predictions whose farm or farmer record
    is missing are skipped and counted, never returned half-filled.
    """
    latest: dict[str, dict] = {}
    skipped: set[str] = set()
    for pred in sorted(predictions, key=lambda p: p.get("prediction_at") or "", reverse=True):
        farm_id = str(pred["farm_id"]) if pred.get("farm_id") else None
        if farm_id is None:
            skipped.add(f"prediction:{pred.get('id')}")
        elif farm_id not in latest:
            latest[farm_id] = pred

    out = []
    for farm_id, pred in latest.items():
        farm = farms.get(farm_id)
        farmer = farmers.get(str(farm["farmer_id"])) if farm and farm.get("farmer_id") else None
        if not farm or not farmer or not farm.get("farm_name"):
            skipped.add(farm_id)
            continue
        out.append({
            "farm_id": farm_id, "farmer_id": str(farm["farmer_id"]), "farm_name": farm["farm_name"],
            "farmer_name": farmer.get("name"), "crop": farm.get("crop"),
            "growth_stage": farm.get("growth_stage"), "location": farm.get("location"),
            "latitude": farm.get("latitude"), "longitude": farm.get("longitude"),
            "telegram_chat_id": farmer.get("telegram_chat_id"),
            "preferred_language": farmer.get("preferred_language"),
            "prediction_id": str(pred["id"]), "agent_decision": pred.get("agent_decision"),
            "risk_level": pred.get("risk_level"), "prediction_at": pred.get("prediction_at"),
        })
    out.sort(key=lambda r: (r["farm_name"].lower(), r["farm_id"]))
    return out, len(skipped)
