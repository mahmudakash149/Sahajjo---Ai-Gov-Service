# Sahajjo (সাহায্য) — AI-Based Bangladesh Government Service Organizer

**Sahajjo** is a bilingual (**Bangla & English**) civic-tech application that helps citizens of Bangladesh prepare for and complete government services—such as **Birth Registration**, **NID Correction**, **e-Passport**, **Land e-Mutation**, and **Trade License**—with verified checklists, grounded Q&A, automated document OCR readiness checks, and dependency-aware personal action plans.

---

## Key Features

- **Bilingual Authentication & Profile (`FR-01`–`FR-03`, `FR-20`):** Registration with explicit privacy consent, password or 6-digit OTP login, OTP password reset, instant Bangla/English switching, and self-service account/document deletion (`FR-30`).
- **AI Service Triage & Follow-Up Guidance (`FR-04`–`FR-07`, `FR-28`, `FR-29`):** Free-text service identification in Bangla, English, or Banglish with clarifying follow-up questions, verified document/fee/office checklists, cross-service prerequisites, and official payment guidance.
- **Verified Knowledge Base Q&A (`FR-08`–`FR-10`):** Retrieval-Augmented Generation (RAG) powered by local multilingual FAISS vector search and Google Gemini synthesis. Every verified answer cites its **Source Name**, **Official Link**, and **Verification Date**, and strictly returns **"Not Verified"** instead of guessing on unverified or out-of-scope queries.
- **Document Upload, Hybrid OCR & Readiness Report (`FR-11`–`FR-15`):** Uploads (JPG, PNG, WEBP, PDF up to 10 MB) to SeaweedFS S3-compatible storage, bilingual field extraction via PaddleOCR + Tesseract (`ben` + `eng`) + optional Gemini Vision, missing-document checks, and cross-document name/DOB mismatch detection.
- **Personalized Step-by-Step Action Plan (`FR-16`–`FR-19`):** Generates ordered action steps with dependency validation, next-recommended-action highlighting, application reference number tracking, and step reminders.
- **Admin Governance Dashboard (`FR-27`):** Role-protected (`admin`) workspace to manage verified knowledge records, edit checklists/fees/offices, review flagged Q&A feedback, inspect "Not Verified" question trends, and manage user roles/locks—without exposing private citizen uploads.

---

## Architecture & Tech Stack

| Component | Stack | Location |
|---|---|---|
| **Mobile / Web / Desktop Client** | Flutter (Dart `>=3.3.0`), `provider`, `flutter_secure_storage`, `file_picker`, `url_launcher` | `frontend/` |
| **Backend REST API** | Node.js (`>=18`), Express.js, MySQL2, `bcryptjs`, `jsonwebtoken` (HS256), `helmet`, `express-rate-limit`, `multer`, `@aws-sdk/client-s3` | `backend/` |
| **AI Vector RAG Microservice** | Python FastAPI, `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`, FAISS (`IndexFlatIP`) | `ai-service/` |
| **Hybrid OCR Pipeline** | Python PaddleOCR, `tesseract.js` (`ben` + `eng`), `sharp`, optional Gemini Vision (`gemini-3.5-flash-lite`) | `backend/src/services/ocrService.js`, `backend/python-ocr/` |
| **Database & Object Storage** | MySQL 8.0 (`utf8mb4_unicode_ci`) with offline JSON fallback stores; SeaweedFS S3 (`weed.exe`) | `backend/database/`, `storage/` |

---

## Repository Structure

```text
sahajjo-auth/
├── ai-service/               # Python FastAPI + FAISS multilingual RAG microservice
│   ├── main.py               # /health, /ask, /refresh endpoints
│   ├── rag_engine.py         # SentenceTransformer + FAISS IndexFlatIP + out-of-scope guard
│   ├── verified_records.json # Offline fallback knowledge base
│   └── requirements.txt
├── backend/                  # Node.js + Express REST API & OCR pipeline
│   ├── database/             # MySQL 8.0 schemas & seed scripts + JSON fallback stores
│   ├── python-ocr/           # Python PaddleOCR worker (ocr_worker.py)
│   ├── src/
│   │   ├── controllers/      # Route handlers (auth, services, requests, documents, qa, plans, admin)
│   │   ├── middleware/       # JWT authentication & RBAC (requireAuth, requireAdmin)
│   │   ├── routes/           # Express routers (/api/auth, /services, /requests, /documents, /qa, /plans, /admin)
│   │   ├── services/         # Gemini triage, Q&A RAG, OCR, readiness, checklist, plan & S3 services
│   │   ├── utils/            # Out-of-scope / extraterrestrial query guard
│   │   └── validators/       # express-validator request schemas
│   ├── test/                 # Node.js automated test suites, NFR5 RAG eval & NFR6 OCR benchmark
│   └── package.json
├── frontend/                 # Flutter cross-platform application
│   ├── lib/
│   │   ├── l10n/             # Bilingual Bangla/English strings (strings.dart)
│   │   ├── providers/        # AuthProvider & secure token state
│   │   ├── screens/          # Citizen & Admin screens
│   │   ├── services/         # Typed REST client (api_service.dart)
│   │   ├── theme/            # GovTech Material 3 theme (gov_theme.dart)
│   │   └── widgets/          # Reusable UI components (FeeCalculator, OfficeDirectory, etc.)
│   └── pubspec.yaml
└── storage/                  # SeaweedFS S3-compatible object storage (weed.exe, s3.json, start-s3.ps1)
```

