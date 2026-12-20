"""Supabase reads and idempotent writes."""
from supabase import ClientOptions, create_client


class SupabaseStore:
    def __init__(self, url: str, key: str):
        self.db = create_client(url, key, options=ClientOptions(postgrest_client_timeout=5))

    def _one(self, table: str, columns: str, row_id: str) -> dict | None:
        rows = self.db.table(table).select(columns).eq("id", row_id).limit(1).execute().data
        return rows[0] if rows else None

    def get_farm(self, farm_id: str) -> dict | None:
        return self._one("farms", "id,farmer_id,crop,growth_stage,latitude,longitude,location,farm_name", farm_id)

    def get_farmer(self, farmer_id: str) -> dict | None:
        return self._one("farmers", "id,preferred_language", farmer_id)

    def find_prediction(self, farm_id: str, forecast_date: str) -> dict | None:
        rows = (self.db.table("frost_predictions").select("id,agent_decision,agent_response")
                .eq("farm_id", farm_id).eq("forecast_date", forecast_date).limit(1).execute().data)
        return rows[0] if rows else None

    def save_weather(self, farm_id: str, forecast: dict) -> None:
        rows = [{**hour, "farm_id": farm_id, "source": "Open-Meteo", "recorded_at": forecast["recorded_at"],
                 "raw_data": forecast["metadata"]} for hour in forecast["hours"]]
        self.db.table("weather_data").upsert(rows, on_conflict="farm_id,forecast_at,source").execute()

    def save_prediction(self, row: dict) -> str:
        result = self.db.table("frost_predictions").upsert(row, on_conflict="farm_id,forecast_date").execute()
        return str(result.data[0]["id"])

    PAGE = 1000

    def _page_all(self, build) -> list[dict]:
        """Read every row of a query, past PostgREST's per-request row cap."""
        rows, start = [], 0
        while True:
            chunk = build().range(start, start + self.PAGE - 1).execute().data
            rows += chunk
            if len(chunk) < self.PAGE:
                return rows
            start += self.PAGE

    def get_evening_predictions(self, forecast_date: str) -> list[dict]:
        """Evening monitoring records (WF2) for one forecast_date, newest first."""
        return self._page_all(lambda: self.db.table("frost_predictions")
                              .select("id,farm_id,agent_decision,risk_level,prediction_at")
                              .eq("forecast_date", forecast_date)
                              .order("prediction_at", desc=True).order("id"))

    def get_rows_by_ids(self, table: str, columns: str, ids) -> dict[str, dict]:
        found: dict[str, dict] = {}
        ids = sorted(ids)
        for i in range(0, len(ids), 100):  # keep the request URL short
            rows = self.db.table(table).select(columns).in_("id", ids[i:i + 100]).execute().data
            found.update({str(r["id"]): r for r in rows})
        return found
