# OpenMind repository reorganization audit

- Date: 2026-12-04
- Audited branch: `main`
- Audited HEAD: `1dd294f22d8f6b2da264da3ab05f41d262a51cfe`
- Audit branch: `chore/openmind-repository-reorganization`
- Scope: complete recursive Git tree path/type inventory; selected architecture, repository structure, cleanup, import workflow and submodule metadata documents.
- Status: inventory complete; content-level validation and file moves are not yet complete.

## 1. Complete tree inventory

GitHub returned the complete recursive tree with `truncated: false`.

| Entry type | Count |
|---|---:|
| File blobs | 10,786 |
| Directories | 2,486 |
| Submodule gitlinks | 76 |
| Total entries | 13,348 |

Top-level distribution (file blobs):

| Top-level path | Files | Interpretation |
|---|---:|---|
| `integrations/` | 9,669 | Imported HybirdMoE tree; includes upstream projects and their own package layouts |
| All other paths combined | 1,117 | OpenMind-owned files, curated sources, catalogs, docs, app assets, configs and tooling |

The repository contains 5,397 Python files, 1,118 JSON files, 1,064 Markdown files, 814 YAML files and 327 YML files. These are repository-wide extension counts, not counts of native OpenMind code.

## 2. Key findings

1. The recursive Git tree is complete and has been inventoried by path, type, extension and top-level ownership.
2. The large `integrations/` tree must not be renamed mechanically. It contains vendored/upstream projects with their own imports, package metadata, tests, licenses, case-sensitive paths and build conventions.
3. Repeated basenames such as `__init__.py`, `README.md`, `LICENSE` and `config.json` are normal in nested source repositories. A repeated filename is not proof of duplicate content or a reason to rename it.
4. There are 76 Git submodule gitlinks under `sources/`. Their paths must remain synchronized with `.gitmodules`, source manifests, workflows and any catalog records if a move is ever proposed.
5. `REPOSITORY_STRUCTURE.md` already defines the intended ownership boundaries. It explicitly requires imports, manifests, tests, workflows and deployment references to be checked before implementation paths are moved.
6. `CATALOG/` contains path-sensitive file inventories and stable identity records. Any path migration must preserve stable IDs and regenerate all affected catalog outputs from the final tree.
7. `.github/workflows/import-hybirdmoe.yml` still checks out `thandanh83-sys/HybirdMoE` and imports it into `integrations/HybirdMoE`. The workflow and its source provenance must be migrated or retired before the source repository is deleted.
8. The imported tree includes an OpenMind source snapshot nested under the training source collection. It must be treated as a historical/upstream snapshot until content and provenance are compared; it must not be merged or deleted based on its name.

## 3. Safe target boundaries

The existing top-level structure is broadly domain-oriented. Keep these ownership boundaries:

- `library/`: first-party implementation, runtime, adapters and tests.
- `models/` (future canonical location): first-party model metadata, tokenizer metadata and checkpoint manifests. Large weights remain in approved external/local artifact storage unless a deliberate Git LFS policy says otherwise.
- `training-assets/` and `training-data/`: acquisition manifests, source locks and reviewed starter data.
- `sources/`: upstream snapshots, pinned submodules, licenses and provenance.
- `integrations/`: temporary import boundary for third-party or not-yet-classified material; do not treat its contents as native OpenMind modules.
- `CATALOG/`: generated inventories and stable identity ledgers.
- `docs/`: architecture decisions, audits, acceptance criteria and operating guides.
- `configs/` and `schemas/`: examples and machine-checkable contracts.
- `deploy/`: deployment templates and host integration.
- `agents/`, `ai/`, `experts/`, `skills/`, `prompts/`: discovery metadata and reusable resources with their existing ownership rules.

## 4. Naming policy

### OpenMind-owned files

- Python modules/packages: `snake_case`.
- JavaScript/TypeScript: retain the established convention within each package; update every import and export if a rename is approved.
- CSS/static assets: descriptive `kebab-case`.
- Architecture/audit documentation: descriptive `UPPER_SNAKE_CASE.md`; keep conventional `README.md`, `LICENSE`, `CHANGELOG.md` names where appropriate.
- Schemas and registries: preserve schema IDs, registry keys and public contracts; change filenames only with a coordinated migration.

### Upstream and vendored files

Preserve exact upstream path, case, filenames, licenses, notices, tests and provenance. Do not apply repository-wide case conversion, extension-based sorting, flattening or automatic duplicate deletion.

## 5. Required migration sequence

1. Generate a machine-readable inventory of all current paths, blob SHAs, modes, sizes and gitlinks.
2. Partition files into first-party implementation, first-party docs/configs/assets, curated knowledge, upstream source snapshots, vendored integrations and generated catalogs.
3. For each first-party move, search all references: imports, package manifests, scripts, tests, CI, deployment files, HTML/CSS asset paths, registries, schemas and docs.
4. Create explicit old-path to new-path mappings. Preserve stable file IDs and update all path-sensitive catalogs.
5. Keep upstream snapshots and submodule paths intact unless the upstream's own repository structure is intentionally being forked and maintained.
6. Update the HybirdMoE import workflow and receipt only after the final import boundary and provenance strategy are decided.
7. Run all repository CI, unit tests, schema/catalog validation, link checks and build checks.
8. Review the resulting diff and compare the complete pre/post path inventories. No source file, gitlink, license or checkpoint manifest may disappear without an explicit disposition.
9. Merge only after the migration PR passes review. Do not delete the HybirdMoE source repository before its import workflow is retired and a final source-to-destination audit passes.

## 6. Current action and limits

This commit adds an audit record only. It does not rename, move or delete files. The complete Git tree path inventory was checked, but the contents and runtime behavior of all 10,786 blobs have not individually been validated. The 9,669-file imported tree is intentionally protected from bulk renaming because that would risk breaking upstream projects.

The next implementation batch should be limited to clearly first-party OpenMind files with complete reference and test coverage. Large vendor trees, 76 submodule gitlinks, checkpoint payloads and historical source snapshots remain protected until separately verified.
