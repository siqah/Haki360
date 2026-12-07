# HAKI 360

HAKI 360 is an access-to-justice case-management platform. It combines a FastAPI backend, PostgreSQL, a DB-backed worker, optional MinIO evidence storage, and a Next.js + MUI frontend. AI is represented by Evidence DNA extraction suggestions and deterministic Justice Pulse risk scoring — both keep a human decision gate.

## Documentation

| Document | Contents |
|---|---|
| [`docs/GETTING_STARTED.md`](docs/GETTING_STARTED.md) | Start the project with Docker or locally, seed demo data, run tests, troubleshoot |
| [`docs/API.md`](docs/API.md) | Every API endpoint, roles, request/response shapes, and error format |
| [`docs/INTEGRATION.md`](docs/INTEGRATION.md) | Frontend + backend + AI architecture, Mermaid diagrams, API client and AI adapter guidance |

## Quick start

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

Start the frontend (Node.js 24.15+):

```bash
cd frontend && cp .env.example .env.local && npm install && npm run dev
# http://localhost:3000
```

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

The suite currently passes **36 tests** and covers auth/RBAC, case lifecycle, state transitions, audit-chain integrity, Pulse rules, the read-only simulator, public-journey data-leak prevention, the demo script, prosecution, and storage.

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
- The frontend covers the public pages (landing, submit, track) and staff login so far; see [`STATUS.md`](STATUS.md) for progress.

Before any deployment, replace `SECRET_KEY`, database credentials, and MinIO credentials, and set `CORS_ORIGINS` to the real frontend origin.
