# OpenMind Repository Reorganization Plan

**Audit date:** 2026-12-04  
**Audited base:** `main` at `1dd294f22d8f6b2da264da3ab05f41d262a51cfe`  
**Working branch:** `chore/openmind-repository-reorganization`

## 1. Verified repository inventory

The GitHub recursive tree response was complete (`truncated: false`).

| Item | Count |
|---|---:|
| Git tree entries (files, directories, submodule entries) | 13,348 |
| File blobs | 10,786 |
| Directories | 2,486 |
| Submodule gitlinks | 76 |
| Files under `integrations/` | 9,669 |
| Files outside `integrations/` | 1,117 |
| First-party files outside `integrations/` and `sources/` | 766 |
| Files under `sources/` | 351 |

These are Git tree metadata counts. They do not prove that Git LFS payloads are downloaded, that model checkpoints load, or that every source file has been reviewed or tested.

## 2. Current top-level ownership

- `.github/`: CI and repository automation.
- `CATALOG/`: generated inventories, registries, stable file identities and system metadata.
- `agents/`, `ai/`, `experts/`: discovery registries and identity metadata.
- `assets/`, `css/`, `js/`, `pages/`, `index.html`, `assistant.html`: GitHub Pages website and workspace UI.
- `configs/`, `deploy/`: configuration examples, deployment templates and operational scripts.
- `docs/`: architecture, governance, implementation and source-review documentation.
- `experiments/`: isolated experiments and their tests.
- `integrations/`: imported upstream/vendor source trees; keep upstream paths and licenses intact.
- `knowledge/`, `library/`: knowledge resources and first-party runtime/component implementation.
- `playbooks/`, `prompts/`, `skills/`: workflow playbooks and declarative prompt/skill resources.
- `schemas/`: data and API contract schemas.
- `scripts/`, `tools/`: repository validation and maintenance utilities.
- `sources/`: source snapshots and 76 pinned submodule references; preserve provenance and Git links.
- `training-assets/`, `training-data/`: training source manifests and data.

## 3. Blocking consistency defects

### 3.1 Inventory and identity catalogs are stale

At the audited `main` commit, `CATALOG/repository-file-inventory.json` and `CATALOG/file-architecture-map.json` identify source snapshot `ebb938ed7378198f076e82d30c917295198ef6be`, with 1,083 parent blobs and 64 submodule gitlinks. The current audited tree has 10,786 blobs and 76 submodule gitlinks. Therefore these catalog counts cannot be presented as the current complete repository inventory.

The file architecture map also records zero verified static imports in its coverage metadata. Its stable file IDs and path records must be reconciled against the current tree before any bulk path changes. Do not discard or regenerate the stable identity ledger without a migration that preserves existing IDs.

### 3.2 HybirdMoE import workflow still depends on the source repository

`.github/workflows/import-hybirdmoe.yml` checks out `thandanh83-sys/HybirdMoE`, fetches its Git LFS objects and separately materializes a pinned DeepSeek model submodule. This workflow is a live dependency on the source repository. It must be replaced by a self-contained, provenance-verified import/validation workflow before the HybirdMoE repository can be retired.

### 3.3 Existing paths are runtime and hosting contracts

The root `index.html` is the GitHub Pages entry point. The root `assistant.html` is a linked workspace page. Both reference root-level `css/`, `js/` and `assets/` paths. Moving them without updating all HTML links, CSS/JS imports, navigation, Pages configuration and validation scripts would break the deployed site.

The `library/` tree contains component entrypoints, tests and package boundaries. Its current directory names are also referenced by manifests, registries, scripts, documentation and tests. It must not be reorganized by folder name alone.

## 4. Naming policy for the target layout

- Use lowercase kebab-case for new documentation, scripts, data files and directory names where the ecosystem permits it.
- Preserve required conventional names: `README.md`, `LICENSE*`, `NOTICE*`, `Dockerfile`, `CMakeLists.txt`, package-manager lockfiles and framework-required filenames.
- Preserve upstream/vendor filenames and relative paths under `integrations/` and `sources/`.
- Preserve existing importable JS/Python module paths until every reference is migrated in one reviewed change.
- Keep stable IDs independent of file paths; update path aliases while retaining the same stable ID for a moved file.
- Keep tests beside the component they validate unless the package's test runner requires another location.
- Keep generated catalogs clearly distinguished from source-of-truth manifests.

## 5. Safe migration sequence

1. Refresh the complete tree inventory and reconcile the file-identity ledger without losing existing IDs.
2. Build a path-reference index covering JS/TS imports, Python imports, HTML/CSS references, JSON/YAML manifests, workflow paths, scripts, tests and documentation links.
3. Classify every first-party file by ownership: runtime, UI, config, deployment, schema, training data, source reference, registry, test or documentation.
4. Rename only files with a clear naming defect and no unresolved references. Use Git tree moves that retain the original blob, then update all references and registries in the same change.
5. Re-run catalog generation and every CI validation; compare generated artifacts for unexpected churn.
6. Migrate the HybirdMoE import workflow to local, pinned, verifiable artifacts and validate checkpoint provenance and integrity before removing the external dependency.
7. Review the full diff and merge only after CI passes.

## 6. Changes made in the first safe pass

- Reorganized the documentation index into a dedicated repository-audit section and linked the current tree audit, reorganization plan and historical catalogs.
- Added explicit stale-snapshot warnings to the file-inventory and per-file architecture documentation.
- Corrected the current structure audit to the audited tree SHA and current counts; verified that `.gitmodules` contains 76 unique paths while the three identity/inventory catalogs still contain only 64.
- Renamed the private npm package metadata from `coreai-library` to `openmind-library`. Code search found no first-party consumers of the old package name; the imported historical snapshot was left unchanged.
- Marked the 2026-11-30 repository audit and its former OM-0 HTTP-server description as historical; current runtime documentation and `om0_server.py` confirm that the model server is retired.

No source module path, checkpoint, upstream source, submodule path, license, deployment file or public UI entrypoint was renamed. The catalog mismatch and missing repository-wide path-reference proof still make bulk file moves unsafe. This plan records a staged migration, not a claim that all file contents or runtime tests are complete.
