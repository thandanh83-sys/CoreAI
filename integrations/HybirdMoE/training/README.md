# Training system

## First-party training entry point

The first-party training baseline is core/train.py. It performs causal next-byte prediction on UTF-8 text, includes the MoE router auxiliary loss, supports CPU/CUDA, gradient accumulation, checkpoints, and resume.

    python -m core.train --data path/to/corpus.txt --epochs 1 --output runs/experiment-001

The default model is an experimental small configuration in core/config.json. The script saves checkpoint files locally; it does not upload them to GitHub.

## Research stages

Future HybirdMoE experiments can be organized by purpose:
- pretraining/ — initialize model weights from text corpora.
- mid-training/ — extend domain or capability coverage.
- supervised-finetuning/ — instruction-following examples.
- preference-optimization/ — preference-based alignment experiments.
- reinforcement-learning/ — reward/verifier-based optimization.
- distillation/ — student training from permitted teacher outputs.
- evaluation/ — held-out quality, robustness, and regression measurements.

## External references

training/sources/ retains pinned upstream frameworks and tools. The publisher methodology notes and MiniCPM5 guides are third-party references, not original HybirdMoE training implementations. Preserve each source revision and license.

The source inventories are frozen during the first-party-core phase. Do not confuse a training-framework source with a reproduced production training recipe, original training corpus, or trained checkpoint.
