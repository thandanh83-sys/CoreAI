# OpenMind Virtual Assistant — Implementation Status

This document records what exists in the repository branch and what still requires a host, model, external service or operational acceptance. A file or manifest is not evidence that a dependency is running.

## Canonical architecture

OpenMind already has the application composition root at library/agent_systems/generative_runtime. Its public handle() path enters UnifiedRuntime, which runs request validation, platform profiling, ingress security, optional multimodal preprocessing, planning, concurrent specialist/agent evaluation, synthesis, governance and controlled output. HostAgent remains the only side-effect execution boundary.

Do not add a second assistant ROOT loop beside UnifiedRuntime. Extend the existing request pipeline through injected adapters and reviewed capability handlers.

## Existing first-party foundations

| Area | Repository implementation | Runtime boundary |
|---|---|---|
| Models | ModelProviderRouter, OpenAI-compatible provider, Ollama-oriented CLI | Provider credentials and endpoint are host configuration |
| Agents | AgentRegistry, MasterCouncil, UnifiedBotRuntime, specialist network | A manifest or blueprint does not guarantee an agent is loaded |
| Memory | ConversationContextMemory, UnifiedMemory, VersionedStateStore | Context memory is bounded/in-memory; UnifiedMemory is file-backed and scope-aware |
| Knowledge | LocalTextSearch, KnowledgeGraph, Vietnamese Literature, VectorSimilarityIndex | VectorSimilarityIndex does not create embeddings or persist records |
| Multimodal | MediaCapabilityRouter, MultimodalAdapterRegistry, scoped asset store | Every modality needs an enabled host adapter and authorization |
| Governance | PlatformRequestValidator, IngressSecurityProxy, ScopeRouter, SafetyInvariantChecker, HostAgent, audit ledger | Missing identity, audit or approval dependencies fail closed |
| Deployment | Compose, PostgreSQL role separation, OIDC template, approval verifier contract | External host, secrets, DNS/TLS and real identity remain operator tasks |

## Added on this branch

### Web assistant

- Dark responsive assistant workspace at assistant.html.
- Authenticated chat request through POST /v1/requests using the existing request envelope.
- Push-to-talk capture with browser MediaRecorder; audio is uploaded to the configured API host.
- Image and text-document attachment upload through POST /v1/assets.
- The browser stores no model API key. Conversation history remains sessionStorage-only in this MVP. Exact-origin credentialed CORS is configurable through OPENMIND_ALLOWED_ORIGINS; wildcard origins are rejected.

### Local speech

- LocalSpeechAdapter provides Whisper.cpp transcription and Piper synthesis.
- Process execution uses absolute host paths, shell=false, bounded time/output, temporary files and cleanup.
- registerLocalSpeechAdapters connects the local engines to MediaCapabilityRouter.
- Voice requests ask the existing runtime for audio output; the API exposes authenticated GET /v1/assets/{assetId}, and PostgresMediaAssetStore verifies owner, tenant and SHA-256 before returning audio.
- The component is disabled until the host installs reviewed binaries/models and sets OPENMIND_LOCAL_SPEECH_ENABLED=true.

### Document RAG

- DocumentRagPipeline chunks extracted text, calls an injected embedding function, stores tenant/document metadata and returns ranked source passages. The host template can ingest uploaded documents into Qdrant and inject retrieval into UnifiedRuntime as untrusted evidence.
- QdrantDocumentVectorStore provides durable Qdrant HTTP upsert/search/delete with tenant and document filters.
- VectorSimilarityIndex remains the in-memory development/test adapter.
- The host must provision a Qdrant collection with the embedding model's vector dimension and protect credentials. Document parsing, malware scanning and ingestion authorization remain host responsibilities.

### MCP bridge

- McpToolBridge wraps a host-owned MCP transport.
- Discovery is filtered by explicit allowlists and trusted local input schemas; remote descriptions are marked untrusted.
- Calls require a trusted principal and host authorization. Write operations always require a separate approval verifier.
- Timeouts, result/argument limits and per-request call budgets are enforced.
- The repository includes a bounded MCP stdio JSON-RPC client. The host still selects and installs each trusted server process, supplies authorization/approval services and runs the server under least-privilege OS permissions. HTTP transports can still be injected separately.

## Not yet complete

1. A production host adapter wired with real identity, provider, PostgreSQL, media and approval dependencies.
2. A persistent authenticated conversation-thread API and user-controlled memory retention/export/deletion workflow.
3. A production embedding provider and Qdrant collection, plus RAG quality evaluation, retention controls and document deletion UX.
4. Host-configured MCP server processes, reviewed file/search tool allowlists and a separate sandbox for any system or write actions.
5. Local Whisper.cpp/Piper binaries and model weights installed and evaluated on the target host; wake-word detection is not implemented.
6. Local Whisper/Piper model quality, throughput, privacy and licensing acceptance on the target host; the synthesis and authenticated playback route are wired but remain disabled until configured.
7. Production vision/video/PDF handlers and modality-specific evaluation. Registry support alone does not activate them.
8. Real provider credentials, OIDC, HTTPS/CORS, backups, monitoring, load tests and independent security acceptance.

## Verified repository counts

The branch catalog contains 72 runtime descriptors, of which 68 are enabled. The new speech, MCP and document-RAG descriptors are disabled by default. The bot registry contains 9 bot blueprints. These counts are catalog metadata, not a count of fully deployed features.

## Release rule

A capability may be described as active only after its host adapter is configured, readiness reports it available, the corresponding integration tests pass and the target deployment has been verified. GitHub Pages serves static UI only; it does not run the AI backend.
