# HAKI 360 API reference

All endpoints are mounted under `/api/v1` unless stated otherwise.

- **Base URL (local):** `http://localhost:8000/api/v1`
- **Health check:** `GET http://localhost:8000/health`
- **Swagger UI:** `http://localhost:8000/docs`
- **OpenAPI JSON:** `http://localhost:8000/openapi.json`
- **Content type:** `application/json` except evidence upload, which is `multipart/form-data`.

## Authentication

Most endpoints require:

```http
Authorization: Bearer <access_token>
```

Public endpoints (no token): `/health`, `/auth/login`, `/auth/refresh`, `/intake/public`, `/journey/{reference}`, `/bhadr/status`, `/prosecution/status`.

Roles: `admin`, `supervisor`, `investigator`, `intake_officer`, `complainant`. `admin` is allowed everywhere; `require_roles(...)` allows the named roles plus `admin`.

Access tokens are short-lived (`ACCESS_TOKEN_EXPIRE_MINUTES`, default 60) and refresh tokens are long-lived (`REFRESH_TOKEN_EXPIRE_DAYS`, default 7).

## Errors

Domain errors return:

```json
{ "error": "not_found", "message": "Case not found" }
```

| Status | Code | Meaning |
|---|---|---|
| 400 | `domain_error` | Validation/business rule failed |
| 401 | `unauthorized` | Missing, invalid, or expired token |
| 403 | `forbidden` | Role or case access denied |
| 404 | `not_found` | Resource missing or hidden from caller |
| 409 | `conflict` | Invalid state transition or duplicate user |
| 422 | FastAPI validation | Malformed request body/query parameters |

Pagination responses use:

```json
{ "items": [], "total": 0, "page": 1, "page_size": 20 }
```

---

## Health and auth

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/health` | Public | — | `{"status":"ok","service":"HAKI 360"}` |
| POST | `/auth/login` | Public | `LoginRequest` | `TokenPair` |
| POST | `/auth/refresh` | Public | `RefreshRequest` | `TokenPair` |
| GET | `/auth/me` | Any authenticated user | — | `{"user": UserRead}` |

`LoginRequest`: `email` (valid email), `password` (min 1).

`RefreshRequest`: `refresh_token` (string).

`TokenPair`:

```json
{
  "access_token": "...",
  "refresh_token": "...",
  "token_type": "bearer"
}
```

---

## Users

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/users` | `supervisor`, `intake_officer`, `investigator`, `admin` | Query: `page`, `page_size` | `Page[UserRead]` |
| POST | `/users` | `admin` only | `UserCreate` | `UserRead` (201) |

`UserCreate`:

```json
{
  "email": "new.user@haki360.co.ke",
  "full_name": "New User",
  "password": "at-least-8-chars",
  "role_name": "investigator",
  "unit_code": "HQ"
}
```

`role_name` must be one of the seeded roles: `admin`, `supervisor`, `investigator`, `intake_officer`, `complainant`. `unit_code` is optional (`HQ`, `MSA`).

`UserRead`: `id`, `email`, `full_name`, `role`, `unit_code`, `is_active`.

---

## Intake

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| POST | `/intake/public` | Public | `PublicIntake` | `IntakeResult` (201) |
| POST | `/intake/staff` | Staff | `StaffIntake` | `IntakeResult` (201) |
| POST | `/intake/email` | Staff | `EmailIntake` | `IntakeResult` (201) |

`PublicIntake`:

```json
{
  "title": "Unpaid wages at a depot",
  "summary": "Workers say wages stopped in October.",
  "county": "Kisumu",
  "category": "labour",
  "complainant_name": "Peter Otieno",
  "complainant_contact": "peter@example.com",
  "consent_given": true
}
```

Consent is mandatory for public intake. `StaffIntake` adds `public_summary`, `respondent_name`, and `complainant_user_id`. The staff form asks for consent and a summary suitable for public tracking. Email intake uses a generic tracking summary and records consent as outstanding.

`EmailIntake` simulates email-to-case:

```json
{
  "sender": "someone@example.com",
  "subject": "Bribery at office",
  "body": "A bribe was requested.",
  "county": "Nairobi",
  "category": "general",
  "received_at": null
}
```

`IntakeResult`:

```json
{
  "case": { "id": "...", "reference": "HAKI-2026-000022", "status": "submitted" },
  "possible_duplicates": ["HAKI-2026-000012"]
}
```

Duplicate screening uses title/county/category and complainant contact. Possible duplicates are reported, not blocked.

---

