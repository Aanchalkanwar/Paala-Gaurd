"""Persistence and response formatting nodes."""
import logging
from datetime import datetime, timezone

log = logging.getLogger(__name__)


def build_response(state) -> dict:
    request, result, advisory = state["request"], state["assessment"], state["advisory"]
    date = state.get("forecast", {}).get("forecast_date")
    return {
        "farm_id": request["farm_id"], "farmer_id": request["farmer_id"],
        "decision": result["decision"], "risk_level": result["risk"],
        "minimum_expected_temperature": result["minimum"], "advisory": advisory["text"],
        "advisory_language": advisory["language"], "advisory_source": advisory["source"],
        "reason": result["reason"], "missing_data": result["missing"],
        "meteorological_frost": result["frost"], "threshold_source": result["source"],
        "forecast_date": date, "prediction_timestamp": datetime.now(timezone.utc).isoformat(),
        "data_confidence": result["confidence"],
        "idempotency_key": f"{request['farm_id']}:{date}:frost" if date else None,
        "warnings": list(state.get("warnings", [])),
    }


def make_persist(store):
    def persist(state):
        response = build_response(state)
        farm_id, forecast = response["farm_id"], state.get("forecast")
        if store is None:
            response["warnings"].append("Supabase is not configured; nothing was saved")
        elif not forecast:
            response["warnings"].append("No forecast, so nothing was saved")
        else:
            try:
                store.save_weather(farm_id, forecast)
            except Exception as exc:
                log.error("weather save failed: %s", type(exc).__name__)
                response["warnings"].append("Weather observations were not saved")
            try:
                response["prediction_id"] = store.save_prediction({
                    "farm_id": farm_id, "forecast_date": response["forecast_date"],
                    "risk_level": response["risk_level"], "agent_decision": response["decision"],
                    "minimum_expected_temperature": response["minimum_expected_temperature"],
                    "advisory": response["advisory"], "prediction_at": response["prediction_timestamp"],
                    "agent_response": response,
                })
                response["persisted"] = True
            except Exception as exc:
                log.error("prediction save failed: %s", type(exc).__name__)
                response["warnings"].append("Prediction was not saved")
        return {"response": response}

    return persist
