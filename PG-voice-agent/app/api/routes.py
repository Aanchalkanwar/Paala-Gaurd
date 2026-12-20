"""Endpoints, authentication and dependencies."""
import hmac
import logging
from dataclasses import dataclass
from functools import lru_cache
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException

from app.config import Settings, get_settings
from app.graph import build_graph
from app.nodes.advisory import GeminiAdvisor
from app.schemas import AgentResponse, FarmRequest, OnboardRequest
from app.services.supabase_service import SupabaseStore
from app.services.weather_service import WeatherService

log = logging.getLogger(__name__)
router = APIRouter()


@dataclass
class Deps:
    weather: Any
    store: Any
    advisor: Any
    margin: float = 2.0


@lru_cache
def get_deps() -> Deps:
    s = get_settings()
    key, gemini = s.supabase_service_role_key.get_secret_value(), s.gemini_api_key.get_secret_value()
    return Deps(
        weather=WeatherService(s.open_meteo_base_url),
        store=SupabaseStore(s.supabase_url, key) if s.supabase_url and key else None,
        advisor=GeminiAdvisor(gemini, s.gemini_model) if gemini else None,
        margin=s.frost_safety_margin_c,
    )


def require_key(x_api_key: str | None = Header(default=None), settings: Settings = Depends(get_settings)):
    expected = settings.agent_api_key.get_secret_value()
    if not expected:
        raise HTTPException(503, "AGENT_API_KEY is not configured")
    if not x_api_key or not hmac.compare_digest(x_api_key.encode(), expected.encode()):
        raise HTTPException(401, "Missing or invalid API key")


def check_farm(store, farm_id: str, farmer_id: str) -> dict:
    farm = store.get_farm(farm_id)
    if farm is None:
        raise HTTPException(404, "Farm not found")
    if str(farm["farmer_id"]) != farmer_id:
        raise HTTPException(409, "farm_id does not belong to farmer_id")
    return farm


@router.get("/health")
def health():
    return {"status": "ok"}


@router.post("/agent/evening", response_model=AgentResponse, dependencies=[Depends(require_key)])
def evening(request: FarmRequest, deps: Deps = Depends(get_deps)):
    farm_id, farmer_id = str(request.farm_id), str(request.farmer_id)
    state: dict = {"request": request.model_dump(mode="json"), "language": "en", "warnings": []}
    if deps.store:
        try:
            check_farm(deps.store, farm_id, farmer_id)
            state["language"] = (deps.store.get_farmer(farmer_id) or {}).get("preferred_language") or "en"
        except HTTPException:
            raise
        except Exception as exc:
            log.error("lookup failed: %s", type(exc).__name__)
            state["warnings"].append("Farm lookup failed; request data used and language set to English")
    result = build_graph(deps.weather, _Guard(deps.store) if deps.store else None,
                         deps.advisor, deps.margin).invoke(state)
    return result["response"]


class _Guard:
    """Keeps an already saved WARN / NO_WARN for a night instead of overwriting it."""

    def __init__(self, store):
        self.store = store

    def save_weather(self, farm_id, forecast):
        self.store.save_weather(farm_id, forecast)

    def save_prediction(self, row):
        old = self.store.find_prediction(row["farm_id"], row["forecast_date"])
        # A new WARN may replace NO_WARN; a REVIEW may always be replaced.
        if old and (old["agent_decision"] == "WARN" or
                    (old["agent_decision"] == "NO_WARN" and row["agent_decision"] != "WARN")):
            response = row["agent_response"]
            saved = old["agent_response"]
            response.update({**saved, "duplicate": True, "warnings": response["warnings"]})
            return str(old["id"])
        return self.store.save_prediction(row)


@router.post("/agent/onboard", dependencies=[Depends(require_key)])
def onboard(request: OnboardRequest, deps: Deps = Depends(get_deps)):
    """Stateless profile check: reports which farm fields are still missing."""
    if not deps.store:
        raise HTTPException(503, "Supabase is not configured")
    try:
        farm = check_farm(deps.store, str(request.farm_id), str(request.farmer_id))
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(502, "Database lookup failed") from exc
    missing = [f for f in ("crop", "growth_stage", "latitude", "longitude") if farm.get(f) in (None, "")]
    return {"farm_id": str(request.farm_id), "complete": not missing, "missing_fields": missing,
            "next_question": f"Please provide your farm's {missing[0].replace('_', ' ')}." if missing else None,
            "conversation_persisted": False}


@router.post("/agent/resume", dependencies=[Depends(require_key)])
def resume():
    raise HTTPException(501, "Conversation persistence is not implemented; see README")
