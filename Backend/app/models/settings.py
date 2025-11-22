from pydantic_settings import BaseSettings
from typing import List

class Settings(BaseSettings):
    GEMINI_API_KEY: str | None = None
    GITHUB_TOKEN: str | None = None
    # default allowed origins for CORS; change or set via .env
    FRONTEND_ORIGINS: List[str] = ["http://localhost:5173"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
