import { readdir, readFile } from "node:fs/promises";
import { resolve, relative, isAbsolute, sep } from "node:path";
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

export class ComponentRegistry {
  constructor() {
    this.components = new Map();
    this.loadErrors = [];
  }

  register({manifest,instance=null,manifestPath=null}) {
    validateManifest(manifest,manifestPath || manifest?.id || "<memory>");
    if (!manifest.enabled) throw new Error("Disabled components cannot be registered: " + manifest.id);
    if (this.components.has(manifest.id)) throw new Error("Duplicate component id: " + manifest.id);
    const record = Object.freeze({
      id:manifest.id,type:manifest.type,name:manifest.name,category:manifest.category,
      version:manifest.version,enabled:manifest.enabled,manifest,instance,manifestPath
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
        if (manifest.entrypoint) {
          const componentDirectory = resolve(manifestPath,"..");
          const entrypointPath = resolveEntrypoint(componentDirectory,manifest.entrypoint);
          const namespace = await import(pathToFileURL(entrypointPath).href);
          const exportName = manifest.export || "default";
          instance = exportName === "*" ? namespace : namespace[exportName];
          if (instance === undefined) throw new Error("Export '" + exportName + "' not found in " + manifest.entrypoint);
        }
        const record = this.register({manifest,instance,manifestPath});
        report.loaded.push({id:record.id,type:record.type,name:record.name});
      } catch (error) {
        report.errors.push({manifest_path:manifestPath,error:error instanceof Error ? error.message : String(error)});
      }
    }
    this.loadErrors = report.errors;
    return report;
  }
}

export const componentRegistry = new ComponentRegistry();
export {validateManifest,discoverManifestFiles};
