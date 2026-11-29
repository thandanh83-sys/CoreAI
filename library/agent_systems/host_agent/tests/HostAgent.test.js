import test from "node:test";
import assert from "node:assert/strict";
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

  assert.equal(result.ok, true);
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
