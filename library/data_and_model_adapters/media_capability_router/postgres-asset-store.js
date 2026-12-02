import {Buffer} from "node:buffer";
import {createHash, randomUUID} from "node:crypto";

const MEDIA_TYPES = new Set(["image", "audio", "document"]);
const MIME_TYPES = Object.freeze({
  image: new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]),
  audio: new Set(["audio/mpeg", "audio/wav", "audio/x-wav", "audio/ogg", "audio/webm"]),
  document: new Set(["text/plain", "text/markdown", "text/csv", "application/json"])
});
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const digest = value => createHash("sha256").update(value).digest("hex");
const identity = value => digest(String(value ?? "unknown"));
const byteLength = value => Buffer.isBuffer(value) ? value.length : value instanceof Uint8Array ? value.byteLength : -1;

function principalScope(principal, tenantId = null) {
  if (!isRecord(principal) || !["user", "service"].includes(principal.type) ||
      typeof principal.id !== "string" || !principal.id.trim()) {
    throw new TypeError("a trusted principal is required");
  }
  const scope = tenantId ?? principal.tenantId ?? principal.scopeId ?? principal.id;
  if (typeof scope !== "string" || !scope.trim()) throw new TypeError("a tenant or principal scope is required");
  return {scopeId: identity(scope), ownerId: identity(principal.id)};
}

function safeFileName(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  return value.trim().replace(/[\/\\\u0000-\u001f\u007f]/g, "_").slice(0, 120) || null;
}

function validateContent(content, mediaType, contentType, maxBytes) {
  const size = byteLength(content);
  if (size < 1 || size > maxBytes) throw Object.assign(new Error("asset size is invalid"), {code: "MEDIA_ASSET_SIZE_INVALID"});
  if (!MEDIA_TYPES.has(mediaType) || !MIME_TYPES[mediaType].has(String(contentType || "").toLowerCase())) {
    throw Object.assign(new Error("asset media type is unsupported"), {code: "MEDIA_ASSET_TYPE_UNSUPPORTED"});
  }
  const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
  if (mediaType === "image") {
    const type = contentType.toLowerCase();
    const valid = type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) :
      type === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff :
      type === "image/gif" ? ["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString("ascii")) :
      type === "image/webp" ? bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP" : false;
    if (!valid) throw Object.assign(new Error("image signature does not match content type"), {code: "MEDIA_ASSET_SIGNATURE_MISMATCH"});
  } else if (mediaType === "audio") {
    const type = contentType.toLowerCase();
    const valid = type === "audio/mpeg" ? bytes.subarray(0, 3).toString("ascii") === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) :
      type === "audio/wav" || type === "audio/x-wav" ? bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WAVE" :
      type === "audio/ogg" ? bytes.subarray(0, 4).toString("ascii") === "OggS" :
      type === "audio/webm" ? bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3])) : false;
    if (!valid) throw Object.assign(new Error("audio signature does not match content type"), {code: "MEDIA_ASSET_SIGNATURE_MISMATCH"});
  } else {
    try { new TextDecoder("utf-8", {fatal: true}).decode(bytes); }
    catch { throw Object.assign(new Error("document is not valid UTF-8"), {code: "MEDIA_DOCUMENT_ENCODING_INVALID"}); }
  }
  return bytes;
}

/**
 * Tenant- and owner-scoped PostgreSQL asset storage for the built-in multimodal
 * path. The database stores opaque references and bytes; callers never choose
 * filesystem paths or upstream URLs. Runtime grants are SELECT/INSERT only.
 */
export class PostgresMediaAssetStore {
  constructor({pool, tableName = "openmind_media_assets", maxAssetBytes = 20 * 1024 * 1024} = {}) {
    if (!pool || typeof pool.query !== "function") throw new TypeError("pool must implement query()");
    if (typeof tableName !== "string" || !/^[a-z][a-z0-9_]{0,50}$/.test(tableName)) throw new TypeError("tableName is invalid");
    if (!Number.isSafeInteger(maxAssetBytes) || maxAssetBytes < 1 || maxAssetBytes > 64 * 1024 * 1024) throw new RangeError("maxAssetBytes is invalid");
    this.pool = pool;
    this.tableName = tableName;
    this.maxAssetBytes = maxAssetBytes;
  }

