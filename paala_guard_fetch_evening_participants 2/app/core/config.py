from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    supabase_url: str
    supabase_service_role_key: str
    api_key: str

    # Optional override for testing (Asia/Kolkata date string YYYY-MM-DD)
    force_previous_evening_date: str | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()