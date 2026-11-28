import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { invokePythonBridge } from "../index.js";

const componentDirectory = fileURLToPath(new URL("../../../prompt_engineering/prompt_linter/", import.meta.url));

test("rejects bridge paths that escape the component directory", async () => {
  await assert.rejects(
    invokePythonBridge({
      componentDirectory,
      bridgePath: "../../../README.md",
      payload: { operation: "classify_prompt", prompt: "test" }
    }),
    /inside its component directory/
  );
});

test("rejects non-object payloads before spawning Python", async () => {
  await assert.rejects(
    invokePythonBridge({ componentDirectory, bridgePath: "bridge.py", payload: "not-an-object" }),
    /must be an object/
  );
});
