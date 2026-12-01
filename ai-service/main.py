"""
Sahajjo Python FastAPI AI Microservice (SRS Section 2.1, 2.2, 7.5.4)
Provides local multilingual embedding + FAISS vector search for /ask.
"""

from typing import Optional
from dotenv import load_dotenv
from fastapi import FastAPI
from pydantic import BaseModel, Field

from rag_engine import FaissRagEngine

load_dotenv()

app = FastAPI(
    title="Sahajjo AI Service (FAISS RAG)",
    version="1.0.0",
    description="Offline-capable multilingual vector retrieval service per SRS Section 7.5.4",
)

engine: Optional[FaissRagEngine] = None


def get_engine() -> FaissRagEngine:
    global engine
    if engine is None:
        engine = FaissRagEngine()
    return engine


class AskRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    language: str = Field(default="bn")
    top_k: int = Field(default=3, ge=1, le=10)


@app.on_event("startup")
def startup_event():
    get_engine()


@app.get("/health")
def health():
    rag = get_engine()
    return {
        "status": "ok",
        "model": rag.model_name,
        "vectorBackend": rag.vector_backend,
        "indexedRecords": len(rag.records),
        "threshold": rag.threshold,
    }


@app.post("/ask")
def ask(req: AskRequest):
    rag = get_engine()
    records = rag.search(req.question, top_k=req.top_k)
    return {
        "records": records,
        "count": len(records),
        "retrievalMode": rag.vector_backend,
    }


@app.post("/refresh")
def refresh_index():
    rag = get_engine()
    count = rag.refresh()
    return {
        "status": "refreshed",
        "indexedRecords": count,
    }
