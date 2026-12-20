# PAALA GUARD – Fetch Evening Participants (WF3)

Self-contained FastAPI addition for the n8n node **Fetch Evening Participants**.

> **This code uses placeholder table/column names.**  
> Open `app/services/evening_participants.py` and replace the Supabase query with your real WF2 evening monitoring tables and relationships. Do not create new tables.

---

## 1. Exact GET endpoint path

```
GET /api/v1/evening-participants
```

(Change the `/api/v1` prefix in `app/main.py` if your existing API uses a different base path.)

---

## 2. Query parameters

None required.

Optional (for testing only, via environment variable):

```
FORCE_PREVIOUS_EVENING_DATE=2026-12-16
```

---

## 3. Authentication (reuse existing)

Header:

```
X-API-Key: <same key you already use for n8n>
```

n8n HTTP Request node configuration:

- Authentication → **Header Auth**
- Name: `X-API-Key`
- Value: your existing API key

---

## 4. Example response (shape)

```json
{
  "success": true,
  "total": 2,
  "previous_evening_date": "2026-12-16",
  "farms": [
    {
      "farm_id": "uuid-or-id",
      "farmer_id": "uuid-or-id",
      "farm_name": "Ramesh Farm",
      "crop": "Wheat",
      "growth_stage": "Tillering",
      "location": "Village X, District Y",
      "latitude": 28.6139,
      "longitude": 77.2090,
      "telegram_chat_id": "123456789",
      "conversation_id": null,
      "evening_monitoring_id": "uuid",
      "monitoring_date": "2026-12-16"
    }
  ],
  "message": null
}
```

Empty result:

```json
{
  "success": true,
  "total": 0,
  "previous_evening_date": "2026-12-16",
  "farms": [],
  "message": "No farms participated in evening monitoring on 2026-12-16"
}
```

---

## 5. Supabase migration

**None required** – the endpoint only reads existing tables.  
You must edit the query in `app/services/evening_participants.py` to match your real schema.

---

## 6. How to test with FastAPI `/docs`

```bash
cd paala_guard_fetch_evening_participants
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# edit .env with real SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, API_KEY

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open http://localhost:8000/docs → authorize with the `X-API-Key` → call `GET /api/v1/evening-participants`.

---

## 7. Exact URL for n8n node

```
https://<your-backend-host>/api/v1/evening-participants
```

Method: **GET**  
Authentication: Header Auth (`X-API-Key`)

---

## Files to adapt to your real project

| File | What to change |
|------|----------------|
| `app/services/evening_participants.py` | Table name, select columns, join path, date column |
| `app/schemas/evening_participants.py` | Field names if your columns differ |
| `app/core/deps.py` | Replace with your existing auth dependency |
| `app/main.py` | Prefix (`/api/v1`) if different |

After you paste your real schema or the existing WF2 query, the placeholders can be replaced in minutes.
