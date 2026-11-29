# Memory Systems

Memory components preserve selected state across time without turning every interaction into permanent storage.

## Current components

- `bounded-task-memory` — capped task outcome metadata; no prompts or secrets.
- `conversation-context-memory` — bounded in-memory entity and intent references, not raw messages.
- `experience-archive` — scoped execution metadata, compact traces and evaluation outcomes; rejects raw input/output content.
- `grid-memory` — discovered grid-cell state per map.
- `unified-memory` — provenance-backed fact ledger with explicit retraction and supersession.
- `versioned-state-store` — local JSON persistence with schema versions and backup recovery.

Memory is not synonymous with model training. Each store has a declared scope, retention policy and data contract. Do not persist sensitive content merely because a component can store it.
