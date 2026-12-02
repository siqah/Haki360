# Getting started with HAKI 360

This repo contains a FastAPI backend, a DB-backed worker, PostgreSQL, optional MinIO, and a reserved Next.js frontend folder.

## Prerequisites

- Docker Desktop (recommended) **or** Python 3.11+
- Node.js 18+ for the frontend
- `make` (optional; the commands are also written out below)
- `curl` for the examples

## 1. Quick start with Docker Compose

From the repo root:

```bash
cp .env.example .env          # optional; Compose supplies its own env vars
make up
# equivalent: docker compose up --build
```

This starts:

| Service | URL / command | Notes |
|---|---|---|
| `postgres` | `localhost:5432` | User `haki`, password `haki`, DB `haki360` |
| `backend` | `http://localhost:8000` | Runs `alembic upgrade head` on startup |
| `worker` | background process | Processes queued jobs |
| `minio` | `http://localhost:9000`, console `:9001` | Optional object storage |

Check that the API is alive:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"HAKI 360"}
```

Open the interactive docs:

```text
http://localhost:8000/docs
```

### Seed the demo data

Compose applies migrations but does **not** seed automatically. Run either:

```bash
# From inside the backend container (uses Compose DATABASE_URL automatically)
docker compose exec backend python -m app.db.seed.run
```

or, if you have a local Python environment installed:

```bash
make seed
# cd backend && python -m app.db.seed.run
```

Expected output:

```text
Demo data is ready. Password for every seeded user: Demo1234!
```

### Demo accounts

| Email | Role | Unit |
|---|---|---|
| `ada.admin@haki360.co.ke` | `admin` | HQ |
| `sam.supervisor@haki360.co.ke` | `supervisor` | HQ |
| `ivy.investigator@haki360.co.ke` | `investigator` | HQ |
| `noah.investigator@haki360.co.ke` | `investigator` | HQ |
| `ina.intake@haki360.co.ke` | `intake_officer` | HQ |
| `cathy.complainant@haki360.co.ke` | `complainant` | — |

Password for all of them: `Demo1234!`

Useful demo data:

- `HAKI-2026-000021` — investigating, assigned to Ivy, last activity 21 days ago (Pulse inactivity alert), contains one internal evidence file.
- `HAKI-2026-000002` — Cathy's own complaint.
- Internal-only note on the demo case: `INTERNAL-ONLY-WITNESS-NOTE`. It is never returned by the public journey endpoint.

### Try the API

```bash
TOKEN=$(curl -s http://localhost:8000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"ivy.investigator@haki360.co.ke","password":"Demo1234!"}' \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')

curl -s http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer $TOKEN"

curl -s http://localhost:8000/api/v1/cases?page_size=10 \
  -H "Authorization: Bearer $TOKEN"

curl -s http://localhost:8000/api/v1/pulse/cases/<case-id> \
  -H "Authorization: Bearer $TOKEN"
```

Public tracker (no token needed):

```bash
curl http://localhost:8000/api/v1/journey/HAKI-2026-000021
```

See [`API.md`](./API.md) for every endpoint.

## 2. Local backend development (without Docker)

Start only PostgreSQL:

```bash
docker compose up -d postgres
```

Create a virtual environment and install dependencies:

```bash
cd backend
python3 -m venv ../.venv
source ../.venv/bin/activate
pip install -e ".[dev]"
```

Configure the environment:

```bash
cd ..
cp .env.example .env
# .env is read by the backend when running locally
```

Apply migrations and seed:

```bash
cd backend
alembic upgrade head
python -m app.db.seed.run
```

Run the API and worker in separate terminals:

```bash
uvicorn app.main:app --reload --port 8000
```

```bash
python -m app.workers.queue
```

## 3. Run the tests

The automated tests use in-memory SQLite and do not need PostgreSQL:

```bash
make test
# or
cd backend && python -m pytest -q
```

Current suite: **36 passing tests** covering auth/RBAC, case lifecycle, state machine, audit chain and tamper detection, Pulse rules, simulator, journey leak prevention, demo script, prosecution, and storage.

## 4. Common Make targets

| Command | What it does |
|---|---|
| `make up` | `docker compose up --build` |
| `make down` | `docker compose down` |
| `make install` | Install backend with dev dependencies |
| `make migrate` | `alembic upgrade head` |
| `make seed` | Reset database to demo state |
| `make test` | Run backend pytest suite |

## 5. Frontend

`frontend/` currently contains only `README.md`; the Next.js app has not been scaffolded.

To add it, from the repository root:

```bash
rm frontend/README.md
npx create-next-app@latest frontend --typescript --app --eslint --use-npm
cd frontend
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

Start the dev server:

```bash
npm run dev
# http://localhost:3000
```

The backend already allows `http://localhost:3000` through CORS. If you use a different port, update `CORS_ORIGINS` and restart the backend.

See [`INTEGRATION.md`](./INTEGRATION.md) for the API client, page map, and AI integration points.

## 6. Optional: switch evidence storage to MinIO

Compose already runs MinIO. To use it instead of local disk, set these on the `backend` and `worker` services in `docker-compose.yml`:

```yaml
STORAGE_BACKEND: minio
MINIO_ENDPOINT: minio:9000
MINIO_ACCESS_KEY: haki
MINIO_SECRET_KEY: haki-secret
MINIO_BUCKET: haki-evidence
MINIO_SECURE: "false"
```

The bucket is created automatically on first use. MinIO console: `http://localhost:9001` (`haki` / `haki-secret`).

For a local backend outside Docker, use `localhost:9000` for `MINIO_ENDPOINT`.

## 7. Troubleshooting

| Symptom | Fix |
|---|---|
| `database did not become ready` on startup | Wait for PostgreSQL, then restart: `docker compose restart backend` |
| Login returns `422` for a demo email | Ensure you seeded with the current code; demo emails use `@haki360.co.ke` |
| `401 Unauthorized` | Token expired; call `POST /auth/refresh` or log in again |
| `403 Forbidden` | Your role cannot perform that action (e.g. investigator running simulator/prosecution create) |
| `404` on a case | Case visibility rules hide it; use a seeded staff account or the complainant linked to the case |
| Browser CORS error | Add your frontend origin to `CORS_ORIGINS`, comma-separated, and restart backend |
| `alembic check` reports drift | Run `cd backend && alembic upgrade head`, then `alembic check` |
| Evidence upload fails with MinIO | Confirm the MinIO service is up and credentials/endpoint match the backend environment |

## 8. Repository layout

```text
haki360/
├── backend/            # FastAPI monolith, migrations, tests, worker
├── frontend/           # Next.js + TypeScript (reserved)
├── docs/
│   ├── API.md              # every endpoint
│   ├── INTEGRATION.md      # frontend + backend + AI architecture
│   └── GETTING_STARTED.md  # this file
├── docker-compose.yml
├── .env.example
└── Makefile
```
