# OpenMind Generative API deployment

This is a hardened container baseline, not a turnkey public production service. Authentication and capability execution are intentionally host-injected: the repository does not contain your identity provider, approval signing keys, external write handlers or production secrets.

## Included

- Node 22 API container running as the unprivileged `node` user.
- Read-only application filesystem, dropped Linux capabilities, no-new-privileges and bounded temporary storage.
- API bound to loopback on the host; place a TLS-terminating reverse proxy/WAF in front before remote exposure.
- PostgreSQL service for the shared audit chain.
- `PostgresAuditLedger` uses a per-scope row lock and transactional head update so multiple runtime instances serialize appends against the same shared database.
- API rejects unauthenticated requests, untrusted forwarded identity, unsupported content types, oversized bodies and excessive per-IP request rates.

## Required host extensions

Prepare two trusted extension modules outside the repository and mount them read-only:

1. `auth/index.mjs` exports `createAuthenticator({env})` returning:
   - `authenticate(request)`: validate a real session/JWT/API credential and return `{type:"user"|"service", id, tenantId?}`.
   - `verifyPlanApproval({principal, requestId, planRequestId, goalDigest, intent, plan, planDigest, approval})`: cryptographically or authoritatively verify an approval bound to the exact plan digest, original plan request ID, goal digest, principal and execution request ID; return `{verified:true, approvalId}` only after verification. Boolean approval is deliberately rejected.
   - Optional `getPlanApproval(request, envelope, principal)` and `close()`.
   - Never trust identity headers supplied directly by clients. If a reverse proxy injects identity, authenticate the proxy-to-app channel and strip client-supplied copies at the edge.

2. `execution/index.mjs` exports `createExecutionHost({env})` returning a configured `HostAgent` with reviewed capability handlers, deny-by-default capability policies, authorization, `verifyApprovedPlan`, write approval, scope routing, safety invariants and its own audit hooks. The HostAgent verifier receives the execution request ID, original `planRequestId`, exact SHA-256 `planDigest`, approval reference and governance decision; it must verify all of them against trusted approval state. It may also return `runtimeOptions` and `close()`.

Copy `host-adapter-template/` to a private deployment directory and install its dependency:

```bash
cp -R deploy/host-adapter-template /secure/openmind-host-adapter
cd /secure/openmind-host-adapter
npm install --omit=dev
```

Create the auth and execution extension modules in a separate protected directory. Do not commit credentials, approval keys, database passwords or production handlers.

## Identity and execution adapters

The repository now includes a deployable OIDC adapter template at `deploy/oidc-auth-adapter-template/`. Copy it into the private extension mount and install its pinned dependency:

```bash
mkdir -p /secure/openmind-extensions/auth /secure/openmind-extensions/execution /secure/openmind-extensions/capabilities
cp deploy/oidc-auth-adapter-template/index.mjs /secure/openmind-extensions/auth/index.mjs
cp deploy/oidc-auth-adapter-template/package.json /secure/openmind-extensions/auth/package.json
(cd /secure/openmind-extensions/auth && npm install --omit=dev)
cp -R deploy/host-adapter-template/. /secure/openmind-host-adapter/
(cd /secure/openmind-host-adapter && npm install --omit=dev)
cp deploy/host-adapter-template/execution-extension-contract.mjs /secure/openmind-extensions/execution/index.mjs
cp deploy/capability-extension-template/index.mjs /secure/openmind-extensions/capabilities/index.mjs
# Review and test the capability module before enabling any additional operations.
```

Configure the real OIDC issuer, audience, HTTPS JWKS URL and tenant claim. The adapter validates signed JWTs against the remote JWKS and rejects missing tenant claims when tenant enforcement is enabled. It never trusts forwarded identity headers. The adapter cannot create an identity-provider tenant or client registration; those must be provisioned in the selected IdP.

