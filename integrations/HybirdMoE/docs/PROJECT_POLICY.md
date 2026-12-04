# HybirdMoE project policy

## Mission

Build an original, private research implementation of a text-only language model and its training, inference, evaluation, and agent components. The working name is HybirdMoE. The canonical branch is main.

## Current phase: first-party core

The first-party architecture and local training/inference entry points live in core/. The current baseline is deliberately compact and randomly initialized. It is an engineering foundation, not a claim of frontier capability.

The previously recorded model and dataset catalogues are frozen reference inventories. Do not add more models, datasets, or upstream repositories during this core-refactor phase. Improve and test project-authored code first.

## Scope

Included: text-only causal language models, tokenization, pretraining experiments, fine-tuning, distillation, preference optimization, reinforcement learning, evaluation, text corpora, text search, and bounded agent orchestration.

Excluded: image, OCR, vision-language, audio, speech, video, and multimodal model or data workflows.

## Ownership and provenance

- Keep HybirdMoE-authored implementation separate from third-party model weights, datasets, framework code, and documentation.
- Preserve upstream repository names, source URLs, pinned revisions, license texts, and attribution.
- Never relabel third-party checkpoints or copied code as original HybirdMoE work.
- A Hugging Face manifest, submodule pointer, or model card is not a local copy of the resource.
- A model's published training description is not proof that its original data or training pipeline is available.

## Rights

Personal use, non-commercial intent, and private repository visibility do not waive copyright, model licenses, dataset terms, privacy obligations, or redistribution restrictions. Review the actual upstream terms before download, training, or sharing. If terms are unclear, retain only the provenance pointer and mark the item for review.

## Data and credential safety

- Never commit API tokens, passwords, cloud credentials, private personal data, or local environment files.
- Keep raw datasets and model checkpoints outside ordinary Git history.
- Keep local output folders ignored by Git.
- Do not upload private or third-party training data without a lawful basis and permission.
- Use explicit opt-in before any large model or dataset download.

## Reproducibility

Record source revisions, config, seed, training data identity, environment, and run settings for each experiment. Compute local checksums for downloaded artifacts. Separate estimates from measured values. Run tests and evaluation before calling any model usable.

## Storage

GitHub main stores project-authored code, documentation, tests, small configuration files, manifests, and source pointers. Large binaries remain in appropriately controlled local or object storage. Never claim that weights were saved to GitHub unless the actual binary exists there.
