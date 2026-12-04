#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${OPENMIND_ENV_FILE:-$ROOT/deploy/.env.production}"
COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$ROOT/deploy/compose.yaml")

[[ -r "$ENV_FILE" ]] || { echo "Missing readable environment file: $ENV_FILE" >&2; exit 2; }
"${COMPOSE[@]}" up -d postgres

ready=false
for attempt in $(seq 1 30); do
  if "${COMPOSE[@]}" exec -T postgres pg_isready -U openmind_admin -d openmind >/dev/null 2>&1; then
    ready=true
    break
  fi
  sleep 2
done
[[ "$ready" == true ]] || { echo "PostgreSQL did not become ready for migrations" >&2; exit 3; }

"${COMPOSE[@]}" exec -T postgres psql -U openmind_admin -d openmind -v ON_ERROR_STOP=1 -f /dev/stdin \
  < "$ROOT/deploy/postgres-init/001-create-runtime-role.sql"
"${COMPOSE[@]}" exec -T postgres psql -U openmind_admin -d openmind -v ON_ERROR_STOP=1 -f /dev/stdin \
  < "$ROOT/library/governance/audit_logger/postgres-schema.sql"
"${COMPOSE[@]}" exec -T postgres psql -U openmind_admin -d openmind -v ON_ERROR_STOP=1 -f /dev/stdin \
  < "$ROOT/deploy/postgres-init/003-audit-grants.sql"

echo "PostgreSQL schema and least-privilege runtime grants applied."
