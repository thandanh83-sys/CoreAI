# Output Processing

Output Processing makes results consistent and traceable without assuming that they came from a language model.

## Current components

- `extraction-pass-merger` — merges ordered extraction passes using half-open source spans; earlier passes win on overlap while ungrounded records are retained.
- `response-normalizer` — normalizes outputs into a stable answer/detail/source/meta envelope without rendering HTML.

Keep source spans and provenance intact. Normalization must not silently turn missing evidence into confident claims.
