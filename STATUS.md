# HAKI 360 — Project Status

> Living document. Update it whenever a task starts, finishes, or gets blocked.
> Priorities, demo script and pitch plan: [`docs/HACKATHON_PLAN.md`](docs/HACKATHON_PLAN.md).
> Last updated: 2026-12-06

## Team & ownership

| Area | Owner | Status |
|---|---|---|
| Backend (FastAPI, DB, worker, tests, docs) | @siqah | ✅ MVP complete |
| Frontend (Next.js + TypeScript + MUI) | @MuthamaFrancs | 🟡 In progress: public pages and login done |
| AI (real LLM for Evidence DNA) | _unassigned_ | ⚪ Mock only |
| Demo / pitch deck | _unassigned_ | ⚪ Not started |

Legend: ✅ done · 🟡 in progress · ⚪ not started · 🔴 blocked

---

## 1. What has been done (backend, commit `0f8bb16`)

| Module | What it does | Status |
|---|---|---|
| Auth & RBAC | JWT login/refresh; roles `admin`, `supervisor`, `investigator`, `intake_officer`, `complainant` | ✅ |
| Users | List users, admin creates users | ✅ |
| Intake | Public, staff and email-to-case intake with duplicate detection | ✅ |
| Cases | List/detail, assign, state machine (`submitted → screening → assigned → investigating → pending_decision → closed/rejected`) | ✅ |
| Parties | Add or list parties on a case | ✅ |
| Evidence | Upload with checksum; local or MinIO storage | ✅ |
| Tasks | Create and update tasks per case | ✅ |
| Decisions | Record decisions, which move the case's status | ✅ |
| Audit / Integrity Ledger | Hash-chained events plus a verification endpoint | ✅ |
| Justice Pulse | Rule-based risk score (inactivity, unassigned, overdue, consent) | ✅ |
| Evidence DNA | AI extraction suggestions with citations and a human review gate | ✅ (mock LLM) |
| What-If Simulator | Read-only workload simulation (supervisor/admin) | ✅ |
| Justice Journey | Public case tracker by reference that never shows internal data | ✅ |
| Notifications | Queued SMS/email through mock gateways | ✅ (mock) |
| Prosecution | Prosecution workflow | ✅ |
| Reports | County report | ✅ |
| BHADR | Scheduling and compliance | ⚪ Intentional stub |
| Integrations | eCitizen, Judiciary e-filing, OAG ICMS | ✅ (mock only) |
| Infra | Docker Compose (Postgres, backend, worker, MinIO), Alembic, seed data | ✅ |
| Tests | 36 passing tests | ✅ |
| Docs | `docs/GETTING_STARTED.md`, `docs/API.md`, `docs/INTEGRATION.md` | ✅ |

## 2. What is not done yet

- **Most of the frontend.** The public pages and staff login are done. Next come the staff case list and case workspace, then the AI pages (Pulse, Evidence DNA, simulator, audit).
- Real LLM adapter for Evidence DNA (it currently uses `MockLLMClient`).
- Live integrations (everything runs with `INTEGRATION_MODE=mock`).
- BHADR module (a stub, outside the MVP).
- Deployment: no hosted URL yet, and secrets and CORS still need production values.
- Pitch deck and demo script for judges.

---

## 3. Frontend plan (owner: @MuthamaFrancs)

Priorities: **P0** is needed for the demo, **P1** makes the demo stronger, and **P2** is optional.

### Phase 0 — Setup (P0)
- [x] Scaffold Next.js 16 + TS in `frontend/`
- [x] Add `.env.example` with `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1`
- [x] Add the `src/lib/api/` fetch wrapper with typed errors and endpoints
- [ ] Generate types from OpenAPI (types are currently hand-written in `src/lib/api/types.ts`)
- [x] UI kit: MUI 9, with a light brand theme and a responsive header and footer (staff sidebar comes with Phase 2)
- [x] Vitest + React Testing Library setup (48 tests passing)
- [ ] Add the frontend service to `docker-compose.yml`

### Phase 1 — Public side (P0)
- [x] `/`: landing page explaining HAKI 360
- [x] `/submit`: public complaint form, consent checkbox required → `POST /intake/public`, show the returned reference
- [x] `/track` and `/track/[reference]`: public tracker → `GET /journey/{reference}` (renders **only** the fields it returns)

### Phase 2 — Staff core (P0)
- [x] `/login`: login, session storage, logout, safe `?next=` redirect
- [ ] Refresh the token on a 401 response
- [x] Route guard (`RequireAuth`)
- [ ] Role-aware navigation
- [ ] `/cases`: paginated case list with status badges → `GET /cases`
- [ ] `/cases/[id]`: case workspace with tabs for overview, parties, evidence (upload), tasks, decisions
- [ ] Assign investigator → `POST /cases/{id}/assign`
- [ ] Status transitions → `POST /cases/{id}/transition` (show only the allowed next states)

### Phase 3 — AI and differentiators (P1, these win the demo)
- [ ] `/cases/[id]/risk`: Justice Pulse score gauge, reasons and next steps
- [ ] `/cases/[id]/ai`: Evidence DNA suggestions with highlighted citation quotes and accept/correct buttons
- [ ] `/simulator`: what-if workload chart (before and after)
- [ ] `/audit`: ledger verification with a "chain valid ✅" badge and an event timeline

### Phase 4 — Polish (P1/P2)
- [ ] `/reports`: county report chart
- [ ] Loading, empty and error states, plus toast notifications
- [ ] Mobile-responsive public pages (complainants will use phones)
- [ ] Swahili/English toggle on public pages (P2)
- [ ] Accessibility pass: labels, contrast, keyboard navigation (P2)

---

## 4. Demo path (what judges should see, about 5 minutes)

1. A complainant submits a complaint on `/submit` and gets a reference.
2. The complainant tracks it on `/track/HAKI-2026-000021` and sees only public-safe information.
3. Staff log in as `sam.supervisor@haki360.co.ke` (password `Demo1234!`) and assign the case.
4. The investigator uploads evidence. Evidence DNA suggests fields with citations, and the investigator accepts them.
5. Justice Pulse flags the inactive case, with reasons.
6. The simulator shows the workload after reassigning the case.
7. Audit verification shows the tamper-proof ledger is valid.

---

## 5. Team workflow

- **Never commit straight to `main`.** Create a branch for each feature, e.g. `feat/frontend-scaffold` or `feat/case-workspace`.
- Open a pull request into `main` for each feature, even small ones, so that each contribution is reviewed and recorded.
- Commit messages: `feat(frontend): add public tracker page`, `fix(frontend): ...`.
- Keep commits small and frequent. They show progress and are easy to review.
- Update this file in the same PR when you finish a task: tick the box and change the status.
- Use GitHub Issues or a Project board for each unchecked item above, and link PRs with `Closes #12`.

## 6. Blockers / decisions log

| Date | Item | Decision / Status |
|---|---|---|
| 2026-12-02 | Backend MVP committed | ✅ |
| 2026-12-06 | Frontend stack | Next.js 16 App Router + TypeScript + MUI 9, light theme (navy `#242C3B`, tan `#B59C73`, ivory `#F5F5EF`), Vitest |
| 2026-12-06 | Token storage | `sessionStorage` for the hackathon; move to httpOnly cookies before production |
| 2026-12-06 | Timestamps | The backend returns UTC timestamps without a timezone; the frontend treats them as UTC and displays them in EAT |
| — | Hosting for demo | _TBD (e.g. Vercel for the frontend, Render or Railway for the backend)_ |
