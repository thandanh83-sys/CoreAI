import test from "node:test";
import assert from "node:assert/strict";
import {PostgresMediaAssetStore} from "../postgres-asset-store.js";

function fakePool() {
  const rows = new Map();
  return {
    rows,
    async query(sql, values = []) {
      if (sql.startsWith("INSERT INTO openmind_media_assets")) {
        const [assetId, scopeId, ownerId, mediaType, contentType, fileName, content, sha256] = values;
        rows.set(assetId, {asset_id: assetId, scope_id: scopeId, owner_id: ownerId, media_type: mediaType,
          content_type: contentType, file_name: fileName, content, sha256});
        return {rowCount: 1, rows: []};
      }
      if (sql.includes("SELECT asset_id")) {
        const [assetId, scopeId, ownerId] = values;
        const row = rows.get(assetId);
        return {rows: row && row.scope_id === scopeId && row.owner_id === ownerId ? [row] : []};
      }
      if (sql.includes("has_table_privilege")) return {rows: [{
        can_select: true, can_insert: true, can_update: false, can_delete: false,
        role_restricted: true, schema_create_denied: true
      }]};
      if (sql.includes("to_regclass")) return {rows: [{asset_table: "openmind_media_assets"}]};
      throw new Error("unexpected query: " + sql);
    }
  };
}

const principal = {type: "user", id: "issuer|subject-1", tenantId: "tenant-a"};

test("stores and resolves assets only for the same tenant and owner", async () => {
  const pool = fakePool();
  const store = new PostgresMediaAssetStore({pool});
  const saved = await store.storeAsset({
    content: Buffer.from("private notes", "utf8"),
    mediaType: "document",
    contentType: "text/plain",
    fileName: "../private.txt",
    principal,
    requestId: "request-1"
  });
  assert.match(saved.assetId, /^[a-f0-9-]{36}$/);
  assert.match(saved.sha256, /^[a-f0-9]{64}$/);
  const resolved = await store.resolveAsset({assetId: saved.assetId, mediaType: "document", principal});
  assert.equal(resolved.content.toString("utf8"), "private notes");
  assert.equal(resolved.fileName, ".._private.txt");
  assert.equal(await store.resolveAsset({
    assetId: saved.assetId, mediaType: "document",
    principal: {...principal, id: "issuer|another-user"}
  }), null);
  assert.equal(await store.resolveAsset({
    assetId: saved.assetId, mediaType: "document",
    principal: {...principal, tenantId: "tenant-b"}
  }), null);
});

test("rejects mismatched media signatures and invalid trusted principals", async () => {
  const store = new PostgresMediaAssetStore({pool: fakePool()});
  await assert.rejects(store.storeAsset({
    content: Buffer.from("not a png"),
    mediaType: "image",
    contentType: "image/png",
    principal
  }), error => error.code === "MEDIA_ASSET_SIGNATURE_MISMATCH");
  await assert.rejects(store.storeAsset({
    content: Buffer.from("notes"),
    mediaType: "document",
    contentType: "text/plain",
    principal: {id: "missing-type"}
  }), /trusted principal/);
});

test("verifies stored bytes against their SHA-256 digest", async () => {
  const pool = fakePool();
  const store = new PostgresMediaAssetStore({pool});
  const saved = await store.storeAsset({
    content: Buffer.from("source text"),
    mediaType: "document",
    contentType: "text/plain",
    principal
  });
  pool.rows.get(saved.assetId).content = Buffer.from("tampered text");
  await assert.rejects(
    store.resolveAsset({assetId: saved.assetId, mediaType: "document", principal}),
    error => error.code === "MEDIA_ASSET_INTEGRITY_FAILED"
  );
});

test("requires append-only least-privilege asset table access", async () => {
  const store = new PostgresMediaAssetStore({pool: fakePool()});
  assert.equal((await store.healthCheck()).ok, true);
});

test("retrieves generated audio only for the same tenant and owner", async () => {
  const pool = fakePool();
  const store = new PostgresMediaAssetStore({pool});
  const audio = Buffer.alloc(44);
  audio.write("RIFF", 0);
  audio.write("WAVE", 8);
  const saved = await store.storeAsset({
    content: audio, mediaType: "audio", contentType: "audio/wav", principal
  });
  const result = await store.getAsset({assetId: saved.assetId, principal});
  assert.equal(result.assetId, saved.assetId);
  assert.equal(result.contentType, "audio/wav");
  assert.equal(result.sha256, saved.sha256);
  assert.deepEqual(result.content, audio);
  assert.equal(await store.getAsset({assetId: saved.assetId, principal: {...principal, tenantId:"tenant-b"}}), null);
  assert.equal(await store.getAsset({assetId: saved.assetId, principal: {...principal, id:"another-user"}}), null);
});
