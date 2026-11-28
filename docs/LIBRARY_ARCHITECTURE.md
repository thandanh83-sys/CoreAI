# Library Architecture

## Separation of concerns

CoreAI separates three concerns:

1. Source preservation — sources/ stores source snapshots with original repository paths. It is provenance and audit material.
2. Functional taxonomy — library/ defines stable destinations by technical responsibility. It is independent of source project names.
3. Discovery metadata — CATALOG/ maps module IDs, functions, keywords, dependencies, status and source paths.

## Module flow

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
    Adapt / isolate dependencies / test
          |
          v
    READY module (only after verification)

## Naming convention

- Use descriptive technical names in lowercase snake_case for folders.
- Use stable kebab-case identifiers for catalog records.
- Name by responsibility: input_parser, agent_registry, memory_retrieval, prompt_validator.
- Do not name library categories after source repositories, products, game titles or individual projects.
- Preserve source project identity only in source_repository provenance metadata.

## Current implementation boundary

The current library/ tree is a classification and discovery layer. It does not claim that source code has been copied into portable packages. This avoids silently changing relative imports, engine paths, data contracts or license notices. Future adaptation should create a normalized implementation under the functional category and retain a link to the original source_paths.

## Readiness gates

A module can be marked READY only after:
- Imports, runtime and external dependencies are documented.
- Inputs, outputs and public interfaces are described.
- Secrets, file writes, network calls and other side effects are reviewed.
- Tests run in an isolated environment.
- License and redistribution terms are confirmed.
- Duplicate/function overlap has been assessed.
