import test from "node:test";
import assert from "node:assert/strict";
import {createAuthenticator} from "./index.mjs";

const validEnv = {
  OPENMIND_OIDC_ISSUER: "https://identity.example.org/tenant",
  OPENMIND_OIDC_AUDIENCE: "openmind-api",
  OPENMIND_OIDC_JWKS_URL: "https://identity.example.org/tenant/keys",
  OPENMIND_OIDC_TENANT_CLAIM: "tenant_id",
  OPENMIND_REQUIRE_TENANT: "true"
};

test("OIDC adapter rejects missing issuer configuration", async () => {
  await assert.rejects(createAuthenticator({env: {}}), /OPENMIND_OIDC_ISSUER is required/);
});

test("OIDC adapter rejects non-HTTPS JWKS endpoints", async () => {
  await assert.rejects(createAuthenticator({
    env: {...validEnv, OPENMIND_OIDC_JWKS_URL: "http://identity.example.org/keys"}
  }), /must use HTTPS/);
});

test("approval verifier requires URL and token as a pair", async () => {
  await assert.rejects(createAuthenticator({
    env: {...validEnv, OPENMIND_APPROVAL_VERIFY_URL: "https://approval.example.org/verify"}
  }), /must be configured together/);
});

test("missing bearer credentials never produce a principal", async () => {
  const authenticator = await createAuthenticator({env: validEnv});
  assert.equal(await authenticator.authenticate({headers: {}}), null);
});

test("execution approval fails closed when no trusted approval service is configured", async () => {
  const authenticator = await createAuthenticator({env: validEnv});
  assert.equal(await authenticator.verifyPlanApproval({
    approval: {approvalId: "approval-1"},
    principal: {id: "user-1", tenantId: "tenant-1"},
    requestId: "request-1",
    planRequestId: "plan-req-1",
    goalDigest: "a".repeat(64),
    intent: "generative.execute",
    planDigest: "b".repeat(64)
  }), false);
});
