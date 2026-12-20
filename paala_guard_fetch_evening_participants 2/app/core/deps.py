"""
Reuse your existing authentication mechanism.
This example uses a simple API key header that n8n can send.
Replace with whatever your backend already uses (JWT, X-API-Key, etc.).
"""

from fastapi import Depends, HTTPException, Security, status
from fastapi.security import APIKeyHeader

from app.core.config import Settings, get_settings

API_KEY_HEADER = APIKeyHeader(name="X-API-Key", auto_error=False)


async def verify_api_key(
    api_key: str | None = Security(API_KEY_HEADER),
    settings: Settings = Depends(get_settings),
) -> str:
    """
    Existing auth pattern – do not invent a second system.
    n8n HTTP Request node → Authentication → Header Auth
    Name: X-API-Key
    Value: <same key as API_KEY in .env>
    """
    if not api_key or api_key != settings.api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key",
        )
    return api_key