import torch

from core.model import HybirdMoEForCausalLM, ModelConfig


def tiny_config():
    return ModelConfig(
        vocab_size=258, max_seq_len=16, hidden_size=32, num_layers=2,
        num_heads=4, num_experts=4, top_k=2, expert_hidden_size=64,
    )


def test_forward_shape_and_gradients():
    model = HybirdMoEForCausalLM(tiny_config())
    tokens = torch.randint(0, 258, (2, 8))
    logits, aux_loss = model(tokens)
    assert logits.shape == (2, 8, 258)
    assert aux_loss.ndim == 0
    (logits.float().mean() + aux_loss).backward()
    assert model.layers[0].moe.router.weight.grad is not None


def test_future_tokens_do_not_change_past_logits():
    model = HybirdMoEForCausalLM(tiny_config()).eval()
    first = torch.tensor([[1, 2, 3, 4]])
    changed = torch.tensor([[1, 2, 3, 99]])
    with torch.inference_mode():
        logits_a, _ = model(first)
        logits_b, _ = model(changed)
    torch.testing.assert_close(logits_a[:, :3], logits_b[:, :3])
