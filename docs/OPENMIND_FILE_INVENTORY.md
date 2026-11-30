# OpenMind — Repository File Inventory

This page explains the repository layout. The complete machine-readable path list is maintained in [CATALOG/repository-file-inventory.json](../CATALOG/repository-file-inventory.json), while per-file roles are maintained in [CATALOG/file-architecture-map.json](../CATALOG/file-architecture-map.json).

## Verified source snapshot

| Metric | Count |
|---|---:|
| Tracked file blobs in the parent snapshot | 829 |
| Subject-separated OM-0 starter corpus files | 9 |
| Generative runtime component, entrypoint and test | 3 |
| Generative unification architecture guide | 1 |
| Pinned submodule pointers | 64 |
| Files plus submodule pointers | 893 |
| Recursive Git tree entries | 1195 |
| Original tree truncated | No |

**Verified parent snapshot:** e3d04efda2734c707b18f4e9f70fecc31a820341. The inventory covers the parent repository only. Each submodule is represented by a pinned Git reference; files inside its upstream repository are not expanded into the parent file list.

## Repository layout

| Directory | Responsibility |
|---|---|
| .github/ | CI workflows and repository automation |
| agents/ | Declarative bot blueprints and agent registries |
| assets/, css/, js/, pages/ | Website and static presentation resources |
| CATALOG/ | Machine-readable registries, inventories and architecture metadata |
| configs/, schemas/ | Configuration profiles and data contracts |
| docs/ | Architecture, operations, audits, source reviews and learning guides |
| experiments/ | Reproducible experiments and capability-composition tests |
| library/ | Native OpenMind components, runtimes, adapters and tests |
| training-data/ | Small subject-separated OM-0 starter corpus; expand only after domain review |
| knowledge/, playbooks/, prompts/ | Curated knowledge and declarative task resources |
| sources/ | Upstream source archives, pinned submodules and research snapshots |
| scripts/, tools/ | Repository validation, build and benchmark utilities |

## How to inspect the inventories

- Use CATALOG/repository-file-inventory.json for the complete tracked path list, blob sizes, file modes, top-level totals and submodule pins.
- Use CATALOG/file-architecture-map.json for global architecture metadata and the ordered file_shards.shards manifest.
- Read the JSON arrays under CATALOG/file-architecture-map/files/ for detailed per-file roles, I/O and composability records.
- Use docs/README.md to navigate technical documentation by topic.

## Maintenance rules

1. Keep executable OpenMind components in library/; keep upstream research material in sources/.
2. Keep generated catalogs and inventories in CATALOG/; keep data contracts in schemas/.
3. Do not merge files only because names or bytes match when active adaptations and source/provenance copies have different roles.
4. Before moving files, validate imports, Markdown links, manifests, workflow paths, scripts and submodule declarations.
5. Preserve upstream snapshots and pinned commit provenance.