The execution contract requires a separately reviewed capability module at `OPENMIND_CAPABILITY_MODULE`; use `deploy/capability-extension-template/README.md` as its exact interface and safety contract. The module must export `createCapabilities({env})` and return concrete `capabilityHandlers`, `capabilityPolicies`, `authorizeCapability`, `verifyApproval` and `checkReady`. No generic filesystem, shell, network or database write capability is enabled by default. The execution contract rechecks the approval ID and exact plan digests with the HTTPS approval service before HostAgent execution. The approval service must enforce one-time use and expiry; the adapter alone cannot guarantee replay prevention.

Until the real IdP, approval service and capability module are configured and tested, production readiness remains false or execution remains denied. Do not create dummy credentials to make readiness green.

## Configuration

Start from the secret-free template:

```bash
cp deploy/.env.production.example deploy/.env.production
# Edit deploy/.env.production in a protected editor; replace every placeholder.
```

`deploy/.env.production` is ignored by Git. Never commit it or print its values in CI logs. The deployment variables are:

- `POSTGRES_PASSWORD`: strong random password for the PostgreSQL migration administrator.
- `OPENMIND_DB_RUNTIME_PASSWORD`: a separate strong, URL-safe random password for the restricted runtime database role.
- `OPENMIND_HOST_ADAPTER_DIR`: path to the prepared host-adapter directory.
- `OPENMIND_EXTENSION_DIR`: path containing `auth/index.mjs` and `execution/index.mjs`.
- `OPENMIND_BASE_URL`: HTTPS OpenAI-compatible model endpoint reachable from the container.
- `OPENMIND_MODEL`: exact model ID exposed by that endpoint.
- `OPENMIND_API_KEY`: provider credential, when required.
- `OPENMIND_ALLOWED_ORIGINS`: comma-separated exact HTTPS frontend origins for credentialed CORS. Wildcard origins are rejected; leave empty when UI and API share one origin.
- `OPENMIND_OIDC_ISSUER`, `OPENMIND_OIDC_AUDIENCE`, `OPENMIND_OIDC_JWKS_URL`: exact values from the real IdP.
- `OPENMIND_APPROVAL_VERIFY_URL`, `OPENMIND_APPROVAL_HEALTH_URL`, `OPENMIND_APPROVAL_VERIFY_TOKEN`: trusted HTTPS approval verification service and its authenticated readiness endpoint.
- `OPENMIND_CAPABILITY_MODULE`: absolute path to the separately reviewed capability implementation.
- `OPENMIND_REQUIRE_TENANT=true`: require the authenticator to supply a tenant ID for every request (default in Compose).
- `OPENMIND_MEDIA_ENABLED=true`: opt in to the built-in PostgreSQL-backed tenant/owner-scoped asset store and configured media adapters. The host adapter creates `MediaCapabilityRouter` and `PostgresMediaAssetStore` automatically when no custom router is supplied. The asset store exposes authenticated owner-scoped reads for generated audio through `GET /v1/assets/{assetId}`; custom media stores must implement both `storeAsset()` and `getAsset()` for the same tenant/owner scope.
- `OPENMIND_LOCAL_SPEECH_ENABLED=true`: optionally register local Whisper.cpp and Piper adapters. This requires absolute paths in `OPENMIND_WHISPER_BIN`, `OPENMIND_WHISPER_MODEL`, `OPENMIND_PIPER_BIN` and `OPENMIND_PIPER_MODEL`; the flag requires media to be enabled. Upload raw bytes through authenticated `POST /v1/assets?mediaType=image|audio|document`; the API returns an opaque `asset_ref` for the next `/v1/requests` envelope. Supported image types are PNG/JPEG/WebP/GIF, audio types are MPEG/WAV/OGG/WebM, and documents are UTF-8 plain text/Markdown/CSV/JSON. PDF parsing and video frame extraction remain separate reviewed adapters.

The built-in provider refuses non-loopback HTTP endpoints. Use HTTPS for remote model servers. A local model server must be attached to a private container network and configured through a reviewed adapter; do not assume `127.0.0.1` inside the API container refers to the host.

## Production host deployment

After installing Docker Compose, Caddy, UFW, GPG, rsync and the configured host extensions, copy `deploy/Caddyfile.example` to `/etc/caddy/Caddyfile` and replace its hostname. Configure UFW rules for SSH management plus TCP 80/443, then enable UFW. Keep ports 8080 and 5432 closed to public interfaces.

