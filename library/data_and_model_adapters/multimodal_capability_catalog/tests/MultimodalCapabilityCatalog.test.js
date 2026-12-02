import test from "node:test";
import assert from "node:assert/strict";
import { MultimodalCapabilityCatalog } from "../index.js";

test("catalog exposes capability descriptors without claiming providers are installed", () => {
  const catalog = new MultimodalCapabilityCatalog();
  assert.equal(catalog.get("document-ocr").status, "adapter_required");
  assert.deepEqual(catalog.availableProviders("document-ocr"), []);
  assert.equal(catalog.list({ domain: "vision" }).length, 1);
});

test("provider can only register capabilities declared in the catalog", () => {
  const catalog = new MultimodalCapabilityCatalog();
  assert.throws(() => catalog.registerProvider({ id: "bad", capabilities: ["not-real"], invoke: async () => ({}) }), /unknown capability/);
});

test("dispatches only through a registered provider mapped to the requested capability", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  catalog.registerProvider({ id: "local-ocr", capabilities: ["document-ocr"], invoke: async ({ input }) => ({ text: input }) });
  assert.deepEqual(await catalog.invoke({ capabilityId: "document-ocr", providerId: "local-ocr", input: "scan" }), {
    ok: true, status: "completed", capabilityId: "document-ocr", providerId: "local-ocr", output: { text: "scan" }
  });
  assert.equal((await catalog.invoke({ capabilityId: "image-generation", providerId: "local-ocr", input: "prompt" })).code, "CAPABILITY_PROVIDER_UNAVAILABLE");
});

test("computer-use actions require explicit approval", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  catalog.registerProvider({ id: "gui-agent", capabilities: ["computer-use"], invoke: async () => ({ actions: [] }) });
  assert.equal((await catalog.invoke({ capabilityId: "computer-use", providerId: "gui-agent", input: {} })).code, "HUMAN_APPROVAL_REQUIRED");
  assert.equal((await catalog.invoke({ capabilityId: "computer-use", providerId: "gui-agent", input: {}, context: { approved: true } })).ok, true);
});

test("unknown capabilities and provider failures return structured failures", async () => {
  const catalog = new MultimodalCapabilityCatalog();
  assert.equal((await catalog.invoke({ capabilityId: "missing", providerId: "x" })).code, "UNKNOWN_CAPABILITY");
  catalog.registerProvider({ id: "broken", capabilities: ["speech-recognition"], invoke: async () => { throw new Error("offline"); } });
  assert.equal((await catalog.invoke({ capabilityId: "speech-recognition", providerId: "broken", input: {} })).code, "CAPABILITY_PROVIDER_FAILED");
});
