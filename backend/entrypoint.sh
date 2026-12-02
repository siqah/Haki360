#!/bin/sh
set -e

python - <<'PY'
import os
import time

import psycopg

url = os.environ.get("DATABASE_URL", "")
if url.startswith("postgresql"):
    dsn = url.replace("postgresql+psycopg://", "postgresql://", 1)
    for attempt in range(30):
        try:
            with psycopg.connect(dsn) as conn:
                conn.execute("SELECT 1")
            break
        except Exception:
            time.sleep(1)
    else:
        raise SystemExit("database did not become ready")
PY

if [ "${1:-}" = "uvicorn" ]; then
  alembic upgrade head
fi

exec "$@"
