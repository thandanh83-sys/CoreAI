#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${OPENMIND_ENV_FILE:-$ROOT/deploy/.env.production}"
CADDYFILE="${OPENMIND_CADDYFILE:-/etc/caddy/Caddyfile}"
fail() { echo "PRODUCTION PREFLIGHT FAILED: $*" >&2; exit 1; }
[[ -f "$ENV_FILE" && -r "$ENV_FILE" ]] || fail "missing readable env file: $ENV_FILE"
mode="$(stat -c '%a' "$ENV_FILE")"
(( (8#$mode & 077) == 0 )) || fail "env file permissions must not grant group/other access (expected 600)"
for key in POSTGRES_PASSWORD OPENMIND_DB_RUNTIME_PASSWORD OPENMIND_OM0_CHECKPOINT_DIR OPENMIND_APPROVAL_VERIFY_TOKEN OPENMIND_OIDC_ISSUER OPENMIND_OIDC_AUDIENCE OPENMIND_OIDC_JWKS_URL OPENMIND_APPROVAL_VERIFY_URL OPENMIND_APPROVAL_HEALTH_URL OPENMIND_MODEL OPENMIND_PUBLIC_HOST OPENMIND_HOST_ADAPTER_DIR OPENMIND_EXTENSION_DIR; do
  grep -Eq "^${key}=.+" "$ENV_FILE" || fail "required setting is missing: $key"
done
if grep -Eq '^(OPENMIND_API_KEY|OPENMIND_BASE_URL|OPENMIND_MODEL_SERVER_TOKEN|OPENMIND_VISION_MODEL|OPENMIND_TRANSCRIPTION_MODEL|OPENMIND_SPEECH_MODEL)=' "$ENV_FILE"; then
  fail "external model API settings are forbidden; use the native OM-0 checkpoint and local media processors"
fi
grep -Eq '^OPENMIND_OIDC_ISSUER=https://' "$ENV_FILE" || fail "OIDC issuer must be configured with HTTPS"
grep -Eq '^OPENMIND_OIDC_JWKS_URL=https://' "$ENV_FILE" || fail "OIDC JWKS URL must be configured with HTTPS"
grep -Eq '^OPENMIND_APPROVAL_VERIFY_URL=https://' "$ENV_FILE" || fail "approval verifier must be configured with HTTPS"
grep -Eq '^OPENMIND_APPROVAL_HEALTH_URL=https://' "$ENV_FILE" || fail "approval health endpoint must be configured with HTTPS"
if grep -Eq 'REPLACE_|example\.com|model-provider\.example|approval\.example' "$ENV_FILE"; then
  fail "env file still contains example or replacement values"
fi
command -v docker >/dev/null || fail "Docker is not installed"
command -v curl >/dev/null || fail "curl is not installed"
command -v caddy >/dev/null || fail "Caddy is not installed"
command -v ufw >/dev/null || fail "UFW is not installed; configure an equivalent host firewall"
ufw status | grep -q "Status: active" || fail "host firewall is not active"
host_adapter_dir="$(awk -F= '/^OPENMIND_HOST_ADAPTER_DIR=/{print substr($0,index($0,"=")+1)}' "$ENV_FILE" | tail -n 1)"
extension_dir="$(awk -F= '/^OPENMIND_EXTENSION_DIR=/{print substr($0,index($0,"=")+1)}' "$ENV_FILE" | tail -n 1)"
checkpoint_dir="$(awk -F= '/^OPENMIND_OM0_CHECKPOINT_DIR=/{print substr($0,index($0,"=")+1)}' "$ENV_FILE" | tail -n 1)"
[[ -f "$host_adapter_dir/index.mjs" ]] || fail "host adapter module is missing"
[[ -f "$checkpoint_dir/openmind-om0.pt" ]] || fail "trained native OM-0 checkpoint is missing"
[[ -d "$host_adapter_dir/node_modules/pg" ]] || fail "host adapter PostgreSQL driver is missing; run npm install --omit=dev in the host-adapter directory"
[[ -f "$extension_dir/auth/index.mjs" && -d "$extension_dir/auth/node_modules/jose" ]] || fail "OIDC auth adapter or jose dependency is missing"
[[ -f "$extension_dir/execution/index.mjs" && -f "$extension_dir/capabilities/index.mjs" ]] || fail "execution adapter or reviewed capability module is missing"
docker compose --env-file "$ENV_FILE" -f "$ROOT/deploy/compose.yaml" config --quiet || fail "Docker Compose configuration is invalid"
public_host="$(awk -F= '/^OPENMIND_PUBLIC_HOST=/{print substr($0,index($0,"=")+1)}' "$ENV_FILE" | tail -n 1)"
grep -Fq "$public_host" "$CADDYFILE" || fail "Caddyfile hostname does not match OPENMIND_PUBLIC_HOST"
grep -Eq '^[[:space:]]*[^#[:space:]]+\.[A-Za-z0-9.-]+[[:space:]]*\{' "$CADDYFILE" || fail "Caddyfile must contain a configured public hostname"
if grep -q 'api.example.com' "$CADDYFILE"; then fail "Caddyfile still uses the example hostname"; fi
firewall_status="$(ufw status)"
grep -Eq '(^|[[:space:]])80/tcp[[:space:]]+ALLOW|(^|[[:space:]])80[[:space:]]+ALLOW' <<<"$firewall_status" || fail "UFW must allow inbound TCP 80 for ACME HTTP validation"
grep -Eq '(^|[[:space:]])443/tcp[[:space:]]+ALLOW|(^|[[:space:]])443[[:space:]]+ALLOW' <<<"$firewall_status" || fail "UFW must allow inbound TCP 443"
caddy validate --config "$CADDYFILE" || fail "Caddy configuration is invalid"
echo "Preflight passed. This verifies configuration only; it does not prove WAF coverage, IdP connectivity, provider health or penetration-test status."
