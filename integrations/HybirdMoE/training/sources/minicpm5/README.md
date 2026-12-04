# MiniCPM5 text-only fine-tuning guides

Source project: OpenBMB/MiniCPM  
Source commit: 4cb50f8e59f07857c16b50741d27744e8dda351a  
Source license: Apache License 2.0 (full notice in LICENSE).

This folder contains four text documentation files for MiniCPM5-15B-A2.5B. The full upstream repository is intentionally not included because it contains out-of-scope image and multimodal code and assets.

- trl.md — fine-tuning with Hugging Face TRL and PEFT.
- llamafactory.md — supervised fine-tuning with LLaMA-Factory.
- ms_swift.md — fine-tuning using ms-swift.
- unsloth.md — memory-efficient LoRA fine-tuning.

These docs are fine-tuning recipes, not a complete reproduction of MiniCPM5 pretraining, mid-training, RL or multi-teacher distillation.

The model card describes pretraining, mid-training, SFT, JustRL-II reinforcement learning, and multi-teacher on-policy distillation. Base, Midtrain, SFT and final model checkpoints are pinned separately in the weights registry.

Only textual docs and the upstream Apache 2.0 license are copied here. No media assets, processors, model binaries, or training datasets are copied.
