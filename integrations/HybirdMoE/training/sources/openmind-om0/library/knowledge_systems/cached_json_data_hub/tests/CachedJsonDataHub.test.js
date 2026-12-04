import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { CachedJsonDataHub } from "../index.js";

test("loads filename-keyed collections and returns defensive copies", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-hub-"));
  try {
    await mkdir(resolve(root, "plants"));
    await writeFile(resolve(root, "plants/a.json"), JSON.stringify({ name: "A" }));
    const hub = new CachedJsonDataHub({ rootDirectory: root, collections: { plants: "plants" } });
    const first = await hub.collection("plants");
    first.a.name = "changed";
    assert.equal((await hub.get("plants", "a")).name, "A");
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("refreshes cache when a collection file changes", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-hub-"));
  try {
    await mkdir(resolve(root, "items"));
    const file = resolve(root, "items/item.json");
    await writeFile(file, JSON.stringify({ value: 1 }));
    const hub = new CachedJsonDataHub({ rootDirectory: root, collections: { items: "items" } });
    assert.equal((await hub.get("items", "item")).value, 1);
    await new Promise(resolvePromise => setTimeout(resolvePromise, 10));
    await writeFile(file, JSON.stringify({ value: 222 }));
    assert.equal((await hub.get("items", "item")).value, 222);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test("rejects paths outside the root and unknown collections", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-hub-"));
  try {
    assert.throws(() => new CachedJsonDataHub({ rootDirectory: root, collections: { bad: "../outside" } }), /inside rootDirectory/);
    const hub = new CachedJsonDataHub({ rootDirectory: root, collections: { ok: "ok" } });
    await assert.rejects(hub.collection("missing"), /Unknown collection/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
