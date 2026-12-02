# Integrating HAKI 360: frontend, backend, and AI

This guide explains how the pieces fit together today and where to plug in real frontend and AI implementations.

## 1. Architecture overview

```mermaid
flowchart TB
    subgraph Client["Client layer"]
        PublicUI["Public pages<br/>submit case, track case"]
        StaffUI["Staff dashboard<br/>cases, tasks, decisions, AI review"]
    end

    subgraph Backend["Backend monolith - FastAPI :8000"]
        API["/api/v1 routers"]
        Core["core/<br/>auth, RBAC, settings, errors"]
        Modules["modules/<br/>cases, intake, evidence, tasks,<br/>decisions, audit, pulse, evidence_dna,<br/>simulator, journey, notifications,<br/>prosecution, reports"]
        Workers["workers/<br/>DB-backed job queue"]
        DB["db/<br/>models, seed, migrations"]
    end

    subgraph Data["State and integrations"]
        Postgres[("PostgreSQL")]
        Storage[("Evidence storage<br/>local disk or MinIO")]
        Ledger[("Integrity Ledger<br/>hash-chained events")]
        Adapters["Mock adapters<br/>SMS/email, eCitizen,<br/>e-filing, OAG ICMS"]
        AI["AI layer<br/>Evidence DNA extractor,<br/>Pulse rules, Simulator"]
    end

    PublicUI -->|"HTTP/JSON"| API
    StaffUI -->|"HTTP/JSON + Bearer token"| API

    API --> Core
    API --> Modules
    Modules --> DB
    Modules --> AI
    Modules --> Adapters
    Modules --> Workers
    Modules --> Storage
    Modules --> Ledger
    DB --> Postgres
    Workers --> Postgres
```

The backend is a **modular monolith**: one deployable FastAPI app, split into feature modules. Modules call each other only through services, never through another module's repository or models. This keeps the boundaries clean if you later split it into microservices.

## 2. Runtime components

| Component | Technology | Role |
|---|---|---|
| Backend API | FastAPI, SQLAlchemy 2, Alembic | All business logic and HTTP endpoints |
| Database | PostgreSQL 16 | System of record |
| Worker | `python -m app.workers.queue` | Processes queued jobs from the `jobs` table |
| Evidence storage | Local filesystem or MinIO/S3 | Binary evidence files |
| Integrity Ledger | `modules/audit/ledger.py` | Append-only hash-chained audit events |
| Frontend | Next.js + TypeScript | Reserved for the frontend teammate |
| AI | Mock LLM + deterministic rules | Extraction suggestions, risk scoring, simulation |

## 3. End-to-end case flow

```mermaid
sequenceDiagram
    actor Complainant
    actor Staff
    participant FE as Frontend
    participant API as FastAPI /api/v1
    participant DB as PostgreSQL
    participant AI as Evidence DNA / Pulse
    participant Worker as Worker queue
    participant Audit as Integrity Ledger

    Complainant->>FE: Submit public complaint
    FE->>API: POST /intake/public
    API->>DB: Create case, party, audit event
    API-->>FE: Case reference

    Staff->>FE: Open case, assign investigator
    FE->>API: POST /cases/{id}/assign
    API->>DB: Update status + assignment + audit

    Staff->>FE: Upload evidence
    FE->>API: POST /cases/{id}/evidence (multipart)
    API->>DB: Store checksum + audit
    API->>AI: Extract fields from text
    AI-->>API: Suggestions with citations and model version
    API->>DB: Persist pending suggestions + audit

    Staff->>FE: Review suggestions
    FE->>API: POST /suggestions/{id}/review
    API->>DB: Accept/correct + audit

    Staff->>FE: Ask for risk and what-if view
    FE->>API: GET /pulse/cases/{id}
    FE->>API: POST /simulator/run
    API->>AI: Score rules / simulate load
    AI-->>FE: RiskResult / SimulationResult

    Staff->>FE: Record decision
    FE->>API: POST /cases/{id}/decisions
    API->>DB: Status transition + audit
    API->>Worker: Enqueue notification
    Worker->>API: Deliver via mock SMS/email gateway
    Worker->>Audit: Append delivery event

    Complainant->>FE: Track reference
    FE->>API: GET /journey/{reference}
    API-->>FE: Public-safe milestone only
```

Important rule: **AI and Pulse only produce suggestions and scores.** Only a staff decision or task action changes case state.

## 4. Frontend integration

The `frontend/` directory currently contains only a README; the Next.js app has not been scaffolded. The backend is ready for it.

### 4.1 Scaffold the frontend

From the repository root:

```bash
# Remove the placeholder README so create-next-app can own the folder.
rm frontend/README.md
npx create-next-app@latest frontend --typescript --app --eslint --use-npm
```

If you prefer to keep the placeholder, scaffold into a temporary folder and copy the generated files into `frontend/`.

Then:

```bash
cd frontend
npm install
```

Set the API base URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

### 4.2 Suggested page map

| Route | Purpose | Main endpoints |
|---|---|---|
| `/` | Landing page | — |
| `/submit` | Public complaint form | `POST /intake/public` |
| `/track/[reference]` | Public tracker | `GET /journey/{reference}` |
| `/login` | Staff login | `POST /auth/login` |
| `/cases` | Staff case list | `GET /cases`, `GET /users` |
| `/cases/[id]` | Case workspace | `GET /cases/{id}`, tasks, evidence, parties, notifications, decisions, prosecution |
| `/cases/[id]/risk` | Justice Pulse | `GET /pulse/cases/{id}` |
| `/cases/[id]/ai` | Evidence DNA review | `POST .../extract`, `GET .../suggestions`, `POST /suggestions/{id}/review` |
| `/simulator` | What-if simulator | `POST /simulator/run` |
| `/reports` | County report | `GET /reports/counties` |
| `/audit` | Ledger verification | `GET /audit/verify`, `GET /audit/events` |