Set `deploy/.env.production` with mode 600 and configure all real values. Run:

```bash
bash deploy/scripts/preflight-production.sh
bash deploy/scripts/deploy-production.sh
```

The deploy script builds the API image, starts PostgreSQL, applies repeatable role/schema/grant migrations through `deploy/scripts/migrate-postgres.sh`, starts Compose, reloads Caddy and checks both loopback and public HTTPS readiness. It must be run on the actual production host; a repository commit cannot perform this deployment remotely.

## Start

```bash
docker compose --env-file deploy/.env.production -f deploy/compose.yaml config
docker compose --env-file deploy/.env.production -f deploy/compose.yaml build
docker compose --env-file deploy/.env.production -f deploy/compose.yaml up -d
docker compose --env-file deploy/.env.production -f deploy/compose.yaml ps
curl http://127.0.0.1:8080/health/ready
```

The API is published only on host loopback. Configure TLS, WAF, network segmentation, backups, restore drills, secret rotation and centralized alerting before exposing it beyond the host.

## Operational controls still owned by the deployer

- Provision the auth and execution extensions; the template deliberately refuses startup without them.
- Run database migrations with a migration role. Give the runtime database role SELECT/INSERT on audit events and SELECT/INSERT/UPDATE on chain heads, but no UPDATE/DELETE on audit events.
- Compose initializes separate `openmind_admin` and `openmind_runtime` roles. The runtime role receives SELECT/INSERT on audit events and SELECT/INSERT/UPDATE on chain heads only; it receives no UPDATE/DELETE or DDL privileges on audit events. Existing volumes do not rerun init scripts, so apply schema and grants through a controlled migration procedure.
- Use a separate backup role and immutable off-host backups or an independently controlled retention system. A hash chain detects changes; it is not a digital signature or protection against a database superuser rewriting all history.
- Configure provider endpoint, model, credentials and outbound network allowlist.
- When media is enabled, the host adapter provides PostgreSQL-backed tenant/owner-scoped asset storage and registers the configured OpenAI-compatible image, audio and text-document processors. Uploads return opaque references; PDF and video processing still require separately reviewed adapters.
- Perform external penetration testing, identity-provider review, authorization review, disaster-recovery tests, load tests and privacy/retention review.

A green CI run verifies repository tests. It cannot prove the security of external extensions, live provider connectivity, production network isolation or a real deployment.

## Readiness and verification

The deployment readiness endpoint is fail-closed. The host adapter checks the shared PostgreSQL ledger's table existence and runtime-role privileges, probes the exact configured model ID, requires a verified HostAgent, and—when `OPENMIND_MEDIA_ENABLED=true`—checks append-only PostgreSQL asset storage plus the configured image, audio transcription, audio synthesis and text-document handlers. The production `UnifiedRuntime` also checks shared-ledger health before processing each request. A configured provider entry alone is not considered connected.

The CI deployment job now runs the real ledger integration test as the restricted `openmind_runtime` database role. It verifies the ledger readiness probe, append/verify behavior and denial of UPDATE/DELETE on audit events. This is an automated integration test against an ephemeral PostgreSQL service; it is not a production penetration test or a deployment to the operator's infrastructure.

The PlatformProfiler records trusted host OS/runtime and resource telemetry, and enforces request part/byte budgets before orchestration. Its concurrency value is advisory; deployment-level concurrency, rate limiting and resource limits remain separate controls.

## TLS, WAF and host firewall

Install Caddy on the host and adapt `deploy/Caddyfile.example` with the real DNS hostname. Caddy terminates HTTPS and proxies only to the loopback API port. Open inbound TCP 80/443 and the explicitly required management port only; never publish PostgreSQL or the API port to the public interface. The Caddy template provides TLS and HTTP security headers; it is **not a WAF**. Enable a managed edge WAF or a separately maintained ModSecurity/CRS gateway before public exposure, and verify that the edge forwards no client-supplied identity headers. Keep the API and database on private networks.

