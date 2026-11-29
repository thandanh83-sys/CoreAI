import {SourceSpanAligner} from "../source_span_aligner/index.js";

function extractionText(value) {
  if (typeof value === "string") return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  for (const key of ["extractionText", "extraction_text", "text", "quote"]) {
    if (typeof value[key] === "string") return value[key];
  }
  return "";
}

export class FewShotAlignmentValidator {
  constructor({aligner = new SourceSpanAligner(), previewLength = 120} = {}) {
    if (!aligner || typeof aligner.align !== "function") throw new TypeError("aligner must expose align()");
    if (!Number.isInteger(previewLength) || previewLength < 1) throw new RangeError("previewLength must be positive");
    this.aligner = aligner;
    this.previewLength = previewLength;
  }

  validate(examples, {requireExact = false, stopOnFirst = false} = {}) {
    if (!Array.isArray(examples)) throw new TypeError("examples must be an array");
    const issues = [];
    let checked = 0;
    for (let exampleIndex = 0; exampleIndex < examples.length; exampleIndex++) {
      const example = examples[exampleIndex];
      if (!example || typeof example !== "object" || Array.isArray(example)) {
        issues.push({exampleIndex, extractionIndex: -1, kind: "invalid_example", reason: "example must be an object"});
        if (stopOnFirst) break;
        continue;
      }
      const sourceText = example.sourceText ?? example.source_text ?? example.text;
      const extractions = example.extractions ?? [];
      if (typeof sourceText !== "string" || !Array.isArray(extractions)) {
        issues.push({exampleIndex, extractionIndex: -1, kind: "invalid_example", reason: "example requires source text and an extractions array"});
        if (stopOnFirst) break;
        continue;
      }
      for (let extractionIndex = 0; extractionIndex < extractions.length; extractionIndex++) {
        const extraction = extractions[extractionIndex];
        const text = extractionText(extraction);
        checked++;
        const aligned = this.aligner.align(extraction, sourceText);
        let kind = null;
        if (!text.trim() || !aligned.status) kind = "failed";
        else if (requireExact && aligned.status !== "MATCH_EXACT") kind = "non_exact";
        if (kind) {
          issues.push({
            exampleIndex,
            exampleId: example.id ?? example.exampleId ?? null,
            extractionIndex,
            extractionClass: extraction && typeof extraction === "object"
              ? extraction.extractionClass ?? extraction.extraction_class ?? null : null,
            extractionTextPreview: text.slice(0, this.previewLength),
            kind,
            status: aligned.status,
            charInterval: aligned.charInterval,
            reason: aligned.reason
          });
          if (stopOnFirst) break;
        }
      }
      if (stopOnFirst && issues.length) break;
    }
    const failed = issues.filter(issue => issue.kind === "failed").length;
    const nonExact = issues.filter(issue => issue.kind === "non_exact").length;
    return {valid: issues.length === 0, checked, failed, nonExact, hasFailed: failed > 0, hasNonExact: nonExact > 0, issues};
  }
}

export const validateFewShotExamples = (examples, options) =>
  new FewShotAlignmentValidator().validate(examples, options);
export default FewShotAlignmentValidator;
