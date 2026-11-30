import test from "node:test";
import assert from "node:assert/strict";
import {TaskPlaybookPlanner,GenerativePlanCreator} from "../index.js";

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

test("generates a candidate DAG only from indexed agent capabilities", async () => {
  const creator = new GenerativePlanCreator({
    generate: async ({input}) => {
      assert.equal(input.availableCapabilities[0].capability,"search-local-notes");
      return {
        intent:"research-topic",
        summary:"Retrieve the relevant notes.",
        rationale:"One read-only lookup is sufficient.",
        nodes:[{id:"retrieve",capability:"search-local-notes",agentKey:"knowledge-agent",dependsOn:[],requiresApproval:false}]
      };
    }
  });
  const result = await creator.create({
    goal:{intent:"research-topic",text:"Find the relevant notes"},
    availableCapabilities:[{capability:"search-local-notes",agentKey:"knowledge-agent",agentName:"Knowledge"}]
  });
  assert.equal(result.ok,true);
  assert.equal(result.status,"planned_not_started");
  assert.equal(result.planner,"generative-plan-creator");
  assert.equal(result.plan.nodes[0].agentKey,"knowledge-agent");
});

test("rejects generated capabilities absent from the shared index", async () => {
  const creator = new GenerativePlanCreator({
    generate: async () => ({
      intent:"research-topic",
      nodes:[{id:"run-shell",capability:"execute-shell",agentKey:"unknown-agent",dependsOn:[],requiresApproval:true}]
    })
  });
  const result = await creator.create({
    goal:{intent:"research-topic"},
    availableCapabilities:[{capability:"search-local-notes",agentKey:"knowledge-agent"}]
  });
  assert.equal(result.ok,false);
  assert.equal(result.code,"GENERATED_PLAN_UNKNOWN_CAPABILITY");
});

test("rejects ambiguous agent ownership and generated dependency cycles", async () => {
  const ambiguous = new GenerativePlanCreator({
    generate: async () => ({
      intent:"research-topic",
      nodes:[{id:"retrieve",capability:"search-local-notes",dependsOn:[],requiresApproval:false}]
    })
  });
  const ambiguity = await ambiguous.create({
    goal:{intent:"research-topic"},
    availableCapabilities:[
      {capability:"search-local-notes",agentKey:"agent-a"},
      {capability:"search-local-notes",agentKey:"agent-b"}
    ]
  });
  assert.equal(ambiguity.code,"GENERATED_PLAN_AGENT_AMBIGUOUS");

  const cyclic = new GenerativePlanCreator({
    generate: async () => ({
      intent:"research-topic",
      nodes:[
        {id:"first",capability:"search-a",agentKey:"agent-a",dependsOn:["second"],requiresApproval:false},
        {id:"second",capability:"search-b",agentKey:"agent-b",dependsOn:["first"],requiresApproval:false}
      ]
    })
  });
  const cycle = await cyclic.create({
    goal:{intent:"research-topic"},
    availableCapabilities:[
      {capability:"search-a",agentKey:"agent-a"},
      {capability:"search-b",agentKey:"agent-b"}
    ]
  });
  assert.equal(cycle.code,"GENERATED_PLAN_CYCLE_DETECTED");
});

test("does not fabricate a plan when no model adapter is configured", async () => {
  const result = await new GenerativePlanCreator().create({
    goal:{text:"Plan this task"},
    availableCapabilities:[{capability:"search",agentKey:"knowledge-agent"}]
  });
  assert.equal(result.ok,false);
  assert.equal(result.code,"PLAN_GENERATOR_UNAVAILABLE");
});
