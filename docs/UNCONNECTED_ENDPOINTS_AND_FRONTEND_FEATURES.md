# Unconnected Endpoints & Frontend Feature Backlog

This document lists backend API endpoints that exist but are **not yet connected** to the frontend, and the frontend features that should be built for them.

**Status snapshot:** 29 / 33 backend endpoints are not connected. The frontend currently covers public landing/submit/track and staff login only (`/cases` is a placeholder).

> Backend source of truth: `backend/app/api/v1/router.py` and `backend/app/modules/*/router.py`.  
> Connected endpoints are documented in `docs/CONNECTED_ENDPOINTS.md`.

## Summary (not connected)

| Module | Unconnected endpoints | Suggested frontend feature |
|---|---:|---|
| Auth | 1 | Session refresh / token lifecycle handling |
| Users | 2 | Admin user management |
| Intake (staff/internal) | 2 | Staff intake + email intake capture |
| Cases | 4 | Case list, case detail, status transition, assignment |
| Parties | 2 | Case parties/persons management |
| Evidence | 2 | Evidence list/upload & document management |
| Tasks | 3 | Case tasks/workplan management |
| Decisions | 1 | Decision/closure workflow |
| Audit | 2 | Audit trail viewer + integrity verification |
| Pulse | 1 | Justice Pulse risk panel |
| Simulator | 1 | Read-only "what-if" simulator |
| Evidence DNA | 3 | AI extraction suggestions + human review |
| Notifications | 2 | Case notifications/dispatch log |
| Reports | 1 | County/reporting dashboard |
| BHADR | 1 | BHADR compliance status (stub) |
| Prosecution | 4 | Prosecution/court file tracking |

---

## 1) Auth (session lifecycle)

### Endpoints
- `POST /api/v1/auth/refresh` — exchange refresh token for a new token pair.

### Feature to build
- **Silent token refresh / session expiry handling** in `frontend/src/lib/auth/*` and `frontend/src/lib/api/client.ts`.
  - On `401` (expired access token), attempt refresh once using stored refresh token.
  - Retry the original request on success; log out/redirect to `/login?next=...` on failure.
  - Add secure token storage strategy (current flow should be reviewed before production).

**Why:** Without this, staff sessions expire abruptly and protected workflows will fail.

---

## 2) Users (admin)

### Endpoints
- `GET /api/v1/users` — list users (paginated).
- `POST /api/v1/users` — create user.

### Feature to build
- **Admin > Users page** (e.g. `/admin/users`).
  - Table: name, email, role, unit, active status.
  - "Create user" form/dialog (role, unit, credentials/profile fields per backend schema).
  - Role-gated access (admin/supervisor as backend permits).

**Why:** Admins need to onboard/manage staff without using Swagger.

---

## 3) Intake (staff/internal channels)

### Endpoints
- `POST /api/v1/intake/staff` — staff-entered complaint intake.
- `POST /api/v1/intake/email` — email/mock-email intake.

### Feature to build
- **Staff Intake page** (e.g. `/intake/new`).
  - Form similar to public intake but staff-authenticated; supports internal metadata.
  - Show created case reference and duplicate warnings (`possible_duplicates`) like public flow.
- **Email intake capture view** (admin/intake tool).
  - Simple form to paste/submit email payload for mock ingestion (useful for demos/integrations).

**Why:** Public intake is connected, but staff/operators need authenticated intake channels.

---

## 4) Cases (core case management)

### Endpoints
- `GET /api/v1/cases` — list cases (paginated/filterable per backend).
- `GET /api/v1/cases/{case_id}` — case detail.
- `POST /api/v1/cases/{case_id}/transition` — change case status.
- `POST /api/v1/cases/{case_id}/assign` — assign investigator/officer.

### Feature to build
- **Cases list page** (replace `/cases` placeholder).
  - Table/cards: reference, title, county, category, status, assignee, last activity.
  - Filters: status, county/category, assignee, search by reference/title.
