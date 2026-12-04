# OpenMind Resource Migration Plan

**Target:** one OpenMind product, one locally owned generative runtime, one governed training lifecycle.  
**Baseline inventory:** `CATALOG/openmind-live-resource-inventory.json` at source commit `cc8e895c6d21629b09e3cdee9f83f48778d177ca`.

## 1. What is being consolidated

The baseline inventory records 10,793 tracked blobs and 76 submodule pointers. The tree snapshot is complete (`truncated=false`), but its classifications are path-based triage, not a file-by-file authorship or license determination.

| Classification | Count | Migration decision |
|---|---:|---|
| Native model source | 27 | Keep as the native model/training core; audit and consolidate duplicates |
| First-party experimental | 8 | Review and port useful ideas into the canonical model; preserve experiment history |
| Upstream research source | 9,160 | Research-only; never copy wholesale or relabel as OpenMind-authored |
| External model artifact/manifest | 53 | Do not use as OpenMind weights; preserve manifests/licenses as research evidence |
| Imported research resource | 800 | Review individual provenance, license and ownership before any integration |
| Documentation | 212 | Consolidate OpenMind-authored docs; retain required upstream notices |
| Test source | 108 | Keep, adapt and execute against the canonical modules |
| Build/maintenance tool | 28 | Keep only if required and tested |
| Project assets | 32 | Verify rights and product relevance |
| Configuration/manifest | 176 | Validate schema and references; remove stale configuration only after dependency scan |
| Application/tool source | 167 | Review origin and dependencies before integration |
| Media/binary assets | 0 | None assigned to this class by the baseline path rules |
| Other resources | 22 | Manual review required |

There are 76 submodule gitlinks. Each is a pinned external commit, not a local copy of its complete repository. The inventory records each path and commit SHA. Submodules must not be flattened or removed until a specific replacement, license review and test plan exist.

## 2. Native model decisions

The repository already contains two OpenMind-authored model paths:

- `om0_model.py` + `om0_training.py` + `om0_worker.py`: the current native text inference path.
- `om0_hybrid_model.py` + `hybrid_moe_training.py`: a first-party experimental architecture using rotary position encoding, latent KV projection, shared experts, routed top-k experts and auxiliary router losses.

The earlier first-party experiment at `integrations/HybirdMoE/core/` contains a compact causal Transformer with top-k routed SwiGLU experts and a local training script. Its core is first-party according to its own README, but it is an older separate implementation. The more advanced OpenMind hybrid implementation already covers the useful architecture direction. Therefore:

1. Treat the existing native hybrid implementation as the preferred consolidation candidate.
2. Compare it against the OM-0 dense baseline on the same reviewed corpus, hardware and evaluation harness.
3. Port only demonstrably useful, tested improvements from the older experiment; do not maintain three competing model implementations indefinitely.
4. Do not switch the default runtime until the hybrid worker, checkpoint contract, provider, CLI, tests and offline acceptance all work together.
5. Do not claim the model is trained or capable until a real from-scratch training run and independent evaluation are recorded.

The current runtime remains fail-closed on the local OpenMind checkpoint. Multi-model Solver/Reviewer composition has also been retired; external provider factories and secondary model orchestration fail closed. See [Single-Model Runtime Policy](HYBRID_SOLVER_REVIEWER.md). This migration plan does not claim that the hybrid model has already replaced the active runtime.

## 3. External model and API boundary

The canonical OpenMind runtime must not:
- Call hosted generative-model APIs or require provider API keys.
- Use a third-party model checkpoint as its model weights or silently fall back to one.
- Use an external model as a teacher, reviewer, judge, embedding model or secondary intelligence.
- Rename third-party model weights, tokenizer files, or derived checkpoints as OpenMind assets.
- Remove required copyright, license, authorship, or provenance notices.

The automatic upstream import workflow that fetched third-party model checkpoints has been removed. The imported snapshot now has an explicit disposition record at `integrations/HybirdMoE/OPENMIND_RESOURCE_DISPOSITION.md`.

Ordinary numerical libraries (for example, a tensor/autograd framework) are implementation dependencies, not pretrained model providers. Any dependency must be pinned, security-reviewed and compatible with its license. OpenMind-authored architecture and weights remain separate from dependency code.

## 4. Resource disposition workflow

For each resource in the inventory, record:
- Source path, immutable blob SHA or submodule commit SHA.
- Content owner/authorship evidence and exact license.
- Whether it contains executable code, weights, data, documentation or generated artifacts.
- Security and dependency findings.
- Whether it can be used directly, needs an independent rewrite, remains research-only, or must be excluded.
- Destination path and tests if migrated.

No bulk move or rename is allowed until references, import paths, workflows, stable IDs, generated catalogs and rollback are checked. Preserve Git history and provenance where practical.

## 5. Next engineering gates

### Gate A — inventory and provenance
- Keep the live-tree inventory regenerated from a full checkout.
- Inspect all 76 submodule declarations and their exact pinned revisions.
- Inspect the 53 model/checkpoint-related records individually.
- Split the 799 imported research records into first-party, third-party and uncertain subsets by actual content and license evidence.

### Gate B — canonical model
- Compare the two native model families on identical data and compute budgets.
- Select one canonical model config and checkpoint schema.
- Consolidate training, resume, evaluation, generation and local worker paths.
- Add checkpoint migration only when tensor shapes and semantics are proven compatible.

### Gate C — data rights and training
- Build a source-level corpus manifest with rights, provenance, privacy review and hashes.
- Keep train, validation and test data separate.
- Train from random initialization using only cleared data.
- Publish reproducible logs, checkpoint hash and model/evaluation cards.

### Gate D — single runtime
- Route all generative tasks to one local OpenMind checkpoint.
- Keep deterministic tools and retrieval as non-model capabilities.
- Test with network disconnected and no API credentials.
- Require all repository checks and offline acceptance tests to pass.

### Gate E — cleanup
- Move only approved OpenMind-authored or license-compatible components.
- Retire duplicate implementations after replacement tests pass.
- Regenerate all inventories and architecture catalogs from the same commit.
- Keep a reversible migration record.

## 6. Current verified status

- Native-only training pipeline policy and validation tests are present.
- The baseline live-resource inventory has been committed in 11 shards plus an index.
- The active text runtime still uses the OM-0 local worker.
- The hybrid model has its own training/checkpoint tests but is not yet the active inference worker.
- No trained OpenMind checkpoint or cleared large-scale corpus has been verified in this repository.
- Full content, ownership and license review of all 10,788 blobs and 76 submodules is not complete.
