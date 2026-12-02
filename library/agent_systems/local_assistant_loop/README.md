# OpenMind Local Assistant Loop

This component connects OpenMind's native model runtime, local speech adapters and scoped memory without creating outbound network clients.

## Runtime contract

The trusted host injects:

- `generate({model, messages, signal})`: a function backed by OpenMind's canonical native `GenerativeAI` / OM-0 runtime. It must return text or `{text}`.
- `transcription`: optional local speech adapter from `local_speech_runtime`.
- `synthesis`: optional local speech adapter from `local_speech_runtime`.
- `memory`: optional object with `search({scopeId, query, limit})` and `remember({scopeId, actorId, userText, assistantText})`.

`scopeId` and `actorId` must come from the authenticated host principal. Never accept these identifiers as trusted identity from a browser payload. The loop itself does not execute tools or approve plans; all side effects remain behind the existing HostAgent governance boundary.

## Text pipeline

1. Validate authenticated scope and actor identifiers and bound the prompt.
2. Retrieve a small number of relevant memory entries from the same scope only.
3. Send system context and user text to the injected native OM-0 runtime.
4. Persist the exchange through the injected memory adapter.
5. Return the assistant text and retrieval/write metadata.

## Voice pipeline

1. The host resolves an authenticated, tenant/owner-scoped audio asset.
2. whisper.cpp adapter transcribes the audio locally.
3. The text pipeline runs through the native OM-0 runtime and scoped memory.
4. Piper synthesizes the answer locally and returns WAV bytes.
5. The host returns the audio asset through its authenticated media response path.

No microphone access, arbitrary file path, shell command, model download, remote model API or network request is exposed by this component.

## Existing persistent memory integration

Use `createUnifiedMemoryAdapter(new UnifiedMemory({filePath: ...}))` to adapt OpenMind's append-only, provenance-aware `UnifiedMemory` ledger. Retrieval currently uses bounded lexical overlap over active facts; it is **not vector embeddings or semantic similarity**. The adapter stores a bounded text excerpt as a scoped conversation fact. Configure a private, persistent file path with appropriate filesystem permissions and backups.

## Example wiring

```js
import {UnifiedMemory} from "../../memory_systems/unified_memory/index.js";
import {createUnifiedMemoryAdapter, createLocalAssistantLoop} from "./index.js";
import {createLocalSpeechAdapters} from "../../data_and_model_adapters/local_speech_runtime/index.js";

const memory = createUnifiedMemoryAdapter(new UnifiedMemory({
  filePath: "/var/lib/openmind/memory/conversations.json"
}));
const speech = createLocalSpeechAdapters({
  whisperExecutable: "/opt/openmind/bin/whisper-cli",
  whisperModelPath: "/opt/openmind/models/ggml-base.bin",
  piperExecutable: "/opt/openmind/bin/piper",
  piperModelPath: "/opt/openmind/models/vi_VN-model.onnx"
});

// generate must be bound to the canonical local OM-0 runtime by the host.
const assistant = createLocalAssistantLoop({
  generate: ({messages, signal}) => generativeAI.generate(messages, {signal}),
  transcription: speech.transcription,
  synthesis: speech.synthesis,
  memory
});
```

The exact `GenerativeAI.generate` signature depends on the selected canonical runtime adapter; verify it in the host before wiring. The example is an integration sketch, not a claim that deployment is already configured.

## Tests

```bash
npm --prefix library run test:assistant-loop
npm --prefix library run test:speech
```
