import { readFile as defaultReadFile } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { fileURLToPath } from "node:url";
const FILE_ID_PREFIX="om-file:";
const DEFAULT_REPOSITORY_ROOT=resolve(fileURLToPath(new URL("../../",import.meta.url)));
function normalizeRepositoryPath(root,reference) {
 if(typeof reference!=="string"&&!(reference instanceof URL))throw new TypeError("file reference must be a path, file URL, or om-file ID");
 let value=reference instanceof URL?fileURLToPath(reference):reference.trim();
 if(!value)throw new TypeError("file reference must not be empty");
 if(value.startsWith(FILE_ID_PREFIX))value=value.slice(FILE_ID_PREFIX.length);
 else if(value.startsWith("file:"))value=fileURLToPath(value);
 const absolute=isAbsolute(value)?resolve(value):resolve(root,value),rel=relative(root,absolute);
 if(!rel||rel===".."||rel.startsWith(".."+sep)||isAbsolute(rel))throw new Error("file reference must resolve inside the repository root");
 return rel.split(sep).join("/");
}
function validateRecord(record,source) {
 if(!record||typeof record!=="object"||Array.isArray(record))throw new TypeError("Invalid file identity record in "+source);
 if(typeof record.path!=="string"||!record.path.trim())throw new TypeError("File identity record requires path in "+source);
 if(record.file_id!==FILE_ID_PREFIX+record.path)throw new Error("File identity does not match its canonical path: "+record.path);
 for(const field of ["entity_class","domain","role","lifecycle_state"])if(typeof record[field]!=="string"||!record[field].trim())throw new Error("File identity is missing "+field+": "+record.path);
 const owner=record.owner,provenance=record.provenance,dependencies=record.dependency_assessment;
 if(!owner||typeof owner.owner_id!=="string"||!owner.owner_id.trim()||typeof owner.owner_type!=="string"||
  typeof owner.owner_path!=="string"||!owner.owner_path.trim()||!Array.isArray(owner.owner_ids)||!owner.owner_ids.length||
  typeof owner.basis!=="string"||!owner.basis.trim()||typeof owner.accountable_human_owner!=="string"){
  throw new Error("File identity is missing logical owner metadata: "+record.path);
 }
 if(!provenance||typeof provenance.origin_kind!=="string"||!provenance.origin_kind.trim()||
  typeof provenance.evidence!=="string"||!provenance.evidence.trim()||!Array.isArray(provenance.source_paths)||
  typeof provenance.source_verification!=="string"){
  throw new Error("File identity is missing provenance metadata: "+record.path);
 }
 if(!dependencies||typeof dependencies.status!=="string"||!Array.isArray(dependencies.manifest_dependencies)||
  !Array.isArray(dependencies.resolved_component_dependency_ids)||!Array.isArray(dependencies.composability_relation_refs)||
  !["NOT_PERFORMED","NOT_APPLICABLE"].includes(dependencies.static_import_scan)){
  throw new Error("File identity is missing dependency assessment: "+record.path);
 }
 if(!Array.isArray(record.input_contract)||!Array.isArray(record.output_contract))throw new Error("File identity requires input/output contracts: "+record.path);
 return record;
}
/** Canonical per-file identity lookup. IDs never grant execution authority. */
export class FileIdentityRegistry {
 constructor({repositoryRoot=DEFAULT_REPOSITORY_ROOT,mapPath="CATALOG/file-architecture-map.json",readFileImpl=defaultReadFile}={}) {
  if(typeof repositoryRoot!=="string"||!repositoryRoot.trim())throw new TypeError("repositoryRoot must be a non-empty path");
  if(typeof mapPath!=="string"||!mapPath.trim()||isAbsolute(mapPath))throw new TypeError("mapPath must be a repository-relative path");
  if(typeof readFileImpl!=="function")throw new TypeError("readFileImpl must be a function");
  this.repositoryRoot=resolve(repositoryRoot);this.mapPath=mapPath;this.readFileImpl=readFileImpl;this.manifest=null;
  this.recordsById=new Map();this.recordsByPath=new Map();this.recordsByStableId=new Map();this.submodulesById=new Map();this.submodulesByPath=new Map();this.submoduleLoadError=null;this.loaded=false;
 }
 async load() {
  const parsed=JSON.parse(await this.readFileImpl(resolve(this.repositoryRoot,this.mapPath),"utf8"));
  if(!parsed||parsed.schema_version!==1||!Array.isArray(parsed.file_shards?.shards))throw new Error("Unsupported or incomplete file architecture map");
  const shardArrays=await Promise.all(parsed.file_shards.shards.map(async shard=>{
   if(!shard||typeof shard.path!=="string"||!shard.path.trim())throw new TypeError("Every file-map shard requires a relative path");
   if(normalizeRepositoryPath(this.repositoryRoot,shard.path)!==shard.path)throw new Error("Non-canonical shard path: "+shard.path);
   const records=JSON.parse(await this.readFileImpl(resolve(this.repositoryRoot,shard.path),"utf8"));
   if(!Array.isArray(records)||records.length!==shard.count)throw new Error("File-map shard count mismatch: "+shard.path);
   if(records[0]?.path!==shard.first_path||records.at(-1)?.path!==shard.last_path)throw new Error("File-map shard range mismatch: "+shard.path);
   return records.map(record=>validateRecord(record,shard.path));
  }));
  const all=shardArrays.flat();
  if(all.length!==parsed.file_shards.count||all.length!==parsed.coverage?.architecture_records||all.length!==parsed.coverage?.tracked_file_paths||all.length!==parsed.summary?.file_count)throw new Error("File architecture map total does not match its coverage summary");
  const ledger=parsed.stable_identity_ledger;
  if(!ledger||ledger.schema_version!==1||!Array.isArray(ledger.records)||ledger.count!==all.length||ledger.records.length!==all.length)throw new Error("Stable file identity ledger is missing or incomplete");
  const ledgerByPath=new Map(),stableIds=new Set();
  for(const entry of ledger.records){
   if(!entry||typeof entry.path!=="string"||entry.file_id!==FILE_ID_PREFIX+entry.path||!/^OM-FILE-[0-9]{6}$/.test(entry.stable_id||""))throw new Error("Invalid stable file identity ledger record: "+String(entry?.path));
   if(normalizeRepositoryPath(this.repositoryRoot,entry.path)!==entry.path)throw new Error("Non-canonical stable identity path: "+entry.path);
   if(ledgerByPath.has(entry.path)||stableIds.has(entry.stable_id))throw new Error("Duplicate stable file identity: "+entry.stable_id);
   ledgerByPath.set(entry.path,entry);stableIds.add(entry.stable_id);
  }
  const byId=new Map(),byPath=new Map(),byStableId=new Map();
  for(const item of all){if(normalizeRepositoryPath(this.repositoryRoot,item.path)!==item.path)throw new Error("Non-canonical file path: "+item.path);
   if(byId.has(item.file_id))throw new Error("Duplicate file identity: "+item.file_id);if(byPath.has(item.path))throw new Error("Duplicate file path: "+item.path);
   const stable=ledgerByPath.get(item.path);
   if(!stable||stable.file_id!==item.file_id)throw new Error("Stable identity ledger does not cover architecture record: "+item.path);
   const record=Object.freeze({...item,stable_id:stable.stable_id});
   byId.set(item.file_id,record);byPath.set(item.path,item.file_id);byStableId.set(stable.stable_id,record);
  }
  if(ledgerByPath.size!==all.length)throw new Error("Stable identity ledger contains paths absent from the file architecture map");
  this.manifest=Object.freeze(parsed);this.recordsById=byId;this.recordsByPath=byPath;this.recordsByStableId=byStableId;this.loaded=true;
  await this.loadSubmodules();return this.getSummary();
 }
 async loadSubmodules(){
  const path=resolve(this.repositoryRoot,"CATALOG/identity-network.json");
  let network;
  try{network=JSON.parse(await this.readFileImpl(path,"utf8"));}
  catch(error){if(error?.code==="ENOENT"){this.submodulesById.clear();this.submodulesByPath.clear();return 0;}throw error;}
  if(!Array.isArray(network.submodules))throw new Error("Identity network catalog must define a submodules array");
  const byId=new Map(),byPath=new Map();
  for(const record of network.submodules){
   if(!record||typeof record.path!=="string"||!record.path.startsWith("sources/")||
    record.id!=="om-submodule:"+record.path||typeof record.pinned_commit!=="string"||!record.pinned_commit.trim()){
    throw new Error("Invalid submodule identity record: "+String(record?.path));
   }
   if(byId.has(record.id)||byPath.has(record.path))throw new Error("Duplicate submodule identity: "+record.path);
   byId.set(record.id,Object.freeze({...record}));byPath.set(record.path,record.id);
  }
  this.submodulesById=byId;this.submodulesByPath=byPath;this.submoduleLoadError=null;return byId.size;
 }
 getSubmodule(reference){
  if(typeof reference!=="string"||!reference.trim())return null;
  const value=reference.startsWith("om-submodule:")?reference:"om-submodule:"+reference;
  const record=this.submodulesById.get(value);return record||null;
 }
 listSubmodules({contentReviewStatus=null,limit=null}={}){
  let items=[...this.submodulesById.values()];
  if(contentReviewStatus)items=items.filter(item=>item.content_review_status===contentReviewStatus);
  items.sort((a,b)=>a.path.localeCompare(b.path));
  if(limit!==null){if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError("limit must be a non-negative safe integer");items=items.slice(0,limit);}
  return items;
 }
 getSummary(){if(!this.loaded)return {loaded:false,fileCount:0,shardCount:0,submoduleCount:0,submoduleTreesMapped:0,submoduleInternalFilesCatalogued:0};
  const submodules=[...this.submodulesById.values()];
  return {loaded:true,branch:this.manifest.branch||null,snapshotCommit:this.manifest.source_snapshot_commit||null,
   fileCount:this.recordsById.size,shardCount:this.manifest.file_shards.shards.length,
   reviewRequired:this.manifest.summary.files_needing_content_review||0,
   submoduleCount:submodules.length,
   submoduleTreesMapped:submodules.filter(item=>typeof item.tree_inventory?.tree_sha==="string").length,
   submoduleInternalFilesCatalogued:submodules.reduce((sum,item)=>sum+(Number.isSafeInteger(item.tree_inventory?.file_count)?item.tree_inventory.file_count:0),0),
   submoduleInternalDirectoriesCatalogued:submodules.reduce((sum,item)=>sum+(Number.isSafeInteger(item.tree_inventory?.directory_count)?item.tree_inventory.directory_count:0),0),
   submoduleContentReviewed:submodules.filter(item=>item.content_review_status==="CONTENT_REVIEWED").length};}
 get(reference){if(!this.loaded)throw new Error("FileIdentityRegistry.load() must be called before lookup");
  if(typeof reference==="string"&&/^OM-FILE-[0-9]{6}$/.test(reference))return this.recordsByStableId.get(reference)||null;
  let path;try{path=normalizeRepositoryPath(this.repositoryRoot,reference);}catch{return null;}
  const id=this.recordsByPath.get(path);return id?this.recordsById.get(id)||null:null;}
 getByStableId(stableId){if(!this.loaded)throw new Error("FileIdentityRegistry.load() must be called before lookup");return typeof stableId==="string"?this.recordsByStableId.get(stableId)||null:null;}
 stableIdForPath(reference){return this.get(reference)?.stable_id||null;}
 identifySelf(moduleUrl){const record=this.get(moduleUrl);if(!record)throw new Error("Current module is not present in the canonical file identity map: "+String(moduleUrl));return record;}
 fileIdForPath(reference){return this.get(reference)?.file_id||null;}
 getMetadata(reference){const item=this.get(reference);if(!item)return null;
  return {
   fileId:item.file_id,stableId:item.stable_id,path:item.path,entityClass:item.entity_class,
   domain:item.domain,role:item.role,lifecycleState:item.lifecycle_state,componentId:item.component_id||null,
   owner:item.owner,provenance:item.provenance,dependencyAssessment:item.dependency_assessment,
   evidenceLevel:item.evidence_level,contentReview:item.content_review,reviewRequired:item.review_required
  };
 }
 getRelationships(reference){const item=this.get(reference);if(!item)return null;
  return {
   fileId:item.file_id,componentId:item.component_id||null,relations:[...(item.composability?.composable_with||[])],
   rule:item.composability?.rule||null,owner:item.owner,provenance:item.provenance,
   dependencyAssessment:item.dependency_assessment,lifecycleState:item.lifecycle_state
  };}
 list({domain=null,entityClass=null,reviewRequired=null,limit=null}={}){if(!this.loaded)throw new Error("FileIdentityRegistry.load() must be called before listing");
  let items=[...this.recordsById.values()];if(domain)items=items.filter(x=>x.domain===domain);if(entityClass)items=items.filter(x=>x.entity_class===entityClass);
  if(typeof reviewRequired==="boolean")items=items.filter(x=>x.review_required===reviewRequired);items.sort((a,b)=>a.path.localeCompare(b.path));
  if(limit!==null){if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError("limit must be a non-negative safe integer");items=items.slice(0,limit);}return items;}
}
export default FileIdentityRegistry;
