import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {ExperienceArchive} from "../../../memory_systems/experience_archive/index.js";
import {ScopeRouter} from "../../../governance/scope_router/index.js";
import {SafetyInvariantChecker} from "../../../governance/safety_invariant_checker/index.js";
import {HostAgent} from "../index.js";

const playbook = {
  id: "two-step-research",
  version: "1.0.0",
  intents: ["research-topic"],
  capabilities: ["retrieve-notes", "summarize-notes"],
  steps: [
    {id: "retrieve", capability: "retrieve-notes"},
    {id: "summarize", capability: "summarize-notes", dependsOn: ["retrieve"]}
  ]
};

const principal = {id: "test-user", tenantId: "test-tenant"};

function makeAgent(overrides = {}) {
  return new HostAgent({
    playbooks: [playbook],
    capabilityHandlers: {
      "retrieve-notes": async ({input}) => input.notes,
      "summarize-notes": async ({dependencies}) => "Summary: " + dependencies.retrieve.output
    },
    capabilityPolicies: {
      "retrieve-notes": {effect: "read"},
      "summarize-notes": {effect: "read"}
    },
    authorizeCapability: async () => true,
    ...overrides
  });
}

test("plans only from a reviewed playbook", () => {
  const agent = makeAgent();
  const result = agent.plan({
    intent: "research-topic",
    requestedCapabilities: ["summarize-notes"]
  });

  assert.equal(result.ok, true);
  assert.equal(result.status, "planned_not_started");
  assert.deepEqual(result.plan.nodes.map(step => step.id), ["retrieve", "summarize"]);
});

test("executes approved local handlers through the existing DAG engine", async () => {
  const agent = makeAgent();
  const result = await agent.run(
    {intent: "research-topic", requestedCapabilities: ["summarize-notes"]},
    {principal, input: {notes: "grounded source material"}}
  );

  assert.equal(result.ok, true, JSON.stringify(result));
  assert.equal(result.status, "completed");
  assert.equal(result.execution.results.summarize, "Summary: grounded source material");
  assert.deepEqual(result.authorization.authorizedStepIds, ["retrieve", "summarize"]);
});

