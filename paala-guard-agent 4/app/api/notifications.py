"""POST /notifications/record: store Telegram delivery results reported by n8n."""
import logging
import re
import uuid
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, field_validator

from app.api.routes import Deps, check_farm, get_deps, require_key

log = logging.getLogger(__name__)
router = APIRouter()


class NotificationRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, coerce_numbers_to_str=True)
    farm_id: uuid.UUID
    farmer_id: uuid.UUID
    notification_key: str = Field(min_length=1, max_length=200)
    notification_type: Literal["text", "voice"]
    channel: Literal["telegram"] = "telegram"
    status: Literal["sent", "failed"]
    prediction_id: uuid.UUID | None = None
    recipient_id: str | None = Field(default=None, max_length=64)
    message: str | None = Field(default=None, max_length=4096)
    audio_url: str | None = Field(default=None, max_length=2000)
    error_message: str | None = None
    sent_at: AwareDatetime | None = None

    @field_validator("prediction_id", "recipient_id", "message", "audio_url", "error_message", "sent_at",
                     mode="before")
    @classmethod
    def blank_is_none(cls, value):
        return None if value in ("", "null", "undefined") else value


class NotificationResponse(BaseModel):
    success: bool
    notification_id: str | None = None
    notification_key: str
    farm_id: uuid.UUID
    farmer_id: uuid.UUID
    status: str
    notification_type: str
    recorded_at: str
    action: Literal["created", "updated", "unchanged"] | None = None
    error: dict[str, str] | None = None


def to_row(request: NotificationRequest, now: datetime) -> dict:
    """Map API names to columns. Only values that were provided are written."""
    error = request.error_message
    if error:  # Telegram errors can contain the bot token in a URL
        error = re.sub(r"\d{6,}:[A-Za-z0-9_-]{30,}", "[redacted]", error)[:1000]
    optional = {
        "prediction_id": str(request.prediction_id) if request.prediction_id else None,
        "recipient_id": request.recipient_id,
        "message": request.message,
        # drop the query string so the signed access token is not stored
        "audio_url": request.audio_url.split("?")[0] if request.audio_url else None,
    }
    sent = request.status == "sent"
    return {
        "farm_id": str(request.farm_id), "farmer_id": str(request.farmer_id),
        "idempotency_key": request.notification_key, "notification_type": request.notification_type,
        "channel": request.channel, "delivery_status": request.status,
        "sent_at": (request.sent_at or now).isoformat() if sent else None,
        "error_message": None if sent else error or "No error details provided",
        **{k: v for k, v in optional.items() if v is not None},
    }


def record(store, request: NotificationRequest, row: dict) -> tuple[str, str, str]:
    """Insert or update by key. Returns (id, stored status, action)."""
    old = store.get_notification(request.notification_key)
    if old is None:
        try:
            return store.insert_notification(row), request.status, "created"
        except APIError as exc:
            if exc.code != "23505":  # another request inserted the same key first
                raise
            old = store.get_notification(request.notification_key)
            if old is None:
                raise
    if (str(old["farm_id"]), str(old["farmer_id"])) != (row["farm_id"], row["farmer_id"]):
        raise HTTPException(409, "notification_key already belongs to another farm or farmer")
    if old["delivery_status"] != "sent":
        if store.update_notification(str(old["id"]), row):
            return str(old["id"]), request.status, "updated"
        latest = store.get_notification(request.notification_key)
        if not latest or latest["delivery_status"] != "sent":
            raise RuntimeError("update affected no rows")
    return str(old["id"]), "sent", "unchanged"


@router.post("/notifications/record", response_model=NotificationResponse, dependencies=[Depends(require_key)])
def record_notification(request: NotificationRequest, deps: Deps = Depends(get_deps)):
    now = datetime.now(timezone.utc)
    body = {"notification_key": request.notification_key, "farm_id": request.farm_id,
            "farmer_id": request.farmer_id, "status": request.status,
            "notification_type": request.notification_type, "recorded_at": now.isoformat()}

    def fail(status: int, code: str, message: str):
        reply = NotificationResponse(success=False, **body, error={"code": code, "message": message})
        return JSONResponse(reply.model_dump(mode="json"), status)

    if deps.store is None:
        return fail(503, "STORAGE_NOT_CONFIGURED", "Supabase is not configured")
    try:
        check_farm(deps.store, str(request.farm_id), str(request.farmer_id))
        notification_id, status, action = record(deps.store, request, to_row(request, now))
    except HTTPException:
        raise
    except Exception as exc:
        log.error("notification save failed: %s code=%s", type(exc).__name__, getattr(exc, "code", None))
        return fail(502, "DATABASE_ERROR", "Notification was not saved")
    return NotificationResponse(success=True, notification_id=notification_id, action=action,
                                **{**body, "status": status})
