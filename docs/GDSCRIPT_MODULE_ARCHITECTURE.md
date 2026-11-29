# Godot Native GDScript Helper Modules

## Purpose

This document defines how the 200 proposed `.gd` helpers are incorporated into OpenMind without mixing Godot runtime code into the Node.js ESM component loader.

- Runtime target: **Godot 4.2+ / GDScript**.
- Canonical inventory: [`CATALOG/gdscript-support-modules.json`](../CATALOG/gdscript-support-modules.json).
- Target code root: `library/native_runtime/godot_ai_helpers/scripts/<group>/`.
- The catalog is a design/integration inventory, **not proof that all 200 scripts exist or are runnable**.

## Runtime boundary

OpenMind's current component registry loads JavaScript/ESM components from `library/`. Godot scripts cannot be imported by Node.js. Therefore:

1. Keep native GDScript in a separate Godot project/add-on boundary.
2. Do not mark GDScript files as enabled Node.js components or add them as ESM entrypoints.
3. Add a Godot project manifest, typed public APIs, tests, and headless import checks before activation.
4. Keep `sources/` snapshots reference-only. Reuse source code by explicit provenance and a deliberate adaptation; do not silently copy game-specific singletons into generic helpers.
5. Use OpenMind component contracts for cross-runtime calls (JSON request/response envelopes), not direct cross-language imports.

## Reuse decisions

The 200 names have been checked against the active component catalog and current GDScript source files:

- `EXISTING_GDSCRIPT_SOURCE`: an existing Godot source already covers the nearest responsibility. Adapt or wrap it only when a reusable API is justified.
- `EXISTING_OPENMIND_CAPABILITY`: an active JavaScript component already owns that capability. A GDScript version should be a native adapter with parity tests, not a second independent source of truth.
- `PLANNED_GODOT_NATIVE`: no sufficiently equivalent implementation was found. Build only after defining inputs, outputs, lifecycle, dependencies, and failure behavior.

The status labels deliberately distinguish an existing source snapshot from an enabled OpenMind component. An entry mapped to `sources/` is **not** an active library runtime.

## Consolidation rules

- Reuse `UITheme.gd` as the starting point for theme construction; do not create a competing theme palette without a design-system reason.
- Reuse the existing component registry, lifecycle state machine, workflow engine, event bus, request/response bus, knowledge graph, retrieval, memory, validator, and diagnostic components through explicit adapters.
- Keep event pub/sub separate from correlated request/reply; keep agent dispatch separate from DAG execution and sequential scheduling.
- Keep lexical search separate from vector/hybrid retrieval. Vector features require a real embedding/index contract.
- Keep PII, prompt-injection, hallucination, and toxicity checks scoped as heuristics/defense-in-depth; do not advertise them as complete safety or truth guarantees.
- Never store raw API keys, push tokens, or other credentials in project files, metadata, logs, or snapshots.
- Do not serialize hidden chain-of-thought. A user-facing rationale may contain concise conclusions and evidence citations only.
- Do not hardcode provider pricing or token counts without a versioned model/tokenizer/pricing source.

## Suggested implementation order

1. **UI/theme and shared primitives**: typed controls, color/typography tokens, accessible focus/contrast helpers.
2. **Agent lifecycle adapters**: registry adapter, lifecycle, backoff, circuit breaker, handoff, bounded concurrency and approvals.
3. **Prompt/context adapters**: contract building, schema validation, bounded context and prompt lint integration.
4. **Memory/RAG adapters**: chunk metadata, citation mapping, graph traversal, deduplication and source versioning.
5. **Validation/network foundations**: safe payload handling, rate limiting, transport, redaction policy, audit contracts.
6. **Simulation/tooling**: seeded clock/RNG, scenario/state serialization, spatial indexes, behavior and observation contracts.
7. **Evaluation/observability**: grounded evaluations, metrics, tracing, replay and budget checks after schemas and test fixtures exist.

## Validation

`scripts/validate-gdscript-module-catalog.py` checks inventory count, unique filenames, category totals, legal status labels, safe target paths, and that all declared reuse paths exist in the repository. It validates the catalog only; GDScript parsing/runtime behavior still requires Godot headless import and tests.
