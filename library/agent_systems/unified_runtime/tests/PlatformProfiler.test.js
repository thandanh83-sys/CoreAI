import test from "node:test";
import assert from "node:assert/strict";
import {PlatformProfiler} from "../platform-profiler.js";

const principal = {type: "user", id: "user-1", tenantId: "tenant-1"};
const envelope = () => ({
  source: "web",
  task: {intent: "generative.reply"},
  input: {parts: [{type: "text", text: "Hello"}]}
});

test("profiles only allowlisted request metadata and media types", async () => {
  const result = await new PlatformProfiler().profile({envelope: envelope(), principal});
  assert.equal(result.ok, true);
  assert.equal(result.platform, "web");
  assert.equal(result.intent, "generative.reply");
  assert.equal(result.tenantScoped, true);
  assert.equal(result.input.partCount, 1);
  assert.equal(result.input.textBytes, 5);
});

test("reports unsupported platform metadata without trusting client claims", async () => {
  const request = envelope();
  request.source = "unknown-platform";
  const result = await new PlatformProfiler().profile({envelope: request, principal});
  assert.equal(result.platform, "unsupported");
});

test("rejects malformed profile configuration", () => {
  assert.throws(() => new PlatformProfiler({supportedSources: ["evil"]}), /supportedSources/);
  assert.throws(() => new PlatformProfiler({maxParts: 0}), /maxParts/);
});
