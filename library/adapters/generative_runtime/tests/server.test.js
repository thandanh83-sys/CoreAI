import test from "node:test";
import assert from "node:assert/strict";
import {createGenerativeApiServer} from "../server.js";

async function withServer(options, run) {
  const server = createGenerativeApiServer(options);
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try { await run("http://127.0.0.1:" + address.port); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

const envelope = {
  schemaVersion: "1.0",
  requestId: "api-request-1",
  source: "web",
  createdAt: "2026-12-01T00:00:00Z",
  actor: {type: "user", id: "user-1"},
  task: {mode: "sync", description: "Hello", intent: "generative.reply"},
  input: {parts: [{type: "text", text: "Hello"}]}
};

test("requires host authentication and never trusts forwarded identity headers", async () => {
  let received = null;
  const runtime = {async handle(_envelope, options) {received = options.principal; return {ok: true};}};
  const hostAdapter = {
    async authenticate(request) {
      assert.equal(request.headers["x-forwarded-user"], "admin");
      return null;
    },
    async checkReady() {return {ready: true};}
  };
  await withServer({runtime, hostAdapter}, async base => {
    const response = await fetch(base + "/v1/requests", {
      method: "POST",
      headers: {"content-type": "application/json", "x-forwarded-user": "admin"},
      body: JSON.stringify(envelope)
    });
    assert.equal(response.status, 401);
    assert.equal(received, null);
  });
});

test("passes only host-authenticated principal and plan approval to runtime", async () => {
  const hostAdapter = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async getPlanApproval() {return {opaqueApproval: "host-resolved"};},
    async checkReady() {return {ready: true};}
  };
  let received = null;
  const runtime = {async handle(_envelope, options) {received = options; return {ok: true, status: "completed"};}};
  await withServer({runtime, hostAdapter}, async base => {
    const response = await fetch(base + "/v1/requests", {
      method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(envelope)
    });
    assert.equal(response.status, 200);
    assert.equal(received.principal.id, "user-1");
    assert.equal(received.planApproval.opaqueApproval, "host-resolved");
  });
});

test("enforces content type, body size and readiness", async () => {
  const hostAdapter = {
    async authenticate() {return {type: "service", id: "svc-1"};},
    async checkReady() {return {ready: false};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter, maxBodyBytes: 1024}, async base => {
    const ready = await fetch(base + "/health/ready");
    assert.equal(ready.status, 503);
    const wrongType = await fetch(base + "/v1/requests", {method: "POST", body: "{}"});
    assert.equal(wrongType.status, 415);
    const tooLarge = await fetch(base + "/v1/requests", {
      method: "POST", headers: {"content-type": "application/json"},
      body: JSON.stringify({...envelope, input: {parts: [{type: "text", text: "x".repeat(1500)}]}})
    });
    assert.equal(tooLarge.status, 413);
  });
});

test("rejects unsupported routes and malformed JSON after authentication", async () => {
  const hostAdapter = {
    async authenticate() {return {type: "service", id: "svc-1"};},
    async checkReady() {return {ready: true};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter}, async base => {
    assert.equal((await fetch(base + "/admin")).status, 404);
    const malformed = await fetch(base + "/v1/requests", {
      method: "POST", headers: {"content-type": "application/json"}, body: "{"
    });
    assert.equal(malformed.status, 400);
  });
});


test("uploads a tenant-scoped asset only after host authentication", async () => {
  let stored = null;
  const hostAdapter = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async storeAsset(input) {
      stored = input;
      return {assetId: "00000000-0000-4000-8000-000000000001", sha256: "a".repeat(64)};
    },
    async checkReady() {return {ready: true};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter}, async base => {
    const response = await fetch(base + "/v1/assets?mediaType=document", {
      method: "POST",
      headers: {"content-type": "text/plain", "x-file-name": "notes.txt"},
      body: "OpenMind asset"
    });
    assert.equal(response.status, 201);
    const payload = await response.json();
    assert.equal(payload.asset.type, "asset_ref");
    assert.equal(payload.asset.mediaType, "document");
    assert.equal(payload.asset.assetId, "00000000-0000-4000-8000-000000000001");
    assert.equal(stored.principal.tenantId, "tenant-1");
    assert.equal(stored.content.toString(), "OpenMind asset");
    assert.equal(stored.fileName, "notes.txt");
    assert.equal(typeof stored.requestId, "string");
  });
});

test("rejects unauthenticated and unsupported multimodal uploads before storage", async () => {
  let writes = 0;
  const hostAdapter = {
    async authenticate() {return null;},
    async storeAsset() {writes += 1; return {};},
    async checkReady() {return {ready: false};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter}, async base => {
    const unauthenticated = await fetch(base + "/v1/assets?mediaType=image", {
      method: "POST", headers: {"content-type": "image/png"}, body: "not-an-image"
    });
    assert.equal(unauthenticated.status, 401);
    assert.equal(writes, 0);
  });
  const authenticated = {
    ...hostAdapter,
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};}
  };
  await withServer({runtime, hostAdapter: authenticated}, async base => {
    const unsupported = await fetch(base + "/v1/assets?mediaType=image", {
      method: "POST", headers: {"content-type": "text/plain"}, body: "not-an-image"
    });
    assert.equal(unsupported.status, 415);
    assert.equal(writes, 0);
  });
});

test("enforces the independent multimodal upload byte limit", async () => {
  let writes = 0;
  const hostAdapter = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async storeAsset() {writes += 1; return {};},
    async checkReady() {return {ready: true};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter, maxAssetBytes: 1024}, async base => {
    const response = await fetch(base + "/v1/assets?mediaType=document", {
      method: "POST", headers: {"content-type": "text/plain"},
      body: "x".repeat(1200)
    });
    assert.equal(response.status, 413);
    assert.equal(writes, 0);
  });
});
