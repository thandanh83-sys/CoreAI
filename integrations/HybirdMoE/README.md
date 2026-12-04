# OpenMind — Imported Resource Archive

This directory is an archival source boundary inside the OpenMind repository. It is not a separate product, runtime, model provider, or user-facing identity.

The canonical product is **OpenMind**. Only OpenMind-authored model code and checkpoints produced by the OpenMind training pipeline may be used by the canonical generative runtime.

## Disposition

- `core/`: first-party experimental implementation; review and migrate useful, tested components into the canonical OpenMind model.
- `training/sources/` and `inference/sources/`: imported source references; do not execute or depend on them in the canonical runtime.
- `weights/`: external model manifests and checkpoint archives; do not load or relabel them as OpenMind weights.
- `datasets/`: external dataset references; no training use until rights and privacy review is approved.
- `agents/`: imported agent code; review provenance, licenses, dependencies and security before any migration.
- `SOURCE_README.md`: preserved original source-project README for historical context and provenance.

## Non-negotiable runtime rules

- No hosted generative AI API or API key.
- No external model checkpoint or remote model fallback.
- No external model as teacher, reviewer, evaluator or secondary intelligence.
- Missing or invalid OpenMind checkpoints fail closed.
- Third-party notices and licenses remain intact.

The previous automatic workflow that fetched upstream checkpoints and pushed them into `main` has been retired. See [OpenMind Resource Disposition](OPENMIND_RESOURCE_DISPOSITION.md) and the [Resource Migration Plan](../../docs/OPENMIND_RESOURCE_MIGRATION_PLAN.md).

This archive is not yet fully reviewed or migrated. Its presence does not imply ownership of all included resources.
