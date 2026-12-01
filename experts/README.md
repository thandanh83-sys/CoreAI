# Shared Domain Experts

The `experts/` directory is the discovery surface for reusable domain specialists. It is separate from `agents/`: an Expert provides bounded domain knowledge/analysis that multiple Agents may call; it is not a task orchestrator or an independent permission boundary.

- [`registry.json`](registry.json) — shared expert and capability references.
- Runtime contract: [`library/expert_systems/index.js`](../library/expert_systems/index.js).
- Existing adapter: [`library/expert_systems/vietnamese_literature.js`](../library/expert_systems/vietnamese_literature.js).
- Shared capabilities: [`library/capabilities/`](../library/capabilities/README.md).
- Narrow specialist modules: [`library/specialized_ai/`](../library/specialized_ai/README.md).

## Current status

The repository has an `ExpertRegistry` contract and a Vietnamese-literature specialist adapter. That adapter registers only dependency-ready specialists from its underlying network. It does not mean every listed domain is always available. The repository should add new expert domains as independent modules with their own tests and explicit dependencies.

## Add a shared expert

1. Create a dedicated implementation file or small component directory under `library/expert_systems/` (or a domain-specific module folder when appropriate).
2. Give it a stable expert ID, domain, description and bounded keyword set.
3. Implement the `execute()` contract and validate input/output boundaries.
4. Add unit tests for normal, missing-dependency, invalid-input and cancellation cases.
5. Register the implementation once; let Agents reference the expert ID instead of copying its logic.
6. Update [`registry.json`](registry.json) and [`ai/registry.json`](../ai/registry.json).

Do not register a domain name as an operational expert until a real handler and tests exist.
