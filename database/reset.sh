#!/usr/bin/env bash
# Reset the EduMind AI database: drop the volume, recreate the schema and
# re-run the seed scripts. Use before a demo to guarantee a reproducible state.
set -euo pipefail

DB_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[1/2] Recreating PostgreSQL container and volume..."
cd "$DB_DIR"
docker compose down -v

echo "[2/2] Starting PostgreSQL (schema + seed are applied by Docker init scripts)..."
docker compose up -d --wait --wait-timeout 90

echo -n "Waiting for PostgreSQL"
for _ in $(seq 1 30); do
    if docker compose exec -T postgres psql -U edumind -d edumind -c "SELECT 1" >/dev/null 2>&1; then
        echo " ready."
        break
    fi
    echo -n "."
    sleep 1
done

docker compose exec -T postgres psql -U edumind -d edumind -c "SELECT COUNT(*) AS tables FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
echo "Database reset complete."
