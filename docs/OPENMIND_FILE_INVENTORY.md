# OpenMind — Repository File Inventory

This page explains the top-level repository layout. The complete machine-readable path list and UTF-8 blob sizes live in [CATALOG/repository-file-inventory.json](../CATALOG/repository-file-inventory.json). Per-file roles and interfaces live in [CATALOG/file-architecture-map.json](../CATALOG/file-architecture-map.json).

## Verified parent-repository snapshot

| Metric | Count |
|---|---:|
| Tracked file blobs | 1,002 |
| Pinned submodule references | 64 |
| Files plus submodule references | 1,066 |
| Recursive Git tree entries | 1,430 |
| Per-file architecture shards | 11 |
| Git tree truncated | No |

**Snapshot base:** `bdbd6ad8153dca9ee3597484b02488c67d95585b` · **Branch:** `main` · **Verified:** 2026-12-01. The inventory covers the parent repository only. A submodule is represented by one pinned Git reference; its internal files are not expanded into the parent path list.

## Repository layout

| Directory | Responsibility |
|---|---|
| `.github/` | CI workflows and repository automation |
| `agents/` | Agent-facing metadata and bot blueprints |
| `assets/`, `css/`, `js/`, `pages/` | Static website presentation |
| `CATALOG/` | Registry, discovery snapshots, schema references, inventory and architecture map |
| `configs/`, `schemas/` | Configuration examples and typed contracts |
| `deploy/` | Docker/Compose, Caddy, PostgreSQL, systemd, deployment scripts and adapter templates |
| `docs/` | Architecture, audit, acceptance, security and usage documentation |
| `experiments/`, `tools/` | Capability research, test fixtures and benchmarks |
| `library/` | Native OpenMind runtime, agents, adapters, knowledge, memory, governance, models and tests |
| `skills/`, `prompts/`, `playbooks/`, `knowledge/` | Declarative agent guidance, prompts, procedures and curated data |
| `sources/` | Upstream research snapshots and pinned submodules |
| `scripts/` | Build, validation and audit tooling |
| `training-data/` | Subject-separated OM-0 starter corpus |

## Largest top-level areas

| Root path | Files |
| `library/` | 372 |
| `sources/` | 351 |
| `docs/` | 61 |
| `CATALOG/` | 33 |
| `assets/` | 32 |
| `deploy/` | 26 |
| `prompts/` | 22 |
| `skills/` | 21 |
| `scripts/` | 17 |
| `experiments/` | 13 |
| `schemas/` | 12 |
| `configs/` | 11 |
| `training-data/` | 9 |
| `pages/` | 5 |

## How to inspect

- Use `CATALOG/repository-file-inventory.json` for paths, sizes, modes, top-level totals and submodule pins.
- Use `CATALOG/file-architecture-map.json` for global policies, entity registries, I/O profiles and the shard index.
- Read the JSON arrays in `CATALOG/file-architecture-map/files/` for per-file role, I/O and composability.
- Use [OPENMIND_REPOSITORY_MAP.md](OPENMIND_REPOSITORY_MAP.md) for the high-level system and request flow.
- Use [docs/README.md](README.md) to navigate technical documentation by topic.

## Maintenance rules

1. Regenerate from a non-truncated recursive Git tree after file changes.
2. Count parent-repository blobs and submodule gitlinks separately.
3. Do not describe source archives, catalog entries, blueprints or draft guidance as runtime integrations.
4. Before moving files, validate imports, Markdown links, manifests, workflows, scripts and submodule declarations.
5. Preserve source provenance and pinned upstream revisions.
