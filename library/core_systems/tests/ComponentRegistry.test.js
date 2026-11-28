import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { ComponentRegistry } from "../component_registry.js";

async function createFixture(root, folder, manifest, source = null) {
  const directory = resolve(root, folder);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, "component.json"), JSON.stringify(manifest, null, 2));
  if (source !== null) await writeFile(resolve(directory, manifest.entrypoint), source);
}

const baseManifest = {
  schema_version: 1, id: "sample-module", type: "module", name: "Sample Module",
  version: "1.0.0", category: "core_systems", enabled: true,
  entrypoint: "index.mjs", export: "default", keywords: ["sample", "discovery"]
};

test("discovers and loads enabled components without a central import list", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-XXXXXX"));
  try {
    await createFixture(root, "nested/sample-module", baseManifest, "export default { ping: () => 'pong' };");
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 1);
    assert.equal(registry.get("sample-module").instance.ping(), "pong");
    assert.equal(registry.search("discovery").length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("does not load disabled components", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-disabled-XXXXXX"));
  try {
    await createFixture(root, "disabled", { ...baseManifest, enabled: false }, "export default {};");
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 0);
    assert.equal(report.skipped[0].reason, "disabled");
    assert.equal(registry.list().length, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects entrypoints that escape a component directory", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-path-XXXXXX"));
  try {
    await createFixture(root, "nested/unsafe", { ...baseManifest, id: "unsafe-module", entrypoint: "../outside.mjs" });
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 0);
    assert.match(report.errors[0].error, /inside its component directory/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("supports metadata-only systems and modules", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-metadata-XXXXXX"));
  try {
    const manifest = { ...baseManifest, id: "sample-system", type: "system" };
    delete manifest.entrypoint;
    delete manifest.export;
    await createFixture(root, "system", manifest);
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 1);
    assert.equal(registry.get("sample-system").instance, null);
    assert.equal(registry.get("sample-system").type, "system");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects duplicate IDs", () => {
  const registry = new ComponentRegistry();
  registry.register({ manifest: baseManifest });
  assert.throws(() => registry.register({ manifest: baseManifest }), /Duplicate component id/);
});