- **Case detail page** (e.g. `/cases/[id]`).
  - Header with status badge, reference, assignee, key dates.
  - Action: **Transition status** (only valid next states; show errors from backend).
  - Action: **Assign case** (select from users).
  - Tabs/sections for parties, evidence, tasks, decisions, timeline/audit, pulse, notifications, prosecution.

**Why:** This is the main staff workspace; backend case lifecycle is implemented but has no UI.

---

## 5) Parties

### Endpoints
- `GET /api/v1/cases/{case_id}/parties` — list parties.
- `POST /api/v1/cases/{case_id}/parties` — add party.

### Feature to build
- **Case Parties tab/section** on case detail.
  - List parties (name/role/contact/type as defined by schema).
  - "Add party" form/dialog.
  - Validate required fields; display backend validation errors.

**Why:** Investigators need to record complainants/respondents/witnesses linked to a case.

---

## 6) Evidence

### Endpoints
- `GET /api/v1/cases/{case_id}/evidence` — list evidence.
- `POST /api/v1/cases/{case_id}/evidence` — upload/add evidence (multipart/form-data).

### Feature to build
- **Case Evidence tab/section**.
  - Evidence list with filename/type/size/uploader/date and download/view action (as supported).
  - Upload form (file + metadata). Use `FormData` in `apiFetch` (client already supports it).
  - Show upload progress/state and handle max-size/server errors.

**Why:** Evidence capture is central to casework and required before AI extraction.

---

## 7) Tasks

### Endpoints
- `GET /api/v1/cases/{case_id}/tasks` — list tasks.
- `POST /api/v1/cases/{case_id}/tasks` — create task.
- `PATCH /api/v1/tasks/{task_id}` — update task.

### Feature to build
- **Case Tasks tab/section**.
  - Task list with status, due date, assignee, description.
  - Create task form.
  - Inline/status update (complete/reopen/edit due date/assignee as schema allows).
  - Overdue highlighting (aligns with Justice Pulse overdue-task signal).

**Why:** Tasks operationalize investigations and feed Pulse risk signals.

---

## 8) Decisions

### Endpoints
- `POST /api/v1/cases/{case_id}/decisions` — record decision.

### Feature to build
- **Decision/Outcome panel** on case detail.
  - Decision form (outcome, reason/notes, effective fields per schema).
  - Show decision history (if exposed by case detail; otherwise add list endpoint/UI later).
  - Gate by role and case status; confirm irreversible actions.

**Why:** Cases need a formal closure/decision record.

---

## 9) Audit

### Endpoints
- `GET /api/v1/audit/verify` — verify audit chain integrity.
- `GET /api/v1/audit/events` — list audit events.

### Feature to build
- **Audit Trail page/section** (admin/supervisor).
  - Filterable event table (case, actor, action, time).
  - "Verify integrity" action showing chain-valid/invalid result.
  - Link events to case detail where applicable.

**Why:** HAKI 360's accountability model depends on visible, verifiable audit logs.

---

## 10) Justice Pulse

### Endpoints
- `GET /api/v1/pulse/cases/{case_id}` — compute/read risk result.

### Feature to build
- **Justice Pulse panel** on case detail.
  - Display risk score/level and contributing factors (inactivity, unassigned, overdue tasks, missing consent, etc.).
  - Human-readable explanations and timestamps.
  - "Refresh pulse" action (re-fetch).

**Why:** Pulse is a key AI/rules feature; staff need to see risk signals, not just raw API responses.

---

## 11) Simulator

### Endpoints
- `POST /api/v1/simulator/run` — run read-only simulation.

### Feature to build
- **Simulator page** (e.g. `/tools/simulator`).
  - Input controls for scenario parameters (per schema).
  - Results view showing simulated outcome/metrics.
  - Clear "read-only / no data is mutated" messaging.

**Why:** Supports planning and demos of deterministic decision support.

---

## 12) Evidence DNA (AI extraction + human review)

