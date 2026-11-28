# JSON Content Registry

A local, deterministic registry adapted from Dungeon's ContentRegistry.

## Reusable behavior

- Loads nested JSON directories in deterministic alphabetical order.
- Requires every record to have a stable, non-empty string `id`.
- Supports named buckets such as `lore`, `entities`, `policies`, or `knowledge`.
- Handles duplicate IDs with an explicit `keep-first`, `replace`, or `error` policy.
- Returns defensive copies so callers cannot silently mutate indexed records.
- Supports ID lookup, listing and basic text/tag search.

The default duplicate behavior follows the source registry: keep the first definition and report later duplicates. The library does not interpret domain-specific record fields and does not fetch remote content.
