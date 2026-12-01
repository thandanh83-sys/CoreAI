# OpenMind — Per-file Architecture Map

**Branch:** `main` · **Snapshot base:** `72f84565f5cfe4ef084662786291721625bec3fe` · **Verified:** 2026-12-01  
**Coverage:** **1,043 tracked parent-repository file records** and **64 separately pinned submodule references**. The parent Git tree was complete and not truncated.

## Purpose

This catalog assigns every tracked parent-repository file a persistent stable ID, a canonical path locator, entity class, domain, role, lifecycle, I/O contract, composability boundary and review status. It distinguishes native implementation from source archives, task-bot profiles, schemas, tests, configuration templates and draft guidance.

- [Global architecture manifest](../CATALOG/file-architecture-map.json)
- [Detailed file records](../CATALOG/file-architecture-map/files/)
- [Complete tracked path inventory](../CATALOG/repository-file-inventory.json)
- [Human-readable repository map](OPENMIND_REPOSITORY_MAP.md)
- CI validator: [validate-file-architecture-map.mjs](../scripts/validate-file-architecture-map.mjs)

## Storage layout

The manifest contains global policy, summaries, entity registries, I/O profiles, composability profiles, submodule pins, an ordered shard index and a persistent stable-identity ledger. The original sorted shards and supplemental parts 006–011 are preserved. **Part-012 adds the task-Bot Skill/Prompt files and the pairing registry. Part-013 contains the file-identity registry, identity-aware message bus, AI-resource validator, cleanup audit, repository-structure guide, submodule inventory records and its own shard record.** The result is 1,043 unique records across 13 shards. The 64 pinned upstream repositories also have separate tree inventories in `CATALOG/submodules/inventory/part-001.json` through `part-008.json`; these record pinned tree metadata, counts, top-level paths and selected key files, not a completed line-by-line review of every upstream file.

The validator loads all shards and checks record count, unique legacy path IDs, stable-identity ledger coverage and uniqueness, entity classes, required I/O contracts, composability declarations, registry references, submodule pins and exact path equality with the inventory.

## Entity classification

| Entity class | Files |
|---|---:|
| `SourceReference` | 351 |
| `Documentation` | 128 |
| `TestBenchmark` | 101 |
| `SchemaRule` | 82 |
| `Module` | 73 |
| `MetadataCatalog` | 44 |
| `PromptTemplate` | 38 |
| `Core` | 33 |
| `Asset` | 31 |
| `Tooling` | 30 |
| `Configuration` | 24 |
| `KnowledgeData` | 21 |
| `AI` | 20 |
| `Playbook` | 20 |
| `Agent` | 12 |
| `PlatformAdapter` | 12 |
| `Skill` | 10 |
| `ArchitectureMetadata` | 9 |
| `UI` | 8 |
| `Proxy` | 2 |
| `Platform` | 1 |
| `Bot` | 1 |
| `Unknown` | 1 |
| **Total** | **1,043** |

## Registry snapshot

| Registry | Count | Meaning |
|---|---:|---|
| Discovered component manifests | 69 | 68 enabled, 1 disabled; declarations, not process counts |
| Registered Agent manifests | 6 | The competency program applies to 5 non-bot Agents |
| Task bots | 9 | Registered handlers with capability gates; not proof of production deployment |
| Platform references | 200 | Reference catalog, not 200 live adapters |
| Proxy references | 200 | Reference taxonomy, not 200 live gateways |
| Submodule pointers | 64 | Pinned repositories; inner trees are outside the parent inventory |

**Review state:** 204 parent-repository file records are flagged for content review. Task-bot Skills and Prompts are indexed as separate files with unique IDs and one-to-one links. They remain review-required and do not auto-activate in runtime. Read source, tests and actual consumers before promoting runtime/composability claims.

## Runtime identity and collaboration

Every tracked parent-repository file has a persistent identity such as `OM-FILE-000001` in `stable_identity_ledger`, plus a canonical legacy locator in the form `om-file:<repository-relative-path>`. The stable ID is retained when a file is renamed or moved, provided the migration updates the ledger path and legacy locator without changing the stable ID. IDs identify resources; they do not grant execution permission. `FileIdentityRegistry` validates ledger coverage and uniqueness and supports lookup by stable ID, legacy ID, repository path or a module's own `import.meta.url`. A file can inspect its domain, role, lifecycle, input/output contracts and declared relationships.

Runtime participants use separate identity namespaces: registered agents retain `agent:<key>`; Master instances use `om-master:<master-profile-id>`; task bots use `bot:<bot-id>`. The Master network registers six canonical executable Agents. `OpenMindGenerativeRuntime` registers its loaded task-bot profiles when the shared Core has an active identity registry and message bus. Bot execution messages are accepted only from Master participants; Master/Agent/Bot messages are stored in the bounded bot inbox. Documentation, source snapshots, tests, prompts and configuration files remain addressable resources but are not automatically started as agents.

`IdentityMessageBus` reuses the existing `RequestResponseBus` over a bounded in-process transport. It validates registration, message types, payload size and timeouts. The optional `PostgresIdentityMessageQueue` adds persistent outbox records, `FOR UPDATE SKIP LOCKED` worker leases, lease-expiry recovery, bounded retries and dead-letter handling. Callers must explicitly use `enqueueDurable()` and a supervised worker must invoke `processDurableQueue()`; request delivery is at-least-once and consumers must deduplicate by `traceId`. `FederatedHttpTransportHub` adds signed peer authentication, replay-bounded HTTP delivery and a Fetch-compatible ingress handler. Production still requires host-injected PostgreSQL credentials, peer secrets/allowlists, HTTPS mounting and worker supervision.

## Per-file contract

Each record contains `file_id`, exact `path`, `entity_class`, `owner_entity_class`, optional `component_id`, `domain`, `role`, `lifecycle_state`, `input_contract`, `output_contract`, `composability`, `evidence_level`, `io_evidence`, `content_review` and `review_required`. Manifest capabilities do not automatically describe function signatures.

## Cleanup decisions

See [REPOSITORY_CLEANUP_AUDIT.md](REPOSITORY_CLEANUP_AUDIT.md) for the two removed orphan files and the rationale for retaining the remaining source archives, catalogs and technical documentation.

## Maintenance rules

1. Regenerate inventory and architecture records from the exact recursive Git tree; never edit counts in isolation.
2. Keep native OpenMind adaptations in `library/` and upstream snapshots/provenance in `sources/`.
3. Keep task-bot handler readiness distinct from provider, tool, modality-adapter, permission and deployment readiness.
4. Keep platform/proxy metadata reference-only until adapters and host authorization exist.
5. Require explicit contracts, bounded execution and tests before composition.
6. Keep draft Skills/Prompts and proposed roles distinct from verified capabilities.
