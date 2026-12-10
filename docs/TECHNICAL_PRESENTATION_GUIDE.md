# HAKI 360 — Technical Presentation Guide

This guide is a simple technical explanation of HAKI 360 for presentation/demo purposes.

## 1. One-line summary (easy opening)

**HAKI 360** is a web-based access-to-justice case management platform that helps teams receive complaints, manage cases, track progress, and use AI-assisted triage/extraction with human review.

## 2. Problem we are solving

- Complaints are hard to track manually.
- Case handling can be slow and inconsistent.
- Evidence review takes time.
- Citizens need a safe way to track case progress.
- Supervisors need visibility into delays, risks, and accountability.

## 3. Our solution

HAKI 360 provides:
- A **public portal** for complaint submission and case tracking.
- A **staff workspace** for case management.
- A **backend API** with role-based access and audit logging.
- **AI decision support** (ACC triage + Evidence DNA suggestions) with human review.
- **Justice Pulse** risk scoring to highlight cases that need attention.

## 4. Tech stack (what we used)

| Layer | Technology | Role |
|---|---|---|
| Frontend | Next.js (React) + TypeScript + MUI | Web UI for public and staff users |
| Backend | FastAPI (Python) | REST API, business logic, validation, auth |
| Database | PostgreSQL | Stores users, cases, evidence metadata, tasks, audit, etc. |
| Worker | Python worker (DB-backed queue) | Background jobs (async processing) |
| Storage | Local / MinIO (configurable) | Evidence file storage |
| AI Model (Triage) | Hugging Face Gradio Space (`peterkariuk1/haki360-acc-triage`) via `gradio_client` | Advisory complaint triage/classification |
| Auth | JWT tokens | Secure staff login/session |
| Docs/Testing | Swagger/OpenAPI, Pytest | API docs and automated tests |

## 5. System architecture (how it works)

```text
Public/Staff User
      |
      v
Next.js Frontend (localhost:3000)
      |
      | REST API calls (JWT for staff)
      v
FastAPI Backend (localhost:8000/api/v1)
      |         |            |
      |         |            +--> Hugging Face Triage Model (server-side call)
      |         |
      |         +--> Worker/Queue (background jobs)
      |
      +--> PostgreSQL (data)
      +--> Evidence Storage (local/MinIO)
```

**Key point:** The frontend does **not** call the AI model directly. The backend calls the model, validates responses, and applies permissions/audit.

## 6. Main modules (technical breakdown)

### Frontend (UI)
- Public pages: landing, complaint submission, case tracking
- Staff pages: login, cases, intake, triage, simulator, reports, audit, users, modules
- API layer: shared `apiFetch` client + typed endpoint functions

### Backend (API)
- `auth/users`: authentication and role management
- `intake`: public/staff/email complaint intake
- `cases`: case list/detail/assignment/status transitions
- `parties/evidence/tasks/decisions`: case operations
- `journey`: public-safe tracking view
- `audit`: audit events + integrity verification
- `pulse`: rule-based risk scoring
- `simulator`: read-only workload simulation
- `evidence_dna`: extraction suggestions + human review
- `triage`: ACC model integration endpoint
- `notifications/prosecution/reports/bhadr`: support modules

## 7. Core data flow (example: complaint to case)

1. User submits complaint on frontend.
2. Frontend sends request to backend (`/intake/public`).
3. Backend validates input (including consent).
4. Backend creates case record in PostgreSQL.
5. Backend checks possible duplicates.
6. Backend returns case reference.
7. Public user tracks case using reference (`/journey/{reference}`).

## 8. AI/model integration (technical)

### A. ACC Triage model (connected)
- **Input:** complaint/evidence text (`submission_stream`)
- **Backend endpoint:** `POST /api/v1/triage/analyze`
- **Model call:** backend adapter uses `gradio_client` to call HF Space `/triage_stream`
- **Output:** category, triage level, recommended action, confidence, reasons, missing info flags, evidence/legal citations
- **UI:** `/triage` staff screen shows advisory result

**Why this is useful:** speeds up triage and highlights missing information and supporting citations.

### B. Evidence DNA (foundation + workflow)
- Extracts structured suggestions from evidence (mock/adapter-based now, pluggable for real model)
- Stores suggestions with metadata (model name/version, status, warnings/errors)
- Staff can accept/correct/reject (human decision gate)
- Audit events track request/failure/review

### C. Justice Pulse (rule-based)
- Calculates case risk score from rules (e.g., inactivity, overdue tasks, unassigned, missing consent)
- Helps supervisors prioritize cases

## 9. Security and trust (important technical points)

- **JWT authentication** for staff users
- **Role-based access control (RBAC)** for protected actions
- **Public-safe responses** for journey tracking (no internal sensitive details)
- **Audit trail** for accountability and traceability
- **AI is advisory only** (human review required)
- **Model secrets/config stay in backend** (not exposed to frontend)

## 10. Demo flow (recommended for presentation)

1. **Login** as staff (`ada.admin@haki360.co.ke` / `Demo1234!`)
2. Open **Cases** and show case management workspace
3. Open **ACC Triage** (`/triage`) and run the sample text
4. Explain the result: category, urgency, recommended action, reasons, citations, missing flags
5. Open **Audit** page to show accountability/traceability
6. Show **Public tracking** (`/track/HAKI-2026-000021`) to show citizen-facing transparency

## 11. How to run (short version)

```bash
docker compose up --build -d postgres backend worker
docker compose exec backend python -m app.db.seed.run
cd frontend && npm install && npm run dev
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- Swagger docs: `http://localhost:8000/docs`

## 12. Closing statement (for presenter)

HAKI 360 combines case management, transparency, and responsible AI. The technical design separates frontend, backend, database, and model integration so the system is secure, auditable, and easy to extend with real AI models in production.