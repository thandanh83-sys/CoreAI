"""Original compact decoder-only sparse-MoE language model for HybirdMoE."""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

import torch
from torch import Tensor, nn
from torch.nn import functional as F


@dataclass
class ModelConfig:
    model_type: str = "hybird_moe_decoder"
    vocab_size: int = 258
    max_seq_len: int = 1024
    hidden_size: int = 384
    num_layers: int = 6
    num_heads: int = 6
    num_experts: int = 8
    top_k: int = 2
    expert_hidden_size: int = 1024
    dropout: float = 0.0
    router_aux_loss_coef: float = 0.01
    tie_embeddings: bool = True

    @classmethod
    def from_dict(cls, values: dict[str, Any]) -> "ModelConfig":
        unknown = set(values) - set(cls.__dataclass_fields__)
        if unknown:
            raise ValueError(f"Unknown config keys: {', '.join(sorted(unknown))}")
        config = cls(**values)
        config.validate()
        return config

    def validate(self) -> None:
        if self.vocab_size < 3 or self.max_seq_len < 2:
            raise ValueError("vocab_size must be >= 3 and max_seq_len >= 2")
        if self.hidden_size <= 0 or self.num_layers <= 0:
            raise ValueError("hidden_size and num_layers must be positive")
        if self.num_heads <= 0 or self.hidden_size % self.num_heads:
            raise ValueError("hidden_size must be divisible by num_heads")
        if self.num_experts < 2 or not 1 <= self.top_k <= self.num_experts:
            raise ValueError("Invalid expert count or top_k")
        if self.expert_hidden_size <= 0 or not 0 <= self.dropout < 1:
            raise ValueError("Invalid expert_hidden_size or dropout")
        if self.router_aux_loss_coef < 0:
            raise ValueError("router_aux_loss_coef cannot be negative")

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


class RMSNorm(nn.Module):
    def __init__(self, width: int, eps: float = 1e-6) -> None:
        super().__init__()
        self.weight = nn.Parameter(torch.ones(width))
        self.eps = eps

    def forward(self, x: Tensor) -> Tensor:
        scale = torch.rsqrt(x.float().pow(2).mean(-1, keepdim=True) + self.eps)
        return x * scale.to(x.dtype) * self.weight


class CausalAttention(nn.Module):
    def __init__(self, config: ModelConfig) -> None:
        super().__init__()
        self.heads = config.num_heads
        self.head_dim = config.hidden_size // config.num_heads
        self.dropout = config.dropout
        self.qkv = nn.Linear(config.hidden_size, 3 * config.hidden_size, bias=False)
        self.output = nn.Linear(config.hidden_size, config.hidden_size, bias=False)

    def forward(self, x: Tensor) -> Tensor:
        batch, length, width = x.shape
        q, k, v = self.qkv(x).view(
            batch, length, 3, self.heads, self.head_dim
        ).unbind(2)
        q, k, v = (part.transpose(1, 2) for part in (q, k, v))
        y = F.scaled_dot_product_attention(
            q, k, v, is_causal=True,
            dropout_p=self.dropout if self.training else 0.0,
        )
        return self.output(y.transpose(1, 2).contiguous().view(batch, length, width))


class SwiGLUExpert(nn.Module):
    def __init__(self, width: int, inner: int) -> None:
        super().__init__()
        self.gate = nn.Linear(width, inner, bias=False)
        self.up = nn.Linear(width, inner, bias=False)
        self.down = nn.Linear(inner, width, bias=False)

    def forward(self, x: Tensor) -> Tensor:
        return self.down(F.silu(self.gate(x)) * self.up(x))


