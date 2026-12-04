function getInterval(extraction) {
  const interval = extraction?.charInterval ?? extraction?.char_interval;
  if (!interval || typeof interval !== "object") return null;
  const start = interval.start ?? interval.start_pos;
  const end = interval.end ?? interval.end_pos;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start) return null;
  return {start, end};
}

function overlaps(left, right) {
  return left.start < right.end && right.start < left.end;
}

export class ExtractionPassMerger {
  merge(passes) {
    if (!Array.isArray(passes)) throw new TypeError("passes must be an array");
    const merged = [];
    for (let passIndex = 0; passIndex < passes.length; passIndex++) {
      if (!Array.isArray(passes[passIndex])) throw new TypeError("each extraction pass must be an array");
      for (const extraction of passes[passIndex]) {
        if (!extraction || typeof extraction !== "object" || Array.isArray(extraction)) continue;
        const interval = getInterval(extraction);
        if (interval && merged.some(item => item.interval && overlaps(interval, item.interval))) continue;
        merged.push({extraction: {...extraction}, interval, order: merged.length});
      }
    }
    merged.sort((a, b) => {
      if (a.interval && b.interval) return a.interval.start - b.interval.start || a.order - b.order;
      if (a.interval) return -1;
      if (b.interval) return 1;
      return a.order - b.order;
    });
    return merged.map(item => item.extraction);
  }
}

export const mergeExtractionPasses = passes => new ExtractionPassMerger().merge(passes);
export default ExtractionPassMerger;
