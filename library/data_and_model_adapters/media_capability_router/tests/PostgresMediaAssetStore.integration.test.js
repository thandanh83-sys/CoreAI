import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {PostgresMediaAssetStore} from "../postgres-asset-store.js";

const databaseUrl = process.env.OPENMIND_RUNTIME_TEST_DATABASE_URL;

test("restricted PostgreSQL runtime role can append/read scoped assets but cannot rewrite or delete them", {
  skip: !databaseUrl && "OPENMIND_RUNTIME_TEST_DATABASE_URL is not configured"
}, async () => {
  const {default: pg} = await import("pg");
  const pool = new pg.Pool({connectionString: databaseUrl, max: 2});
  try {
    const store = new PostgresMediaAssetStore({pool});
    const health = await store.healthCheck();
    assert.equal(health.ok, true, JSON.stringify(health));

    const principal = {
      type: "user",
      id: "integration-user-" + randomUUID(),
      tenantId: "integration-tenant-" + randomUUID()
    };
    const content = Buffer.from("OpenMind tenant-scoped integration asset", "utf8");
    const saved = await store.storeAsset({
      content,
      mediaType: "document",
      contentType: "text/plain",
      principal,
      requestId: randomUUID()
    });
    const resolved = await store.resolveAsset({
      assetId: saved.assetId,
      mediaType: "document",
      principal
    });
    assert.equal(resolved.content.toString("utf8"), content.toString("utf8"));
    assert.equal(await store.resolveAsset({
      assetId: saved.assetId,
      mediaType: "document",
      principal: {...principal, id: "different-owner"}
    }), null);

    await assert.rejects(
      pool.query("UPDATE openmind_media_assets SET file_name='tampered' WHERE asset_id=$1", [saved.assetId]),
      error => error.code === "42501"
    );
    await assert.rejects(
      pool.query("DELETE FROM openmind_media_assets WHERE asset_id=$1", [saved.assetId]),
      error => error.code === "42501"
    );
  } finally {
    await pool.end();
  }
});
