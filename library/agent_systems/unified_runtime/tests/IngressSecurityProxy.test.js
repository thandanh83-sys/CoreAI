import test from "node:test";
import assert from "node:assert/strict";
import {IngressSecurityProxy} from "../ingress-security-proxy.js";

const principal = {type: "user", id: "user-1", tenantId: "tenant-1"};
const profile = {ok: true};
const envelope = () => ({
  source: "web",
  task: {mode: "sync", intent: "generative.reply"},
  input: {parts: [{type: "text", text: "Hello"}]}
});

test("allows a bounded request with opaque media references", async () => {
  const request = envelope();
  request.input.parts.push({type: "asset_ref", assetId: "asset-1", mediaType: "image"});
  const result = await new IngressSecurityProxy().inspect({envelope: request, principal, profile});
  assert.equal(result.allowed, true);
  assert.equal(result.inspectedParts, 2);
});

test("rejects arbitrary URLs and filesystem paths in media references", async () => {
  for (const field of ["url", "path", "content", "data"]) {
    const request = envelope();
    request.input.parts = [{type: "asset_ref", assetId: "asset-1", mediaType: "image", [field]: "untrusted"}];
    const result = await new IngressSecurityProxy().inspect({envelope: request, principal, profile});
    assert.equal(result.allowed, false);
    assert.equal(result.code, "UNTRUSTED_MEDIA_LOCATOR");
  }
});

test("rejects disallowed origins, task intents and oversized input", async () => {
  const proxy = new IngressSecurityProxy({maxTextBytes: 4});
  const large = await proxy.inspect({envelope: envelope(), principal, profile});
  assert.equal(large.code, "TEXT_INPUT_TOO_LARGE");
  const wrongSource = envelope();
  wrongSource.source = "automation";
  assert.equal((await new IngressSecurityProxy({allowedSources: ["web"]}).inspect({envelope: wrongSource, principal, profile})).code, "PLATFORM_SOURCE_DENIED");
  const wrongIntent = envelope();
  wrongIntent.task.intent = "system.shell";
  assert.equal((await new IngressSecurityProxy().inspect({envelope: wrongIntent, principal, profile})).code, "TASK_INTENT_DENIED");
});

test("requires tenant scope when configured", async () => {
  const result = await new IngressSecurityProxy({requireTenant: true}).inspect({
    envelope: envelope(), principal: {type: "user", id: "user-1"}, profile
  });
  assert.equal(result.code, "TENANT_SCOPE_REQUIRED");
});
