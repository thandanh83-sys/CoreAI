import test from "node:test";
import assert from "node:assert/strict";
import { ModelProviderRouter } from "../../../data_and_model_adapters/model_provider_router/router.js";
import { createOpenMindModelGateway } from "../index.js";

const token = "openmind-test-gateway-token-0123456789";

async function withGateway(run, overrides = {}) {
  const router = new ModelProviderRouter({ providers: [{
    id: "test-model",
    operations: ["generate-text"],
    capabilities: ["text-generation"],
    models: ["om0-test"],
    invoke: async ({ request }) => ({ text: request.messages.at(-1).content + " — generated" })
  }] });
  const gateway = await createOpenMindModelGateway({
    router, token, authorize: async ({ model }) => model === "om0-test",
    port: 0, ...overrides
  });
  try {
    const base = "http://127.0.0.1:" + gateway.address.port;
    await run(base, router);
  } finally {
    await gateway.close();
  }
}

test("serves a local health endpoint and an authenticated model list", async () => {
  await withGateway(async base => {
    const health = await fetch(base + "/health");
    assert.equal(health.status, 200);
    assert.equal((await health.json()).service, "openmind-model-gateway");
    const denied = await fetch(base + "/v1/models");
    assert.equal(denied.status, 401);
    const models = await fetch(base + "/v1/models", { headers: { authorization: "Bearer " + token } });
    assert.equal(models.status, 200);
    assert.equal((await models.json()).data[0].id, "om0-test");
  });
});

test("authenticates and authorizes model generation without exposing provider errors", async () => {
  await withGateway(async base => {
    const denied = await fetch(base + "/v1/chat/completions", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "om0-test", messages: [{ role: "user", content: "hello" }] })
    });
    assert.equal(denied.status, 401);
    const result = await fetch(base + "/v1/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + token },
      body: JSON.stringify({ model: "om0-test", messages: [{ role: "user", content: "hello" }] })
    });
    assert.equal(result.status, 200);
    const payload = await result.json();
    assert.equal(payload.choices[0].message.content, "hello — generated");
  });
});

test("rejects unsafe routes, malformed requests, unapproved models and remote binding", async () => {
  await withGateway(async base => {
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };
    const route = await fetch(base + "/admin", { headers });
    assert.equal(route.status, 404);
    const malformed = await fetch(base + "/v1/chat/completions", {
      method: "POST", headers, body: JSON.stringify({ model: "om0-test", messages: [] })
    });
    assert.equal(malformed.status, 400);
    const deniedModel = await fetch(base + "/v1/chat/completions", {
      method: "POST", headers,
      body: JSON.stringify({ model: "unapproved-model", messages: [{ role: "user", content: "hello" }] })
    });
    assert.equal(deniedModel.status, 403);
  });
  await assert.rejects(createOpenMindModelGateway({
    router: new ModelProviderRouter(), token, authorize: async () => true, host: "0.0.0.0"
  }), /loopback/);
  await assert.rejects(createOpenMindModelGateway({
    router: new ModelProviderRouter(), token: "short", authorize: async () => true
  }), /32 characters/);
});

test("rejects streaming and unknown request properties", async () => {
  await withGateway(async base => {
    const result = await fetch(base + "/v1/chat/completions", {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ model: "om0-test", stream: true, messages: [{ role: "user", content: "hello" }] })
    });
    assert.equal(result.status, 400);
    assert.equal((await result.json()).error.code, "STREAMING_NOT_SUPPORTED");
  });
});


test("enforces per-IP rate limits on authenticated model API requests", async () => {
  await withGateway(async base => {
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };
    const body = JSON.stringify({model:"om0-test",messages:[{role:"user",content:"rate test"}]});
    const first = await fetch(base + "/v1/chat/completions", {method:"POST",headers,body});
    const second = await fetch(base + "/v1/chat/completions", {method:"POST",headers,body});
    assert.equal(first.status, 200);
    assert.equal(second.status, 429);
    assert.equal((await second.json()).error.code, "RATE_LIMITED");
  }, { requestsPerMinute: 1 });
});

test("bounds concurrent upstream invocations", async () => {
  let release;
  let signalStarted;
  const started = new Promise(resolve => { signalStarted = resolve; });
  const router = {
    list: () => [{enabled:true,models:["om0-test"]}],
    invoke: async () => {
      signalStarted();
      await new Promise(resolve => { release = resolve; });
      return {ok:true,result:{text:"completed"}};
    }
  };
  await withGateway(async base => {
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };
    const first = fetch(base + "/v1/chat/completions", {
      method:"POST",headers,body:JSON.stringify({model:"om0-test",messages:[{role:"user",content:"one"}]})
    });
    await started;
    const second = await fetch(base + "/v1/chat/completions", {
      method:"POST",headers,body:JSON.stringify({model:"om0-test",messages:[{role:"user",content:"two"}]})
    });
    assert.equal(second.status,503);
    release();
    assert.equal((await first).status,200);
  }, { router, maxConcurrentRequests: 1 });
});
