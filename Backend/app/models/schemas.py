from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class RepositoryInfo(BaseModel):
    owner: str
    name: str
    full_name: str
    url: str

class ChatMessage(BaseModel):
    id: Optional[str] = None
    role: str  # "user" or "assistant"
    content: str
    timestamp: Optional[datetime] = None
    sender: Optional[str] = None  # backward compatibility
    message: Optional[str] = None  # backward compatibility

class ChatRequest(BaseModel):
    message: str
    model: Optional[str] = "gpt-3.5-turbo"
    repository: Optional[RepositoryInfo] = None

class ChatResponse(BaseModel):
    response: str
    history: List[ChatMessage]

class APIKey(BaseModel):
    key: str

class APIKeyStatus(BaseModel):
    GEMINI_API_KEY_set: bool

class DocRequest(BaseModel):
    query: str

class DocResponse(BaseModel):
    results: str

class ServerStatus(BaseModel):
    status: str
    timestamp: datetime

class MCPConfig(BaseModel):
    file_path: Optional[str] = None
    config: dict
    instructions: Optional[List[str]] = None
    server_name: Optional[str] = None
    command: Optional[str] = None
