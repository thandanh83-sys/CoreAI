# OpenAI Source Review and OpenMind Reuse Map

Review date: 2026-11-29

## Scope and reproducibility

The upstream Git trees were fetched recursively and were not truncated. Immutable commit IDs, every tracked file path, blob SHA, byte size and direct GitHub URL are recorded in:

- `sources/research-source-indexes/OPENAI_REPOSITORIES_TREE_INDEX.json`
- `sources/research-source-indexes/OPENAI_MODELS_AND_AUDIO_TREE_INDEX.json`

The inventories cover **8,544 tracked files** across six GitHub repositories. This is a complete path/provenance inventory for the pinned commits; it is not a claim that all 8,544 file contents have been copied into OpenMind or reviewed line-by-line. The focused code review and local snapshots are listed below.

## Source-by-source assessment

### 1. Continuous work orchestration — OpenAI Symphony

- Upstream: https://github.com/openai/symphony
- Announcement: https://openai.com/index/open-source-codex-orchestration-symphony/
- Pinned commit: `be10a1b79df723d6d7612b5651c8522704dafb2e`
- License: Apache-2.0
- Tree: 132 files; complete recursive tree.
- Focused review: `SPEC.md`, README, Elixir orchestrator and workspace implementation.
- Local source snapshot: `sources/continuous-work-orchestration/`

**Useful ideas:** issue/ticket as the unit of work; one isolated workspace per work item; explicit eligibility and blocker semantics; one authoritative dispatch state; bounded concurrency; retry/backoff; reconciliation when tracker state changes; structured operational visibility; repository-owned workflow policy.

**Integrated:** `work-item-dispatch-planner` is a new deterministic OpenMind-native policy for selecting eligible items, respecting blockers/labels/claims/retry timestamps and concurrency limits.

**Not integrated:** Linear-specific adapter, Codex App Server client, shell hooks, workspace creation/deletion, process supervision and long-running daemon. Those operations have security and deployment requirements beyond a pure library component.

### 2. Agent runtime framework — OpenAI Agents SDK (Python)

- Upstream: https://github.com/openai/openai-agents-python
- Pinned commit: `cecd9eb2152c5b1d617bacb7cedbec726cf7ab45`
- License: MIT
- Tree: 1,706 files; complete recursive tree.
- Focused review: agent contract, guardrails, runner lifecycle, session protocol and tracing span data.
- Local snapshots: `sources/agent-runtime-framework/src/agents/`

**Useful ideas:** agent instructions/tools/handoffs as explicit contracts; input and output guardrails with a blocking tripwire; a runner owning turns and cancellation; sessions behind a protocol; tracing spans and usage metadata.

**Reuse mapping:** existing `AgentPipelineOrchestrator` handles specialist routing and staged pipelines; `WorkflowGraphEngine` handles DAG execution; `PlatformRequestValidator` checks ingress contracts; existing memory modules cover bounded local state. Avoid importing the Python SDK into the JavaScript runtime or creating duplicate registries.

**Potential next work:** a provider-neutral tool-approval contract and trace event schema, after the current authorization and identity contracts are specified.

### 3. Model API client contracts — OpenAI Python SDK

- Upstream: https://github.com/openai/openai-python
- Pinned commit: `f2b2399c8615bcc667660b5a014b8f34792e37c5`
- License: Apache-2.0
- Tree: 2,692 files; complete recursive tree.
- Focused review: base HTTP client, Responses resource and audio speech resource.
- Local snapshots: `sources/model-api-client-contracts/`

**Useful ideas:** typed request/response resource boundaries, pagination/streaming conventions, retries/timeouts, API error normalization and explicit audio endpoints.

**Reuse decision:** keep provider SDKs outside the provider-independent core. A future optional adapter can implement OpenMind's model interface using an SDK; credentials and network calls must remain in that adapter.

### 4. AI workflow reference library — OpenAI Cookbook

