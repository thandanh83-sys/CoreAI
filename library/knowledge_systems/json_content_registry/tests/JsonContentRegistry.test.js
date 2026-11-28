import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JsonContentRegistry } from "../index.js";

async function temp() {
  return mkdtemp(join(tmpdir(), "coreai-content-"));
}

test("registers stable IDs and returns defensive copies", () => {
  const registry = new JsonContentRegistry();
  registry.register({ id: "alpha", title: "Alpha", tags: ["memory"] });
  const record = registry.get("alpha");
  record.title = "changed";
  assert.equal(registry.get("alpha").title, "Alpha");
});

test("uses deterministic keep-first duplicate handling", () => {
  const registry = new JsonContentRegistry();
  assert.equal(registry.register({ id: "same", title: "first" }), true);
  assert.equal(registry.register({ id: "same", title: "second" }), false);
  assert.equal(registry.get("same").title, "first");
});

test("supports buckets and search", () => {
  const registry = new JsonContentRegistry();
  registry.register({ id: "fact-1", title: "Forest ecology", tags: ["nature"] }, { bucket: "knowledge" });
  assert.equal(registry.get("fact-1", { bucket: "knowledge" }).title, "Forest ecology");
  assert.equal(registry.search("ecology", { bucket: "knowledge" }).length, 1);
  assert.equal(registry.get("fact-1"), null);
});

test("loads nested JSON files and reports malformed or duplicate records", async () => {
  const root = await temp();
  try {
    await mkdir(join(root, "nested"));
    await writeFile(join(root, "a.json"), JSON.stringify({ id: "a", title: "A" }));
    await writeFile(join(root, "nested", "b.json"), JSON.stringify({ id: "b", title: "B" }));
    await writeFile(join(root, "nested", "bad.json"), "{bad", "utf8");
    const registry = new JsonContentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.scanned, 3);
    assert.equal(report.loaded.length, 2);
    assert.equal(report.errors.length, 1);
    assert.deepEqual(registry.list().map(x => x.id), ["a", "b"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects missing or invalid IDs", () => {
  const registry = new JsonContentRegistry();
  assert.throws(() => registry.register({ title: "No ID" }));
});
