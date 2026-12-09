# How HAKI 360 Works

This document explains how the HAKI 360 project is structured and how the main parts work together.

## 1. What HAKI 360 is

HAKI 360 is an access-to-justice case management platform. It helps teams receive complaints, manage cases, track evidence and tasks, record decisions, and give the public a safe way to track case progress.

The platform is made up of:

- **Frontend (Next.js + MUI):** the web interface used by the public and staff.
- **Backend (FastAPI):** the API and business logic.
- **PostgreSQL:** the main database.
- **Worker:** a background process for queued jobs (for example notifications/extraction/pulse jobs).
- **Storage (local/MinIO):** evidence file storage (local by default in development).

## 2. High-level architecture

```text
[Public User / Staff User]
            |
            v
   [Next.js Frontend]
   (http://localhost:3000)
            |
            | HTTP requests (NEXT_PUBLIC_API_URL)
            v
     [FastAPI Backend]
   (http://localhost:8000/api/v1)
      |            | \
      |            |  \--> [Worker / Jobs Queue]
      |            |         (background processing)
      |            |
      v            v
 [PostgreSQL]   [Evidence Storage]
 (cases, users,  (local or MinIO)
  tasks, audit)
```

## 3. Main user flows

### A. Public complaint submission
1. A member of the public opens the frontend submit page.
2. The frontend sends the complaint to `POST /api/v1/intake/public`.
3. The backend validates the data (including consent), creates a case, and checks for possible duplicates.
4. The backend returns a case reference/result.
5. The user can use the reference to track progress.

### B. Public case tracking
1. A user opens the track page and enters a case reference.
2. The frontend calls `GET /api/v1/journey/{reference}`.
3. The backend returns a **public-safe** journey view (milestone/status summary), not internal case details.
4. The frontend displays progress milestones.

### C. Staff login and workspace
1. Staff signs in via `/login`.
2. Frontend calls `POST /api/v1/auth/login` and receives tokens.
3. Frontend calls `GET /api/v1/auth/me` to load the current user/role.
4. Protected pages use role-based access (admin/supervisor/intake/investigator).
5. Staff can work on cases, intake, audit, reports, simulator, users, and triage screens.

### D. Case management (staff)
1. Staff opens the cases list (`GET /api/v1/cases`).
2. Staff opens a case detail view (`GET /api/v1/cases/{case_id}`).
3. Staff can:
   - assign a case (`/assign`)
   - transition status (`/transition`)
   - add parties (`/parties`)
   - upload/list evidence (`/evidence`)
   - create/update tasks (`/tasks`)
   - record decisions (`/decisions`)
   - view notifications, prosecution, pulse, and AI suggestions

## 4. Backend modules (how responsibilities are split)

The backend is organized by modules under `backend/app/modules/`:

- **auth/users:** login, tokens, current user, user administration.
- **intake:** public/staff/email complaint intake and case creation.
- **cases:** case listing, detail, assignment, and status transitions.
- **parties/evidence/tasks/decisions:** core casework records.
- **journey:** public-safe case progress tracking.
- **audit:** audit events and integrity verification.
- **pulse:** deterministic Justice Pulse risk scoring.
- **simulator:** read-only workload/what-if simulation.
- **evidence_dna:** AI extraction suggestions and human review.
- **triage:** ACC triage model integration (advisory).
- **notifications/reports/prosecution/bhadr:** communications, reporting, legal follow-up, module status.

## 5. Data and security model

- **Database:** PostgreSQL stores users, cases, parties, evidence metadata, tasks, decisions, audit events, suggestions, jobs, etc.
- **Authentication:** JWT-based staff authentication (`/auth/login`, `/auth/refresh`, `/auth/me`).
- **Authorization:** role checks protect staff endpoints.
- **Public safety:** public endpoints expose only safe data (for example journey milestone), not internal records.
- **Auditability:** important actions are recorded in audit events (including AI extraction request/review events).

## 6. Background processing

The worker (`python -m app.workers.queue`) polls queued jobs and processes supported job types (for example extraction/notification/pulse). This allows slow or asynchronous work to run outside the request/response cycle.

## 7. Frontend-backend connection

The frontend uses a shared API client:

- `frontend/src/lib/api/client.ts` — base `apiFetch`, auth header, error handling.
- `frontend/src/lib/api/endpoints.ts` — public/auth endpoints.
- `frontend/src/lib/api/staff.ts` — staff workspace endpoints.
- `frontend/src/lib/api/types.ts` — TypeScript types matching backend contracts.

The backend URL is configured by:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

CORS on the backend allows the frontend origin (for local dev: `http://localhost:3000`).

## 8. Local run (development)

Typical local startup:

1. Start Docker Desktop.
2. Start backend services:
   ```bash
   docker compose up --build -d postgres backend worker
   ```
3. Seed demo data (first run):
   ```bash
   docker compose exec backend python -m app.db.seed.run
   ```
4. Start frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Open:
   - Frontend: `http://localhost:3000`
   - API: `http://localhost:8000`
   - Swagger: `http://localhost:8000/docs`

## 9. Current project status (practical)

- Public flow (landing/submit/track) and staff login are implemented.
- Staff workspace screens are connected to backend endpoints (cases, intake, audit, reports, simulator, users, modules, etc.).
- ACC triage advisory endpoint/UI is integrated.
- AI/model integration foundations are in place (contracts, adapter layer, audit/traceability, async job support, config, evaluation baseline).

This gives HAKI 360 a working end-to-end case-management flow with room to safely add real model-powered assistance.
