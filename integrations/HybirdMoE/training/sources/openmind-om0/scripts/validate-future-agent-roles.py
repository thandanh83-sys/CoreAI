#!/usr/bin/env python3
"""Validate the 200-role proposal taxonomy and its parent-role links."""
from __future__ import annotations
import json, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CAT=ROOT/"CATALOG/future-agent-roles.json"
PARENT=ROOT/"CATALOG/platform-agent-groups.json"
SCHEMA=ROOT/"schemas/future-agent-roles.schema.json"
EXPECTED=[
 ("foundation-orchestration-infrastructure",1,21,21),
 ("discovery-knowledge-memory",22,55,34),
 ("reasoning-planning-interaction",56,90,35),
 ("governance-quality-evolution",91,125,35),
 ("domain-specialists-academic-simulation",126,200,75),
]
def load(path):
 try:return json.loads(path.read_text(encoding="utf-8"))
 except (OSError,json.JSONDecodeError) as exc:raise ValueError(f"Cannot read {path.relative_to(ROOT)}: {exc}") from exc
def main():
 try:
  c,p,s=load(CAT),load(PARENT),load(SCHEMA)
  if c.get("schema_version")!=1 or c.get("catalog_id")!="coreai-future-agent-roles-200":raise ValueError("Unsupported catalog schema/ID")
  if c.get("status")!="ROADMAP_ONLY_NOT_RUNTIME_REGISTRY":raise ValueError("Catalog must remain roadmap-only")
  if c.get("role_count")!=200 or c.get("group_count")!=5 or c.get("parent_role_count")!=21:raise ValueError("Incorrect inventory totals")
  if s.get("$schema")!="https://json-schema.org/draft/2020-12/schema":raise ValueError("Invalid schema declaration")
  parent_map={a["id"]:g["id"] for g in p.get("groups",[]) for a in g.get("agents",[])}
  if len(parent_map)!=21:raise ValueError(f"Expected 21 parent roles, found {len(parent_map)}")
  groups=c.get("groups")
  if not isinstance(groups,list) or len(groups)!=5:raise ValueError("Expected five groups")
  for g,e in zip(groups,EXPECTED,strict=True):
   if (g.get("id"),g.get("range"),g.get("count"))!=(e[0],[e[1],e[2]],e[3]):raise ValueError(f"Incorrect range/count: {e[0]}")
  roles=c.get("roles")
  if not isinstance(roles,list) or len(roles)!=200:raise ValueError("Expected 200 roles")
  ids=set();nums=set();per={e[0]:0 for e in EXPECTED}
  for r in roles:
   n,rid=r.get("number"),r.get("id")
   if not isinstance(n,int) or n<1 or n>200 or n in nums:raise ValueError(f"Invalid/duplicate number {n}")
   if not isinstance(rid,str) or not rid or rid in ids:raise ValueError(f"Invalid/duplicate ID {rid}")
   nums.add(n);ids.add(rid)
   e=next((x for x in EXPECTED if x[1]<=n<=x[2]),None)
   if e is None or r.get("domain")!=e[0]:raise ValueError(f"Wrong domain for role {n}")
   per[e[0]]+=1
   if r.get("implementation_status")!="PROPOSED_ROLE_NOT_IMPLEMENTED":raise ValueError(f"Role {rid} must be proposal-only")
   if not r.get("name") or not r.get("description_vi"):raise ValueError(f"Missing description for {rid}")
   pids=r.get("parent_role_ids")
   if not isinstance(pids,list) or not pids or len(pids)!=len(set(pids)):raise ValueError(f"Invalid parent IDs for {rid}")
   if set(pids)-set(parent_map):raise ValueError(f"Unknown parent roles for {rid}: {set(pids)-set(parent_map)}")
   pg=sorted({parent_map[x] for x in pids})
   if sorted(r.get("parent_group_ids",[]))!=pg:raise ValueError(f"Parent group map mismatch for {rid}")
   if {"entrypoint","component_manifest","runtime_enabled","dependencies"} & set(r):raise ValueError(f"Runtime field added to proposal {rid}")
  if nums!=set(range(1,201)):raise ValueError("Numbers must be continuous 1–200")
  if per!={e[0]:e[3] for e in EXPECTED}:raise ValueError("Per-group counts do not match")
  print("OK: 200 future role proposals, 5 domains, 21 valid parent roles; none registered as runtime agents.")
  return 0
 except (ValueError,TypeError,KeyError) as exc:
  print(f"Future role validation failed: {exc}",file=sys.stderr);return 1
if __name__=="__main__":raise SystemExit(main())
