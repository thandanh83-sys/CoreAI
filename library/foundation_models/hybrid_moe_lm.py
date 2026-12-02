#!/usr/bin/env python3
"""CLI for the separately versioned OpenMind Hybrid MoE model."""
import argparse,json
from pathlib import Path
if __package__:
    from .hybrid_moe_training import train,inspect_checkpoint
    from .hybrid_moe_server import serve
else:
    from hybrid_moe_training import train,inspect_checkpoint
    from hybrid_moe_server import serve

def main():
    p=argparse.ArgumentParser(description="OpenMind Hybrid MoE")
    sub=p.add_subparsers(dest="command",required=True)
    t=sub.add_parser("train"); t.add_argument("--data",required=True); t.add_argument("--output",default="artifacts/hybrid-moe/checkpoint.pt")
    for name,default in (("steps",100),("seq-len",128),("d-model",128),("layers",4),("heads",4),("kv-rank",32),("shared-experts",1),("experts",4),("top-k",2),("expert-dim",256),("batch-size",4),("eval-every",25)):
        t.add_argument("--"+name,type=int,default=default)
    t.add_argument("--dropout",type=float,default=.05); t.add_argument("--lr",type=float,default=3e-4); t.add_argument("--seed",type=int,default=42); t.add_argument("--device",choices=("auto","cpu","cuda","mps"),default="auto"); t.add_argument("--resume")
    s=sub.add_parser("serve"); s.add_argument("--checkpoint",required=True); s.add_argument("--port",type=int,default=8770); s.add_argument("--device",choices=("auto","cpu","cuda","mps"),default="auto")
    c=sub.add_parser("status"); c.add_argument("--checkpoint",default="artifacts/hybrid-moe/checkpoint.pt"); c.add_argument("--device",choices=("auto","cpu","cuda","mps"),default="auto")
    a=p.parse_args()
    if a.command=="train":
        if a.steps<1 or a.seq_len<8 or a.batch_size<1 or a.eval_every<1: p.error("training limits must be positive")
        print(json.dumps(train(a),ensure_ascii=False,indent=2))
    elif a.command=="serve": serve(a.checkpoint,a.port,a.device)
    else:
        result=inspect_checkpoint(a.checkpoint,a.device); print(json.dumps(result,ensure_ascii=False,indent=2))
        if not result["ok"]: raise SystemExit(2)
if __name__=="__main__": main()
