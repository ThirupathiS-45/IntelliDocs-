# app/routes/docs.py
from fastapi import APIRouter, HTTPException
from app.models.schemas import DocRequest, DocResponse
from app.services.mcp_service import query_docs

router = APIRouter()

@router.post("/search", response_model=DocResponse)
async def search_docs(req: DocRequest):
    if not req.query or not req.query.strip():
        raise HTTPException(status_code=400, detail="Empty query")
    result = await query_docs(req.query)
    return DocResponse(results=result)
