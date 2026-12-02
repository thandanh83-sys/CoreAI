import test from "node:test";
import assert from "node:assert/strict";
import {createHybridMoEProvider} from "../hybrid-moe-provider.js";
import {resolveOpenMindRuntimeConfig} from "../runtime.js";

test("Hybrid MoE HTTP provider is disabled", () => {
  assert.throws(
    () => createHybridMoEProvider(),
    error => error.code === "HYBRID_MOE_HTTP_DISABLED"
  );
});

test("runtime rejects attempts to enable Hybrid MoE or configure a model endpoint", () => {
  assert.equal(resolveOpenMindRuntimeConfig({}).model, "openmind-om0");
  assert.throws(
    () => resolveOpenMindRuntimeConfig({OPENMIND_HYBRID_MOE: "true"}),
    /Hybrid MoE HTTP inference is disabled/
  );
  assert.throws(
    () => resolveOpenMindRuntimeConfig({OPENMIND_HYBRID_MOE_BASE_URL: "http://127.0.0.1:8770/v1"}),
    /External or HTTP model configuration is disabled/
  );
});
