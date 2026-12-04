# OpenMind Native Rebuild Policy

**Status:** active engineering policy  
**Product identity:** OpenMind  
**Canonical branch:** `main`  
**Inference policy:** native, local-only, no external generative AI API

## 1. Product identity and ownership

OpenMind is the only product and user-facing system identity. The product must not present third-party models, APIs, agents, or source projects as OpenMind-created technology.

This naming rule does not permit removal of upstream copyright notices, license texts, author names, model identities, or provenance. Legal attribution is mandatory where the license requires it. Imported code and artifacts may be studied or reused only within the exact permissions of their licenses.

## 2. Hard runtime boundary

The canonical OpenMind runtime must:

- Run only OpenMind-authored model implementations and checkpoints trained for those implementations.
- Use the native local worker and local checkpoint; never call a hosted inference endpoint.
- Never require API keys, provider credentials, cloud model gateways, hosted embedding services, or remote teacher models.
- Never silently download a model, tokenizer, dataset, or runtime component.
- Fail closed when the local OpenMind checkpoint is missing, invalid, or incompatible.
- Keep deterministic tools, local knowledge retrieval, memory, and governance separate from generative inference.

A library such as PyTorch may be used as a numerical/autograd dependency. It is not a pretrained model provider. Ordinary network access for optional public-web research is a separate capability and must never be used as an inference fallback or to transmit private prompts to a model service.

## 3. Current native model assets

The repository currently contains these OpenMind-authored model implementations:

| Asset | Current role | Verified status |
|---|---|---|
| `library/foundation_models/om0_model.py` | Byte-level decoder Transformer and tokenizer | Implemented; random initialization |
| `library/foundation_models/om0_training.py` | Corpus validation, training and checkpoint lifecycle | Implemented; needs real rights-cleared corpus and training run |
| `library/foundation_models/om0_worker.py` | Private local inference worker | Implemented; requires a valid local checkpoint |
| `library/foundation_models/om0_hybrid_model.py` | RoPE, latent KV and sparse-MoE research architecture | Experimental; separate checkpoint/training path |
| `library/foundation_models/hybrid_moe_training.py` | Experimental architecture training | Implemented; not the canonical inference path |
| `integrations/HybirdMoE/core/` | Earlier first-party compact sparse-MoE implementation, as documented by its core README | Candidate source for consolidation; not the canonical runtime |

The immediate engineering objective is to consolidate the strongest tested first-party components into one versioned OpenMind model architecture and one training/checkpoint/inference lifecycle. Do not merge checkpoint formats or overwrite existing checkpoints without an explicit migration and compatibility tests.

A model initialized with random weights is not a trained assistant. A passing unit test is not evidence of language quality. OpenMind must not claim general reasoning, production readiness, or benchmark superiority until independently evaluated.

## 4. Imported research and third-party material

The current repository contains imported source trees, submodules, model references, and published checkpoints. They are research inputs, not OpenMind product components by default.

| Location | Classification | Rule |
|---|---|---|
| `sources/` | Upstream source archive and pinned references | Reference/research only; no automatic runtime imports |
| `integrations/HybirdMoE/training/sources/` | Imported upstream training frameworks | Preserve source licenses and provenance; do not represent as OpenMind-authored |
| `integrations/HybirdMoE/inference/sources/` | Imported upstream inference implementations | Reference only unless a specific license-reviewed, independently implemented adapter is approved |
| `integrations/HybirdMoE/weights/published-checkpoints/` | Third-party model checkpoints and license materials | Never relabel as OpenMind weights or load in canonical runtime |
| `integrations/HybirdMoE/datasets/` | External dataset references/manifests | Not an owned corpus; obtain and review each dataset's terms separately |
| `integrations/HybirdMoE/core/` | First-party experimental model code according to its project documentation | Candidate for migration into the native OpenMind model package after code, tests and history are reviewed |
| Git submodules | Pinned external repositories | Preserve exact URL, revision, license and path until a reviewed migration replaces them |

The import receipt records 9,656 tracked source paths in the imported project snapshot, five original Git LFS objects, and one materialized upstream checkpoint source. This is provenance, not proof that OpenMind owns every imported file. The live parent repository separately contains 76 submodule gitlinks. A gitlink is a pinned pointer, not a copy of the child repository's full contents.

The two mirrored GGUF checkpoints described by the imported archive are third-party Qwen/DeepSeek-derived artifacts. They must not be renamed, rebranded, or represented as OpenMind-trained weights. Their existence does not satisfy the native OpenMind checkpoint requirement.

## 5. Resource reuse rules

Every resource must be assigned one of four dispositions before it is integrated:

