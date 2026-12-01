#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="${OPENMIND_ENV_FILE:-$ROOT/deploy/.env.production}"
COMPOSE_FILE="$ROOT/deploy/compose.yaml"
: "${OPENMIND_BACKUP_DIR:?Set OPENMIND_BACKUP_DIR to a protected local backup directory}"
: "${OPENMIND_BACKUP_GPG_RECIPIENT:?Set OPENMIND_BACKUP_GPG_RECIPIENT to an offline-controlled GPG recipient}"
: "${OPENMIND_BACKUP_REMOTE:?Set OPENMIND_BACKUP_REMOTE to an off-host rsync target, e.g. backup@host:/srv/openmind}"
[[ -r "$ENV_FILE" ]] || { echo "Production env file is not readable" >&2; exit 2; }
command -v docker >/dev/null
command -v gpg >/dev/null
command -v rsync >/dev/null
command -v sha256sum >/dev/null
mkdir -p "$OPENMIND_BACKUP_DIR"
chmod 700 "$OPENMIND_BACKUP_DIR"
timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
base="openmind-postgres-$timestamp.dump.gpg"
tmp="$OPENMIND_BACKUP_DIR/.$base.tmp"
final="$OPENMIND_BACKUP_DIR/$base"
cleanup() { rm -f "$tmp"; }
trap cleanup EXIT

docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres \
  sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump --format=custom --no-owner --username=openmind_admin --dbname=openmind' \
  | gpg --batch --yes --trust-model always --recipient "$OPENMIND_BACKUP_GPG_RECIPIENT" --encrypt --output "$tmp"

[[ -s "$tmp" ]] || { echo "Encrypted database dump is empty" >&2; exit 3; }
gpg --batch --decrypt "$tmp" | docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" exec -T postgres pg_restore --list >/dev/null
mv "$tmp" "$final"
sha256sum "$final" > "$final.sha256"
rsync --archive --partial --protect-args "$final" "$final.sha256" "$OPENMIND_BACKUP_REMOTE/"
echo "Encrypted PostgreSQL backup created and copied off-host: $base"
