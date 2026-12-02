.PHONY: up down install seed test migrate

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

migrate:
	cd backend && alembic upgrade head
