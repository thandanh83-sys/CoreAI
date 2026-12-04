import test from "node:test";
import assert from "node:assert/strict";
import {createOpenMindModelGateway} from "../index.js";

test("local HTTP model gateway is disabled", async () => {
  await assert.rejects(
    createOpenMindModelGateway(),
    error => error.code === "MODEL_HTTP_GATEWAY_DISABLED"
  );
});
