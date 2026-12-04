-- Shared, append-only audit storage. Apply with a migration role; runtime role
-- should receive SELECT/INSERT on events and SELECT/INSERT/UPDATE on heads only.
CREATE TABLE IF NOT EXISTS openmind_audit_heads (
  scope_id VARCHAR(128) PRIMARY KEY,
  head_hash CHAR(64) NOT NULL,
  event_count BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS openmind_audit_events (
  scope_id VARCHAR(128) NOT NULL,
  sequence BIGINT NOT NULL,
  event_id VARCHAR(128) NOT NULL UNIQUE,
  actor_id VARCHAR(128) NOT NULL,
  event_type VARCHAR(128) NOT NULL,
  action_id VARCHAR(128) NOT NULL,
  capability VARCHAR(128) NOT NULL,
  decision VARCHAR(32) NOT NULL CHECK (decision IN ('allowed','denied','approval_required','failed')),
  reason_code VARCHAR(128) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  previous_hash VARCHAR(64) NOT NULL,
  hash CHAR(64) NOT NULL,
  plan_digest VARCHAR(64),
  approval_id VARCHAR(128),
  PRIMARY KEY(scope_id, sequence)
);

ALTER TABLE openmind_audit_events ADD COLUMN IF NOT EXISTS plan_digest VARCHAR(64);
ALTER TABLE openmind_audit_events ADD COLUMN IF NOT EXISTS approval_id VARCHAR(128);
ALTER TABLE openmind_audit_events ADD COLUMN IF NOT EXISTS request_id VARCHAR(128);

CREATE INDEX IF NOT EXISTS openmind_audit_events_scope_recorded_idx
  ON openmind_audit_events(scope_id, recorded_at DESC);

-- Do not grant UPDATE or DELETE on openmind_audit_events to the runtime role.


-- Tenant/owner-scoped binary assets for the built-in multimodal request path.
-- Runtime may append and read assets but cannot rewrite or delete stored bytes.
CREATE TABLE IF NOT EXISTS openmind_media_assets (
  asset_id UUID PRIMARY KEY,
  scope_id CHAR(64) NOT NULL,
  owner_id CHAR(64) NOT NULL,
  media_type VARCHAR(32) NOT NULL CHECK (media_type IN ('image','audio','document')),
  content_type VARCHAR(128) NOT NULL,
  file_name VARCHAR(120),
  content BYTEA NOT NULL,
  sha256 CHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS openmind_media_assets_owner_idx
  ON openmind_media_assets(scope_id, owner_id, created_at DESC);

-- Apply least-privilege grants after all tables exist. The bootstrap role is
-- created by deploy/postgres-init/001-create-runtime-role.sql.
GRANT USAGE ON SCHEMA public TO openmind_runtime;
GRANT SELECT, INSERT ON openmind_audit_events TO openmind_runtime;
GRANT SELECT, INSERT, UPDATE ON openmind_audit_heads TO openmind_runtime;
GRANT SELECT, INSERT ON openmind_media_assets TO openmind_runtime;
