import {createHash, randomUUID} from "node:crypto";

const GENESIS = "GENESIS";
const DECISIONS = new Set(["allowed", "denied", "approval_required", "failed"]);
const ID = /^[a-z0-9][a-z0-9._:-]{0,127}$/;
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const validId = value => typeof value === "string" && ID.test(value);

function hashEntry(event) {
  return createHash("sha256").update(JSON.stringify([
    event.eventId, event.scopeId, event.sequence, event.actorId, event.eventType,
    event.actionId, ...(event.requestId ? [event.requestId] : []), event.capability, event.decision, event.reasonCode,
    event.recordedAt, event.previousHash,
    ...(event.planDigest || event.approvalId ? [event.planDigest ?? null, event.approvalId ?? null] : [])
  ])).digest("hex");
}

function normalizeEvent(input, clock) {
  if (!isRecord(input)) throw new TypeError("event must be an object");
  const allowed = new Set(["eventId", "scopeId", "actorId", "eventType", "actionId", "requestId", "capability", "decision", "reasonCode", "recordedAt", "planDigest", "approvalId"]);
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new TypeError("unsupported audit field: " + key);
  const event = {
    eventId: input.eventId ?? randomUUID().toLowerCase(),
    scopeId: input.scopeId, actorId: input.actorId, eventType: input.eventType,
    actionId: input.actionId, ...(input.requestId === undefined ? {} : {requestId: input.requestId}), capability: input.capability, decision: input.decision,
    reasonCode: input.reasonCode, recordedAt: input.recordedAt ?? clock().toISOString(),
    planDigest: input.planDigest ?? null, approvalId: input.approvalId ?? null
  };
  for (const [key, value] of Object.entries(event)) {
    if (key === "decision") {
      if (!DECISIONS.has(value)) throw new TypeError("decision is unsupported");
    } else if (key === "recordedAt") {
      if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) throw new TypeError("recordedAt must be a valid date");
    } else if (key === "planDigest") {
      if (value !== null && !/^[a-f0-9]{64}$/.test(value)) throw new TypeError("planDigest must be a SHA-256 hex digest");
    } else if (key === "approvalId") {
      if (value !== null && !validId(value)) throw new TypeError("approvalId must be a normalized identifier");
    } else if (!validId(value)) throw new TypeError(key + " must be a normalized identifier");
  }
  return event;
}

/**
 * Shared PostgreSQL audit ledger. A row lock on the per-scope head serializes
 * appends across processes/instances. The caller supplies a PostgreSQL-compatible
 * pool (for example pg.Pool); this module intentionally adds no hidden driver.
 */
export class PostgresAuditLedger {
  constructor({pool, clock = () => new Date(), tablePrefix = "openmind"} = {}) {
    if (!pool || typeof pool.connect !== "function") throw new TypeError("pool must implement connect()");
    if (typeof clock !== "function") throw new TypeError("clock must be a function");
    if (typeof tablePrefix !== "string" || !/^[a-z][a-z0-9_]{0,30}$/.test(tablePrefix)) throw new TypeError("tablePrefix is invalid");
    this.pool = pool;
    this.clock = clock;
    this.headsTable = tablePrefix + "_audit_heads";
    this.eventsTable = tablePrefix + "_audit_events";
  }

  async initialize() {
    const client = await this.pool.connect();
    try {
      await client.query(`CREATE TABLE IF NOT EXISTS ${this.headsTable} (scope_id VARCHAR(128) PRIMARY KEY, head_hash CHAR(64) NOT NULL, event_count BIGINT NOT NULL DEFAULT 0)`);
      await client.query(`CREATE TABLE IF NOT EXISTS ${this.eventsTable} (scope_id VARCHAR(128) NOT NULL, sequence BIGINT NOT NULL, event_id VARCHAR(128) NOT NULL UNIQUE, actor_id VARCHAR(128) NOT NULL, event_type VARCHAR(128) NOT NULL, action_id VARCHAR(128) NOT NULL, capability VARCHAR(128) NOT NULL, decision VARCHAR(32) NOT NULL, reason_code VARCHAR(128) NOT NULL, recorded_at TIMESTAMPTZ NOT NULL, previous_hash VARCHAR(64) NOT NULL, hash CHAR(64) NOT NULL, plan_digest VARCHAR(64), approval_id VARCHAR(128), request_id VARCHAR(128), PRIMARY KEY(scope_id, sequence))`);
      await client.query(`ALTER TABLE ${this.eventsTable} ADD COLUMN IF NOT EXISTS plan_digest VARCHAR(64)`);
      await client.query(`ALTER TABLE ${this.eventsTable} ADD COLUMN IF NOT EXISTS approval_id VARCHAR(128)`);
      await client.query(`ALTER TABLE ${this.eventsTable} ADD COLUMN IF NOT EXISTS request_id VARCHAR(128)`);
      await client.query(`CREATE INDEX IF NOT EXISTS ${this.eventsTable}_scope_recorded_idx ON ${this.eventsTable}(scope_id, recorded_at DESC)`);
      return {ok: true, tables: [this.headsTable, this.eventsTable]};
    } finally { client.release(); }
  }

