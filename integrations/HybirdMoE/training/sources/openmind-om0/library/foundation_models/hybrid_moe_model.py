#!/usr/bin/env python3
"""Compatibility entrypoint for the canonical OpenMind Hybrid MoE architecture.

The canonical implementation lives in om0_hybrid_model.py and is catalogued
as openmind-om0-hybrid-moe. This module intentionally re-exports it instead
of maintaining a second, divergent architecture.
"""
if __package__:
    from .om0_hybrid_model import (
        HYBRID_MODEL_ID,
        HYBRID_MODEL_VERSION,
        HybridConfig,
        HybridTransformerLM,
    )
else:
    from om0_hybrid_model import (
        HYBRID_MODEL_ID,
        HYBRID_MODEL_VERSION,
        HybridConfig,
        HybridTransformerLM,
    )

HYBRID_CHECKPOINT_SCHEMA = 1
HYBRID_TOKENIZER_ID = "openmind-byte-v1"
HybridMoELanguageModel = HybridTransformerLM

__all__ = [
    "HYBRID_MODEL_ID",
    "HYBRID_MODEL_VERSION",
    "HYBRID_CHECKPOINT_SCHEMA",
    "HYBRID_TOKENIZER_ID",
    "HybridConfig",
    "HybridMoELanguageModel",
]
