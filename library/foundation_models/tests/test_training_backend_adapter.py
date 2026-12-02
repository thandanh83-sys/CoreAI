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

    def sample(self, backend="olmo-core", architecture="olmo", tokenizer="olmo-tokenizer",
               checkpoint="olmo-core-native", reviewed=True):
        return {"schema_version":1,"data_backend":"dolma","pretraining_backend":backend,
                "post_training_backend":"trl",
                "model":{"id":"test-model","architecture":architecture,"tokenizer":tokenizer,
                         "checkpoint_format":checkpoint},
                "dataset":{"path":"data/sample","source":"local-source","license":"CC-BY-4.0",
                           "provenance_reviewed":reviewed},
                "output_dir":"artifacts/test"}

    def test_lists_registered_backends(self):
        entries = list_backends(self.root, self.registry)
        self.assertGreaterEqual(len(entries), 10)
        self.assertIn("om0-native", {item["id"] for item in entries})

    def test_om0_requires_its_native_architecture_and_tokenizer(self):
        with self.assertRaisesRegex(ValueError, "OM-0 native training only supports"):
            validate_pipeline(self.sample("om0-native","other","other","external"), self.root, self.registry)

    def test_third_party_backend_rejects_om0_tokenizer(self):
        with self.assertRaisesRegex(ValueError, "cannot silently train or load OM-0"):
            validate_pipeline(self.sample("nanotron","openmind-om0-byte","openmind-byte-v1","openmind-om0-v1"),
                              self.root, self.registry)

    def test_dataset_provenance_must_be_reviewed(self):
        with self.assertRaisesRegex(ValueError, "provenance_reviewed"):
            validate_pipeline(self.sample(reviewed=False), self.root, self.registry)

    def test_pipeline_validation_does_not_launch_training(self):
        result = validate_pipeline(self.sample(), self.root, self.registry)
        self.assertTrue(result["ok"])
        self.assertEqual(result["execution"], "not-started")
        self.assertEqual(len(result["source_checks"]), 3)
        self.assertTrue(result["warnings"])

    def test_rejects_wrong_backend_role(self):
        config = self.sample()
        config["data_backend"] = "trl"
        with self.assertRaisesRegex(ValueError, "role data_preparation"):
            validate_pipeline(config, self.root, self.registry)

if __name__ == "__main__":
    unittest.main()