  async record(input = {}) {
    const base = normalizeEvent(input, this.clock);
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(`INSERT INTO ${this.headsTable}(scope_id, head_hash, event_count) VALUES($1, $2, 0) ON CONFLICT(scope_id) DO NOTHING`, [base.scopeId, GENESIS]);
      const headResult = await client.query(`SELECT head_hash, event_count FROM ${this.headsTable} WHERE scope_id = $1 FOR UPDATE`, [base.scopeId]);
      const head = headResult.rows?.[0];
      if (!head) throw new Error("audit chain head could not be locked");
      const sequence = Number(head.event_count) + 1;
      if (!Number.isSafeInteger(sequence) || sequence < 1) throw new Error("audit sequence is invalid");
      const event = {...base, sequence, previousHash: String(head.head_hash).trim()};
      event.hash = hashEntry(event);
      await client.query(
        `INSERT INTO ${this.eventsTable}(scope_id, sequence, event_id, actor_id, event_type, action_id, capability, decision, reason_code, recorded_at, previous_hash, hash, plan_digest, approval_id, request_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [event.scopeId, event.sequence, event.eventId, event.actorId, event.eventType, event.actionId, ...(event.requestId ? [event.requestId] : []), event.capability, event.decision, event.reasonCode, event.recordedAt, event.previousHash, event.hash, event.planDigest, event.approvalId, event.requestId ?? null]
      );
      const update = await client.query(
        `UPDATE ${this.headsTable} SET head_hash=$2, event_count=$3 WHERE scope_id=$1 AND head_hash=$4 RETURNING event_count`,
        [event.scopeId, event.hash, event.sequence, event.previousHash]
      );
      if (update.rowCount !== 1) throw new Error("audit chain head changed during append");
      await client.query("COMMIT");
      return {recorded: true, eventId: event.eventId, sequence, hash: event.hash, count: sequence};
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch {}
      throw error;
    } finally { client.release(); }
  }

  async healthCheck() {
    try {
      const tables = await this.pool.query(
        "SELECT to_regclass($1) AS events_table, to_regclass($2) AS heads_table",
        [this.eventsTable, this.headsTable]
      );
      const row = tables.rows?.[0];
      if (!row?.events_table || !row?.heads_table) {
        return {ok: false, status: "schema_unavailable", code: "AUDIT_LEDGER_SCHEMA_MISSING"};
      }
      const privileges = await this.pool.query(
        `SELECT
          has_table_privilege(current_user, to_regclass($1), 'SELECT') AS events_select,
          has_table_privilege(current_user, to_regclass($1), 'INSERT') AS events_insert,
          has_table_privilege(current_user, to_regclass($1), 'UPDATE') AS events_update,
          has_table_privilege(current_user, to_regclass($1), 'DELETE') AS events_delete,
          has_table_privilege(current_user, to_regclass($2), 'SELECT') AS heads_select,
          has_table_privilege(current_user, to_regclass($2), 'INSERT') AS heads_insert,
          has_table_privilege(current_user, to_regclass($2), 'UPDATE') AS heads_update,
          has_table_privilege(current_user, to_regclass($2), 'DELETE') AS heads_delete,
          NOT runtime_role.rolsuper AND NOT runtime_role.rolcreaterole AND NOT runtime_role.rolcreatedb
            AND NOT runtime_role.rolreplication AND NOT runtime_role.rolbypassrls AS role_restricted,
          NOT has_schema_privilege(current_user, 'public', 'CREATE') AS schema_create_denied
        FROM pg_roles AS runtime_role
        WHERE runtime_role.rolname = current_user`,
        [this.eventsTable, this.headsTable]
      );
      const access = privileges.rows?.[0];
      if (!access) return {ok: false, status: "role_unavailable", code: "AUDIT_LEDGER_ROLE_UNAVAILABLE"};
      const checks = {
        eventsReadable: access.events_select === true,
        eventsAppendOnly: access.events_insert === true && access.events_update === false && access.events_delete === false,
        headsReadable: access.heads_select === true,
        headsWritable: access.heads_insert === true && access.heads_update === true && access.heads_delete === false,
        roleRestricted: access.role_restricted === true,
        schemaDdlDenied: access.schema_create_denied === true
      };
      const ok = Object.values(checks).every(Boolean);
      return {
        ok,
        status: ok ? "ready" : "privilege_mismatch",
        code: ok ? null : "AUDIT_LEDGER_PRIVILEGE_MISMATCH",
        checks
      };
    } catch (error) {
      return {
        ok: false,
        status: "unavailable",
        code: "AUDIT_LEDGER_UNAVAILABLE",
        causeCode: typeof error?.code === "string" ? error.code : "UNKNOWN"
      };
    }
  }

  async list({scopeId, limit = 100} = {}) {
    if (!validId(scopeId)) throw new TypeError("scopeId is required");
    if (!Number.isInteger(limit) || limit < 1 || limit > 10000) throw new RangeError("limit must be between 1 and 10000");
    const result = await this.pool.query(
      `SELECT scope_id, sequence, event_id, actor_id, event_type, action_id, capability, decision, reason_code, recorded_at, previous_hash, hash, plan_digest, approval_id, request_id FROM ${this.eventsTable} WHERE scope_id=$1 ORDER BY sequence DESC LIMIT $2`,
      [scopeId, limit]
    );
    return (result.rows || []).map(row => ({
      scopeId: row.scope_id, sequence: Number(row.sequence), eventId: row.event_id,
      actorId: row.actor_id, eventType: row.event_type, actionId: row.action_id,
      capability: row.capability, decision: row.decision, reasonCode: row.reason_code,
      recordedAt: new Date(row.recorded_at).toISOString(), previousHash: row.previous_hash, hash: row.hash,
      planDigest: row.plan_digest || null, approvalId: row.approval_id || null, requestId: row.request_id || null
    }));
  }

  async verify({scopeId} = {}) {
    if (!validId(scopeId)) throw new TypeError("scopeId is required");
    const result = await this.pool.query(
      `SELECT scope_id, sequence, event_id, actor_id, event_type, action_id, capability, decision, reason_code, recorded_at, previous_hash, hash, plan_digest, approval_id, request_id FROM ${this.eventsTable} WHERE scope_id=$1 ORDER BY sequence ASC`,
      [scopeId]
    );
    let previous = GENESIS;
    let sequence = 0;
    for (const row of result.rows || []) {
      sequence += 1;
      const event = {
        eventId: row.event_id, scopeId: row.scope_id, sequence: Number(row.sequence),
        actorId: row.actor_id, eventType: row.event_type, actionId: row.action_id,
        capability: row.capability, decision: row.decision, reasonCode: row.reason_code,
        recordedAt: new Date(row.recorded_at).toISOString(), previousHash: String(row.previous_hash).trim(),
        planDigest: row.plan_digest || null, approvalId: row.approval_id || null, ...(row.request_id ? {requestId: row.request_id} : {})
      };
      const storedHash = String(row.hash).trim();
      if (event.sequence !== sequence || event.previousHash !== previous || storedHash !== hashEntry(event)) {
        return {valid: false, count: sequence - 1, failedSequence: sequence, headHash: previous};
      }
      previous = storedHash;
    }
    const headResult = await this.pool.query(`SELECT head_hash, event_count FROM ${this.headsTable} WHERE scope_id=$1`, [scopeId]);
    const head = headResult.rows?.[0];
    if ((Number(head?.event_count || 0) !== sequence) || (head?.head_hash ? String(head.head_hash).trim() : GENESIS) !== previous) {
      return {valid: false, count: sequence, failedSequence: sequence + 1, headHash: previous};
    }
    return {valid: true, count: sequence, headHash: previous};
  }
}

export default PostgresAuditLedger;
