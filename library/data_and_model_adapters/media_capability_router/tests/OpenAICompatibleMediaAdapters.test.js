import test from "node:test";
import assert from "node:assert/strict";
import {createOpenAICompatibleMediaAdapters} from "../openai-compatible-media-adapters.js";
import {MediaCapabilityRouter} from "../index.js";

function response({ok = true, status = 200, json = null, bytes = null, contentType = "application/json"} = {}) {
  return {
    ok, status,
    headers: {get: name => name.toLowerCase() === "content-type" ? contentType : null},
    async json() {return json;},
    async arrayBuffer() {return bytes || new Uint8Array([1,2,3]).buffer;}
  };
}

test("rejects remote plaintext endpoints and malformed provider configuration", () => {
  assert.throws(() => createOpenAICompatibleMediaAdapters({baseURL: "http://model.example/v1"}), /HTTPS/);
  assert.throws(() => createOpenAICompatibleMediaAdapters({baseURL: "https://model.example/v1", timeoutMs: 0}), /timeoutMs/);
});

test("image adapter sends bounded image data to the configured vision model", async () => {
  let request;
  const adapters = createOpenAICompatibleMediaAdapters({
    baseURL: "https://models.example/v1",
    apiKey: "test-secret",
    fetchImpl: async (url, options) => {
      request = {url, options};
      return response({json: {choices: [{message: {content: "A landscape."}}]}});
    }
  });
  const result = await adapters.image.handler({
    content: Buffer.from([1,2,3]), contentType: "image/png", signal: null
  });
  assert.equal(result.text, "A landscape.");
  assert.equal(request.url, "https://models.example/v1/chat/completions");
  assert.equal(request.options.redirect, "error");
  assert.match(request.options.headers.authorization, /^Bearer /);
  assert.match(JSON.parse(request.options.body).messages[0].content[1].image_url.url, /^data:image\/png;base64,/);
});

test("audio transcription uses multipart upload and returns bounded transcript", async () => {
  let request;
  const adapters = createOpenAICompatibleMediaAdapters({
    baseURL: "https://models.example/v1",
    fetchImpl: async (url, options) => {
      request = {url, options};
      return response({json: {text: "Recognized speech"}});
    }
  });
  const result = await adapters.transcription.handler({
    content: Buffer.from([1,2,3]), contentType: "audio/wav", fileName: "sample.wav"
  });
  assert.equal(result.text, "Recognized speech");
  assert.equal(request.url, "https://models.example/v1/audio/transcriptions");
  assert.ok(request.options.body instanceof FormData);
});

test("audio synthesis returns bytes for tenant-scoped storage by MediaCapabilityRouter", async () => {
  const adapters = createOpenAICompatibleMediaAdapters({
    baseURL: "https://models.example/v1",
    fetchImpl: async () => response({contentType: "audio/mpeg", bytes: new Uint8Array([1,2,3]).buffer})
  });
  const stored = [];
  const router = new MediaCapabilityRouter({
    resolveAsset: async () => {throw new Error("not used");},
    storeGeneratedAsset: async ({content, contentType, principal}) => {
      stored.push({content: Buffer.from(content), contentType, principalId: principal.id});
      const {createHash} = await import("node:crypto");
      return {assetId: "generated-audio-1", sha256: createHash("sha256").update(content).digest("hex")};
    }
  });
  router.register(adapters.synthesis);
  const result = await router.synthesizeAudio({
    text: "Hello", principal: {type: "user", id: "user-1", tenantId: "tenant-1"}, requestId: "req-1"
  });
  assert.equal(result.ok, true);
  assert.equal(result.asset.assetId, "generated-audio-1");
  assert.equal(stored[0].contentType, "audio/mpeg");
  assert.equal(stored[0].principalId, "user-1");
});

test("text document adapter rejects binary PDF instead of pretending to parse it", async () => {
  const adapters = createOpenAICompatibleMediaAdapters({baseURL: "https://models.example/v1"});
  const result = await adapters.textDocument.handler({content: Buffer.from("%PDF-1.7"), contentType: "application/pdf"});
  await assert.rejects(Promise.resolve(result), /only text-based documents/);
});
