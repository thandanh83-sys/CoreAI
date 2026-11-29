const SENTENCE_BOUNDARY = /[.!?。！？]+["'”’)\]]*(?:[ \t]+|\r?\n+|$)|\r?\n+/gu;

function isHighSurrogate(code) { return code >= 0xD800 && code <= 0xDBFF; }
function isLowSurrogate(code) { return code >= 0xDC00 && code <= 0xDFFF; }

function safeEnd(text, start, end, maxChars) {
  if (end < text.length && end > start &&
      isHighSurrogate(text.charCodeAt(end - 1)) &&
      isLowSurrogate(text.charCodeAt(end))) end -= 1;
  if (end <= start) {
    end = Math.min(text.length, start + Math.max(1, maxChars));
    if (end < text.length && isHighSurrogate(text.charCodeAt(end - 1)) &&
        isLowSurrogate(text.charCodeAt(end))) end += 1;
  }
  return end;
}

function safeContextStart(text, offset) {
  if (offset > 0 && offset < text.length &&
      isLowSurrogate(text.charCodeAt(offset)) &&
      isHighSurrogate(text.charCodeAt(offset - 1))) return offset - 1;
  return offset;
}

export class DocumentChunker {
  chunk(text, {
    documentId = null,
    maxChars = 2000,
    contextWindowChars = 0,
    maxChunks = Number.POSITIVE_INFINITY,
    preferSentenceBoundaries = true,
    minBoundaryRatio = 0.5
  } = {}) {
    if (typeof text !== "string") throw new TypeError("text must be a string");
    if (!Number.isInteger(maxChars) || maxChars < 1) throw new RangeError("maxChars must be a positive integer");
    if (!Number.isInteger(contextWindowChars) || contextWindowChars < 0) throw new RangeError("contextWindowChars must be a non-negative integer");
    if (!(maxChunks === Number.POSITIVE_INFINITY || (Number.isInteger(maxChunks) && maxChunks >= 0))) {
      throw new RangeError("maxChunks must be a non-negative integer or Infinity");
    }
    if (!Number.isFinite(minBoundaryRatio) || minBoundaryRatio < 0 || minBoundaryRatio > 1) {
      throw new RangeError("minBoundaryRatio must be between 0 and 1");
    }

    const chunks = [];
    let cursor = 0;
    while (cursor < text.length && chunks.length < maxChunks) {
      const hardEnd = safeEnd(text, cursor, Math.min(text.length, cursor + maxChars), maxChars);
      let end = hardEnd;
      if (preferSentenceBoundaries && hardEnd < text.length) {
        const window = text.slice(cursor, hardEnd);
        let candidate = -1;
        for (const match of window.matchAll(SENTENCE_BOUNDARY)) {
          const boundary = cursor + match.index + match[0].length;
          if (boundary <= hardEnd && boundary - cursor >= Math.floor(maxChars * minBoundaryRatio)) candidate = boundary;
        }
        if (candidate > cursor) end = candidate;
      }
      end = safeEnd(text, cursor, end, maxChars);
      const contextStartOffset = safeContextStart(text, Math.max(0, cursor - contextWindowChars));
      chunks.push({
        documentId,
        chunkIndex: chunks.length,
        text: text.slice(cursor, end),
        startOffset: cursor,
        endOffset: end,
        contextText: text.slice(contextStartOffset, cursor),
        contextStartOffset,
        contextEndOffset: cursor
      });
      cursor = end;
    }
    return {documentId, sourceLength: text.length, chunks, complete: cursor >= text.length, nextOffset: cursor};
  }
}

export const chunkDocument = (text, options) => new DocumentChunker().chunk(text, options);
export default DocumentChunker;
