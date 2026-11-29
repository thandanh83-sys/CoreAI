import test from "node:test";
import assert from "node:assert/strict";
import {ModelProviderRouter} from "../index.js";

const adapter = (id, extra = {}) => ({
  id,
  operations: ["responses.create"],
  capabilities: ["text", "structured-output"],
  models: ["gpt-oss-20b", "gpt-4.1"],
  priority: 0,
  invoke: async input => ({adapter: id, input}),
  ...extra
});

test("selects the highest-priority adapter matching operation, model and capabilities", () => {
  const router = new ModelProviderRouter({providers:[
    adapter("low", {priority:1}),
    adapter("high", {priority:10, capabilities:["text"]}),
    adapter("wrong", {priority:100, operations:["audio.speech"]})
  ]});
  const result = router.resolve({
    operation:"responses.create",
    model:"gpt-oss-20b",
    requiredCapabilities:["text"]
  });
  assert.equal(result.ok, true);
  assert.equal(result.provider.id, "high");
  assert.deepEqual(result.alternatives.map(item => item.id), ["low"]);
});

test("uses an explicit preferred provider instead of priority ordering", () => {
  const router = new ModelProviderRouter({providers:[
    adapter("first", {priority:100}),
    adapter("preferred", {priority:1})
  ]});
  assert.equal(router.resolve({operation:"responses.create",preferredProvider:"preferred"}).provider.id, "preferred");
});

test("does not silently fall back when a preferred provider is unavailable", () => {
  const router = new ModelProviderRouter({providers:[adapter("available")]});
  assert.deepEqual(
    router.resolve({operation:"responses.create",preferredProvider:"missing"}),
    {ok:false,code:"PREFERRED_PROVIDER_UNAVAILABLE",providerId:"missing"}
  );
});

test("filters disabled and explicitly excluded providers", () => {
  const router = new ModelProviderRouter({providers:[
    adapter("disabled", {enabled:false,priority:50}),
    adapter("excluded", {priority:40}),
    adapter("usable", {priority:1})
  ]});
  assert.equal(router.resolve({operation:"responses.create",excludedProviders:["excluded"]}).provider.id, "usable");
  assert.equal(router.list().some(item => item.id === "disabled"), false);
  assert.equal(router.list({enabledOnly:false}).length, 3);
});

test("returns a stable no-match result for unsupported models or operations", () => {
  const router = new ModelProviderRouter({providers:[adapter("provider")]});
  assert.deepEqual(router.resolve({operation:"responses.create",model:"unknown"}), {ok:false,code:"NO_PROVIDER_MATCH"});
  assert.deepEqual(router.resolve({operation:"audio.speech"}), {ok:false,code:"NO_PROVIDER_MATCH"});
});

test("invokes the selected adapter once and returns its result", async () => {
  let calls = 0;
  const router = new ModelProviderRouter({providers:[adapter("adapter-a", {
    invoke: async input => { calls += 1; return {accepted:input.request.prompt}; }
  })]});
  const result = await router.invoke({prompt:"hello"}, {operation:"responses.create",model:"gpt-4.1"});
  assert.equal(calls, 1);
  assert.deepEqual(result, {ok:true,providerId:"adapter-a",model:"gpt-4.1",result:{accepted:"hello"}});
});

test("does not replay a failed provider invocation", async () => {
  let failingCalls = 0;
  let fallbackCalls = 0;
  const router = new ModelProviderRouter({providers:[
    adapter("primary", {priority:10,invoke:async () => { failingCalls += 1; throw new Error("provider failed"); }}),
    adapter("secondary", {priority:1,invoke:async () => { fallbackCalls += 1; return "unexpected"; }})
  ]});
  await assert.rejects(router.invoke({prompt:"hello"}, {operation:"responses.create"}), /provider failed/);
  assert.equal(failingCalls, 1);
  assert.equal(fallbackCalls, 0);
});

test("rejects duplicate providers, malformed adapters and invalid selection input", () => {
  assert.throws(() => new ModelProviderRouter({providers:[adapter("same"),adapter("same")]}), /Duplicate provider id/);
  assert.throws(() => new ModelProviderRouter({providers:[{id:"bad",operations:[]}]}), /operations/);
  assert.throws(() => new ModelProviderRouter({providers:[adapter("bad id")]}), /kebab-case/);
  assert.throws(() => new ModelProviderRouter().resolve({operation:""}), /operation is required/);
  assert.throws(() => new ModelProviderRouter().resolve({operation:"x",requiredCapabilities:"text"}), /array/);
});

test("registers, lists and unregisters adapters without exposing invocation functions", () => {
  const router = new ModelProviderRouter();
  assert.equal(router.register(adapter("local-provider")), "local-provider");
  const listed = router.list();
  assert.equal(listed.length, 1);
  assert.equal("invoke" in listed[0], false);
  assert.equal(router.unregister("local-provider"), true);
  assert.equal(router.unregister("local-provider"), false);
});
