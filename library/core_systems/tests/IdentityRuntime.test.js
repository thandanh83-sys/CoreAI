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
  const masterCouncil = {
    resolveAll: () => [{ id: "master:knowledge", domain: "knowledge" }, { id: "master:quality", domain: "quality" }],
    resolve: () => ({ id: "master:knowledge", domain: "knowledge" }),
    listMasters: () => [{ id: "master:knowledge", domain: "knowledge" }, { id: "master:quality", domain: "quality" }],
    planTogether: async goal => ({ ok: true, mode: "parallel-domain-planning", goal }),
    runIndependent: async tasks => ({ ok: true, mode: "independent-master-execution", tasks })
  };
  return { runtime: new OpenMindIdentityRuntime({ identityRegistry, messageBus, masterCouncil, authorize }), participants };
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

test("parallel planning requires authorization and delegates to matched Masters", async () => {
  const denied = fixture();
  assert.equal((await denied.runtime.planAcrossDomains({
    principal: { id: "user-1" }, goal: "research and review"
  })).code, "PARALLEL_MASTER_PERMISSION_DENIED");

  const allowed = fixture({ authorize: async ({ action }) => action === "master.plan.parallel" });
  const result = await allowed.runtime.planAcrossDomains({
    principal: { id: "user-1" }, goal: "research and review"
  });
  assert.equal(result.mode, "parallel-domain-planning");
});

test("independent task execution requires authorization and propagates principal", async () => {
  const { runtime } = fixture({ authorize: async ({ action }) => action === "master.task.delegate" });
  const result = await runtime.runIndependentTasks({
    principal: { id: "user-1" },
    tasks: [{ id: "research", goal: "search", masterId: "master:knowledge" }]
  });
  assert.equal(result.mode, "independent-master-execution");
  assert.equal(result.tasks[0].options.principal.id, "user-1");
});
