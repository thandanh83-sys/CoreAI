# Vendored text-LLM training and research sources

The top-level source repositories previously recorded as submodules have been materialized into ordinary files in this repository at their pinned commits. Each source folder contains HYBIRDMOE_SOURCE_PROVENANCE.json with the upstream repository, exact commit, and any nested submodule or Git LFS omissions.

## Core training and data tools

| Path | Purpose | Pinned commit |
|---|---|---|
| training/sources/olmo-core | LLM model/training building blocks | 2510b6347c09f4ee93790427deb6aeadf22566c8 |
| training/sources/nanotron | Distributed transformer pretraining | a1d47c7ef0f2442a25871e9d5aa4105313d1c37a |
| training/sources/megatron-lm | Large-scale transformer training and parallelism | 4cd5f80c091830f0c18416349b2a947b8a99b4ba |
| training/sources/gpt-neox | Alternative LLM pretraining framework/reference | 1a8424785c9163deafdec6c83f0b79a3eb74c007 |
| training/sources/dolma | Text-corpus construction and curation | 669f534823b08d266a8fff01f8a1c916a5a56576 |
| training/sources/datatrove | Large-scale text filtering and deduplication | 90242a8aae5deba414a84a2eabc13a1141caf773 |
| training/sources/trl | SFT, DPO, GRPO and other post-training algorithms | 1b8aa524ff8511e35f258e8de1f803acb5897c9b |
| training/sources/accelerate | Distributed execution utility | bcc1fe6c8a53945effd3987caf6ee2069148ae84 |

## Reproducible training case studies

| Path | What it contributes | Pinned commit |
|---|---|---|
| training/sources/amber-train | LLM360 Amber training and fine-tuning recipe | 64bc595600324ebb7d6d559af76a8702f0872776 |
| training/sources/amber-data-prep | Amber text data preparation | 67d914fed9fb692343d5168e5a762ba33e79df1a |
| training/sources/crystalcoder-train | CrystalCoder code + text training recipe | 03efa544085152c3dc54c7d80797046999e78a7b |
| training/sources/crystalcoder-data-prep | CrystalCoder text/code data processing | 08167bc12f82807039b4c9a6c13d4ad80e78e885 |

## Custom project

| Path | Role | Pinned commit |
|---|---|---|
| training/sources/openmind-om0 | Custom text-LLM architecture and training project | d592dff5b33044586f027f4add7947b527cd4c0c |

OpenMind OM-0 starts from random initialization. It is not a pretrained checkpoint. Its provenance receipt records 76 nested submodule gitlinks; those nested repositories were not fetched.

## MiniCPM5 text-only guides

training/sources/minicpm5 contains four text-only fine-tuning guides copied from OpenBMB/MiniCPM commit 4cb50f8e59f07857c16b50741d27744e8dda351a:
- TRL + PEFT
- LLaMA-Factory
- ms-swift
- Unsloth

The Apache 2.0 license is copied alongside the docs. These guides cover fine-tuning, not the complete MiniCPM5 pretraining/RL implementation.

## Source handling

These folders are normal Git files, not top-level Git submodules. The only remaining top-level submodule is the DeepSeek-R1-Distill-Qwen-1.5B model reference under weights/. Git LFS pointers and nested submodule references recorded in the receipts are not model weights or complete nested source copies.

Do not replace source commit pins silently. Preserve license and notice files when editing vendored source.
