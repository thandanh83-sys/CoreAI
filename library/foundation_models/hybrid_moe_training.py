#!/usr/bin/env python3
"""Training/checkpoint lifecycle isolated from OM-0."""
from __future__ import annotations
import argparse, json, os, random, tempfile
from dataclasses import asdict
from pathlib import Path
try:
    import torch
except ImportError:
    torch=None
if __package__:
    from .om0_model import ByteTokenizer
    from .hybrid_moe_model import HybridConfig, HybridMoELanguageModel, HYBRID_MODEL_ID, HYBRID_CHECKPOINT_SCHEMA, HYBRID_TOKENIZER_ID
else:
    from om0_model import ByteTokenizer
    from hybrid_moe_model import HybridConfig, HybridMoELanguageModel, HYBRID_MODEL_ID, HYBRID_CHECKPOINT_SCHEMA, HYBRID_TOKENIZER_ID

def choose_device(name="auto"):
    if torch is None: raise RuntimeError("PyTorch is required; install torch first")
    if name=="auto": return torch.device("cuda" if torch.cuda.is_available() else ("mps" if hasattr(torch.backends,"mps") and torch.backends.mps.is_available() else "cpu"))
    if name=="cuda" and not torch.cuda.is_available(): raise RuntimeError("CUDA unavailable")
    if name=="mps" and not (hasattr(torch.backends,"mps") and torch.backends.mps.is_available()): raise RuntimeError("MPS unavailable")
    return torch.device(name)

def load_corpus(path):
    root=Path(path)
    if not root.exists(): raise FileNotFoundError("Training corpus not found: "+str(root))
    files=[root] if root.is_file() else sorted(root.rglob("*.txt"))
    files=[p for p in files if p.suffix.lower()==".txt"]
    if not files: raise ValueError("Provide reviewed UTF-8 .txt files; JSONL is not accepted by this initial trainer")
    tok=ByteTokenizer(); ids=[]
    for file in files:
        text=file.read_text(encoding="utf-8")
        if text.strip(): ids.extend(tok.encode(text))
    if len(ids)<64: raise ValueError("Corpus too small: at least 64 byte tokens required")
    return ids

def save_checkpoint(path,model,optimizer,config,step,best_loss,seed):
    path=Path(path); path.parent.mkdir(parents=True,exist_ok=True)
    payload={"schema_version":HYBRID_CHECKPOINT_SCHEMA,"model_id":HYBRID_MODEL_ID,"tokenizer":HYBRID_TOKENIZER_ID,
      "model_config":asdict(config),"state_dict":model.state_dict(),"optimizer_state_dict":optimizer.state_dict(),
      "training":{"steps":step,"best_validation_loss":best_loss,"seed":seed,"architecture":"hybrid-moe-mla-inspired-v1"}}
    fd,tmp=tempfile.mkstemp(prefix=path.name+".",suffix=".tmp",dir=path.parent); os.close(fd)
    try:
        torch.save(payload,tmp)
        with open(tmp,"rb") as f: os.fsync(f.fileno())
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)

def load_checkpoint(path,device="cpu"):
    if torch is None: raise RuntimeError("PyTorch is required")
    payload=torch.load(Path(path),map_location=device,weights_only=True)
    if not isinstance(payload,dict) or payload.get("schema_version")!=HYBRID_CHECKPOINT_SCHEMA or payload.get("model_id")!=HYBRID_MODEL_ID or payload.get("tokenizer")!=HYBRID_TOKENIZER_ID:
        raise ValueError("Not a supported OpenMind Hybrid MoE checkpoint")
    cfg=HybridConfig(**payload["model_config"]).validate()
    model=HybridMoELanguageModel(cfg).to(device); model.load_state_dict(payload["state_dict"],strict=True); model.eval()
    return model,payload

def inspect_checkpoint(path,device="auto"):
    p=Path(path)
    if not p.is_file(): return {"ok":False,"status":"missing","code":"HYBRID_CHECKPOINT_NOT_FOUND"}
    try:
        dev=choose_device(device); model,payload=load_checkpoint(p,dev)
        return {"ok":True,"status":"ready","model_id":HYBRID_MODEL_ID,"checkpoint":str(p.resolve()),"size_bytes":p.stat().st_size,"device":str(dev),"parameters":model.parameter_count(),"training":payload.get("training",{})}
    except Exception as exc: return {"ok":False,"status":"invalid","code":"HYBRID_CHECKPOINT_INVALID","error_type":type(exc).__name__}

