"""Forecast retrieval node."""
import logging
from datetime import datetime, timezone

from app.services.weather_service import WeatherError

log = logging.getLogger(__name__)


def make_fetch_weather(service):
    def fetch_weather(state):
        request = state["request"]
        try:
            forecast = service.fetch(request["latitude"], request["longitude"])
        except WeatherError as exc:
            log.warning("weather failed: %s", exc)
            return {"weather_error": str(exc)}
        forecast["recorded_at"] = datetime.now(timezone.utc).isoformat()
        return {"forecast": forecast}

    return fetch_weather
