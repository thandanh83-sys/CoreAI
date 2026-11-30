# OpenMind — File Architecture Map

**Snapshot:** `a5f21ea6efda7c075667c9b61b9d9a6df6afeac8`  
**Coverage:** 783 tracked file paths including this map, its companion document and validator; 64 pinned submodule pointers are separately enumerated. The source Git tree was complete and not truncated.

## Purpose

This index maps every tracked repository path to an architectural role, entity class, I/O declaration and composability boundary. It distinguishes native component manifests from bot blueprints, platform/proxy reference catalogs, source archives, tests, docs and presentation assets.

Machine-readable per-file map: [`CATALOG/file-architecture-map.json`](../CATALOG/file-architecture-map.json). Validator: [`scripts/validate-file-architecture-map.mjs`](../scripts/validate-file-architecture-map.mjs).

## File classification

| Entity class | Files |
|---|---:|
| `SourceReference` | 352 |
| `Documentation` | 84 |
| `SchemaRule` | 77 |
| `TestBenchmark` | 69 |
| `Module` | 45 |
| `Asset` | 30 |
| `Unknown` | 30 |
| `MetadataCatalog` | 18 |
| `Tooling` | 17 |
| `Core` | 14 |
| `Configuration` | 11 |
| `Agent` | 10 |
| `AI` | 9 |
| `UI` | 8 |
| `PlatformAdapter` | 3 |
| `Proxy` | 2 |
| `ArchitectureMetadata` | 1 |
| `Platform` | 1 |
| `Bot` | 1 |
| `Playbook` | 1 |
| **Total** | **783** |

## Entity registries

| Registry | Count | Meaning |
|---|---:|---|
| Component manifests | 64 | 63 enabled, 1 disabled; declarations, not runtime proof |
| Agent manifests | 5 | Registered definitions, not independent model instances |
| Bot blueprints | 9 | Role-to-component mappings, not running bots |
| Platform catalog | 200 | Reference taxonomy, not integrated adapters |
| Proxy catalog | 200 | Capability/review taxonomy, not live gateways |
| Submodule pointers | 64 | Pinned repositories; internal file trees are not expanded |

## Verified architectural facts

- Component types: 26 modules, 30 systems, 3 adapters and 5 agents.
- 24 component-to-component dependency edges resolve to native component IDs.
- 60 dependency labels are not component IDs; they need explicit external/runtime dependency typing.
- No duplicate component IDs were found.
- Duplicate audit status: `AUDITED_NO_EXACT_DUPLICATES`; it records adjacent but distinct responsibilities, not exact duplicates.
- Platform related-component IDs and proxy component paths resolve to the native component registry.
- The ML library lists Naive Bayes, KNN, Decision Tree, K-Means, Collaborative Filtering, Q-Learning and vector retrieval. The Transformers.js adapter is disabled; the catalog does not establish installed model weights or a live LLM runtime.
- Platform entries are reference-only. Proxy entries include 31 support-capability-only, 144 proposed/not implemented, 6 restricted-review-required and 19 privileged-infrastructure-review entries.

## Per-file contract

Each JSON record includes a stable `file_id`, exact path, entity class, owning component when known, declared inputs/outputs, composability, evidence level and review requirement.

Component manifests prove declared capabilities and dependencies, not exact function signatures. The map marks the limits. Path-inferred files require content review before their I/O is treated as an executable contract. Submodules are pinned references, not fully reviewed content.

## Native-first rules

1. Inspect an existing component and duplicate-audit boundaries before building a replacement.
2. Prefer declared dependencies; peer/cross-layer fusion needs explicit contracts and integration tests.
3. Agents/bots cannot grant themselves model, shell, network, proxy or external-write permissions.
4. Platform/proxy entries remain reference-only until a native adapter and authorization boundary exist.
5. Each experiment needs positive/negative tests, schema mismatch, timeout, duplicate event, loop/cancellation, permission denial and partial-failure cases where applicable.
6. Compare quality, latency, resource use, failure recovery and portability against a baseline.
7. Keep only reproducible improvements and preserve rollback.
8. Do not delete adjacent components without API/contract/test evidence of duplication or dead flow.

## Full file list

The complete 783-path per-file architecture map is in the JSON file. The path-only list is in [`OPENMIND_FILE_INVENTORY.md`](OPENMIND_FILE_INVENTORY.md).
