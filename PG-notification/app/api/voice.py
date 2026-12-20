"""POST /voice/generate: advisory text to stored speech."""
import logging
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from app.api.routes import Deps, check_farm, get_deps, require_key
from app.config import Settings, get_settings
from app.services.tts_service import TTSError, build_tts, duration_seconds

log = logging.getLogger(__name__)
router = APIRouter()
IST = timezone(timedelta(hours=5, minutes=30))
ALIASES = {"hindi": "hi", "hi-in": "hi", "english": "en", "en-in": "en"}


class VoiceRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    farm_id: uuid.UUID
    farmer_id: uuid.UUID
    text: str = Field(min_length=1, max_length=1500)
    language: str | None = "hi"


class VoiceError(BaseModel):
    code: str
    message: str


class VoiceResponse(BaseModel):
    success: bool
    farm_id: uuid.UUID
    farmer_id: uuid.UUID
    audio_url: str | None = None
    language: str
    duration: float | None = None
    created_at: str
    error: VoiceError | None = None


def get_tts(settings: Settings = Depends(get_settings)):
    """Returns the provider, or the configuration error to report."""
    try:
        return build_tts(settings)
    except TTSError as exc:
        return exc


@router.post("/voice/generate", response_model=VoiceResponse, dependencies=[Depends(require_key)])
def generate(request: VoiceRequest, deps: Deps = Depends(get_deps), tts=Depends(get_tts),
             settings: Settings = Depends(get_settings)):
    raw = (request.language or "hi").strip().lower()
    language = ALIASES.get(raw, raw)
    now = datetime.now(timezone.utc)
    body = {"success": False, "farm_id": request.farm_id, "farmer_id": request.farmer_id,
            "language": language, "created_at": now.isoformat()}

    def fail(status: int, code: str, message: str):
        log.error("voice failed: %s farm=%s", code, request.farm_id)
        reply = VoiceResponse(**body, error=VoiceError(code=code, message=message))
        return JSONResponse(reply.model_dump(mode="json"), status)

    if language not in ("hi", "en"):
        return fail(400, "UNSUPPORTED_LANGUAGE", "Supported languages are hi (Hindi) and en (English)")
    if deps.store is None:
        return fail(503, "STORAGE_NOT_CONFIGURED", "Supabase is not configured")
    try:
        # HTTPException (404 / 409) keeps the shared error format
        check_farm(deps.store, str(request.farm_id), str(request.farmer_id))
    except Exception as exc:
        if hasattr(exc, "status_code") and exc.status_code in (404, 409):
            raise
        return fail(502, "DATABASE_ERROR", "Farm lookup failed")
    if isinstance(tts, TTSError):
        return fail(tts.status, tts.code, tts.message)
    try:
        audio = tts.synthesize(request.text, language)
    except TTSError as exc:
        return fail(exc.status, exc.code, exc.message)
    path = f"{request.farm_id}/{now.astimezone(IST):%Y-%m-%d}/{uuid.uuid4().hex}.{tts.extension}"
    try:
        url = deps.store.upload_audio(settings.voice_bucket, path, audio, tts.content_type,
                                      settings.voice_url_ttl_seconds)
    except Exception as exc:
        log.error("upload error: %s", type(exc).__name__)
        return fail(502, "STORAGE_UPLOAD_FAILED", "Audio could not be stored in Supabase")
    return VoiceResponse(**{**body, "success": True}, audio_url=url, duration=duration_seconds(audio))