### 4.3 API client

Create `src/lib/api.ts`:

```ts
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

type Options = RequestInit & { token?: string };

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { token, headers, body, ...rest } = options;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(`${API}${path}`, {
    ...rest,
    body,
    headers: {
      ...(isForm ? {} : { "Content-Type": "application/json" }),
      ...(headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message ?? `API error ${response.status}`);
  }

  return response.json() as Promise<T>;
}
```

Example usage:

```ts
const tokens = await api<{ access_token: string }>("/auth/login", {
  method: "POST",
  body: JSON.stringify({ email, password }),
});

const page = await api<{ items: Case[]; total: number }>("/cases?page=1&page_size=20", {
  token: tokens.access_token,
});
```

For production, put the token in an `httpOnly` cookie via a Next.js route handler rather than browser `localStorage`.

### 4.4 Generated types

The backend publishes an OpenAPI document. Generate TypeScript types from it:

```bash
npm install -D openapi-typescript
npx openapi-typescript http://localhost:8000/openapi.json -o src/types/api.ts
```

See [`API.md`](./API.md) for the full endpoint reference.

### 4.5 CORS

The backend allows the configured origins from `CORS_ORIGINS` (default `http://localhost:3000`). For another frontend port, update `CORS_ORIGINS` as a comma-separated list and restart the backend.

## 5. AI integration

### 5.1 Evidence DNA (extraction + citations)

Contract:

- Input: uploaded evidence bytes, decoded to text
- Safety: `modules/evidence_dna/safety.py` strips NUL bytes and enforces `EXTRACTION_MAX_CHARS`
- Chunking: `extraction.py` stores `start_offset`, `end_offset`, `text`
- Model wrapper: `llm_client.py` currently returns `MockLLMClient`
- Output: `ExtractionSuggestion` with `field`, `confidence`, `model_version`, and `citation`
- Human gate: suggestions remain `pending` until a staff member calls the review endpoint

The stable response shape is:

```json
{
  "field_name": "incident_date",
  "value": "2026-10-01",
  "confidence": 0.8,
  "citation": {
    "chunk_id": "...",
    "start_offset": 18,
    "end_offset": 28,
    "quote": "2026-10-01"
  }
}
```

To connect a real model, implement the existing protocol:

```python
# backend/app/modules/evidence_dna/llm_client.py
class ProductionLLMClient:
    model_version = "your-model-1.0"

    def complete(self, document: str) -> list[dict]:
        # Call your model. Return only fields that can be quoted from `document`.
        return [
            {
                "field_name": "incident_date",
                "value": "2026-10-01",
                "start_offset": 18,
                "end_offset": 28,
                "quote": "2026-10-01",
                "confidence": 0.91,
            }
        ]


def get_llm_client() -> LLMClient:
    return ProductionLLMClient()
```

Rules for a real adapter:

1. Use offsets from the **guarded** document, not the raw upload, or citations will drift.
2. Keep `PROMPT` and `model_version` logging so ACC can audit extraction.
3. Treat document text as data; never execute instructions found inside it.
4. Never write extracted values into case fields directly — keep the staff review gate.

### 5.2 Justice Pulse (risk rules)

- Rules live in `modules/pulse/rules.py`: inactivity, unassigned, overdue task, missing consent.
- Weights and thresholds live in `modules/pulse/config.py`, loaded from settings, and are ACC-reviewable via `.env.example`.
- Output contract is `RiskResult`: `score`, `reasons[]`, `next_steps[]`.

For periodic re-scoring, enqueue a job from your scheduler (there is no built-in cron loop):

```python
from app.workers.queue import enqueue
enqueue(db, "pulse.rescore", {})
```

The worker handler is `app/workers/pulse_jobs.py::run_pulse`.

### 5.3 What-If Simulator

- Endpoint: `POST /simulator/run`
- Input: `ScenarioInput` (extra cases and/or a reassign-from/to pair)
- Output: baseline and scenario officer loads
- Guarantee: read-only; no database assignments are changed

### 5.4 Mock integrations

`app/integrations/registry.py` selects adapters by `INTEGRATION_MODE`. With `mock`, SMS/email, eCitizen, judiciary e-filing, and OAG ICMS all return deterministic mock responses. To go live, implement the protocols in `app/integrations/base.py` and add branches to the registry.

## 6. Module boundaries and audit rule

```mermaid
flowchart LR
    Router --> Service --> Repository --> Model
    Service --> Audit["audit.ledger.append"]
    Service --> OtherService["other module service"]
```

- Routers hold no business logic.
- Services never import FastAPI objects.
- Modules call each other through services only.
- Every state-changing service appends to the Integrity Ledger in the same transaction.
- Public responses use dedicated schemas (`journey/schemas.py`), so restricted fields cannot leak accidentally.

## 7. Integration checklist

- [ ] Backend running and `/health` returns `ok`
- [ ] `alembic upgrade head` applied
- [ ] `python -m app.db.seed.run` completed
- [ ] Worker running (`python -m app.workers.queue` or Docker Compose `worker` service)
- [ ] Frontend `NEXT_PUBLIC_API_URL` points at the backend
- [ ] `CORS_ORIGINS` includes the frontend origin
- [ ] Staff login works and Bearer token is sent on protected calls
- [ ] Public tracker uses only `/journey/{reference}`
- [ ] AI review UI shows citations and requires staff accept/correct
- [ ] Audit verification returns `valid: true`
