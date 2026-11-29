# Input Processing

Input Processing turns raw material into bounded, structured signals that later components can inspect.

## Current components

- `document-chunker` — splits long text into sentence-aware chunks while preserving source offsets.
- `entity-extractor` — matches entity names and aliases from caller-supplied local records.
- `intent-classifier` — applies configurable action, relation and question-pattern rules.
- `text-preprocessor` — performs local Vietnamese-aware normalization, abbreviation expansion, stopword filtering and optional vocabulary correction.

These are local processing components. Their outputs are signals for downstream systems, not proof of intent or factual correctness.
