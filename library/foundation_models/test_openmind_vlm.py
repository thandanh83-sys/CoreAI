import unittest

from om0_vlm import OpenMindVLM, VisionPatchEncoder
from om0_vlm_training import train, load_vlm
from openmind_vlm import main


class FrozenVLMTests(unittest.TestCase):
    def assert_media_frozen(self, callback, *args, **kwargs):
        with self.assertRaisesRegex(RuntimeError, "frozen") as raised:
            callback(*args, **kwargs)
        self.assertEqual(getattr(raised.exception, "code", None), "MEDIA_CAPABILITIES_FROZEN")

    def test_vision_model_classes_cannot_be_instantiated(self):
        self.assert_media_frozen(VisionPatchEncoder, None)
        self.assert_media_frozen(OpenMindVLM)

    def test_vlm_training_and_checkpoint_loading_are_frozen(self):
        self.assert_media_frozen(train, None)
        self.assert_media_frozen(load_vlm, "unused.pt", "cpu")

    def test_vlm_cli_cannot_train_or_generate_images(self):
        self.assert_media_frozen(main, ["train"])


if __name__ == "__main__":
    unittest.main()
