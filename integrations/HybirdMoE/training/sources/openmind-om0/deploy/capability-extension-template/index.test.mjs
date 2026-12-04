import test from "node:test";
import assert from "node:assert/strict";
import {createCapabilities, STARTER_CAPABILITY} from "./index.mjs";

const principal = {type: "user", id: "user-1", tenantId: "tenant-1"};

test("starter registers exactly one read-only capability", async () => {
  const capabilities = await createCapabilities({env: {}});
  assert.deepEqual([...capabilities.capabilityHandlers.keys()], [STARTER_CAPABILITY]);
  assert.deepEqual(capabilities.capabilityPolicies.get(STARTER_CAPABILITY), {effect: "read"});
  assert.deepEqual(await capabilities.checkReady(), {
    ok: true, capabilityCount: 1, mode: "read-only-starter"
  });
});

test("text inspection returns bounded metadata without returning source text", async () => {
  const capabilities = await createCapabilities({env: {}});
  const result = await capabilities.capabilityHandlers.get(STARTER_CAPABILITY)({
    principal, input: {text: "OpenMind keeps tenant boundaries."}
  });
  assert.deepEqual(result, {
    ok: true, capability: STARTER_CAPABILITY, characters: 33, words: 4, bytes: 33
  });
  assert.equal(Object.hasOwn(result, "text"), false);
});

test("authorization requires a trusted tenant-scoped principal", async () => {
  const capabilities = await createCapabilities({env: {}});
  const args = {
    capability: STARTER_CAPABILITY,
    capabilityPolicy: capabilities.capabilityPolicies.get(STARTER_CAPABILITY)
  };
  assert.equal(await capabilities.authorizeCapability({...args, principal}), true);
  assert.equal(await capabilities.authorizeCapability({...args, principal: {...principal, tenantId: null}}), false);
  assert.equal(await capabilities.authorizeCapability({...args, principal: {...principal, type: "anonymous"}}), false);
  assert.equal(await capabilities.authorizeCapability({...args, capability: "system.shell", principal}), false);
});

test("tenant enforcement can only be relaxed by explicit deployment configuration", async () => {
  const strict = await createCapabilities({env: {}});
  const relaxed = await createCapabilities({env: {OPENMIND_REQUIRE_TENANT: "false"}});
  const args = {
    capability: STARTER_CAPABILITY,
    capabilityPolicy: {effect: "read"}
  };
  assert.equal(await strict.authorizeCapability({...args, principal: {type: "user", id: "u1"}}), false);
  assert.equal(await relaxed.authorizeCapability({...args, principal: {type: "user", id: "u1"}}), true);
});

test("handler rejects oversized, empty and aborted input", async () => {
  const capabilities = await createCapabilities({env: {}});
  const handler = capabilities.capabilityHandlers.get(STARTER_CAPABILITY);
  assert.equal((await handler({principal, input: "  "})).code, "TEXT_REQUIRED");
  assert.equal((await handler({principal, input: "x".repeat(16_385)})).code, "TEXT_TOO_LARGE");
  assert.equal((await handler({principal, input: "ok", signal: AbortSignal.abort()})).code, "CAPABILITY_ABORTED");
});

test("starter never authorizes write approval", async () => {
  const capabilities = await createCapabilities({env: {}});
  assert.equal(await capabilities.verifyApproval({}), false);
});
