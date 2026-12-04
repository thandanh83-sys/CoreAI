> **Stale catalog warning (2026-12-04):** this page's detailed table and the linked JSON catalogs still describe the older snapshot `ebb938ed7378198f076e82d30c917295198ef6be` (1,083 blobs and 64 submodule gitlinks). The latest complete recursive Git tree audit is [CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md](CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md): `main` at `1dd294f22d8f6b2da264da3ab05f41d262a51cfe`, 10,786 blobs, 2,486 directories and 76 submodule gitlinks. The current tree separates into 9,669 files under `integrations/`, 351 under `sources/`, and 766 first-party files outside those two trees. Until the generated inventory and architecture map are rebuilt and validated, do not treat the old tables or catalog coverage as complete.

# OpenMind — Repository File Inventory

This page explains the top-level repository layout. The complete machine-readable path list and UTF-8 blob sizes live in [CATALOG/repository-file-inventory.json](../CATALOG/repository-file-inventory.json). Per-file roles, stable IDs, ownership, provenance and dependency metadata live in [CATALOG/file-architecture-map.json](../CATALOG/file-architecture-map.json).

## Verified parent-repository snapshot

| Metric | Count |
|---|---:|
| Tracked file blobs | 1,083 |
| Pinned submodule references | 64 |
| Files plus submodule references | 1,147 |
| Recursive Git tree entries | 1,541 |
| Per-file architecture shards | 15 |
| Git tree truncated | No |

**Snapshot base:** `ebb938ed7378198f076e82d30c917295198ef6be` · **Branch:** `main` · **Verified:** 2026-12-02. The inventory covers the parent repository only. Each submodule is represented by one pinned Git reference; its internal files are separate and are not assigned parent-repository file IDs.

## Repository layout

| Directory or file | Responsibility | Files |
|---|---|---:|
| `library/` | Native runtime, Agent, capability, model, memory, governance and adapter code | 406 |
| `sources/` | Reference-only upstream snapshots and pinned submodules | 350 |
| `docs/` | Architecture, implementation, testing and audit documentation | 66 |
| `CATALOG/` | System manifest, registries, file identities and architecture maps | 47 |
| `assets/` | Repository resources, code, schemas or configuration | 32 |
| `prompts/` | Independent Agent/Bot Prompt resources | 31 |
| `skills/` | Independent Agent/Bot Skill resources | 30 |
| `deploy/` | Deployment templates, configuration and operational scripts | 26 |
| `scripts/` | Repository validation and generation tooling | 19 |
| `experiments/` | Capability research, experiments and benchmarks | 13 |
| `schemas/` | Repository resources, code, schemas or configuration | 12 |
| `configs/` | Repository resources, code, schemas or configuration | 11 |
| `training-data/` | Repository resources, code, schemas or configuration | 9 |
| `tools/` | Repository resources, code, schemas or configuration | 6 |
| `pages/` | Repository resources, code, schemas or configuration | 5 |
| `agents/` | Agent discovery pointers, task-Bot registry and Skill/Prompt pairs | 4 |
| `ai/` | Repository resources, code, schemas or configuration | 2 |
| `experts/` | Repository resources, code, schemas or configuration | 2 |
| `playbooks/` | Repository resources, code, schemas or configuration | 2 |
| `.github/` | Repository resources, code, schemas or configuration | 1 |
| `.gitignore` | Repository resources, code, schemas or configuration | 1 |
| `.gitmodules` | Repository resources, code, schemas or configuration | 1 |
| `.nojekyll` | Repository resources, code, schemas or configuration | 1 |
| `css/` | Repository resources, code, schemas or configuration | 1 |
| `index.html` | Repository resources, code, schemas or configuration | 1 |
| `js/` | Repository resources, code, schemas or configuration | 1 |
| `knowledge/` | Repository resources, code, schemas or configuration | 1 |
| `README.md` | Repository resources, code, schemas or configuration | 1 |
| `REPOSITORY_STRUCTURE.md` | Repository resources, code, schemas or configuration | 1 |

## Identity and runtime interpretation

- Every tracked parent-repository blob has one canonical `om-file:<path>` locator and one persistent `OM-FILE-xxxxxx` stable identity.
- File identity is descriptive metadata, not an execution capability.
- A file becomes a runtime participant only when it is explicitly registered with a runtime message bus under an allowlisted role and handler.
- Submodule gitlinks have their own pinned repository identities. Their internal file paths are reference inventory only; they do not become parent file IDs or executable components.
- Manifest presence is not proof that a model is trained, a provider is configured, a Bot is ready or a service is deployed.

## How to inspect

- Use `CATALOG/repository-file-inventory.json` for tracked paths, blob sizes, modes, directory totals and submodule pins.
- Use `CATALOG/file-architecture-map.json` for per-file stable IDs, roles, input/output contracts, ownership, provenance, dependencies and composability.
- Use `CATALOG/identity-network.json` for Master/Core/Agent/Bot and submodule identity and transport contracts.
- Use `CATALOG/system-manifest.json` for universal identity namespaces, authoritative sources, system layers, relationship types and authority boundaries.
- Runtime observations are exposed through `OpenMindGenerativeRuntime.getStatus()` and `intelligenceNetwork.getSystemManifest()`.

## Maintenance rules

1. Regenerate from a non-truncated recursive Git tree after file changes.
2. Count parent-repository blobs and submodule gitlinks separately.
3. Do not describe source archives, catalog entries, draft Bot profiles or draft guidance as runtime integrations.
4. Preserve stable file IDs when paths are renamed or moved.
5. Keep static imports, dependencies and composability as separate evidence categories.
