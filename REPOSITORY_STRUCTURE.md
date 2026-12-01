# OpenMind Repository Structure

**Purpose:** canonical map of directory ownership and resource boundaries. This document is navigation and maintenance guidance; it is not a runtime registry.

## Core AI resource layout

```text
OpenMind/
├── agents/                         # Agent/Bot identities and discovery registries
│   ├── registry.json               # Agent discovery pointers
│   └── bots/
│       ├── registry.json           # Task-bot profiles and capability boundaries
│       └── skill-prompt-registry.json
├── skills/                         # Independent Skill files
│   ├── agent-competencies/
│   │   ├── shared/                 # Reusable competencies for non-bot Agents
│   │   └── specialists/<agent-id>/ # Agent-specific Skills
│   └── task-bots/<bot-id>/         # One Skill file per task bot
├── prompts/                        # Independent Prompt files
│   ├── agent-competencies/
│   │   ├── shared/
│   │   └── specialists/<agent-id>/
│   └── task-bots/<bot-id>/         # One Prompt file per task bot
├── experts/                        # Shared domain-expert discovery registry
│   └── registry.json
├── ai/                             # Cross-domain AI navigation index
│   ├── README.md
│   └── registry.json
└── library/                        # First-party implementations and runtime code
    ├── agent_systems/              # Agent implementations, orchestration and bot runtime
    ├── capabilities/               # Small reusable, bounded capabilities
    ├── expert_systems/             # Executable shared domain experts
    ├── specialized_ai/             # Narrow domain-specific AI modules
    ├── ai_systems/                 # Non-generative AI registry and adapters
    ├── knowledge_systems/          # Knowledge, retrieval and specialist networks
    ├── memory_systems/             # Memory, state and persistence
    ├── foundation_models/          # OM-0 and foundation-model experiments
    └── data_and_model_adapters/    # Model providers and modality adapters
```

## Stable identities and collaboration

- Every tracked parent-repository file has a canonical `om-file:<repository-relative-path>` locator plus a persistent `OM-FILE-000001`-style stable identity in `CATALOG/file-architecture-map.json#stable_identity_ledger`. The ledger covers 1,035 parent-repository files; 64 submodules remain separate pinned references.
- `library/core_systems/file_identity_registry.js` loads both the architecture map and stable identity ledger. It resolves files by legacy path ID, stable ID, repository path or module URL. Stable IDs survive a rename only when the migration updates the ledger path while preserving the existing stable ID. An identity does not grant execution permission.
- Runtime entities keep separate namespaces: `agent:<key>`, `bot:<id>`, `expert:<id>`, `component:<id>` and `om-master:<profile-id>`. Each runtime participant points to its implementation file identity.
- `OpenMindMasterCouncil` currently defines one primary conductor and seven domain Masters (Knowledge, Workflow, Quality, Language, Engineering, Models and Multimodal). It supports bounded parallel planning, independent task execution, direct Master messages, broadcasts and host-supervised promotion through `promoteBestAvailable()`; automatic health probing must be supplied by the host.
- The live network registers the six canonical executable Agents from `AgentRegistry`; broader enabled catalog entries are not automatically promoted to autonomous participants. `OpenMindGenerativeRuntime` registers its loaded task-bot profiles on the shared message bus when the Core already exposes a loaded `FileIdentityRegistry` and `IdentityMessageBus`. Bot execution requests are Master-only; Agent/Master/Bot messages are stored in the bounded bot inbox. This is in-process coordination, not durable inbox persistence.
- `IdentityMessageBus` is a typed, bounded in-process bus. It can use the optional `PostgresIdentityMessageQueue` for persistent outbox records, worker leases, retries and dead-letter handling; callers must explicitly use `enqueueDurable()` and a supervised worker must call `processDurableQueue()`. Request delivery is at-least-once, not exactly-once. `FederatedHttpTransportHub` provides signed peer-authenticated HTTP transport and a Fetch-compatible ingress handler. The host still must mount the handler on trusted HTTPS, inject peer secrets and a PostgreSQL pool, and operate the worker/monitoring.
- Only trusted runtime participants are registered on the message bus. Documentation, prompts, source archives, assets and configuration files remain addressable resources, not autonomous workers.

