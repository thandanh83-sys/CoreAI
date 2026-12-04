# OpenMind Resource Disposition

This directory is retained as an imported research/archive snapshot. Its contents are not automatically part of the OpenMind product, model weights, training corpus, or runtime.

## Product rule

The only product identity is **OpenMind**. The canonical generative runtime must use an OpenMind-authored model checkpoint trained by the OpenMind training pipeline. It must not call a hosted generative AI API, load an external model checkpoint, or fall back to an external model.

## Resource classes

| Resource | Disposition |
|---|---|
| `core/` | First-party experimental model and trainer according to its source README; review and port useful, tested ideas into the canonical OpenMind model |
| `training/sources/` | Imported training frameworks and source repositories; research-only, no automatic execution or runtime dependency |
| `inference/sources/` | Imported inference implementations; research-only, no model-serving fallback |
| `weights/` | Third-party model manifests, checkpoint references, licenses and imported LFS payloads; never label or load as OpenMind weights |
| `datasets/` | External dataset references; do not train on them until source-level rights and privacy review is complete |
| `agents/` | Imported agent code; review each license and security boundary before any port |
| `docs/` | Source documentation; preserve as provenance and extract only general design lessons into OpenMind-authored docs |

## Retired automation

The workflow `.github/workflows/import-hybirdmoe.yml` has been removed. It previously fetched upstream repositories and external checkpoint payloads and pushed them into OpenMind `main`. OpenMind no longer runs that automatic import process.

## Migration rules

1. Keep the source snapshot and provenance intact until each resource has a recorded disposition.
2. Do not strip upstream copyright/license notices or replace upstream model identities with OpenMind names.
3. Migrate first-party code only after reading the full implementation, tests, dependency list and checkpoint contract.
4. Reimplement useful ideas independently where a license does not permit direct reuse; retain attribution when code remains derived.
5. Keep third-party weights, model manifests and external datasets out of the canonical model runtime and training pipeline.
6. Update imports, tests, docs, catalogs and CI together for every approved migration.

This notice describes policy and does not claim that all files in this directory have been individually reviewed or migrated.
