import test from "node:test";
import assert from "node:assert/strict";
import {ExtractionPassMerger} from "../index.js";

test("keeps earlier pass when later source spans overlap", () => {
  const merger = new ExtractionPassMerger();
  const result = merger.merge([
    [{text: "first", charInterval: {start: 2, end: 8}}],
    [{text: "overlap", charInterval: {start: 6, end: 12}}],
    [{text: "separate", charInterval: {start: 14, end: 20}}]
  ]);
  assert.deepEqual(result.map(item => item.text), ["first", "separate"]);
});

test("uses half-open interval overlap and sorts grounded records by source position", () => {
  const result = new ExtractionPassMerger().merge([
    [{text: "later", charInterval: {start: 10, end: 15}}],
    [{text: "earlier", charInterval: {start: 0, end: 5}}],
    [{text: "touching", charInterval: {start: 15, end: 18}}]
  ]);
  assert.deepEqual(result.map(item => item.text), ["earlier", "later", "touching"]);
});

test("preserves ungrounded records and does not mutate inputs", () => {
  const passes = [[{text: "unknown"}, {text: "grounded", charInterval: {start: 0, end: 3}}]];
  const result = new ExtractionPassMerger().merge(passes);
  assert.equal(result.length, 2);
  assert.notEqual(result[0], passes[0][0]);
});

test("rejects malformed pass containers", () => {
  const merger = new ExtractionPassMerger();
  assert.throws(() => merger.merge(null), TypeError);
  assert.throws(() => merger.merge([{}]), TypeError);
});
