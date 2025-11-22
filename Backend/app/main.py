from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime

from app.models.settings import settings
from app.models.schemas import ServerStatus
from app.routes import chat, auth, docs, repository, test

app = FastAPI(
    title="GitMCP Backend",
    description="Backend API for GitMCP - AI-powered documentation chat system",
    version="1.0.0"
)

# Allow your Vite dev server (adjust origins in .env / settings)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat.router, prefix="/chat", tags=["chat"])
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(docs.router, prefix="/docs", tags=["docs"])
app.include_router(repository.router, prefix="/repository", tags=["repository"])
app.include_router(test.router)


@app.get("/", response_model=ServerStatus)
async def root():
    return ServerStatus(
        status="GitMCP Backend running 🚀",
        timestamp=datetime.now()
    )

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now(),
        "api_key_configured": bool(settings.GEMINI_API_KEY)
    }
