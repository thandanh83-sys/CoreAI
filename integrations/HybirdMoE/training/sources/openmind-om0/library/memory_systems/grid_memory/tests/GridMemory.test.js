import test from "node:test";
import assert from "node:assert/strict";
import { GridMemory } from "../index.js";

const maps = {
  village: { width: 256, height: 192, tileSize: 64 },
  forest: { width: 128, height: 128, columns: 2, rows: 2, tileSize: 64 }
};

test("reveals a bounded square around the current cell", () => {
  const memory = new GridMemory({ maps });
  const result = memory.reveal("village", { x: 70, y: 70 }, 1);
  assert.equal(result.changed, true);
  assert.deepEqual(result.newlyDiscovered, [0, 1, 2, 4, 5, 6, 8, 9, 10]);
});

test("keeps discovered cells isolated by map", () => {
  const memory = new GridMemory({ maps });
  memory.reveal("village", { x: 1, y: 1 }, 0);
  assert.deepEqual(memory.getDiscoveredCells("village"), [0]);
  assert.deepEqual(memory.getDiscoveredCells("forest"), []);
});

test("restores only valid unique cell indices for known maps", () => {
  const memory = new GridMemory({ maps, initialState: {
    village: [0, 0, 1, -1, 99, 2.5],
    unknown: [1, 2]
  } });
  assert.deepEqual(memory.getDiscoveredCells("village"), [0, 1]);
  assert.deepEqual(memory.restore({ forest: [0, 1, 1, 4, 100] }), { restored: 2, ignoredMaps: [] });
  assert.deepEqual(memory.getDiscoveredCells("forest"), [0, 1]);
});

test("clamps positions to map boundaries and caps reveal radius", () => {
  const memory = new GridMemory({ maps, maxRadius: 1 });
  memory.reveal("village", { x: 9999, y: 9999 }, 100);
  assert.deepEqual(memory.getDiscoveredCells("village"), [6, 7, 10, 11]);
});

test("exports a stable snapshot and ignores unknown maps", () => {
  const memory = new GridMemory({ maps });
  memory.reveal("forest", { x: 1, y: 1 }, 0);
  memory.restore({ missing: [0] });
  assert.deepEqual(memory.snapshot(), { forest: [0] });
});

test("rejects invalid map dimensions and positions", () => {
  assert.throws(() => new GridMemory({ maps: { broken: { width: 0, height: 10 } } }), RangeError);
  const memory = new GridMemory({ maps });
  assert.throws(() => memory.reveal("village", { x: NaN, y: 2 }, 0), TypeError);
});
