"""Supabase reads and idempotent writes."""
from supabase import ClientOptions, create_client


class SupabaseStore:
    def __init__(self, url: str, key: str):
        self.db = create_client(url, key, options=ClientOptions(postgrest_client_timeout=5, storage_client_timeout=8))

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

    def upload_audio(self, bucket: str, path: str, data: bytes, content_type: str, ttl: int) -> str:
        """Upload to a private bucket and return a signed URL."""
        files = self.db.storage.from_(bucket)
        files.upload(path, data, {"content-type": content_type})
        return files.create_signed_url(path, ttl)["signedURL"]

    def get_notification(self, key: str) -> dict | None:
        rows = (self.db.table("notifications").select("id,farm_id,farmer_id,delivery_status")
                .eq("idempotency_key", key).limit(1).execute().data)
        return rows[0] if rows else None

    def insert_notification(self, row: dict) -> str:
        return str(self.db.table("notifications").insert(row).execute().data[0]["id"])

    def update_notification(self, notification_id: str, row: dict) -> bool:
        """Returns False if the row was not updated; a sent row is never changed."""
        result = (self.db.table("notifications").update(row).eq("id", notification_id)
                  .or_("delivery_status.neq.sent,delivery_status.is.null").execute())
        return bool(result.data)
