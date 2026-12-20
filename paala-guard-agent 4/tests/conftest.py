from datetime import datetime, timedelta, timezone

import httpx
import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.api.routes import Deps, get_deps
from app.config import Settings, get_settings
from app.main import app
from app.services.weather_service import WeatherService

FARM = "11111111-1111-1111-1111-111111111111"
FARMER = "22222222-2222-2222-2222-222222222222"
NOW = datetime(2026, 12, 17, 11, 0, tzinfo=timezone.utc)  # 4:30 PM IST


def payload(**changes):
    body = {"farm_id": FARM, "farmer_id": FARMER, "crop": "Wheat", "growth_stage": "Flowering",
            "latitude": 21.25, "longitude": 81.63}
    body.update(changes)
    return {k: v for k, v in body.items() if v is not None}


def meteo(low):
    start = datetime(2026, 12, 17)
    times = [(start + timedelta(hours=h)).strftime("%Y-%m-%dT%H:%M") for h in range(72)]
    temps = [low if t.endswith("T05:00") else 12.0 for t in times]
    return {"utc_offset_seconds": 19800, "hourly": {"time": times, "temperature_2m": temps,
            "relative_humidity_2m": [60] * 72, "wind_speed_10m": [3] * 72}}


def weather(handler):
    client = httpx.Client(transport=httpx.MockTransport(handler))
    return WeatherService("https://weather.test", client=client, sleep=lambda _: None, now=lambda: NOW)


class FakeStore:
    def __init__(self):
        self.predictions, self.fail, self.saves = {}, False, 0

    def get_farm(self, farm_id):
        return {"id": farm_id, "farmer_id": FARMER, "crop": "Wheat", "growth_stage": "",
                "latitude": 21.25, "longitude": 81.63}

    def get_farmer(self, farmer_id):
        return {"preferred_language": "hi"}

    def find_prediction(self, farm_id, date):
        return self.predictions.get((farm_id, date))

    def save_weather(self, farm_id, forecast):
        if self.fail:
            raise RuntimeError("db down")

    def save_prediction(self, row):
        if self.fail:
            raise RuntimeError("db down")
        self.saves += 1
        self.predictions[row["farm_id"], row["forecast_date"]] = {**row, "id": "p1"}
        return "p1"


@pytest.fixture
def store():
    return FakeStore()


@pytest.fixture
def call(store):
    def run(low=-1.5, body=None, key="test-key", handler=None):
        deps = Deps(weather(handler or (lambda r: httpx.Response(200, json=meteo(low)))), store, None)
        app.dependency_overrides[get_deps] = lambda: deps
        app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, agent_api_key=SecretStr("test-key"))
        return TestClient(app).post("/agent/evening", json=body or payload(), headers={"X-API-Key": key})

    yield run
    app.dependency_overrides.clear()
