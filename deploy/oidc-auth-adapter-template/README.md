# OpenMind OIDC authentication adapter

This adapter validates bearer JWTs against the configured OIDC issuer and remote JWKS. It accepts only RS256 and ES256, validates issuer/audience/expiry/issued-at, requires a tenant claim by default and ignores forwarded identity headers.

## Install

Copy this directory into the read-only extension mount as `auth/`, then run:

```bash
npm install --omit=dev
```

Configure `OPENMIND_OIDC_ISSUER`, `OPENMIND_OIDC_AUDIENCE`, `OPENMIND_OIDC_JWKS_URL` and `OPENMIND_OIDC_TENANT_CLAIM` using values from the actual IdP. Configure `OPENMIND_OIDC_SERVICE_CLIENT_IDS` with the exact `azp` or `client_id` values used for service principals.

The optional approval verifier requires both `OPENMIND_APPROVAL_VERIFY_URL` and `OPENMIND_APPROVAL_VERIFY_TOKEN`. It forwards the approval ID plus principal, tenant, request ID, plan request ID, goal digest, intent and exact plan digest to that trusted HTTPS service. The service must enforce signature/authority, expiration, tenant binding and atomic one-time consumption. If absent or unavailable, plan execution is denied.

This is an adapter implementation, not a created IdP tenant/client. Configure and test the real identity provider before deployment.
