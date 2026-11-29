# Knowledge Systems

Knowledge Systems stores and retrieves explicit local records. The current foundations favor inspectable structures over hidden model behavior.

## Current components

- `cached-json-data-hub` — read-only file-oriented JSON collections with change detection and defensive copies.
- `json-content-registry` — deterministic nested JSON registry with stable IDs and duplicate policy.
- `knowledge-graph` — explicit entity/relation graph with bounded traversal.
- `local-text-search` — lexical search using field weights, an inverted index and TF-IDF; no embeddings.

Keep source provenance attached to records. Do not describe lexical retrieval as vector search or an explicit relation graph as an automatically inferred semantic knowledge graph.
