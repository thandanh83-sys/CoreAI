import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = (value) => JSON.parse(JSON.stringify(value));

export class JsonContentRegistry {
  constructor({ onDuplicate = "keep-first" } = {}) {
    if (!["error", "keep-first", "replace"].includes(onDuplicate)) {
      throw new TypeError("onDuplicate must be error, keep-first, or replace");
    }
    this.onDuplicate = onDuplicate;
    this.buckets = new Map();
  }

  _bucket(name = "default") {
    if (typeof name !== "string" || !name.trim()) throw new TypeError("bucket must be a non-empty string");
    if (!this.buckets.has(name)) this.buckets.set(name, new Map());
    return this.buckets.get(name);
  }

  register(record, { bucket = "default", source = null } = {}) {
    if (!isRecord(record)) throw new TypeError("Content record must be a JSON object");
    if (typeof record.id !== "string" || !record.id.trim()) {
      throw new TypeError("Content record must contain a non-empty string id");
    }

    const entries = this._bucket(bucket);
    if (entries.has(record.id)) {
      if (this.onDuplicate === "error") throw new Error("Duplicate content id: " + record.id);
      if (this.onDuplicate === "keep-first") return false;
    }
    entries.set(record.id, { record: clone(record), source });
    return true;
  }

  get(id, { bucket = "default" } = {}) {
    const entry = this._bucket(bucket).get(id);
    return entry ? clone(entry.record) : null;
  }

  list({ bucket = "default" } = {}) {
    return [...this._bucket(bucket).values()]
      .map(({ record }) => clone(record))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  has(id, { bucket = "default" } = {}) {
    return this._bucket(bucket).has(id);
  }

  search(query, { bucket = "default" } = {}) {
    const needle = String(query ?? "").trim().toLocaleLowerCase();
    if (!needle) return [];
    return this.list({ bucket }).filter(record => {
      const values = [
        record.id,
        record.name,
        record.title,
        record.description,
        ...(Array.isArray(record.tags) ? record.tags : []),
        ...(Array.isArray(record.keywords) ? record.keywords : [])
      ];
      return values.filter(value => typeof value === "string")
        .some(value => value.toLocaleLowerCase().includes(needle));
    });
  }

  async loadFromDirectory(rootDirectory, { bucket = "default", recursive = true } = {}) {
    const root = resolve(rootDirectory);
    const report = { root, scanned: 0, loaded: [], duplicates: [], errors: [] };

    const walk = async directory => {
      let entries;
      try {
        entries = await readdir(directory, { withFileTypes: true });
      } catch (error) {
        report.errors.push({ path: directory, message: error instanceof Error ? error.message : String(error) });
        return;
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        if (entry.name.startsWith(".")) continue;
        const path = resolve(directory, entry.name);
        if (entry.isDirectory()) {
          if (recursive) await walk(path);
          continue;
        }
        if (!entry.isFile() || !entry.name.toLocaleLowerCase().endsWith(".json")) continue;
        report.scanned += 1;
        try {
          const record = JSON.parse(await readFile(path, "utf8"));
          const loaded = this.register(record, { bucket, source: path });
          if (loaded) report.loaded.push({ id: record.id, path });
          else report.duplicates.push({ id: record.id, path, policy: this.onDuplicate });
        } catch (error) {
          report.errors.push({ path, message: error instanceof Error ? error.message : String(error) });
        }
      }
    };

    await walk(root);
    return report;
  }
}

export default JsonContentRegistry;
