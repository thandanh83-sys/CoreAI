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
