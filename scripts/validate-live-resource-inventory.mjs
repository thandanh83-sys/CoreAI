#!/usr/bin/env node
import {readFile} from "node:fs/promises";
import path from "node:path";

const root=process.cwd();
const indexPath=path.join(root,"CATALOG","openmind-live-resource-inventory.json");
const index=JSON.parse(await readFile(indexPath,"utf8"));
if(index.schema_version!==1) throw new Error("Unsupported live resource inventory schema");
if(index.completeness?.tree_truncated!==false) throw new Error("Inventory must originate from a complete recursive Git tree");
if(!Array.isArray(index.shards)||!Array.isArray(index.submodules)) throw new Error("Inventory shard/submodule lists are missing");
const seen=new Set();
const counts={};
let total=0;
for(const shard of index.shards){
  const file=path.join(root,shard.path);
  const payload=JSON.parse(await readFile(file,"utf8"));
  if(payload.schema_version!==1||payload.source_commit!==index.source_commit) throw new Error("Shard source commit/schema mismatch: "+shard.path);
  if(!Array.isArray(payload.resources)||payload.resources.length!==shard.count) throw new Error("Shard count mismatch: "+shard.path);
  for(const row of payload.resources){
    if(!Array.isArray(row)||row.length!==5) throw new Error("Invalid resource row in "+shard.path);
    const [resourcePath,sha,size,mode,code]=row;
    if(typeof resourcePath!=="string"||!resourcePath||seen.has(resourcePath)) throw new Error("Missing or duplicate path: "+resourcePath);
    if(!/^[0-9a-f]{40}$/.test(sha)) throw new Error("Invalid blob SHA for "+resourcePath);
    if(size!==null&&(!Number.isSafeInteger(size)||size<0)) throw new Error("Invalid file size for "+resourcePath);
    if(typeof mode!=="string"||!["100644","100755","120000"].includes(mode)) throw new Error("Invalid Git mode for "+resourcePath);
    if(!Number.isInteger(code)||code<0||code>=index.classification_codes.length) throw new Error("Invalid classification for "+resourcePath);
    seen.add(resourcePath);
    const key=index.classification_codes[code];
    counts[key]=(counts[key]||0)+1;
    total++;
  }
}
if(total!==index.completeness.blob_count) throw new Error("Inventory blob count does not match index");
if(index.submodules.length!==index.completeness.submodule_pointer_count) throw new Error("Submodule pointer count does not match index");
for(const [name,count] of Object.entries(index.classification_counts||{})){
  if((counts[name]||0)!==count) throw new Error("Classification count mismatch: "+name);
}
for(const [submodulePath,sha] of index.submodules){
  if(typeof submodulePath!=="string"||!submodulePath||! /^[0-9a-f]{40}$/.test(sha)) throw new Error("Invalid submodule pointer: "+submodulePath);
  if(seen.has(submodulePath)) throw new Error("Submodule path is also listed as a blob: "+submodulePath);
}
console.log(JSON.stringify({
  ok:true,source_commit:index.source_commit,blobs:total,
  submodule_pointers:index.submodules.length,shards:index.shards.length,
  classification_counts:counts
},null,2));
