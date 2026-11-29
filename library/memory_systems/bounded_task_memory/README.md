# Bounded Task Memory

A privacy-conscious adaptation of the bounded MemoryEngine pattern from Plants-vs.-Zombies.

It stores opaque task IDs, agent keys, outcome labels and timestamps. It deliberately excludes task briefs, full prompts, model outputs, API keys and other secrets. Retention is capped by the configured `limit`.

Persistence, atomic replacement, schema checks and backup recovery are delegated to VersionedStateStore. Calls to `record` are serialized within an instance to avoid overlapping read-modify-write operations.
