import { readdir, readFile } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep, dirname } from "node:path";
import { pathToFileURL } from "node:url";

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TYPE_PATTERN = /^[a-z][a-z0-9-]*$/;
const IGNORED_DIRECTORIES = new Set([".git","node_modules","tests","test","__tests__","fixtures","templates","scripts"]);

function validateManifest(manifest, manifestPath = "<memory>") {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) throw new TypeError("Component manifest must be a JSON object: " + manifestPath);
  if (manifest.schema_version !== 1) throw new Error("Unsupported component schema_version in " + manifestPath);
  if (typeof manifest.id !== "string" || !ID_PATTERN.test(manifest.id)) throw new Error("Invalid component id in " + manifestPath);
  if (typeof manifest.type !== "string" || !TYPE_PATTERN.test(manifest.type)) throw new Error("Invalid component type in " + manifestPath);
  for (const field of ["name","version","category"]) {
    if (typeof manifest[field] !== "string" || !manifest[field].trim()) throw new Error("Missing required manifest field '" + field + "' in " + manifestPath);
  }
  if (typeof manifest.enabled !== "boolean") throw new Error("Manifest field 'enabled' must be boolean in " + manifestPath);
  if (manifest.entrypoint !== undefined && (typeof manifest.entrypoint !== "string" || !manifest.entrypoint.trim() || isAbsolute(manifest.entrypoint))) {
    throw new TypeError("Manifest entrypoint must be a non-empty relative path in " + manifestPath);
  }
  for (const field of ["tags","keywords","capabilities","dependencies"]) {
    if (manifest[field] !== undefined && (!Array.isArray(manifest[field]) || !manifest[field].every((item) => typeof item === "string"))) {
      throw new TypeError("Manifest field '" + field + "' must be an array of strings in " + manifestPath);
    }
  }
  if (manifest.type === "agent") {
    if (typeof manifest.agent_key !== "string" || !manifest.agent_key.trim()) throw new Error("Agent manifests require agent_key: " + manifestPath);
    if (!manifest.entrypoint || typeof manifest.export !== "string" || !manifest.export.trim()) throw new Error("Agent manifests require entrypoint and named export: " + manifestPath);
  }
  return manifest;
}

async function discoverManifestFiles(rootDirectory) {
  const found = [];
  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a,b) => a.name.localeCompare(b.name));
    if (entries.some((entry) => entry.isFile() && entry.name === "component.json")) found.push(resolve(directory,"component.json"));
    for (const entry of entries) {
      if (!entry.isDirectory() || IGNORED_DIRECTORIES.has(entry.name) || entry.name.startsWith(".")) continue;
      await walk(resolve(directory,entry.name));
    }
  }
  await walk(rootDirectory);
  return found;
}

function resolveEntrypoint(componentDirectory, entrypoint) {
  const resolved = resolve(componentDirectory,entrypoint);
  const relativePath = relative(componentDirectory,resolved);
  if (!relativePath || relativePath === ".." || relativePath.startsWith(".." + sep) || isAbsolute(relativePath)) {
    throw new Error("Component entrypoint must stay inside its component directory");
  }
  return resolved;
}

function resolveWithinRoot(rootDirectory, pathValue, label = "catalog path") {
  if (typeof pathValue !== "string" || !pathValue.trim() || isAbsolute(pathValue)) {
    throw new TypeError(label + " must be a non-empty relative path");
  }
  const resolved = resolve(rootDirectory,pathValue);
  const relativePath = relative(rootDirectory,resolved);
  if (!relativePath || relativePath === ".." || relativePath.startsWith(".." + sep) || isAbsolute(relativePath)) {
    throw new Error(label + " must stay inside the repository root");
  }
  return resolved;
}

export class ComponentRegistry {
  constructor({identityRegistry = null} = {}) {
    this.components = new Map();
    this.loadErrors = [];
    this.identityRegistry = identityRegistry;
  }

  setIdentityRegistry(identityRegistry) {
    if (identityRegistry !== null && typeof identityRegistry.get !== "function") {
      throw new TypeError("identityRegistry must implement get()");
    }
    this.identityRegistry = identityRegistry;
    for (const [id, component] of this.components) {
      const fileIdentity = component.entrypointPath && identityRegistry
        ? identityRegistry.get(component.entrypointPath)
        : null;
      this.components.set(id,Object.freeze({
        ...component,
        fileIdentity:fileIdentity ? Object.freeze({
          fileId:fileIdentity.file_id||fileIdentity.fileId||null,
          stableId:fileIdentity.stable_id||fileIdentity.stableId||null,
          path:fileIdentity.path||null,
          entityClass:fileIdentity.entity_class||fileIdentity.entityClass||null,
          domain:fileIdentity.domain||null
        }) : null
      }));
    }
    return this;
  }

  clear() {
    this.components.clear();
    this.loadErrors = [];
    return this;
  }

