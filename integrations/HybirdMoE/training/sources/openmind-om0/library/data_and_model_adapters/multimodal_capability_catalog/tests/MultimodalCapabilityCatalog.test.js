import test from "node:test";
import assert from "node:assert/strict";
import { MultimodalCapabilityCatalog } from "../index.js";

test("media capabilities are frozen and cannot register providers", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  const frozenIds = [
    "vision-understanding", "document-ocr", "image-generation",
    "semantic-retrieval", "speech-recognition", "speech-synthesis",
    "video-understanding", "computer-use"
  ];
  for (const id of frozenIds) {
    assert.equal(catalog.get(id).status, "frozen");
    assert.deepEqual(catalog.availableProviders(id), []);
    assert.throws(() => catalog.registerProvider({
      id: "provider-" + id, capabilities: [id], invoke: async () => ({})
    }), /capability is frozen/);
    assert.equal((await catalog.invoke({ capabilityId: id, providerId: "provider-" + id })).code, "CAPABILITY_FROZEN");
  }
  assert.equal(catalog.list({ domain: "vision" }).length, 1);
});

test("provider can only register capabilities declared in the catalog", () => {
  const catalog = new MultimodalCapabilityCatalog();
  assert.throws(() => catalog.registerProvider({ id: "bad", capabilities: ["not-real"], invoke: async () => ({}) }), /unknown capability/);
});

test("text capability dispatch still requires a registered matching provider", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  catalog.registerProvider({ id: "om0-code", capabilities: ["code-intelligence"], invoke: async ({ input }) => ({ code: input }) });
  assert.deepEqual(await catalog.invoke({ capabilityId: "code-intelligence", providerId: "om0-code", input: "print(1)" }), {
    ok: true, status: "completed", capabilityId: "code-intelligence", providerId: "om0-code", output: { code: "print(1)" }
  });
  assert.equal((await catalog.invoke({ capabilityId: "formal-mathematics", providerId: "om0-code", input: "proof" })).code, "CAPABILITY_PROVIDER_UNAVAILABLE");
});

test("frozen screenshot-based computer-use cannot be enabled by approval", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  assert.throws(() => catalog.registerProvider({
    id: "gui-agent", capabilities: ["computer-use"], invoke: async () => ({ actions: [] })
  }), /capability is frozen/);
  assert.equal((await catalog.invoke({ capabilityId: "computer-use", providerId: "gui-agent", input: {}, context: { approved: true } })).code, "CAPABILITY_FROZEN");
});

test("unknown capabilities and provider failures return structured failures", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  assert.equal((await catalog.invoke({ capabilityId: "missing", providerId: "x" })).code, "UNKNOWN_CAPABILITY");
  catalog.registerProvider({ id: "broken", capabilities: ["code-intelligence"], invoke: async () => { throw new Error("offline"); } });
  assert.equal((await catalog.invoke({ capabilityId: "code-intelligence", providerId: "broken", input: {} })).code, "CAPABILITY_PROVIDER_FAILED");
});
