import { copyFile, mkdir, readFile, rename, open } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const clone = (value) => JSON.parse(JSON.stringify(value));

export class VersionedStateStore {
  constructor({
    filePath,
    schemaVersion = 1,
    defaultData = {},
    validate = () => true,
    migrations = {}
  } = {}) {
    if (typeof filePath !== "string" || !filePath.trim()) throw new TypeError("filePath is required");
    if (!Number.isInteger(schemaVersion) || schemaVersion < 1) throw new RangeError("schemaVersion must be a positive integer");
    if (typeof validate !== "function") throw new TypeError("validate must be a function");

    this.filePath = resolve(filePath);
    this.tempPath = this.filePath + ".tmp";
    this.backupPath = this.filePath + ".bak";
    this.schemaVersion = schemaVersion;
    this.defaultData = clone(defaultData);
    this.validate = validate;
    this.migrations = new Map(
      Object.entries(migrations).map(([version, migration]) => [Number(version), migration])
    );
  }

  async _readCandidate(path) {
    const raw = await readFile(path, "utf8");
    const envelope = JSON.parse(raw);
    if (!isRecord(envelope)) throw new TypeError("Save envelope must be a JSON object");
    if (!Number.isInteger(envelope.schemaVersion) || envelope.schemaVersion < 1) {
      throw new TypeError("Save envelope has an invalid schemaVersion");
    }
    if (!isRecord(envelope.data)) throw new TypeError("Save envelope data must be a JSON object");
    if (envelope.schemaVersion > this.schemaVersion) {
      throw new Error("Save was written by a newer schema version");
    }

    let version = envelope.schemaVersion;
    let data = clone(envelope.data);
    while (version < this.schemaVersion) {
      const migrate = this.migrations.get(version);
      if (typeof migrate !== "function") throw new Error("Missing migration from schema version " + version);
      data = migrate(clone(data));
      if (!isRecord(data)) throw new TypeError("Migration must return a JSON object");
      version += 1;
    }

    const valid = this.validate(data);
    if (valid !== true) throw new Error(typeof valid === "string" ? valid : "Saved state failed validation");
    return { data, schemaVersion: this.schemaVersion, savedAt: envelope.savedAt ?? null };
  }

  async load() {
    const errors = [];
    const candidates = [
      ["primary", this.filePath],
      ["backup", this.backupPath],
      ["temporary", this.tempPath]
    ];

    for (const [source, path] of candidates) {
      try {
        const result = await this._readCandidate(path);
        return {
          data: clone(result.data),
          source,
          recovered: source !== "primary",
          schemaVersion: result.schemaVersion,
          savedAt: result.savedAt,
          errors
        };
      } catch (error) {
        if (error?.code !== "ENOENT") {
          errors.push({ source, message: error instanceof Error ? error.message : String(error) });
        }
      }
    }

    return {
      data: clone(this.defaultData),
      source: "defaults",
      recovered: false,
      schemaVersion: this.schemaVersion,
      savedAt: null,
      errors
    };
  }

  async save(data) {
    if (!isRecord(data)) throw new TypeError("state data must be a JSON object");
    const snapshot = clone(data);
    const valid = this.validate(snapshot);
    if (valid !== true) throw new Error(typeof valid === "string" ? valid : "State failed validation");

    await mkdir(dirname(this.filePath), { recursive: true });
    const payload = JSON.stringify({
      schemaVersion: this.schemaVersion,
      savedAt: new Date().toISOString(),
      data: snapshot
    }, null, 2) + "\n";

    const handle = await open(this.tempPath, "w", 0o600);
    try {
      await handle.writeFile(payload, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }

    let primaryIsValid = false;
    try {
      await this._readCandidate(this.filePath);
      primaryIsValid = true;
    } catch {
      // Keep the last known-good backup when the current primary is missing or invalid.
    }
    if (primaryIsValid) await copyFile(this.filePath, this.backupPath);

    await rename(this.tempPath, this.filePath);
    return { saved: true, filePath: this.filePath, schemaVersion: this.schemaVersion };
  }
}

export default VersionedStateStore;
