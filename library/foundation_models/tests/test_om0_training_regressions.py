"""Regression tests for OM-0 training utilities."""
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import om0_training


class OM0TrainingUtilityRegressionTests(unittest.TestCase):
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
