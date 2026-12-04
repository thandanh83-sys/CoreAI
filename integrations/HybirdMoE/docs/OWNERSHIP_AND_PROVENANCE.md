# Ownership and provenance

## First-party HybirdMoE implementation

The project-authored baseline is in core/:
- core/model.py — model configuration, causal decoder, sparse MoE router, and SwiGLU experts.
- core/train.py — local next-token training and local checkpoint output.
- core/sample.py — local checkpoint loading and text generation.
- core/tests/ — tests for output shape, gradients, and causal masking.
- core/config.json — the baseline architecture configuration.

These files define the current HybirdMoE research implementation. They do not contain third-party pretrained weights.

## Third-party references

The model entries under weights/ and dataset entries under datasets/ describe publisher-owned resources. Their upstream URLs, Hub commit IDs, licenses, model cards, allowlists, and purpose manifests are traceability metadata. They must not be described as HybirdMoE-owned model checkpoints or datasets.

Git submodules are pinned references to upstream source repositories. They remain under their original names and provenance. The copied MiniCPM5 guides retain the upstream license file and attribution.

## Training outputs

Training outputs are generated locally under runs/ by default. Checkpoints include the architecture config and model state, and may include optimizer state in intermediate checkpoint files. They are ignored by Git. Never add multi-gigabyte weights or private training data to ordinary Git history.

## Naming rule

First-party runs use HybirdMoE naming and a purpose-based run directory. Third-party model family names remain unchanged in manifests and source references. Do not rename a publisher checkpoint to imply that HybirdMoE created or owns it.

## Verification rule

A source pointer is not proof of download. A config initialization is not pretraining. A passing unit test is not a model-quality benchmark. Record only actions that actually ran, and keep upstream claims distinct from local measurements.
