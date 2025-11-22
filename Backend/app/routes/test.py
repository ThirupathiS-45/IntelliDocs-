from fastapi import APIRouter
from app.services.ai_service import ask_ai

router = APIRouter(prefix="/test", tags=["test"])

@router.get("/gemini")
async def test_gemini():
    """Test Gemini API connection"""
    response = await ask_ai("Hello, this is a test message.")
    return {"response": response}