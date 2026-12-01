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
ALTER TABLE openmind_audit_events ADD COLUMN IF NOT EXISTS approval_id VARCHAR(128);\nALTER TABLE openmind_audit_events ADD COLUMN IF NOT EXISTS request_id VARCHAR(128);

CREATE INDEX IF NOT EXISTS openmind_audit_events_scope_recorded_idx
  ON openmind_audit_events(scope_id, recorded_at DESC);

-- Do not grant UPDATE or DELETE on openmind_audit_events to the runtime role.
