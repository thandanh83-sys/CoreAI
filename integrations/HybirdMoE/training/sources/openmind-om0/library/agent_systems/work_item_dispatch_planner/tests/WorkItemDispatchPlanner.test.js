import test from "node:test";
import assert from "node:assert/strict";
import {WorkItemDispatchPlanner} from "../index.js";

const item = (id, extra = {}) => ({id, identifier:id.toUpperCase(), state:"Todo", dispatchable:true, labels:["ai"], priority:10, ...extra});

test("dispatches eligible items in priority order within global concurrency", () => {
  const planner = new WorkItemDispatchPlanner({maxConcurrentAgents:2});
  const result = planner.plan({items:[item("b",{priority:2}),item("a",{priority:1}),item("c")],now:100});
  assert.deepEqual(result.dispatch.map(x=>x.id),["a","b"]);
  assert.equal(result.skipped[0].reason,"global_concurrency_limit");
});

test("excludes non-dispatchable, inactive, claimed and running work", () => {
  const planner = new WorkItemDispatchPlanner();
  const result = planner.plan({items:[item("a",{dispatchable:false}),item("b",{state:"Done"}),item("c"),item("d")],claimed:["c"],running:[{id:"d",state:"Todo"}]});
  assert.deepEqual(result.skipped.map(x=>x.reason),["not_dispatchable","inactive_state","already_claimed","already_running"]);
});

test("requires all configured labels and blocks unresolved dependencies", () => {
  const planner = new WorkItemDispatchPlanner({requiredLabels:["ai","ready"]});
  const result = planner.plan({items:[item("a",{labels:["ai"]}),item("b",{labels:["ai","ready"],blocked_by:[{id:"x",state:"In Progress"}]}),item("c",{labels:["ai","ready"],blocked_by:[{id:"x",state:"Done"}]})]});
  assert.deepEqual(result.dispatch.map(x=>x.id),["c"]);
  assert.deepEqual(result.skipped.map(x=>x.reason),["missing_required_label","blocked"]);
});

test("respects per-state concurrency limits", () => {
  const planner = new WorkItemDispatchPlanner({maxConcurrentAgents:4,maxConcurrentAgentsByState:{todo:1}});
  const result = planner.plan({items:[item("a"),item("b")],running:[{id:"running",state:"Todo"}]});
  assert.equal(result.dispatch.length,0);
  assert.deepEqual(result.skipped.map(x=>x.reason),["state_concurrency_limit","state_concurrency_limit"]);
});

test("does not dispatch retries before retry_at", () => {
  const planner = new WorkItemDispatchPlanner();
  const result = planner.plan({items:[item("a",{retry_at:"2030-01-01T00:00:00Z"})],now:Date.parse("2029-01-01T00:00:00Z")});
  assert.equal(result.skipped[0].reason,"retry_not_due");
});

test("rejects duplicate IDs and invalid concurrency", () => {
  assert.throws(()=>new WorkItemDispatchPlanner({maxConcurrentAgents:0}),/positive integer/);
  assert.throws(()=>new WorkItemDispatchPlanner().plan({items:[item("a"),item("a")]}),/duplicate/);
});
