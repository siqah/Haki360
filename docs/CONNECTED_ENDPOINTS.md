# Connected Frontend Endpoints

This document lists the backend API endpoints that are currently wired into the Next.js frontend (`frontend/src/lib/api/endpoints.ts`).

**Status snapshot:** 4 / 33 backend endpoints are connected.

## Connected endpoints

| # | Method | Endpoint | Frontend API function | Used by (UI) | Purpose |
|---|---|---|---|---|---|
| 1 | `POST` | `/api/v1/auth/login` | `login(email, password)` | `frontend/src/components/auth/LoginForm.tsx` (via auth flow) | Staff sign-in; returns access/refresh token pair. |
| 2 | `GET` | `/api/v1/auth/me` | `getCurrentUser(token)` | `frontend/src/lib/auth/AuthProvider.tsx` | Loads the authenticated staff user/profile for the session. |
| 3 | `POST` | `/api/v1/intake/public` | `submitPublicComplaint(payload)` | `frontend/src/components/intake/ComplaintForm.tsx` | Public complaint submission; returns case reference/result. |
| 4 | `GET` | `/api/v1/journey/{reference}` | `getJourney(reference)` | `frontend/src/app/track/[reference]/page.tsx` / journey components | Public case tracking by reference (safe/public milestone view). |

## Frontend API layer

- Base URL: `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`) — `frontend/src/lib/api/client.ts`
- Endpoint wrappers: `frontend/src/lib/api/endpoints.ts`
- Shared API types: `frontend/src/lib/api/types.ts`
- Auth state/session: `frontend/src/lib/auth/AuthProvider.tsx`

## Current frontend pages/routes

| Route | Status | Backend connection |
|---|---|---|
| `/` | Implemented | No direct API call (landing page) |
| `/submit` | Implemented | Uses `POST /intake/public` |
| `/track` | Implemented | Search UI; navigates to reference page |
| `/track/[reference]` | Implemented | Uses `GET /journey/{reference}` |
| `/login` | Implemented | Uses `POST /auth/login` (+ auth provider uses `/auth/me`) |
| `/cases` | Placeholder | **No case-management API connected** (shows authenticated welcome only) |

## Notes

- The connected set covers the public intake/tracking flow and basic staff authentication only.
- Token refresh (`POST /auth/refresh`) is not wired yet; sessions rely on the current access token flow.
- See `docs/UNCONNECTED_ENDPOINTS_AND_FRONTEND_FEATURES.md` for the remaining backend endpoints and the recommended frontend features to build.