## Cases

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/cases` | Any authenticated user | Query: `page`, `page_size`, `search`, `status`, `county`, `category`, `assignee_id` | `Page[CaseView]` |
| GET | `/cases/{case_id}` | Caller with case access | — | `CaseView` |
| POST | `/cases/{case_id}/assign` | Staff | `{"assignee_id":"<user-id>"}` | `CaseView` |
| POST | `/cases/{case_id}/transition` | Staff | `TransitionRequest` | `CaseView` |

Case visibility:

- `admin`, `intake_officer`: all cases
- `supervisor`: own unit or assigned cases
- `investigator`: assigned cases or own unit
- `complainant`: only cases where they are a linked party

Filters apply to cases visible to the caller before pagination. `search` matches a reference or title, and `category` matches a category substring. Both are case-insensitive. Staff can filter by `assignee_id` using a user ID or `unassigned`.

`CaseView` key fields: `id`, `reference`, `title`, `public_summary`, `status`, `county`, `category`, `source`, `opened_at`, `last_activity_at`, `parties`.

Staff-only fields: `summary`, `internal_notes`, `assignee_id`, `possible_duplicate_of_id`. These are omitted (`response_model_exclude_none`) for non-staff callers. Party `contact` is staff-only; anonymous parties appear as `Anonymous`.

`TransitionRequest`:

```json
{ "status": "investigating", "note": "Site visit booked" }
```

Allowed transitions:

```text
draft       → submitted
submitted   → screening | rejected
screening   → assigned | rejected
assigned    → investigating | screening
investigating → pending_decision | assigned
pending_decision → closed | investigating
closed      → (none)
rejected    → (none)
```

Illegal transitions return `409 conflict`. Assignment from `submitted` automatically moves through `screening` to `assigned`.

---

## Parties

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/cases/{case_id}/parties` | Caller with case access | — | `list[PartyRead]` |
| POST | `/cases/{case_id}/parties` | Staff | `PartyCreate` | `PartyRead` (201) |

`PartyCreate`:

```json
{
  "role": "complainant",
  "full_name": "Amina Kariuki",
  "contact": "amina@example.com",
  "consent_given": true,
  "is_anonymous": false,
  "user_id": null
}
```

`role` is `complainant` or `respondent`.

---

## Evidence

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/cases/{case_id}/evidence` | Caller with case access | — | `list[EvidenceRead]` |
| POST | `/cases/{case_id}/evidence` | Staff | `multipart/form-data` | `EvidenceRead` (201) |

Upload fields:

- `upload`: file, required
- `access_class`: `public`, `internal`, or `restricted` (default `internal`)

Allowed extensions: `.pdf`, `.png`, `.jpg`, `.jpeg`, `.txt`, `.docx`. Maximum size comes from `MAX_UPLOAD_BYTES` (default 10 MB). A mock malware scan rejects the EICAR test string.

`EvidenceRead`: `id`, `case_id`, `filename`, `content_type`, `size_bytes`, `checksum_sha256`, `access_class`, `validation_status`, `created_at`.

Non-staff callers only see `access_class = public` evidence.

Storage backend is selected by `STORAGE_BACKEND=local|minio`. MinIO buckets are created automatically.

---

## Tasks

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/cases/{case_id}/tasks` | Staff | — | `list[TaskRead]` |
| POST | `/cases/{case_id}/tasks` | Staff | `TaskCreate` | `TaskRead` (201) |
| PATCH | `/tasks/{task_id}` | Staff | `TaskUpdate` | `TaskRead` |

`TaskCreate`: `title`, optional `assignee_id`, optional `due_at`.

`TaskUpdate`:

```json
{
  "status": "blocked",
  "blocker_note": "Waiting for county records",
  "due_at": "2026-12-20T09:00:00Z"
}
```

`status`: `open`, `blocked`, `done`. Setting `blocker_note` without a status automatically sets status to `blocked`.

---

## Decisions

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| POST | `/cases/{case_id}/decisions` | Staff | `DecisionCreate` | `DecisionRead` (201) |

`DecisionCreate`:

```json
{
  "decision_type": "approve_close",
  "rationale": "Records support closure.",
  "resulting_status": "closed",
  "approve": true
}
```

`approve: true` requires `admin` or `supervisor`. If `resulting_status` is supplied on an approved decision, the case status is changed through the state machine. Pulse and AI suggestions never trigger this endpoint — it is the human gate.

---

## Evidence DNA (AI extraction)

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| POST | `/cases/{case_id}/evidence/{evidence_id}/extract` | Staff | — | `list[ExtractionSuggestion]` (201) |
| GET | `/cases/{case_id}/suggestions` | Staff | — | `list[ExtractionSuggestion]` |
| POST | `/suggestions/{suggestion_id}/review` | Staff | `ReviewSuggestion` | `ExtractionSuggestion` |

`ExtractionSuggestion`:

