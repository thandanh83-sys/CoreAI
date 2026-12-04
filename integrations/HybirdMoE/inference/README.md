# Inference

## First-party local inference

The current HybirdMoE baseline can generate text from a locally trained checkpoint:

    python -m core.sample --checkpoint runs/experiment-001/final.pt --prompt "Hello"

The checkpoint must have been produced by core/train.py and must match its embedded model configuration. There is no hosted API or production serving layer in this phase.

## External serving references

The existing submodules under inference/sources/ point to publisher-owned inference/serving examples. They remain third-party references for their matching model families. They are not HybirdMoE-owned serving implementations.

Only text prompts and text outputs are part of the current core scope.
