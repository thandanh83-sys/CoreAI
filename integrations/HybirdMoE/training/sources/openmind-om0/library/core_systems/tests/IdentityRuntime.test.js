import test from "node:test";
import assert from "node:assert/strict";
import { OpenMindIdentityRuntime } from "../identity_runtime.js";

function fixture({ authorize = async () => false } = {}) {
  const records = new Map([
    ["OM-FILE-000001", {
      file_id: "om-file:library/a.js", stable_id: "OM-FILE-000001",
      path: "library/a.js", entity_class: "Agent", domain: "knowledge", role: "worker",
      lifecycle_state: "active"
    }]
  ]);
  const identityRegistry = {
    get: key => records.get(key) || [...records.values()].find(item => item.file_id === key) || null,
    getMetadata: key => {
      const item = identityRegistry.get(key);
      return item ? { fileId: item.file_id, stableId: item.stable_id, domain: item.domain, role: item.role } : null;
    },
    getRelationships: key => identityRegistry.get(key)
      ? { fileId: identityRegistry.get(key).file_id, relations: ["om-file:library/b.js"] }
      : null,
    getSummary: () => ({ loaded: true, fileCount: 1 })
  };
  const participants = [
    { id: "agent:a", fileId: "om-file:library/a.js" },
    { id: "agent:b", fileId: "om-file:library/a.js" }
  ];
  const messageBus = {
    listParticipants: () => participants,
    getStatus: () => ({ status: "registered" }),
    request: async args => ({ ok: true, status: "delivered", payload: args.payload }),
    register: participant => participant
  };
  return { runtime: new OpenMindIdentityRuntime({ identityRegistry, messageBus, authorize }), participants };
}

test("resolves stable file identity and its declared relationships", () => {
  const { runtime } = fixture();
  const result = runtime.identify("OM-FILE-000001");
  assert.equal(result.ok, true);
  assert.equal(result.identity.fileId, "om-file:library/a.js");
  assert.deepEqual(result.relationships.relations, ["om-file:library/b.js"]);
  assert.equal(runtime.identify("OM-FILE-999999").code, "IDENTITY_NOT_FOUND");
});

test("resolves participant IDs and exposes fail-closed permission checks", async () => {
  const { runtime } = fixture();
  assert.equal(runtime.resolveIdentity("agent:a").kind, "runtime_participant");
  const denied = await runtime.checkPermission({
    principal: { id: "user-1" }, action: "identity.message.send", reference: "OM-FILE-000001"
  });
  assert.equal(denied.allowed, false);
  const allowedRuntime = fixture({ authorize: async () => true }).runtime;
  assert.equal((await allowedRuntime.checkPermission({
    principal: { id: "user-1" }, action: "identity.message.send", reference: "OM-FILE-000001"
  })).status, "allowed");
});

test("denies messages by default when host authorization is absent", async () => {
  const { runtime } = fixture();
  const result = await runtime.sendMessage({
    principal: { id: "user-1" }, from: "agent:a", to: "agent:b",
    type: "agent.request", payload: { task: "lookup" }
  });
  assert.equal(result.code, "IDENTITY_MESSAGE_PERMISSION_DENIED");
});

test("sends messages only after host authorization", async () => {
  const { runtime } = fixture({ authorize: async ({ action }) => action === "identity.message.send" });
  const result = await runtime.sendMessage({
    principal: { id: "user-1" }, from: "agent:a", to: "agent:b",
    type: "agent.request", payload: { task: "lookup" }
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.payload, { task: "lookup" });
});



test("legacy cross-Master operations fail closed without consulting host authorization", async () => {
  let authorizationCalls = 0;
  const { runtime } = fixture({
    authorize: async () => { authorizationCalls += 1; return true; }
  });
  const parallel = await runtime.planAcrossDomains({
    principal: { id: "user-1" },
    goal: "research and review"
  });
  const independent = await runtime.runIndependentTasks({
    principal: { id: "user-1" },
    tasks: [{ id: "task-1", goal: "research" }]
  });
  assert.equal(parallel.code, "SINGLE_INTELLIGENCE_ONLY");
  assert.equal(independent.code, "SINGLE_INTELLIGENCE_ONLY");
  assert.equal(authorizationCalls, 0);
});

test("identity runtime rejects injected Master Council objects", () => {
  const { runtime } = fixture();
  const identityRegistry = runtime.identityRegistry;
  const messageBus = runtime.messageBus;
  assert.throws(
    () => new OpenMindIdentityRuntime({
      identityRegistry,
      messageBus,
      masterCouncil: { listMasters() {}, planTogether() {}, runIndependent() {} }
    }),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
});
