# Platform Ecosystem Registry and Integration Policy

## Scope

OpenMind catalogs 200 platform names across eight technical domains. The canonical inventory is [`CATALOG/platform-registry.json`](../CATALOG/platform-registry.json).

This is an ecosystem/reference registry, not a list of installed dependencies. Frameworks, cloud products, runtimes, databases, developer tools, operating systems, hardware and infrastructure are distinct kinds of platform. They should not be treated as interchangeable alternatives merely because they appear in one catalog.

## OpenMind runtime boundary

OpenMind currently has a Node.js/ESM component library and separate reference/source archives. Existing generic capabilities include:

- Agent orchestration: `AgentPipelineOrchestrator`, `WorkflowGraphEngine`, `LocalAgentRuntime`, `WorkItemDispatchPlanner`, `TaskPlaybookPlanner`.
- Model adapter selection: `ModelProviderRouter`, which selects caller-injected adapters but does not ship vendor SDKs or connect to cloud providers by itself.
- Retrieval and knowledge: `LocalKnowledgeAgent`, `LocalTextSearch`, `KnowledgeGraph`, `DocumentChunker`, `CachedJsonDataHub`, and `SourceSpanAligner`.
- Validation and operation: `PlatformRequestValidator`, `AgentContractBuilder`, `DiagnosticRunner`, `PromptLinterCore`, and `EvidenceToneValidator`.
- Cross-runtime references: selected OpenAI Agents SDK and OpenAI API client source snapshots; a Google ADK TypeScript review; source-only Godot/game and simulation projects.

These are OpenMind-owned capabilities or references. They are not official integrations, licenses or vendor adapters for every product listed in the registry.

## Important distinctions

- **Agent framework vs durable workflow runtime:** an agent framework describes the reasoning/tool loop; a durable runtime keeps long-running work alive across retries, delays and restarts. They often compose rather than replace each other. See the orchestration comparison reference in the registry notes.
- **Cloud model API vs ML lifecycle platform:** e.g. foundation-model APIs and full training/deployment infrastructure have different operational scopes.
- **Inference engine vs desktop model application:** a server runtime, local CLI runner and desktop UI have different integration contracts.
- **Vector database vs search library/feature:** FAISS is a similarity-search library; pgvector is a PostgreSQL extension; Atlas Vector Search and Redis Vector Search are database capabilities; Zilliz Cloud is a managed Milvus service.
- **Mobile OS vs UI framework vs distribution model:** iOS/Android/macOS, Flutter/React Native and PWA represent different layers.
- **Game engine vs simulator vs device runtime vs container orchestration:** Godot/Unity, Isaac Sim/Gazebo, Jetson/ESP32 and Docker/Kubernetes must remain separate categories.

## Naming and lifecycle corrections

- Google Cloud announced that Vertex AI product naming transitions to **Gemini Enterprise Agent Platform** on 2026-04-22. The submitted label is retained as a search alias.
- Microsoft Learn identifies **Microsoft Foundry** as the current product name for the platform previously called Azure AI Foundry.
- Microsoft's AutoGen repository was archived on 2026-11-20. **AG2** is a separate project with its own repository and maintenance path; the submitted combined label is explicitly marked as a composite record.
- Microsoft Agent Framework is the successor path for Microsoft's AutoGen and Semantic Kernel ecosystems. The records remain separate to preserve lineage and migration context.
- The original BabyAGI was archived; the current BabyAGI project describes itself as experimental and not intended for production.
- Paperspace remains documented as a DigitalOcean product, with product pages and updates in 2026.

## Integration rules

1. A platform can be marked integrated only when a dedicated adapter has a manifest, explicit transport/authentication contract, pinned dependency/version, independent tests and documented owner.
2. Provider-specific SDKs and credentials stay outside provider-neutral OpenMind primitives.
3. Do not import or execute code from `sources/` automatically.
4. Preserve source repository, commit, license and scope. Selected snapshots are not complete vendor SDKs.
5. Use capability overlap as guidance only; do not infer API compatibility from a related OpenMind component.
6. Record preview/GA/EOL/rename/retirement data with an official release or lifecycle source and a review date. Avoid copying pricing or availability claims into this registry unless separately verified.
7. Keep adjacent-but-distinct layers separate (agent frameworks, durable runtimes, data orchestrators, application SDKs, hosting providers, and infrastructure).

## Validation

`scripts/validate-platform-registry.py` checks the count of 200, the eight group counts, unique IDs, lifecycle totals, known OpenMind component IDs and every local source-evidence path. It does not install packages, call vendor APIs or verify product uptime, pricing, licenses or account eligibility.
