import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { ComponentRegistry,OpenMindCore } from "../component_registry.js";
import { FileIdentityRegistry } from "../file_identity_registry.js";

async function createFixture(root, folder, manifest, source = null) {
  const directory = resolve(root, folder);
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, "component.json"), JSON.stringify(manifest, null, 2));
  if (source !== null) await writeFile(resolve(directory, manifest.entrypoint), source);
}

const baseManifest = {
  schema_version: 1, id: "sample-module", type: "module", name: "Sample Module",
  version: "1.0.0", category: "core_systems", enabled: true,
  entrypoint: "index.mjs", export: "default", keywords: ["sample", "discovery"]
};

test("attaches stable file identities to components loaded before the identity registry",()=>{
  const registry=new ComponentRegistry();
  const entrypointPath="/repo/library/sample-module/index.mjs";
  registry.register({manifest:{...baseManifest},instance:{ping:()=>"pong"},manifestPath:"/repo/library/sample-module/component.json",entrypointPath});
  assert.equal(registry.get("sample-module").fileIdentity,null);
  registry.setIdentityRegistry({
    get:path=>path===entrypointPath?{
      file_id:"om-file:library/sample-module/index.mjs",stable_id:"OM-FILE-000123",
      path:"library/sample-module/index.mjs",entity_class:"Module",domain:"core_systems"
    }:null
  });
  const component=registry.get("sample-module");
  assert.equal(component.fileIdentity.fileId,"om-file:library/sample-module/index.mjs");
  assert.equal(component.fileIdentity.stableId,"OM-FILE-000123");
  assert.equal(component.fileIdentity.domain,"core_systems");
});

