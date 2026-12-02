import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createGenerativeApiServer} from "../server.js";
import {FederatedHttpTransportHub} from "../../../core_systems/identity_message_bus.js";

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

test("mounts the authenticated federation transport behind the internal HTTP endpoint",async()=>{
  const secret="test-federation-secret-that-is-long-enough-123456";
  let received=null;
  const receiver=new FederatedHttpTransportHub({
    nodeId:"server-b",
    peers:[{id:"server-a",url:"https://server-a.example/messages",secret,participantIds:["agent:a"]}]
  });
  const target=receiver.connect("agent:b");
  target.subscribe(message=>{received=message;});
  const runtime={handle:async()=>({ok:true}),masterCouncil:{messageBus:{transportHub:receiver}}};
  const hostAdapter={
    async authenticate(){return null;},
    async checkReady(){return {ready:true};}
  };
  await withServer({runtime,hostAdapter},async base=>{
    const sender=new FederatedHttpTransportHub({
      nodeId:"server-a",
      peers:[{id:"server-b",url:"https://server-b.example/messages",secret,participantIds:["agent:b"]}],
      fetchImpl:async(_url,init)=>fetch(base+"/internal/federation/messages",{
        method:"POST",headers:init.headers,body:init.body
      })
    });
    const source=sender.connect("agent:a");
    source.send({kind:"event",type:"agent.message",from:"agent:a",to:"agent:b",data:{text:"arrived through the API"},requestId:"server-ingress-1"});
    await new Promise(resolve=>setTimeout(resolve,20));
    assert.equal(received?.data?.text,"arrived through the API");
    const wrongMethod=await fetch(base+"/internal/federation/messages");
    assert.equal(wrongMethod.status,405);
    const wrongType=await fetch(base+"/internal/federation/messages",{
      method:"POST",headers:{"content-type":"text/plain"},body:"{}"
    });
    assert.equal(wrongType.status,415);
    source.close();sender.close();
  });
  target.close();receiver.close();
});

test("returns unavailable when federation ingress has no configured transport hub",async()=>{
  const runtime={async handle(){return {ok:true};}};
  const hostAdapter={
    async authenticate(){return null;},
    async checkReady(){return {ready:true};}
  };
  await withServer({runtime,hostAdapter},async base=>{
    const response=await fetch(base+"/internal/federation/messages",{
      method:"POST",headers:{"content-type":"application/json"},body:"{}"
    });
    assert.equal(response.status,503);
    assert.equal((await response.json()).code,"FEDERATION_TRANSPORT_UNAVAILABLE");
  });
});

test("retrieves authenticated audio assets with integrity verification", async () => {
  const assetId = "00000000-0000-4000-8000-000000000001";
  const audio = Buffer.alloc(44);
  audio.write("RIFF", 0);
  audio.write("WAVE", 8);
  const sha256 = createHash("sha256").update(audio).digest("hex");
  let received = null;
  const hostAdapter = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async getAsset(input) {
      received = input;
      return {assetId, mediaType: "audio", contentType: "audio/wav", content: audio, sha256};
    },
    async checkReady() {return {ready: true};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter}, async base => {
    const response = await fetch(base + "/v1/assets/" + assetId);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "audio/wav");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.equal(response.headers.get("content-disposition"), "inline");
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), audio);
    assert.equal(received.assetId, assetId);
    assert.equal(received.principal.tenantId, "tenant-1");
  });
});

test("asset retrieval fails closed when host storage is unavailable or integrity fails", async () => {
  const assetId = "00000000-0000-4000-8000-000000000001";
  const runtime = {async handle() {return {ok: true};}};
  const unavailable = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async checkReady() {return {ready: true};}
  };
  await withServer({runtime, hostAdapter: unavailable}, async base => {
    assert.equal((await fetch(base + "/v1/assets/" + assetId)).status, 503);
  });
  const invalid = {
    ...unavailable,
    async getAsset() {
      return {assetId, mediaType: "audio", contentType: "audio/wav", content: Buffer.from("bad"), sha256: "0".repeat(64)};
    }
  };
  await withServer({runtime, hostAdapter: invalid}, async base => {
    const response = await fetch(base + "/v1/assets/" + assetId);
    assert.equal(response.status, 503);
    assert.equal((await response.json()).code, "MEDIA_ASSET_INTEGRITY_FAILED");
  });
});

test("allows credentialed CORS only for exact configured origins", async () => {
  const origin = "https://assistant.example.com";
  const hostAdapter = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async checkReady() {return {ready: true};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter, allowedOrigins: [origin]}, async base => {
    const preflight = await fetch(base + "/v1/assets?mediaType=audio", {
      method: "OPTIONS",
      headers: {origin, "access-control-request-method": "POST", "access-control-request-headers": "content-type,x-file-name"}
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
    assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");
    assert.match(preflight.headers.get("access-control-allow-methods"), /POST/);
    const health = await fetch(base + "/health/live", {headers: {origin}});
    assert.equal(health.headers.get("access-control-allow-origin"), origin);
    const simpleCrossOrigin = await fetch(base + "/health/live", {headers: {origin: "https://evil.example"}});
    assert.equal(simpleCrossOrigin.status, 200);
    assert.equal(simpleCrossOrigin.headers.get("access-control-allow-origin"), null);
    const denied = await fetch(base + "/v1/requests", {method:"OPTIONS",headers:{origin:"https://evil.example","access-control-request-method":"POST"}});
    assert.equal(denied.status, 403);
  });
});

test("rejects wildcard and non-origin CORS configuration", () => {
  const runtime = {async handle() {return {ok: true};}};
  const hostAdapter = {async authenticate() {return null;}, async checkReady() {return {ready: true};}};
  assert.throws(() => createGenerativeApiServer({runtime, hostAdapter, allowedOrigins: ["*"]}), TypeError);
  assert.throws(() => createGenerativeApiServer({runtime, hostAdapter, allowedOrigins: ["https://example.com/path"]}), TypeError);
});

test("indexes uploaded documents when the host enables a document ingestor", async () => {
  const assetId = "00000000-0000-4000-8000-000000000002";
  let ingested = null;
  const hostAdapter = {
    async authenticate() {return {type: "user", id: "user-1", tenantId: "tenant-1"};},
    async storeAsset({fileName, mediaType}) {
      assert.equal(mediaType, "document");
      return {assetId, mediaType, sha256: "a".repeat(64), fileName};
    },
    async ingestDocument(input) {
      ingested = input;
      return {ok: true, status: "completed", chunkCount: 2};
    },
    async checkReady() {return {ready: true};}
  };
  const runtime = {async handle() {return {ok: true};}};
  await withServer({runtime, hostAdapter}, async base => {
    const response = await fetch(base + "/v1/assets?mediaType=document", {
      method: "POST",
      headers: {"content-type": "text/plain", "x-file-name": "notes.txt"},
      body: "OpenMind document body"
    });
    const data = await response.json();
    assert.equal(response.status, 201);
    assert.equal(data.asset.fileName, "notes.txt");
    assert.equal(data.ingestion.ok, true);
    assert.equal(ingested.asset.assetId, assetId);
    assert.equal(ingested.fileName, "notes.txt");
    assert.equal(ingested.principal.tenantId, "tenant-1");
  });
});
