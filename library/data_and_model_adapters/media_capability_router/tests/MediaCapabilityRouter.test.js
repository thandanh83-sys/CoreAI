import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { MediaCapabilityRouter } from "../index.js";

const principal = { type: "user", id: "user-1", tenantId: "tenant-1" };
const requestId = "request-0001";

function makeRouter(overrides = {}) {
  return new MediaCapabilityRouter({
    resolveAsset: async ({ assetId, mediaType, tenantId }) => ({
      assetId, mediaType, content: Buffer.from("sample-media"), tenantId
    }),
    ...overrides
  });
}

test("resolves an opaque asset within the authenticated tenant and returns bounded text", async () => {
  let observed = null;
  const router = makeRouter();
  router.register({
    id: "local-audio-transcriber",
    mediaTypes: ["audio"],
    operation: "transcribe-audio",
    handler: async input => {
      observed = input;
      return { text: "Xin chào OpenMind." };
    }
  });
  const result = await router.processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "audio" },
    principal, requestId
  });
  assert.equal(result.ok, true);
  assert.equal(result.text, "Xin chào OpenMind.");
  assert.equal(observed.mediaType, "audio");
  assert.equal(observed.principal.tenantId, "tenant-1");
});

test("rejects absent adapters, mismatched assets and bad hashes", async () => {
  assert.equal((await makeRouter().processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "image" }, principal, requestId
  })).code, "MEDIA_ADAPTER_UNAVAILABLE");

  const mismatch = makeRouter({ resolveAsset: async () => ({ mediaType: "audio", content: "x" }) });
  mismatch.register({ id: "image-reader", mediaTypes: ["image"], handler: async () => "image" });
  assert.equal((await mismatch.processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "image" }, principal, requestId
  })).code, "MEDIA_ASSET_TYPE_MISMATCH");

  const router = makeRouter();
  router.register({ id: "image-reader", mediaTypes: ["image"], handler: async () => "caption" });
  const wrongHash = "0".repeat(64);
  assert.equal((await router.processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "image", sha256: wrongHash }, principal, requestId
  })).code, "MEDIA_ASSET_HASH_MISMATCH");
});

test("checks size, principal, cancellation and handler output", async () => {
  assert.equal((await makeRouter().processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "audio" }, principal: null, requestId
  })).code, "TRUSTED_MEDIA_PRINCIPAL_REQUIRED");

  const cancelled = new AbortController();
  cancelled.abort();
  assert.equal((await makeRouter().processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "audio" }, principal, requestId, signal: cancelled.signal
  })).code, "MEDIA_REQUEST_ABORTED");

  const large = makeRouter({ maxAssetBytes: 2 });
  large.register({ id: "audio-reader", mediaTypes: ["audio"], handler: async () => "text" });
  assert.equal((await large.processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "audio" }, principal, requestId
  })).code, "MEDIA_ASSET_TOO_LARGE");

  const invalid = makeRouter();
  invalid.register({ id: "audio-reader", mediaTypes: ["audio"], handler: async () => ({ raw: "not text" }) });
  assert.equal((await invalid.processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "audio" }, principal, requestId
  })).code, "MEDIA_ADAPTER_INVALID_OUTPUT");
});

test("verifies the supplied asset digest before calling a media adapter", async () => {
  const content = Buffer.from("sample-media");
  const router = makeRouter();
  let calls = 0;
  router.register({ id: "audio-reader", mediaTypes: ["audio"], handler: async () => { calls += 1; return "transcribed"; } });
  const digest = createHash("sha256").update(content).digest("hex");
  const result = await router.processAssetPart({
    part: { type: "asset_ref", assetId: "asset-1", mediaType: "audio", sha256: digest },
    principal, requestId
  });
  assert.equal(result.ok, true);
  assert.equal(calls, 1);
});
