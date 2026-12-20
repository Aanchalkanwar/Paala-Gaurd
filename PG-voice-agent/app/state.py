"""Typed LangGraph state."""
from typing import Any, TypedDict


class AgentState(TypedDict, total=False):
    request: dict[str, Any]
    language: str
    forecast: dict[str, Any]
    weather_error: str
    assessment: dict[str, Any]
    advisory: dict[str, str]
    warnings: list[str]
    prediction_id: str
    persisted: bool
    response: dict[str, Any]
