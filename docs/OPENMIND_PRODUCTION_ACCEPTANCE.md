# OpenMind Generative AI — Production Acceptance

**Repository branch:** `main`  
**Canonical request entrypoint:** `OpenMindGenerativeRuntime.handle()`  
**Default orchestration engine:** `UnifiedRuntime`  
**Last CI evidence:** GitHub Actions run 46599138260, commit `21ea07c16a30eb9b1c860125dc846a3dc0d5b241` — all 10 jobs passed.

This document separates repository implementation and automated verification from deployment facts that require the operator's real environment. A green CI run is not a production certification.

## 1. Implemented and repository-tested

| Area | Implementation | Verification |
|---|---|---|
| Unified request runtime | `OpenMindGenerativeRuntime` composes the default `UnifiedRuntime` path. New clients use `handle()`; platform compatibility uses `handlePlatformRequest()`. | Generative Runtime and UnifiedRuntime unit tests |
| Platform profiling | Concrete `PlatformProfiler` runs before ingress inspection and orchestration. | Profiler and request pipeline tests |
| Ingress security | `IngressSecurityProxy` checks supported sources/intents, synchronous dispatch, tenant policy, request budgets and opaque asset references. | Ingress and runtime tests |
| Governance and execution | Plan proposals remain non-executable until trusted exact-plan approval; side effects remain behind HostAgent and its capability policies. | HostAgent approved-plan and runtime governance tests |
| Distributed audit | `PostgresAuditLedger` uses transactional per-scope hash chains, append-only event rows and request correlation. Runtime principal/scope/request identifiers are hashed before audit persistence. | PostgreSQL concurrency/tamper and restricted-role tests |
| Production audit enforcement | Production host adapter injects the PostgreSQL ledger and enables `requireDistributedAudit`; the request path checks ledger health before processing. | UnifiedRuntime fail-closed tests and production readiness checks |
| Provider readiness | OpenAI-compatible provider is configured by endpoint/model/credential; readiness verifies the exact configured model rather than treating a configured adapter as connected. | Provider and readiness tests |
| Multimodal ingress | Authenticated `POST /v1/assets?mediaType=image|audio|document`; PostgreSQL storage is tenant/owner scoped, append-only for runtime, validates allowed media types/signatures/UTF-8, byte budgets and SHA-256. | HTTP upload tests, media store unit tests and PostgreSQL restricted-role integration |
| Deployment baseline | Docker Compose, separate admin/runtime DB roles, idempotent schema/grant migration, read-only API container, host preflight and health checks. | Deployment-config CI and Docker image build |

## 2. What a successful CI run proves

The latest verified run completed all 10 jobs successfully:

- JavaScript and local bridge tests
- Python tests
- GDScript catalog validation
- Platform registry validation
- Proxy catalog validation
- Expanded capability validation
- Integrated ecosystem validation
- OM-0 model runtime tests
- PostgreSQL audit integration
- Deployment configuration, database role, media asset and container checks

See the [verified GitHub Actions run](https://github.com/thandanh83-sys/OpenMind/actions/runs/46599138260).

## 3. Required external acceptance gates

These cannot be truthfully marked complete from repository access alone.

1. **Model provider:** set the real HTTPS `OPENMIND_BASE_URL`, exact `OPENMIND_MODEL` and required `OPENMIND_API_KEY`. The live readiness probe must return `modelAvailable: true`.
2. **Identity provider:** provision the actual OIDC issuer, audience, JWKS endpoint and tenant claim. Test real user and service tokens, expiry, issuer/audience mismatch, revoked keys and tenant isolation.
3. **Approval service:** provision the real HTTPS approval verifier. Test exact plan digest, principal binding, request/plan correlation, expiry and one-time use. Do not use a dummy verifier or accept boolean approval.
4. **Execution extensions:** install only reviewed capability handlers with deny-by-default policies. Test read/write scope, approval rejection, handler failure and cancellation against a non-production target.
5. **Multimodal:** enable `OPENMIND_MEDIA_ENABLED=true`, supply real model credentials and test image/audio/document uploads through the deployed HTTPS route. PDF/video adapters are not included by default.
6. **Live deployment:** execute `deploy/scripts/preflight-production.sh` and `deploy/scripts/deploy-production.sh` on the actual host with the real protected env file, Caddy config, firewall and DNS. Verify both loopback and public HTTPS readiness.
7. **Independent security acceptance:** run an external penetration test/DAST, dependency review, rate-limit/load test, backup restore drill and operational monitoring review. CI does not substitute for these.
8. **Operations:** define off-host audit backups, database encryption/backup policy, media retention and administrative purge policy. Runtime database credentials cannot rewrite/delete audit events or media assets; administrative retention is a separate controlled operation.

## 4. Known intentional boundaries

- The application profiler and ingress proxy are request-level controls, not a network firewall or WAF.
- The model provider router does not replay failed generation requests automatically; fallback must be explicitly designed and configured to avoid duplicate provider charges.
- Default multimodal support covers PNG/JPEG/WebP/GIF, MPEG/WAV/OGG/WebM and UTF-8 text/Markdown/CSV/JSON. PDF parsing and video frame extraction require separately reviewed adapters.
- Cross-user media sharing, public asset URLs/CDN delivery and automatic retention deletion are not enabled by default.
- PostgreSQL hash chains detect changes to recorded rows but are not digital signatures and cannot prevent a database superuser from rewriting all history. Keep off-host backups and independent monitoring.
- The real OIDC tenant, approval service, provider credentials, production host, WAF and penetration-test results are operator-controlled and were not available to this repository change.

## 5. Release decision

**Repository implementation and CI: verified.**  
**Live provider, identity, approval, deployment and independent security acceptance: pending operator execution.**

Do not label the system production-certified until every external acceptance gate above has evidence attached to the release record.
