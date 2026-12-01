# Proxy Architecture and Integration Policy

## Scope

OpenMind catalogs 200 proposed proxy categories across seven domains. The canonical inventory is [`CATALOG/proxy-types.json`](../CATALOG/proxy-types.json).

This is an architecture and gap-analysis catalog, **not a claim that OpenMind currently implements 200 proxies**. A proxy can mean an application-level adapter, an API gateway, an egress policy point or a transport relay; those are different operational systems and must not be merged under one generic interface.

## Current verified building blocks

- `ModelProviderRouter`: selects caller-injected model adapters and exposes an explicit provider readiness probe.
- `library/adapters/model_gateway/`: implements an authenticated loopback-only HTTP model gateway for the Chat Completions route, with bounded body size, model authorization, per-IP rate limits, concurrency limits and request cancellation. It forwards only to an injected `ModelProviderRouter`; it is not a general-purpose HTTP CONNECT/SOCKS proxy, TLS interceptor or unrestricted egress gateway.
- `openai-compatible-provider.js`: performs bounded HTTP transport to one configured provider and rejects redirects. Its `healthCheck()` probes `GET /models` without invoking generation.
- `AgentPipelineOrchestrator`, `WorkflowGraphEngine`, `WorkItemDispatchPlanner` and `TaskPlaybookPlanner`: different agent routing, execution and planning layers; they are not network proxies.
- `EventBus` and `RequestResponseBus`: complementary in-process messaging patterns.
- `LocalTextSearch`, `DocumentChunker`, `KnowledgeGraph`, `LocalKnowledgeAgent` and `SourceSpanAligner`: retrieval/grounding capabilities, not vector database proxy servers.
- `PlatformRequestValidator`, `AgentContractBuilder`, `NetworkPolicyAgent` and `DatasetIntegrityValidator`: policy and validation support. `NetworkPolicyAgent` performs read-only static profile analysis; it does not apply live network rules.
- `configs/proxy/vietnam-protection-suite.conf`: a user-facing client policy profile with DNS/domain rules. It contains no proxy server endpoints or credentials and is not an egress service.

## Integration status definitions

- `OPENMIND_SUPPORT_CAPABILITY_ONLY`: a related OpenMind component or source exists. It supports future integration but is **not** an implemented proxy.
- `PROPOSED_ADAPTER_NOT_IMPLEMENTED`: no corresponding proxy runtime was verified.
- `RESTRICTED_REVIEW_REQUIRED`: high-risk access/identity evasion patterns. Do not implement bypass, CAPTCHA-solving, residential/mobile identity rotation or ban evasion.
- `PRIVILEGED_INFRASTRUCTURE_REVIEW`: transport, tunnel, raw socket, packet interception or TLS termination features requiring privileged network ownership and explicit security review.

## Mandatory design requirements

1. **Explicit scope:** each proxy must name its caller, upstream, protocols, data classes, allowed destinations and operational owner.
2. **Deny by default:** allowlisted routes only; reject unknown hosts, unsafe redirects, private-address escapes and unexpected protocols.
3. **Strong identity:** authenticate callers; bind authorization to a trusted principal, not caller-supplied role fields.
4. **Secrets:** use a dedicated secret manager and short-lived scoped credentials. Never put secrets in checked-in configs, catalog entries or logs.
5. **Observability:** structured audit events, request correlation, bounded retention, redaction and operational health checks.
6. **Resilience:** explicit timeouts, circuit breakers, concurrency limits and stop-on-policy-denial; do not retry a blocked action through a different identity or route.
7. **Data handling:** classify PII/PHI, minimize payloads, define retention/deletion, isolate tenants and enforce source permissions.
8. **TLS and tunnels:** managed environments only, with owner approval, notice, approved trust roots, key lifecycle and auditable change control. No covert interception or certificate-pinning bypass.
9. **Collection:** use official APIs where available, comply with source terms/robots/rate limits, identify automated clients and stop on access challenges.
10. **Claims:** heuristic moderation, grounding and redaction are not guarantees. Compliance labels require independent evidence and operational controls.

## Recommended implementation sequence

1. The narrow model gateway is implemented at `library/adapters/model_gateway/`; it binds only to `127.0.0.1` or `::1`, requires a 32-character bearer token and a host authorization callback, limits request size, selected model, concurrent requests and per-IP request rate, and rejects streaming and unknown routes.
2. The gateway forwards only `POST /v1/chat/completions` to `ModelProviderRouter`; the configured `openai-compatible-provider.js` performs the upstream HTTP(S) request. It does not accept upstream URLs from callers and does not implement CONNECT, SOCKS, TLS interception or arbitrary egress.
3. The host must manage `OPENMIND_GATEWAY_TOKEN`, provider credentials, process supervision, network namespace and operational monitoring. Start it from `library/` with `npm run gateway:start`.
4. Streaming protocols and remote gateway binding remain disabled until a separate threat model, TLS/identity deployment and cancellation/backpressure tests exist.
5. Treat database/vector, crawl, mobile OS, VPN, packet-level and service-mesh integrations as independent adapters with their own platform-specific tests.
6. Keep privileged and restricted categories disabled until an owner, threat model, rollback plan and security review are recorded.

## Validation

`scripts/validate-proxy-catalog.py` checks the 200-item inventory, unique IDs, seven group counts, status/risk totals and repository path references. Gateway integration tests are in `library/adapters/model_gateway/tests/ModelGateway.test.js`; they cover authentication, model authorization, rate/concurrency limits and safe routing. Provider probe tests are in `library/data_and_model_adapters/model_provider_router/tests/ModelProviderRouter.test.js`. These tests validate the loopback model gateway, not arbitrary network proxy behavior or production deployment.

## Mapping precision correction

A supporting component is recorded only when its current contract has a meaningful overlap with the listed proxy category. Generic validation, generic messaging, or the mere existence of a network policy agent is not sufficient evidence for a proxy implementation. Every mapped component is accompanied by a scope note, and each catalog status remains explicit that supporting capability is not a running proxy.
