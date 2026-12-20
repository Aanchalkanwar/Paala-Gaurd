import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.api.routes import Deps, get_deps
from app.config import Settings, get_settings
from app.main import app
from tests.conftest import FARM, FARMER, FakeStore


class Store(FakeStore):
    def __init__(self):
        super().__init__()
        self.rows = {}

    def get_notification(self, key):
        if self.fail:
            raise RuntimeError("db down")
        return self.rows.get(key)

    def insert_notification(self, row):
        self.rows[row["idempotency_key"]] = {**row, "id": "n1"}
        return "n1"

    def update_notification(self, notification_id, row):
        self.rows[row["idempotency_key"]].update(row)
        return True


@pytest.fixture
def api():
    store = Store()
    app.dependency_overrides[get_deps] = lambda: Deps(None, store, None)
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, agent_api_key=SecretStr("k"))

    def post(status="sent", key="k", **changes):
        body = {"farm_id": FARM, "farmer_id": FARMER, "notification_key": "f:2026-12-17:frost:text",
                "notification_type": "text", "status": status, **changes}
        return TestClient(app).post("/notifications/record", json=body, headers={"X-API-Key": key})

    yield post, store
    app.dependency_overrides.clear()


def test_insert(api):
    post, store = api
    data = post(recipient_id=12345, audio_url="https://x.test/a.mp3?token=abc").json()
    row = store.rows[data["notification_key"]]
    assert data["success"] and data["action"] == "created" and row["sent_at"]
    assert row["recipient_id"] == "12345" and row["audio_url"].endswith(".mp3")


def test_failed_then_retry_succeeds_and_stays_sent(api):
    post, store = api
    post("failed", error_message="bot 123456789:" + "A" * 35 + " blocked")
    row = store.rows["f:2026-12-17:frost:text"]
    assert row["sent_at"] is None and "[redacted]" in row["error_message"]
    assert post().json()["action"] == "updated" and row["error_message"] is None
    late = post("failed").json()
    assert late["action"] == "unchanged" and late["status"] == "sent" and len(store.rows) == 1


@pytest.mark.parametrize("changes,code", [({"notification_key": " "}, 422), ({"status": "pending"}, 422),
                                          ({"notification_type": "sms"}, 422), ({"farm_id": "x"}, 422),
                                          ({"key": "bad"}, 401)])
def test_rejected(api, changes, code):
    assert api[0](**changes).status_code == code


def test_database_error(api):
    post, store = api
    store.fail = True
    reply = post()
    assert reply.status_code == 502 and reply.json()["success"] is False


def test_key_of_another_farm(api):
    post, _ = api
    post()
    assert post(farm_id="44444444-4444-4444-4444-444444444444").status_code == 409
