# Connected Frontend Endpoints

This document lists the backend API endpoints currently wired to the frontend.

**Status snapshot:** 37 backend API endpoints are connected to the frontend; 2 are not connected yet (see `docs/UNCONNECTED_ENDPOINTS_AND_FRONTEND_FEATURES.md`).

## Public / auth endpoints (`frontend/src/lib/api/endpoints.ts`)

| Method | Endpoint | Frontend usage |
|---|---|---|
| POST | `/api/v1/auth/login` | Staff login |
| POST | `/api/v1/auth/refresh` | Session refresh |
| GET | `/api/v1/auth/me` | Current user/session hydration |
| POST | `/api/v1/intake/public` | Public complaint submission |
| GET | `/api/v1/journey/{reference}` | Public case tracking |

## Staff workspace endpoints (`frontend/src/lib/api/staff.ts`)

| Module | Method | Endpoint | Frontend usage |
|---|---|---|---|
| Users | GET | `/api/v1/users` | User list / directory selection |
| Users | POST | `/api/v1/users` | Admin create user |
| Intake | POST | `/api/v1/intake/staff` | Staff intake form |
| Intake | POST | `/api/v1/intake/email` | Email intake capture |
| Cases | GET | `/api/v1/cases` | Cases list/filter |
| Cases | GET | `/api/v1/cases/{case_id}` | Case detail |
| Cases | POST | `/api/v1/cases/{case_id}/transition` | Case status transition |
| Cases | POST | `/api/v1/cases/{case_id}/assign` | Case assignment |
| Parties | GET | `/api/v1/cases/{case_id}/parties` | Case parties list |
| Parties | POST | `/api/v1/cases/{case_id}/parties` | Add party |
| Evidence | GET | `/api/v1/cases/{case_id}/evidence` | Evidence list |
| Evidence | POST | `/api/v1/cases/{case_id}/evidence` | Evidence upload (multipart) |
| Tasks | GET | `/api/v1/cases/{case_id}/tasks` | Task list |
| Tasks | POST | `/api/v1/cases/{case_id}/tasks` | Create task |
| Tasks | PATCH | `/api/v1/tasks/{task_id}` | Update task |
| Decisions | POST | `/api/v1/cases/{case_id}/decisions` | Record decision |
| Audit | GET | `/api/v1/audit/events` | Audit ledger |
| Audit | GET | `/api/v1/audit/verify` | Audit chain verification |
| Pulse | GET | `/api/v1/pulse/cases/{case_id}` | Justice Pulse risk score |
| Simulator | POST | `/api/v1/simulator/run` | Read-only workload simulation |
| Evidence DNA | POST | `/api/v1/cases/{case_id}/evidence/{evidence_id}/extract` | Run extraction (sync) |
| Evidence DNA | GET | `/api/v1/cases/{case_id}/suggestions` | List extraction suggestions |
| Evidence DNA | POST | `/api/v1/suggestions/{suggestion_id}/review` | Review suggestion (accept/correct/reject) |
| Notifications | GET | `/api/v1/cases/{case_id}/notifications` | Notification history |
| Notifications | POST | `/api/v1/cases/{case_id}/notifications` | Queue/send notification |
| Reports | GET | `/api/v1/reports/counties` | County report |
| BHADR | GET | `/api/v1/bhadr/status` | BHADR module status |
| Prosecution | GET | `/api/v1/prosecution/status` | Prosecution module status |
| Prosecution | GET | `/api/v1/cases/{case_id}/prosecution` | Prosecution files list |
| Prosecution | POST | `/api/v1/cases/{case_id}/prosecution` | Create prosecution file |
| Prosecution | PATCH | `/api/v1/prosecution/{file_id}` | Update prosecution file |
| Triage (ACC model) | POST | `/api/v1/triage/analyze` | ACC triage advisory screen (`/triage`) |

## Frontend routes using the API

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/submit` | Public complaint submission |
| `/track`, `/track/[reference]` | Public case tracking |
| `/login` | Staff sign-in |
| `/cases`, `/cases/[id]/*` | Staff case workspace |
| `/intake/new` | Staff/email intake |
| `/triage` | ACC triage advisory (HF model via backend) |
| `/simulator` | What-if simulator |
| `/reports` | County reports |
| `/audit` | Audit ledger/verification |
| `/admin/users` | User administration |
| `/modules` | Module status (BHADR/prosecution) |

## Notes

- The ACC triage model is connected through the backend (not directly from frontend). See `docs/haki360model.md` and `docs/HOW_AI_MODELS_ARE_USED.md`.
- Evidence DNA supports accept/correct/reject review in the current UI/API wiring.
- `GET /health` exists for infrastructure health checks (not a frontend product feature endpoint).
