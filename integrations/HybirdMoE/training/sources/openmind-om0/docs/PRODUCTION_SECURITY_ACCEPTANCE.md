# OpenMind production security acceptance

This document separates repository controls from external controls. A checked box is evidence only when the named command or external report is retained.

## Repository-provided controls

- [x] API listens behind a loopback-only host port in Compose.
- [x] PostgreSQL has no published host port and remains on the private Compose network.
- [x] API container runs as the unprivileged Node user with read-only root filesystem, dropped capabilities, no-new-privileges and bounded tmpfs.
- [x] Authentication is host-injected; unauthenticated requests fail closed.
- [x] OIDC adapter template validates issuer, audience, signature algorithm, expiry and required claims against remote JWKS.
- [x] Plan approval is delegated to a separate HTTPS approval-verification service; missing verifier configuration denies execution.
- [x] Execution extension template requires a separately reviewed capability module and explicit policies.
- [x] PostgreSQL runtime role is restricted and audited by CI integration tests.
- [x] Encrypted database backup script requires an off-host rsync destination.
- [x] Restore script requires explicit operator confirmation, verifies an available checksum, stops the API and reapplies runtime grants.
- [x] Caddy TLS reverse-proxy template is provided.

## External acceptance gates — do not mark complete from repository checks

- [ ] Production host exists, is patched, has restricted administrative access and is inventoried.
- [ ] DNS A/AAAA records point to the production host and ownership is verified.
- [ ] Host firewall permits only required management access and TCP 80/443; application and database ports are not public.
- [ ] Caddy is installed, configured with the real hostname and obtains a valid certificate.
- [ ] WAF is enabled at the edge or an independently managed WAF service; managed rules are in blocking mode after tuning.
- [ ] OIDC issuer, audience, JWKS endpoint, tenant claim and service-client allowlist are configured against the real identity provider.
- [ ] Approval verification service is deployed, authenticates callers, binds approvals to principal, tenant, request ID, plan request ID, goal digest and plan digest, enforces expiry and one-time use, and emits an independent audit record.
- [ ] Capability module contains only reviewed handlers, explicit read/write policies, tenant-scoped authorization, bounded timeouts and safe cancellation.
- [ ] Provider credentials are stored in a secret manager, rotated, least-privileged and verified with a live model request.
- [ ] Encrypted backups are replicated to a separately administered off-host destination; retention and restore access are tested.
- [ ] A restore drill succeeds into an isolated environment and audit-chain verification passes afterward.
- [ ] Independent penetration test is completed by an authorized tester against a written scope; findings are triaged and retested.
- [ ] Load, failure-recovery, privacy/retention and incident-response exercises are recorded.

## Penetration-test scope template

Target only the explicitly authorized production or staging hostnames and IP ranges. Include authentication/session handling, tenant isolation, authorization and approval replay, request validation, rate limiting, provider egress/SSRF, secret exposure, audit integrity, dependency/container posture and backup/restore access. Exclude denial-of-service, destructive actions, social engineering and third-party provider infrastructure unless separately authorized. Record tester, written authorization, dates, source IPs, allowed techniques, emergency contact, stop conditions and evidence-handling rules before testing.

## Acceptance evidence

Record the deployment commit, host inventory, DNS and TLS checks, firewall rules, OIDC configuration identifiers (never secrets), provider probe result, approval-service test result, capability inventory, backup checksum and remote object ID, restore-drill report, penetration-test report and remediation retest. Do not place tokens, passwords, private keys or raw personal data in this repository.
