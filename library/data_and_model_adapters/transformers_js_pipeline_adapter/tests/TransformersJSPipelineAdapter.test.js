import test from "node:test";
import assert from "node:assert/strict";
import { TransformersJSPipelineAdapter } from "../index.js";
import { ModelProviderRouter } from "../../model_provider_router/index.js";
import { GenerativePlanCreator } from "../../../agent_systems/task_playbook_planner/index.js";

test("initializes the external pipeline lazily and only once", async () => {
  let factories = 0;
  const adapter = new TransformersJSPipelineAdapter({
    task: "text-classification",
    model: "approved/local-model",
    pipelineFactory: async (task, model) => {
      factories += 1;
      assert.equal(task, "text-classification");
      assert.equal(model, "approved/local-model");
      return async input => [{ label: "POSITIVE", score: input.length / 10 }];
    }
  });
  assert.equal(adapter.info().initialized, false);
  assert.deepEqual(await adapter.run("good"), [{ label: "POSITIVE", score: 0.4 }]);
  await adapter.run("excellent");
  assert.equal(factories, 1);
});

test("supports image and audio task contracts through a host factory", async () => {
  const adapter = new TransformersJSPipelineAdapter({
    task: "image-classification",
    model: "local/vision",
    pipelineFactory: async () => async image => [{ label: "object", image }]
  });
  assert.deepEqual(await adapter.run("image-bytes"), [{ label: "object", image: "image-bytes" }]);
});

test("retries initialization after a failed factory call", async () => {
  let calls = 0;
  const adapter = new TransformersJSPipelineAdapter({
    task: "text-generation",
    model: "local/text",
    pipelineFactory: async () => {
      calls += 1;
      if (calls === 1) throw new Error("runtime unavailable");
      return async input => input;
    }
  });
  await assert.rejects(adapter.run("hello"), /unavailable/);
  assert.equal(await adapter.run("hello"), "hello");
  assert.equal(calls, 2);
});

test("disposes optional pipeline when supported", async () => {
  let disposed = false;
  const adapter = new TransformersJSPipelineAdapter({
    task: "feature-extraction",
    model: "local/embedder",
    pipelineFactory: async () => {
      const run = async input => input;
      run.dispose = async () => { disposed = true; };
      return run;
    }
  });
  await adapter.run("text");
  await adapter.dispose();
  assert.equal(disposed, true);
  assert.equal(adapter.info().initialized, false);
});

test("rejects unsupported tasks and missing host runtime", () => {
  assert.throws(() => new TransformersJSPipelineAdapter({
    task: "unsupported-task", model: "x", pipelineFactory: () => async () => []
  }), /supported/);
  assert.throws(() => new TransformersJSPipelineAdapter({
    task: "text-classification", model: "x"
  }), /pipelineFactory/);
});

test("exposes a host-supplied text pipeline as a provider for the generative planner", async () => {
  let observedPrompt = "";
  const adapter = new TransformersJSPipelineAdapter({
    task: "text-generation",
    model: "approved/local-planner",
    pipelineFactory: async () => async (prompt, options) => {
      observedPrompt = prompt;
      assert.equal(options.return_full_text, false);
      return [{
        generated_text: JSON.stringify({
          intent: "research-topic",
          summary: "Search the available notes.",
          rationale: "One indexed read capability is sufficient.",
          nodes: [{
            id: "retrieve",
            capability: "search-local-notes",
            agentKey: "knowledge-agent",
            dependsOn: [],
            requiresApproval: false
          }]
        })
      }];
    }
  });
  const router = new ModelProviderRouter({providers:[adapter.asProvider({id:"local-planner"})]});
  const planner = new GenerativePlanCreator({
    modelProviderRouter:router,
    model:"approved/local-planner"
  });
  const result = await planner.create({
    goal:{intent:"research-topic",text:"Find the relevant notes"},
    availableCapabilities:[{
      capability:"search-local-notes",
      agentKey:"knowledge-agent",
      agentName:"Knowledge Agent"
    }]
  });
  assert.equal(result.ok,true);
  assert.equal(result.status,"planned_not_started");
  assert.equal(result.plan.nodes[0].agentKey,"knowledge-agent");
  assert.ok(observedPrompt.includes("\n\n"));
  assert.match(observedPrompt,/OUTPUT_SCHEMA_JSON/);
  assert.match(observedPrompt,/availableCapabilities/);
});
