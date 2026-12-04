# OpenMind — Per-file Architecture Map

> **Stale catalog warning (2026-12-04):** the detailed architecture map described below is an older snapshot. The linked `CATALOG/file-architecture-map.json`, its shards, `CATALOG/repository-file-inventory.json` and `CATALOG/identity-network.json` currently cover 1,083 file records and 64 submodule references, while the complete current `main` Git tree contains 10,786 blobs and 76 submodule gitlinks. The map records snapshot `ebb938ed7378198f076e82d30c917295198ef6be`; the current audited tree is `1dd294f22d8f6b2da264da3ab05f41d262a51cfe`. Preserve existing stable IDs, but do not claim full current-tree coverage or use the old counts as current until all three catalogs and their validators are regenerated together.

> **Runtime scope note (2026-12-03):** This is a file-identity and inventory catalog, not an activation map. The canonical AI runtime is one `OpenMindMaster` with one OM-0 text model. Master Council/network code and task-bot modules are legacy reference code only; task-bot execution is disabled. Audio, image and video are FROZEN. File IDs and catalog entries never imply an active runtime participant.

**Branch:** `main` · **Snapshot base:** `822a3804a14c544472f8203e5de1341c38833fd3` · **Verified:** 2026-12-02  
**Coverage:** **1,060 tracked parent-repository file records** and **64 separately pinned submodule references**. The parent Git tree was complete and not truncated.

## Purpose

This catalog assigns every tracked parent-repository file a persistent stable ID, a canonical path locator, entity class, domain, role, lifecycle, I/O contract, composability boundary and review status. It distinguishes native implementation from source archives, task-bot profiles, schemas, tests, configuration templates and draft guidance.

- [Global architecture manifest](../CATALOG/file-architecture-map.json)
- [Detailed file records](../CATALOG/file-architecture-map/files/)
- [Complete tracked path inventory](../CATALOG/repository-file-inventory.json)
- [Human-readable repository map](OPENMIND_REPOSITORY_MAP.md)
- CI validator: [validate-file-architecture-map.mjs](../scripts/validate-file-architecture-map.mjs)

## Storage layout

The manifest contains global policy, summaries, entity registries, I/O profiles, composability profiles, submodule pins, an ordered shard index and a persistent stable-identity ledger. The original sorted shards and supplemental parts 006–011 are preserved. **Part-012 adds the task-Bot Skill/Prompt files and the pairing registry. Part-013 contains the file-identity registry, identity-aware message bus, AI-resource validator, cleanup audit, repository-structure guide and submodule inventory records. Part-014 adds the identity runtime and tests. Part-015 adds the recent training/simulation files and its own shard record.** The result is 1,060 unique records across 15 shards. The 64 pinned upstream repositories also have separate tree inventories in `CATALOG/submodules/inventory/part-001.json` through `part-008.json`; these record pinned tree metadata, counts, top-level paths and selected key files, not a completed line-by-line review of every upstream file.

The validator loads all shards and checks record count, unique legacy path IDs, stable-identity ledger coverage and uniqueness, logical owner/provenance/dependency fields, entity classes, required I/O contracts, composability declarations, registry references, submodule pins and exact path equality with the inventory.

## Entity classification

| Entity class | Files |
|---|---:|
| `SourceReference` | 351 |
| `Documentation` | 132 |
| `TestBenchmark` | 107 |
| `SchemaRule` | 82 |
| `Module` | 74 |
| `MetadataCatalog` | 46 |
| `PromptTemplate` | 38 |
| `Core` | 34 |
| `Asset` | 31 |
| `Tooling` | 30 |
| `Configuration` | 24 |
| `KnowledgeData` | 21 |
| `AI` | 23 |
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
| **Total** | **1,060** |

## Registry snapshot

| Registry | Count | Meaning |
|---|---:|---|
| Indexed runtime components | 69 | 67 enabled, 2 disabled; declarations, not process counts |
| Component manifests on disk | 72 | 69 indexed; three adapter manifests remain host-staged/not indexed |
| Registered Agent manifests | 6 | The competency program applies to 5 non-bot Agents |
| Task bots | 9 | Historical profile records only; UnifiedBotRuntime is frozen and no bot execution handlers run |
| Platform references | 200 | Reference catalog, not 200 live adapters |
| Proxy references | 200 | Reference taxonomy, not 200 live gateways |
| Submodule pointers | 64 | Pinned repositories; inner trees are outside the parent inventory |

**Review state:** 219 parent-repository file records are flagged for content review. Task-bot Skills and Prompts are indexed as separate files with unique IDs and one-to-one links. They remain review-required and do not auto-activate in runtime. Read source, tests and actual consumers before promoting runtime/composability claims.

## Runtime identity and collaboration

Every tracked parent-repository file has a persistent identity such as `OM-FILE-000001` in `stable_identity_ledger`, plus a canonical legacy locator in the form `om-file:<repository-relative-path>`. The stable ID is retained when a file is renamed or moved, provided the migration updates the ledger path and legacy locator without changing the stable ID. IDs identify resources; they do not grant execution permission. `FileIdentityRegistry` validates ledger coverage and uniqueness and supports lookup by stable ID, legacy ID, repository path or a module's own `import.meta.url`. A file can inspect its domain, role, lifecycle, input/output contracts, logical owner, provenance evidence, dependency assessment and declared relationships through `FileIdentityRegistry.getMetadata()` or `getRelationships()`.

