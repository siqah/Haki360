# HAKI 360 frontend

Next.js 16 (App Router, Cache Components) + TypeScript + MUI 9. Tests use Vitest and React Testing Library.

## Run it

Requires Node.js 24.15 or later, and the backend running on `http://localhost:8000` (see `../docs/GETTING_STARTED.md`).

```bash
cp .env.example .env.local
npm install
npm run dev          # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Run the test suite once (`npm run test:watch` to watch) |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run `tsc` |

## Pages

| Route | Purpose | API |
|---|---|---|
| `/` | Landing page | — |
| `/submit` | Public complaint form | `POST /intake/public` |
| `/track`, `/track/[reference]` | Public case tracker | `GET /journey/{reference}` |
| `/login` | Staff sign in and session renewal | `/auth/login`, `/auth/me`, `/auth/refresh` |
| `/cases`, `/cases/[id]` | Case register and case workspace | Cases, parties, evidence, tasks, decisions, Pulse, Evidence DNA, notifications, prosecution |
| `/intake/new` | Staff-assisted and email intake | `POST /intake/staff`, `POST /intake/email` |
| `/simulator`, `/reports`, `/audit` | Staff oversight | Simulator, county counts and Integrity Ledger |
| `/admin/users`, `/modules` | User directory and module availability | Users, BHADR status and prosecution status |

## Structure

```text
src/
  app/            Routes (server components by default)
  components/     UI grouped by feature: layout, home, intake, journey, auth, staff
  lib/api/        fetch wrapper (ApiError), typed endpoints, backend types
  lib/auth/       AuthProvider (session), safe post-login redirects
  lib/validation/ Complaint and case-reference validation
  lib/format/     Date formatting (API timestamps are UTC, shown in EAT)
  theme/          MUI theme and brand palette
  test/           Vitest setup, navigation mocks, render helpers
```

## Conventions

- **Theme:** light mode only. Navy `#242C3B` is primary, tan `#B59C73` is secondary and ivory `#F5F5EF` is the background. Tan is for fills and accents only, never body text, because it fails contrast on ivory. Use `secondary.dark` for tan-coloured text.
- **Icons, not emojis:** use `@mui/icons-material`. Mark decorative icons `aria-hidden`.
- **Links:** MUI `href` props go through `next/link` automatically (configured in the theme).
- **Cache Components:** anything that reads `params`, `searchParams`, `usePathname` or `useSearchParams` must sit inside `<Suspense>`, otherwise `next build` fails.
- **Public tracker:** render only fields returned by `/journey/{reference}`. Never show internal case data there.
- **Auth:** tokens live in `sessionStorage`, which is acceptable for the hackathon. Before production, move them to httpOnly cookies via a route handler. The backend enforces every permission, and `RequireAuth` is only a UX guard.
- **Tests:** put a `*.test.ts(x)` file next to the code. Mock `fetch` with `vi.spyOn(globalThis, "fetch")` and render with `renderWithProviders` from `src/test/utils`.
