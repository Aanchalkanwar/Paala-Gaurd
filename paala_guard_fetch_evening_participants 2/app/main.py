from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.evening_participants import router as evening_participants_router

app = FastAPI(
    title="PAALA GUARD – WF3 Fetch Evening Participants",
    description=(
        "Minimal backend addition for the n8n node "
        "'Fetch Evening Participants'. "
        "Does not modify WF1 or WF2."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount under the same prefix your existing API uses.
# Change "/api/v1" if your project already uses a different prefix.
app.include_router(evening_participants_router, prefix="/api/v1")


@app.get("/health")
async def health():
    return {"status": "ok"}