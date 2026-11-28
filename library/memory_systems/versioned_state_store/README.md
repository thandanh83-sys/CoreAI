# Versioned State Store

Local JSON persistence adapted from the crash-recovery and version migration strategy in Dungeon's SaveSystem.

## Behavior

- Saves a versioned JSON envelope.
- Writes to a temporary file and flushes before replacing the primary file.
- Copies a valid previous primary save to a backup before replacement.
- Loads primary, then backup, then temporary recovery data.
- Applies explicit one-version-at-a-time migrations.
- Validates both loaded and newly saved state.
- Uses only Node.js built-in modules. No hosted database, network, or model provider.

## Example

```js
const store = new VersionedStateStore({
  filePath: "./data/agent-state.json",
  schemaVersion: 2,
  defaultData: { goals: [], lastRun: null },
  migrations: {
    1: old => ({ ...old, lastRun: old.lastRun ?? null })
  },
  validate: data => Array.isArray(data.goals)
});

const loaded = await store.load();
await store.save(loaded.data);
```

The caller owns the meaning and validation rules of its data. This class does not encrypt files; do not store secrets or credentials in plain JSON state.