1. **Native** — authored for OpenMind or verified as original first-party work; may be integrated into the product.
2. **Reusable dependency** — third-party code/library with a compatible license; use only the required dependency surface and preserve notices.
3. **Reference archive** — useful for research or design comparison; not imported into the runtime.
4. **Restricted/unverified** — license, provenance, security, or data rights are unclear; do not execute, train on, redistribute, or ship it until reviewed.

Do not bulk-copy upstream frameworks into the core, strip brand names from their source, or convert a model checkpoint into an OpenMind-branded artifact. Reimplement ideas independently where appropriate; retain attribution for any implementation that remains derived from upstream code.

## 6. Canonical target architecture

```text
OpenMind
├── Product UI and local CLI
├── Authenticated local ingress
├── OpenMind Core
│   ├── One conversation/context
│   ├── One native OpenMind model
│   ├── One local memory and knowledge layer
│   ├── Deterministic capability tools
│   └── Policy, approval and audit
├── Native model lifecycle
│   ├── tokenizer and model definition
│   ├── licensed corpus preparation
│   ├── pretraining and checkpoint resume
│   ├── evaluation and safety tests
│   └── local inference worker
└── Research archive
    ├── provenance and licenses
    ├── upstream source references
    └── non-product experiments
```

Only the OpenMind model may generate the final answer. Tools return evidence or deterministic results to the same core. No model ensemble, external AI reviewer, secondary model, or hosted fallback is allowed.

## 7. Rebuild sequence and acceptance gates

### Phase A — ownership and inventory
- Inventory all parent-repository files, LFS objects and submodule pointers.
- Classify each resource using the four dispositions above.
- Identify duplicated first-party implementations, imports, package manifests, tests and generated catalogs.
- Preserve upstream notices and checkpoint provenance.

**Gate:** no unclassified resource is moved into the runtime.

### Phase B — consolidate the native model
- Compare OM-0 and first-party sparse-MoE implementations using the same owned/licensed corpus and deterministic evaluation harness.
- Select one canonical architecture based on measured quality, memory, throughput and training stability.
- Consolidate tokenizer, config, model ID, checkpoint schema, trainer, resume logic, worker and CLI.
- Provide explicit checkpoint migration only where mathematically and structurally valid.

**Gate:** one model ID and one checkpoint format pass round-trip, resume, CPU/GPU and deterministic smoke tests.

### Phase C — build a lawful training corpus
- Use only text OpenMind owns or has permission to process and train on.
- Record source, license, collection method, language, filtering, deduplication, privacy review and content hashes.
- Keep train/validation/test splits separate and prevent evaluation leakage.
- Keep private data and large binary artifacts outside Git history.

**Gate:** dataset manifest and rights review are complete before training.

### Phase D — train and evaluate
- Run reproducible pretraining from random initialization.
- Track loss, tokens processed, compute, hardware, seed, checkpoints and data fingerprints.
- Evaluate Vietnamese and English separately, then math, code, instruction following, factuality, robustness and safety.
- Compare against fixed baselines without using their weights as OpenMind weights.

**Gate:** publish a model card, dataset card, training report, evaluation results, checkpoint hash and limitations.

### Phase E — activate the product runtime
- Connect the single validated OpenMind checkpoint to the private local worker.
- Keep memory, retrieval and deterministic tools local.
- Verify operation with network disconnected and with model credentials absent.
- Run the complete repository CI and offline acceptance procedure.

**Gate:** no outbound inference requests, no hidden model fallback, and no unsupported capability claims.

### Phase F — cleanup and identity
- Move only reviewed first-party code into canonical OpenMind directories.
- Update every import, manifest, stable file ID, test, workflow, documentation link and deployment reference in the same migration.
- Archive or remove obsolete duplicate implementations only after compatibility and rollback checks.
- Keep legal attribution in the research archive and notices.

**Gate:** no broken references, all catalogs regenerated from the same commit, all tests green, and rollback documented.

## 8. Complete resource ledger

The baseline inventory and shard format are documented in [Live Resource Inventory](../CATALOG/openmind-live-resource-inventory.json) and [its guide](../CATALOG/live-resource-inventory/README.md). The concrete migration sequence is in [OpenMind Resource Migration Plan](OPENMIND_RESOURCE_MIGRATION_PLAN.md). The inventory is a complete path/hash snapshot, not proof of license or ownership.

## 9. Immediate next work

1. Build a complete ownership ledger for the 10,815 parent-tree blobs, 76 gitlinks, and tracked LFS pointers. The current generated catalog is a stale 2026-12-02 snapshot and is not sufficient for this task.
2. Audit all native model implementations and their tests, then choose one canonical architecture.
3. Review the imported project's first-party `core/` implementation separately from its third-party weights and vendored sources.
4. Keep third-party models and inference APIs disabled in the canonical runtime.
5. Do not claim the full rebuild is complete until the training, evaluation, runtime and offline acceptance gates pass.