class SparseMoE(nn.Module):
    def __init__(self, config: ModelConfig) -> None:
        super().__init__()
        self.count = config.num_experts
        self.top_k = config.top_k
        self.norm = RMSNorm(config.hidden_size)
        self.router = nn.Linear(config.hidden_size, self.count, bias=False)
        self.experts = nn.ModuleList(
            SwiGLUExpert(config.hidden_size, config.expert_hidden_size)
            for _ in range(self.count)
        )

    def forward(self, x: Tensor) -> tuple[Tensor, Tensor]:
        batch, length, width = x.shape
        flat = self.norm(x).reshape(-1, width)
        probs = F.softmax(self.router(flat).float(), dim=-1)
        weights, indices = torch.topk(probs, self.top_k, dim=-1)
        weights = weights / weights.sum(-1, keepdim=True).clamp_min(1e-9)
        result = torch.zeros_like(flat)
        for expert_id, expert in enumerate(self.experts):
            rows, slots = torch.where(indices == expert_id)
            if rows.numel() == 0:
                continue
            values = expert(flat.index_select(0, rows))
            scale = weights[rows, slots].to(values.dtype).unsqueeze(-1)
            result.index_add_(0, rows, values * scale)
        importance = probs.mean(0)
        frequency = F.one_hot(indices, self.count).float().sum(1).mean(0) / self.top_k
        balance_loss = self.count * torch.sum(importance * frequency)
        return result.view(batch, length, width), balance_loss


class DecoderBlock(nn.Module):
    def __init__(self, config: ModelConfig) -> None:
        super().__init__()
        self.attn_norm = RMSNorm(config.hidden_size)
        self.attention = CausalAttention(config)
        self.moe = SparseMoE(config)
        self.dropout = nn.Dropout(config.dropout)

    def forward(self, x: Tensor) -> tuple[Tensor, Tensor]:
        x = x + self.dropout(self.attention(self.attn_norm(x)))
        values, aux_loss = self.moe(x)
        return x + self.dropout(values), aux_loss


class HybirdMoEForCausalLM(nn.Module):
    def __init__(self, config: ModelConfig) -> None:
        super().__init__()
        config.validate()
        self.config = config
        self.token_embeddings = nn.Embedding(config.vocab_size, config.hidden_size)
        self.position_embeddings = nn.Embedding(config.max_seq_len, config.hidden_size)
        self.layers = nn.ModuleList(DecoderBlock(config) for _ in range(config.num_layers))
        self.final_norm = RMSNorm(config.hidden_size)
        self.lm_head = nn.Linear(config.hidden_size, config.vocab_size, bias=False)
        if config.tie_embeddings:
            self.lm_head.weight = self.token_embeddings.weight
        self.apply(self._init_weights)

    @staticmethod
    def _init_weights(module: nn.Module) -> None:
        if isinstance(module, (nn.Linear, nn.Embedding)):
            nn.init.normal_(module.weight, mean=0.0, std=0.02)

    def forward(self, input_ids: Tensor) -> tuple[Tensor, Tensor]:
        if input_ids.ndim != 2:
            raise ValueError("input_ids must have shape [batch, sequence]")
        _, length = input_ids.shape
        if length > self.config.max_seq_len:
            raise ValueError(f"Sequence exceeds max_seq_len={self.config.max_seq_len}")
        positions = torch.arange(length, device=input_ids.device).unsqueeze(0)
        x = self.token_embeddings(input_ids) + self.position_embeddings(positions)
        aux_losses = []
        for layer in self.layers:
            x, aux = layer(x)
            aux_losses.append(aux)
        return self.lm_head(self.final_norm(x)), torch.stack(aux_losses).mean()

    @torch.inference_mode()
    def generate(
        self, input_ids: Tensor, max_new_tokens: int = 64,
        temperature: float = 1.0, top_k: int | None = 40,
    ) -> Tensor:
        if temperature <= 0:
            raise ValueError("temperature must be greater than zero")
        previous_mode = self.training
        self.eval()
        try:
            for _ in range(max_new_tokens):
                context = input_ids[:, -self.config.max_seq_len:]
                logits, _ = self(context)
                logits = logits[:, -1] / temperature
                if top_k is not None:
                    k = max(1, min(int(top_k), logits.size(-1)))
                    cutoff = torch.topk(logits, k, dim=-1).values[:, -1, None]
                    logits = logits.masked_fill(logits < cutoff, float("-inf"))
                next_token = torch.multinomial(F.softmax(logits, -1), 1)
                input_ids = torch.cat((input_ids, next_token), dim=1)
            return input_ids
        finally:
            self.train(previous_mode)
