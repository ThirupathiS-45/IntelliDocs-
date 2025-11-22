# app/routes/auth.py
from fastapi import APIRouter, HTTPException
from app.models.schemas import APIKey, APIKeyStatus
from app.models.settings import settings
import os

router = APIRouter()

def _persist_key_to_env(key: str):
    env_path = ".env"
    lines = []
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            lines = f.read().splitlines()
    found = False
    for i, line in enumerate(lines):
        if line.startswith("GEMINI_API_KEY="):
            lines[i] = f"GEMINI_API_KEY={key}"
            found = True
            break
    if not found:
        lines.append(f"GEMINI_API_KEY={key}")
    with open(env_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

@router.post("/set-key")
async def set_api_key(api: APIKey, persist: bool = True):
    if not api.key or not api.key.strip():
        raise HTTPException(status_code=400, detail="API key missing")
    settings.GEMINI_API_KEY = api.key.strip()
    if persist:
        try:
            _persist_key_to_env(settings.GEMINI_API_KEY)
        except Exception:
            # fail silently for persist (server may be read-only); key still set in runtime
            pass
    return {"status": "GEMINI_API_KEY set", "persisted": persist}

@router.get("/status", response_model=APIKeyStatus)
async def get_api_key_status():
    return APIKeyStatus(GEMINI_API_KEY_set=bool(settings.GEMINI_API_KEY))
