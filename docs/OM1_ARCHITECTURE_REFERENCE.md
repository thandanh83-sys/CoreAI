# OM1 Architecture Reference for OpenMind

**Review date:** 2026-11-30  
**Upstream:** [OpenMind/OM1](https://github.com/OpenMind/OM1)  
**Pinned commit:** 9262ccbb84ace889184d84a60e80ecec02550ba7  
**License:** MIT  
**Upstream status:** Archived on 2026-11-14; read-only and no longer actively maintained.

## 1. What OM1 demonstrates

OM1 is a robotics-oriented modular AI runtime. Its public documentation describes a Go-based modular runtime, pluggable data inputs and hardware/API connections, multiple preconfigured LLM/VLM endpoints, robotics middleware support (ROS2, Zenoh and CycloneDDS), and Prometheus/Grafana observability. The repository also retains a deprecated Python runtime; new research should start from the Go implementation when studying the project.

This is a useful architecture reference, not a drop-in framework for OpenMind. OM1 assumes robot/hardware abstractions and physical action connectors that should not be coupled to OpenMind's general-purpose agent core.

## 2. Principles to adapt

| OM1 pattern | OpenMind design direction | Boundary |
|---|---|---|
| Modular Go runtime | Keep core services separated behind stable contracts | Do not copy the runtime wholesale |
| Human-readable data flow | Use typed event envelopes with readable summaries and trace IDs | Natural language is not a substitute for typed machine contracts |
| Pluggable inputs and hardware | Add optional adapters for files, web, camera, sensors and external services | Plugins receive least-privilege capabilities |
| Multiple LLM/VLM endpoints | Provider registry and model-neutral request/response envelope | Provider-specific payloads stay inside adapters |
| ROS2, Zenoh, CycloneDDS | Optional robotics transport bridge | Keep middleware out of the core when robotics is not enabled |
| Prometheus/Grafana metrics | Structured traces, latency, errors, token/cost and tool audit events | Never log secrets or raw sensitive payloads by default |

## 3. Proposed OpenMind component mapping

- **HostAgent:** owns the user-facing task boundary, policy checks and final response contract.
- **AgentRegistry:** discovers available agent capabilities and their declared permissions.
- **WorkflowGraphEngine:** coordinates stages, dependencies, retries and checkpoints.
- **Provider adapters:** normalize OpenAI-compatible, Gemini, Ollama and multimodal endpoints behind one internal contract.
- **UnifiedMemory / KnowledgeGraph / LocalTextSearch / VectorSimilarityIndex:** expose retrieval through evidence-bearing interfaces, not model-specific APIs.
- **Governance:** controls permissions, approvals, audit records and execution limits.
- **Optional robotics adapter:** bridges ROS2/Zenoh/DDS and hardware APIs without making physical actions part of the default agent toolset.

These are architectural mappings only. None of the upstream components are automatically registered or executed by OpenMind.

## 4. Agent lifecycle: Mode, Stage and Hook

For OpenMind, the three concepts can be formalized as follows:

1. **Mode** — the execution policy selected for a session (for example, read-only, plan, supervised execution). A mode defines the maximum capabilities available; the model cannot silently elevate it.
2. **Stage** — a named workflow phase with explicit input/output contracts, timeout, retry budget and completion criteria.
3. **Hook** — a typed lifecycle event callback around session, model, tool and stage transitions. Hooks may observe, annotate, validate or deny according to declared authority.

Security rule: permission and approval hooks must fail closed. Observability-only hooks may fail open but must record their failure. Hook callbacks must not bypass Governance or directly expand tool permissions.

This Mode/Stage/Hook model is an OpenMind design proposal inspired by the supplied architecture brief. It is not claimed here as a verified OM1 public API surface.

## 5. Suggested integration sequence

1. Define a versioned event envelope and provider contract before adding adapters.
2. Add read-only data adapters first; verify provenance, content size limits and error handling.
3. Add retrieval adapters with source spans, document IDs and citations as mandatory output fields.
4. Add supervised tool execution with explicit capability grants, approvals, timeouts and audit events.
5. Only if a robotics use case is approved, add a separate edge bridge for ROS2/Zenoh/DDS and test it in simulation before connecting hardware.

## 6. License and maintenance cautions

- The OM1 source repository is MIT-licensed, but this does not automatically license third-party models, datasets, robot SDKs, binaries or hardware assets referenced by it.
- OM1 was archived on 2026-11-14. Treat it as a frozen reference and inspect commit history before adapting code.
- The repository is large; initialize its submodule selectively when needed.
- No OM1 dependencies, binaries, model weights, robot drivers or physical hardware integrations were installed as part of this source import.

## 7. OpenMind status

**Status:** architecture reference only.  
**Runtime activation:** none.  
**New library components:** none.  
**Website presentation changes:** none.
