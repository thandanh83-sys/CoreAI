#!/usr/bin/env python3
"""OpenMind Hybrid MoE decoder. Separate model identity; never loads OM-0 checkpoints."""
from __future__ import annotations
import math
from dataclasses import asdict, dataclass
try:
    import torch
    from torch import nn
    from torch.nn import functional as F
except ImportError:
    torch = nn = F = None

HYBRID_MODEL_ID = "openmind-hybrid-moe"
HYBRID_CHECKPOINT_SCHEMA = 1
HYBRID_TOKENIZER_ID = "openmind-byte-v1"

@dataclass(frozen=True)
class HybridConfig:
    vocab_size: int = 259
    max_seq_len: int = 256
    d_model: int = 128
    n_layers: int = 4
    n_heads: int = 4
    kv_lora_rank: int = 32
    n_shared_experts: int = 1
    n_routed_experts: int = 4
    top_k_experts: int = 2
    expert_dim: int = 256
    dropout: float = 0.05
    aux_loss_coefficient: float = 0.01
    rope_theta: float = 10000.0

    def validate(self):
        if self.vocab_size != 259: raise ValueError("Hybrid MoE requires the OpenMind byte tokenizer vocabulary (259)")
        if self.max_seq_len < 8 or self.d_model < 16: raise ValueError("max_seq_len >= 8 and d_model >= 16 required")
        if self.n_layers < 1 or self.n_heads < 1 or self.d_model % self.n_heads: raise ValueError("invalid layer/head dimensions")
        if (self.d_model // self.n_heads) % 2: raise ValueError("RoPE requires an even head dimension")
        if self.kv_lora_rank < 1 or self.expert_dim < 1: raise ValueError("latent and expert dimensions must be positive")
        if self.n_shared_experts < 0 or self.n_routed_experts < 2: raise ValueError("invalid expert counts")
        if not 1 <= self.top_k_experts <= self.n_routed_experts: raise ValueError("top_k must be within routed expert count")
        if not 0 <= self.dropout < 1 or self.aux_loss_coefficient < 0 or self.rope_theta <= 0: raise ValueError("invalid training hyperparameters")
        return self

if torch is not None:
    class RMSNorm(nn.Module):
        def __init__(self, dim, eps=1e-6):
            super().__init__(); self.weight=nn.Parameter(torch.ones(dim)); self.eps=eps
        def forward(self, x):
            return x * torch.rsqrt(x.float().pow(2).mean(-1, keepdim=True)+self.eps).to(x.dtype) * self.weight

    class LatentCausalAttention(nn.Module):
        """MLA-inspired low-rank KV projection; expands K/V for attention (no latent KV cache yet)."""
        def __init__(self, cfg):
            super().__init__()
            self.heads=cfg.n_heads; self.head_dim=cfg.d_model//cfg.n_heads; self.theta=cfg.rope_theta
            self.wq=nn.Linear(cfg.d_model,cfg.d_model,bias=False)
            self.kv_down=nn.Linear(cfg.d_model,cfg.kv_lora_rank,bias=False)
            self.kv_norm=RMSNorm(cfg.kv_lora_rank)
            self.wk=nn.Linear(cfg.kv_lora_rank,cfg.d_model,bias=False)
            self.wv=nn.Linear(cfg.kv_lora_rank,cfg.d_model,bias=False)
            self.wo=nn.Linear(cfg.d_model,cfg.d_model,bias=False)
            self.dropout=nn.Dropout(cfg.dropout)
        def _rope(self, x):
            # x: B,H,T,D; rotate adjacent pairs using fp32 phases.
            t=x.size(-2); half=self.head_dim//2
            inv=self.theta ** (-torch.arange(0,self.head_dim,2,device=x.device,dtype=torch.float32)/self.head_dim)
            phase=torch.outer(torch.arange(t,device=x.device,dtype=torch.float32),inv)
            c=phase.cos()[None,None,:,:].to(x.dtype); s=phase.sin()[None,None,:,:].to(x.dtype)
            pair=x.float().reshape(*x.shape[:-1],half,2)
            a,b=pair[...,0],pair[...,1]
            out=torch.stack((a*c.float()-b*s.float(),a*s.float()+b*c.float()),dim=-1)
            return out.flatten(-2).to(x.dtype)
        def forward(self,x):
            b,t,c=x.shape
            q=self.wq(x).view(b,t,self.heads,self.head_dim).transpose(1,2)
            latent=self.kv_norm(self.kv_down(x))
            k=self.wk(latent).view(b,t,self.heads,self.head_dim).transpose(1,2)
            v=self.wv(latent).view(b,t,self.heads,self.head_dim).transpose(1,2)
            q,k=self._rope(q),self._rope(k)
            y=F.scaled_dot_product_attention(q,k,v,is_causal=True,dropout_p=self.dropout.p if self.training else 0.0)
            return self.wo(y.transpose(1,2).contiguous().view(b,t,c))

    class SwiGLUExpert(nn.Module):
        def __init__(self, width, hidden, dropout):
            super().__init__()
            self.gate=nn.Linear(width,hidden,bias=False); self.up=nn.Linear(width,hidden,bias=False)
            self.down=nn.Linear(hidden,width,bias=False); self.dropout=nn.Dropout(dropout)
        def forward(self,x): return self.dropout(self.down(F.silu(self.gate(x))*self.up(x)))

    class RoutedMoE(nn.Module):
        def __init__(self,cfg):
            super().__init__(); self.top_k=cfg.top_k_experts; self.n_routed=cfg.n_routed_experts
            self.shared=nn.ModuleList(SwiGLUExpert(cfg.d_model,cfg.expert_dim,cfg.dropout) for _ in range(cfg.n_shared_experts))
            self.routed=nn.ModuleList(SwiGLUExpert(cfg.d_model,cfg.expert_dim,cfg.dropout) for _ in range(cfg.n_routed_experts))
            self.router=nn.Linear(cfg.d_model,cfg.n_routed_experts,bias=False)
            self.aux_coefficient=cfg.aux_loss_coefficient
        def forward(self,x):
            shape=x.shape; flat=x.reshape(-1,shape[-1])
            shared=sum((expert(flat) for expert in self.shared),torch.zeros_like(flat))
            probs=F.softmax(self.router(flat).float(),dim=-1).to(flat.dtype)
            weights,indices=torch.topk(probs,self.top_k,dim=-1); weights=weights/(weights.sum(-1,keepdim=True)+1e-9)
            routed=torch.zeros_like(flat)
            counts=F.one_hot(indices,num_classes=self.n_routed).float().sum(dim=(0,1))
            importance=probs.float().mean(dim=0)
            load=counts/(flat.shape[0]*self.top_k)
            aux=self.n_routed*torch.sum(importance*load)
            for expert_id,expert in enumerate(self.routed):
                token_pos,slot_pos=torch.where(indices==expert_id)
                if token_pos.numel():
                    routed.index_add_(0,token_pos,expert(flat[token_pos])*weights[token_pos,slot_pos,None])
            return (shared+routed).view(shape), aux*self.aux_coefficient

    class HybridBlock(nn.Module):
        def __init__(self,cfg):
            super().__init__(); self.n1=RMSNorm(cfg.d_model); self.attn=LatentCausalAttention(cfg)
            self.n2=RMSNorm(cfg.d_model); self.moe=RoutedMoE(cfg)
        def forward(self,x):
            x=x+self.attn(self.n1(x)); y,aux=self.moe(self.n2(x)); return x+y,aux

    class HybridMoELanguageModel(nn.Module):
        def __init__(self,cfg=None):
            super().__init__(); self.config=(cfg or HybridConfig()).validate()
            c=self.config; self.embedding=nn.Embedding(c.vocab_size,c.d_model)
            self.blocks=nn.ModuleList(HybridBlock(c) for _ in range(c.n_layers))
            self.norm=RMSNorm(c.d_model); self.lm_head=nn.Linear(c.d_model,c.vocab_size,bias=False)
            self.lm_head.weight=self.embedding.weight
            self.apply(self._init)
        @staticmethod
        def _init(m):
            if isinstance(m,(nn.Linear,nn.Embedding)): nn.init.normal_(m.weight,mean=0.0,std=0.02)
        def forward(self,input_ids,targets=None):
            if input_ids.ndim!=2 or input_ids.size(1)<1 or input_ids.size(1)>self.config.max_seq_len: raise ValueError("invalid input_ids shape/context length")
            x=self.embedding(input_ids); aux=x.new_zeros(())
            for block in self.blocks:
                x,layer_aux=block(x); aux=aux+layer_aux
            logits=self.lm_head(self.norm(x)); loss=None
            if targets is not None:
                if targets.shape!=input_ids.shape: raise ValueError("targets must match input_ids")
                loss=F.cross_entropy(logits.reshape(-1,logits.size(-1)),targets.reshape(-1),ignore_index=256)+aux
            return logits,loss
        @torch.no_grad()
        def generate(self,input_ids,*,max_new_tokens=128,temperature=0.8,top_k=40,eos_token_id=258):
            if max_new_tokens<0 or temperature<0 or top_k<0: raise ValueError("invalid generation settings")
            self.eval(); result=input_ids
            for _ in range(max_new_tokens):
                logits,_=self(result[:,-self.config.max_seq_len:]); scores=logits[:,-1,:]
                if temperature==0: nxt=scores.argmax(-1,keepdim=True)
                else:
                    scores=scores/temperature
                    if top_k:
                        k=min(top_k,scores.size(-1)); threshold=scores.topk(k,dim=-1).values[:,-1,None]
                        scores=scores.masked_fill(scores<threshold,float("-inf"))
                    nxt=torch.multinomial(F.softmax(scores,dim=-1),1)
                result=torch.cat((result,nxt),dim=1)
                if torch.all(nxt==eos_token_id): break
            return result
        def parameter_count(self): return sum(p.numel() for p in self.parameters())
else:
    class HybridMoELanguageModel:
        def __init__(self,*_a,**_k): raise RuntimeError("PyTorch is required for Hybrid MoE")
