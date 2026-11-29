import test from "node:test";
import assert from "node:assert/strict";
import {SourceSpanAligner} from "../index.js";

test("returns exact half-open offsets for literal evidence", () => {
  const source = "A quiet river crosses the old town.";
  const result = new SourceSpanAligner().align("river crosses", source);
  assert.equal(result.status, "MATCH_EXACT");
  assert.deepEqual(result.charInterval, {start: 8, end: 22});
  assert.equal(source.slice(result.charInterval.start, result.charInterval.end), "river crosses");
});

test("matches normalized Unicode tokens when spacing or case differs", () => {
  const source = "Quạt   giấy khép lại mùa thi.";
  const result = new SourceSpanAligner().align("QUẠT giấy khép lại", source);
  assert.equal(result.status, "MATCH_EXACT");
  assert.deepEqual(result.charInterval, {start: 0, end: 20});
});

test("uses ordered fuzzy alignment and reports confidence and density", () => {
  const result = new SourceSpanAligner({fuzzyThreshold: 0.7}).align(
    "the quick fox", "the very quick brown fox jumps"
  );
  assert.equal(result.status, "MATCH_FUZZY");
  assert.equal(result.confidence, 1);
  assert.ok(result.density < 1);
  assert.equal(result.charInterval.start, 0);
});

test("rejects unsupported evidence when partial matches are disabled", () => {
  const result = new SourceSpanAligner({acceptPartial: false}).align(
    "silver mountain", "silver moon rises"
  );
  assert.equal(result.status, null);
  assert.equal(result.charInterval, null);
});

test("preserves UTF-16 offsets around emoji and CJK text", () => {
  const source = "😀東京の図書館で本を読む";
  const result = new SourceSpanAligner().align("図書館", source);
  assert.equal(result.status, "MATCH_EXACT");
  assert.equal(source.slice(result.charInterval.start, result.charInterval.end), "図書館");
});

test("supports sequential occurrence alignment and invalid inputs", () => {
  const source = "echo then echo";
  const aligner = new SourceSpanAligner();
  const matches = aligner.alignMany(["echo", "echo"], source, {sequential: true});
  assert.deepEqual(matches.map(item => item.charInterval.start), [0, 10]);
  assert.throws(() => aligner.align("x", source, {searchFrom: -1}), RangeError);
  assert.throws(() => aligner.alignMany("not-an-array", source), TypeError);
});
