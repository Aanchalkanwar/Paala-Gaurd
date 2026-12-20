# PAALA GUARD evening frost agent

FastAPI + LangGraph backend. Rules decide the frost risk; Gemini only words the advisory; Supabase stores results.

Graph: validate_input → fetch_weather → validate_weather → assess_frost → generate_advisory → persist → format_response

**Verified:** 24 automated tests with mocked weather and a fake database.
**Not verified:** live Open-Meteo, Supabase, Gemini, n8n, `sam build` and AWS deployment.

## 1. Database (once)
Back up, then run `migrations/001_idempotency.sql` in the Supabase SQL editor. Without it predictions are not saved.
Column types and check constraints of your tables were not known; check the logs on the first live call.

## 2. Run locally (VS Code terminal)
    python3.12 -m venv .venv            # Windows: py -3.12 -m venv .venv
    source .venv/bin/activate           # Windows: .venv\Scripts\activate
    pip install -r requirements-dev.txt
    cp .env.example .env                # Windows: copy .env.example .env ; then fill it in
    pytest
    uvicorn app.main:app --reload

Open http://127.0.0.1:8000/docs, or test with curl (use real IDs from your farms table, ideally a test farm):

    curl -X POST http://127.0.0.1:8000/agent/evening -H "Content-Type: application/json" -H "X-API-Key: YOUR_KEY" \
      -d '{"farm_id":"UUID","farmer_id":"UUID","crop":"Wheat","growth_stage":"Flowering","latitude":21.25,"longitude":81.63}'

On Windows PowerShell, use the /docs page instead. Without Supabase settings nothing is stored; without a Gemini key, templates are used.
Get a Gemini key from Google AI Studio. Use the service-role key only on the server.

## 3. Frost rules (PROVISIONAL, need agricultural review)
Source: FAO (2005), *Frost Protection*, vol. 1, Table 4.5: https://www.fao.org/4/y7223e/y7223e0a.htm
WARN/HIGH if forecast minimum <= threshold; WARN/MEDIUM if within the safety margin (default 2 °C, our choice, not from FAO); otherwise NO_WARN.

- Crops: wheat, barley, mustard, potato, peas, lentil, maize, tomato.
- Stages: germination/emergence, flowering, fruiting/grain filling/pod formation.
- Anything else (for example chickpea, or wheat at tillering) returns REVIEW.
- Forecast is 2 m air temperature; crops in low fields can be colder.
- Window: 6 PM to 9 AM farm local time.

## 4. API
| Method and path | Auth | Purpose |
| --- | --- | --- |
| GET /health | none | liveness |
| POST /agent/evening | X-API-Key | frost check |
| POST /agent/onboard | X-API-Key | `{farm_id, farmer_id}`: lists missing farm fields; no conversation memory |
| POST /agent/resume | X-API-Key | returns 501: needs conversation storage (see migration 002, proposed) |

Success (HTTP 200, shortened):

    {"farm_id":"…","farmer_id":"…","decision":"WARN","risk_level":"HIGH","minimum_expected_temperature":-1.5,
     "advisory":"…","advisory_language":"hi","reason":"…","data_confidence":"MEDIUM","forecast_date":"2026-12-17",
     "idempotency_key":"<farm_id>:2026-12-17:frost","prediction_id":"…","persisted":true,"duplicate":false,"warnings":[]}

REVIEW (HTTP 200):

    {"decision":"REVIEW","risk_level":"UNKNOWN","minimum_expected_temperature":null,"data_confidence":"LOW",
     "missing_data":["weather_forecast"],"reason":"Weather API unavailable or timed out after 3 attempts","…":"…"}

Errors (401, 404, 409, 422, 500, 503):

    {"error":{"code":"VALIDATION_ERROR","message":"Invalid request","correlation_id":"…",
              "details":[{"field":"latitude","message":"…"}]}}

