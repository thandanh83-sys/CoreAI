import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from training_backend_adapter import load_registry, list_backends, validate_pipeline


class TrainingBackendAdapterTests(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())
        self.registry = load_registry()

    def sample(self, backend="om0-native", architecture="openmind-om0-byte",
               tokenizer="openmind-byte-v1", checkpoint="openmind-om0-v1",
               reviewed=True, data_backend="openmind-native-corpus",
               post_training_backend=None):
        return {
            "schema_version": 1,
            "data_backend": data_backend,
            "pretraining_backend": backend,
            "post_training_backend": post_training_backend,
            "model": {
                "id": "openmind-om0",
                "architecture": architecture,
                "tokenizer": tokenizer,
                "checkpoint_format": checkpoint,
            },
            "dataset": {
                "path": "training-data/approved-corpus",
                "source": "local-rights-cleared-corpus",
                "license": "documented-per-source",
                "provenance_reviewed": reviewed,
            },
            "output_dir": "artifacts/openmind-om0",
        }

    def test_lists_native_backend_and_research_references_separately(self):
        entries = list_backends(self.root, self.registry)
        by_id = {item["id"]: item for item in entries}
        self.assertEqual(by_id["om0-native"]["status"], "first-party")
        self.assertEqual(by_id["openmind-native-corpus"]["status"], "first-party")
        self.assertEqual(by_id["olmo-core"]["status"], "reference-only")
        self.assertEqual(by_id["olmo-core"]["source_status"], "reference-only")

    def test_canonical_pipeline_accepts_only_native_openmind_training(self):
        result = validate_pipeline(self.sample(), self.root, self.registry)
        self.assertTrue(result["ok"])
        self.assertEqual(result["pretraining_backend"], "om0-native")
        self.assertEqual(result["data_backend"], "openmind-native-corpus")
        self.assertEqual(result["execution"], "not-started")
        self.assertEqual(len(result["source_checks"]), 2)
        self.assertEqual(result["warnings"], [])

    def test_research_training_frameworks_cannot_be_selected(self):
        with self.assertRaisesRegex(ValueError, "reference-only"):
            validate_pipeline(self.sample(backend="olmo-core"), self.root, self.registry)
        with self.assertRaisesRegex(ValueError, "reference-only"):
            validate_pipeline(self.sample(data_backend="dolma"), self.root, self.registry)

    def test_om0_requires_its_native_architecture_and_tokenizer(self):
        with self.assertRaisesRegex(ValueError, "OM-0 native training only supports"):
            validate_pipeline(
                self.sample(architecture="other", tokenizer="other", checkpoint="external"),
                self.root,
                self.registry,
            )

    def test_dataset_provenance_must_be_reviewed(self):
        with self.assertRaisesRegex(ValueError, "provenance_reviewed"):
            validate_pipeline(self.sample(reviewed=False), self.root, self.registry)

    def test_pipeline_validation_does_not_launch_training(self):
        result = validate_pipeline(self.sample(), self.root, self.registry)
        self.assertEqual(result["execution"], "not-started")
        self.assertIn("No dataset is downloaded", result["note"])

    def test_rejects_wrong_backend_role(self):
        config = self.sample()
        config["data_backend"] = "om0-native"
        with self.assertRaisesRegex(ValueError, "role data_preparation"):
            validate_pipeline(config, self.root, self.registry)


if __name__ == "__main__":
    unittest.main()
