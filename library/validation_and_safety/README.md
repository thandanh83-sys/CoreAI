# Validation & Safety

This category checks whether data and actions satisfy declared contracts. It does not certify that every claim is true or that a host system is secure.

## Current components

- `dataset-integrity-validator` — checks index/detail consistency, missing fields, duplicate IDs and unresolved references.
- `evidence-tone-validator` — checks literal quote presence and configured tone phrases; not a general hallucination detector.
- `few-shot-alignment-validator` — checks whether labeled few-shot extractions can be grounded in their own source text.
- `platform-request-validator` — validates the shared request envelope and binds its actor to an externally authenticated principal.
- `source-span-aligner` — aligns extracted phrases to source text and returns bounded half-open character/token intervals.

Validation results should preserve evidence and explain failures. A passed structural check is not proof of factual correctness.