## 5. AWS Lambda
Needs an AWS account, AWS CLI (configured), SAM CLI and Python 3.12 (or `sam build --use-container` with Docker).

    sam build
    sam deploy --guided

Enter the four parameters when prompted; do not save secrets into a committed samconfig.toml. The `Url` output is your API Gateway base URL.
Test `/health`, then `/agent/evening`. Settings: 512 MB, 29 s timeout (API Gateway limits about 30 s).
Security: use a long random API key (`python -c "import secrets;print(secrets.token_urlsafe(32))"`), move secrets to AWS Secrets Manager for production,
set API throttling and a billing alarm, and enable row-level security in Supabase.

## 6. n8n WF2
HTTP Request node after **Loop Over Farms**:

- Method `POST`, URL `https://<api-url>/agent/evening`
- Authentication: Header Auth credential, name `X-API-Key`, value your AGENT_API_KEY
- Body (JSON, using your normalised field names):

      {{ JSON.stringify({farm_id:$json.farm_id, farmer_id:$json.farmer_id, farm_name:$json.farm_name, crop:$json.crop,
         growth_stage:$json.growth_stage, location:$json.location, latitude:Number($json.latitude), longitude:Number($json.longitude)}) }}

- Timeout 35000 ms; Retry On Fail: 2 tries; On Error: continue, so one farm cannot stop the loop.

Then:
1. IF `{{$json.decision}}` equals `WARN` → voice → Telegram → record notification with `idempotency_key` and `prediction_id` (may be null if not saved).
2. Check `notifications.idempotency_key` before sending, so reruns do not send twice.
3. Send REVIEW results and HTTP errors to yourself, so a failed check is not mistaken for "no frost".
4. In **Skip Already Processed Farms**, do not treat REVIEW as processed.

## 7. Voice generation (POST /voice/generate)
Default provider: gTTS (free, no key, unofficial). Set TTS_PROVIDER=polly for Amazon Polly (needs the keys below). Audio is stored in a private Supabase bucket and returned as a signed URL (24 h).

Setup: run `migrations/003_voice_bucket.sql` once; `pip install -r requirements-dev.txt`; for local use create an IAM user limited to
`polly:SynthesizeSpeech` and put its keys in `.env` (variables are in `.env.example`). On Lambda the SAM template grants the permission to the role.

Request (header `X-API-Key`): `{"farm_id":"UUID","farmer_id":"UUID","text":"…","language":"hi"}` (language optional; hi or en; text 1–1500 characters).

Success: `{"success":true,"farm_id":"…","farmer_id":"…","audio_url":"https://…","language":"hi","duration":6.2,"created_at":"…","error":null}`

Failure: same fields with `success:false`, `audio_url:null`, `error:{code,message}`.
Codes: UNSUPPORTED_LANGUAGE (400), DATABASE_ERROR / TTS_FAILED / STORAGE_UPLOAD_FAILED (502), TTS_NOT_CONFIGURED / STORAGE_NOT_CONFIGURED (503).
401, 404, 409 and 422 use the shared `{"error":{…}}` format.

## 8. Record notification status (POST /notifications/record)
Run `migrations/004_notifications.sql` first (run its checks, then the statements).

Columns used: farm_id, farmer_id, prediction_id, notification_type, delivery_status (= status), message,
idempotency_key (= notification_key), sent_at, error_message, plus new channel, recipient_id, audio_url.

Required: farm_id, farmer_id, notification_key, notification_type (text|voice), status (sent|failed).
Optional: channel (telegram), prediction_id, recipient_id, message, audio_url, error_message, sent_at (with time zone).

One row per key: a retry updates it; a `sent` row is never changed. Use different keys for text and voice.
The API records results only; it does not stop n8n from sending twice. audio_url is stored without its access token.
Response: success, notification_id, notification_key, farm_id, farmer_id, status, notification_type, recorded_at,
action (created|updated|unchanged), error. Errors: 409 key conflict, 502 database, 503 not configured; 401/404/422 shared format.
