# OpenMind — File Architecture Map

**Base snapshot:** `1113d39185fcd4d6553d233ac51e725b93ceb055` · **Post-refactor commit:** `9dab1d9614cd3543d3e1c0971a625b143ead1e02`  
**Coverage:** 816 tracked file records and 64 separately pinned submodule references. The source Git tree was complete and not truncated.

## Purpose

This catalog assigns each tracked file a stable ID, entity class, architectural role, input/output declaration and composability boundary. It separates native components from bot blueprints, reference catalogs, upstream source archives, tests, documentation and presentation resources.

- Manifest and global metadata: [`CATALOG/file-architecture-map.json`](../CATALOG/file-architecture-map.json)
- Detailed per-file records: [`CATALOG/file-architecture-map/files/`](../CATALOG/file-architecture-map/files/)
- Complete path inventory: [`CATALOG/repository-file-inventory.json`](../CATALOG/repository-file-inventory.json)
- CI validator: [`scripts/validate-file-architecture-map.mjs`](../scripts/validate-file-architecture-map.mjs)

## Storage layout

The manifest keeps global policy, summaries, entity registries, I/O profiles, composability profiles and an ordered shard index. The five original sorted shards and supplemental part-006 are preserved. Eight new native module/documentation paths and the part-007 shard record are in part-007; four candidate-generator helpers plus part-008 are in the eighth shard, bringing coverage to 816 files.

The validator loads all eight shards, verifies their record counts and path ranges, then checks every record contract and compares the combined path list with the repository inventory.

## File classification

| Entity class | Files |
|---|---:|
| `SourceReference` | 352 |
| `Documentation` | 86 |
| `SchemaRule` | 78 |
| `TestBenchmark` | 71 |
| `Module` | 53 |
| `Asset` | 31 |
| `Unknown` | 30 |
| `MetadataCatalog` | 21 |
| `Tooling` | 22 |
| `Core` | 14 |
| `AI` | 15 |
| `Configuration` | 11 |
| `Agent` | 10 |
| `UI` | 8 |
| `PlatformAdapter` | 3 |
| `Proxy` | 2 |
| `ArchitectureMetadata` | 6 |
| `Platform` | 1 |
| `Bot` | 1 |
| `Playbook` | 1 |
| **Total** | **816** |

## Registry and review counts

| Registry | Count | Meaning |
|---|---:|---|
| Component manifests | 65 | 64 enabled and 1 disabled; declarations, not runtime proof |
| Registered agent manifests | 5 | Agent definitions, not separate foundation models |
| Bot blueprints | 9 | Declarative compositions, not running bots |
| Platform entries | 200 | Reference taxonomy, not integrated adapters |
| Proxy entries | 200 | Capability/review taxonomy, not live gateways |
| Submodule pointers | 64 | Pinned repositories; their internal trees are separate |

The library has 45 file records explicitly flagged for content review. Responsibilities must be verified from source code, tests and consumers rather than inferred from filenames.

## Per-file contract

Each record preserves its stable `file_id`, exact path, entity class, owner/component association, domain, role, lifecycle state, input/output contract, composability declaration and evidence/review level. A component manifest declares capabilities and dependencies; it does not automatically describe every runtime function signature.

## Maintenance rules

1. Keep adapted OpenMind components in `library/` and upstream snapshots/provenance in `sources/`.
2. Do not merge active implementations with source/archive copies merely because their bytes match.
3. Require explicit contracts, bounded execution and tests before composing components.
4. Keep platform and proxy records reference-only until adapters and host authorization exist.
5. Preserve provenance and rollback paths; remove components only when code-level evidence proves duplication or a dead flow.
