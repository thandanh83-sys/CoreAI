import json
import os
import tempfile
import unittest
from pathlib import Path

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


    def test_utf8_next_byte_constraints(self):
        self.assertEqual(ByteTokenizer.allowed_next_token_ids([ByteTokenizer.BOS_ID, 0xE0]), list(range(0xA0, 0xC0)))
        self.assertEqual(ByteTokenizer.allowed_next_token_ids([ByteTokenizer.BOS_ID, 0xED]), list(range(0x80, 0xA0)))
        self.assertEqual(ByteTokenizer.allowed_next_token_ids([ByteTokenizer.BOS_ID, 0xF4]), list(range(0x80, 0x90)))
        initial = ByteTokenizer.allowed_next_token_ids([ByteTokenizer.BOS_ID])
        self.assertNotIn(0x80, initial)
        self.assertNotIn(ByteTokenizer.PAD_ID, initial)
        self.assertNotIn(ByteTokenizer.BOS_ID, initial)


    def test_incomplete_trailing_character_is_trimmed_at_boundary(self):
        self.assertEqual(
            ByteTokenizer.complete_prefix_length([ByteTokenizer.BOS_ID, 65, 0xE3, 0x81]),
            2,
        )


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

    def test_generation_output_is_valid_utf8(self):
        prompt_ids = ByteTokenizer().encode("Tiếng Việt:", add_eos=False)
        prompt = torch.tensor([prompt_ids])
        output = self.model.generate(prompt, max_new_tokens=32, temperature=0.8, top_k=10, eos_token_id=None)
        generated_ids = output[0, len(prompt_ids):].tolist()
        # An incomplete final UTF-8 character is replaced with a PAD suffix
        # by generate(); PAD is a boundary marker, not generated text.
        if ByteTokenizer.PAD_ID in generated_ids:
            first_pad = generated_ids.index(ByteTokenizer.PAD_ID)
            self.assertTrue(all(token_id == ByteTokenizer.PAD_ID for token_id in generated_ids[first_pad:]))
            generated_ids = generated_ids[:first_pad]
        self.assertTrue(all(0 <= token_id <= 255 for token_id in generated_ids))
        self.assertNotIn(ByteTokenizer.BOS_ID, generated_ids)
        self.assertNotIn(ByteTokenizer.EOS_ID, generated_ids)
        bytes(generated_ids).decode("utf-8", errors="strict")



    def test_rope_grouped_query_attention_forward_and_backward(self):
        config = ModelConfig(
            max_seq_len=16, d_model=32, n_layers=2, n_heads=4,
            n_kv_heads=2, position_embedding_type="rotary", dropout=0.0,
        )
        model = OpenMindDecoderLM(config)
        input_ids = torch.randint(0, ByteTokenizer.VOCAB_SIZE, (2, 8))
        logits, loss = model(input_ids, input_ids)
        self.assertEqual(tuple(logits.shape), (2, 8, ByteTokenizer.VOCAB_SIZE))
        self.assertTrue(torch.isfinite(loss).item())
        loss.backward()

    def test_rope_and_grouped_query_configuration_is_validated(self):
        with self.assertRaisesRegex(ValueError, "divide n_heads"):
            ModelConfig(n_heads=4, n_kv_heads=3).validate()
        with self.assertRaisesRegex(ValueError, "even attention head dimension"):
            ModelConfig(d_model=33, n_heads=3, n_kv_heads=1,
                        position_embedding_type="rotary").validate()

