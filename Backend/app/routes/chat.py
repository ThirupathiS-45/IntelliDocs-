# app/routes/chat.py
from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from datetime import datetime
import uuid
from app.models.schemas import ChatMessage, ChatResponse, ChatRequest
from app.services.ai_service import ask_ai, analyze_repository, search_repository_code, get_repository_file

router = APIRouter()
chat_history: List[ChatMessage] = []

@router.post("/send", response_model=ChatResponse)
async def send_message(request: ChatRequest):
    if not request.message or not request.message.strip():
        raise HTTPException(status_code=400, detail="Empty message")
    
    # Create user message
    user_message = ChatMessage(
        id=str(uuid.uuid4()),
        role="user",
        content=request.message,
        timestamp=datetime.now()
    )
    
    # Get AI response with repository context
    repository_dict = None
    if request.repository:
        repository_dict = {
            'owner': request.repository.owner,
            'name': request.repository.name,
            'full_name': request.repository.full_name,
            'url': request.repository.url
        }
    ai_reply = await ask_ai(request.message, repository_dict)
    
    # Create AI message
    ai_message = ChatMessage(
        id=str(uuid.uuid4()),
        role="assistant",
        content=ai_reply,
        timestamp=datetime.now()
    )
    
    # Add to history
    chat_history.append(user_message)
    chat_history.append(ai_message)
    
    return ChatResponse(response=ai_reply, history=chat_history)

@router.get("/history", response_model=List[ChatMessage])
async def get_history():
    return chat_history

@router.delete("/history")
async def clear_history():
    global chat_history
    chat_history = []
    return {"message": "Chat history cleared"}

@router.post("/analyze-repository")
async def analyze_repo(request: dict):
    """Perform comprehensive repository analysis"""
    repo_url = request.get('repo_url')
    if not repo_url:
        raise HTTPException(status_code=400, detail="Repository URL required")
    
    analysis = await analyze_repository(repo_url)
    return analysis

@router.post("/search-code")
async def search_code(request: dict):
    """Search for code in repository"""
    repo_url = request.get('repo_url')
    query = request.get('query')
    
    if not repo_url or not query:
        raise HTTPException(status_code=400, detail="Repository URL and search query required")
    
    results = await search_repository_code(repo_url, query)
    return results

@router.post("/get-file")
async def get_file(request: dict):
    """Get specific file content from repository"""
    repo_url = request.get('repo_url')
    file_path = request.get('file_path')
    
    if not repo_url or not file_path:
        raise HTTPException(status_code=400, detail="Repository URL and file path required")
    
    file_content = await get_repository_file(repo_url, file_path)
    return file_content