  register({manifest,instance=null,manifestPath=null,entrypointPath=null,fileIdentity=null}) {
    validateManifest(manifest,manifestPath || manifest?.id || "<memory>");
    if (!manifest.enabled) throw new Error("Disabled components cannot be registered: " + manifest.id);
    if (this.components.has(manifest.id)) throw new Error("Duplicate component id: " + manifest.id);
    const record = Object.freeze({
      id:manifest.id,type:manifest.type,name:manifest.name,category:manifest.category,
      version:manifest.version,enabled:manifest.enabled,manifest,instance,manifestPath,entrypointPath,
      fileIdentity:fileIdentity?Object.freeze({
        fileId:fileIdentity.file_id||fileIdentity.fileId||null,
        stableId:fileIdentity.stable_id||fileIdentity.stableId||null,
        path:fileIdentity.path||null,
        entityClass:fileIdentity.entity_class||fileIdentity.entityClass||null,
        domain:fileIdentity.domain||null
      }):null
    });
    this.components.set(record.id,record);
    return record;
  }

  get(id) { return this.components.get(id) || null; }

  list({type,enabledOnly=false}={}) {
    return [...this.components.values()].filter((component) =>
      (!type || component.type === type) && (!enabledOnly || component.enabled)
    );
  }

  search(query,{type}={}) {
    const needle = String(query || "").trim().toLocaleLowerCase();
    if (!needle) return [];
    const values = (value) => Array.isArray(value) ? value : [];
    return this.list({type,enabledOnly:true}).filter(({manifest}) => {
      const haystack = [manifest.id,manifest.name,manifest.description || "",manifest.category,
        ...values(manifest.tags),...values(manifest.keywords),...values(manifest.capabilities)
      ].join(" ").toLocaleLowerCase();
      return haystack.includes(needle);
    });
  }

  async loadFromCatalog({catalogIndexPath,repositoryRoot,identityRegistry=this.identityRegistry} = {}) {
    if (identityRegistry !== this.identityRegistry) this.setIdentityRegistry(identityRegistry);
    if (typeof catalogIndexPath !== "string" || !catalogIndexPath.trim()) {
      throw new TypeError("catalogIndexPath is required");
    }

    const indexPath = resolve(catalogIndexPath);
    const root = resolve(repositoryRoot || resolve(dirname(indexPath),".."));
    const index = JSON.parse(await readFile(indexPath,"utf8"));
    if (!index || typeof index !== "object" || Array.isArray(index)) {
      throw new TypeError("Catalog index must be a JSON object");
    }
    const descriptors = Array.isArray(index.runtime_components) ? index.runtime_components : null;
    let legacyCatalog = null;
    if (!descriptors) {
      if (typeof index.discovered_components !== "string") {
        throw new Error("Catalog index must contain runtime_components");
      }
      const catalogPath = resolveWithinRoot(root,index.discovered_components,"discovered_components");
      legacyCatalog = JSON.parse(await readFile(catalogPath,"utf8"));
      if (!legacyCatalog || typeof legacyCatalog !== "object" || !Array.isArray(legacyCatalog.components)) {
        throw new TypeError("Discovered component catalog must contain a components array");
      }
    }
    const catalogComponents = descriptors || legacyCatalog.components;
    const report = {
      source:"catalog-index",
      indexPath, discovered:catalogComponents.length, loaded:[], skipped:[], errors:[]
    };

    for (const descriptor of catalogComponents) {
      try {
        if (!descriptor || typeof descriptor !== "object" || Array.isArray(descriptor)) {
          throw new TypeError("Catalog component entry must be an object");
        }
        const manifestPath = descriptors
          ? indexPath + "#runtime_components/" + String(descriptor.id || "unknown")
          : resolveWithinRoot(root,descriptor.manifest_path,"manifest_path");
        const manifest = descriptors
          ? validateManifest(descriptor,manifestPath)
          : validateManifest(JSON.parse(await readFile(manifestPath,"utf8")),manifestPath);
        if (descriptor.id !== manifest.id || descriptor.type !== manifest.type ||
            descriptor.enabled !== manifest.enabled) {
          throw new Error("Catalog entry is stale or does not match its runtime descriptor");
        }
        if (!manifest.enabled) {
          report.skipped.push({id:manifest.id,reason:"disabled"});
          continue;
        }
        if (this.components.has(manifest.id)) {
          report.skipped.push({id:manifest.id,reason:"already-loaded"});
          continue;
        }

        let instance = null;
        let entrypointPath = null;
        if (manifest.entrypoint) {
          const componentDirectory = resolveWithinRoot(root,descriptor.component_path,"component_path");
          entrypointPath = resolveEntrypoint(componentDirectory,manifest.entrypoint);
          if (descriptor.entrypoint_path !== null && descriptor.entrypoint_path !== undefined) {
            const declaredEntrypoint = resolveWithinRoot(root,descriptor.entrypoint_path,"entrypoint_path");
            if (entrypointPath !== declaredEntrypoint) {
              throw new Error("Catalog entrypoint path does not match its runtime descriptor");
            }
          }
          const namespace = await import(pathToFileURL(entrypointPath).href);
          const exportName = manifest.export || "default";
          instance = exportName === "*" ? namespace : namespace[exportName];
          if (instance === undefined) throw new Error("Export '" + exportName + "' not found in " + manifest.entrypoint);
        } else if (descriptor.entrypoint_path !== null && descriptor.entrypoint_path !== undefined) {
          throw new Error("Catalog declares an entrypoint for a metadata-only component");
        }

        const fileIdentity = entrypointPath && this.identityRegistry ? this.identityRegistry.get(entrypointPath) : null;
        const record = this.register({manifest,instance,manifestPath,entrypointPath,fileIdentity});
        report.loaded.push({id:record.id,type:record.type,name:record.name,fileId:record.fileIdentity?.fileId||null,stableFileId:record.fileIdentity?.stableId||null});
      } catch (error) {
        report.errors.push({
          id:descriptor?.id ?? null,
          manifest_path:descriptor?.manifest_path ?? null,
          error:error instanceof Error ? error.message : String(error)
        });
      }
    }

    this.loadErrors = report.errors;
    return report;
  }