- Upstream: https://github.com/openai/openai-cookbook
- Pinned commit: `dfd760b4de0bd175b51ad05b9b5260c36dfea09c`
- License: MIT
- Tree: 3,800 files; complete recursive tree.
- Focused review: repository guide, security review helper, trace store example and voice delegation example.
- Local snapshots: `sources/ai-workflow-reference-library/`

**Useful ideas:** agent evaluation and security review patterns, trace persistence examples, voice-agent delegation and examples for embeddings/RAG/structured outputs.

**Reuse decision:** Cookbook material is example/application code with per-example dependencies, not one runtime package. Keep the full path/SHA inventory and selectively port patterns only after dependency and security review. Large notebooks and media assets are not bulk-copied.

### 5. Open-weight model runtime — gpt-oss

- Model page: https://openai.com/open-models/
- Upstream: https://github.com/openai/gpt-oss
- Pinned commit: `277020131d524f06bed5f66b694a92ed7f6e5224`
- License: Apache-2.0
- Tree: 160 files; complete recursive tree.
- Focused review: README, model reference implementation, terminal chat and Responses-compatible serving example.
- Local snapshots: `sources/open-weight-model-runtime/`

**Useful ideas:** local inference backends, Harmony message format, explicit tool interfaces and a server exposing a compatible request/response surface.

**Reuse decision:** model weights are not copied. Keep inference as an optional deployment backend behind a provider-neutral model adapter. The reference browser/Python tools are educational examples, not production-safe tools to activate unchanged.

### 6. Speech generation interface — OpenAI.fm

- Upstream: https://github.com/openai/openai-fm
- Pinned commit: `434b7f7622900c7341bfe9f9737858fcfc310e8f`
- License: MIT
- Tree: 54 files; complete recursive tree.
- Focused review: README, speech generation API route, voice library and TTS page.
- Local snapshots: `sources/speech-generation-interface/`

**Useful ideas:** voice catalog metadata, text-to-speech request lifecycle, browser playback controls and downloadable audio UX.

**Reuse decision:** preserve as a UI/API reference. Do not merge the Next.js app into OpenMind's provider-neutral library; implement a separate speech adapter/client when the platform API contract exists.

## OpenMind orchestration stack after this review

These components are separate layers, not duplicates:

1. `PlatformRequestValidator` — validates the cross-platform request envelope and actor/principal binding.
2. `TaskPlaybookPlanner` — selects a reviewed playbook and validates its DAG.
3. `WorkItemDispatchPlanner` — selects which independent tracker/queue work items can be dispatched.
4. `WorkflowGraphEngine` — executes a supplied DAG with dependency gates, bounded concurrency, retries, timeouts and cancellation.
5. `AgentPipelineOrchestrator` — routes to registered specialist agents and runs sequential/parallel stages.

A future deployed supervisor still needs a tracker adapter, durable claims/leases, workspace isolation, a sandboxed agent runner, an authentication/approval service, persistent session/trace storage and operator monitoring. A concrete provider adapter must separately implement transport, credential isolation, request/response mapping, timeout/error handling and provider-specific tests.

## Source handling and limitations

- The source indexes contain all upstream tracked paths and Git blob SHAs for reproducible lookup.
- The listed local source snapshots contain the selected high-value files used for focused review, not every upstream file.
- Binary media, model weights and large notebook/data assets are not mirrored wholesale.
- Third-party source snapshots are reference-only. The OpenMind runtime registry does not scan or execute `sources/`.
- Preserve upstream license files and provenance. Any adapted implementation must be independently reviewed, tested and attributed where required.


## Provider adapter capability added after the source review

`model-provider-router` is a new provider-independent OpenMind component in `library/data_and_model_adapters/`. It applies explicit selection constraints (operation, optional model, required capabilities, preferred provider and excluded providers) to adapters injected by the host application.

- The implementation is original OpenMind code informed by the provider abstractions visible in the OpenAI Python SDK and Agents SDK.
- The router never reads credentials, constructs HTTP requests, discovers models, retries requests or silently fails over after a provider error.
- No concrete provider is registered by default; without an injected adapter, model calls are still unavailable.
- The component is a tested adapter-selection foundation, not a claim that OpenMind already contains a live OpenAI API integration.
