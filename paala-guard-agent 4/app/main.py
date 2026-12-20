"""FastAPI application and AWS Lambda handler."""
import logging
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from mangum import Mangum
from starlette.exceptions import HTTPException

from app.api.notifications import router as notification_router
from app.api.routes import router
from app.api.voice import router as voice_router
from app.config import get_settings

logging.getLogger().setLevel(get_settings().log_level.upper())
logging.getLogger("httpx").setLevel(logging.WARNING)  # URLs contain farm coordinates
log = logging.getLogger("paala")
app = FastAPI(title="PAALA GUARD agent", version="1.0.0")
app.include_router(router)
app.include_router(voice_router)
app.include_router(notification_router)


def error(request: Request, status: int, code: str, message: str, details=None):
    cid = getattr(request.state, "cid", None)
    body = {"code": code, "message": message, "correlation_id": cid}
    if details:
        body["details"] = details
    return JSONResponse({"error": body}, status, headers={"X-Correlation-ID": cid or ""})


@app.middleware("http")
async def correlation(request: Request, call_next):
    request.state.cid = (request.headers.get("x-correlation-id") or str(uuid.uuid4()))[:64]
    try:
        response = await call_next(request)
    except Exception:
        log.exception("unhandled cid=%s", request.state.cid)
        return error(request, 500, "INTERNAL_ERROR", "Unexpected server error")
    response.headers["X-Correlation-ID"] = request.state.cid
    log.info("cid=%s %s %s %s", request.state.cid, request.method, request.url.path, response.status_code)
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request: Request, exc: RequestValidationError):
    details = [{"field": ".".join(map(str, e["loc"][1:])), "message": e["msg"]} for e in exc.errors()]
    return error(request, 422, "VALIDATION_ERROR", "Invalid request", details)


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    return error(request, exc.status_code, f"HTTP_{exc.status_code}", str(exc.detail))


handler = Mangum(app, lifespan="off")
