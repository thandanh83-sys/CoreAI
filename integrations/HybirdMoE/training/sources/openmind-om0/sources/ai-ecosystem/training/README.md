# Pinned open-training source repositories

This folder exposes a curated set of upstream training and data-engineering repositories as Git submodules. The parent OpenMind repository pins each submodule to an exact commit; upstream source remains owned and licensed by its original maintainers.

## Included sources

| Source | Role |
|---|---|
| [OLMo-core](https://github.com/allenai/OLMo-core) | Foundation-model pre-training framework, trainer and checkpoint workflows |
| [Dolma](https://github.com/allenai/dolma) | Text-data preparation and processing toolkit |
| [Amber train](https://github.com/LLM360/amber-train) | LLM360 Amber training implementation |
| [Amber data prep](https://github.com/LLM360/amber-data-prep) | LLM360 Amber data preparation |
| [CrystalCoder train](https://github.com/LLM360/crystalcoder-train) | LLM360 CrystalCoder training implementation |
| [CrystalCoder data prep](https://github.com/LLM360/crystalcoder-data-prep) | LLM360 CrystalCoder data preparation |
| [Nanotron](https://github.com/huggingface/nanotron) | Distributed transformer pre-training framework |
| [DataTrove](https://github.com/huggingface/datatrove) | Large-scale dataset processing pipelines |
| [TRL](https://github.com/huggingface/trl) | Supervised fine-tuning and preference/post-training tools |
| [Accelerate](https://github.com/huggingface/accelerate) | Distributed and hardware-aware training utilities |
| [GPT-NeoX](https://github.com/EleutherAI/gpt-neox) | Large-scale language-model training framework |
| [Megatron-LM](https://github.com/NVIDIA/Megatron-LM) | Distributed transformer training framework |

The pinned commit IDs are recorded in `training-assets/source-lock.json` and in the Git tree's submodule entries.

## Checkout

From the OpenMind repository root:

```bash
git submodule update --init --recursive sources/ai-ecosystem/training
```

To check which commit is currently pinned:

```bash
git submodule status -- sources/ai-ecosystem/training/*
```

Do not use `git submodule update --remote` for reproducible experiments unless you intentionally want to move a pin and review the resulting diff.

## Boundaries

- These are upstream source repositories, not code merged into OpenMind's first-party runtime.
- A submodule pointer records an upstream commit; cloning the parent without initializing submodules does not fetch the submodule file contents.
- Model weights, checkpoints, training corpora, credentials and run outputs are not stored here.
- Each repository has its own dependencies, hardware requirements, license and security posture. Read its own documentation and license before running code.
- Start with one framework and a small, rights-cleared dataset. Do not combine framework dependencies into OpenMind's main runtime environment by default.
- OM-0 remains OpenMind's separate byte-level model and is not automatically compatible with the architectures or checkpoints in these upstream repositories.
