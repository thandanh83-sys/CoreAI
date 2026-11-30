#!/usr/bin/env python3
"""Validate Claude Code ecosystem indexes, license decisions and pinned gitlinks."""
from __future__ import annotations
import json, re, subprocess, sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/"sources/claude-code/SOURCE_IMPORT.json"
GITMODULES=ROOT/".gitmodules"
SHA=re.compile(r"^[0-9a-f]{40}$")
EXPECTED={
 "anthropics/claude-code":"REFERENCE_ONLY_PROPRIETARY_METADATA_ONLY",
 "thedotmack/claude-mem":"IMPORTED_PINNED_SUBMODULE_REFERENCE_ONLY",
 "shareAI-lab/learn-claude-code":"IMPORTED_PINNED_SUBMODULE_REFERENCE_ONLY",
 "Alishahryar1/free-claude-code":"IMPORTED_PINNED_SUBMODULE_REFERENCE_ONLY",
}
EXPECTED_SUBMODULES={
 "sources/claude-code/claude-mem",
 "sources/claude-code/learn-claude-code",
 "sources/claude-code/free-claude-code",
}

def fail(message: str) -> None:
 print(f"FAIL: {message}",file=sys.stderr); raise SystemExit(1)

def parse_gitmodules(text: str) -> dict[str,dict[str,str]]:
 result={}; current=None
 for raw in text.splitlines():
  line=raw.strip()
  if not line or line.startswith("#"): continue
  if line.startswith("[submodule ") and line.endswith("]"):
   name=line[len("[submodule "):-1].strip().strip('"'); current={}; result[name]=current
  elif "=" in line and current is not None:
   key,value=line.split("=",1); current[key.strip()]=value.strip()
 return result

def main() -> int:
 try:
  manifest=json.loads(MANIFEST.read_text(encoding="utf-8"))
  modules=parse_gitmodules(GITMODULES.read_text(encoding="utf-8"))
 except (OSError,json.JSONDecodeError) as exc: fail(f"cannot load source metadata: {exc}")
 repos=manifest.get("repositories")
 if manifest.get("schema_version")!=1 or not isinstance(repos,list): fail("unsupported manifest schema")
 names=[x.get("repository") for x in repos if isinstance(x,dict)]
 if set(names)!=set(EXPECTED) or len(names)!=len(EXPECTED): fail("reviewed repository set mismatch")
 listing=subprocess.run(["git","ls-tree","-r","HEAD"],cwd=ROOT,check=True,capture_output=True,text=True).stdout
 gitlinks={}
 for line in listing.splitlines():
  meta,path=line.split("\t",1); mode,objtype,sha=meta.split()
  if mode=="160000" and objtype=="commit": gitlinks[path]=sha
 totals={"entries":0,"blobs":0,"dirs":0,"bytes":0,"symlinks":0}; seen=set()
 for item in repos:
  repo=item["repository"]
  if item.get("status")!=EXPECTED[repo]: fail(f"unexpected status: {repo}")
  if not SHA.fullmatch(item.get("source_commit","")) or not SHA.fullmatch(item.get("tree_sha","")): fail(f"invalid pin: {repo}")
  ip=ROOT/item["index_file"]
  try: idx=json.loads(ip.read_text(encoding="utf-8"))
  except (OSError,json.JSONDecodeError) as exc: fail(f"cannot load {ip}: {exc}")
  if idx.get("repository")!=repo or idx.get("source_commit")!=item["source_commit"] or idx.get("tree_sha")!=item["tree_sha"]: fail(f"index provenance mismatch: {repo}")
  if idx.get("recursive") is not True or idx.get("truncated") is not False: fail(f"incomplete tree index: {repo}")
  entries=idx.get("entries")
  if not isinstance(entries,list): fail(f"entries invalid: {repo}")
  paths=[e.get("path") for e in entries]
  if len(paths)!=len(set(paths)): fail(f"duplicate paths: {repo}")
  actual={
   "entries":len(entries),
   "blobs":sum(e.get("type")=="blob" for e in entries),
   "dirs":sum(e.get("type")=="tree" for e in entries),
   "bytes":sum(e.get("size",0) for e in entries if e.get("type")=="blob"),
   "symlinks":sum(e.get("mode")=="120000" for e in entries),
  }
  if actual!=idx.get("counts"): fail(f"index counts mismatch: {repo}")
  mapped={"entries":"tree_entries","blobs":"blob_count","dirs":"directory_count","bytes":"blob_bytes","symlinks":"symlink_count"}
  for key,value in actual.items():
   if item.get(mapped[key])!=value: fail(f"manifest {key} mismatch: {repo}")
   totals[key]+=value
  if item.get("submodule") is True:
   path=item.get("submodule_path"); seen.add(path)
   if not isinstance(path,str) or not path.startswith("sources/claude-code/"): fail(f"invalid submodule path: {repo}")
   mod=modules.get(path)
   if not mod or mod.get("path")!=path or mod.get("url")!=item.get("url") or mod.get("branch")!=item.get("branch"): fail(f".gitmodules mismatch: {repo}")
   if item.get("shallow") is True and mod.get("shallow")!="true": fail(f"missing shallow config: {repo}")
   if gitlinks.get(path)!=item["source_commit"]: fail(f"gitlink SHA mismatch: {repo}")
  elif repo!="anthropics/claude-code" or item.get("license_file")!="LICENSE.md":
   fail(f"unexpected metadata-only source: {repo}")
 if seen!=EXPECTED_SUBMODULES: fail(f"submodule set mismatch: {sorted(seen)}")
 if manifest.get("totals",{}).get("repository_count")!=len(repos): fail("repository_count mismatch")
 for k,v in totals.items():
  if manifest.get("totals",{}).get(k)!=v: fail(f"total mismatch for {k}")
 if manifest.get("totals",{}).get("pinned_submodules")!=3 or manifest.get("totals",{}).get("metadata_only")!=1: fail("import decision totals mismatch")
 print(f"OK: Claude source archive: {totals['entries']:,} entries, {totals['blobs']:,} blobs, {totals['dirs']:,} dirs, {totals['bytes']:,} bytes; 3 pinned submodules, 1 proprietary metadata-only reference.")
 return 0

if __name__=="__main__": raise SystemExit(main())
