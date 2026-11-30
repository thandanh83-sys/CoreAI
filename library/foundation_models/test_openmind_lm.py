import unittest

from openmind_lm import ByteTokenizer, ModelConfig, OpenMindDecoderLM, torch


class ByteTokenizerTests(unittest.TestCase):
    def test_vietnamese_utf8_round_trip(self):
        tokenizer = ByteTokenizer()
        text = "OpenMind — xin chào, tiếng Việt 🇻🇳"
        tokens = tokenizer.encode(text)
        self.assertEqual(tokens[0], tokenizer.BOS_ID)
        self.assertEqual(tokens[-1], tokenizer.EOS_ID)
        self.assertEqual(tokenizer.decode(tokens), text)

    def test_special_tokens_and_raw_bytes(self):
        tokenizer = ByteTokenizer()
        self.assertEqual(tokenizer.encode("A", add_bos=False, add_eos=False), [65])
        self.assertEqual(tokenizer.decode([tokenizer.BOS_ID, 65, tokenizer.EOS_ID]), "A")

    def test_invalid_tokenizer_inputs_are_rejected(self):
        tokenizer = ByteTokenizer()
        with self.assertRaises(TypeError):
            tokenizer.encode(123)
        with self.assertRaises(TypeError):
            tokenizer.decode(["65"])


@unittest.skipIf(torch is None, "PyTorch is not installed in this test environment")
class OpenMindModelTests(unittest.TestCase):
    def setUp(self):
        self.config = ModelConfig(max_seq_len=16, d_model=32, n_layers=2, n_heads=4, dropout=0.0)
        self.model = OpenMindDecoderLM(self.config)
        self.model.eval()

    def test_forward_loss_and_backward_are_finite(self):
        input_ids = torch.randint(0, ByteTokenizer.VOCAB_SIZE, (2, 8))
        targets = torch.randint(0, ByteTokenizer.VOCAB_SIZE, (2, 8))
        _, loss = self.model(input_ids, targets)
        self.assertTrue(torch.isfinite(loss).item())
        loss.backward()
        self.assertIsNotNone(self.model.token_embedding.weight.grad)

    def test_future_tokens_do_not_change_prefix_logits(self):
        first = torch.tensor([[10, 11, 12, 13, 14, 15]])
        changed_future = torch.tensor([[10, 11, 12, 99, 98, 97]])
        first_logits, _ = self.model(first)
        changed_logits, _ = self.model(changed_future)
        torch.testing.assert_close(first_logits[:, :3, :], changed_logits[:, :3, :])

    def test_generation_extends_the_prompt(self):
        prompt = torch.tensor([[ByteTokenizer.BOS_ID, 65, 66]])
        output = self.model.generate(prompt, max_new_tokens=2, temperature=0, eos_token_id=None)
        self.assertEqual(tuple(output.shape), (1, 5))


if __name__ == "__main__":
    unittest.main()
