# OpenMind — Current Repository Structure Audit

- Date: 2026-12-04
- Branch inspected: `main`
- HEAD commit: `1dd294f22d8f6b2da264da3ab05f41d262a51cfe`
- Recursive Git tree: complete; GitHub reported `truncated: false`

## Verified live-tree inventory

| Entry type | Count |
|---|---:|
| File blobs | 10,786 |
| Directory entries | 2,486 |
| Submodule gitlinks | 76 |
| **Total recursive entries** | **13,348** |

Of the 10,786 parent-repository file blobs, 9,669 are under `integrations/HybirdMoE/`. These are preserved imported project files, not 9,669 native OpenMind modules. The remaining 1,117 blobs are outside that integration boundary.

The 76 gitlinks are pinned child repositories. Their contents are not ordinary parent-repository blobs and must be inventoried separately. Preserve their paths, URLs, pinned commits and license/provenance metadata unless a dedicated submodule migration updates every consumer.

## Exact top-level blob counts

Counts are grouped by the first path segment in the complete recursive tree. Root-level files are listed separately.

| Top-level path | Blobs |
|---|---:|
| `.github/` | 2 |
| `agents/` | 4 |
| `ai/` | 2 |
| `assets/` | 32 |
| `CATALOG/` | 47 |
| `configs/` | 12 |
| `css/` | 2 |
| `deploy/` | 26 |
| `docs/` | 73 |
| `experiments/` | 13 |
| `experts/` | 2 |
| `integrations/` | 9,669 |
| `js/` | 3 |
| `knowledge/` | 1 |
| `library/` | 422 |
| `pages/` | 5 |
| `playbooks/` | 2 |
| `prompts/` | 31 |
| `schemas/` | 12 |
| `scripts/` | 19 |
| `skills/` | 30 |
| `sources/` | 351 |
| `tools/` | 7 |
| `training-assets/` | 3 |
| `training-data/` | 9 |

Root-level files: `.gitignore`, `.gitmodules`, `.nojekyll`, `README.md`, `REPOSITORY_STRUCTURE.md`, `assistant.html`, and `index.html` (7 blobs).

## Findings that affect safe renaming

1. The repository already has domain-oriented boundaries. Moving files by extension or flattening directories can break Python/JavaScript imports, package boundaries, relative asset paths, tests, deployment references, GitHub Pages URLs and CI.
2. `integrations/HybirdMoE/` is a preserved upstream integration boundary. Its imported projects have independent package conventions, licenses, notices, tests and provenance. Do not normalize or rename their internal paths as if they were OpenMind-owned code.
3. The exact `HybirdMoE` path is referenced by workflows, receipts, documentation and integration paths. Renaming it requires a coordinated reference migration.
4. The 76 gitlinks and `.gitmodules` are structural metadata. A path migration must update Git tree entries, `.gitmodules`, CI, manifests and all consumers together.
5. The generated catalogs are stale relative to the live tree: `CATALOG/repository-file-inventory.json` records an older 1,083-blob/64-gitlink snapshot, while the file-architecture map also records 1,083 file records and 64 gitlinks from that same historical snapshot. The two catalogs are not a complete representation of the current 10,786-blob tree. Do not use their current validation result as proof of live-tree coverage.
6. The 15 architecture-map shards and stable-ID ledger are path-sensitive. Regenerate them from the exact live tree, preserve stable IDs for existing paths, and assign new IDs deterministically before any bulk rename.
7. The imported integration and submodule children have not been reviewed line by line. Their paths and upstream contents must remain intact pending a separate provenance-aware review.

## Canonical naming and ownership policy

### OpenMind-owned files

- Python modules: `snake_case.py`; Python package directories: `snake_case/`.
- JavaScript/TypeScript: follow the owning package's established convention; do not rename exported entry points without updating imports and tests.
- CSS and static assets: descriptive `kebab-case` names.
- OpenMind architecture/audit documents: descriptive `UPPER_SNAKE_CASE.md`; keep navigation files named `README.md`.
- Schemas and registries: retain established `kebab-case.schema.json` / `kebab-case.json` conventions; do not rename schema IDs or registry keys without a versioned migration.
- Tests stay adjacent to the package or in its established `tests/` directory.
- Keep examples/templates separate from active configuration and secrets.

### Imported and upstream source

- Preserve upstream paths, filenames, case, licenses, notices, tests, workflows and provenance receipts.
- Do not apply global case conversion, extension-based grouping or automatic duplicate deletion.
- Put OpenMind-specific adapters and integration notes outside vendored upstream package trees.

## Canonical repository boundaries

```text
OpenMind/
├── .github/                 # CI and repository automation
├── agents/ ai/ experts/     # discovery registries and indexes
├── assets/ css/ js/ pages/  # website and presentation
├── configs/ schemas/        # configuration examples and contracts
├── deploy/                  # deployment and host integration
├── docs/                    # architecture, guides, audits and research
├── experiments/             # isolated research and benchmarks
├── integrations/
│   └── HybirdMoE/           # preserved imported project boundary
├── knowledge/ playbooks/    # curated knowledge and procedures
├── library/                 # native OpenMind implementation
├── prompts/ skills/         # reusable instruction resources
├── scripts/ tools/          # validation and maintenance utilities
├── sources/                 # upstream references and pinned sources
└── training-assets/ training-data/
```

This is an ownership map, not a mandate to move every file. The next safe step is to rebuild live-tree catalogs and scan references, imports, package manifests, workflows, deployment files, website links and submodule metadata. Only then should small, reviewable path migrations be committed.

## Scope and completion status

This audit verifies every path and entry type in the complete parent Git tree and records the exact top-level blob counts. It also reads selected control-plane, architecture, catalog, import receipt, workflow and repository-guide files. It does **not** claim that all 10,786 blobs have been semantically read, that all 76 submodule child repositories have been reviewed, or that all tests have passed.

No source file, checkpoint, gitlink, upstream license or runtime module was deleted or renamed in this audit. A repository-wide rename without complete reference and build migration would risk breaking the project.
