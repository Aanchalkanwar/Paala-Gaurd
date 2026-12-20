"""Settings and provisional crop frost thresholds."""
from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    agent_api_key: SecretStr = SecretStr("")
    supabase_url: str = ""
    supabase_service_role_key: SecretStr = SecretStr("")
    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.8-flash"
    open_meteo_base_url: str = "https://api.open-meteo.com/v1/forecast"
    frost_safety_margin_c: float = 2.0  # PROVISIONAL engineering choice, needs agronomist review
    log_level: str = "INFO"
    tts_provider: str = "polly"
    polly_region: str = "ap-south-1"
    polly_voice_id: str = "Kajal"
    # Local use only. Leave empty on Lambda, where the function's IAM role is used.
    polly_access_key_id: SecretStr = SecretStr("")
    polly_secret_access_key: SecretStr = SecretStr("")
    voice_bucket: str = "voice-advisories"
    voice_url_ttl_seconds: int = 86400


@lru_cache
def get_settings() -> Settings:
    return Settings()


SOURCE = "FAO (2005) Frost Protection, vol. 1, Table 4.5 (after Ventskevich, 1958)"
# Upper (warmer) end of each published critical damage range, in deg C: germination, flowering, fruiting.
THRESHOLDS = {
    "wheat": (-9.0, -1.0, -2.0),      # listed as spring wheat
    "barley": (-7.0, -1.0, -2.0),
    "mustard": (-4.0, -2.0, -3.0),    # listed as white mustard: proxy for Indian mustard
    "potato": (-2.0, -1.0, -1.0),
    "peas": (-7.0, -2.0, -3.0),
    "lentil": (-7.0, -2.0, -2.0),
    "maize": (-2.0, -1.0, -2.0),
    "tomato": (0.0, 0.0, 0.0),
}
PROXY_CROPS = {"mustard"}
CROP_ALIASES = {"pea": "peas", "lentils": "lentil", "corn": "maize", "potatoes": "potato"}
STAGES = {
    "germination": 0, "emergence": 0,
    "flowering": 1, "flower": 1,
    "fruiting": 2, "grain filling": 2, "pod formation": 2,
}
