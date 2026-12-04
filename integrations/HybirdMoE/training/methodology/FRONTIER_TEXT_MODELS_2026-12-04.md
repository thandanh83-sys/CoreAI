# Frontier text-LLM methodology notes

Audit date: 2026-12-04. These are publisher-reported summaries, not claims that HybirdMoE can reproduce the original training runs.

## GigaChat 4 — pretraining and post-training

Official model and report:
- https://huggingface.co/ai-sage/GigaChat4-708B-A41B
- https://huggingface.co/ai-sage/GigaChat4-708B-A41B-base
- https://github.com/salute-developers/gigachat4

The 708B / 41B-active model card describes a 1M context. The report describes large-scale pretraining, SFT, specialist RL for math, coding, tool use and multi-turn agent workflows, followed by multi-teacher on-policy distillation into the final model.

## GigaChat 4 37B-A4B

Official model:
- FP8: https://huggingface.co/ai-sage/GigaChat4-37B-A4B
- BF16: https://huggingface.co/ai-sage/GigaChat4-37B-A4B-bf16

The model card describes 37B total / 4B active parameters, 1M context, instant and reasoning modes, structured outputs, math, coding and tool calling. It documents Muon with muP-based scaling through pretraining and midtraining, ProRes, SFT, and specialist RL. The inspected model card labels the license NonCommercial License 1.0; review the actual LICENSE.txt before use.

## DeepSeek-V4-Flash-0731

Official model: https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash-0731

The official V4 Flash release supersedes the preview and states enhanced agentic capabilities. It supports low, high and max reasoning-effort settings. The official serving recipe includes tool-calling and reasoning. It is retained as a smaller-footprint alternative to V4-Pro, not as a universally best model.

## MiniCPM5-15B-A2.5B

Official model collection and checkpoints:
- Final: https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B
- Base: https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-Base
- Midtrain: https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-Midtrain
- SFT: https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-SFT

The text-generation model has 15B total / 2.5B active parameters and 524,288 context. The publisher's recipe is pretraining, midtraining and large-scale post-training. The card describes JustRL-II long-horizon reinforcement learning and multi-teacher on-policy distillation merging 22 specialist teachers. It reports support for coding, math, long context, tool use and general work agents.

The upstream OpenBMB repository includes image and multimodal assets, so HybirdMoE does not add it as a whole submodule. Four text-only fine-tuning guides and their Apache 2.0 license notice are copied under training/sources/minicpm5.

## Ling-3.1-Flash and LingSante-3.1-Flash

- General: https://huggingface.co/inclusionAI/Ling-3.1-flash
- Specialized: https://huggingface.co/inclusionAI/LingSante-3.1-flash

Both publisher cards describe a 560B total / 25B active causal text model and a 1M context. Ling-3.1-Flash focuses on general reasoning, search, coding and long-horizon agents. LingSante is a medical-domain specialization that the publisher says uses medical/general pretraining, midtraining, SFT, task-specific RL and multi-teacher on-policy distillation. This registry records only model technical details; it does not claim clinical effectiveness.

## LongCat-2.0 — pretraining and agentic post-training

Official model: https://huggingface.co/meituan-longcat/LongCat-2.0

The card describes 1.6T total / approximately 48B active parameters, publisher-reported pretraining on more than 35T tokens, 1M-context training data and dedicated coding/agentic post-training. This is not a complete public trainer/corpus reproduction bundle.

## Amazon Ergo — coding-agent model

Official model: https://huggingface.co/Amazon-FMR/Ergo

The publisher describes a 1.1T total / 55B active MoE with a 1M context, focused on software engineering and long-running agents. The model card identifies the release as text-only and references the Amazon Ergo Open-Weights License. Review its acceptable-use requirements.

## Qwen3.8-2.4T-A95B — text-only reasoning

Official model: https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B

The card describes 2.4T total / 95B active parameters, pretraining and post-training, 262K native context extended to about 1.01M, and explicitly text-only input. Thinking remains enabled for every interaction. The card's license metadata says other with a Qwen3.8-Max license name; inspect its LICENSE.

## GLM-5.3 — post-training-focused coding/reasoning

Official model: https://huggingface.co/zai-org/GLM-5.3

The model card says it uses the same base model as GLM-5.2 and that improvements come from post-training. It supports reasoning-effort controls and targets complex coding and long-horizon tasks. Review its model-specific LICENSE.

## DeepSeek training-method references

- DeepSeek-V3: MoE/MLA, FP8 pretraining, SFT and RL context.
- DeepSeek-R1-Zero: RL applied directly to the base model before SFT.
- DeepSeek-R1: cold-start examples, SFT and RL stages.
- DeepSeek-R1 distillation: teacher-generated reasoning samples used to fine-tune smaller students.

No original private datasets, reward models, verifier stacks, compute configurations, or intermediate training states have been obtained from these public notes.
