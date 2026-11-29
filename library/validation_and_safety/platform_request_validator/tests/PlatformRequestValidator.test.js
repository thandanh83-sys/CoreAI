import test from "node:test";
import assert from "node:assert/strict";
import {PlatformRequestValidator} from "../index.js";

function validRequest(overrides = {}) {
  return {
    schemaVersion: "1.0",
    requestId: "request-123",
    source: "web",
    createdAt: "2026-11-29T10:00:00Z",
    actor: {type: "user", id: "user-1", tenantId: "tenant-1"},
    task: {mode: "sync", description: "Search the local knowledge base", intent: "search-local-knowledge"},
    input: {parts: [{type: "text", text: "Find relevant documents", language: "en"}]},
    ...overrides
  };
}

test("accepts a valid provider-neutral request envelope", () => {
  const validator = new PlatformRequestValidator();
  const result = validator.validate(validRequest());
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.ok(result.byteLength > 0);
});

test("rejects unsupported client sources and unknown properties", () => {
  const validator = new PlatformRequestValidator();
  const result = validator.validate(validRequest({source: "smart-tv", apiKey: "not-allowed"}));
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(error => error.code === "invalid_source"));
  assert.ok(result.errors.some(error => error.code === "unknown_property"));
});

test("validates text, asset references and event input variants", () => {
  const validator = new PlatformRequestValidator();
  const request = validRequest({
    input: {parts: [
      {type: "text", text: "Summarize this"},
      {type: "asset_ref", assetId: "asset-1", mediaType: "pdf", sha256: "a".repeat(64)},
      {type: "event", name: "task.resume", payload: {taskId: "task-1"}}
    ]}
  });
  assert.equal(validator.validate(request).valid, true);
  request.input.parts[1].sha256 = "bad";
  assert.ok(validator.validate(request).errors.some(error => error.path.endsWith(".sha256")));
});

test("enforces serialized request size and configured part count", () => {
  const validator = new PlatformRequestValidator({maxInputBytes: 300, maxParts: 1});
  const result = validator.validate(validRequest({
    input: {parts: [{type: "text", text: "x".repeat(500)}, {type: "text", text: "second"}]}
  }));
  assert.ok(result.errors.some(error => error.code === "payload_too_large"));
  assert.ok(result.errors.some(error => error.code === "too_many_items"));
});

test("rejects malformed timestamps and missing required fields", () => {
  const validator = new PlatformRequestValidator();
  const request = validRequest({createdAt: "yesterday", task: {mode: "async"}});
  const result = validator.validate(request);
  assert.ok(result.errors.some(error => error.code === "invalid_datetime"));
  assert.ok(result.errors.some(error => error.path === "$.task.description"));
});

test("binds the declared actor to the trusted authenticated principal", () => {
  const validator = new PlatformRequestValidator();
  const request = validRequest();
  assert.deepEqual(
    validator.assertAuthenticatedPrincipal(request, {type: "user", id: "user-1", tenantId: "tenant-1"}),
    {type: "user", id: "user-1", tenantId: "tenant-1"}
  );
  assert.throws(
    () => validator.assertAuthenticatedPrincipal(request, {type: "user", id: "other-user", tenantId: "tenant-1"}),
    error => error.code === "ACTOR_MISMATCH"
  );
  assert.throws(
    () => validator.assertAuthenticatedPrincipal(request, {type: "user", id: "user-1"}),
    error => error.code === "ACTOR_MISMATCH"
  );
  assert.throws(
    () => validator.assertAuthenticatedPrincipal(request, {type: "user", id: "user-1", tenantId: "tenant-2"}),
    error => error.code === "ACTOR_MISMATCH"
  );
  assert.throws(
    () => validator.assertAuthenticatedPrincipal(request, null),
    error => error.code === "UNAUTHENTICATED"
  );
});

test("rejects cyclic non-JSON values", () => {
  const validator = new PlatformRequestValidator();
  const request = validRequest();
  request.context = {};
  request.context.self = request.context;
  const result = validator.validate(request);
  assert.ok(result.errors.some(error => error.code === "not_json_serializable"));
});
