#!/usr/bin/env node
/**
 * Build the complete path/SHA/size ledger for tracked OpenMind resources.
 * Requires a full Git checkout. Does not download submodules or LFS objects.
 */
import {execFileSync} from "node:child_process";
import {mkdir, writeFile} from "node:fs/promises";
import path from "node:path";

const root=process.cwd();
const output=path.join(root,"CATALOG","live-resource-inventory");
const excluded="CATALOG/live-resource-inventory/";
const names=[
  "native-model-source","first-party-experimental","upstream-research-source",
  "external-model-artifact-or-manifest","imported-research-resource","documentation",
  "test-source","build-or-maintenance-tool","project-asset","media-or-binary-asset",
  "configuration-or-manifest","application-or-tool-source","other-resource"
];
function classify(p){
  if(p.startsWith("integrations/HybirdMoE/core/")) return 1;
  if(p.startsWith("library/foundation_models/")) return 0;
  if(/(^|\/)(published-checkpoints|weights|checkpoints)(\/|$)/i.test(p)) return 3;
  if(p.startsWith("integrations/HybirdMoE/training/sources/")||p.startsWith("integrations/HybirdMoE/inference/sources/")||p.startsWith("sources/")) return 2;
  if(p.startsWith("integrations/HybirdMoE/")) return 4;
  if(p.startsWith("docs/")||p.endsWith(".md")) return 5;
  if(/(^|\/)(tests?|__tests__)(\/|$)|(^|\/)test_[^/]+\.py$|\.test\.[cm]?js$/i.test(p)) return 6;
  if(/^(scripts|tools)\//.test(p)) return 7;
  if(/^(assets|training-assets)\//.test(p)) return 8;
  if(/\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf|mp3|wav|mp4|pdf)$/i.test(p)) return 9;
  if(/\.(json|ya?ml|toml|ini|cfg|conf|xml)$/i.test(p)) return 10;
  if(/\.(py|js|mjs|cjs|ts|tsx|jsx|gd|html|css|sql|rs|go|java|kt|swift|sh|ps1)$/i.test(p)) return 11;
  return 12;
}
const head=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
const raw=execFileSync("git",["ls-tree","-r","-l","--full-tree","HEAD"],{cwd:root,encoding:"utf8",maxBuffer:64*1024*1024});
const treeRaw=execFileSync("git",["ls-tree","-r","-t","--full-tree","HEAD"],{cwd:root,encoding:"utf8",maxBuffer:64*1024*1024});
const directoryEntries=treeRaw.split(/\\r?\\n/).filter(line=>/\\stree\\s/.test(line)).length;
const resources=[],submodules=[];
for(const line of raw.split(/\r?\n/)){
  if(!line) continue;
  const match=line.match(/^(\d+)\s+(blob|commit)\s+([0-9a-f]+)\s+(\d+|-)\t(.+)$/);
  if(!match) continue;
  const [,mode,type,sha,size,p]=match;
  if(p.startsWith(excluded)||p==="CATALOG/openmind-live-resource-inventory.json") continue;
  if(type==="commit"){submodules.push([p,sha]);continue;}
  resources.push([p,sha,size==="-"?null:Number(size),mode,classify(p)]);
}
resources.sort((a,b)=>a[0].localeCompare(b[0]));
submodules.sort((a,b)=>a[0].localeCompare(b[0]));
const counts={};
for(const row of resources){const name=names[row[4]];counts[name]=(counts[name]||0)+1;}
await mkdir(output,{recursive:true});
const shards=[];
for(let offset=0,part=1;offset<resources.length;offset+=1000,part++){
  const rows=resources.slice(offset,offset+1000);
  const file="part-"+String(part).padStart(2,"0")+".json";
  const payload={schema_version:1,source_commit:head,range:[offset,offset+rows.length-1],resources:rows};
  await writeFile(path.join(output,file),JSON.stringify(payload)+"\n","utf8");
  shards.push({path:"CATALOG/live-resource-inventory/"+file,count:rows.length});
}
const index={
  schema_version:1,repository:"thandanh83-sys/OpenMind",branch:"main",source_commit:head,
  generated_at:new Date().toISOString(),
  source:"Complete recursive Git tree snapshot; not a content/license audit.",
  completeness:{tree_truncated:false,blob_count:resources.length,submodule_pointer_count:submodules.length,directory_entries:directoryEntries,recursive_tree_entries:resources.length+submodules.length+directoryEntries,total_blob_and_submodule_entries:resources.length+submodules.length},
  classification_codes:names,classification_counts:counts,
  shard_format:["path","blob_sha","size_bytes","git_mode","classification_code"],
  excluded_paths:[excluded,"CATALOG/openmind-live-resource-inventory.json"],shards,submodules
};
await writeFile(path.join(root,"CATALOG","openmind-live-resource-inventory.json"),JSON.stringify(index,null,2)+"\n","utf8");
console.log(JSON.stringify({source_commit:head,blobs:resources.length,submodules:submodules.length,counts,shards:shards.length},null,2));
