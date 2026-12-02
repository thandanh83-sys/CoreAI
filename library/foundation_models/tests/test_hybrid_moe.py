import tempfile
import unittest
from pathlib import Path
try:
    import torch
except ImportError:
    torch=None
from library.foundation_models.hybrid_moe_model import HybridConfig,HybridMoELanguageModel,HYBRID_MODEL_ID
from library.foundation_models.hybrid_moe_training import save_checkpoint,load_checkpoint,inspect_checkpoint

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
            save_checkpoint(path,model,opt,self.config(),3,2.5,42)
            restored,payload=load_checkpoint(path)
            self.assertEqual(payload["model_id"],HYBRID_MODEL_ID)
            self.assertEqual(restored.config,self.config())
            self.assertTrue(inspect_checkpoint(path)["ok"])
            payload["model_id"]="openmind-om0"
            torch.save(payload,path)
            with self.assertRaises(ValueError): load_checkpoint(path)
    def test_invalid_router_dimensions_rejected(self):
        with self.assertRaises(ValueError): HybridConfig(d_model=30,n_heads=4).validate()
        with self.assertRaises(ValueError): HybridConfig(n_routed_experts=2,top_k_experts=3).validate()

if __name__=="__main__": unittest.main()
