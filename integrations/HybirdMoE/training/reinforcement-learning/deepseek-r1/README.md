# DeepSeek-R1 reinforcement-learning source note

## Classification

- Purpose: reasoning post-training, reinforcement learning, supervised fine-tuning, and evaluation.
- Base model: https://huggingface.co/deepseek-ai/DeepSeek-V3-Base
- Official release source: https://github.com/deepseek-ai/DeepSeek-R1
- Checkpoints: weights/reasoning/deepseek-r1/manifest.yaml

## Published training outline

The official documentation distinguishes two approaches:

1. R1-Zero: large-scale reinforcement learning is applied directly to the base model without supervised fine-tuning as a preliminary stage.
2. R1: adds cold-start data, then describes two supervised fine-tuning stages and two reinforcement-learning stages for reasoning patterns and alignment.

The documentation discusses self-verification, reflection, and long reasoning traces as behaviors observed in the R1-Zero research process. Treat these as publisher-reported findings, not locally reproduced benchmark claims.

## Reproducibility boundary

The source repository documents the method and provides model downloads, but HybirdMoE has not verified a complete set of original training data, all RL reward/verifier implementations, distributed run configuration, intermediate checkpoints, or training logs sufficient to reproduce the original run. No DeepSeek training jobs have been run from this repository.

For independent implementations, study the pinned training frameworks under training/sources/ and separately design a small, rights-cleared experiment.