  async storeAsset({content, mediaType, contentType, fileName = null, tenantId = null, principal, requestId = null} = {}) {
    const {scopeId, ownerId} = principalScope(principal, tenantId);
    const bytes = validateContent(content, mediaType, String(contentType || "").toLowerCase(), this.maxAssetBytes);
    const assetId = randomUUID().toLowerCase();
    const sha256 = digest(bytes);
    await this.pool.query(
      `INSERT INTO ${this.tableName}(asset_id, scope_id, owner_id, media_type, content_type, file_name, content, sha256) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
      [assetId, scopeId, ownerId, mediaType, contentType.toLowerCase(), safeFileName(fileName), bytes, sha256]
    );
    return {assetId, mediaType, sha256, fileName: safeFileName(fileName), requestId: typeof requestId === "string" ? requestId : null};
  }

  async resolveAsset({assetId, mediaType, tenantId = null, principal} = {}) {
    if (typeof assetId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(assetId) || !MEDIA_TYPES.has(mediaType)) return null;
    const {scopeId, ownerId} = principalScope(principal, tenantId);
    const result = await this.pool.query(
      `SELECT asset_id, scope_id, media_type, content_type, file_name, content, sha256 FROM ${this.tableName} WHERE asset_id=$1 AND scope_id=$2 AND owner_id=$3 LIMIT 1`,
      [assetId, scopeId, ownerId]
    );
    const row = result.rows?.[0];
    if (!row || row.media_type !== mediaType) return null;
    const bytes = Buffer.isBuffer(row.content) ? row.content : Buffer.from(row.content || []);
    if (digest(bytes) !== String(row.sha256).trim()) throw Object.assign(new Error("stored asset digest mismatch"), {code: "MEDIA_ASSET_INTEGRITY_FAILED"});
    return {
      assetId: row.asset_id,
      scopeId: row.scope_id,
      mediaType: row.media_type,
      contentType: row.content_type,
      fileName: row.file_name || null,
      content: bytes
    };
  }

  async getAsset({assetId, tenantId = null, principal} = {}) {
    if (typeof assetId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(assetId)) return null;
    const {scopeId, ownerId} = principalScope(principal, tenantId);
    const result = await this.pool.query(
      `SELECT asset_id, scope_id, media_type, content_type, file_name, content, sha256 FROM ${this.tableName} WHERE asset_id=$1 AND scope_id=$2 AND owner_id=$3 LIMIT 1`,
      [assetId, scopeId, ownerId]
    );
    const row = result.rows?.[0];
    if (!row || !MEDIA_TYPES.has(row.media_type) || !MIME_TYPES[row.media_type].has(String(row.content_type || "").toLowerCase())) return null;
    const bytes = Buffer.isBuffer(row.content) ? row.content : Buffer.from(row.content || []);
    if (bytes.length < 1 || bytes.length > this.maxAssetBytes || digest(bytes) !== String(row.sha256).trim()) {
      throw Object.assign(new Error("stored asset digest or size mismatch"), {code: "MEDIA_ASSET_INTEGRITY_FAILED"});
    }
    return {
      assetId: row.asset_id,
      mediaType: row.media_type,
      contentType: row.content_type,
      fileName: row.file_name || null,
      content: bytes,
      sha256: row.sha256
    };
  }

  async healthCheck() {
    try {
      const table = await this.pool.query("SELECT to_regclass($1) AS asset_table", [this.tableName]);
      if (!table.rows?.[0]?.asset_table) return {ok: false, status: "schema_unavailable", code: "MEDIA_ASSET_SCHEMA_MISSING"};
      const privileges = await this.pool.query(
        `SELECT has_table_privilege(current_user, to_regclass($1), 'SELECT') AS can_select,
          has_table_privilege(current_user, to_regclass($1), 'INSERT') AS can_insert,
          has_table_privilege(current_user, to_regclass($1), 'UPDATE') AS can_update,
          has_table_privilege(current_user, to_regclass($1), 'DELETE') AS can_delete,
          NOT role.rolsuper AND NOT role.rolcreaterole AND NOT role.rolcreatedb
            AND NOT role.rolreplication AND NOT role.rolbypassrls AS role_restricted,
          NOT has_schema_privilege(current_user, 'public', 'CREATE') AS schema_create_denied
        FROM pg_roles AS role WHERE role.rolname=current_user`,
        [this.tableName]
      );
      const row = privileges.rows?.[0];
      const checks = {
        readable: row?.can_select === true,
        appendOnly: row?.can_insert === true && row?.can_update === false && row?.can_delete === false,
        roleRestricted: row?.role_restricted === true,
        schemaDdlDenied: row?.schema_create_denied === true
      };
      const ok = Object.values(checks).every(Boolean);
      return {ok, status: ok ? "ready" : "privilege_mismatch", code: ok ? null : "MEDIA_ASSET_PRIVILEGE_MISMATCH", checks};
    } catch {
      return {ok: false, status: "unavailable", code: "MEDIA_ASSET_STORE_UNAVAILABLE"};
    }
  }
}

export default PostgresMediaAssetStore;
