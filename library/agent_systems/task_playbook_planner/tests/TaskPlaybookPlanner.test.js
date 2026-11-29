import test from "node:test";
import assert from "node:assert/strict";
import {TaskPlaybookPlanner} from "../index.js";

const playbook = {
  id: "grounded-document-review",
  version: "1.0.0",
  intents: ["review-document"],
  capabilities: ["chunk-document", "align-source-spans", "validate-evidence"],
  steps: [
    {id: "chunk", capability: "chunk-document"},
    {id: "align", capability: "align-source-spans", dependsOn: ["chunk"]},
    {id: "validate", capability: "validate-evidence", dependsOn: ["align"]}
  ]
};

test("selects a reviewed playbook and returns a declarative DAG without executing steps", () => {
  const planner = new TaskPlaybookPlanner({playbooks: [playbook]});
  const result = planner.plan({intent: "review-document", requestedCapabilities: ["align-source-spans"]});
  assert.equal(result.ok, true);
  assert.equal(result.status, "planned_not_started");
  assert.equal(result.plan.executionMode, "dag");
  assert.deepEqual(result.plan.nodes.map(node => node.id), ["chunk", "align", "validate"]);
  assert.equal(result.plan.approvalRequired, false);
});

test("does not invent a plan when no approved playbook matches", () => {
  const planner = new TaskPlaybookPlanner({playbooks: [playbook]});
  const result = planner.plan({intent: "send-email"});
  assert.equal(result.ok, false);
  assert.equal(result.code, "NO_APPROVED_PLAYBOOK");
});

test("requires explicit approval metadata for side-effecting steps", () => {
  const planner = new TaskPlaybookPlanner({playbooks: [{
    ...playbook,
    steps: [{id: "send", capability: "validate-evidence", requiresApproval: true}]
  }]});
  const result = planner.plan({intent: "review-document"});
  assert.equal(result.plan.approvalRequired, true);
});

test("rejects dependency cycles and undeclared capabilities", () => {
  assert.throws(() => new TaskPlaybookPlanner({playbooks: [{
    ...playbook,
    steps: [
      {id: "a", capability: "chunk-document", dependsOn: ["b"]},
      {id: "b", capability: "align-source-spans", dependsOn: ["a"]}
    ]
  }]}), /Cycle detected/);
  assert.throws(() => new TaskPlaybookPlanner({playbooks: [{
    ...playbook,
    steps: [{id: "bad", capability: "execute-shell"}]
  }]}), /outside the playbook allowlist/);
});

test("rejects ambiguous playbooks at equal priority", () => {
  const second = {...playbook, id: "alternate-document-review"};
  const planner = new TaskPlaybookPlanner({playbooks: [playbook, second]});
  const result = planner.plan({intent: "review-document"});
  assert.equal(result.code, "AMBIGUOUS_PLAYBOOK");
  assert.deepEqual(result.candidates, ["alternate-document-review", "grounded-document-review"]);
});

test("rejects unknown dependencies and duplicate playbook IDs", () => {
  assert.throws(() => new TaskPlaybookPlanner({playbooks: [{
    ...playbook,
    steps: [{id: "only", capability: "chunk-document", dependsOn: ["missing"]}]
  }]}), /unknown step/);
  assert.throws(() => new TaskPlaybookPlanner({playbooks: [playbook, playbook]}), /unique/);
});