---

## Prerequisites

- **Node.js** `>= 18` & **npm**
- **Python** `>= 3.10` & **pip**
- **MySQL** `8.0+`
- **Flutter SDK** (`Dart >= 3.3.0`)

---

## Setup & Installation

### 1. Database (MySQL 8.0+)
Run the schema scripts in order to initialize the `sahajjo` database and seed the service catalog and verified checklists:

```bash
mysql -u root -p < backend/database/schema.sql
mysql -u root -p sahajjo < backend/database/services.sql
mysql -u root -p sahajjo < backend/database/requests_schema.sql
mysql -u root -p sahajjo < backend/database/checklist_schema.sql
mysql -u root -p sahajjo < backend/database/qa_schema.sql
mysql -u root -p sahajjo < backend/database/documents_schema.sql
mysql -u root -p sahajjo < backend/database/plans_schema.sql
```

Create a least-privilege application user:
```bash
mysql -u root -p -e "CREATE USER 'sahajjo_app'@'localhost' IDENTIFIED BY '<your-password>'; GRANT SELECT,INSERT,UPDATE,DELETE ON sahajjo.* TO 'sahajjo_app'@'localhost';"
```

### 2. Object Storage (SeaweedFS S3)
Start the local S3-compatible server for document uploads:
```powershell
cd storage
./start-s3.ps1
```

### 3. AI Microservice (Python FastAPI + FAISS)
```bash
cd ai-service
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 4. Backend API (Node.js + Express)
```bash
cd backend
cp .env.example .env    # Configure DB_PASSWORD, JWT_SECRET, GEMINI_API_KEY, S3_*, OCR_ENGINE
npm install
npm start               # Starts API on http://localhost:4000 (/health)
```

### 5. Flutter App
```bash
cd frontend
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:4000/api   # Android emulator
```
> For a physical device, replace `10.0.2.2` with your machine's LAN IP address.

---

## API Overview

| Module | Base Path | Auth | Key Endpoints |
|---|---|---|---|
| **Health** | `/health` | Public | `GET /health` |
| **Auth** | `/api/auth` | Public / Bearer | `POST /register`, `POST /login`, `POST /otp/send`, `POST /otp/verify`, `POST /reset-password/*`, `GET/PATCH/DELETE /me` |
| **Services** | `/api/services` | Bearer | `GET /` (bilingual catalog, search, guidelines, prerequisites & payment info) |
| **Requests** | `/api/requests` | Bearer | `POST /`, `GET /my`, `POST /:id/follow-up`, `GET /:id/checklist` |
| **Verified Q&A** | `/api/qa` | Bearer | `POST /ask`, `GET /history`, `POST /feedback` |
| **Documents & OCR** | `/api/documents` | Bearer | `POST /presign`, `POST /confirm`, `POST /upload`, `GET /request/:requestId`, `POST /request/:requestId/readiness`, `DELETE /:id`, `DELETE /my/all` |
| **Personal Plans** | `/api/plans` | Bearer | `POST /generate`, `GET /my`, `GET /request/:requestId`, `PATCH /:planId/steps/:stepId`, `PATCH /:planId`, `POST /:planId/complete` |
| **Admin** | `/api/admin` | Bearer + `admin` | `GET/POST/PUT/PATCH /records`, `GET/PATCH /feedback`, `GET/PATCH /users`, `GET/POST/PUT/DELETE /checklists/*`, `GET /unverified-questions` |

---

## Running Tests

Run the backend automated test suite (Node.js built-in test runner):
```bash
cd backend
npm test
```

Run the Flutter widget tests:
```bash
cd frontend
flutter test
```

---

## Security & Privacy

- **Zero Hardcoded Secrets:** Database credentials, `JWT_SECRET`, S3 keys, and `GEMINI_API_KEY` are loaded exclusively via `.env`.
- **Password & Token Security:** Passwords use `bcryptjs` (cost 12, 8–72 chars with upper/lower/digit). Auth routes enforce rate limiting (`express-rate-limit`) and account lockout (5 failed attempts → 15 min). `HS256` JWTs are stored on-device in Android Keystore-backed `FlutterSecureStorage`.
- **SQL Injection & Privacy:** All database queries use parameterized prepared statements (`pool.execute`). Citizens have explicit consent timestamps and self-service deletion for both uploaded documents and full accounts.
