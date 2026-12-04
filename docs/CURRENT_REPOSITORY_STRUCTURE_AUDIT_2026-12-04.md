# OpenMind — Current Repository Structure Audit

- Date: 2026-12-04
- Branch inspected: `main`
- HEAD tree: `18093edd7ce98c15e59a05839bf1baffa01b8c93`
- Recursive tree response: complete; GitHub reported `truncated: false`

## Verified tree inventory

| Entry type | Count |
|---|---:|
| File blobs | 10,785 |
| Directories | 2,486 |
| Submodule gitlinks | 76 |
| Total recursive entries | 13,347 |

The parent tree contains 10,785 file blobs. Of these, 9,669 are under `integrations/HybirdMoE/`; this is a preserved upstream integration snapshot, not 9,669 native OpenMind modules. The other 1,116 blobs are in the OpenMind-owned root areas and supporting source references.

The tree contains 76 gitlinks. They are pinned repository references, not ordinary directories whose child files have been copied into the parent tree. Their provenance and path must remain intact unless a submodule migration is explicitly planned.

## Current top-level layout

| Path | Files | Role |
|---|---:|---|
| `.github/` | 2 | CI and import workflows |
| `CATALOG/` | 47 | Machine-readable registries, manifests and architecture inventories |
| `agents/`, `ai/`, `experts/` | 8 | Discovery registries and resource indexes |
| `assets/`, `css/`, `js/`, `pages/`, HTML entry points | 44 | Website and presentation assets |
| `configs/`, `schemas/` | 24 | Configuration examples and contracts |
| `deploy/` | 26 | Deployment templates and operational scripts |
| `docs/` | 72 | Architecture, audits, source reviews and operating guides |
| `experiments/` | 13 | Isolated experiments |
| `integrations/HybirdMoE/` | 9,669 | Preserved upstream integration snapshot |
| `knowledge/`, `playbooks/`, `prompts/`, `skills/` | 64 | Curated knowledge and reusable instruction resources |
| `library/` | 422 | Native OpenMind implementation and tests |
| `scripts/`, `tools/` | 26 | Validation, inventory and acquisition tools |
| `sources/` | 351 | Upstream source snapshots, manifests and provenance |
| `training-assets/`, `training-data/` | 12 | Training acquisition manifests and starter data |

Counts above are file blobs grouped by their first directory. Root-level files are listed separately in Git's tree and are not included in those directory totals.

## Findings that affect safe renaming

1. The repository already has a domain-oriented layout. Moving every file by extension or flattening directories would damage Python imports, package boundaries, relative asset paths, tests, deployment references and CI.
2. `integrations/HybirdMoE/` must remain a distinct integration boundary. Its internal source trees include large upstream projects (including LangGraph and training frameworks), each with their own package conventions, licenses and provenance. Their filenames and directory structure must not be normalized as if they were OpenMind-owned code.
3. The exact directory name `HybirdMoE` is used in the import workflow, import receipt, documentation and integration paths. Renaming it requires a coordinated migration of all those references; this audit does not rename it.
4. The 76 gitlinks and `.gitmodules` are structural metadata. Renaming or moving their paths requires synchronized updates to Git tree gitlinks, `.gitmodules`, CI and source manifests.
5. `CATALOG/file-architecture-map.json`, its shards, `CATALOG/repository-file-inventory.json` and stable file IDs are path-sensitive generated inventories. Any move must preserve stable IDs and regenerate all affected catalogs from the resulting Git tree.
6. The current `docs/OPENMIND_FILE_INVENTORY.md` snapshot predates the large HybirdMoE import and is stale for current repository-wide counts. It must be regenerated from the current non-truncated tree before being treated as authoritative.

## Canonical naming and organization policy

### OpenMind-owned files

- Python packages and modules: `snake_case.py`; package directories use `snake_case/`.
- JavaScript/TypeScript modules: follow the existing package convention; use one consistent convention within each package and do not rename exported entry points without updating imports.
- CSS and static assets: descriptive `kebab-case` names.
- Documentation: descriptive `UPPER_SNAKE_CASE.md` for existing architecture/audit documents; README files remain `README.md`.
- Schemas and machine registries: descriptive `kebab-case.schema.json` / `kebab-case.json` where that convention is already established; do not rename schema IDs or registry keys without a versioned migration.
- Tests remain adjacent to their owning package or in its established `tests/` directory.
- Examples and templates remain separate from active configuration and secrets.

### Third-party and imported source

- Preserve upstream filenames, case, paths, license files, notices, tests and provenance receipts.
- Do not apply repository-wide case conversion, extension-based grouping, or automatic duplicate deletion.
- OpenMind-specific adapters, wrappers and integration notes belong outside vendored upstream package trees.

## Recommended target boundaries

```text
OpenMind/
├── .github/                 # CI and repository automation
├── agents/ ai/ experts/     # discovery and registries
├── assets/ css/ js/ pages/  # presentation
├── configs/ schemas/        # configuration and contracts
├── deploy/                  # deployment and host integration
├── docs/                    # architecture, guides and audits
├── experiments/             # isolated research
├── integrations/
│   └── HybirdMoE/           # preserved imported project boundary
├── knowledge/ playbooks/    # curated knowledge and procedures
├── library/                 # native OpenMind runtime and components
├── prompts/ skills/         # reusable instructions
├── scripts/ tools/          # validation and maintenance utilities
├── sources/                 # upstream references and pinned sources
└── training-assets/ training-data/
```

This target is primarily the existing structure, not a proposal to move every file. The high-value next step is to separate native OpenMind code from imported/reference material more clearly in documentation and catalogs, then make small path migrations only when every consumer can be updated and CI can validate the result.

## Scope and completion status

This audit verifies every path and entry type in the complete Git tree, and inspects the root README, repository structure guide, import receipt, import workflow, CI workflow, inventory and cleanup audit documents. It does **not** claim that the contents of all 10,785 blobs have been semantically reviewed or that all tests have been run.

No source file, checkpoint, gitlink, upstream license or runtime module was deleted or renamed during this audit. This is intentional: a tree-wide rename without a path-reference and build migration would risk breaking the repository.
