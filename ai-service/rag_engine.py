"""
Sahajjo AI Service — Local Multilingual Embedding + FAISS Vector RAG Engine
Implements SRS Sections 2.2, 2.3, 7.5.3, and 7.5.4:
- Uses local SentenceTransformer (Bangla + English, zero API quota, offline-capable)
- Indexes verified service_records in FAISS (IndexFlatIP cosine similarity)
- Loads from MySQL service_records and caches embeddings back into MySQL
- Falls back to verified_records.json when MySQL is offline
"""

import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from sentence_transformers import SentenceTransformer

try:
    import faiss
except Exception as exc:
    print(f"[Vector RAG] FAISS unavailable ({exc}); using NumPy cosine similarity.")
    faiss = None

try:
    import mysql.connector
except ImportError:
    mysql = None


FALLBACK_JSON_PATH = Path(__file__).parent / "verified_records.json"

LATIN_OUT_OF_SCOPE_RE = re.compile(
    r"\b(moon|lunar|mars|martian|jupiter|saturn|venus|mercury|uranus|neptune|pluto|"
    r"galaxy|milky\s*way|universe|outer\s*space|cosmos|astronaut|spaceship|spacecraft|"
    r"rocket|alien|aliens|ufo|exoplanet|interplanetary|chad|chade|chader|chadey|"
    r"chand|chande|chander|mongol|mangal|mongole|mangale|groho|grohe|mongolgroho|"
    r"mangalgroho|mohakash|mahakash|novochari|vingroho|hogwarts|wakanda|gotham|"
    r"asgard|narnia|atlantis|time\s*travel|time\s*machine|dinosaur|dinosaurs|unicorn|teleport)\b",
    re.IGNORECASE,
)

BANGLA_OUT_OF_SCOPE_RE = re.compile(
    r"(?<![\u0980-\u09FF])("
    r"চাঁদ|চাঁদে|চাঁদের|চন্দ্রে|চন্দ্রপৃষ্ঠ\S*|"
    r"মঙ্গল|মঙ্গলে|মঙ্গলের|মঙ্গলগ্রহ\S*|"
    r"গ্রহ|গ্রহে|গ্রহের|বৃহস্পতি|শনিগ্রহ\S*|শুক্রগ্রহ\S*|বুধগ্রহ\S*|প্লুটো|সূর্য|সূর্যে|সূর্যের|"
    r"মহাকাশ\S*|মহাশূন্য\S*|নভোচারী\S*|ভিনগ্রহ\S*|এলিয়েন\S*|এলিয়েন\S*|রকেট\S*|ডাইনোসর\S*|টাইম\s*মেশিন"
    r")(?![\u0980-\u09FF])"
)


def is_out_of_scope_query(text: str) -> bool:
    raw = str(text or "").strip()
    if not raw:
        return False
    return bool(LATIN_OUT_OF_SCOPE_RE.search(raw) or BANGLA_OUT_OF_SCOPE_RE.search(raw))


