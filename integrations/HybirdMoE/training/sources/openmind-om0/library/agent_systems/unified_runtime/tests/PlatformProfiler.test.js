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
  assert.equal(result.request.source, "web");
  assert.equal(result.request.intent, "generative.reply");
  assert.equal(result.request.tenantScoped, true);
  assert.equal(result.input.partCount, 1);
  assert.equal(result.input.textBytes, 5);
});

test("reports unsupported platform metadata without trusting client claims", async () => {
  const request = envelope();
  request.source = "unknown-platform";
  const result = await new PlatformProfiler().profile({envelope: request, principal});
  assert.equal(result.request.source, "unsupported");
});

test("rejects malformed profile configuration", () => {
  assert.throws(() => new PlatformProfiler({supportedSources: ["evil"]}), /supportedSources/);
  assert.throws(() => new PlatformProfiler({maxParts: 0}), /maxParts/);
});

test("captures trusted host runtime and resource telemetry without trusting client claims", async () => {
  const profiler = new PlatformProfiler({
    clock: () => new Date("2026-12-01T00:00:00.000Z"),
    factsProvider: () => ({
      hostPlatform: "linux",
      architecture: "x64",
      nodeVersion: "v22.1.0",
      logicalCpuCount: 8,
      totalMemoryBytes: 8 * 1024 ** 3,
      availableMemoryBytes: 4 * 1024 ** 3,
      processUptimeSeconds: 123.9
    })
  });
  const request = envelope();
  request.runtime = {platform: "client-forged", memoryBytes: 1};
  const result = await profiler.profile({envelope: request, principal});
  assert.equal(result.ok, true);
  assert.equal(result.profileVersion, "1.0");
  assert.equal(result.host.platform, "linux");
  assert.equal(result.host.architecture, "x64");
  assert.equal(result.host.logicalCpuCount, 8);
  assert.equal(result.host.processUptimeSeconds, 123);
  assert.equal(result.resources.memoryPressure, "normal");
  assert.equal(result.resourceBudget.advisoryOnly, true);
  assert.equal(result.request.source, "web");
  assert.equal("runtime" in result, false);
});

test("enforces profile input budgets before downstream orchestration", async () => {
  const profiler = new PlatformProfiler({maxParts: 1, maxTextBytes: 4, maxRequestBytes: 1024});
  const tooMany = envelope();
  tooMany.input.parts.push({type: "text", text: "x"});
  assert.equal((await profiler.profile({envelope: tooMany, principal})).code, "PLATFORM_PROFILE_PART_LIMIT_EXCEEDED");
  const tooLarge = envelope();
  tooLarge.input.parts[0].text = "12345";
  assert.equal((await profiler.profile({envelope: tooLarge, principal})).code, "PLATFORM_PROFILE_TEXT_LIMIT_EXCEEDED");
});

test("fails closed when trusted host telemetry is unavailable or malformed", async () => {
  const unavailable = new PlatformProfiler({factsProvider: async () => {throw new Error("host facts unavailable");}});
  assert.equal((await unavailable.profile({envelope: envelope(), principal})).code, "PLATFORM_RUNTIME_FACTS_UNAVAILABLE");
  const malformed = new PlatformProfiler({factsProvider: () => ({hostPlatform: "linux"})});
  assert.equal((await malformed.profile({envelope: envelope(), principal})).code, "PLATFORM_RUNTIME_FACTS_UNAVAILABLE");
});
