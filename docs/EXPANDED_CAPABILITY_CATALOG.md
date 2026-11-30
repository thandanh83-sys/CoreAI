# OpenMind Expanded Capability Catalog

## Purpose and scope

`CATALOG/expanded-capabilities.json` records the 200 additional capability areas supplied for OpenMind, numbered **9–208**. It extends the capability map without redefining the eight existing layers and does not create 200 runtime components.

This file is a **reference-only gap analysis**. It is not a checklist to implement or study linearly. Use [OpenMind Learning Path](OPENMIND_LEARNING_PATH.md) to select a focused capability track and trace it to the active library. Every record contains:
- a stable kebab-case ID and the supplied number/name;
- a concise list of the operations in scope;
- the current mapping state;
- links to related enabled components, where a real foundation was identified;
- a coverage note that prevents a related component from being mistaken for complete end-to-end support.

## Group map

| Group | Number range | Count |
|---|---:|---:|
| Multimedia & Perception | 9–33 | 25 |
| Knowledge, Search & Advanced Memory | 34–58 | 25 |
| Reasoning, Planning & Decision | 59–83 | 25 |
| Agent, Tool & Execution Orchestration | 84–108 | 25 |
| Conversation, UI & Multiplatform Experience | 109–133 | 25 |
| Validation, Safety, Observability & Evolution | 134–158 | 25 |
| Domain, Field & Environment Operations | 159–208 | 50 |
| **Total** | **9–208** | **200** |

## Mapping status

- `PARTIAL_FOUNDATION`: one or more existing components are relevant, but they cover only a subset of the requested capability. The record is not a completion claim.
- `NOT_IMPLEMENTED`: no directly related enabled component was mapped in the current discovered-component catalog.

In the initial mapping, **125** records have related foundations and **75** have no directly mapped foundation. These are taxonomy mapping counts, not test pass rates or percentages of implementation completeness. Fifty-two distinct enabled components are referenced by at least one partial-foundation record.

Examples of boundaries:
- `LocalTextSearch` is lexical retrieval, not vector indexing or hybrid vector search.
- `KnowledgeGraph` provides local graph relations/traversal, not a complete fact/provenance/temporal knowledge platform.
- `WorkflowGraphEngine` executes a supplied DAG; it does not generate plans, create durable distributed jobs or launch remote agents.
- `ModelProviderRouter` selects host-injected adapters; it does not provide a live model API runtime.
- `HostAgent` coordinates approved playbooks and local handlers with explicit read/write policy; it is not a general autonomous agent harness.
- `DiagnosticRunner` runs caller-injected diagnostics; it is not a monitoring, alerting or on-call service.

## Update rules

1. Search the active library and capability catalog before proposing a new component.
2. Keep a capability `NOT_IMPLEMENTED` until an implementation exists and is present in the enabled manifest catalog.
3. Keep a capability `PARTIAL_FOUNDATION` when related components provide only some required behavior.
4. Add only verified component IDs to `related_components`; source archives, proposal docs and roadmap roles are not active components.
5. Promote capability coverage only after implementation, contract tests, security review and CI evidence. Do not enable a component just to change a catalog status.
6. Keep the source capability numbering stable; introduce aliases or superseding records rather than silently reusing IDs.

## Schema and validation

- Catalog: `CATALOG/expanded-capabilities.json`
- Schema: `schemas/expanded-capabilities.schema.json`
- Validator: `python scripts/validate-expanded-capabilities.py`

The validator checks the 200-entry numbering, seven group ranges/counts, unique identifiers, allowed statuses and every component reference against `CATALOG/discovered-components.json`.