class FaissRagEngine:
    def __init__(self) -> None:
        self.model_name = os.getenv(
            "EMBEDDING_MODEL",
            "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
        )
        self.local_files_only = os.getenv("LOCAL_FILES_ONLY", "false").lower() == "true"
        self.threshold = float(os.getenv("SIMILARITY_THRESHOLD", "0.45"))

        self.model = SentenceTransformer(
            self.model_name,
            local_files_only=self.local_files_only,
        )
        self.records: List[Dict[str, Any]] = []
        self.index: Optional[Any] = None
        self.matrix: Optional[np.ndarray] = None
        self.vector_backend: str = "none"
        self.refresh()

    def _db_connect(self):
        if mysql is None:
            return None
        return mysql.connector.connect(
            host=os.getenv("DB_HOST", "localhost"),
            port=int(os.getenv("DB_PORT", "3306")),
            user=os.getenv("DB_USER", "sahajjo_app"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME", "sahajjo"),
            connection_timeout=3,
        )

    def _load_records(self) -> List[Dict[str, Any]]:
        # Primary: MySQL service_records (SRS Section 7.5.4)
        try:
            conn = self._db_connect()
            if conn is not None:
                cur = conn.cursor(dictionary=True)
                cur.execute(
                    """
                    SELECT id, service_id, case_type, record_type, keywords,
                           content_bn, content_en, source_name, official_link,
                           verification_date, embedding
                    FROM service_records
                    WHERE COALESCE(status, 'active') = 'active'
                    ORDER BY id ASC
                    """
                )
                rows = cur.fetchall()
                cur.close()
                conn.close()
                if rows:
                    records = []
                    for r in rows:
                        emb = r.get("embedding")
                        if isinstance(emb, str):
                            try:
                                emb = json.loads(emb)
                            except Exception:
                                emb = None
                        vdate = r.get("verification_date")
                        records.append(
                            {
                                "id": int(r["id"]),
                                "serviceId": int(r["service_id"]),
                                "caseType": r["case_type"],
                                "recordType": r["record_type"],
                                "keywords": r.get("keywords") or "",
                                "contentBn": r["content_bn"],
                                "contentEn": r["content_en"],
                                "sourceName": r["source_name"],
                                "officialLink": r["official_link"],
                                "verificationDate": str(vdate)[:10] if vdate else "",
                                "embedding": emb if isinstance(emb, list) else None,
                            }
                        )
                    return records
        except Exception as exc:
            print(f"[FAISS RAG] MySQL unavailable ({exc}), using offline verified_records.json")

        # Offline fallback: verified_records.json
        if FALLBACK_JSON_PATH.exists():
            with open(FALLBACK_JSON_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                return [r for r in data if r.get("status", "active") != "archived"]
        return []

    @staticmethod
    def _record_to_text(rec: Dict[str, Any]) -> str:
        return (
            f"{rec.get('keywords', '')} | "
            f"{rec.get('contentBn', '')} | "
            f"{rec.get('contentEn', '')}"
        ).strip()

    def _save_embeddings_to_mysql(self, updates: List[tuple]) -> None:
        if not updates:
            return
        try:
            conn = self._db_connect()
            if conn is None:
                return
            cur = conn.cursor()
            cur.executemany(
                "UPDATE service_records SET embedding = %s WHERE id = %s",
                updates,
            )
            conn.commit()
            cur.close()
            conn.close()
        except Exception:
            pass

    def refresh(self) -> int:
        """Load records, compute missing embeddings, and rebuild FAISS IndexFlatIP."""
        self.records = self._load_records()
        if not self.records:
            self.index = None
            return 0

        vectors = []
        to_encode_idx = []
        to_encode_texts = []

        for idx, rec in enumerate(self.records):
            emb = rec.get("embedding")
            if isinstance(emb, list) and len(emb) > 0:
                vectors.append(np.array(emb, dtype="float32"))
            else:
                vectors.append(None)
                to_encode_idx.append(idx)
                to_encode_texts.append(self._record_to_text(rec))

        if to_encode_texts:
            encoded = self.model.encode(
                to_encode_texts,
                normalize_embeddings=True,
                convert_to_numpy=True,
            ).astype("float32")
            db_updates = []
            for pos, rec_idx in enumerate(to_encode_idx):
                vec = encoded[pos]
                vectors[rec_idx] = vec
                db_updates.append((json.dumps(vec.tolist()), self.records[rec_idx]["id"]))
            self._save_embeddings_to_mysql(db_updates)

        matrix = np.vstack(vectors).astype("float32")
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        matrix = matrix / norms
        self.matrix = matrix

        if faiss is not None:
            faiss.normalize_L2(matrix)
            dim = matrix.shape[1]
            index = faiss.IndexFlatIP(dim)
            index.add(matrix)
            self.index = index
            self.vector_backend = "faiss"
        else:
            self.index = None
            self.vector_backend = "numpy_cosine"
        return len(self.records)

    def search(
        self,
        question: str,
        top_k: int = 3,
        threshold: Optional[float] = None,
    ) -> List[Dict[str, Any]]:
        if is_out_of_scope_query(question):
            return []
        if self.matrix is None or not self.records:
            return []

        cutoff = self.threshold if threshold is None else threshold
        q_vec = self.model.encode(
            [question.strip()],
            normalize_embeddings=True,
            convert_to_numpy=True,
        ).astype("float32")
        q_norm = np.linalg.norm(q_vec, axis=1, keepdims=True)
        q_norm[q_norm == 0] = 1.0
        q_vec = q_vec / q_norm

        k = min(top_k, len(self.records))
        if self.index is not None and faiss is not None:
            faiss.normalize_L2(q_vec)
            scores_arr, indices_arr = self.index.search(q_vec, k)
            top_scores = scores_arr[0]
            top_indices = indices_arr[0]
        else:
            sims = (self.matrix @ q_vec.T).reshape(-1)
            top_indices = np.argsort(-sims)[:k]
            top_scores = sims[top_indices]

        matches: List[Dict[str, Any]] = []
        for score, idx in zip(top_scores, top_indices):
            if int(idx) < 0 or float(score) < cutoff:
                continue
            rec = dict(self.records[int(idx)])
            rec.pop("embedding", None)
            rec["similarity"] = round(float(score), 4)
            matches.append(rec)
        return matches
