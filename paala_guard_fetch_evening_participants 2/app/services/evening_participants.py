"""
Core logic for "farms that participated in the previous evening's frost monitoring".

IMPORTANT
---------
Table and column names below are INTENTIONAL PLACEHOLDERS.
Replace them with the real names from your WF2 Evening Frost Run tables.
Do not create new tables – only read from existing ones.
"""

from datetime import datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from fastapi import HTTPException, status

from app.core.config import Settings
from app.schemas.evening_participants import EveningParticipantsResponse, FarmParticipant
from app.services.supabase_client import get_supabase

IST = ZoneInfo("Asia/Kolkata")


def get_previous_evening_date(settings: Settings) -> str:
    """
    Previous evening's monitoring date in Asia/Kolkata.
    WF2 runs in the evening; WF3 runs next morning at 07:30 IST.
    """
    if settings.force_previous_evening_date:
        return settings.force_previous_evening_date

    now_ist = datetime.now(IST)
    # Morning follow-up always looks at "yesterday" relative to IST calendar day
    previous = (now_ist - timedelta(days=1)).date()
    return previous.isoformat()


async def fetch_evening_participants(settings: Settings) -> EveningParticipantsResponse:
    previous_date = get_previous_evening_date(settings)
    supabase = get_supabase()

    try:
        # ------------------------------------------------------------------
        # REPLACE THIS QUERY with your real tables / relationships.
        #
        # Typical pattern for WF2:
        #   evening_monitoring (or frost_predictions / frost_runs)
        #   has farm_id + monitoring_date (or created_at)
        #   join farms + farmers for name, crop, coordinates, telegram_chat_id
        #
        # Example shape (edit to match reality):
        #
        #   SELECT
        #     f.id AS farm_id,
        #     f.farmer_id,
        #     f.name AS farm_name,
        #     f.crop,
        #     f.growth_stage,
        #     f.location,
        #     f.latitude,
        #     f.longitude,
        #     farmer.telegram_chat_id,
        #     em.id AS evening_monitoring_id,
        #     em.monitoring_date
        #   FROM evening_monitoring em
        #   JOIN farms f ON f.id = em.farm_id
        #   LEFT JOIN farmers farmer ON farmer.id = f.farmer_id
        #   WHERE em.monitoring_date = :previous_date
        #     AND em.participated = true   -- or whatever flag WF2 sets
        # ------------------------------------------------------------------

        # Placeholder query – will fail until you point it at real tables.
        # Use the service role key so RLS does not block the backend.
        response = (
            supabase.table("evening_monitoring")  # <-- CHANGE to real table
            .select(
                """
                id,
                monitoring_date,
                farm_id,
                farms (
                    id,
                    farmer_id,
                    name,
                    crop,
                    growth_stage,
                    location,
                    latitude,
                    longitude,
                    farmers (
                        id,
                        telegram_chat_id
                    )
                )
                """
            )
            .eq("monitoring_date", previous_date)
            .execute()
        )

        rows: list[dict[str, Any]] = response.data or []

    except Exception as exc:
        # Surface DB / network problems clearly for n8n
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database error while fetching evening participants: {exc}",
        ) from exc

    farms: list[FarmParticipant] = []
    seen_farm_ids: set[str] = set()

    for row in rows:
        farm_data = row.get("farms") or {}
        if isinstance(farm_data, list):
            farm_data = farm_data[0] if farm_data else {}

        farm_id = str(farm_data.get("id") or row.get("farm_id") or "")
        if not farm_id or farm_id in seen_farm_ids:
            continue
        seen_farm_ids.add(farm_id)

        farmer_data = farm_data.get("farmers") or {}
        if isinstance(farmer_data, list):
            farmer_data = farmer_data[0] if farmer_data else {}

        farms.append(
            FarmParticipant(
                farm_id=farm_id,
                farmer_id=str(farm_data.get("farmer_id") or farmer_data.get("id") or "") or None,
                farm_name=farm_data.get("name"),
                crop=farm_data.get("crop"),
                growth_stage=farm_data.get("growth_stage"),
                location=farm_data.get("location"),
                latitude=_to_float(farm_data.get("latitude")),
                longitude=_to_float(farm_data.get("longitude")),
                telegram_chat_id=(
                    str(farmer_data.get("telegram_chat_id"))
                    if farmer_data.get("telegram_chat_id") is not None
                    else None
                ),
                conversation_id=None,  # fill from your real column if it exists
                evening_monitoring_id=str(row.get("id")) if row.get("id") else None,
                monitoring_date=str(row.get("monitoring_date") or previous_date),
            )
        )

    message = None
    if not farms:
        message = f"No farms participated in evening monitoring on {previous_date}"

    return EveningParticipantsResponse(
        success=True,
        total=len(farms),
        previous_evening_date=previous_date,
        farms=farms,
        message=message,
    )


def _to_float(value: Any) -> float | None:
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None