import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PostgresAuditLedger} from "../postgres-ledger.js";
import {PostgresIdentityMessageQueue} from "../../../core_systems/identity_message_bus.js";

const databaseUrl = process.env.OPENMIND_TEST_DATABASE_URL;

test("PostgreSQL ledger serializes concurrent writers across connections and detects tampering", {
  skip: !databaseUrl ? "OPENMIND_TEST_DATABASE_URL is not configured" : false
}, async () => {
  const {default: pg} = await import("pg");
  const pool = new pg.Pool({connectionString: databaseUrl, max: 12});
  const prefix = "omtest" + randomUUID().replace(/-/g, "").slice(0, 12);
  const ledger = new PostgresAuditLedger({pool, tablePrefix: prefix});
  const scopeId = "integration-tenant";
  try {
    await ledger.initialize();
    const writes = await Promise.all(Array.from({length: 24}, (_, index) => ledger.record({
      eventId: "integration-" + index,
      scopeId,
      actorId: "integration-user",
      eventType: "runtime-governance",
      actionId: "request",
      capability: "runtime.request",
      decision: "allowed",
      reasonCode: "integration-test",
      ...(index === 0 ? {planDigest: "a".repeat(64), approvalId: "approval-integration-1"} : {})
    })));
    assert.equal(writes.length, 24);
    assert.equal(new Set(writes.map(item => item.sequence)).size, 24);
    assert.deepEqual(writes.map(item => item.sequence).sort((a,b) => a-b), Array.from({length: 24}, (_, i) => i + 1));
    const verified = await ledger.verify({scopeId});
    assert.equal(verified.valid, true);
    assert.equal(verified.count, 24);
    const provenance = (await ledger.list({scopeId, limit: 24})).find(event => event.eventId === "integration-0");
    assert.equal(provenance.planDigest, "a".repeat(64));
    assert.equal(provenance.approvalId, "approval-integration-1");

    const target = await pool.query(`SELECT sequence FROM ${ledger.eventsTable} WHERE scope_id=$1 AND event_id=$2`, [scopeId, "integration-0"]);
    const targetSequence = Number(target.rows[0].sequence);
    await pool.query(`UPDATE ${ledger.eventsTable} SET plan_digest=$1 WHERE scope_id=$2 AND event_id=$3`, ["b".repeat(64), scopeId, "integration-0"]);
    const tampered = await ledger.verify({scopeId});
    assert.equal(tampered.valid, false);
    assert.equal(tampered.failedSequence, targetSequence);
  } finally {
    await pool.query(`DROP TABLE IF EXISTS ${ledger.eventsTable}`);
    await pool.query(`DROP TABLE IF EXISTS ${ledger.headsTable}`);
    await pool.end();
  }
});


test("PostgreSQL identity message queue leases work concurrently and dead-letters exhausted messages", {
  skip: !databaseUrl ? "OPENMIND_TEST_DATABASE_URL is not configured" : false
}, async () => {
  const {default: pg} = await import("pg");
  const pool = new pg.Pool({connectionString: databaseUrl, max: 8});
  const tableName = "ommsg" + randomUUID().replace(/-/g, "").slice(0, 12);
  const queue = new PostgresIdentityMessageQueue({pool, tableName});
  try {
    await queue.initialize();
    for (let index = 0; index < 10; index += 1) {
      await queue.enqueue({
        id: "durable-" + index, kind: "request", sender: "om-master:primary",
        recipient: "agent:knowledge", type: "agent.message",
        payload: {index}, traceId: "durable-" + index
      });
    }
    const duplicate = await queue.enqueue({
      id: "durable-0", kind: "request", sender: "om-master:primary",
      recipient: "agent:knowledge", type: "agent.message",
      payload: {index: 0}, traceId: "durable-0"
    });
    assert.equal(duplicate.duplicate, true);
    const [workerA, workerB] = await Promise.all([
      queue.claim({workerId: "worker-a", limit: 5, leaseMs: 5000}),
      queue.claim({workerId: "worker-b", limit: 5, leaseMs: 5000})
    ]);
    assert.equal(workerA.length + workerB.length, 10);
    assert.equal(new Set([...workerA, ...workerB].map(item => item.id)).size, 10);
    const completed = workerA[0];
    assert.equal(await queue.acknowledge({id: completed.id, workerId: "wrong-worker"}), false);
    assert.equal(await queue.acknowledge({id: completed.id, workerId: "worker-a"}), true);
    const exhausted = workerB[0];
    const deadLetter = await queue.fail({
      id: exhausted.id, workerId: "worker-b", error: "permanent test failure",
      retryDelayMs: 0, maxAttempts: 1
    });
    assert.equal(deadLetter.status, "dead_letter");
    await queue.enqueue({
      id: "worker-crash", kind: "request", sender: "om-master:primary",
      recipient: "agent:knowledge", type: "agent.message",
      payload: {recovery: true}, traceId: "worker-crash"
    });
    const abandoned = await queue.claim({workerId: "worker-crashed", limit: 1, leaseMs: 1000, maxAttempts: 1});
    assert.equal(abandoned.length, 1);
    await new Promise(resolve => setTimeout(resolve, 1100));
    const recovered = await queue.claim({workerId: "worker-recovery", limit: 1, leaseMs: 1000, maxAttempts: 1});
    assert.equal(recovered.length, 0);
    const status = await queue.getStatus();
    assert.equal(status.counts.delivered, 1);
    assert.equal(status.counts.dead_letter, 2);
    assert.equal(status.counts.processing, 8);
  } finally {
    await pool.query(`DROP TABLE IF EXISTS ${tableName}`);
    await pool.end();
  }
});
