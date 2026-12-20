"""Input and weather validation nodes."""
from app.schemas import FarmRequest


def validate_input(state):
    request = FarmRequest.model_validate(state["request"])
    return {"request": request.model_dump(mode="json")}


def validate_weather(state):
    temps = [h["temperature"] for h in state["forecast"]["hours"]]
    if not temps or any(not -90 <= t <= 60 for t in temps):
        return {"weather_error": "Forecast temperatures are missing or implausible"}
    return {}
