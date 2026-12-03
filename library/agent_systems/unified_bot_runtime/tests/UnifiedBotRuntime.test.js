import test from "node:test";
import assert from "node:assert/strict";
import { UnifiedBotRuntime } from "../index.js";

test("legacy task-bot runtime cannot be instantiated", () => {
  assert.throws(
    () => new UnifiedBotRuntime(),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
});

test("catalog bot profiles cannot enable a second execution runtime", () => {
  assert.throws(
    () => new UnifiedBotRuntime({ bots: [{ id: "study-tutor" }] }),
    error => error?.code === "SINGLE_INTELLIGENCE_ONLY"
  );
});
