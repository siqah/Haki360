# HAKI 360

HAKI 360 is an access-to-justice case-management platform. It combines a FastAPI backend, PostgreSQL, a DB-backed worker, optional MinIO evidence storage, and a Next.js + MUI frontend. AI is represented by Evidence DNA extraction suggestions and deterministic Justice Pulse risk scoring — both keep a human decision gate.

## Documentation

| Document | Contents |
|---|---|
| [`docs/GETTING_STARTED.md`](docs/GETTING_STARTED.md) | Start the project with Docker or locally, seed demo data, run tests, troubleshoot |
| [`docs/API.md`](docs/API.md) | Every API endpoint, roles, request/response shapes, and error format |
| [`docs/INTEGRATION.md`](docs/INTEGRATION.md) | Frontend + backend + AI architecture, Mermaid diagrams, API client and AI adapter guidance |

## Quick start

### Option A: Docker Compose (Postgres, backend, worker, frontend, MinIO)

From the repository root:

```bash
cp .env.example .env
make up
# equivalent: docker compose up --build
```

In another terminal, seed the demo data:

```bash
docker compose exec backend python -m app.db.seed.run
```

### Option B: Without Docker (SQLite + Next.js dev server)

Needs Python 3.11+ and Node.js 24.15+.

```bash
make dev-install   # once: creates .venv, installs backend and frontend, writes frontend/.env.local
make dev-seed      # resets backend/data/dev.db to the demo data
make dev-api       # terminal 1: API on http://localhost:8000
make dev-web       # terminal 2: app on http://localhost:3000
```

### How the frontend reaches the backend

The browser calls the API directly at `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`, set in `frontend/.env.local` or as a Docker build arg). The backend must list the frontend's origin in `CORS_ORIGINS`; `http://localhost:3000` and `http://127.0.0.1:3000` are allowed by default.

App: <http://localhost:3000>

Check the API:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"HAKI 360"}
```

Open:

- Swagger UI: <http://localhost:8000/docs>
- Public demo tracker: <http://localhost:8000/api/v1/journey/HAKI-2026-000021>
- MinIO console: <http://localhost:9001> (`haki` / `haki-secret`)

Demo staff login:

```text
ada.admin@haki360.co.ke
Demo1234!
```

All seeded accounts and useful demo records are listed in [`docs/GETTING_STARTED.md`](docs/GETTING_STARTED.md).

## Tests

```bash
make test
# or: cd backend && python -m pytest -q
```

The suite currently passes **38 tests** and covers auth/RBAC, case lifecycle, state transitions, audit-chain integrity, Pulse rules, the read-only simulator, public-journey data-leak prevention, the demo script, prosecution, and storage.

## Repository layout

```text
backend/   FastAPI app, Alembic migrations, worker, tests
frontend/  Next.js + TypeScript + MUI app (see frontend/README.md)
docs/      API, integration, and startup guides
```

## Current limits

- Evidence storage supports `local` and `minio`; MinIO creates its bucket on first use.
- External integrations are mock-only (`INTEGRATION_MODE=mock`) until live adapters are implemented.
- AI extraction uses a mock LLM; the stable response contract and citation model are implemented.
- `bhadr` scheduling/compliance is an intentional stub. Prosecution is fully implemented.
- The frontend covers public intake and tracking, staff casework and oversight. See the [connected endpoints](docs/CONNECTED_ENDPOINTS.md) for the page map.

Before any deployment, replace `SECRET_KEY`, database credentials, and MinIO credentials, and set `CORS_ORIGINS` to the real frontend origin.
