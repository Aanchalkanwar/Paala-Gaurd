from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.deps import verify_api_key
from app.schemas.evening_participants import EveningParticipantsResponse
from app.services.evening_participants import fetch_evening_participants

router = APIRouter(tags=["WF3 Morning Follow-up"])


@router.get(
    "/evening-participants",
    response_model=EveningParticipantsResponse,
    summary="Fetch farms that participated in the previous evening's frost monitoring",
    description=(
        "Used by n8n node 'Fetch Evening Participants' (WF3). "
        "Returns only farms that have an evening monitoring / frost prediction "
        "record for the previous calendar day in Asia/Kolkata."
    ),
)
async def get_evening_participants(
    _: str = Depends(verify_api_key),
    settings: Settings = Depends(get_settings),
) -> EveningParticipantsResponse:
    """
    GET /api/v1/evening-participants

    No required query parameters.
    Optional future query params can be added later without breaking n8n.
    """
    return await fetch_evening_participants(settings)