import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PostgresAuditLedger} from "../postgres-ledger.js";

const connectionString = process.env.OPENMIND_RUNTIME_TEST_DATABASE_URL;

test("restricted runtime database role can append and verify but cannot rewrite audit history", {
  skip: !connectionString ? "OPENMIND_RUNTIME_TEST_DATABASE_URL is not configured" : false
}, async () => {
  const {default: pg} = await import("pg");
  const pool = new pg.Pool({connectionString, max: 4, connectionTimeoutMillis: 5000});
  const ledger = new PostgresAuditLedger({pool});
  const scopeId = "runtime-check-" + randomUUID().replace(/-/g, "").slice(0, 16);
  try {
    const health = await ledger.healthCheck();
    assert.equal(health.ok, true, JSON.stringify(health));
    const event = await ledger.record({
      eventId: "runtime-check-" + randomUUID().replace(/-/g, "").slice(0, 16),
      scopeId,
      actorId: "ci-runtime",
      eventType: "runtime-readiness",
      actionId: "append",
      capability: "audit.ledger",
      decision: "allowed",
      reasonCode: "least-privilege-integration"
    });
    assert.equal(event.recorded, true);
    const verification = await ledger.verify({scopeId});
    assert.equal(verification.valid, true);
    assert.equal(verification.count, 1);
    const listed = await ledger.list({scopeId, limit: 1});
    assert.equal(listed[0].eventId, event.eventId);
    await assert.rejects(
      pool.query("UPDATE " + ledger.eventsTable + " SET reason_code=$1 WHERE scope_id=$2", ["tampered", scopeId]),
      error => error && error.code === "42501"
    );
    await assert.rejects(
      pool.query("DELETE FROM " + ledger.eventsTable + " WHERE scope_id=$1", [scopeId]),
      error => error && error.code === "42501"
    );
  } finally {
    await pool.end();
  }
});
