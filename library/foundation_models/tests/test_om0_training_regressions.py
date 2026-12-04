"""Regression tests for OM-0 training utilities."""
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import om0_training


class OM0TrainingUtilityRegressionTests(unittest.TestCase):
    def _write_approved_manifest(self, root, content=b"OpenMind training sample. " * 40):
        corpus = root / "corpus.txt"
        corpus.write_bytes(content)
        blob_sha = hashlib.sha1(
            b"blob " + str(len(content)).encode("ascii") + b"\0" + content
        ).hexdigest()
        manifest = {
            "schema_version": 1,
            "dataset_id": "test-corpus",
            "training_allowed": True,
            "provenance_reviewed": True,
            "rights_status": "approved",
            "privacy_reviewed": True,
            "privacy_review_status": "approved",
            "license": "Test permission documented for unit test only",
            "permitted_uses": ["model-training"],
            "reviewed_by": "unit-test",
            "reviewed_at": "2026-12-04T00:00:00Z",
            "files": [{
                "path": "corpus.txt",
                "size_bytes": len(content),
                "git_blob_sha1": blob_sha
            }]
        }
        (root / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
        return corpus

    def test_training_corpus_requires_manifest(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "corpus.txt").write_text("sample text", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "requires a manifest.json"):
                om0_training._validate_corpus_manifest(root)

    def test_pending_rights_manifest_is_not_trainable(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "corpus.txt").write_text("sample text", encoding="utf-8")
            (root / "manifest.json").write_text(json.dumps({
                "schema_version": 1,
                "training_allowed": False,
                "provenance_reviewed": False,
                "rights_status": "pending-review",
                "privacy_reviewed": False,
                "privacy_review_status": "pending-review",
                "files": []
            }), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "does not explicitly allow model training"):
                om0_training._validate_corpus_manifest(root)

    def test_manifest_hash_mismatch_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            corpus = root / "corpus.txt"
            corpus.write_text("changed after manifest", encoding="utf-8")
            manifest = {
                "schema_version": 1, "training_allowed": True,
                "provenance_reviewed": True, "rights_status": "approved",
                "privacy_reviewed": True, "privacy_review_status": "approved",
                "license": "documented permission", "permitted_uses": ["model-training"],
                "reviewed_by": "reviewer", "reviewed_at": "2026-12-04",
                "files": [{"path": "corpus.txt", "size_bytes": corpus.stat().st_size, "git_blob_sha1": "0" * 40}]
            }
            (root / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "integrity check failed"):
                om0_training._validate_corpus_manifest(root)

    def test_approved_manifest_accepts_exact_file_set(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            self._write_approved_manifest(root)
            result = om0_training._validate_corpus_manifest(root)
            self.assertEqual(result["dataset_id"], "test-corpus")
    @unittest.skipIf(om0_training.torch is None, "PyTorch is not installed")
    def test_batch_sampler_includes_last_valid_start(self):
        torch = om0_training.torch
        tokens = torch.arange(10, dtype=torch.long)
        # With N=10 and sequence_length=2, start=7 is the final valid window.
        with patch("om0_training.torch.randint", return_value=torch.tensor([7])) as randint:
            inputs, targets = om0_training._sample_batch(
                tokens, batch_size=1, sequence_length=2, device=torch.device("cpu")
            )
        self.assertEqual(randint.call_args.args[1], 8)
        self.assertEqual(inputs.tolist(), [[7, 8]])
        self.assertEqual(targets.tolist(), [[8, 9]])

    def test_corpus_reader_keeps_source_documents_separate(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "a.txt").write_text("First independent source document.", encoding="utf-8")
            (root / "b.txt").write_text("Second independent source document.", encoding="utf-8")
            documents = om0_training._read_corpus_documents(
                root, om0_training.ByteTokenizer()
            )
        self.assertEqual(len(documents), 2)
        self.assertEqual({Path(name).name for name, _ in documents}, {"a.txt", "b.txt"})
        self.assertNotEqual(documents[0][1], documents[1][1])

    def test_corpus_reader_rejects_missing_directory(self):
        with tempfile.TemporaryDirectory() as directory:
            missing = Path(directory) / "missing"
            with self.assertRaises(FileNotFoundError):
                om0_training._read_corpus_documents(missing, om0_training.ByteTokenizer())

    @unittest.skipIf(om0_training.torch is None, "PyTorch is not installed")
    def test_held_out_evaluator_reports_loss_and_checkpoint_hash(self):
        from dataclasses import asdict
        torch = om0_training.torch
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            corpus = root / "evaluation"
            corpus.mkdir()
            records = []
            for name, text in (
                ("a.txt", "Independent evaluation text with enough bytes."),
                ("b.txt", "A second held-out document for model evaluation."),
            ):
                payload = text.encode("utf-8")
                (corpus / name).write_bytes(payload)
                digest = hashlib.sha1(
                    b"blob " + str(len(payload)).encode("ascii") + b"\\0" + payload
                ).hexdigest()
                records.append({"path": name, "size_bytes": len(payload), "git_blob_sha1": digest})
            manifest = {
                "schema_version": 1, "dataset_id": "held-out-test",
                "training_allowed": True, "provenance_reviewed": True,
                "rights_status": "approved", "privacy_reviewed": True,
                "privacy_review_status": "approved", "license": "Unit test permission",
                "permitted_uses": ["model-training"], "reviewed_by": "unit-test",
                "reviewed_at": "2026-12-04T00:00:00Z", "files": records,
            }
            (corpus / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
            config = om0_training.ModelConfig(
                max_seq_len=8, d_model=16, n_layers=1, n_heads=2,
                n_kv_heads=1, position_embedding_type="rotary", dropout=0.0,
            )
            model = om0_training.OpenMindDecoderLM(config)
            checkpoint_path = root / "om0-test.pt"
            torch.save({
                "schema_version": om0_training.CHECKPOINT_SCHEMA_VERSION,
                "model_id": "openmind-om0",
                "model_config": asdict(config),
                "tokenizer": om0_training.TOKENIZER_VERSION,
                "state_dict": model.state_dict(),
                "training": {"dataset_fingerprint": "different-training-dataset"},
            }, checkpoint_path)
            report = om0_training.evaluate_checkpoint(
                checkpoint_path, corpus, requested_device="cpu"
            )
        self.assertTrue(report["ok"])
        self.assertEqual(report["dataset_id"], "held-out-test")
        self.assertGreater(report["target_tokens"], 0)
        self.assertGreater(report["perplexity"], 0)
        self.assertEqual(len(report["checkpoint_sha256"]), 64)

    def test_checkpoint_status_reads_legacy_and_current_step_metadata(self):
        checkpoint = {
            "schema_version": 1,
            "model_id": "openmind-om0",
            "tokenizer": "openmind-byte-v1",
            "training": {"steps": 23, "best_validation_loss": 1.25},
        }
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "checkpoint.pt"
            path.write_bytes(b"checkpoint")
            with patch("om0_training._choose_device", return_value="cpu"), patch(
                "om0_training.load_model", return_value=(None, checkpoint)
            ):
                result = om0_training.inspect_checkpoint(path, "cpu")
        self.assertTrue(result["ok"])
        self.assertEqual(result["completed_steps"], 23)
        self.assertEqual(result["best_validation_loss"], 1.25)


if __name__ == "__main__":
    unittest.main()
