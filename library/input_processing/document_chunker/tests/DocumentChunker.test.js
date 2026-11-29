import test from "node:test";
import assert from "node:assert/strict";
import {DocumentChunker} from "../index.js";

test("splits text while preserving every source character and exact offsets", () => {
  const source = "First sentence. Second sentence. Third sentence.";
  const result = new DocumentChunker().chunk(source, {maxChars: 22, preferSentenceBoundaries: false});
  assert.equal(result.complete, true);
  assert.equal(result.chunks.map(chunk => chunk.text).join(""), source);
  for (const chunk of result.chunks) {
    assert.equal(source.slice(chunk.startOffset, chunk.endOffset), chunk.text);
    assert.ok(chunk.text.length <= 22);
  }
});

test("prefers a nearby sentence boundary without losing whitespace", () => {
  const source = "Alpha sentence. Beta sentence. Gamma sentence.";
  const result = new DocumentChunker().chunk(source, {maxChars: 24});
  assert.ok(result.chunks[0].text.endsWith(". "));
  assert.equal(result.chunks.map(chunk => chunk.text).join(""), source);
});

test("attaches previous context without changing primary source ranges", () => {
  const source = "abcdefghij";
  const result = new DocumentChunker().chunk(source, {
    maxChars: 4, contextWindowChars: 3, preferSentenceBoundaries: false
  });
  assert.equal(result.chunks[1].text, "efgh");
  assert.equal(result.chunks[1].contextText, "bcd");
  assert.equal(result.chunks[1].contextStartOffset, 1);
  assert.equal(result.chunks[1].contextEndOffset, 4);
});

test("supports empty input and explicit chunk caps", () => {
  const chunker = new DocumentChunker();
  assert.deepEqual(chunker.chunk("").chunks, []);
  const capped = chunker.chunk("abcdefghij", {maxChars: 3, maxChunks: 2, preferSentenceBoundaries: false});
  assert.equal(capped.complete, false);
  assert.equal(capped.nextOffset, 6);
});

test("validates limits and never splits a surrogate pair", () => {
  const chunker = new DocumentChunker();
  assert.throws(() => chunker.chunk("abc", {maxChars: 0}), RangeError);
  const result = chunker.chunk("a😀b", {maxChars: 2, preferSentenceBoundaries: false});
  assert.equal(result.chunks.map(chunk => chunk.text).join(""), "a😀b");
  assert.ok(result.chunks.every(chunk => !/[\uD800-\uDBFF]$/.test(chunk.text)));
});
