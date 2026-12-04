# DeepSeek-V3 pretraining source note

## Classification

- Purpose: foundation-model pretraining and later supervised/post-training stages.
- Architecture: DeepSeekMoE with Multi-head Latent Attention.
- Upstream model: https://huggingface.co/deepseek-ai/DeepSeek-V3-Base
- Post-trained release: https://huggingface.co/deepseek-ai/DeepSeek-V3
- Main technical source: https://github.com/deepseek-ai/DeepSeek-V3

## What the publisher documents

The official model card describes a 671B-parameter MoE model with 37B activated per token, 128K context, and pretraining over 14.8T tokens, followed by supervised fine-tuning and reinforcement learning. It describes DeepSeekMoE, MLA, auxiliary-loss-free load balancing, multi-token prediction, and FP8 mixed-precision training.

## What is not included in HybirdMoE

The public documentation and inference/weight instructions are not a complete, turnkey reproduction bundle for the original run. HybirdMoE has not imported original data, all preprocessing scripts, the full training environment, original training logs, or original checkpoints. Do not label the V3 repository as a complete open training pipeline.

## Related upstream training sources

Use the pinned frameworks under training/sources/ as independent training references, not as a claim that they reproduce DeepSeek-V3.

## License

The upstream repository separates the MIT code license from LICENSE-MODEL. Review the model agreement before copying or redistributing any checkpoint.
