> **Live-tree status (2026-12-04):** the latest complete recursive audit of `main` is [CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md](CURRENT_REPOSITORY_STRUCTURE_AUDIT_2026-12-04.md). It verifies 10,786 file blobs, 2,486 directory entries and 76 submodule gitlinks (13,348 total recursive entries). The machine-readable inventory below is a historical 2026-12-02 snapshot (1,083 blobs / 64 gitlinks); the architecture map also contains 1,083 records. These catalogs are stale and do not cover the current tree. Treat the live-tree audit as authoritative for current path/count information until both catalogs are regenerated together.

# OpenMind — Repository File Inventory

This page explains the repository layout and records the limits of the existing generated catalog snapshot. It must not be used as proof that every current file has a stable identity or architecture record. The complete machine-readable path list and UTF-8 blob sizes live in [CATALOG/repository-file-inventory.json](../CATALOG/repository-file-inventory.json). Per-file roles, stable IDs, ownership, provenance and dependency metadata live in [CATALOG/file-architecture-map.json](../CATALOG/file-architecture-map.json).

## Historical catalog snapshot — not current coverage

| Metric | Count |
|---|---:|
| Tracked file blobs | 1,083 |
| Pinned submodule references | 64 |
| Files plus submodule references | 1,147 |
| Recursive Git tree entries | 1,541 |
| Per-file architecture shards | 15 |
| Git tree truncated | No |

**Snapshot base:** `ebb938ed7378198f076e82d30c917295198ef6be` · **Branch:** `main` · **Verified:** 2026-12-02. The inventory covers the parent repository only. Each submodule is represented by one pinned Git reference; its internal files are separate and are not assigned parent-repository file IDs.

## Historical repository layout (2026-12-02)\n\nThe per-directory counts in the following table describe the old snapshot only. For current directory counts, use the live-tree audit linked above.\n\n## Repository layout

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

- The historical architecture-map ledger contains stable identities for 1,060 catalog records. It does not currently cover every blob in the live parent-repository tree.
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