Identity namespaces are descriptive: host-registered deterministic Agents may use `agent:<key>`; the canonical Master is `om-master:openmind-master`; task bots use `bot:<id>` as profile references only. The canonical runtime does not register bots or secondary Masters on the message bus and does not expose bot execution messages. Documentation, source snapshots, tests, prompts and configuration files remain addressable resources but are not automatically started as agents.

`OpenMindIdentityRuntime` is a host-owned identity and message service; the canonical OpenMindMaster factory does not build a Master network or register secondary Masters. Its `identify()` / `resolveIdentity()` methods resolve file IDs and explicitly registered participant IDs (`agent:<key>`, `om-master:openmind-master`, or other host-approved participants). Task-bot IDs remain reference metadata and are not registered as execution recipients. Pinned submodules resolve through their `om-submodule:<path>` IDs.

Permission data is deliberately separate from identity metadata. The host may inject `resolveIdentityPermissions` and `authorizeIdentityAction` when constructing the host-owned IdentityRuntime; `getPermissions()` reads the host's effective permission view and `checkPermission()` asks the host authorization callback. Without a permission resolver, permission lookup reports unavailable; without a positive authorization result, actions are denied. Knowing a stable file ID or participant ID never grants execution authority.

Agent Skill/Prompt loading is also approval-gated: `AgentRegistry.getAgentRuntimeBundle()` exposes only registry- and frontmatter-approved pairs, and `AgentRegistry.dispatch()` attaches that bundle at `payload.competencyTraining.skillPromptBundle`. The current Agent registry remains `DRAFT_REVIEW_REQUIRED`, so no draft contents are loaded. This is subordinate guidance, not model-weight training or execution authority.

The same service exposes `sendMessage()`, `sendTask()`, and `registerTaskHandler()`. Task delivery is checked before sending and again at the receiving participant. Task handlers must be explicitly registered with an allowed message type; file existence alone never registers a worker. It retains compatibility methods `planAcrossDomains()` and `runIndependentTasks()`, but both return `SINGLE_INTELLIGENCE_ONLY` and never dispatch work to another Master.

`IdentityMessageBus` reuses the existing `RequestResponseBus` over a bounded in-process transport. It validates registration, message types, payload size and timeouts. The optional `PostgresIdentityMessageQueue` adds persistent outbox records, `FOR UPDATE SKIP LOCKED` worker leases, lease-expiry recovery, bounded retries and dead-letter handling. Callers must explicitly use `enqueueDurable()` and a supervised worker must invoke `processDurableQueue()`; request delivery is at-least-once and consumers must deduplicate by `traceId`. `FederatedHttpTransportHub` adds signed peer authentication, replay-bounded HTTP delivery and a Fetch-compatible ingress handler. Production still requires host-injected PostgreSQL credentials, peer secrets/allowlists, HTTPS mounting and worker supervision.

## Per-file contract

Each record contains `file_id`, exact `path`, `entity_class`, `owner_entity_class`, optional `component_id`, `domain`, `role`, `lifecycle_state`, `input_contract`, `output_contract`, `composability`, `evidence_level`, `io_evidence`, `content_review`, `review_required`, `owner`, `provenance` and `dependency_assessment`. Manifest capabilities do not automatically describe function signatures.

## Ownership, provenance and dependency evidence

- **Owner:** all 1,060 parent-file records have a logical `owner_id`, owner namespace, scope path and evidence basis. Ownership is derived from component manifests, Agent/Bot Skill-Prompt registries, or a directory/registry boundary. It is not a claim that an individual maintainer has been assigned; `accountable_human_owner` remains `NOT_DECLARED`.
- **Provenance:** every record has an origin classification and evidence label. The 171 file records carrying an upstream `source_repository`/commit/path are populated from discovered component manifests; that metadata has not been independently re-verified against every upstream commit. Other origin labels are explicitly path/registry classifications.
- **Dependencies:** 237 file records inherit manifest-declared dependency labels from component manifests. Each record separately lists resolved component references, other dependency labels and composability relations. A composability edge is not treated as an import. **334 code records without a component dependency manifest are flagged `STATIC_IMPORT_SCAN_REQUIRED`; direct imports have not yet been scanned or verified.**
- **Submodules:** 64 Git submodule pointers each have an `om-submodule:<path>` identity with repository URL, tracking branch, pinned commit, logical owner and a `SUBMODULE_PIN_ONLY` dependency status. Their 136,164 internal file paths are catalogued in eight separate submodule tree-index shards, not folded into the parent repository's 1,060-file ID ledger. Tree indexing is not a full code/security review.
- **Review state:** 219 parent-repository files still require content review. A stable ID or a complete metadata record does not change a draft lifecycle or grant runtime authority.

## Cleanup decisions

See [REPOSITORY_CLEANUP_AUDIT.md](REPOSITORY_CLEANUP_AUDIT.md) for the historical two-file cleanup. The current exact-duplicate audit remains `AUDITED_NO_ACTIVE_COMPONENT_DUPLICATES_WITH_RETAINED_EXACT_BLOB_MATCHES`; no current module or documentation file was deleted merely because its responsibility or name resembles another.

## Maintenance rules

1. Regenerate inventory and architecture records from the exact recursive Git tree; never edit counts in isolation.
2. Keep native OpenMind adaptations in `library/` and upstream snapshots/provenance in `sources/`.
3. Keep task-bot handler readiness distinct from provider, tool, modality-adapter, permission and deployment readiness.
4. Keep platform/proxy metadata reference-only until adapters and host authorization exist.
5. Require explicit contracts, bounded execution and tests before composition.
6. Keep draft Skills/Prompts and proposed roles distinct from verified capabilities.
