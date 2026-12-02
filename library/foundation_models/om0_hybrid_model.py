#!/usr/bin/env python3
"""Experimental OM-0 Hybrid Transformer with latent KV attention and sparse MoE.

This is an additive architecture experiment. It does not change the existing
OM-0 checkpoint format, tokenizer, trainer, or default runtime model.
"""
from __future__ import annotations

import math
from dataclasses import asdict, dataclass
from typing import Optional

try:
    import torch
    from torch import nn
    from torch.nn import functional as F
except ImportError:  # Keep repository metadata/import tooling usable without PyTorch.
    torch = None
    nn = None
    F = None


HYBRID_MODEL_ID = "openmind-om0-hybrid-moe"
HYBRID_MODEL_VERSION = 1


@dataclass(frozen=True)
class HybridConfig:
    vocab_size: int = 259
    d_model: int = 128
    n_layers: int = 4
    n_heads: int = 4
    kv_lora_rank: int = 64
    n_shared_experts: int = 1
    n_routed_experts: int = 4
    top_k_experts: int = 2
    expert_dim: int = 256
    max_seq_len: int = 256
    dropout: float = 0.05
    rope_theta: float = 10000.0
    rms_norm_eps: float = 1e-6
    dense_first_layer: bool = True
    aux_loss_weight: float = 0.01
    router_z_loss_weight: float = 0.001

    def validate(self) -> "HybridConfig":
        if self.vocab_size < 4:
            raise ValueError("vocab_size must be at least 4")
        if self.d_model < 16 or self.n_layers < 1:
            raise ValueError("d_model must be >= 16 and n_layers must be >= 1")
        if self.n_heads < 1 or self.d_model % self.n_heads:
            raise ValueError("d_model must be divisible by n_heads")
        if (self.d_model // self.n_heads) % 2:
            raise ValueError("attention head dimension must be even for RoPE")
        if self.kv_lora_rank < 1 or self.expert_dim < 1:
            raise ValueError("kv_lora_rank and expert_dim must be positive")
        if self.n_shared_experts < 0 or self.n_routed_experts < 1:
            raise ValueError("shared experts cannot be negative and routed experts must be >= 1")
        if not 1 <= self.top_k_experts <= self.n_routed_experts:
            raise ValueError("top_k_experts must be between 1 and n_routed_experts")
        if self.max_seq_len < 2:
            raise ValueError("max_seq_len must be >= 2")
        if not math.isfinite(self.dropout) or not 0.0 <= self.dropout < 1.0:
            raise ValueError("dropout must be in [0, 1)")
        if not math.isfinite(self.rope_theta) or self.rope_theta <= 0:
            raise ValueError("rope_theta must be finite and positive")
        if not math.isfinite(self.rms_norm_eps) or self.rms_norm_eps <= 0:
            raise ValueError("rms_norm_eps must be finite and positive")
        if not math.isfinite(self.aux_loss_weight) or self.aux_loss_weight < 0:
            raise ValueError("aux_loss_weight must be finite and non-negative")
        if not math.isfinite(self.router_z_loss_weight) or self.router_z_loss_weight < 0:
            raise ValueError("router_z_loss_weight must be finite and non-negative")
        return self

    def to_dict(self) -> dict:
        return asdict(self)


if nn is not None:
    class RMSNorm(nn.Module):
        def __init__(self, dim: int, eps: float = 1e-6):
            super().__init__()
            self.eps = eps
            self.weight = nn.Parameter(torch.ones(dim))

        def forward(self, x: torch.Tensor) -> torch.Tensor:
            normalized = x * torch.rsqrt(x.float().pow(2).mean(-1, keepdim=True) + self.eps)
            return normalized.to(dtype=x.dtype) * self.weight


    def precompute_rope(head_dim: int, max_seq_len: int, theta: float, device=None):
        """Return real-valued cosine/sine tables with shape [sequence, head_dim/2]."""
        inv_freq = 1.0 / (
            theta ** (torch.arange(0, head_dim, 2, device=device, dtype=torch.float32) / head_dim)
        )
        positions = torch.arange(max_seq_len, device=device, dtype=torch.float32)
        angles = torch.outer(positions, inv_freq)
        return angles.cos(), angles.sin()


    def _apply_rope(x: torch.Tensor, cos: torch.Tensor, sin: torch.Tensor) -> torch.Tensor:
        # x: [batch, sequence, heads, head_dim]
        cos = cos[:x.size(1)].to(device=x.device, dtype=x.dtype)[None, :, None, :]
        sin = sin[:x.size(1)].to(device=x.device, dtype=x.dtype)[None, :, None, :]
        even = x[..., 0::2]
        odd = x[..., 1::2]
        rotated = torch.stack((even * cos - odd * sin, even * sin + odd * cos), dim=-1)
        return rotated.flatten(-2)


    class MultiHeadLatentAttention(nn.Module):
        """MLA-inspired low-rank KV factorization; no inference KV cache yet."""
        def __init__(self, config: HybridConfig):
            super().__init__()
            self.n_heads = config.n_heads
            self.head_dim = config.d_model // config.n_heads
            self.wq = nn.Linear(config.d_model, config.d_model, bias=False)
            self.wkv_down = nn.Linear(config.d_model, config.kv_lora_rank, bias=False)
            self.kv_norm = RMSNorm(config.kv_lora_rank, config.rms_norm_eps)
            self.wk_up = nn.Linear(config.kv_lora_rank, config.d_model, bias=False)
            self.wv_up = nn.Linear(config.kv_lora_rank, config.d_model, bias=False)
            self.wo = nn.Linear(config.d_model, config.d_model, bias=False)
            self.dropout = config.dropout

        def forward(self, x: torch.Tensor, rope_cos: torch.Tensor, rope_sin: torch.Tensor):
            batch, sequence, width = x.shape
            q = self.wq(x).view(batch, sequence, self.n_heads, self.head_dim)
            latent_kv = self.kv_norm(self.wkv_down(x))
            k = self.wk_up(latent_kv).view(batch, sequence, self.n_heads, self.head_dim)
            v = self.wv_up(latent_kv).view(batch, sequence, self.n_heads, self.head_dim)

            q = _apply_rope(q, rope_cos, rope_sin).transpose(1, 2)
            k = _apply_rope(k, rope_cos, rope_sin).transpose(1, 2)
            v = v.transpose(1, 2)
            attended = F.scaled_dot_product_attention(
                q, k, v, dropout_p=self.dropout if self.training else 0.0, is_causal=True
            )
            attended = attended.transpose(1, 2).contiguous().view(batch, sequence, width)
            return self.wo(attended)


    class SwiGLUExpert(nn.Module):
        def __init__(self, d_model: int, hidden_dim: int):
            super().__init__()
            self.w_gate = nn.Linear(d_model, hidden_dim, bias=False)
            self.w_up = nn.Linear(d_model, hidden_dim, bias=False)
            self.w_down = nn.Linear(hidden_dim, d_model, bias=False)

        def forward(self, x: torch.Tensor) -> torch.Tensor:
            return self.w_down(F.silu(self.w_gate(x)) * self.w_up(x))


    class DeepSeekStyleMoE(nn.Module):
        """Shared + top-k routed experts with load-balancing and router z-loss."""
        def __init__(self, config: HybridConfig):
            super().__init__()
            self.n_routed = config.n_routed_experts
            self.top_k = config.top_k_experts
            self.aux_loss_weight = config.aux_loss_weight
            self.router_z_loss_weight = config.router_z_loss_weight
            self.shared_experts = nn.ModuleList([
                SwiGLUExpert(config.d_model, config.expert_dim)
                for _ in range(config.n_shared_experts)
            ])
            self.routed_experts = nn.ModuleList([
                SwiGLUExpert(config.d_model, config.expert_dim)
                for _ in range(config.n_routed_experts)
            ])
            self.router = nn.Linear(config.d_model, config.n_routed_experts, bias=False)

        def forward(self, x: torch.Tensor):
            batch, sequence, width = x.shape
            flat = x.reshape(-1, width)
            shared = torch.zeros_like(flat)
            for expert in self.shared_experts:
                shared = shared + expert(flat)

            router_logits = self.router(flat).float()
            router_probs = torch.softmax(router_logits, dim=-1)
            topk_probs, topk_indices = torch.topk(router_probs, self.top_k, dim=-1)
            topk_weights = topk_probs / topk_probs.sum(dim=-1, keepdim=True).clamp_min(1e-9)

            routed = torch.zeros_like(flat)
            for expert_id, expert in enumerate(self.routed_experts):
                assignments = (topk_indices == expert_id).nonzero(as_tuple=False)
                if assignments.numel() == 0:
                    continue
                token_indices = assignments[:, 0]
                slot_indices = assignments[:, 1]
                expert_output = expert(flat.index_select(0, token_indices))
                weighted = expert_output * topk_weights[token_indices, slot_indices].unsqueeze(-1).to(expert_output.dtype)
                routed = routed.index_add(0, token_indices, weighted)

            assignment_fraction = F.one_hot(topk_indices, num_classes=self.n_routed).float().mean(dim=(0, 1))
            importance_fraction = router_probs.mean(dim=0)
            load_balance_loss = self.n_routed * torch.sum(assignment_fraction * importance_fraction)
            router_z_loss = torch.logsumexp(router_logits, dim=-1).pow(2).mean()
            auxiliary_loss = (
                self.aux_loss_weight * load_balance_loss
                + self.router_z_loss_weight * router_z_loss
            )
            return (shared + routed).view(batch, sequence, width), auxiliary_loss


    class TransformerBlock(nn.Module):
        def __init__(self, config: HybridConfig, *, use_moe: bool):
            super().__init__()
            self.attn_norm = RMSNorm(config.d_model, config.rms_norm_eps)
            self.attention = MultiHeadLatentAttention(config)
            self.ffn_norm = RMSNorm(config.d_model, config.rms_norm_eps)
            self.ffn = (
                DeepSeekStyleMoE(config)
                if use_moe
                else SwiGLUExpert(config.d_model, config.expert_dim)
            )

        def forward(self, x: torch.Tensor, rope_cos: torch.Tensor, rope_sin: torch.Tensor):
            x = x + self.attention(self.attn_norm(x), rope_cos, rope_sin)
            ffn_output = self.ffn(self.ffn_norm(x))
            if isinstance(ffn_output, tuple):
                ffn_output, auxiliary_loss = ffn_output
            else:
                auxiliary_loss = x.new_zeros(())
            return x + ffn_output, auxiliary_loss


    class HybridTransformerLM(nn.Module):
        """Decoder-only language model with an optional dense first FFN layer."""
        def __init__(self, config: Optional[HybridConfig] = None):
            super().__init__()
            self.config = (config or HybridConfig()).validate()
            cfg = self.config
            self.token_embedding = nn.Embedding(cfg.vocab_size, cfg.d_model)
            self.layers = nn.ModuleList([
                TransformerBlock(cfg, use_moe=not (cfg.dense_first_layer and index == 0))
                for index in range(cfg.n_layers)
            ])
            self.final_norm = RMSNorm(cfg.d_model, cfg.rms_norm_eps)
            self.lm_head = nn.Linear(cfg.d_model, cfg.vocab_size, bias=False)
            self.lm_head.weight = self.token_embedding.weight
            cos, sin = precompute_rope(
                cfg.d_model // cfg.n_heads, cfg.max_seq_len, cfg.rope_theta
            )
            self.register_buffer("rope_cos", cos, persistent=False)
            self.register_buffer("rope_sin", sin, persistent=False)

        def forward(self, input_ids: torch.Tensor, targets: Optional[torch.Tensor] = None):
            if input_ids.ndim != 2:
                raise ValueError("input_ids must have shape [batch, sequence]")
            if input_ids.size(1) > self.config.max_seq_len:
                raise ValueError("input sequence exceeds max_seq_len")
            if input_ids.dtype != torch.long:
                raise TypeError("input_ids must use torch.long token IDs")
            if input_ids.numel() and (
                int(input_ids.min()) < 0 or int(input_ids.max()) >= self.config.vocab_size
            ):
                raise ValueError("input_ids contain a token outside vocab_size")

            x = self.token_embedding(input_ids)
            auxiliary_losses = []
            for layer in self.layers:
                x, auxiliary = layer(x, self.rope_cos, self.rope_sin)
                auxiliary_losses.append(auxiliary)
            logits = self.lm_head(self.final_norm(x))

            loss = None
            if targets is not None:
                if targets.shape != input_ids.shape:
                    raise ValueError("targets must have the same shape as input_ids")
                if targets.dtype != torch.long:
                    raise TypeError("targets must use torch.long token IDs")
                if targets.numel() and (
                    int(targets.min()) < 0 or int(targets.max()) >= self.config.vocab_size
                ):
                    raise ValueError("targets contain a token outside vocab_size")
                language_loss = F.cross_entropy(
                    logits.reshape(-1, self.config.vocab_size), targets.reshape(-1)
                )
                auxiliary_loss = torch.stack(auxiliary_losses).mean()
                loss = language_loss + auxiliary_loss
            return logits, loss

        @torch.no_grad()
        def generate(
            self,
            input_ids: torch.Tensor,
            max_new_tokens: int = 64,
            *,
            temperature: float = 0.8,
            top_k: int = 0,
            eos_token_id: Optional[int] = 258,
        ) -> torch.Tensor:
            if max_new_tokens < 0:
                raise ValueError("max_new_tokens must be non-negative")
            if temperature < 0 or not math.isfinite(temperature):
                raise ValueError("temperature must be finite and non-negative")
            if top_k < 0:
                raise ValueError("top_k must be non-negative")
            if eos_token_id is not None and not 0 <= eos_token_id < self.config.vocab_size:
                raise ValueError("eos_token_id is outside vocab_size")

            was_training = self.training
            self.eval()
            generated = input_ids
            try:
                for _ in range(max_new_tokens):
                    context = generated[:, -self.config.max_seq_len:]
                    logits, _ = self(context)
                    next_logits = logits[:, -1, :]
                    if temperature == 0:
                        next_token = torch.argmax(next_logits, dim=-1, keepdim=True)
                    else:
                        next_logits = next_logits / temperature
                        if 0 < top_k < next_logits.size(-1):
                            threshold = torch.topk(next_logits, top_k, dim=-1).values[:, -1, None]
                            next_logits = next_logits.masked_fill(next_logits < threshold, float("-inf"))
                        next_token = torch.multinomial(torch.softmax(next_logits, dim=-1), num_samples=1)
                    generated = torch.cat((generated, next_token), dim=1)
                    if eos_token_id is not None and torch.all(next_token == eos_token_id):
                        break
                return generated
            finally:
                self.train(was_training)

        def parameter_count(self) -> int:
            return sum(parameter.numel() for parameter in self.parameters())

else:
    class HybridTransformerLM:
        def __init__(self, config: Optional[HybridConfig] = None):
            raise RuntimeError("PyTorch is required for the OM-0 Hybrid model")


__all__ = [
    "HYBRID_MODEL_ID",
    "HYBRID_MODEL_VERSION",
    "HybridConfig",
    "HybridTransformerLM",
]
