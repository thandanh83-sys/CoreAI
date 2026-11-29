# Google ADK for TypeScript — source review

## Source and scope

- Repository: https://github.com/google/adk-js
- Reviewed commit: `a0522e55d450e42082e80b7ce74dcda54eb01351`
- License declared by upstream: Apache License 2.0
- Recursive Git tree: 1,802 entries; tree SHA `a0522e55d450e42082e80b7ce74dcda54eb01351`.
- Focused code review: agent base/context, sequential and parallel agent shells, graph representation and routing, workflow scheduler, node contracts/runner, graph validation, retry and human-input interrupt helpers, bounded parallel workers, event actions, session state write ordering, context compaction, tool contracts and memory-entry shape.
- This is a focused subsystem review, not a line-by-line audit of all 1,802 entries or all upstream tests.

## OpenMind overlap

OpenMind already has:
- `AgentPipelineOrchestrator`: intent dispatch plus linear sequential/parallel stages.
- `SequenceScheduler`: ordered asynchronous steps, cancellation and stale-run protection.
- `LifecycleStateMachine`: explicit state transitions.
- `ConditionEngine`: declarative condition evaluation.
- `EventBus`: decoupled event publication.
- `LocalAgentRuntime`: local agent execution.

These cover parts of orchestration, but they do not provide one validated dependency graph that schedules ready nodes, enforces a concurrency ceiling, retries individual nodes and reports a stable per-node execution record.

## Adapted capability

Added `WorkflowGraphEngine` as an independent JavaScript implementation:
- validates unique node IDs, known dependencies and acyclic topology;
- waits for all declared dependencies before scheduling a node;
- supports conditional node execution through a caller-supplied predicate;
- schedules independent nodes with bounded concurrency;
- supports per-node retry counts, retry delay and timeout;
- propagates cancellation through an `AbortSignal`;
- records succeeded, failed, skipped and cancelled nodes with attempt counts;
- allows independent branches to continue after a failure when configured.

The engine executes only local functions supplied by the caller. It does not contain an LLM, provider adapter, remote tool loader, model-based planner, A2A transport, persistence layer, telemetry exporter or human-approval UI. It is a deterministic DAG executor, not a complete port of ADK Workflow.

## Deliberately excluded

- Gemini/Vertex model clients and provider routing.
- Google Cloud session, artifact and memory backends.
- OAuth credential management and cloud-specific tools.
- A2A remote-agent transport and remote execution.
- Browser/computer-use integrations and network-backed search.
- Telemetry exporters and cloud monitoring.
- Interactive developer UI, examples, benchmarks and release automation.
- Workflow replay/checkpoint/resume and human-in-the-loop interrupts: these need separate persistence and trust-boundary designs before they belong in OpenMind.

## Limitations

- Node conditions are local synchronous predicates, not an LLM planner.
- Dependencies are all-of barriers; conditional edge routing and arbitrary fan-out/join semantics are not implemented.
- A timed-out callback may continue running in the background if it ignores the supplied abort signal; its result is no longer accepted by the scheduler.
- Workflow outputs are in-memory and are not persisted or resumable.
- The scheduler does not sandbox node functions. Only trusted local components should be supplied.

## Provenance

The implementation is newly written to OpenMind's component contract and Node.js runtime. It adapts architectural ideas from the upstream workflow graph and node scheduler; it does not copy upstream ADK runtime files. See `docs/THIRD_PARTY_NOTICES.md`.
