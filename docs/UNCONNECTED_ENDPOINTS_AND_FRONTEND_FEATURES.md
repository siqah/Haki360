# Unconnected Endpoints & Frontend Feature Backlog

This document lists backend API endpoints that exist but are **not yet connected** to the frontend, plus the small feature work needed to wire them.

**Current status:** 37 connected / 2 not connected (excluding `GET /health`).

> See `docs/CONNECTED_ENDPOINTS.md` for connected endpoints.

## Not connected (current)

| Module | Method | Endpoint | Why it exists | Suggested frontend feature |
|---|---|---|---|---|
| Evidence DNA | POST | `/api/v1/cases/{case_id}/evidence/{evidence_id}/extract/async` | Queues extraction as a background job (worker) and returns job status; useful for slow/real model inference. | In Case > AI/Evidence screen, add an "Run async extraction" option. Show queued/running/done/failed job status (poll or refresh suggestions). Keep existing sync extract as fallback. |
| Triage (ACC model) | POST | `/api/v1/triage/analyze-sections` | Accepts structured sections (`[{source,text}]`) and builds a tagged `submission_stream` server-side. | Enhance `/triage` UI with a "Structured sections" mode (add/remove source+text rows) for evidence files/sections; call `analyze-sections` instead of raw stream. |

## Recently connected (for tester awareness)

These were previously backlog items and are now connected:
- Auth refresh (`/auth/refresh`)
- Users admin (`/users`)
- Staff/email intake (`/intake/staff`, `/intake/email`)
- Cases, parties, evidence, tasks, decisions
- Audit, Pulse, simulator
- Evidence DNA extract/list/review (including reject)
- Notifications, reports, BHADR/prosecution status and prosecution records
- ACC triage analyze (`/triage/analyze`) via new `/triage` screen

## Recommended next small frontend tasks

1. **Wire async Evidence DNA extraction**
   - Add API client method for `POST /cases/{case_id}/evidence/{evidence_id}/extract/async`.
   - Show job status and refresh suggestions when done.
2. **Wire triage analyze-sections**
   - Add API client method for `POST /triage/analyze-sections`.
   - Add multi-source input UI (source + text blocks) to `/triage`.
3. **UX improvements (optional)**
   - Surface model name/version and citation confidence more prominently.
   - Add "copy/share triage report" and case-linking workflow for triage results.

## Notes

- The backend has `GET /health` for service health checks; it is intentionally not a frontend product feature.
- Triage model details are documented in `docs/haki360model.md`.