```json
{
  "id": "...",
  "case_id": "...",
  "evidence_id": "...",
  "status": "pending",
  "model_version": "mock-evidence-dna-0.1",
  "field": {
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
}
```

`ReviewSuggestion`:

```json
{ "action": "accept" }
```

or:

```json
{ "action": "correct", "value": "2026-10-02" }
```

Accepted status is `accepted`; corrected status is `corrected`. AI never changes case data directly.

---

## Justice Pulse

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/pulse/cases/{case_id}` | Staff | — | `RiskResult` |

`RiskResult`:

```json
{
  "score": 30,
  "reasons": [
    {
      "rule": "inactivity",
      "weight": 30,
      "detail": "No activity for 21 days",
      "fields": ["last_activity_at"]
    }
  ],
  "next_steps": ["Contact the assignee and record an update, or reassign the case."]
}
```

Rules: `inactivity`, `unassigned`, `overdue_task`, `missing_consent`. Weights and thresholds come from `pulse/config.py` and environment settings.

---

## What-If Simulator

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| POST | `/simulator/run` | `supervisor`, `admin` | `ScenarioInput` | `SimulationResult` |

`ScenarioInput`:

```json
{
  "extra_cases": 3,
  "reassign_from_id": "<officer-id>",
  "reassign_to_id": "<officer-id>",
  "reassign_count": 1
}
```

`SimulationResult` contains `baseline` and `scenario` arrays of `OfficerLoad` (`officer_id`, `name`, `open_cases`) plus a read-only note. The endpoint never changes database assignments.

---

## Justice Journey (public tracker)

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/journey/{reference}` | Public | — | `PublicJourney` |

`PublicJourney` contains only safe fields:

```json
{
  "reference": "HAKI-2026-000021",
  "milestone": "in_progress",
  "milestone_label": "In progress",
  "public_summary": "A land complaint is being reviewed.",
  "county": "Nairobi",
  "updated_at": "2026-11-11T06:15:46.328399"
}
```

Unknown references return `404` with a generic message. `internal_notes`, `summary`, `assignee_id`, party names, and contacts are never returned.

---

## Notifications

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| POST | `/cases/{case_id}/notifications` | Staff | `NotificationCreate` | `NotificationRead` (201) |
| GET | `/cases/{case_id}/notifications` | Staff with case access | — | `list[NotificationRead]` |

`NotificationCreate`:

```json
{
  "template": "case_update",
  "channel": "email",
  "recipient": "amina@example.com",
  "context": { "milestone": "in_progress" }
}
```

Templates: `case_received`, `case_update`. Queueing writes a `notification.deliver` job; the worker sends it through the mock SMS/email gateway.

---

## Prosecution

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/prosecution/status` | Public | — | Module status |
| GET | `/cases/{case_id}/prosecution` | Staff | — | `list[ProsecutionFileRead]` |
| POST | `/cases/{case_id}/prosecution` | `supervisor`, `investigator`, `admin` | `ProsecutionFileCreate` | `ProsecutionFileRead` (201) |
| PATCH | `/prosecution/{file_id}` | `supervisor`, `investigator`, `admin` | `ProsecutionFileUpdate` | `ProsecutionFileRead` |

`ProsecutionFileCreate`:

```json
{
  "charge": "Land fraud",
  "court": "Nairobi Magistrates Court",
  "file_number": "CR-2026-001",
  "prosecutor_id": null,
  "filed_at": null,
  "next_hearing_at": "2026-12-15T09:00:00Z",
  "notes": "Bundle prepared."
}
```

`ProsecutionFileUpdate` accepts any subset of the create fields plus `status`: `prepared`, `filed`, `hearing`, `concluded`, `withdrawn`. Moving to `filed` sets `filed_at` automatically if absent.

---

## Audit Integrity Ledger

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/audit/verify` | Staff | — | `{"valid":true,"checked":42,"broken_at":null}` |
| GET | `/audit/events` | Staff | Query: `limit` (max 200) | `list[AuditEvent]` |

`AuditEvent` includes `id`, `event_id`, `actor_id`, `action`, `entity_type`, `entity_id`, `case_id`, `previous_hash`, `event_hash` and `created_at`. The response includes a `case_id` when an event in the returned window identifies the related case. Every state-changing service appends an event in the same transaction.

---

## Reports and stubs

| Method | Endpoint | Access | Request | Response |
|---|---|---|---|---|
| GET | `/reports/counties` | `supervisor`, `admin` | — | `list[{"county","status","count"}]` |
| GET | `/bhadr/status` | Public | — | Stub status (`ready: false`) |

`bhadr` scheduling/compliance is intentionally a stub. `prosecution` is fully implemented.