test("does not execute any step when a capability handler is missing", async () => {
  let calls = 0;
  const agent = makeAgent({
    capabilityHandlers: {"retrieve-notes": async () => { calls += 1; return "notes"; }}
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.code, "MISSING_CAPABILITY_HANDLER");
  assert.deepEqual(result.missingCapabilities, ["summarize-notes"]);
  assert.equal(calls, 0);
});

test("authorizes every capability before executing the first handler", async () => {
  let calls = 0;
  const agent = makeAgent({
    capabilityHandlers: {
      "retrieve-notes": async () => { calls += 1; return "notes"; },
      "summarize-notes": async () => { calls += 1; return "summary"; }
    },
    authorizeCapability: async ({stepId}) => stepId !== "summarize"
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.status, "denied");
  assert.equal(result.code, "CAPABILITY_NOT_AUTHORIZED");
  assert.equal(result.deniedStepId, "summarize");
  assert.equal(calls, 0);
});

test("fails closed when an authorization callback throws", async () => {
  let calls = 0;
  const agent = makeAgent({
    capabilityHandlers: {
      "retrieve-notes": async () => { calls += 1; return "notes"; },
      "summarize-notes": async () => "summary"
    },
    authorizeCapability: async () => { throw new Error("policy service unavailable"); }
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.status, "denied");
  assert.equal(calls, 0);
});

test("does not run approval-required steps without a trusted verifier", async () => {
  let calls = 0;
  const agent = new HostAgent({
    playbooks: [{
      ...playbook,
      steps: [{id: "publish", capability: "summarize-notes", requiresApproval: true}]
    }],
    capabilityHandlers: {"summarize-notes": async () => { calls += 1; return "published"; }},
    capabilityPolicies: {"summarize-notes": {effect: "read"}},
    authorizeCapability: async () => true
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.status, "approval_required");
  assert.equal(result.code, "APPROVAL_VERIFIER_UNAVAILABLE");
  assert.equal(calls, 0);
});

test("runs an approval-required step only after trusted approval verification", async () => {
  let calls = 0;
  const agent = new HostAgent({
    playbooks: [{
      ...playbook,
      steps: [{id: "publish", capability: "summarize-notes", requiresApproval: true}]
    }],
    capabilityHandlers: {"summarize-notes": async () => { calls += 1; return "published"; }},
    capabilityPolicies: {"summarize-notes": {effect: "read"}},
    authorizeCapability: async () => true,
    verifyApproval: async ({stepId, principal: approver, input, context}) =>
      stepId === "publish" &&
      approver.id === principal.id &&
      input.target === "draft" &&
      context.approvalRef === "approval-123"
  });
  const result = await agent.run(
    {intent: "research-topic"},
    {principal, input: {target: "draft"}, context: {approvalRef: "approval-123"}}
  );

  assert.equal(result.status, "completed");
  assert.equal(calls, 1);
});

test("requires an explicit read/write policy for every planned capability", async () => {
  const agent = makeAgent({
    capabilityPolicies: {"retrieve-notes": {effect: "read"}}
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.status, "denied");
  assert.equal(result.code, "CAPABILITY_POLICY_MISSING");
  assert.deepEqual(result.missingPolicies, ["summarize-notes"]);
});

test("write capabilities require verified approval even when the playbook omits the flag", async () => {
  let calls = 0;
  const agent = new HostAgent({
    playbooks: [{
      ...playbook,
      steps: [{id: "publish", capability: "publish-summary"}],
      capabilities: ["publish-summary"]
    }],
    capabilityHandlers: {"publish-summary": async () => { calls += 1; return "published"; }},
    capabilityPolicies: {"publish-summary": {effect: "write"}},
    authorizeCapability: async () => true
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.status, "approval_required");
  assert.equal(result.code, "APPROVAL_VERIFIER_UNAVAILABLE");
  assert.equal(calls, 0);
});

test("rejects requests without a trusted principal", async () => {
  const agent = makeAgent();
  const result = await agent.run({intent: "research-topic"});

  assert.equal(result.status, "rejected");
  assert.equal(result.code, "TRUSTED_PRINCIPAL_REQUIRED");
});

test("requires an explicit authorization policy and valid concurrency bounds", () => {
  assert.throws(() => new HostAgent({playbooks: [playbook]}), /authorizeCapability/);
  assert.throws(() => makeAgent({maxConcurrency: 0}), /maxConcurrency/);
});

test("archives bounded run metadata when an ExperienceArchive is injected", async () => {
  const root = await mkdtemp(join(tmpdir(), "coreai-host-archive-"));
  try {
    const archive = new ExperienceArchive({filePath: join(root, "archive.json")});
    const agent = makeAgent({experienceArchive: archive});
    const result = await agent.run(
      {intent: "research-topic"},
      {
        principal,
        input: {notes: "do not persist this input"},
        runId: "host-run-001",
        taskId: "host-task-001",
        evaluation: {evaluatorId: "quality-v1", passed: true, score: 0.9}
      }
    );

    assert.equal(result.status, "completed");
    assert.deepEqual(result.archive, {recorded: true});
    assert.equal(result.runId, "host-run-001");
    const record = await archive.get("host-run-001", {scopeId: principal.id});
    assert.equal(record.status, "completed");
    assert.equal(record.taskId, "host-task-001");
    assert.equal(record.steps.length, 2);
    assert.equal(record.steps[0].capability, "retrieve-notes");
    assert.equal(record.evaluation.passed, true);
    assert.equal(Object.hasOwn(record, "input"), false);
    assert.equal(JSON.stringify(record).includes("do not persist this input"), false);
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test("does not mask execution results when archive persistence fails", async () => {
  const agent = makeAgent({
    experienceArchive: {
      record: async () => { throw new Error("archive path or payload detail must not leak"); }
    }
  });
  const result = await agent.run(
    {intent: "research-topic"},
    {principal, input: {notes: "valid fixture input"}, runId: "host-run-002", taskId: "host-task-002"}
  );

  assert.equal(result.status, "completed");
  assert.equal(result.ok, true);
  assert.deepEqual(result.archive, {recorded: false, code: "ARCHIVE_WRITE_FAILED"});
  assert.equal(JSON.stringify(result.archive).includes("payload detail"), false);
});

test("uses ScopeRouter to deny a capability before any handler runs", async () => {
  let calls = 0;
  const scopeRouter = new ScopeRouter({
    rules: [{
      id: "allow-read-only",
      scopeId: "workspace-a",
      principals: ["test-user"],
      intents: ["research-topic"],
      capabilities: ["retrieve-notes"],
      effect: "allow"
    }]
  });
  const agent = makeAgent({
    scopeRouter,
    capabilityHandlers: {
      "retrieve-notes": async () => { calls += 1; return "notes"; },
      "summarize-notes": async () => { calls += 1; return "summary"; }
    }
  });
  const result = await agent.run(
    {intent: "research-topic", requestedCapabilities: ["summarize-notes"]},
    {principal: {...principal, scopeId: "workspace-a"}, input: {notes: "private"}}
  );

  assert.equal(result.status, "denied");
  assert.equal(result.code, "NO_MATCHING_ALLOW_RULE");
  assert.equal(calls, 0);
});

test("runs SafetyInvariantChecker before invoking any handler", async () => {
  let calls = 0;
  const safetyInvariantChecker = new SafetyInvariantChecker({
    deniedCapabilities: ["summarize-notes"]
  });
  const agent = makeAgent({
    safetyInvariantChecker,
    capabilityHandlers: {
      "retrieve-notes": async () => { calls += 1; return "notes"; },
      "summarize-notes": async () => { calls += 1; return "summary"; }
    }
  });
  const result = await agent.run(
    {intent: "research-topic"},
    {principal, input: {notes: "private"}}
  );

  assert.equal(result.status, "denied");
  assert.equal(result.code, "DENIED_CAPABILITY");
  assert.equal(calls, 0);
});

test("writes metadata-only audit decisions before executing handlers", async () => {
  const events = [];
  let calls = 0;
  const agent = makeAgent({
    auditLogger: {record: async event => { events.push(event); return {recorded: true}; }},
    capabilityHandlers: {
      "retrieve-notes": async ({input}) => { calls += 1; return input.notes; },
      "summarize-notes": async ({dependencies}) => { calls += 1; return "Summary: " + dependencies.retrieve.output; }
    }
  });
  const result = await agent.run(
    {intent: "research-topic"},
    {principal, input: {notes: "do not write this content to audit"}}
  );

  assert.equal(result.status, "completed");
  assert.equal(calls, 2);
  assert.equal(events.length, 4);
  assert.equal(events.filter(event => event.eventType === "host-agent-preflight").length, 2);
  assert.equal(events.filter(event => event.eventType === "host-agent-execution-result").length, 2);
  assert.ok(events.every(event => event.decision === "allowed"));
  assert.ok(events.every(event => /^[a-f0-9]{64}$/.test(event.scopeId) && /^[a-f0-9]{64}$/.test(event.actorId)));
  assert.equal(JSON.stringify(events).includes("do not write this content to audit"), false);
});

test("fails closed when the configured audit journal cannot append", async () => {
  let calls = 0;
  const agent = makeAgent({
    auditLogger: {record: async () => { throw new Error("private audit storage detail"); }},
    capabilityHandlers: {
      "retrieve-notes": async () => { calls += 1; return "notes"; },
      "summarize-notes": async () => { calls += 1; return "summary"; }
    }
  });
  const result = await agent.run({intent: "research-topic"}, {principal});

  assert.equal(result.status, "denied");
  assert.equal(result.code, "AUDIT_LOG_UNAVAILABLE");
  assert.equal(calls, 0);
  assert.equal(JSON.stringify(result).includes("private audit storage detail"), false);
});



test("executes only the exact plan accepted by the trusted governance verifier", async () => {
  let calls = 0;
  const agent = makeAgent({
    verifyApprovedPlan: async ({plan, planDigest, planRequestId, governanceDecision}) =>
      plan.nodes[0].id === "approved-step" &&
      planDigest === "a".repeat(64) &&
      planRequestId === "plan-request-123" &&
      governanceDecision.decision === "allow" &&
      governanceDecision.approvalId === "approval-123" &&
      governanceDecision.planRequestId === "plan-request-123"
  });
  const result = await agent.runApprovedPlan({
    intent: "research-topic",
    requestId: "request-123456",
    planDigest: "a".repeat(64),
    planRequestId: "plan-request-123",
    governanceDecision: {decision: "allow", approvalId: "approval-123", planRequestId: "plan-request-123"},
    plan: {nodes: [{
      id: "approved-step",
      capability: "retrieve-notes",
      dependsOn: [],
      requiresApproval: false
    }]}
  }, {principal, input: {notes: "verified notes"}});
  assert.equal(result.ok, true);
  assert.equal(result.status, "completed");
  assert.equal(result.execution.results["approved-step"], "verified notes");
});

test("denies approved-plan execution when the trusted digest verifier is unavailable", async () => {
  let calls = 0;
  const agent = makeAgent({
    capabilityHandlers: {
      "retrieve-notes": async () => { calls += 1; return "should not run"; },
      "summarize-notes": async () => "summary"
    }
  });
  const result = await agent.runApprovedPlan({
    intent: "research-topic",
    planDigest: "a".repeat(64),
    planRequestId: "plan-request-123",
    governanceDecision: {decision: "allow", approvalId: "approval-123", planRequestId: "plan-request-123"},
    plan: {nodes: [{id: "approved-step", capability: "retrieve-notes", dependsOn: []}]}
  }, {principal});
  assert.equal(result.code, "APPROVED_PLAN_VERIFIER_UNAVAILABLE");
  assert.equal(calls, 0);
});


test("rejects approved-plan envelopes without a trusted approval reference", async () => {
  let calls = 0;
  const agent = makeAgent({
    verifyApprovedPlan: async () => {calls += 1; return true;},
    capabilityHandlers: {"retrieve-notes": async () => "must not run"}
  });
  const result = await agent.runApprovedPlan({
    intent: "research-topic",
    requestId: "request-123456",
    planDigest: "a".repeat(64),
    planRequestId: "plan-request-123",
    governanceDecision: {decision: "allow", planRequestId: "plan-request-123"},
    plan: {nodes: [{id: "approved-step", capability: "retrieve-notes", dependsOn: []}]}
  }, {principal});
  assert.equal(result.code, "INVALID_APPROVED_PLAN");
  assert.equal(calls, 0);
});
