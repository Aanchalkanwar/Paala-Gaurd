import io

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.api.routes import Deps, get_deps
from app.api.voice import get_tts
from app.config import Settings, get_settings
from app.main import app
from app.services.tts_service import PollyTTS, TTSError
from tests.conftest import FARM, FARMER, FakeStore


class Polly:
    def __init__(self, fail=False):
        self.fail = fail

    def synthesize_speech(self, **kwargs):
        if self.fail:
            raise RuntimeError("down")
        return {"AudioStream": io.BytesIO(b"fake-mp3")}


class Store(FakeStore):
    def upload_audio(self, bucket, path, data, content_type, ttl):
        if self.fail:
            raise RuntimeError("storage down")
        self.path = path
        return "https://example.test/signed.mp3"


@pytest.fixture
def post():
    def run(store=None, tts=None, key="test-key", **changes):
        store = store or Store()
        tts = tts or PollyTTS("ap-south-1", "Kajal", client=Polly())
        app.dependency_overrides[get_deps] = lambda: Deps(None, store, None)
        app.dependency_overrides[get_tts] = lambda: tts
        app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, agent_api_key=SecretStr("test-key"))
        body = {"farm_id": FARM, "farmer_id": FARMER, "text": "आज रात पाले का खतरा है।", **changes}
        return TestClient(app).post("/voice/generate", json=body, headers={"X-API-Key": key})

    yield run
    app.dependency_overrides.clear()


def test_success_defaults_to_hindi(post):
    store = Store()
    data = post(store).json()
    assert data["success"] and data["language"] == "hi" and data["audio_url"].startswith("https://")
    assert store.path.startswith(f"{FARM}/") and store.path.endswith(".mp3")


@pytest.mark.parametrize("changes,status", [({"text": "   "}, 422), ({"text": "a" * 1501}, 422),
                                            ({"language": "mr"}, 400), ({"key": "bad"}, 401)])
def test_rejected(post, changes, status):
    assert post(**changes).status_code == status


def test_tts_failure(post):
    reply = post(tts=PollyTTS("ap-south-1", "Kajal", client=Polly(fail=True)))
    assert reply.status_code == 502 and reply.json()["success"] is False


def test_missing_credentials(post):
    reply = post(tts=TTSError("TTS_NOT_CONFIGURED", "missing", 503))
    assert reply.status_code == 503 and reply.json()["error"]["code"] == "TTS_NOT_CONFIGURED"


def test_upload_failure(post):
    store = Store()
    store.fail = True
    data = post(store).json()
    assert data["success"] is False and data["error"]["code"] == "STORAGE_UPLOAD_FAILED"


def test_gtts_is_default_and_reports_failures(monkeypatch):
    import gtts

    from app.services.tts_service import GoogleTranslateTTS, build_tts

    provider = build_tts(Settings(_env_file=None))
    assert isinstance(provider, GoogleTranslateTTS)
    monkeypatch.setattr(gtts.gTTS, "write_to_fp", lambda self, fp: fp.write(b"mp3"))
    assert provider.synthesize("नमस्ते", "hi") == b"mp3"

    def boom(self, fp):
        raise RuntimeError("blocked")

    monkeypatch.setattr(gtts.gTTS, "write_to_fp", boom)
    with pytest.raises(TTSError):
        provider.synthesize("नमस्ते", "hi")
