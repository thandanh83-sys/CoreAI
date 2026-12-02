# Multimodal Capability Catalog

This package is the capability-level inventory and dispatch boundary for non-chat AI tasks. It complements `MultimodalAdapterRegistry`, which handles tenant-scoped media bytes and modality-specific processing.

## Capability groups

| Capability | Inputs → outputs | Example model/tool families (references, not installed providers) |
|---|---|---|
| Vision understanding | image → visual answer | DeepSeek-VL2, Qwen-VL, LLaVA |
| Document OCR | image/PDF/document → text, layout, tables, math | DeepSeek-OCR, PaddleOCR |
| Image generation | text → image | Janus-Pro, Diffusers |
| Code intelligence | text/repository → code, patch, tests | DeepSeek-Coder |
| Formal mathematics | text/Lean → Lean proof, verification | DeepSeek-Prover, Lean 4 |
| Semantic retrieval | text/image → embeddings, ranked results | Sentence Transformers, BGE |
| Speech recognition | audio → transcript | Whisper, Transformers ASR |
| Speech synthesis | text → audio | Piper, Transformers TTS |
| Video understanding | video → transcript, events, summary | frame sampling + video/omni model |
| Computer use | screenshot/task → proposed actions | vision agent + MCP |

These names are discovery references only. The catalog does not download weights, install runtimes, or mark any model as available. A capability becomes callable only after a host registers a provider implementation.

## Use

```js
import { MultimodalCapabilityCatalog } from "./index.js";

const catalog = new MultimodalCapabilityCatalog();
catalog.registerProvider({
  id: "local-ocr",
  capabilities: ["document-ocr"],
  invoke: async ({ input }) => runYourLocalOcr(input)
});

const result = await catalog.invoke({
  capabilityId: "document-ocr",
  providerId: "local-ocr",
  input: { assetId: "tenant-scoped-asset" },
  context: { principal, requestId }
});
```

Provider implementations are host-owned. Resolve files through the existing tenant-scoped asset registry; do not accept arbitrary filesystem paths or remote URLs from model output. Keep model downloads and inference local by default.

## Safety and execution contract

- Unknown capabilities and unregistered providers fail closed.
- A provider can invoke only capabilities explicitly assigned at registration.
- Provider exceptions become structured failures; internal exception text is not leaked.
- Computer-use remains approval-gated. Model output is a proposed action, never authorization.
- The host must enforce tenant scope, input/output size limits, timeouts, cancellation, audit logging and resource budgets.
- Do not mark a provider ready until a real model-backed smoke test succeeds.

## Relationship to existing runtime

Use this catalog alongside `MultimodalAdapterRegistry` and the existing `ModelProviderRouter`. The former mediates media assets; this catalog describes task-level capabilities and routes to explicitly registered handlers; the latter remains the text-model provider router. Do not treat catalog metadata as proof of runtime availability.
