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
  assert.equal(result.code, "HOST_EXECUTION_FAILED");
  assert.equal(executed, false);
});
