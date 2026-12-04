# Frozen Hugging Face reference audit

Date: 2026-12-04  
Destination: `thandanh83-sys/HybirdMoE`, private `main`  
Status: **historical, frozen inventory — not an active collection task**

This document records the external model and dataset metadata reviewed for the project. The entries below remain third-party references. Their names, revisions, publisher claims and licenses are preserved for traceability; they are not HybirdMoE-owned weights, corpora or training implementations.

No further models, datasets or upstream repositories are being added during the current first-party core refactor. See `docs/OWNERSHIP_AND_PROVENANCE.md` for the ownership boundary and `docs/PROJECT_POLICY.md` for the inventory-freeze rule.

---

## Newly added model families

| Model | Revision | Verified facts |
|---|---|---|
| DeepSeek-V4-Flash-0731 | 7872f01b1d1fe23eabc4c98b48bffcef5a386062 | text-generation, MIT; 48 Safetensors shards; 166,886,535,336 bytes |
| GigaChat4-37B-A4B FP8 | 1b4ca599016ae8171b67e288811146219c93eea7 | 37B total / 4B active; 1M context; text-generation; noncommercial model license; 3 main shards plus drafter |
| GigaChat4-37B-A4B BF16 | 1d0e8225215d3f23b889c3140a1cd0b1ddb52003 | Same model size/context and final instruction-tuned role; BF16; 5 main shards plus drafter |
| MiniCPM5-15B-A2.5B final | 7fb38b9e63b56bf2bf9558a961bccca65fc2d2b6 | 15B / 2.5B active; 524K context; 6 Safetensors shards; 30,006,764,160 bytes |
| MiniCPM5 Base | 88145055cc2c2a0960b3b4fe646053d1b7a3dc9e | 7 shards; 30,006,764,032 bytes |
| MiniCPM5 Midtrain | 3f9e7e41385b3ce02d36a9b30519db14f7aaf11a | 7 shards; 30,006,764,032 bytes |
| MiniCPM5 SFT | 599a1ba822f8f35e073e5ae5f2ceec89eba9dfb1 | 7 shards; 30,006,764,032 bytes |
| Ling-3.1-Flash | c252f7838ab7192c982ec503f3a32b32bad0bd1f | 560B / 25B active; 1M context; 54 shards; 573,781,078,249 bytes; MIT |
| LingSante-3.1-Flash | fd356b3ba21ab6835db85b5d834d96e5f0ab6f5f | 560B / 25B active; 1M context; 54 shards; 573,781,078,199 bytes; MIT |

The GigaChat4 37B card identifies a model-specific NonCommercial License 1.0. This restriction must be observed even though the repository is private.

## MiniCPM5 training stages and docs

The model card describes pretraining, mid-training, SFT, JustRL-II reinforcement learning, and multi-teacher on-policy distillation from 22 specialist teachers. Separate Base, Midtrain, SFT and final checkpoints are pinned.

Four text-only fine-tuning docs were copied from OpenBMB/MiniCPM at commit 4cb50f8e59f07857c16b50741d27744e8dda351a:
- TRL + PEFT
- LLaMA-Factory
- ms-swift
- Unsloth

Their upstream Apache 2.0 license text is copied. The entire OpenBMB repository is intentionally not added as a submodule because it includes out-of-scope image/multimodal code and assets. These copied docs are fine-tuning guides, not the original pretraining or RL trainer.

## Dataset sources

| Dataset | Revision | File-tree facts |
|---|---|---|
| Ultra-FineWeb-L3 | bc3b1ba986fcaef6871b9790a413b16267c2de0f | 1,000 Parquet files inspected; more matches; at least 1,077,127,948,894 bytes |
| UltraData-Math | fe10db8efd35597fd7fcff8ff576b5ec4ea5ff87 | 1,000 Parquet files inspected; more matches; at least 242,808,623,088 bytes |
| UltraData-Code | 8ce985cfd4522832c8b986e05968c87fffa0c66a | 1,000 Parquet files inspected; more matches; at least 1,084,755,650,731 bytes |
| UltraData-SFT-2605 | affda6aca75e7cff78e73f93ad08d4c3b01f097c | 1,000 JSONL files inspected; more matches; at least 120,832,610,512 bytes; auto-gated |
| UltraData-SFT-Agent-2609 | f684cc1a9f3e19f6f4929102cd9b06cc0b895b8a | 50 JSONL files; 54,220,348,808 bytes |
| UltraData-RL-2609 | e6ecfa733708a4c54b5a98c3ca0fd16fc6923790 | 20 JSONL files; 187,631,831,955 bytes |

All selected dataset cards identify text/text-generation tasks. UltraData-Code uses Parquet tables containing text/code rows. UltraData-RL-2609 says image-dependent items were removed, but licenses of upstream data components remain applicable.

Three dataset listing results were paginated. Their byte totals are lower bounds, not total snapshot size. No dataset files were downloaded.

## Rejected trend results

- Sulphur-3 — the model card calls it a video-generation model.
- Kimi-K3 and DeepSeek-V4.1-Flash-1017 — pipeline metadata marks image-text-to-text.
- ERNIE-5.5-Flash-Preview — the card contains video-creation capabilities.
- Community mirrors, abliterated/uncensored variants and quantized derivatives were not promoted to primary model sources without provenance verification.

## Storage and reproducibility

- All newly registered model/dataset revisions are pinned.
- Snapshot byte totals are exact only where the entire Safetensors/data-file list was returned.
- No model weights or training datasets were downloaded in this audit.
- GitHub main stores manifests, source docs, revision pins and file patterns, not multi-GB/TB binaries.
