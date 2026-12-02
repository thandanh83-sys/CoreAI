import tempfile
import unittest
from types import SimpleNamespace
from pathlib import Path
try:
    import torch
except ImportError:
    torch=None
from om0_model import ByteTokenizer
from hybrid_moe_model import HybridConfig,HybridMoELanguageModel,HYBRID_MODEL_ID
from hybrid_moe_training import save_checkpoint,load_checkpoint,inspect_checkpoint,train

@unittest.skipIf(torch is None,"PyTorch is not installed in this test environment")
class HybridMoETests(unittest.TestCase):
    def config(self):
        return HybridConfig(max_seq_len=16,d_model=32,n_layers=2,n_heads=4,kv_lora_rank=8,n_shared_experts=1,n_routed_experts=4,top_k_experts=2,expert_dim=48)
    def test_forward_loss_and_gradients(self):
        model=HybridMoELanguageModel(self.config())
        ids=torch.randint(0,259,(2,12)); logits,loss=model(ids,torch.randint(0,259,(2,12)))
        self.assertEqual(tuple(logits.shape),(2,12,259)); self.assertTrue(torch.isfinite(loss))
        loss.backward()
        self.assertTrue(any(p.grad is not None for p in model.parameters()))
    def test_checkpoint_round_trip_and_identity(self):
        model=HybridMoELanguageModel(self.config()); opt=torch.optim.AdamW(model.parameters())
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"hybrid.pt"
            save_checkpoint(path,model,opt,self.config(),3,2.5,42,data_fingerprint="abc")
            restored,payload=load_checkpoint(path)
            self.assertEqual(payload["model_id"],HYBRID_MODEL_ID)
            self.assertEqual(restored.config,self.config())
            self.assertEqual(payload["training"]["data_fingerprint"],"abc")
            self.assertTrue(inspect_checkpoint(path)["ok"])
            payload["model_id"]="openmind-om0"
            torch.save(payload,path)
            with self.assertRaises(ValueError): load_checkpoint(path)
    def test_one_step_training_creates_a_resumable_hybrid_checkpoint(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); data=root/"vi"; data.mkdir()
            (data/"corpus.txt").write_text(("Xin chao OpenMind. Day la du lieu tieng Viet da duoc kiem duyet. " * 30),encoding="utf-8")
            args=SimpleNamespace(data=str(data),output=str(root/"hybrid.pt"),resume=None,steps=1,seq_len=8,
                d_model=32,layers=1,heads=4,kv_rank=8,shared_experts=1,experts=2,top_k=1,
                expert_dim=32,dropout=0.0,seed=7,device="cpu",batch_size=2,lr=1e-3,eval_every=1)
            result=train(args)
            self.assertTrue(result["ok"])
            model,payload=load_checkpoint(root/"hybrid.pt")
            self.assertEqual(payload["training"]["steps"],1)
            self.assertEqual(model.config.d_model,32)
            args.resume=str(root/"hybrid.pt"); args.steps=1
            resumed=train(args)
            self.assertEqual(resumed["completed_steps"],2)
            (data/"corpus.txt").write_text("Corpus changed. "*100,encoding="utf-8")
            with self.assertRaisesRegex(ValueError,"fingerprint"):
                train(args)
    def test_invalid_router_dimensions_rejected(self):
        with self.assertRaises(ValueError): HybridConfig(d_model=30,n_heads=4).validate()
        with self.assertRaises(ValueError): HybridConfig(n_routed_experts=2,top_k_experts=3).validate()

if __name__=="__main__": unittest.main()
