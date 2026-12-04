function tokenizeWords(text) {
  const tokens = [];
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter("und", {granularity: "word"});
    for (const part of segmenter.segment(text)) {
      if (part.isWordLike) {
        tokens.push({text: part.segment, startOffset: part.index, endOffset: part.index + part.segment.length});
      }
    }
    return tokens;
  }
  const pattern = /[\p{L}\p{N}]+/gu;
  for (const match of text.matchAll(pattern)) {
    tokens.push({text: match[0], startOffset: match.index, endOffset: match.index + match[0].length});
  }
  return tokens;
}

function normalizeToken(value) {
  return value.normalize("NFKC").toLowerCase();
}

function getExtractionText(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  for (const key of ["extractionText", "extraction_text", "text", "quote"]) {
    if (typeof value[key] === "string") return value[key];
  }
  return "";
}

function intervalForTokens(tokens, start, end) {
  if (start < 0 || end < start) return null;
  return {start: tokens[start].startOffset, end: tokens[end].endOffset};
}

export class SourceSpanAligner {
  constructor({
    fuzzyThreshold = 0.75,
    minDensity = 1 / 3,
    maxGapTokens = 20,
    maxCandidates = 5000,
    acceptPartial = true
  } = {}) {
    if (!Number.isFinite(fuzzyThreshold) || fuzzyThreshold < 0 || fuzzyThreshold > 1) {
      throw new RangeError("fuzzyThreshold must be between 0 and 1");
    }
    if (!Number.isFinite(minDensity) || minDensity < 0 || minDensity > 1) {
      throw new RangeError("minDensity must be between 0 and 1");
    }
    if (!Number.isInteger(maxGapTokens) || maxGapTokens < 0) throw new RangeError("maxGapTokens must be non-negative");
    if (!Number.isInteger(maxCandidates) || maxCandidates < 1) throw new RangeError("maxCandidates must be positive");
    this.fuzzyThreshold = fuzzyThreshold;
    this.minDensity = minDensity;
    this.maxGapTokens = maxGapTokens;
    this.maxCandidates = maxCandidates;
    this.acceptPartial = Boolean(acceptPartial);
  }

  align(extraction, sourceText, {searchFrom = 0} = {}) {
    const extractionText = getExtractionText(extraction);
    if (typeof sourceText !== "string") throw new TypeError("sourceText must be a string");
    if (!Number.isInteger(searchFrom) || searchFrom < 0 || searchFrom > sourceText.length) {
      throw new RangeError("searchFrom must be a valid source character offset");
    }
    if (!extractionText.trim()) return {status: null, alignmentStatus: null, charInterval: null, tokenInterval: null, confidence: 0, density: 0, reason: "empty-extraction"};

    const exactStart = sourceText.indexOf(extractionText, searchFrom);
    if (exactStart >= 0) {
      const exactEnd = exactStart + extractionText.length;
      const sourceTokens = tokenizeWords(sourceText);
      const first = sourceTokens.findIndex(token => token.startOffset >= exactStart);
      const last = sourceTokens.findLastIndex
        ? sourceTokens.findLastIndex(token => token.endOffset <= exactEnd && token.startOffset < exactEnd)
        : (() => { for (let i = sourceTokens.length - 1; i >= 0; i--) if (sourceTokens[i].endOffset <= exactEnd && sourceTokens[i].startOffset < exactEnd) return i; return -1; })();
      return {
        status: "MATCH_EXACT", alignmentStatus: "MATCH_EXACT",
        charInterval: {start: exactStart, end: exactEnd},
        tokenInterval: first >= 0 && last >= first ? {start: first, end: last + 1} : null,
        confidence: 1, density: 1, reason: "literal-substring"
      };
    }

    const sourceTokens = tokenizeWords(sourceText);
    const extractionTokens = tokenizeWords(extractionText);
    const wanted = extractionTokens.map(token => normalizeToken(token.text));
    if (!wanted.length) return {status: null, alignmentStatus: null, charInterval: null, tokenInterval: null, confidence: 0, density: 0, reason: "no-word-tokens"};

    const candidates = [];
    for (let i = 0; i < sourceTokens.length && candidates.length < this.maxCandidates; i++) {
      if (sourceTokens[i].startOffset < searchFrom) continue;
      if (normalizeToken(sourceTokens[i].text) === wanted[0]) candidates.push(i);
    }

    let best = null;
    const maxSpan = wanted.length + this.maxGapTokens;
    for (const candidate of candidates) {
      let cursor = candidate;
      const matched = [];
      for (const target of wanted) {
        let found = -1;
        const stop = Math.min(sourceTokens.length, cursor + this.maxGapTokens + 1);
        for (let j = cursor; j < stop; j++) {
          if (normalizeToken(sourceTokens[j].text) === target) { found = j; break; }
        }
        if (found < 0) continue;
        matched.push(found);
        cursor = found + 1;
      }
      if (!matched.length) continue;
      const first = matched[0];
      const last = matched[matched.length - 1];
      const spanTokens = last - first + 1;
      const confidence = matched.length / wanted.length;
      const density = matched.length / spanTokens;
      const candidateResult = {first, last, matched: matched.length, spanTokens, confidence, density};
      if (!best || confidence > best.confidence ||
          (confidence === best.confidence && density > best.density) ||
          (confidence === best.confidence && density === best.density && spanTokens < best.spanTokens) ||
          (confidence === best.confidence && density === best.density && spanTokens === best.spanTokens && first < best.first)) {
        best = candidateResult;
      }
    }

    if (!best) return {status: null, alignmentStatus: null, charInterval: null, tokenInterval: null, confidence: 0, density: 0, reason: "no-token-match"};
    const contiguous = best.matched === wanted.length && best.spanTokens === wanted.length;
    let status = null;
    if (contiguous) status = "MATCH_EXACT";
    else if (best.confidence >= this.fuzzyThreshold && best.density >= this.minDensity) status = "MATCH_FUZZY";
    else if (this.acceptPartial && best.matched >= Math.min(2, wanted.length)) status = "MATCH_LESSER";

    if (!status) {
      return {
        status: null, alignmentStatus: null, charInterval: null, tokenInterval: null,
        confidence: best.confidence, density: best.density, reason: "below-alignment-threshold"
      };
    }

    return {
      status, alignmentStatus: status,
      charInterval: intervalForTokens(sourceTokens, best.first, best.last),
      tokenInterval: {start: best.first, end: best.last + 1},
      confidence: best.confidence, density: best.density,
      reason: contiguous ? "normalized-token-sequence" : "ordered-token-alignment"
    };
  }

  alignMany(extractions, sourceText, {sequential = false, searchFrom = 0} = {}) {
    if (!Array.isArray(extractions)) throw new TypeError("extractions must be an array");
    let cursor = searchFrom;
    return extractions.map((extraction, index) => {
      const result = this.align(extraction, sourceText, {searchFrom: cursor});
      if (sequential && result.charInterval) cursor = result.charInterval.end;
      return {index, extraction, ...result};
    });
  }
}

export const alignSourceSpan = (extraction, sourceText, options) =>
  new SourceSpanAligner().align(extraction, sourceText, options);
export default SourceSpanAligner;
