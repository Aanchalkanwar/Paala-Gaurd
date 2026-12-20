import httpx
from fastapi.testclient import TestClient

from app.main import app
from tests.conftest import payload


def test_valid_request_warns_and_persists(call):
    data = call().json()
    assert (data["decision"], data["risk_level"], data["persisted"]) == ("WARN", "HIGH", True)
    assert data["advisory_language"] == "hi"


def test_no_warn(call):
    assert call(low=8).json()["decision"] == "NO_WARN"


def test_review_unknown_crop(call):
    data = call(body=payload(crop="Dragonfruit")).json()
    assert data["decision"] == "REVIEW" and "validated_crop_threshold" in data["missing_data"]


def test_weather_timeout_is_review(call):
    def boom(request):
        raise httpx.ReadTimeout("slow")

    data = call(handler=boom).json()
    assert data["decision"] == "REVIEW" and data["minimum_expected_temperature"] is None


def test_invalid_coordinates(call):
    assert call(body=payload(latitude=123)).status_code == 422


def test_missing_crop(call):
    assert call(body=payload(crop="")).status_code == 422


def test_bad_key(call):
    assert call(key="wrong").status_code == 401


def test_farmer_mismatch(call):
    assert call(body=payload(farmer_id="33333333-3333-3333-3333-333333333333")).status_code == 409


def test_persistence_failure_still_returns_decision(call, store):
    store.fail = True
    data = call().json()
    assert data["decision"] == "WARN" and data["persisted"] is False and data["warnings"]


def test_duplicate_is_not_saved_twice(call, store):
    call()
    second = call().json()
    assert second["duplicate"] is True and store.saves == 1


def test_new_warning_replaces_no_warn(call, store):
    call(low=8)
    assert call(low=-3).json()["decision"] == "WARN" and store.saves == 2


def test_resume_is_honestly_unimplemented(call):
    call()
    reply = TestClient(app).post("/agent/resume", headers={"X-API-Key": "test-key"})
    assert reply.status_code == 501
