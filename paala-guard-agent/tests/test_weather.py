import httpx
import pytest

from app.services.weather_service import WeatherError
from tests.conftest import meteo, weather


def test_success_picks_overnight_minimum():
    result = weather(lambda r: httpx.Response(200, json=meteo(1.5))).fetch(21, 81)
    assert result["forecast_date"] == "2026-12-17"
    assert min(h["temperature"] for h in result["hours"]) == 1.5


def test_timeout_retries_three_times():
    calls = []

    def slow(request):
        calls.append(1)
        raise httpx.ConnectTimeout("slow")

    with pytest.raises(WeatherError):
        weather(slow).fetch(21, 81)
    assert len(calls) == 3


@pytest.mark.parametrize("body", [{}, {"utc_offset_seconds": 0, "hourly": {"time": [], "temperature_2m": [],
                         "relative_humidity_2m": [], "wind_speed_10m": []}}])
def test_missing_forecast(body):
    with pytest.raises(WeatherError):
        weather(lambda r: httpx.Response(200, json=body)).fetch(21, 81)
