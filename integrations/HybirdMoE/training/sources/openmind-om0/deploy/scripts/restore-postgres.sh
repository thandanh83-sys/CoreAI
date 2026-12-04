#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${OPENMIND_ENV_FILE:-$ROOT/deploy/.env.production}"
COMPOSE_FILE="$ROOT/deploy/compose.yaml"
: "${OPENMIND_RESTORE_FILE:?Set OPENMIND_RESTORE_FILE to an encrypted .dump.gpg backup file}"
[[ -r "$ENV_FILE" && -r "$OPENMIND_RESTORE_FILE" ]] || { echo "Env file or backup file is not readable" >&2; exit 2; }
command -v docker >/dev/null
command -v gpg >/dev/null
command -v sha256sum >/dev/null
if [[ -f "$OPENMIND_RESTORE_FILE.sha256" ]]; then
  (cd "$(dirname "$OPENMIND_RESTORE_FILE")" && sha256sum --check "$(basename "$OPENMIND_RESTORE_FILE").sha256")
fi

echo "WARNING: this operation replaces the current OpenMind database."
read -r -p "Type RESTORE-OPENMIND to continue: " confirmation
[[ "$confirmation" == "RESTORE-OPENMIND" ]] || { echo "Restore cancelled" >&2; exit 4; }

docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" stop generative-api
restore_complete=false
restart_api() {
  if [[ "$restore_complete" != true ]]; then
    echo "Restore did not complete; API remains stopped for operator review." >&2
  else
    docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" start generative-api
  fi
}
trap restart_api EXIT

gpg --batch --decrypt "$OPENMIND_RESTORE_FILE" | docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
  sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" pg_restore --clean --if-exists --no-owner --username=openmind_admin --dbname=openmind'
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
  psql -v ON_ERROR_STOP=1 -U openmind_admin -d openmind -f /docker-entrypoint-initdb.d/003-audit-grants.sql
restore_complete=true
echo "Database restore and runtime grants completed. Verify /health/ready and audit integrity."