test("discovers and loads enabled components without a central import list", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-XXXXXX"));
  try {
    await createFixture(root, "nested/sample-module", baseManifest, "export default { ping: () => 'pong' };");
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 1);
    assert.equal(registry.get("sample-module").instance.ping(), "pong");
    assert.equal(registry.search("discovery").length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("does not load disabled components", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-disabled-XXXXXX"));
  try {
    await createFixture(root, "disabled", { ...baseManifest, enabled: false }, "export default {};");
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 0);
    assert.equal(report.skipped[0].reason, "disabled");
    assert.equal(registry.list().length, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects entrypoints that escape a component directory", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-path-XXXXXX"));
  try {
    await createFixture(root, "nested/unsafe", { ...baseManifest, id: "unsafe-module", entrypoint: "../outside.mjs" });
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 0);
    assert.match(report.errors[0].error, /inside its component directory/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("supports metadata-only systems and modules", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-registry-metadata-XXXXXX"));
  try {
    const manifest = { ...baseManifest, id: "sample-system", type: "system" };
    delete manifest.entrypoint;
    delete manifest.export;
    await createFixture(root, "system", manifest);
    const registry = new ComponentRegistry();
    const report = await registry.loadFromDirectory(root);
    assert.equal(report.loaded.length, 1);
    assert.equal(registry.get("sample-system").instance, null);
    assert.equal(registry.get("sample-system").type, "system");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects duplicate IDs", () => {
  const registry = new ComponentRegistry();
  registry.register({ manifest: baseManifest });
  assert.throws(() => registry.register({ manifest: baseManifest }), /Duplicate component id/);
});

test("loads enabled components through the central catalog index", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-catalog-XXXXXX"));
  try {
    const componentDirectory = resolve(root,"library/modules/catalog-module");
    const catalogDirectory = resolve(root,"CATALOG");
    await mkdir(componentDirectory,{recursive:true});
    await mkdir(catalogDirectory,{recursive:true});
    const manifest = {
      ...baseManifest,
      id:"catalog-module",
      name:"Catalog Module",
      entrypoint:"index.mjs",
      export:"default"
    };
    await writeFile(resolve(componentDirectory,"component.json"),JSON.stringify(manifest,null,2));
    await writeFile(resolve(componentDirectory,"index.mjs"),"export default { ping: () => 'catalog-pong' };");
    const descriptor = {
      ...manifest,
      manifest_path:"library/modules/catalog-module/component.json",
      component_path:"library/modules/catalog-module",
      entrypoint_path:"library/modules/catalog-module/index.mjs"
    };
    await writeFile(resolve(catalogDirectory,"index.json"),JSON.stringify({
      schema_version:2,
      discovered_components:"CATALOG/discovered-components.json"
    },null,2));
    await writeFile(resolve(catalogDirectory,"discovered-components.json"),JSON.stringify({
      schema_version:1,
      component_count:1,
      enabled_count:1,
      components:[descriptor]
    },null,2));

    const registry = new ComponentRegistry();
    const report = await registry.loadFromCatalog({catalogIndexPath:resolve(catalogDirectory,"index.json")});
    assert.equal(report.source,"catalog-index");
    assert.equal(report.loaded.length,1);
    assert.equal(registry.get("catalog-module").instance.ping(),"catalog-pong");
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});

test("shared core services are visible across isolated run contexts", () => {
  const registry = new ComponentRegistry();
  const core = new OpenMindCore({registry});
  const service = {name:"shared-model-router"};
  core.registerService("model-router",service);
  const first = core.createRunContext({requestId:"request-a"});
  const second = core.createRunContext({requestId:"request-b"});
  first.shared.set("scratch","first-request");
  assert.equal(second.shared.has("scratch"),false);
  assert.equal(first.core,core);
  assert.equal(second.core,core);
  assert.equal(first.services.get("model-router"),service);
  assert.equal(core.getService("model-router"),service);
});


test("loads runtime descriptors directly from index without component.json files", async () => {
  const root = await mkdtemp(resolve(tmpdir(), "coreai-index-runtime-XXXXXX"));
  try {
    const componentDirectory = resolve(root,"library/native/index-only");
    const catalogDirectory = resolve(root,"CATALOG");
    await mkdir(componentDirectory,{recursive:true});
    await mkdir(catalogDirectory,{recursive:true});
    await writeFile(resolve(componentDirectory,"index.mjs"),"export default { ping: () => 'index-only' };");
    const descriptor = {
      schema_version:1,id:"index-only-module",type:"module",name:"Index Only Module",
      version:"1.0.0",category:"native",enabled:true,entrypoint:"index.mjs",export:"default",
      capabilities:["index-discovery"],component_path:"library/native/index-only",
      entrypoint_path:"library/native/index-only/index.mjs"
    };
    await writeFile(resolve(catalogDirectory,"index.json"),JSON.stringify({
      schema_version:2,runtime_components:[descriptor]
    },null,2));
    const registry = new ComponentRegistry();
    const report = await registry.loadFromCatalog({catalogIndexPath:resolve(catalogDirectory,"index.json")});
    assert.equal(report.source,"catalog-index");
    assert.equal(report.loaded.length,1);
    assert.equal(registry.get("index-only-module").instance.ping(),"index-only");
  } finally {
    await rm(root,{recursive:true,force:true});
  }
});

test("child cores inherit shared services and keep scoped overrides", () => {
  const root = new OpenMindCore({registry:new ComponentRegistry(),id:"root"});
  const child = root.createChildCore({id:"knowledge"});
  const shared = {name:"shared"};
  const local = {name:"child-local"};
  root.registerService("model-router",shared);
  child.registerService("retriever",local);
  const context = child.createRunContext();
  assert.equal(child.parent,root);
  assert.equal(child.getService("model-router"),shared);
  assert.equal(child.getService("retriever"),local);
  assert.equal(context.core,child);
  assert.equal(context.services.get("model-router"),shared);
  assert.equal(context.services.get("retriever"),local);
  assert.equal(root.getService("retriever"),null);
});


test("loads canonical submodule IDs alongside file identities",async()=>{
 const record={
  path:"library/example.js",file_id:"om-file:library/example.js",entity_class:"Core",domain:"core_systems",role:"runtime",
  lifecycle_state:"active",input_contract:[],output_contract:[],
  owner:{owner_id:"directory:library/core_systems",owner_ids:["directory:library/core_systems"],owner_type:"library-domain",owner_path:"library/core_systems/",basis:"TEST_FIXTURE",accountable_human_owner:"NOT_DECLARED"},
  provenance:{origin_kind:"NATIVE_LIBRARY_OR_SUPPORTING_CODE",evidence:"TEST_FIXTURE",source_paths:[],source_verification:"PATH_OR_REGISTRY_CLASSIFICATION_ONLY"},
  dependency_assessment:{status:"STATIC_IMPORT_SCAN_REQUIRED",manifest_dependencies:[],resolved_component_dependency_ids:[],other_dependency_labels:[],composability_relation_refs:[],static_import_scan:"NOT_PERFORMED"}
 };
 const map={schema_version:1,file_shards:{count:1,shards:[{path:"shard.json",count:1,first_path:record.path,last_path:record.path}]},
  coverage:{architecture_records:1,tracked_file_paths:1},summary:{file_count:1},
  stable_identity_ledger:{schema_version:1,count:1,records:[{path:record.path,file_id:record.file_id,stable_id:"OM-FILE-000001"}]}};
 const network={submodules:[{id:"om-submodule:sources/example",path:"sources/example",pinned_commit:"0123456789abcdef",content_review_status:"NOT_REVIEWED"}]};
 const readFileImpl=async path=>{
  if(path.endsWith("file-architecture-map.json"))return JSON.stringify(map);
  if(path.endsWith("shard.json"))return JSON.stringify([record]);
  if(path.endsWith("identity-network.json"))return JSON.stringify(network);
  const error=new Error("not found");error.code="ENOENT";throw error;
 };
 const registry=new FileIdentityRegistry({repositoryRoot:"/repo",readFileImpl});
 const summary=await registry.load();
 assert.equal(summary.fileCount,1);
 assert.equal(registry.get("library/example.js").file_id,record.file_id);
 assert.equal(registry.stableIdForPath("library/example.js"),"OM-FILE-000001");
 assert.equal(registry.getByStableId("OM-FILE-000001").path,"library/example.js");
 assert.equal(registry.get("OM-FILE-000001").file_id,record.file_id);
 assert.equal(registry.getSubmodule("sources/example").id,"om-submodule:sources/example");
 assert.equal(registry.getSubmodule("om-submodule:sources/missing"),null);
 assert.equal(registry.listSubmodules().length,1);
});
