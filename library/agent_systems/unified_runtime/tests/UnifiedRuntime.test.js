import test from "node:test";
import assert from "node:assert/strict";
import {UnifiedRuntime} from "../index.js";

const envelope = () => ({
  schemaVersion: "1.0", requestId: "request-0001", source: "web",
  createdAt: "2026-12-01T00:00:00Z",
  actor: {type: "user", id: "user-1"},
  task: {mode: "sync", description: "Summarize a document", intent: "summarize"},
  input: {parts: [{type: "text", text: "Example"}]}
});
const principal = {type: "user", id: "user-1", scopeId: "scope-1"};
function setup(overrides = {}) {
  const calls = [];
  const deps = {
    requestValidator: {assertAuthenticatedPrincipal: (request, actor) => {
      if (request.actor.id !== actor.id) throw Object.assign(new Error("mismatch"), {code: "ACTOR_MISMATCH"});
      return actor;
    }},
    platformProfiler: {profile: async () => ({platform: "web"})},
    ingressSecurityProxy: {inspect: async () => ({allowed: true})},
    metaOrchestrator: {plan: async () => ({ok: true, digest: "digest-1", plan: {nodes: []}})},
    specialistAI: {evaluate: async () => ({observations: ["analysis"]})},
    agentBotDispatcher: {evaluate: async () => ({proposals: ["candidate"]})},
    contextRanker: {synthesize: async () => ({goal: "summary", evidence: []})},
    governanceGate: {evaluate: async () => ({decision: "allow", approval: "signed-approval"})},
    hostAgent: {runApprovedPlan: async (approved) => {
      calls.push(["execute", approved.planDigest]);
      return {ok: true, status: "completed", runId: "run-1"};
    }},
    outputEgress: {process: async () => ({text: "done"})},
    auditLogger: {record: async event => {calls.push(["audit", event.decision]);}},
    ...overrides
  };
  return {runtime: new UnifiedRuntime(deps), calls};
}

test("executes only after authenticated request, ingress and governance approval", async () => {
  const {runtime, calls} = setup();
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.ok, true);
  assert.equal(result.output.text, "done");
  assert.ok(calls.findIndex(item => item[0] === "audit" && item[1] === "allowed") <
    calls.findIndex(item => item[0] === "execute"));
});

test("rejects actor mismatch before any runtime stage", async () => {
  const {runtime} = setup();
  const result = await runtime.handle(envelope(), {trustedPrincipal: {...principal, id: "other"}});
  assert.equal(result.code, "ACTOR_MISMATCH");
  assert.equal(result.stage, "request-preflight");
});

