# Connected Frontend Endpoints

The frontend connects all 36 versioned operations in the FastAPI OpenAPI schema. Paths below are relative to `/api/v1`.

| Frontend route | Connected API operations |
|---|---|
| `/login` and session provider | `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh` |
| `/submit`, `/track/[reference]` | `POST /intake/public`, `GET /journey/{reference}` |
| `/intake/new` | `POST /intake/staff`, `POST /intake/email`, `GET /users` for account selection |
| `/admin/users` | `GET /users`, `POST /users` |
| `/cases`, `/cases/[id]` | `GET /cases`, `GET /cases/{case_id}`, `POST /cases/{case_id}/assign`, `POST /cases/{case_id}/transition` |
| `/cases/[id]/parties` | `GET` and `POST /cases/{case_id}/parties` |
| `/cases/[id]/evidence` | `GET` and multipart `POST /cases/{case_id}/evidence` |
| `/cases/[id]/tasks` | `GET` and `POST /cases/{case_id}/tasks`, `PATCH /tasks/{task_id}` |
| `/cases/[id]/decisions` | `POST /cases/{case_id}/decisions` |
| `/cases/[id]/risk` and Pulse scores in the case register | `GET /pulse/cases/{case_id}` |
| `/cases/[id]/ai` | `GET /cases/{case_id}/suggestions`, `POST /cases/{case_id}/evidence/{evidence_id}/extract`, `POST /suggestions/{suggestion_id}/review` |
| `/cases/[id]/notifications` | `GET` and `POST /cases/{case_id}/notifications` |
| `/cases/[id]/prosecution` | `GET` and `POST /cases/{case_id}/prosecution`, `PATCH /prosecution/{file_id}` |
| `/simulator` | `POST /simulator/run` |
| `/reports` | `GET /reports/counties` |
| `/audit` | `GET /audit/events`, `GET /audit/verify` |
| `/modules` | `GET /bhadr/status`, `GET /prosecution/status` |

The staff workspace supports the operations exposed by the current API. Evidence DNA uses the mock extractor and supports accepting or correcting the cited value. File download, suggestion rejection, decision history, and BHADR scheduling require additional backend support. The simulator compares open case counts. Notification delivery requires the background worker and uses the mock gateway in demo mode.

See the [API reference](API.md) for payloads, permissions and response fields.
