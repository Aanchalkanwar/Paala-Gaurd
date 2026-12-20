from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.api import routes
from app.api.routes import Deps, get_deps
from app.main import app
from app.services.participants import build_participants, previous_evening_date

KEY = {"X-API-Key": "test-key"}
FARMER = {"id": "f1", "name": "Ramesh", "telegram_chat_id": 111, "preferred_language": "hi"}
FARM = {"id": "a1", "farmer_id": "f1", "farm_name": "North Field", "location": "Indore",
        "latitude": 22.7, "longitude": 75.8, "crop": "wheat", "growth_stage": "flowering"}


class FakeStore:
    def __init__(self, predictions=(), farms=(), farmers=(), fail=False):
        self.predictions, self.fail = list(predictions), fail
        self.tables = {"farms": {r["id"]: r for r in farms}, "farmers": {r["id"]: r for r in farmers}}
        self.asked_date = None

    def get_evening_predictions(self, forecast_date):
        if self.fail:
            raise RuntimeError("db down")
        self.asked_date = forecast_date
        return self.predictions

    def get_rows_by_ids(self, table, columns, ids):
        return {i: self.tables[table][i] for i in ids if i in self.tables[table]}


def client(store):
    app.dependency_overrides[get_deps] = lambda: Deps(weather=None, store=store, advisor=None)
    return TestClient(app)


@pytest.fixture(autouse=True)
def _clean():
    yield
    app.dependency_overrides.clear()


def pred(pid="p1", farm_id="a1", at="2026-12-18T13:00:00+00:00", decision="NO_WARN"):
    return {"id": pid, "farm_id": farm_id, "agent_decision": decision, "risk_level": "low", "prediction_at": at}


def ist(y, m, d, h, mi):  # a UTC instant from an IST wall-clock time
    return datetime(y, m, d, h, mi, tzinfo=timezone.utc) - (datetime(1970, 1, 1, 5, 30) - datetime(1970, 1, 1))


def test_previous_evening_at_0730_ist():
    assert previous_evening_date(ist(2026, 12, 19, 7, 30)).isoformat() == "2026-12-18"


def test_date_boundary_just_after_ist_midnight_uses_ist_not_utc():
    # 00:30 IST Dec 19 is still Dec 18 in UTC; previous evening is Dec 18 either way.
    assert previous_evening_date(ist(2026, 12, 19, 0, 30)).isoformat() == "2026-12-18"
    # 23:59 IST Dec 18 is 18:29 UTC Dec 18; previous evening is Dec 17.
    assert previous_evening_date(ist(2026, 12, 18, 23, 59)).isoformat() == "2026-12-17"


def test_requires_api_key():
    c = client(FakeStore())
    assert c.get("/agent/evening/participants").status_code == 401
    assert c.get("/agent/evening/participants", headers={"X-API-Key": "wrong"}).status_code == 401


def test_returns_participants(monkeypatch):
    monkeypatch.setattr(routes, "previous_evening_date", lambda: datetime(2026, 12, 18).date())
    monkeypatch.setattr(routes, "today_ist", lambda: datetime(2026, 12, 19).date())
    store = FakeStore([pred()], [FARM], [FARMER])
    r = client(store).get("/agent/evening/participants", headers=KEY)
    assert r.status_code == 200
    assert store.asked_date == "2026-12-18"
    assert r.json() == {"forecast_date": "2026-12-18", "total": 1, "skipped": 0, "farms": [{
        "farm_id": "a1", "farmer_id": "f1", "farm_name": "North Field", "farmer_name": "Ramesh",
        "crop": "wheat", "growth_stage": "flowering", "location": "Indore", "latitude": 22.7,
        "longitude": 75.8, "telegram_chat_id": 111, "preferred_language": "hi",
        "prediction_id": "p1", "agent_decision": "NO_WARN", "risk_level": "low",
        "prediction_at": "2026-12-18T13:00:00+00:00"}]}


