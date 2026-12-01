import test from "node:test";
import assert from "node:assert/strict";
import { PlatformAdapterRegistry } from "../index.js";

const principal = { type: "user", id: "trusted-user", tenantId: "tenant-a" };
function envelope(source = "web", actor = { type: "user", id: "trusted-user", tenantId: "tenant-a" }) {
  return {
    schemaVersion: "1.0",
    requestId: "platform-0001",
    source,
    createdAt: new Date().toISOString(),
    actor,
    task: { mode: "sync", description: "Hello", intent: "generative.reply" },
    input: { parts: [{ type: "text", text: "Xin chào" }] }
  };
}

test("authenticates each registered source before dispatching to the runtime", async () => {
  const calls = [];
  const registry = new PlatformAdapterRegistry({
    runtime: { async handlePlatformRequest(request, options) { calls.push({ request, options }); return { ok: true }; } }
  });
  for (const source of ["web", "cli", "ios", "android", "automation"]) {
    registry.register({ source, authenticate: async () => principal });
    const result = await registry.handle(envelope(source));
    assert.equal(result.ok, true);
  }
  assert.deepEqual(registry.list(), ["android", "automation", "cli", "ios", "web"]);
  assert.equal(calls.length, 5);
  assert.equal(calls[0].options.principal, principal);
});

test("uses only the principal returned by the host authenticator", async () => {
  let observed = null;
  const registry = new PlatformAdapterRegistry({
    runtime: { async handlePlatformRequest(_request, options) { observed = options.principal; return { ok: true }; } }
  });
  registry.register({ source: "web", authenticate: async ({ requestContext }) => {
    assert.equal(requestContext.untrustedPrincipal.id, "attacker");
    return principal;
  } });
  const result = await registry.handle(envelope(), {
    requestContext: { untrustedPrincipal: { type: "user", id: "attacker" } }
  });
  assert.equal(result.ok, true);
  assert.equal(observed, principal);
});

test("fails closed when authentication is missing, throws or returns an invalid principal", async () => {
  const runtime = { async handlePlatformRequest() { throw new Error("must not dispatch"); } };
  const missing = new PlatformAdapterRegistry({ runtime });
  assert.equal((await missing.handle(envelope())).code, "PLATFORM_ADAPTER_NOT_REGISTERED");
  const failing = new PlatformAdapterRegistry({ runtime });
  failing.register({ source: "web", authenticate: async () => { throw new Error("private auth detail"); } });
  assert.equal((await failing.handle(envelope())).code, "PLATFORM_AUTHENTICATION_FAILED");
  const invalid = new PlatformAdapterRegistry({ runtime });
  invalid.register({ source: "web", authenticate: async () => ({ type: "user", id: "" }) });
  assert.equal((await invalid.handle(envelope())).code, "TRUSTED_PLATFORM_PRINCIPAL_REQUIRED");
});

test("rejects unsupported sources and aborted requests", async () => {
  const registry = new PlatformAdapterRegistry({ runtime: { async handlePlatformRequest() { return { ok: true }; } } });
  assert.equal((await registry.handle(envelope("unknown"))).code, "INVALID_PLATFORM_ENVELOPE");
  registry.register({ source: "web", authenticate: async () => principal });
  const controller = new AbortController();
  controller.abort();
  assert.equal((await registry.handle(envelope(), { signal: controller.signal })).code, "PLATFORM_REQUEST_ABORTED");
});