test("denies execution when ingress rejects the request", async () => {
  let executed = false;
  const {runtime} = setup({
    ingressSecurityProxy: {inspect: async () => ({allowed: false, code: "ORIGIN_DENIED"})},
    hostAgent: {runApprovedPlan: async () => {executed = true; return {ok: true};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.code, "ORIGIN_DENIED");
  assert.equal(executed, false);
});

test("specialist and bot outputs remain proposals when governance denies", async () => {
  let executed = false;
  const {runtime} = setup({
    governanceGate: {evaluate: async () => ({decision: "deny", reasonCode: "policy-denied"})},
    hostAgent: {runApprovedPlan: async () => {executed = true; return {ok: true};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.status, "safe_failure");
  assert.equal(result.code, "GOVERNANCE_DENIED");
  assert.equal(executed, false);
});

test("bounds governance revision and requires an explicit revised plan", async () => {
  let revisions = 0;
  const {runtime} = setup({
    maxFeedbackRounds: 1,
    metaOrchestrator: {
      plan: async () => ({ok: true, plan: {nodes: []}}),
      revise: async () => {revisions += 1; return {ok: true, plan: {nodes: []}};}
    },
    governanceGate: {evaluate: async () => ({decision: "revise", reasonCode: "missing-evidence"})}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(revisions, 1);
  assert.equal(result.code, "GOVERNANCE_REVISION_EXHAUSTED");
});

test("fails closed when audit append fails before execution", async () => {
  let executed = false;
  const {runtime} = setup({
    auditLogger: {record: async event => {
      if (event.decision === "allowed") throw new Error("ledger unavailable");
    }},
    hostAgent: {runApprovedPlan: async () => {executed = true; return {ok: true};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.code, "AUDIT_UNAVAILABLE");
  assert.equal(executed, false);
});


test("fails closed for asset references when multimodal adapters are not configured", async () => {
  const request = envelope();
  request.input.parts = [{type: "asset_ref", assetId: "image-1", mediaType: "image"}];
  const {runtime} = setup();
  const result = await runtime.handle(request, {trustedPrincipal: principal});
  assert.equal(result.code, "MODALITY_ADAPTER_UNAVAILABLE");
  assert.equal(result.stage, "multimodal");
});

test("processes scoped media before planning and passes extracted results to HostAgent", async () => {
  const request = envelope();
  request.input.parts = [{type: "asset_ref", assetId: "audio-1", mediaType: "audio"}];
  let plannedInput;
  let executedInput;
  const {runtime} = setup({
    multimodalProcessor: {processParts: async ({scopeId, parts}) => {
      assert.equal(scopeId, "scope-1");
      assert.equal(parts[0].assetId, "audio-1");
      return {ok: true, results: [{index: 0, type: "asset_result", mediaType: "audio", output: {transcript: "hello"}}]};
    }},
    metaOrchestrator: {plan: async ({input}) => {
      plannedInput = input;
      return {ok: true, digest: "digest-1", plan: {nodes: []}};
    }},
    hostAgent: {runApprovedPlan: async (_approved, {input}) => {
      executedInput = input;
      return {ok: true, status: "completed", runId: "run-1"};
    }}
  });
  const result = await runtime.handle(request, {trustedPrincipal: principal});
  assert.equal(result.ok, true);
  assert.equal(plannedInput.parts[0].output.transcript, "hello");
  assert.equal(executedInput.parts[0].output.transcript, "hello");
});


test("exposes the platform adapter contract using the host-authenticated principal", async () => {
  const {runtime} = setup();
  const result = await runtime.handlePlatformRequest(envelope(), {principal});
  assert.equal(result.ok, true);
  assert.equal(result.status, "completed");
});


test("approved response and planning actions never cross the HostAgent side-effect boundary", async () => {
  for (const action of ["respond", "plan"]) {
    let executed = false;
    const {runtime} = setup({
      metaOrchestrator: {plan: async () => ({ok: true, action, plan: {nodes: []}, digest: "safe-digest"})},
      hostAgent: {runApprovedPlan: async () => {executed = true; return {ok: true};}}
    });
    const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
    assert.equal(result.ok, true);
    assert.equal(result.execution.status, "not_required");
    assert.equal(executed, false);
  }
});

test("execution fails closed when a durable audit adapter is not configured", async () => {
  let executed = false;
  const {runtime} = setup({
    auditLogger: null,
    hostAgent: {runApprovedPlan: async () => {executed = true; return {ok: true};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.code, "AUDIT_UNAVAILABLE");
  assert.equal(executed, false);
});

test("execution action fails closed when HostAgent is not configured", async () => {
  const {runtime} = setup({hostAgent: null});
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.code, "HOST_AGENT_UNAVAILABLE");
});

test("stops before ingress and intelligence when platform profiling fails", async () => {
  let ingressCalls = 0;
  let specialistCalls = 0;
  const {runtime} = setup({
    platformProfiler: {profile: async () => ({ok: false, code: "PLATFORM_RUNTIME_FACTS_UNAVAILABLE"})},
    ingressSecurityProxy: {inspect: async () => {ingressCalls += 1; return {allowed: true};}},
    specialistAI: {evaluate: async () => {specialistCalls += 1; return {};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.ok, false);
  assert.equal(result.code, "PLATFORM_RUNTIME_FACTS_UNAVAILABLE");
  assert.equal(result.stage, "platform-profiler");
  assert.equal(ingressCalls, 0);
  assert.equal(specialistCalls, 0);
});


test("production mode fails closed before orchestration when shared audit health is unavailable", async () => {
  let profiled = false;
  const {runtime} = setup({
    requireDistributedAudit: true,
    auditLogger: {
      async record() {},
      async healthCheck() {return {ok: false, code: "AUDIT_LEDGER_PRIVILEGE_MISMATCH"};}
    },
    platformProfiler: {profile: async () => {profiled = true; return {platform: "web"};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.code, "AUDIT_UNAVAILABLE");
  assert.equal(result.stage, "audit-preflight");
  assert.equal(profiled, false);
});

test("production mode accepts a healthy distributed audit adapter before processing", async () => {
  const {runtime} = setup({
    requireDistributedAudit: true,
    auditLogger: {
      async record() {},
      async healthCheck() {return {ok: true, status: "ready"};}
    }
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.ok, true);
});

test("retrieves tenant-scoped document passages before planning and labels them untrusted", async () => {
  let plannedInput;
  let plannedContext;
  const {runtime} = setup({
    contextRetriever: {
      async retrieve({query, principal: trusted}) {
        assert.equal(query, "Example");
        assert.equal(trusted.scopeId, "scope-1");
        return {ok: true, matches: [{
          title: "Study Notes", sourceUri: "asset://document-1", documentId: "document-1",
          chunkIndex: 0, score: 0.91, text: "Relevant source passage"
        }]};
      }
    },
    metaOrchestrator: {
      async plan({input, context}) {
        plannedInput = input;
        plannedContext = context;
        return {ok: true, digest: "digest-1", plan: {nodes: []}};
      }
    }
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.ok, true);
  const evidence = plannedInput.parts.find(part => part.source === "document-rag");
  assert.match(evidence.text, /untrusted evidence/);
  assert.match(evidence.text, /Relevant source passage/);
  assert.equal(evidence.trusted, false);
  assert.equal(plannedContext.retrievedSources[0].sourceUri, "asset://document-1");
});

test("fails closed when configured document retrieval is unavailable", async () => {
  let planned = false;
  const {runtime} = setup({
    contextRetriever: {retrieve: async () => ({ok: false, code: "QDRANT_UNAVAILABLE"})},
    metaOrchestrator: {plan: async () => {planned = true; return {ok: true, plan: {nodes: []}};}}
  });
  const result = await runtime.handle(envelope(), {trustedPrincipal: principal});
  assert.equal(result.status, "safe_failure");
  assert.equal(result.code, "QDRANT_UNAVAILABLE");
  assert.equal(result.stage, "knowledge-retrieval");
  assert.equal(planned, false);
});
