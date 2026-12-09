# Getting Started with HAKI 360 (Developer/Test Guide)

This guide helps another developer run and test the full HAKI 360 project (frontend + backend + DB).

## Prerequisites

- Docker Desktop (recommended for backend/DB/worker)
- Node.js **24.15+** (frontend `package.json` engines require `>=24.15`)
- npm
- Git
- Python 3.11+ (only needed for local backend/dev without Docker)

## 1. Clone and checkout the branch

```bash
git clone https://github.com/siqah/Haki360.git
cd Haki360
git checkout feat/model-integration-foundation
```

> If you are testing from `main`, use `main` instead of the feature branch.

## 2. Environment files

Create local env files from examples:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

### Backend `.env` (important values)
- `DATABASE_URL` (local backend outside Docker)
- `CORS_ORIGINS` should include frontend URL (`http://localhost:3000`)
- `AI_MODE=mock` (default safe mode)
- `AI_EXTRACTION_ENABLED=true`
- `TRIAGE_MODEL_ENABLED=true`
- `TRIAGE_MODEL_SPACE=peterkariuk1/haki360-acc-triage`
- `TRIAGE_MODEL_API_NAME=/triage_stream`
- `MODEL_API_KEY=` (empty; not needed for public HF Space)

### Frontend `frontend/.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Do **not** commit `.env` or `frontend/.env.local`.

## 3. Start backend + DB + worker (Docker, recommended)

Start Docker Desktop, then from repo root:

```bash
docker compose up --build -d postgres backend worker
```

Check services:

```bash
docker compose ps
curl http://localhost:8000/health
```

Expected health response:

```json
{"status":"ok","service":"HAKI 360"}
```

## 4. Seed demo data

```bash
docker compose exec backend python -m app.db.seed.run
```

Expected output includes:

```text
Demo data is ready. Password for every seeded user: Demo1234!
```

## 5. Start frontend

```bash
cd frontend
npm install
npm run dev -- --hostname 0.0.0.0 --port 3000
```

Open: http://localhost:3000

## 6. Login / test accounts

Password for all seeded users: `Demo1234!`

| Email | Role |
|---|---|
| `ada.admin@haki360.co.ke` | admin |
| `sam.supervisor@haki360.co.ke` | supervisor |
| `ivy.investigator@haki360.co.ke` | investigator |
| `noah.investigator@haki360.co.ke` | investigator |
| `ina.intake@haki360.co.ke` | intake_officer |
| `cathy.complainant@haki360.co.ke` | complainant |

## 7. What to test (quick smoke test)

### Public flow
- Open `/` (landing)
- Submit complaint at `/submit`
- Track case at `/track/HAKI-2026-000021`

### Staff flow
- Login at `/login` (e.g. `ada.admin@haki360.co.ke` / `Demo1234!`)
- Cases: `/cases` and open a case
- Intake: `/intake/new`
- ACC Triage: `/triage` (click **Run triage** with sample text)
- Simulator: `/simulator`
- Reports: `/reports`
- Audit: `/audit`
- Users: `/admin/users`
- Modules: `/modules`

## 8. ACC Triage model (current integration)

- Backend connects to public Hugging Face Space: `peterkariuk1/haki360-acc-triage`
- Endpoint used: `/triage_stream` (via `gradio_client`, server-side)
- Frontend screen: `/triage` (staff-only)
- Backend API: `POST /api/v1/triage/analyze`

Notes:
- No HF token/model API key is required for this public Space.
- Triage requires internet access from the backend machine.
- First call may take longer while the Space warms up.
- Output is **advisory only** and must be reviewed by an authorized officer.

See: `docs/haki360model.md` and `docs/HOW_AI_MODELS_ARE_USED.md`.

## 9. Run backend tests (optional)

```bash
cd backend
PYTHONPATH=. python3 -m pytest -q
```

## 10. Troubleshooting

| Issue | Fix |
|---|---|
| Docker not connecting | Start Docker Desktop and retry `docker compose up ...` |
| Frontend can't call backend | Check `frontend/.env.local` has `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1` and backend CORS includes `http://localhost:3000` |
| Login fails | Reseed demo data (`docker compose exec backend python -m app.db.seed.run`) and use `Demo1234!` |
| Triage fails | Ensure backend has internet access and `TRIAGE_MODEL_*` env vars are set; check backend logs |
| Node engine warning/error | Use Node 24.15+ (or a compatible newer version) |
| Port already in use | Stop existing process on 3000/8000/5432 or change port |

## 11. Stop the app

```bash
# stop frontend: Ctrl+C in frontend terminal

# stop backend stack
cd /path/to/Haki360
docker compose down
```
