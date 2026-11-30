#!/usr/bin/env python3
"""OpenMind OM-0: an original byte-level decoder Transformer for from-scratch training.

No pretrained checkpoint, external tokenizer, remote dataset or upstream model code
is loaded. Supply a corpus that you own or are licensed to use.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Iterable

try:
    import torch
    from torch import nn
    from torch.nn import functional as F
except ImportError:
    torch = None
    nn = None
    F = None

TOKENIZER_VERSION = "openmind-byte-v1"
CHECKPOINT_SCHEMA_VERSION = 1
MAX_HTTP_BODY_BYTES = 1_048_576

class ByteTokenizer:
    """UTF-8 byte tokenizer. IDs 0..255 represent literal bytes."""
    PAD_ID = 256
    BOS_ID = 257
    EOS_ID = 258
    VOCAB_SIZE = 259

    def encode(self, text: str, *, add_bos: bool = True, add_eos: bool = True) -> list[int]:
        if not isinstance(text, str):
            raise TypeError("text must be a string")
        ids = list(text.encode("utf-8"))
        if add_bos:
            ids.insert(0, self.BOS_ID)
        if add_eos:
            ids.append(self.EOS_ID)
        return ids

    def decode(self, token_ids: Iterable[int], *, skip_special: bool = True) -> str:
        output = bytearray()
        for token_id in token_ids:
            if not isinstance(token_id, int):
                raise TypeError("token IDs must be integers")
            if 0 <= token_id <= 255:
                output.append(token_id)
            elif not skip_special and token_id not in (self.PAD_ID, self.BOS_ID, self.EOS_ID):
                raise ValueError("token ID is outside the tokenizer vocabulary")
        return output.decode("utf-8", errors="replace")


@dataclass(frozen=True)
class ModelConfig:
    vocab_size: int = ByteTokenizer.VOCAB_SIZE
    max_seq_len: int = 256
    d_model: int = 128
    n_layers: int = 4
    n_heads: int = 4
    dropout: float = 0.1
    rms_norm_eps: float = 1e-6

    def validate(self) -> "ModelConfig":
        if self.vocab_size != ByteTokenizer.VOCAB_SIZE:
            raise ValueError("OM-0 requires vocab_size=259")
        if self.max_seq_len < 8 or self.d_model < 16:
            raise ValueError("max_seq_len must be >= 8 and d_model must be >= 16")
        if self.n_layers < 1 or self.n_heads < 1 or self.d_model % self.n_heads:
            raise ValueError("n_layers/n_heads must be positive and d_model divisible by n_heads")
        if not 0.0 <= self.dropout < 1.0:
            raise ValueError("dropout must be in [0, 1)")
        if self.rms_norm_eps <= 0:
            raise ValueError("rms_norm_eps must be positive")
        return self


if torch is not None:
    class RMSNorm(nn.Module):
        def __init__(self, width: int, eps: float = 1e-6):
            super().__init__()
            self.weight = nn.Parameter(torch.ones(width))
            self.eps = eps

        def forward(self, value):
            scale = torch.rsqrt(value.pow(2).mean(dim=-1, keepdim=True) + self.eps)
            return value * scale * self.weight


    class CausalSelfAttention(nn.Module):
        def __init__(self, config: ModelConfig):
            super().__init__()
            self.heads = config.n_heads
            self.head_dim = config.d_model // config.n_heads
            self.qkv = nn.Linear(config.d_model, 3 * config.d_model, bias=False)
            self.projection = nn.Linear(config.d_model, config.d_model, bias=False)
            self.attention_dropout = nn.Dropout(config.dropout)
            self.residual_dropout = nn.Dropout(config.dropout)

        def forward(self, value):
            batch, sequence, width = value.shape
            q, k, v = self.qkv(value).chunk(3, dim=-1)

            def split_heads(tensor):
                return tensor.view(batch, sequence, self.heads, self.head_dim).transpose(1, 2)

            q, k, v = split_heads(q), split_heads(k), split_heads(v)
            scores = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(self.head_dim)
            causal = torch.ones(sequence, sequence, device=value.device, dtype=torch.bool).tril()
            scores = scores.masked_fill(~causal, torch.finfo(scores.dtype).min)
            weights = self.attention_dropout(torch.softmax(scores, dim=-1))
            attended = torch.matmul(weights, v).transpose(1, 2).contiguous().view(batch, sequence, width)
            return self.residual_dropout(self.projection(attended))


    class SwiGLU(nn.Module):
        def __init__(self, config: ModelConfig):
            super().__init__()
            hidden = 4 * config.d_model
            self.gate = nn.Linear(config.d_model, hidden, bias=False)
            self.up = nn.Linear(config.d_model, hidden, bias=False)
            self.down = nn.Linear(hidden, config.d_model, bias=False)
            self.dropout = nn.Dropout(config.dropout)

        def forward(self, value):
            gated = F.silu(self.gate(value)) * self.up(value)
            return self.dropout(self.down(gated))


    class TransformerBlock(nn.Module):
        def __init__(self, config: ModelConfig):
            super().__init__()
            self.attention_norm = RMSNorm(config.d_model, config.rms_norm_eps)
            self.attention = CausalSelfAttention(config)
            self.mlp_norm = RMSNorm(config.d_model, config.rms_norm_eps)
            self.mlp = SwiGLU(config)

        def forward(self, value):
            value = value + self.attention(self.attention_norm(value))
            return value + self.mlp(self.mlp_norm(value))


    class OpenMindDecoderLM(nn.Module):
        """Compact decoder-only Transformer initialized from random parameters."""

        def __init__(self, config: ModelConfig | None = None):
            super().__init__()
            self.config = (config or ModelConfig()).validate()
            self.token_embedding = nn.Embedding(self.config.vocab_size, self.config.d_model)
            self.position_embedding = nn.Embedding(self.config.max_seq_len, self.config.d_model)
            self.input_dropout = nn.Dropout(self.config.dropout)
            self.blocks = nn.ModuleList(
                TransformerBlock(self.config) for _ in range(self.config.n_layers)
            )
            self.final_norm = RMSNorm(self.config.d_model, self.config.rms_norm_eps)
            self.lm_head = nn.Linear(self.config.d_model, self.config.vocab_size, bias=False)
            self.lm_head.weight = self.token_embedding.weight
            self.apply(self._initialize)

        @staticmethod
        def _initialize(module):
            if isinstance(module, (nn.Linear, nn.Embedding)):
                nn.init.normal_(module.weight, mean=0.0, std=0.02)

        def forward(self, input_ids, targets=None):
            if input_ids.ndim != 2:
                raise ValueError("input_ids must have shape [batch, sequence]")
            batch, sequence = input_ids.shape
            if sequence < 1 or sequence > self.config.max_seq_len:
                raise ValueError("sequence length exceeds the model context window")
            positions = torch.arange(sequence, device=input_ids.device)
            hidden = self.input_dropout(
                self.token_embedding(input_ids) + self.position_embedding(positions)[None, :, :]
            )
            for block in self.blocks:
                hidden = block(hidden)
            logits = self.lm_head(self.final_norm(hidden))
            loss = None
            if targets is not None:
                if targets.shape != input_ids.shape:
                    raise ValueError("targets must match input_ids shape")
                loss = F.cross_entropy(
                    logits.reshape(-1, logits.size(-1)),
                    targets.reshape(-1),
                    ignore_index=ByteTokenizer.PAD_ID,
                )
            return logits, loss

        @torch.no_grad()
        def generate(self, input_ids, *, max_new_tokens: int = 100,
                     temperature: float = 0.8, top_k: int = 40,
                     eos_token_id: int | None = ByteTokenizer.EOS_ID):
            if max_new_tokens < 0 or temperature < 0 or top_k < 0:
                raise ValueError("generation limits and sampling parameters cannot be negative")
            generated = input_ids
            for _ in range(max_new_tokens):
                context = generated[:, -self.config.max_seq_len:]
                logits, _ = self(context)
                next_logits = logits[:, -1, :]
                if temperature == 0:
                    next_token = torch.argmax(next_logits, dim=-1, keepdim=True)
                else:
                    next_logits = next_logits / temperature
                    if top_k > 0:
                        limit = min(top_k, next_logits.size(-1))
                        threshold = torch.topk(next_logits, limit, dim=-1).values[:, -1, None]
                        next_logits = next_logits.masked_fill(next_logits < threshold, float("-inf"))
                    probabilities = torch.softmax(next_logits, dim=-1)
                    next_token = torch.multinomial(probabilities, num_samples=1)
                generated = torch.cat((generated, next_token), dim=1)
                if eos_token_id is not None and torch.all(next_token == eos_token_id):
                    break
            return generated
else:
    class OpenMindDecoderLM:
        def __init__(self, config: ModelConfig | None = None):
            raise RuntimeError("PyTorch is required for OM-0 training and inference")
