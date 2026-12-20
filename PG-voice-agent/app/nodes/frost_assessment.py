"""Transparent rule-based frost assessment. No language model is involved."""
from app import config


def assess(crop: str, stage: str | None, minimum: float | None, margin: float, error: str | None = None) -> dict:
    name = crop.strip().lower()
    name = config.CROP_ALIASES.get(name, name)
    index = config.STAGES.get((stage or "").strip().lower())
    missing = []
    if minimum is None or error:
        missing.append("weather_forecast")
    if name not in config.THRESHOLDS:
        missing.append("validated_crop_threshold")
    if index is None:
        missing.append("supported_growth_stage")
    result = {"minimum": None if error else minimum, "missing": missing, "source": None,
              "frost": None if error or minimum is None else minimum <= 0}
    if missing:
        return {**result, "decision": "REVIEW", "risk": "UNKNOWN", "confidence": "LOW",
                "reason": error or f"Cannot assess: missing {', '.join(missing)}."}

    threshold = config.THRESHOLDS[name][index]
    if minimum <= threshold:
        decision, risk = "WARN", "HIGH"
    elif minimum <= threshold + margin:
        decision, risk = "WARN", "MEDIUM"
    else:
        decision, risk = "NO_WARN", "LOW"
    return {**result, "decision": decision, "risk": risk, "source": config.SOURCE,
            # never HIGH: thresholds are provisional and the forecast is air, not crop, temperature
            "confidence": "LOW" if name in config.PROXY_CROPS else "MEDIUM",
            "reason": f"Forecast minimum {minimum} °C; provisional damage threshold {threshold} °C "
                      f"plus {margin} °C safety margin."}


def make_assess(margin: float):
    def assess_frost(state):
        request = state["request"]
        hours = state.get("forecast", {}).get("hours", [])
        temps = [h["temperature"] for h in hours]
        return {"assessment": assess(request["crop"], request["growth_stage"], min(temps) if temps else None,
                                     margin, state.get("weather_error"))}

    return assess_frost
