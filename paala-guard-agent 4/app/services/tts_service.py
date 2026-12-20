"""Text-to-speech providers. Add a class and a branch in build_tts to change provider."""
import io

from mutagen.mp3 import MP3


class TTSError(Exception):
    def __init__(self, code: str, message: str, status: int):
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


class PollyTTS:
    LANGUAGES = {"hi": "hi-IN", "en": "en-IN"}  # both spoken by the bilingual voice Kajal
    content_type, extension = "audio/mpeg", "mp3"

    def __init__(self, region: str, voice: str, key: str = "", secret: str = "", client=None):
        if client is None:
            import boto3
            from botocore.config import Config

            session = boto3.Session(aws_access_key_id=key or None, aws_secret_access_key=secret or None,
                                    region_name=region)
            if session.get_credentials() is None:
                raise TTSError("TTS_NOT_CONFIGURED", "AWS credentials for Polly are missing", 503)
            client = session.client("polly", config=Config(connect_timeout=3, read_timeout=8,
                                                           retries={"max_attempts": 2}))
        self.client, self.voice = client, voice

    def synthesize(self, text: str, language: str) -> bytes:
        try:
            reply = self.client.synthesize_speech(
                Text=text, TextType="text", OutputFormat="mp3", VoiceId=self.voice,
                Engine="neural", LanguageCode=self.LANGUAGES[language])
            audio = reply["AudioStream"].read()
        except Exception as exc:
            raise TTSError("TTS_FAILED", f"Speech generation failed ({type(exc).__name__})", 502) from exc
        if not audio:
            raise TTSError("TTS_FAILED", "Speech provider returned empty audio", 502)
        return audio


class GoogleTranslateTTS:
    """Free gTTS library: no key, but unofficial and may be rate limited."""
    content_type, extension = "audio/mpeg", "mp3"

    def synthesize(self, text: str, language: str) -> bytes:
        from gtts import gTTS

        buffer = io.BytesIO()
        try:
            gTTS(text=text, lang=language, tld="co.in", timeout=8).write_to_fp(buffer)
        except Exception as exc:
            raise TTSError("TTS_FAILED", f"Speech generation failed ({type(exc).__name__})", 502) from exc
        if not buffer.getvalue():
            raise TTSError("TTS_FAILED", "Speech provider returned empty audio", 502)
        return buffer.getvalue()


def duration_seconds(audio: bytes) -> float | None:
    try:
        return round(MP3(io.BytesIO(audio)).info.length, 1)
    except Exception:
        return None


def build_tts(settings):
    if settings.tts_provider.lower() == "gtts":
        return GoogleTranslateTTS()
    if settings.tts_provider.lower() != "polly":
        raise TTSError("TTS_NOT_CONFIGURED", f"Unknown TTS_PROVIDER '{settings.tts_provider}'", 503)
    return PollyTTS(settings.polly_region, settings.polly_voice_id,
                    settings.polly_access_key_id.get_secret_value(),
                    settings.polly_secret_access_key.get_secret_value())
