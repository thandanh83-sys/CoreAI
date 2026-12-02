#!/usr/bin/env python3
"""Loopback-only OpenAI-compatible inference server for Hybrid MoE checkpoints."""
from __future__ import annotations
import json
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
try: import torch
except ImportError: torch=None
if __package__:
    from .om0_model import ByteTokenizer
    from .hybrid_moe_training import choose_device,load_checkpoint
else:
    from om0_model import ByteTokenizer
    from hybrid_moe_training import choose_device,load_checkpoint
MAX_BODY=1_048_576

def serve(checkpoint,port=8770,device="auto"):
    dev=choose_device(device); model,_=load_checkpoint(Path(checkpoint),dev); tokenizer=ByteTokenizer()
    class Handler(BaseHTTPRequestHandler):
        server_version="OpenMind-HybridMoE/0.1"
        def send_json(self,status,payload):
            raw=json.dumps(payload,ensure_ascii=False).encode()
            self.send_response(status); self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Content-Length",str(len(raw))); self.send_header("Connection","close"); self.end_headers(); self.wfile.write(raw)
        def do_GET(self):
            if self.path=="/health": return self.send_json(200,{"ok":True,"model":"openmind-om0-hybrid-moe","device":str(dev)})
            if self.path=="/v1/models": return self.send_json(200,{"object":"list","data":[{"id":"openmind-om0-hybrid-moe","object":"model","owned_by":"openmind"}]})
            return self.send_json(404,{"error":{"message":"Not found"}})
        def do_POST(self):
            if self.path!="/v1/chat/completions": return self.send_json(404,{"error":{"message":"Not found"}})
            try:
                size=int(self.headers.get("Content-Length","0"))
                if size<1 or size>MAX_BODY: return self.send_json(413,{"error":{"message":"Invalid request size"}})
                req=json.loads(self.rfile.read(size).decode("utf-8"))
                messages=req.get("messages")
                if not isinstance(messages,list) or not messages: return self.send_json(400,{"error":{"message":"messages required"}})
                sections=[]
                for m in messages:
                    if not isinstance(m,dict) or m.get("role") not in ("system","user","assistant") or not isinstance(m.get("content"),str):
                        return self.send_json(400,{"error":{"message":"invalid message"}})
                    sections.append(m["role"].capitalize()+": "+m["content"])
                prompt="\n".join(sections)+"\nAssistant:"
                ids=tokenizer.encode(prompt,add_bos=True,add_eos=False)
                input_ids=torch.tensor([ids],dtype=torch.long,device=dev)
                limit=req.get("max_tokens",128)
                if isinstance(limit,bool) or not isinstance(limit,int): limit=128
                limit=max(1,min(limit,512))
                temperature=req.get("temperature",0.8)
                if isinstance(temperature,bool) or not isinstance(temperature,(int,float)) or not 0<=temperature<=2: temperature=.8
                output=model.generate(input_ids,max_new_tokens=limit,temperature=float(temperature),top_k=40)
                answer=tokenizer.decode(output[0,len(ids):].tolist())
                return self.send_json(200,{"id":"openmind-hybrid","object":"chat.completion","model":"openmind-om0-hybrid-moe",
                  "choices":[{"index":0,"message":{"role":"assistant","content":answer},"finish_reason":"stop"}],
                  "usage":{"prompt_tokens":len(ids),"completion_tokens":int(output.size(1)-len(ids))}})
            except (ValueError,TypeError,UnicodeDecodeError,json.JSONDecodeError) as exc:
                return self.send_json(400,{"error":{"message":str(exc)}})
        def log_message(self,*_): return
    server=ThreadingHTTPServer(("127.0.0.1",port),Handler)
    print(f"Hybrid MoE listening on http://127.0.0.1:{port}/v1 (loopback only); device={dev}")
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()

if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser(); p.add_argument("--checkpoint",required=True); p.add_argument("--port",type=int,default=8770); p.add_argument("--device",choices=("auto","cpu","cuda","mps"),default="auto")
    a=p.parse_args(); serve(a.checkpoint,a.port,a.device)
