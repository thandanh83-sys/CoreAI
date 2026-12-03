#!/usr/bin/env python3
"""OpenMind VLM: native ViT image encoder + OM-0 causal language decoder."""
from __future__ import annotations
from dataclasses import asdict, dataclass
if __package__:
    from .om0_model import ByteTokenizer, ModelConfig, RMSNorm, TransformerBlock, torch, nn, F
else:
    from om0_model import ByteTokenizer, ModelConfig, RMSNorm, TransformerBlock, torch, nn, F

VLM_CHECKPOINT_SCHEMA_VERSION = 1
VLM_MODEL_ID = "openmind-vlm-0.1"

@dataclass(frozen=True)
class VLMConfig:
    decoder: ModelConfig = ModelConfig(max_seq_len=512, d_model=128, n_layers=4, n_heads=4,
                                       n_kv_heads=2, position_embedding_type="rotary")
    image_size: int = 224
    patch_size: int = 16
    vision_width: int = 128
    vision_layers: int = 4
    vision_heads: int = 4

    @property
    def visual_token_count(self):
        return (self.image_size // self.patch_size) ** 2

    def validate(self):
        self.decoder.validate()
        values = (self.image_size, self.patch_size, self.vision_width,
                  self.vision_layers, self.vision_heads)
        if any(isinstance(x, bool) or not isinstance(x, int) or x < 1 for x in values):
            raise ValueError("VLM dimensions must be positive integers")
        if self.image_size % self.patch_size:
            raise ValueError("image_size must be divisible by patch_size")
        if self.vision_width < 16 or self.vision_width % self.vision_heads:
            raise ValueError("vision_width must be >= 16 and divisible by vision_heads")
        if self.decoder.max_seq_len <= self.visual_token_count:
            raise ValueError("decoder context must exceed the number of visual tokens")
        return self

    def to_dict(self):
        return {"decoder": asdict(self.decoder), "image_size": self.image_size,
                "patch_size": self.patch_size, "vision_width": self.vision_width,
                "vision_layers": self.vision_layers, "vision_heads": self.vision_heads}

    @classmethod
    def from_dict(cls, value):
        if not isinstance(value, dict) or not isinstance(value.get("decoder"), dict):
            raise ValueError("invalid VLM model configuration")
        return cls(decoder=ModelConfig(**value["decoder"]),
                   image_size=value.get("image_size", 224), patch_size=value.get("patch_size", 16),
                   vision_width=value.get("vision_width", 128),
                   vision_layers=value.get("vision_layers", 4),
                   vision_heads=value.get("vision_heads", 4)).validate()

def _media_frozen_error():
    error = RuntimeError("Image understanding and generation are frozen in the current OpenMind text-only runtime.")
    error.code = "MEDIA_CAPABILITIES_FROZEN"
    return error


if torch is not None:
    class VisionPatchEncoder(nn.Module):
        """Small Vision Transformer: RGB pixels -> contextualized patch tokens."""
        def __init__(self, config):
            raise _media_frozen_error()
            super().__init__()
            count = config.visual_token_count
            self.image_size = config.image_size
            self.patch_embed = nn.Conv2d(3, config.vision_width, config.patch_size,
                                         stride=config.patch_size)
            self.position_embedding = nn.Parameter(torch.zeros(1, count, config.vision_width))
            layer = nn.TransformerEncoderLayer(
                d_model=config.vision_width, nhead=config.vision_heads,
                dim_feedforward=4 * config.vision_width, dropout=config.decoder.dropout,
                activation="gelu", batch_first=True, norm_first=True)
            self.encoder = nn.TransformerEncoder(layer, config.vision_layers,
                                                 enable_nested_tensor=False)
            self.norm = nn.LayerNorm(config.vision_width)
            nn.init.trunc_normal_(self.position_embedding, std=0.02)

        def forward(self, pixel_values):
            if pixel_values.ndim != 4 or pixel_values.shape[1] != 3:
                raise ValueError("pixel_values must have shape [batch, 3, height, width]")
            if tuple(pixel_values.shape[-2:]) != (self.image_size, self.image_size):
                raise ValueError("pixel_values must match the configured image size")
            if not torch.is_floating_point(pixel_values) or not torch.isfinite(pixel_values).all():
                raise ValueError("pixel_values must contain finite floating-point values")
            patches = self.patch_embed(pixel_values).flatten(2).transpose(1, 2)
            return self.norm(self.encoder(patches + self.position_embedding))

    class OpenMindVLM(nn.Module):
        """Trainable image-conditioned language model; no external weights are loaded."""
        def __init__(self, config=None):
            raise _media_frozen_error()
            super().__init__()
            self.config = (config or VLMConfig()).validate()
            decoder = self.config.decoder
            self.vision_encoder = VisionPatchEncoder(self.config)
            self.vision_projection = nn.Linear(self.config.vision_width, decoder.d_model, bias=False)
            self.image_type_embedding = nn.Parameter(torch.zeros(1, 1, decoder.d_model))
            self.text_type_embedding = nn.Parameter(torch.zeros(1, 1, decoder.d_model))
            self.token_embedding = nn.Embedding(decoder.vocab_size, decoder.d_model)
            self.position_embedding = (nn.Embedding(decoder.max_seq_len, decoder.d_model)
                                        if decoder.position_embedding_type == "learned" else None)
            self.input_dropout = nn.Dropout(decoder.dropout)
            self.blocks = nn.ModuleList(TransformerBlock(decoder) for _ in range(decoder.n_layers))
            self.final_norm = RMSNorm(decoder.d_model, decoder.rms_norm_eps)
            self.lm_head = nn.Linear(decoder.d_model, decoder.vocab_size, bias=False)
            self.lm_head.weight = self.token_embedding.weight
            nn.init.normal_(self.image_type_embedding, std=0.02)
            nn.init.normal_(self.text_type_embedding, std=0.02)
            self.apply(self._initialize_linear)

        @staticmethod
        def _initialize_linear(module):
            if isinstance(module, nn.Linear):
                nn.init.normal_(module.weight, mean=0.0, std=0.02)
                if module.bias is not None:
                    nn.init.zeros_(module.bias)

        def encode_images(self, pixel_values):
            return self.vision_projection(self.vision_encoder(pixel_values)) + self.image_type_embedding

        def forward(self, pixel_values, input_ids, targets=None):
            if input_ids.ndim != 2 or input_ids.shape[1] < 1:
                raise ValueError("input_ids must have shape [batch, sequence]")
            visual = self.encode_images(pixel_values)
            if visual.shape[0] != input_ids.shape[0]:
                raise ValueError("image and text batch sizes must match")
            text = self.token_embedding(input_ids) + self.text_type_embedding
            hidden = torch.cat((visual, text), dim=1)
            if hidden.shape[1] > self.config.decoder.max_seq_len:
                raise ValueError("combined visual and text sequence exceeds decoder context")
            if self.position_embedding is not None:
                positions = torch.arange(hidden.shape[1], device=hidden.device)
                hidden = hidden + self.position_embedding(positions)[None, :, :]
            hidden = self.input_dropout(hidden)
            for block in self.blocks:
                hidden = block(hidden)
            logits = self.lm_head(self.final_norm(hidden[:, visual.shape[1]:, :]))
            loss = None
            if targets is not None:
                if targets.shape != input_ids.shape:
                    raise ValueError("targets must match input_ids shape")
                loss = F.cross_entropy(logits.reshape(-1, logits.size(-1)),
                                       targets.reshape(-1), ignore_index=ByteTokenizer.PAD_ID)
            return logits, loss

        @torch.no_grad()
        def generate(self, pixel_values, input_ids, *, max_new_tokens=100, temperature=0.8,
                     top_k=40, eos_token_id=ByteTokenizer.EOS_ID, constrain_utf8=True):
            if max_new_tokens < 0 or temperature < 0 or top_k < 0:
                raise ValueError("generation limits and sampling parameters cannot be negative")
            generated = input_ids
            text_limit = self.config.decoder.max_seq_len - self.config.visual_token_count
            generated = generated[:, -text_limit:]
            for _ in range(max_new_tokens):
                context = generated[:, -text_limit:]
                logits, _ = self(pixel_values, context)
                next_logits = logits[:, -1, :]
                if constrain_utf8:
                    allowed = torch.zeros_like(next_logits, dtype=torch.bool)
                    for row in range(generated.size(0)):
                        ids = ByteTokenizer.allowed_next_token_ids(generated[row].tolist(),
                                                                    eos_token_id=eos_token_id)
                        allowed[row, ids] = True
                    next_logits = next_logits.masked_fill(~allowed, float("-inf"))
                if temperature == 0:
                    next_token = torch.argmax(next_logits, dim=-1, keepdim=True)
                else:
                    next_logits = next_logits / temperature
                    if top_k:
                        k = min(top_k, next_logits.size(-1))
                        threshold = torch.topk(next_logits, k, dim=-1).values[:, -1, None]
                        next_logits = next_logits.masked_fill(next_logits < threshold, float("-inf"))
                    next_token = torch.multinomial(torch.softmax(next_logits, dim=-1), 1)
                generated = torch.cat((generated, next_token), dim=1)
                if eos_token_id is not None and torch.all(next_token == eos_token_id):
                    break
            if constrain_utf8:
                for row in range(generated.size(0)):
                    safe = ByteTokenizer.complete_prefix_length(generated[row].tolist())
                    if safe < generated.size(1):
                        generated[row, safe:] = ByteTokenizer.PAD_ID
            return generated
else:
    class VisionPatchEncoder:
        def __init__(self, *args, **kwargs):
            raise _media_frozen_error()
    class OpenMindVLM:
        def __init__(self, *args, **kwargs):
            raise RuntimeError("PyTorch is required for OpenMind VLM")
