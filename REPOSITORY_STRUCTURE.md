# OpenMind Repository Structure

**Purpose:** canonical map of directory ownership and resource boundaries. This document is navigation and maintenance guidance; it is not a runtime registry.

## Core AI resource layout

```text
OpenMind/
├── agents/                         # Agent references and frozen task-bot profiles
│   ├── registry.json               # Agent discovery pointers
│   └── bots/
│       ├── registry.json           # Reference-only task-bot profiles
│       └── skill-prompt-registry.json
├── skills/                         # Independent Skill files
│   ├── agent-competencies/
│   │   ├── shared/                 # Reusable competencies for non-bot Agents
│   │   └── specialists/<agent-id>/ # Agent-specific Skills
│   └── task-bots/<bot-id>/         # Archived/reference Skill files; not active bot runs
├── prompts/                        # Independent Prompt files
│   ├── agent-competencies/
│   │   ├── shared/
│   │   └── specialists/<agent-id>/
│   └── task-bots/<bot-id>/         # Archived/reference Prompt files; not active bot runs
├── experts/                        # Shared domain-expert discovery registry
│   └── registry.json
├── ai/                             # Cross-domain AI navigation index
│   ├── README.md
│   └── registry.json
└── library/                        # First-party implementations and runtime code
    ├── agent_systems/              # Single-core runtime and deterministic capability handlers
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

- The intended identity model is a canonical `om-file:<repository-relative-path>` locator plus a persistent `OM-FILE-000001`-style stable identity in `CATALOG/file-architecture-map.json#stable_identity_ledger`. **The currently committed identity map and repository inventory are stale:** they describe snapshot `ebb938ed7378198f076e82d30c917295198ef6be` (1,083 blobs and 64 submodule gitlinks), not the audited current `main` tree. Do not use their counts as current totals or perform bulk moves until both catalogs are reconciled against the current tree. Preserve existing stable IDs during that reconciliation.
- `library/core_systems/file_identity_registry.js` loads both the architecture map and stable identity ledger. It resolves files by legacy path ID, stable ID, repository path or module URL. Stable IDs survive a rename only when the migration updates the ledger path while preserving the existing stable ID. An identity does not grant execution permission.
- Resource namespaces remain useful for discovery: `agent:<key>`, `bot:<id>`, `expert:<id>`, `component:<id>` and `om-master:openmind-master`. A namespace or file identity is metadata, not an execution grant.
- The canonical application runtime constructs one `OpenMindMaster` through `createOpenMindMaster()`. `OpenMindMasterCouncil`, `createOpenMindMasterNetwork()`, secondary Masters, multi-Master planning, independent Master execution and Master failover are disabled.
- The six Agent manifests and nine task-bot profiles remain catalog/reference resources. Task-bot runtime execution is frozen; `UnifiedBotRuntime` is disabled and no bot execution participants are registered by `OpenMindGenerativeRuntime`.
- Audio, image and video are frozen. Their adapter, catalog and experiment source trees are retained as references only, not active runtime capabilities.
- `IdentityMessageBus` and optional durable/federated transports are infrastructure for explicitly host-registered messages. They are not model providers, AI orchestration or an alternate generative execution path.
- Documentation, prompts, source archives, assets and configuration files remain addressable resources, not autonomous workers.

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

## Current repository inventory (2026-12-04 audit)

The complete GitHub recursive tree for `main` at `1dd294f22d8f6b2da264da3ab05f41d262a51cfe` was not truncated and contained 13,348 entries: 10,786 blobs, 2,486 directories and 76 submodule gitlinks. Of the blobs, 9,669 are under `integrations/`, 351 under `sources/`, and 766 are first-party files outside those two trees. These are path/type metadata counts, not a content review or runtime validation.

See [the staged reorganization plan](docs/REPOSITORY_REORGANIZATION_PLAN.md) for verified ownership boundaries, stale-catalog findings and the migration sequence.

## Current verified boundaries

- The repository has six Agent manifests and nine task-bot profile records; bot execution is frozen and they are not registered with `UnifiedBotRuntime`.
- Nine task-bot Skill files and nine Prompt files are retained as reference/evaluation material. Their pairings remain recorded in `agents/bots/skill-prompt-registry.json`.
- The non-bot Agent competency program has its own Skill/Prompt registry under `library/agent_systems/registered_agent_competency_training/`.
- The shared Expert registry currently points to an implemented Vietnamese-literature specialist adapter. Other domains must not be labelled operational until their handlers and tests exist.
- Audio, image and video are FROZEN and outside the current runtime. Robotics remains reference/research-only and cannot control physical devices.

This layout deliberately separates discovery, reusable instructions, shared expertise and executable code. Future moves should be small, reference-aware and CI-verified.
