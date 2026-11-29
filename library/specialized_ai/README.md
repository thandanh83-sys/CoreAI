# Specialized AI

Domain-specific components belong here when their contracts are too narrow to be general-purpose infrastructure.

## Current components

- `game-content-role-catalog` — metadata-only descriptors for 12 source-defined content roles; not 12 autonomous agents.
- `game-content-validator` — deterministic validation for supported Plant, Zombie and Level content.
- `vietnamese-poetry-surface-analyzer` — extracts line context and orthographic thanh Bằng/Trắc counts through transparent heuristics.

A domain-specific heuristic must remain honest about what it measures. Surface analysis is not semantic interpretation, rhyme detection or a language model.