class LocalTeacherPipelineTests(unittest.TestCase):
    def test_teacher_registry_contains_catalogued_local_open_models(self):
        from teacher_data_pipeline import load_teacher_registry
        teachers = load_teacher_registry()
        self.assertIn("qwen3-0.6b", teachers)
        self.assertIn("deepseek-r1-distill-qwen-1.5b", teachers)
        self.assertIn("qwen2.5-1.5b", teachers)
        self.assertIn("phi-4-mini-instruct", teachers)
        self.assertIn("smollm2-1.7b", teachers)
        self.assertTrue(all(item["provider"] == "ollama-local" for item in teachers.values()))

    def test_training_cli_exposes_checkpoint_resume(self):
        from openmind_lm import build_parser
        args = build_parser().parse_args([
            "train", "--data", "training-data", "--resume", "artifacts/openmind-om0.pt"
        ])
        self.assertEqual(args.resume, "artifacts/openmind-om0.pt")
        self.assertIsNone(args.seq_len)

    def test_teacher_endpoint_must_be_loopback(self):
        from teacher_data_pipeline import validate_ollama_base_url
        self.assertEqual(validate_ollama_base_url("http://127.0.0.1:11434/"), "http://127.0.0.1:11434")
        with self.assertRaises(ValueError):
            validate_ollama_base_url("https://api.example.com")
        with self.assertRaises(ValueError):
            validate_ollama_base_url("http://192.168.1.10:11434")
        with self.assertRaises(ValueError):
            validate_ollama_base_url("http://127.0.0.1:11434/api")

    def test_review_requires_pending_sample_and_records_reviewer(self):
        from teacher_data_pipeline import load_teacher_registry, review_dataset
        teacher = load_teacher_registry()["qwen2.5-1.5b"]
        record = {
            "id": "sample-1",
            "prompt": "Giải thích phép cộng.",
            "response": "Phép cộng kết hợp hai số để tìm tổng.",
            "review_status": "pending",
            "reviewed_by": None,
            "reviewed_at": None,
            "provenance": {
                "source_kind": "local-open-weights-teacher",
                "provider": "ollama-local",
                "teacher_id": teacher["id"],
                "model_tag": teacher["model_tag"],
                "weight_license": teacher["weight_license"],
                "license_url": teacher["license_url"],
            },
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "samples.jsonl"
            path.write_text(json.dumps(record, ensure_ascii=False) + "\n", encoding="utf-8")
            changed = review_dataset(path, {"sample-1"}, "approved", "test-reviewer")
            self.assertEqual(changed, 1)
            updated = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(updated["review_status"], "approved")
            self.assertEqual(updated["reviewed_by"], "test-reviewer")

    def test_training_reader_skips_unreviewed_samples(self):
        from openmind_lm import _read_corpus
        record = {
            "id": "sample-pending",
            "prompt": "Nêu định nghĩa.",
            "response": "Đây là câu trả lời.",
            "review_status": "pending",
            "reviewed_by": None,
            "provenance": {},
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "pending.jsonl"
            path.write_text(json.dumps(record, ensure_ascii=False) + "\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "No usable training text"):
                _read_corpus(path, ByteTokenizer())

    def test_training_reader_accepts_approved_catalogued_teacher_samples(self):
        from openmind_lm import _read_corpus
        from teacher_data_pipeline import load_teacher_registry
        teacher = load_teacher_registry()["deepseek-r1-distill-qwen-1.5b"]
        record = {
            "id": "sample-approved",
            "prompt": "Giải phương trình x + 1 = 2.",
            "response": "Trừ 1 ở hai vế, ta được x = 1.",
            "review_status": "approved",
            "reviewed_by": "test-reviewer",
            "reviewed_at": "2026-11-30T00:00:00+00:00",
            "provenance": {
                "source_kind": "local-open-weights-teacher",
                "provider": "ollama-local",
                "teacher_id": teacher["id"],
                "model_tag": teacher["model_tag"],
                "weight_license": teacher["weight_license"],
                "license_url": teacher["license_url"],
            },
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "approved.jsonl"
            path.write_text(json.dumps(record, ensure_ascii=False) + "\n", encoding="utf-8")
            tokens = _read_corpus(path, ByteTokenizer())
            self.assertGreater(len(tokens), 10)

    def test_training_reader_rejects_unknown_teacher_even_when_approved(self):
        from openmind_lm import _read_corpus
        record = {
            "id": "sample-forged",
            "prompt": "Prompt.",
            "response": "Answer.",
            "review_status": "approved",
            "reviewed_by": "test-reviewer",
            "provenance": {
                "source_kind": "local-open-weights-teacher",
                "provider": "ollama-local",
                "teacher_id": "chatgpt",
                "model_tag": "unknown",
                "weight_license": "unknown",
                "license_url": "https://example.com/license",
            },
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "forged.jsonl"
            path.write_text(json.dumps(record, ensure_ascii=False) + "\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "not approved in CATALOG"):
                _read_corpus(path, ByteTokenizer())





class CheckpointReadinessTests(unittest.TestCase):
    def test_checkpoint_status_reports_missing_checkpoint_without_claiming_readiness(self):
        from openmind_lm import inspect_checkpoint
        with tempfile.TemporaryDirectory() as directory:
            result = inspect_checkpoint(Path(directory) / "missing.pt")
        self.assertFalse(result["ok"])
        self.assertEqual(result["status"], "missing")
        self.assertEqual(result["code"], "OM0_CHECKPOINT_NOT_FOUND")

    def test_checkpoint_status_rejects_corrupt_checkpoint(self):
        from openmind_lm import inspect_checkpoint
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "corrupt.pt"
            path.write_bytes(b"not-a-pytorch-checkpoint")
            result = inspect_checkpoint(path, "cpu")
        self.assertFalse(result["ok"])
        self.assertEqual(result["status"], "invalid")
        self.assertEqual(result["code"], "OM0_CHECKPOINT_INVALID")


class StarterCorpusTests(unittest.TestCase):
    def test_subject_corpora_are_present_and_loadable(self):
        from openmind_lm import _read_corpus
        root = Path(__file__).resolve().parents[2]
        corpus_dir = root / "training-data" / "om0"
        expected = {
            "mathematics.txt", "physics.txt", "chemistry.txt", "biology.txt",
            "programming.txt", "literature.txt", "english.txt",
            "reasoning.txt", "general_knowledge.txt",
        }
        self.assertEqual({p.name for p in corpus_dir.glob("*.txt")}, expected)
        self.assertGreater(len(_read_corpus(corpus_dir, ByteTokenizer())), 1000)


if __name__ == "__main__":
    unittest.main()


class OM0ServerLanguageContractTests(unittest.TestCase):
    def test_optional_bcp47_language_tags(self):
        from om0_server import validate_language_tag
        self.assertEqual(validate_language_tag("vi", "input_language"), "vi")
        self.assertEqual(validate_language_tag("zh-Hans", "output_language"), "zh-Hans")
        self.assertIsNone(validate_language_tag(None, "input_language"))

    def test_invalid_language_tags_are_rejected(self):
        from om0_server import validate_language_tag
        for value in ("", "not a language", "en/" + "x" * 40, 123):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    validate_language_tag(value, "output_language")


@unittest.skipIf(torch is None, "PyTorch is not installed in this test environment")
class HybridMoEModelTests(unittest.TestCase):
    def setUp(self):
        from om0_hybrid_model import HybridConfig, HybridTransformerLM
        self.config = HybridConfig(
            vocab_size=259, max_seq_len=16, d_model=32, n_layers=2, n_heads=4,
            kv_lora_rank=16, n_shared_experts=1, n_routed_experts=4,
            top_k_experts=2, expert_dim=64, dropout=0.0,
        )
        self.model = HybridTransformerLM(self.config)
        self.model.eval()

    def test_hybrid_forward_loss_and_backward_are_finite(self):
        input_ids = torch.randint(0, self.config.vocab_size, (2, 8))
        logits, loss = self.model(input_ids, input_ids)
        self.assertEqual(tuple(logits.shape), (2, 8, self.config.vocab_size))
        self.assertTrue(torch.isfinite(loss).item())
        loss.backward()
        self.assertIsNotNone(self.model.token_embedding.weight.grad)
        self.assertGreater(self.model.parameter_count(), 0)

    def test_hybrid_attention_is_causal(self):
        first = torch.tensor([[10, 11, 12, 13, 14, 15]])
        changed_future = torch.tensor([[10, 11, 12, 99, 98, 97]])
        first_logits, _ = self.model(first)
        changed_logits, _ = self.model(changed_future)
        torch.testing.assert_close(first_logits[:, :3, :], changed_logits[:, :3, :])

    def test_hybrid_generation_and_argument_validation(self):
        prompt = torch.tensor([[257, 65, 66]])
        output = self.model.generate(prompt, max_new_tokens=2, temperature=0, eos_token_id=None)
        self.assertEqual(tuple(output.shape), (1, 5))
        with self.assertRaisesRegex(ValueError, "temperature"):
            self.model.generate(prompt, temperature=-1)

    def test_hybrid_config_rejects_invalid_top_k(self):
        from om0_hybrid_model import HybridConfig
        with self.assertRaisesRegex(ValueError, "top_k_experts"):
            HybridConfig(n_routed_experts=4, top_k_experts=5).validate()


class OM0ServerAuthenticationTests(unittest.TestCase):
    def test_bearer_auth_is_optional_for_loopback_and_constant_time_when_configured(self):
        from om0_server import is_authorized
        self.assertTrue(is_authorized(None, None))
        self.assertTrue(is_authorized("Bearer local-secret", "local-secret"))
        self.assertFalse(is_authorized("Bearer wrong", "local-secret"))
        self.assertFalse(is_authorized(None, "local-secret"))
        self.assertFalse(is_authorized("local-secret", "local-secret"))

    def test_non_loopback_server_requires_a_host_managed_token(self):
        from types import SimpleNamespace
        from unittest.mock import patch
        from om0_server import serve
        args = SimpleNamespace(host="0.0.0.0", host_port=8765, device="cpu", checkpoint="missing.pt")
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaisesRegex(RuntimeError, "TOKEN with at least 32 characters is required"):
                serve(args)
