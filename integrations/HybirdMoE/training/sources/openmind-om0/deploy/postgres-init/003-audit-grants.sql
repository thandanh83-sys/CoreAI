-- Runtime may append and verify metadata but cannot rewrite or delete audit events.
GRANT SELECT, INSERT ON openmind_audit_events TO openmind_runtime;
GRANT SELECT, INSERT, UPDATE ON openmind_audit_heads TO openmind_runtime;

-- Multimodal assets are append-only for the runtime role.
GRANT SELECT, INSERT ON openmind_media_assets TO openmind_runtime;
