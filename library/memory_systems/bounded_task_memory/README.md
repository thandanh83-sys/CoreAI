# Bounded Task Memory

A safer adaptation of the bounded MemoryEngine pattern from Plants-vs.-Zombies.

It stores only opaque task IDs, agent keys, outcome labels and timestamps. It deliberately does not store task briefs, full prompts, model outputs, API keys or other secrets. Retention is capped by `limit`.

Persistence, atomic replacement, schema checks and backup recovery are delegated to the existing VersionedStateStore. Calls to `record` are serialized within the instance to avoid overlapping read-modify-write operations.