def train(args):
    random.seed(args.seed); torch.manual_seed(args.seed)
    if torch.cuda.is_available(): torch.cuda.manual_seed_all(args.seed)
    device=choose_device(args.device); config=HybridConfig(max_seq_len=args.seq_len,d_model=args.d_model,n_layers=args.layers,n_heads=args.heads,
      kv_lora_rank=args.kv_rank,n_shared_experts=args.shared_experts,n_routed_experts=args.experts,top_k_experts=args.top_k,
      expert_dim=args.expert_dim,dropout=args.dropout).validate()
    tokens=load_corpus(args.data); split=int(len(tokens)*0.9)
    train_tokens=torch.tensor(tokens[:split],dtype=torch.long); val_tokens=torch.tensor(tokens[split:],dtype=torch.long)
    if min(train_tokens.numel(),val_tokens.numel())<=args.seq_len+1: raise ValueError("Corpus needs enough data for 90/10 train/validation splits")
    model=HybridMoELanguageModel(config).to(device); optimizer=torch.optim.AdamW(model.parameters(),lr=args.lr)
    start=0
    if args.resume:
        restored,payload=load_checkpoint(args.resume,device)
        if asdict(restored.config)!=asdict(config): raise ValueError("Resume config must exactly match checkpoint config")
        model.load_state_dict(payload["state_dict"],strict=True)
        if isinstance(payload.get("optimizer_state_dict"),dict): optimizer.load_state_dict(payload["optimizer_state_dict"])
        start=int(payload.get("training",{}).get("steps",0))
    best=float("inf")
    def batch(data):
        starts=torch.randint(0,data.numel()-args.seq_len-1,(args.batch_size,))
        x=torch.stack([data[i:i+args.seq_len] for i in starts]).to(device)
        y=torch.stack([data[i+1:i+args.seq_len+1] for i in starts]).to(device)
        return x,y
    for step in range(start+1,start+args.steps+1):
        model.train(); x,y=batch(train_tokens); _,loss=model(x,y)
        optimizer.zero_grad(set_to_none=True); loss.backward(); torch.nn.utils.clip_grad_norm_(model.parameters(),1.0); optimizer.step()
        if step==start+1 or step%args.eval_every==0 or step==start+args.steps:
            model.eval(); values=[]
            with torch.no_grad():
                for _ in range(3):
                    vx,vy=batch(val_tokens); _,vl=model(vx,vy); values.append(float(vl.item()))
            val_loss=sum(values)/len(values)
            print(f"step={step} train_loss={loss.item():.4f} validation_loss={val_loss:.4f}")
            if val_loss<best:
                best=val_loss; save_checkpoint(args.output,model,optimizer,config,step,best,args.seed)
    return {"ok":True,"model_id":HYBRID_MODEL_ID,"checkpoint":str(args.output),"completed_steps":start+args.steps,"best_validation_loss":best,"parameters":model.parameter_count(),"device":str(device)}

def build_parser():
    p=argparse.ArgumentParser(description="Train isolated OpenMind Hybrid MoE model")
    p.add_argument("--data",required=True); p.add_argument("--output",default="artifacts/hybrid-moe/checkpoint.pt")
    p.add_argument("--resume"); p.add_argument("--steps",type=int,default=100); p.add_argument("--seq-len",type=int,default=128)
    p.add_argument("--d-model",type=int,default=128); p.add_argument("--layers",type=int,default=4); p.add_argument("--heads",type=int,default=4)
    p.add_argument("--kv-rank",type=int,default=32); p.add_argument("--shared-experts",type=int,default=1); p.add_argument("--experts",type=int,default=4)
    p.add_argument("--top-k",type=int,default=2); p.add_argument("--expert-dim",type=int,default=256); p.add_argument("--dropout",type=float,default=.05)
    p.add_argument("--batch-size",type=int,default=4); p.add_argument("--lr",type=float,default=3e-4); p.add_argument("--eval-every",type=int,default=25)
    p.add_argument("--seed",type=int,default=42); p.add_argument("--device",choices=("auto","cpu","cuda","mps"),default="auto")
    return p

if __name__=="__main__":
    a=build_parser().parse_args()
    if a.steps<1 or a.seq_len<8 or a.batch_size<1 or a.eval_every<1: raise SystemExit("steps, seq-len, batch-size and eval-every must be positive")
    print(json.dumps(train(a),ensure_ascii=False,indent=2))
