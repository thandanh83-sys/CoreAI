# JSON Content Registry

A deterministic local registry adapted from Dungeon's ContentRegistry.

## Contract

- Loads nested JSON directories in alphabetical order.
- Requires every record to have a stable, non-empty string `id`.
- Supports named buckets such as lore, entities, policies and knowledge.
- Handles duplicate IDs through explicit `keep-first`, `replace` or `error` policy.
- Returns defensive copies and supports lookup, listing and basic text/tag search.

The default duplicate policy keeps the first definition and reports later duplicates. The registry does not interpret domain-specific fields or fetch remote content.
