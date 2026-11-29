import test from "node:test";
import assert from "node:assert/strict";
import {FewShotAlignmentValidator} from "../index.js";

test("accepts examples whose labeled extractions occur in their own source", () => {
  const result = new FewShotAlignmentValidator().validate([{
    id: "ex-1",
    text: "Ada Lovelace wrote notes about the Analytical Engine.",
    extractions: [{extractionClass: "PERSON", extractionText: "Ada Lovelace"}]
  }]);
  assert.equal(result.valid, true);
  assert.equal(result.checked, 1);
  assert.equal(result.failed, 0);
});

test("reports ungrounded and non-exact labels separately", () => {
  const result = new FewShotAlignmentValidator().validate([{
    text: "The old bridge crosses the river.",
    extractions: [
      {extractionClass: "PLACE", text: "Silver Mountain"},
      {extractionClass: "OBJECT", text: "old bridge river"}
    ]
  }], {requireExact: true});
  assert.equal(result.valid, false);
  assert.equal(result.failed, 1);
  assert.equal(result.nonExact, 1);
  assert.deepEqual(result.issues.map(issue => issue.kind), ["failed", "non_exact"]);
});

test("handles empty examples without mutating the input", () => {
  const examples = [{text: "No labels here.", extractions: []}];
  const before = structuredClone(examples);
  const result = new FewShotAlignmentValidator().validate(examples);
  assert.equal(result.valid, true);
  assert.deepEqual(examples, before);
});

test("reports malformed example records and supports early stop", () => {
  const validator = new FewShotAlignmentValidator();
  assert.throws(() => validator.validate(null), TypeError);
  const result = validator.validate([null, {text: "source", extractions: []}], {stopOnFirst: true});
  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].kind, "invalid_example");
});
