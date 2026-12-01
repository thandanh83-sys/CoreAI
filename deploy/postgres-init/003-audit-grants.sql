-- Runtime may append and verify metadata but cannot rewrite or delete audit events.
GRANT SELECT, INSERT ON openmind_audit_events TO openmind_runtime;
GRANT SELECT, INSERT, UPDATE ON openmind_audit_heads TO openmind_runtime;
