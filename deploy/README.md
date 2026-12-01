# OpenMind Generative API deployment

This is a hardened container baseline, not a turnkey public production service. Authentication and capability execution are intentionally host-injected: the repository does not contain your identity provider, approval signing keys, external write handlers or production secrets.

## Included

- Node 20 API container running as the unprivileged `node` user.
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
- `OPENMIND_REQUIRE_TENANT=true`: require the authenticator to supply a tenant ID for every request (default in Compose).
- `OPENMIND_MEDIA_ENABLED=true`: optional opt-in to the built-in image description, audio transcription/synthesis and text-only document adapters. Requires a host-provided `MediaCapabilityRouter` with tenant-aware asset resolution and generated-asset storage. PDF parsing and video frame extraction remain separate reviewed adapters.

The built-in provider refuses non-loopback HTTP endpoints. Use HTTPS for remote model servers. A local model server must be attached to a private container network and configured through a reviewed adapter; do not assume `127.0.0.1` inside the API container refers to the host.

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
- Configure modality-specific asset storage and processors. The media router only processes opaque tenant-scoped asset references; no image/audio/video/document model is silently installed.
- Perform external penetration testing, identity-provider review, authorization review, disaster-recovery tests, load tests and privacy/retention review.

A green CI run verifies repository tests. It cannot prove the security of external extensions, live provider connectivity, production network isolation or a real deployment.

## Readiness and verification

The deployment readiness endpoint is fail-closed. The host adapter checks the shared PostgreSQL ledger's table existence and runtime-role privileges, probes configured model providers, requires a verified HostAgent, and—when `OPENMIND_MEDIA_ENABLED=true`—requires tenant-aware asset resolution/storage plus the configured image, audio transcription, audio synthesis and text-document handlers. A configured provider entry alone is not considered connected.

The CI deployment job now runs the real ledger integration test as the restricted `openmind_runtime` database role. It verifies the ledger readiness probe, append/verify behavior and denial of UPDATE/DELETE on audit events. This is an automated integration test against an ephemeral PostgreSQL service; it is not a production penetration test or a deployment to the operator's infrastructure.

The PlatformProfiler records trusted host OS/runtime and resource telemetry, and enforces request part/byte budgets before orchestration. Its concurrency value is advisory; deployment-level concurrency, rate limiting and resource limits remain separate controls.