## Encrypted backup and restore

The scripts in `deploy/scripts/` require GPG, Docker Compose, rsync and a configured off-host destination. Backups are encrypted to the configured recipient before off-host replication:

```bash
export OPENMIND_BACKUP_DIR=/var/backups/openmind
export OPENMIND_BACKUP_GPG_RECIPIENT=YOUR_OFFLINE_BACKUP_KEY_FINGERPRINT
export OPENMIND_BACKUP_REMOTE=backup-user@backup-host:/srv/openmind
bash deploy/scripts/backup-postgres.sh
```

To schedule daily backups with systemd, install the service and timer after setting `/etc/openmind/backup.env` (mode 600) with `OPENMIND_ENV_FILE`, `OPENMIND_BACKUP_DIR`, `OPENMIND_BACKUP_GPG_RECIPIENT` and `OPENMIND_BACKUP_REMOTE`:

```bash
sudo install -d -m 0700 /etc/openmind /var/backups/openmind
sudo install -m 0600 deploy/systemd/backup.env.example /etc/openmind/backup.env
sudo install -m 0644 deploy/systemd/openmind-backup.service /etc/systemd/system/
sudo install -m 0644 deploy/systemd/openmind-backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now openmind-backup.timer
systemctl list-timers openmind-backup.timer
```

Restore is destructive, requires an encrypted dump, checks a checksum when available, asks for the exact confirmation phrase and leaves the API stopped if restore fails:

```bash
export OPENMIND_RESTORE_FILE=/var/backups/openmind/openmind-postgres-YYYYMMDDTHHMMSSZ.dump.gpg
bash deploy/scripts/restore-postgres.sh
```

Backups cover the PostgreSQL database only. Any external object/media store, provider configuration and private extension directory require separate encrypted backup and restore procedures. Run restore drills in an isolated environment before production acceptance.

## Production acceptance and penetration testing

Use `docs/OPENMIND_PRODUCTION_ACCEPTANCE.md` as the evidence checklist. Repository tests are not an independent penetration test. Obtain written authorization and a bounded scope before any external test; do not test provider or third-party infrastructure without separate permission.

### Optional local speech

Set OPENMIND_LOCAL_SPEECH_ENABLED=true only after installing a trusted Whisper.cpp CLI, a Whisper model, Piper and a licensed voice model on the API host. Configure OPENMIND_WHISPER_BIN, OPENMIND_WHISPER_MODEL, OPENMIND_PIPER_BIN and OPENMIND_PIPER_MODEL with absolute paths. The host adapter registers these local adapters at higher priority than the OpenAI-compatible speech adapters. Audio bytes stay on the configured API host and are processed by the local binaries; the browser still uploads the recording to that host. The API must not be exposed over plain HTTP on an untrusted network.

For the web voice reply, the runtime synthesizes audio through MediaCapabilityRouter and the browser plays the authenticated asset URL. The PostgresMediaAssetStore retrieval path checks tenant, owner and SHA-256. A custom store must preserve the same guarantees. The feature remains disabled by default; test Vietnamese recognition quality, latency, concurrency, data retention and voice-model licensing before enabling it.

### Optional persistent document RAG

Set OPENMIND_RAG_ENABLED=true only when OPENMIND_MEDIA_ENABLED=true, Qdrant is provisioned, and the host execution extension implements embedDocuments(texts, context). Configure OPENMIND_QDRANT_URL, OPENMIND_QDRANT_COLLECTION, optional OPENMIND_QDRANT_API_KEY and optionally OPENMIND_EMBEDDING_DIMENSIONS. The Qdrant collection must use cosine distance and the same vector dimension/model as the injected embedding provider. The host template checks collection health before marking the API ready.

On document upload, the host extracts text through MediaCapabilityRouter, indexes tenant-scoped chunks in Qdrant and uses the same hashed tenant scope for retrieval in UnifiedRuntime. Retrieved passages are added as untrusted evidence; the runtime fails closed if an enabled retrieval service is unavailable. Disable RAG when no embedding provider or collection is configured.