def test_empty_result_is_200_with_empty_list():
    r = client(FakeStore()).get("/agent/evening/participants?date=2026-01-01", headers=KEY)
    assert r.status_code == 200
    assert r.json() == {"forecast_date": "2026-01-01", "total": 0, "skipped": 0, "farms": []}


def test_missing_telegram_chat_id_is_null_not_excluded():
    farmer = {**FARMER, "telegram_chat_id": None}
    r = client(FakeStore([pred()], [FARM], [farmer])).get("/agent/evening/participants?date=2026-01-01", headers=KEY)
    assert r.json()["total"] == 1 and r.json()["farms"][0]["telegram_chat_id"] is None


def test_orphans_are_skipped_and_counted():
    preds = [pred("p1", "a1"), pred("p2", "ghost-farm"), pred("p3", None)]
    r = client(FakeStore(preds, [FARM], [FARMER])).get("/agent/evening/participants?date=2026-01-01", headers=KEY)
    assert (r.json()["total"], r.json()["skipped"]) == (1, 2)


def test_farm_whose_farmer_is_missing_is_skipped():
    r = client(FakeStore([pred()], [FARM], [])).get("/agent/evening/participants?date=2026-01-01", headers=KEY)
    assert (r.json()["total"], r.json()["skipped"]) == (0, 1)


def test_duplicate_predictions_keep_latest_one_row_per_farm():
    preds = [pred("old", at="2026-12-18T12:00:00+00:00"), pred("new", at="2026-12-18T14:00:00+00:00")]
    farms, skipped = build_participants(preds, {"a1": FARM}, {"f1": FARMER})
    assert [f["prediction_id"] for f in farms] == ["new"] and skipped == 0


def test_database_failure_returns_502_error_envelope():
    r = client(FakeStore(fail=True)).get("/agent/evening/participants?date=2026-01-01", headers=KEY)
    assert r.status_code == 502
    assert r.json()["error"]["code"] == "HTTP_502"


def test_no_supabase_returns_503():
    assert client(None).get("/agent/evening/participants", headers=KEY).status_code == 503


def test_bad_and_future_dates_rejected():
    c = client(FakeStore())
    assert c.get("/agent/evening/participants?date=18-12-2026", headers=KEY).status_code == 422
    assert c.get("/agent/evening/participants?date=2099-01-01", headers=KEY).status_code == 422


class _Q:
    """Minimal PostgREST query-builder fake that records calls."""
    def __init__(self, rows, log):
        self.rows, self.log, self.rng, self.ids = rows, log, None, None
    def select(self, cols): return self
    def eq(self, col, val): self.log.append(("eq", col, val)); return self
    def order(self, col, desc=False): return self
    def in_(self, col, ids): self.ids = ids; self.log.append(("in", len(ids))); return self
    def range(self, a, b): self.rng = (a, b); return self
    def execute(self):
        rows = [r for r in self.rows if self.ids is None or r["id"] in self.ids]
        if self.rng:
            rows = rows[self.rng[0]:self.rng[1] + 1]
        return type("R", (), {"data": rows})()


def _store(rows, log):
    from app.services.supabase_service import SupabaseStore
    s = SupabaseStore.__new__(SupabaseStore)
    s.db = type("DB", (), {"table": lambda self, name: _Q(rows, log)})()
    return s


def test_store_reads_every_page_past_1000_rows():
    rows = [{"id": f"p{i}", "farm_id": f"a{i}"} for i in range(2350)]
    log = []
    got = _store(rows, log).get_evening_predictions("2026-12-18")
    assert len(got) == 2350 and ("eq", "forecast_date", "2026-12-18") in log


def test_store_chunks_id_lookups():
    rows = [{"id": f"a{i}"} for i in range(250)]
    log = []
    got = _store(rows, log).get_rows_by_ids("farms", "id", [r["id"] for r in rows])
    assert len(got) == 250 and [x for x in log if x[0] == "in"] == [("in", 100), ("in", 100), ("in", 50)]
