import { readdir, readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = value => JSON.parse(JSON.stringify(value));

function safeChild(root, relativePath) {
  if (typeof relativePath !== "string" || !relativePath.trim() || isAbsolute(relativePath)) {
    throw new TypeError("Collection paths must be non-empty relative paths");
  }
  const target = resolve(root, relativePath);
  const rel = relative(root, target);
  if (!rel || rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
    throw new Error("Collection path must stay inside rootDirectory");
  }
  return target;
}

export class CachedJsonDataHub {
  constructor({ rootDirectory, collections = {}, configFiles = {} } = {}) {
    if (typeof rootDirectory !== "string" || !rootDirectory.trim()) {
      throw new TypeError("rootDirectory is required");
    }
    if (!isRecord(collections) || !isRecord(configFiles)) {
      throw new TypeError("collections and configFiles must be objects");
    }
    this.rootDirectory = resolve(rootDirectory);
    this.collections = { ...collections };
    this.configFiles = { ...configFiles };
    this.cache = new Map();
    for (const [key, path] of Object.entries(this.collections)) {
      if (!/^[a-z][a-z0-9_-]*$/.test(key)) throw new TypeError("Invalid collection key: " + key);
      safeChild(this.rootDirectory, path);
    }
    for (const [key, path] of Object.entries(this.configFiles)) {
      if (!/^[a-z][a-z0-9_-]*$/.test(key)) throw new TypeError("Invalid config key: " + key);
      safeChild(this.rootDirectory, path);
    }
  }

  async _resolveChild(relativePath) {
    const root = await realpath(this.rootDirectory);
    const target = await realpath(safeChild(this.rootDirectory, relativePath));
    const rel = relative(root, target);
    if (!rel || rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
      throw new Error("Resolved path must stay inside rootDirectory");
    }
    return target;
  }

  async _signature(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = entries.filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith(".json"))
      .map(entry => entry.name).sort((a, b) => a.localeCompare(b));
    const signature = [];
    for (const name of files) {
      const path = resolve(directory, name);
      const info = await stat(path);
      signature.push([name, info.size, info.mtimeMs]);
    }
    return { files, signature: JSON.stringify(signature) };
  }

  async collection(kind) {
    const relativePath = this.collections[kind];
    if (!relativePath) throw new RangeError("Unknown collection: " + kind);
    const directory = await this._resolveChild(relativePath);
    const { files, signature } = await this._signature(directory);
    const cached = this.cache.get(kind);
    if (cached?.signature === signature) return clone(cached.records);

    const records = {};
    for (const name of files) {
      const path = resolve(directory, name);
      const value = JSON.parse(await readFile(path, "utf8"));
      if (!isRecord(value)) throw new TypeError(path + " must contain a JSON object");
      records[name.slice(0, -5)] = value;
    }
    this.cache.set(kind, { signature, records });
    return clone(records);
  }

  async get(kind, id) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("id must be a non-empty string");
    const records = await this.collection(kind);
    return Object.prototype.hasOwnProperty.call(records, id) ? clone(records[id]) : null;
  }

  async config(key) {
    const relativePath = this.configFiles[key];
    if (!relativePath) throw new RangeError("Unknown config: " + key);
    const path = await this._resolveChild(relativePath);
    const value = JSON.parse(await readFile(path, "utf8"));
    if (!isRecord(value)) throw new TypeError(path + " must contain a JSON object");
    return clone(value);
  }

  async context({ project = null, runtime = null, settingsKey = null, includeItems = true } = {}) {
    const collections = {};
    for (const key of Object.keys(this.collections).sort()) {
      const records = await this.collection(key);
      const ids = Object.keys(records).sort();
      collections[key] = includeItems
        ? { count: ids.length, items: ids.map(id => ({ id, ...records[id] })) }
        : { count: ids.length, ids };
    }
    const result = { collections };
    if (project !== null) result.project = project;
    if (runtime !== null) result.runtime = runtime;
    if (settingsKey !== null) result.settings = await this.config(settingsKey);
    return result;
  }

  invalidate(kind = null) {
    if (kind === null) this.cache.clear();
    else this.cache.delete(kind);
    return this.cache.size;
  }
}

export default CachedJsonDataHub;