### Endpoints
- `POST /api/v1/cases/{case_id}/evidence/{evidence_id}/extract` — generate extraction suggestions.
- `GET /api/v1/cases/{case_id}/suggestions` — list suggestions for a case.
- `POST /api/v1/suggestions/{suggestion_id}/review` — accept/reject/edit suggestion review.

### Feature to build
- **Evidence DNA panel** within case evidence/detail.
  - "Extract" action on an evidence item.
  - Suggestions list with extracted fields, confidence/citations (as provided), and status.
  - Review UI: accept / reject / edit-then-accept (human decision gate).
  - Show provenance/citation clearly; never auto-apply without review.

**Why:** This is the AI-assisted workflow promised by the product; backend contract exists but no UI.

---

## 13) Notifications

### Endpoints
- `POST /api/v1/cases/{case_id}/notifications` — queue/send notification.
- `GET /api/v1/cases/{case_id}/notifications` — list notifications for case.

### Feature to build
- **Notifications tab/section** on case detail.
  - Notification history (channel, recipient, status, time, message template/content as allowed).
  - "Send notification" form (template/type + recipient/message fields per schema).
  - Show queued/sent/failed states.

**Why:** Keeps complainants/stakeholders informed and gives staff visibility into outbound comms.

---

## 14) Reports

### Endpoints
- `GET /api/v1/reports/counties` — county-level report/aggregation.

### Feature to build
- **Reports dashboard** (e.g. `/reports`).
  - County breakdown chart/table (cases by county/status/category as returned).
  - Filters/date range if API supports; otherwise present current snapshot.
  - Export/print-friendly layout (optional).

**Why:** Supervisors/admins need operational oversight beyond individual cases.

---

## 15) BHADR (stub)

### Endpoints
- `GET /api/v1/bhadr/status` — BHADR module status.

### Feature to build
- **BHADR status card/page** (lightweight).
  - Show module status/detail from API.
  - Label clearly as "stub / not fully implemented" to avoid implying compliance coverage.

**Why:** Makes integration/status visible without blocking on full BHADR implementation.

---

## 16) Prosecution

### Endpoints
- `GET /api/v1/prosecution/status` — module status.
- `GET /api/v1/cases/{case_id}/prosecution` — list prosecution files for case.
- `POST /api/v1/cases/{case_id}/prosecution` — create prosecution file.
- `PATCH /api/v1/prosecution/{file_id}` — update prosecution file.

### Feature to build
- **Prosecution tab/section** on case detail.
  - List filings/charges/hearings/outcomes.
  - Create and update prosecution file records.
  - Status/timeline view for court progress.

**Why:** Backend prosecution tracking is implemented; frontend needs UI for legal follow-through.

---

## Suggested implementation order (frontend)

1. **API client foundations:** typed endpoint functions for all modules, auth refresh handling, error/loading patterns.
2. **Cases core:** cases list + case detail + transition + assign (unblocks most staff work).
3. **Case workspace tabs:** parties, evidence (multipart), tasks, decisions.
4. **Oversight features:** audit log/verify, Pulse panel, reports.
5. **AI workflow:** Evidence DNA extract/review (human-in-the-loop).
6. **Comms & legal follow-up:** notifications, prosecution.
7. **Admin/tools:** users management, staff/email intake, simulator, BHADR status card.

## Implementation notes for frontend developers

- Reuse the existing pattern in `frontend/src/lib/api/client.ts` (`apiFetch` already supports JSON and `FormData`, auth bearer token, and API errors).
- Add endpoint wrappers in `frontend/src/lib/api/endpoints.ts` (or split by module) and types in `frontend/src/lib/api/types.ts` (or generate from OpenAPI).
- For protected pages, reuse `RequireAuth` and role-aware guards based on `/auth/me`.
- Keep the human decision gate for AI: Evidence DNA suggestions must be reviewed before applying.
- Handle backend domain errors (`{error, message}`) with user-friendly messages.
- Do not expose internal-only fields on public pages; only the journey endpoint is public-safe.
