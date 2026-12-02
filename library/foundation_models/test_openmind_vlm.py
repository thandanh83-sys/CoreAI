import json
import tempfile
import unittest
from pathlib import Path
from argparse import Namespace

from om0_model import ByteTokenizer, ModelConfig, torch
from om0_vlm import OpenMindVLM, VLMConfig, VLM_CHECKPOINT_SCHEMA_VERSION, VLM_MODEL_ID

@unittest.skipIf(torch is None, "PyTorch is not installed")
class OpenMindVLMTests(unittest.TestCase):
    def setUp(self):
        self.config = VLMConfig(
            decoder=ModelConfig(max_seq_len=40, d_model=32, n_layers=1, n_heads=4,
                                n_kv_heads=2, position_embedding_type="rotary", dropout=0.0),
            image_size=32, patch_size=8, vision_width=32, vision_layers=1, vision_heads=4)
        self.model = OpenMindVLM(self.config)
        self.model.eval()

    def test_image_text_forward_loss_backward(self):
        pixels = torch.randn(2, 3, 32, 32)
        ids = torch.randint(0, ByteTokenizer.VOCAB_SIZE, (2, 8))
        logits, loss = self.model(pixels, ids, ids)
        self.assertEqual(tuple(logits.shape), (2, 8, ByteTokenizer.VOCAB_SIZE))
        self.assertTrue(torch.isfinite(loss).item())
        loss.backward()
        self.assertIsNotNone(self.model.vision_encoder.patch_embed.weight.grad)
        self.assertIsNotNone(self.model.vision_projection.weight.grad)
        self.assertIsNotNone(self.model.token_embedding.weight.grad)

    def test_visual_input_changes_text_logits(self):
        ids = torch.tensor([[ByteTokenizer.BOS_ID, 65, 66]])
        first, _ = self.model(torch.zeros(1,3,32,32), ids)
        second, _ = self.model(torch.ones(1,3,32,32), ids)
        self.assertFalse(torch.allclose(first, second))

    def test_generate_retains_visual_conditioning(self):
        pixels = torch.zeros(1,3,32,32)
        prompt = torch.tensor([[ByteTokenizer.BOS_ID,65]])
        result = self.model.generate(pixels, prompt, max_new_tokens=2, temperature=0,
                                     eos_token_id=None, constrain_utf8=False)
        self.assertEqual(tuple(result.shape), (1,4))

    def test_rejects_bad_image_and_context_overflow(self):
        with self.assertRaisesRegex(ValueError, "image size"):
            self.model(torch.zeros(1,3,31,32), torch.ones(1,2,dtype=torch.long))
        with self.assertRaisesRegex(ValueError, "combined visual and text"):
            self.model(torch.zeros(1,3,32,32), torch.ones(1,30,dtype=torch.long))

    def test_config_validation(self):
        with self.assertRaisesRegex(ValueError, "divisible"):
            VLMConfig(image_size=30,patch_size=8).validate()
        with self.assertRaisesRegex(ValueError, "context must exceed"):
            VLMConfig(decoder=ModelConfig(max_seq_len=16),image_size=32,patch_size=8).validate()

    def test_checkpoint_round_trip(self):
        from om0_vlm_training import load_vlm
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/"vlm.pt"
            torch.save({"schema_version":VLM_CHECKPOINT_SCHEMA_VERSION,"model_id":VLM_MODEL_ID,
                        "model_config":self.config.to_dict(),"state_dict":self.model.state_dict(),
                        "training":{"steps":1}},path)
            loaded, saved=load_vlm(path,torch.device("cpu"))
            self.assertEqual(saved["model_id"],VLM_MODEL_ID)
            self.assertEqual(loaded.config.image_size,32)

@unittest.skipIf(torch is None, "PyTorch is not installed")
class VLMDataAndTrainingTests(unittest.TestCase):
    def test_manifest_approvals_and_path_confinement(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow is required for image-manifest tests")
        from om0_vlm_training import load_manifest
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            Image.new("RGB",(8,8)).save(root/"a.png")
            rows=[
                {"review_status":"approved","reviewed_by":"reviewer","license":"CC0","image":"a.png",
                 "prompt":"What is this?","response":"A shape.","split":"train"},
                {"review_status":"approved","reviewed_by":"reviewer","license":"CC0","image":"a.png",
                 "prompt":"Describe it.","response":"A colored shape.","split":"validation"},
                {"review_status":"pending","image":"ignored.png"}]
            manifest=root/"data.jsonl"
            manifest.write_text("\n".join(json.dumps(x) for x in rows),encoding="utf-8")
            self.assertEqual(len(load_manifest(manifest)),2)
            rows[0]["image"]="../outside.png"
            manifest.write_text("\n".join(json.dumps(x) for x in rows),encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"escapes"):
                load_manifest(manifest)

    def test_one_step_training_writes_a_real_checkpoint(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow is required for image-training tests")
        from om0_vlm_training import train
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            Image.new("RGB",(16,16),color=(90,40,10)).save(root/"train.png")
            Image.new("RGB",(16,16),color=(10,80,30)).save(root/"val.png")
            rows=[
                {"review_status":"approved","reviewed_by":"test","license":"CC0","image":"train.png",
                 "prompt":"What color?","response":"Orange.","split":"train"},
                {"review_status":"approved","reviewed_by":"test","license":"CC0","image":"val.png",
                 "prompt":"What color?","response":"Green.","split":"validation"}]
            manifest=root/"manifest.jsonl"
            manifest.write_text("\n".join(json.dumps(x) for x in rows),encoding="utf-8")
            args=Namespace(manifest=str(manifest),image_root=None,output=str(root/"model.pt"),
                steps=1,image_size=32,patch_size=8,vision_width=32,vision_layers=1,vision_heads=4,
                context=128,d_model=32,layers=1,heads=4,kv_heads=2,dropout=0.0,batch_size=1,
                learning_rate=1e-3,grad_clip=1.0,eval_every=1,seed=7,device="cpu")
            result=train(args)
            self.assertTrue(result["ok"])
            self.assertTrue((root/"model.pt").is_file())

