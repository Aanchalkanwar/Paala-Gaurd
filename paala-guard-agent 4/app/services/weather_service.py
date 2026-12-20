"""Open-Meteo client: overnight forecast (6 PM to 9 AM local) with bounded retries."""
import time
from datetime import datetime, timedelta, timezone

import httpx


class WeatherError(Exception):
    pass


class WeatherService:
    def __init__(self, base_url: str, client: httpx.Client | None = None, sleep=time.sleep, now=None):
        self.base_url = base_url
        self.client = client or httpx.Client(timeout=4.0)
        self.sleep = sleep
        self.now = now or (lambda: datetime.now(timezone.utc))

    def _get(self, params: dict) -> dict:
        for attempt in range(3):
            try:
                reply = self.client.get(self.base_url, params=params)
                if reply.status_code < 400:
                    return reply.json()
                if reply.status_code != 429 and reply.status_code < 500:
                    raise WeatherError(f"Weather API rejected the request ({reply.status_code})")
            except httpx.TransportError:
                pass
            except ValueError as exc:
                raise WeatherError("Weather API returned invalid JSON") from exc
            if attempt < 2:
                self.sleep(0.5 * 2**attempt)
        raise WeatherError("Weather API unavailable or timed out after 3 attempts")

    def fetch(self, latitude: float, longitude: float) -> dict:
        data = self._get({
            "latitude": latitude, "longitude": longitude, "forecast_days": 3, "timezone": "auto",
            "hourly": "temperature_2m,relative_humidity_2m,wind_speed_10m",
        })
        try:
            offset = timezone(timedelta(seconds=data["utc_offset_seconds"]))
            hourly = data["hourly"]
            times = [datetime.fromisoformat(t).replace(tzinfo=offset) for t in hourly["time"]]
            now = self.now().astimezone(offset)
            day = now.date() - timedelta(days=1) if now.hour < 9 else now.date()
            start = datetime(day.year, day.month, day.day, 18, tzinfo=offset)
            end = start + timedelta(hours=15)
            first = max(start, now.replace(minute=0, second=0, microsecond=0))
            rows = [
                {"forecast_at": t.isoformat(), "temperature": temp, "humidity": hum, "wind_speed": wind}
                for t, temp, hum, wind in zip(
                    times, hourly["temperature_2m"], hourly["relative_humidity_2m"],
                    hourly["wind_speed_10m"], strict=True)
                if first <= t <= end
            ]
        except (KeyError, TypeError, ValueError) as exc:
            raise WeatherError("Weather API response is incomplete or malformed") from exc
        expected = int((end - first).total_seconds() // 3600) + 1
        if len(rows) != expected or any(r["temperature"] is None for r in rows):
            raise WeatherError("Overnight forecast has missing hours or temperatures")
        return {"forecast_date": day.isoformat(), "hours": rows,
                "metadata": {"elevation": data.get("elevation"), "timezone": data.get("timezone")}}
