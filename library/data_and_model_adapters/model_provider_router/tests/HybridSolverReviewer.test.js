import test from "node:test";
import assert from "node:assert/strict";
import {
  createAnthropicMessagesProvider,
  createHybridSolverReviewer
} from "../hybrid_solver_reviewer.js";

test("external model provider fails closed", () => {
  assert.throws(
    () => createAnthropicMessagesProvider(),
    error => error.code === "EXTERNAL_AI_PROVIDER_DISABLED"
  );
});

test("secondary Solver/Reviewer model composition fails closed", () => {
  assert.throws(
    () => createHybridSolverReviewer({
      solver: {complete: async () => ({text: "draft"})},
      reviewer: {complete: async () => ({text: "review"})}
    }),
    error => error.code === "MULTI_MODEL_ORCHESTRATION_DISABLED"
  );
});

test("multi-model unified runtime wrapper fails closed", async () => {
  const {createHybridUnifiedRuntime} = await import("../../../agent_systems/unified_runtime/hybrid-runtime.js");
  assert.throws(
    () => createHybridUnifiedRuntime({solver: {}, reviewer: {}}),
    error => error.code === "MULTI_MODEL_ORCHESTRATION_DISABLED"
  );
});
