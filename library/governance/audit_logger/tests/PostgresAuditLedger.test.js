import test from "node:test";
import assert from "node:assert/strict";
import {PostgresAuditLedger} from "../postgres-ledger.js";

function fakePool() {
  const heads = new Map();
  const events = new Map();
  return {
    heads, events,
    async query(sql, values = []) {
      if (sql.includes("SELECT scope_id, sequence")) {
        const [scopeId] = values;
        const rows = [...(events.get(scopeId) || [])].sort((a,b) => a.sequence-b.sequence);
        return {rows: rows.map(row => ({...row, recorded_at: row.recordedAt}))};
      }
      if (sql.includes("SELECT head_hash, event_count")) {
        const [scopeId] = values;
        const head = heads.get(scopeId);
        return {rows: head ? [{head_hash: head.headHash, event_count: head.eventCount}] : []};
      }
      throw new Error("unexpected pool query: " + sql);
    },
    async connect() {
      return {
        async query(sql, values = []) {
          if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK" || sql.startsWith("CREATE TABLE") || sql.startsWith("ALTER TABLE") || sql.startsWith("CREATE INDEX")) return {rowCount: 0, rows: []};
          if (sql.includes("INSERT INTO") && sql.includes("_audit_heads")) {
            const [scopeId, headHash] = values;
            if (!heads.has(scopeId)) heads.set(scopeId, {headHash, eventCount: 0});
            return {rowCount: 1, rows: []};
          }
          if (sql.includes("SELECT head_hash, event_count") && sql.includes("FOR UPDATE")) {
            const head = heads.get(values[0]);
            return {rows: head ? [{head_hash: head.headHash, event_count: head.eventCount}] : []};
          }
          if (sql.includes("INSERT INTO") && sql.includes("_audit_events")) {
            const [scopeId, sequence, eventId, actorId, eventType, actionId, capability, decision, reasonCode, recordedAt, previousHash, hash, planDigest, approvalId, requestId] = values;
            const list = events.get(scopeId) || [];
            list.push({scope_id: scopeId, sequence, event_id: eventId, actor_id: actorId, event_type: eventType, action_id: actionId, capability, decision, reason_code: reasonCode, recordedAt, previous_hash: previousHash, hash, plan_digest: planDigest, approval_id: approvalId, request_id: requestId});
            events.set(scopeId, list);
            return {rowCount: 1, rows: []};
          }
          if (sql.includes("UPDATE") && sql.includes("_audit_heads")) {
            const [scopeId, headHash, count, previousHash] = values;
            const head = heads.get(scopeId);
            if (!head || head.headHash !== previousHash) return {rowCount: 0, rows: []};
            heads.set(scopeId, {headHash, eventCount: count});
            return {rowCount: 1, rows: []};
          }
          throw new Error("unexpected client query: " + sql);
        },
        release() {}
      };
    }
  };
}

const event = (eventId, overrides = {}) => ({
  eventId, scopeId: "tenant-1", actorId: "user-1", eventType: "runtime-governance",
  actionId: "request", capability: "runtime.request", decision: "allowed",
  reasonCode: "policy-approved", ...overrides
});

test("initializes shared tables and appends verifiable per-scope hash-chain events", async () => {
  const pool = fakePool();
  const ledger = new PostgresAuditLedger({pool});
  assert.equal((await ledger.initialize()).ok, true);
  await ledger.record(event("event-1", {requestId: "request-0001"}));
  await ledger.record(event("event-2", {requestId: "request-0002", decision: "denied", reasonCode: "policy-denied", planDigest: "a".repeat(64), approvalId: "approval-2"}));
  const result = await ledger.verify({scopeId: "tenant-1"});
  assert.equal(result.valid, true);
  assert.equal(result.count, 2);
  assert.notEqual(result.headHash, "GENESIS");
  const listed = await ledger.list({scopeId: "tenant-1"});
  assert.equal(listed.length, 2);
  const approved = listed.find(item => item.eventId === "event-2");
  assert.equal(approved.planDigest, "a".repeat(64));
  assert.equal(approved.approvalId, "approval-2");
  assert.equal(approved.requestId, "request-0002");
});

test("rejects payload fields that could persist prompts or secrets", async () => {
  const ledger = new PostgresAuditLedger({pool: fakePool()});
  await assert.rejects(ledger.record({...event("event-1"), prompt: "private"}), /unsupported audit field/);
});

test("requires a shared transactional pool and safe table prefix", () => {
  assert.throws(() => new PostgresAuditLedger({pool: {query() {}}}), /connect/);
  assert.throws(() => new PostgresAuditLedger({pool: fakePool(), tablePrefix: "bad-prefix;drop"}), /tablePrefix/);
});

test("health check requires shared tables and append-only least-privilege runtime grants", async () => {
  const base = fakePool();
  const pool = {
    ...base,
    async query(sql) {
      if (sql.includes("SELECT to_regclass")) {
        return {rows: [{events_table: "openmind_audit_events", heads_table: "openmind_audit_heads"}]};
      }
      if (sql.includes("has_table_privilege")) {
        return {rows: [{
          events_select: true, events_insert: true, events_update: false, events_delete: false,
          heads_select: true, heads_insert: true, heads_update: true, heads_delete: false,
          role_restricted: true, schema_create_denied: true
        }]};
      }
      throw new Error("unexpected health query");
    }
  };
  const ledger = new PostgresAuditLedger({pool});
  const ready = await ledger.healthCheck();
  assert.equal(ready.ok, true);
  assert.equal(ready.status, "ready");

  pool.query = async sql => {
    if (sql.includes("SELECT to_regclass")) {
      return {rows: [{events_table: "openmind_audit_events", heads_table: "openmind_audit_heads"}]};
    }
    if (sql.includes("has_table_privilege")) {
      return {rows: [{
        events_select: true, events_insert: true, events_update: true, events_delete: false,
        heads_select: true, heads_insert: true, heads_update: true, heads_delete: false,
        role_restricted: false, schema_create_denied: false
      }]};
    }
    throw new Error("unexpected health query");
  };
  const unsafe = await ledger.healthCheck();
  assert.equal(unsafe.ok, false);
  assert.equal(unsafe.code, "AUDIT_LEDGER_PRIVILEGE_MISMATCH");
  assert.equal(unsafe.checks.eventsAppendOnly, false);
  assert.equal(unsafe.checks.roleRestricted, false);
});

test("health check reports a missing shared ledger schema without throwing", async () => {
  const pool = {
    ...fakePool(),
    async query() { return {rows: [{events_table: null, heads_table: null}]}; }
  };
  const result = await new PostgresAuditLedger({pool}).healthCheck();
  assert.equal(result.ok, false);
  assert.equal(result.code, "AUDIT_LEDGER_SCHEMA_MISSING");
});
