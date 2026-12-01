# Sahajjo AI Service (FastAPI + FAISS Multilingual RAG)

Implements SRS Sections **2.1, 2.2, 2.3, and 7.5.4**:
- **Local Multilingual Embeddings:** `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (supports Bangla & English, runs locally on CPU with zero API quota).
- **Vector Search:** `FAISS` (`IndexFlatIP` cosine similarity) over `service_records`.
- **Offline Capable:** Falls back to `verified_records.json` if MySQL is offline. Once the model is cached locally, set `LOCAL_FILES_ONLY=true` in `.env` for 100% offline operation.

## Setup & Run

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn main:app --host 0.0.0.0 --port 8000
```

Node.js (`backend/src/services/qaService.js`) calls `http://localhost:8000/ask` when running, and automatically falls back to MySQL/in-memory keyword search if the Python service is offline.