## Other repository domains

| Path | Ownership |
|---|---|
| `CATALOG/` | Machine-readable component, Agent, dependency, platform, proxy and file-architecture catalogs |
| `configs/`, `schemas/` | Configuration examples and machine-checkable contracts |
| `deploy/` | Deployment templates, host adapters and infrastructure configuration |
| `docs/` | Architecture decisions, audits, acceptance criteria and usage guides |
| `experiments/`, `tools/`, `training-data/` | Experiments, benchmarks, evaluation fixtures and starter corpora |
| `knowledge/`, `playbooks/` | Curated knowledge and reviewed task procedures |
| `sources/` | Upstream snapshots, source manifests, licenses and pinned submodule references |
| `scripts/` | Repository validation, catalog generation and maintenance tools |
| `assets/`, `css/`, `js/`, `pages/`, `index.html` | Static website and presentation assets |

## What each AI resource means

| Resource | Responsibility | Source of truth / implementation |
|---|---|---|
| Agent | A bounded task component with identity, manifest, inputs, outputs and capabilities | `CATALOG/agents.json`; implementations remain under `library/agent_systems/` until migration is compatibility-tested |
| Bot | A task-oriented composition with its own profile and runtime handler | `agents/bots/registry.json`; handler dispatch in `library/agent_systems/unified_bot_runtime/` |
| Skill | Reusable method, procedure, constraints and acceptance criteria | One independently versioned Markdown file under `skills/` |
| Prompt | Model-facing task instruction linked to a Skill | One independently versioned Markdown file under `prompts/` |
| Shared Expert | Domain-specific executable handler that multiple Agents may call | Discovery in `experts/registry.json`; code in `library/expert_systems/` or a bounded domain module |
| Shared Capability | A small reusable operation, not a standalone Agent or Expert | `library/capabilities/` |
| Specialized AI | Narrow deterministic or model-backed domain implementation | `library/specialized_ai/` |
| Generative AI | Model-backed generation and orchestration | `library/agent_systems/generative_runtime/`, provider router and configured models |
| Knowledge Specialist | Domain data and retrieval/analysis implementation | `library/knowledge_systems/` |

## Non-negotiable organization rules

1. Keep every Agent/Bot profile, Skill, Prompt and Expert definition in its own file or component folder. Do not build one mega-file.
2. Give each independently addressable file a stable ID. Keep Skill IDs and Prompt IDs unique and link pairs explicitly through the relevant registry.
3. Treat `ai/registry.json` as a navigation index only. It must point to authoritative registries rather than copy their definitions.
4. Register shared Experts and Capabilities once. Agents reference their IDs; they do not duplicate their code.
5. Keep source snapshots under `sources/`. They are research/provenance inputs, not automatically active runtime dependencies.
6. Do not move existing implementation paths until imports, component manifests, tests, workflows and deployment references have been checked together.
7. Do not delete a file based only on its name or age. Check exact duplicates, inbound references, runtime imports, tests, licenses, provenance and catalog records first.
8. A registry entry, Skill, Prompt or model configuration does not prove that training, provider setup, adapter activation or production deployment has succeeded.

## Current verified boundaries

- The repository has six Agent manifests and nine task-bot profiles registered with `UnifiedBotRuntime`.
- The task bots have nine separate Skill files and nine separate Prompt files. Pairings are recorded in `agents/bots/skill-prompt-registry.json`.
- The non-bot Agent competency program has its own Skill/Prompt registry under `library/agent_systems/registered_agent_competency_training/`.
- The shared Expert registry currently points to an implemented Vietnamese-literature specialist adapter. Other domains must not be labelled operational until their handlers and tests exist.
- Voice, multimodal and robotics capabilities remain subject to their adapter, provider, host-permission and offline-simulation boundaries.

This layout deliberately separates discovery, reusable instructions, shared expertise and executable code. Future moves should be small, reference-aware and CI-verified.
