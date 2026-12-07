.PHONY: up down install seed test migrate dev-install dev-seed dev-api dev-worker dev-web

# ---- Docker Compose (Postgres, backend, worker, frontend, MinIO) ----

up:
	docker compose up --build

down:
	docker compose down

install:
	cd backend && python -m pip install -e ".[dev]"

seed:
	cd backend && python -m app.db.seed.run

test:
	cd backend && python -m pytest -q
	cd frontend && npm test

migrate:
	cd backend && alembic upgrade head

# ---- Local development without Docker (SQLite + Next.js dev server) ----
# One-time:  make dev-install && make dev-seed
# Then, in two terminals:  make dev-api   and   make dev-web

VENV := $(CURDIR)/.venv
DEV_ENV := DATABASE_URL=sqlite:///$(CURDIR)/backend/data/dev.db \
	STORAGE_BACKEND=local STORAGE_LOCAL_PATH=$(CURDIR)/backend/data/evidence

dev-install:
	python3 -m venv $(VENV)
	$(VENV)/bin/pip install -e "backend[dev]"
	cd frontend && npm install
	test -f frontend/.env.local || cp frontend/.env.example frontend/.env.local

# Resets the SQLite database to the demo data.
dev-seed:
	mkdir -p backend/data
	cd backend && $(DEV_ENV) $(VENV)/bin/python -m app.db.seed.run

dev-api:
	cd backend && $(DEV_ENV) $(VENV)/bin/uvicorn app.main:app --reload --port 8000

# Optional: processes queued jobs such as notifications.
dev-worker:
	cd backend && $(DEV_ENV) $(VENV)/bin/python -m app.workers.queue

dev-web:
	cd frontend && npm run dev
