# Unified Memory — local provenance foundation

## Purpose

\`UnifiedMemory\` provides one local contract for scoped facts with explicit source provenance. It uses \`VersionedStateStore\` for persistence and \`KnowledgeGraph\` for graph export. Conversation, task and spatial memories remain separate adapters; this component does not merge their raw payloads.

## Supported operations

- \`addFact({scopeId, actorId, fact})\`: append a source-backed fact.
- \`getFact(factId, {scopeId})\`: read one fact and its current status.
- \`query({scopeId, subject, predicate, sourceId, status, limit})\`: exact-field filtering.
- \`retractFact(factId, {scopeId, actorId, reasonCode})\`: append a retraction event.
- \`supersedeFact(previousFactId, {scopeId, actorId, fact, reasonCode})\`: append a replacement and a supersession event.
- \`exportGraph({scopeId})\`: project active facts into the existing KnowledgeGraph contract.
- \`stats({scopeId})\`: count active, retracted and superseded facts.

Fact IDs are immutable within a scope. Retraction and supersession preserve the original fact record in the event history. Every fact requires a source ID and a confidence value in [0, 1].

## Boundaries

This is a local JSON/event-ledger foundation, not a distributed memory service or semantic vector index. Query is exact field matching. It does not perform embedding generation, source verification, conflict resolution, profile consolidation, sheaf consistency, MARL or continual model training.

The caller is responsible for source trust, privacy classification, principal authentication and scope binding. Do not store raw conversations, credentials or sensitive personal payloads as fact values. Retraction marks a fact inactive but does not erase it from append-only history; a separate retention/erasure policy is required for legally mandated deletion.
