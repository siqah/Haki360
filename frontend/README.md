# HAKI 360 frontend

Next.js and TypeScript live here. This tree is reserved for the frontend teammate.

The API is served at `http://localhost:8000` (`/api/v1`, OpenAPI at `/docs`).

Public case tracking uses `GET /api/v1/journey/{reference}` and must render only the fields that endpoint returns.
