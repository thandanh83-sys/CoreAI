#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${OPENMIND_ENV_FILE:-$ROOT/deploy/.env.production}"
CADDYFILE="${OPENMIND_CADDYFILE:-/etc/caddy/Caddyfile}"
OPENMIND_PUBLIC_HOST="$(awk -F= '/^OPENMIND_PUBLIC_HOST=/{print substr($0,index($0,"=")+1)}' "$ENV_FILE" | tail -n 1)"
[[ "$OPENMIND_PUBLIC_HOST" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "OPENMIND_PUBLIC_HOST is missing or invalid" >&2; exit 2; }
"$ROOT/deploy/scripts/preflight-production.sh"

docker compose --env-file "$ENV_FILE" -f "$ROOT/deploy/compose.yaml" build --pull
bash "$ROOT/deploy/scripts/migrate-postgres.sh"
docker compose --env-file "$ENV_FILE" -f "$ROOT/deploy/compose.yaml" up -d
sudo caddy validate --config "$CADDYFILE"
sudo systemctl reload caddy

ready=false
for attempt in $(seq 1 36); do
  if curl --fail --silent --show-error http://127.0.0.1:8080/health/ready >/dev/null; then
    ready=true
    break
  fi
  sleep 5
done
[[ "$ready" == true ]] || { echo "Local runtime readiness failed; inspect docker compose logs" >&2; exit 5; }
curl --fail --silent --show-error "https://$OPENMIND_PUBLIC_HOST/health/ready" >/dev/null
echo "Deployment and HTTPS readiness checks passed. External WAF and independent security acceptance remain separate gates."
