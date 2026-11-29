# Library Architecture

## Separation of concerns

OpenMind separates three concerns:

1. Source preservation — `sources/` stores selected source snapshots in capability-named folders; upstream identity, URLs, commits and license status are recorded in `CATALOG/repositories.json` and `docs/IMPORT_STATUS.md`.
2. Functional taxonomy — `library/` contains adapted, reusable components arranged by technical responsibility, not source project.
3. Discovery metadata — `CATALOG/` maps stable IDs, functions, keywords, dependencies, status and source paths.

## Adaptation flow

    Source snapshots
          |
          v
    Inspect and classify
          |
          v
    CATALOG/modules.json -----> CATALOG/index.json
          |                            |
          v                            v
    library/<functional-category>/  Search by capability
          |
          v
    Isolate provider/runtime dependencies
          |
          v
    Adapt to OpenMind contracts
          |
          v
    Unit tests + CI + source/license review
          |
          v
    Stable component after verification

## Naming convention

- Use descriptive technical names in lowercase snake_case for folders.
- Use stable kebab-case identifiers for catalog records.
- Name by responsibility: input_parser, agent_registry, memory_retrieval, prompt_validator.
- Do not name library categories after source repositories, products, game titles or individual projects.
- Preserve source project identity only in source_repository provenance metadata.

## Runtime implementation boundary

- The generic executable component loader currently supports reviewed JavaScript/ESM entrypoints under `library/`.
- Python and GDScript components may be cataloged as metadata or preserved source, but Node.js does not execute those languages. A dedicated, reviewed local runtime adapter is required before execution.
- Source snapshots under `sources/` are never auto-imported or executed.
- New modules must declare `component.json`. Only enabled manifests are discovered; executable imports still require human code review.
- A module being discovered is not a readiness/security certification.

## Local runtime chain

Dungeon-derived reusable components now form this local chain:

    Utility Decision Engine
          |
          v
    Needs-Driven Utility Agent
          |
          v
    Local Agent Runtime
       /            \
      v              v
Versioned State   Lifecycle State
    Store             Machine

The JSON Content Registry can supply local knowledge/configuration records. The Agent Contract Builder packages untrusted brief/context data and checks proposed structured output. The Dialogue Rule Engine selects pre-authored conversation responses and evaluates flags/knowledge gates. None of these components call an external model API.

## Readiness gates

A module can be marked READY only after:
- Imports, runtime and external dependencies are documented.
- Inputs, outputs and public interfaces are described.
- Secrets, file writes, network calls and other side effects are reviewed.
- Tests run in an isolated environment.
- License and redistribution terms are confirmed.
- Duplicate/function overlap has been assessed.