  async loadFromDirectory(rootDirectory) {
    const report = {discovered:0,loaded:[],skipped:[],errors:[]};
    const manifestFiles = await discoverManifestFiles(resolve(rootDirectory));
    report.discovered = manifestFiles.length;
    for (const manifestPath of manifestFiles) {
      try {
        const manifest = validateManifest(JSON.parse(await readFile(manifestPath,"utf8")),manifestPath);
        if (!manifest.enabled) {
          report.skipped.push({id:manifest.id,reason:"disabled"});
          continue;
        }
        if (this.components.has(manifest.id)) {
          report.skipped.push({id:manifest.id,reason:"already-loaded"});
          continue;
        }
        let instance = null;
        let entrypointPath = null;
        if (manifest.entrypoint) {
          const componentDirectory = resolve(manifestPath,"..");
          entrypointPath = resolveEntrypoint(componentDirectory,manifest.entrypoint);
          const namespace = await import(pathToFileURL(entrypointPath).href);
          const exportName = manifest.export || "default";
          instance = exportName === "*" ? namespace : namespace[exportName];
          if (instance === undefined) throw new Error("Export '" + exportName + "' not found in " + manifest.entrypoint);
        }
        const fileIdentity = entrypointPath && this.identityRegistry ? this.identityRegistry.get(entrypointPath) : null;
        const record = this.register({manifest,instance,manifestPath,entrypointPath,fileIdentity});
        report.loaded.push({id:record.id,type:record.type,name:record.name,fileId:record.fileIdentity?.fileId||null,stableFileId:record.fileIdentity?.stableId||null});
      } catch (error) {
        report.errors.push({manifest_path:manifestPath,error:error instanceof Error ? error.message : String(error)});
      }
    }
    this.loadErrors = report.errors;
    return report;
  }
}

export const componentRegistry = new ComponentRegistry();

/**
 * Shared local core for AI/agent components.
 * Global services are host-injected; mutable request data stays in run contexts.
 */
export class OpenMindCore {
  constructor({registry = componentRegistry,parent = null,id = "openmind-core"} = {}) {
    if (!registry || typeof registry.list !== "function" || typeof registry.get !== "function") {
      throw new TypeError("registry must implement list() and get()");
    }
    if (typeof id !== "string" || !id.trim()) throw new TypeError("core id is required");
    if (parent !== null && !(parent instanceof OpenMindCore)) throw new TypeError("parent must be an OpenMindCore");
    this.id = id.trim();
    this.registry = registry;
    this.parent = parent;
    this.services = new Map();
  }

  registerService(name, service, {replace = false} = {}) {
    if (typeof name !== "string" || !name.trim()) throw new TypeError("service name is required");
    if (service === undefined) throw new TypeError("service must not be undefined");
    if (this.services.has(name) && replace !== true) throw new Error("Shared service already exists: " + name);
    this.services.set(name,service);
    return this;
  }

  getService(name) {
    if (this.services.has(name)) return this.services.get(name);
    return this.parent ? this.parent.getService(name) : null;
  }

  listServices() {
    const inherited = this.parent ? this.parent.listServices() : new Map();
    for (const [name,service] of this.services) inherited.set(name,service);
    return inherited;
  }

  createChildCore({id,registry = this.registry} = {}) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("child core id is required");
    return new OpenMindCore({registry,parent:this,id:id.trim()});
  }

  unregisterService(name) {
    return this.services.delete(name);
  }

  listComponents(options = {}) {
    return this.registry.list(options);
  }

  searchComponents(query, options = {}) {
    return this.registry.search(query,options);
  }

  createRunContext({principal = null,requestId = null,signal = null,metadata = {}} = {}) {
    if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
      throw new TypeError("metadata must be an object");
    }
    return Object.freeze({
      core:this,
      registry:this.registry,
      services:this.listServices(),
      principal,
      requestId,
      signal,
      shared:new Map(),
      metadata:Object.freeze({...metadata})
    });
  }
}

export const openMindCore = new OpenMindCore({registry:componentRegistry});
export {validateManifest,discoverManifestFiles};
