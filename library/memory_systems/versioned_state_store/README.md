# Versioned State Store

Local JSON persistence adapted from the crash-recovery and migration strategy in Dungeon's SaveSystem.

## Guarantees provided by the component

- Saves a versioned JSON envelope.
- Writes through a temporary file and flushes before replacing the primary file.
- Preserves a valid previous primary as a backup before replacement.
- Attempts recovery from primary, backup and temporary data.
- Applies explicit one-version-at-a-time migrations.
- Validates loaded and newly saved state.

It uses Node.js built-ins; no hosted database, network or model provider is involved.

The caller owns the data contract and validation rules. Files are not encrypted by this component. Never store credentials or secrets in plain JSON state.
