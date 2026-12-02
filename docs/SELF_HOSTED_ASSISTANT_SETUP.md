# OpenMind Self-Hosted Assistant — Implementation and Setup

This guide describes the first-party, offline-capable assistant already implemented in this repository. It uses OpenMind's own OM-0 model server, the existing local assistant loop, local whisper.cpp/Piper adapters and OpenMind's scoped UnifiedMemory ledger.

## Important architecture decision

Do not replace the existing runtime with a separate Ollama/ChromaDB application. OpenMind already has:
- A native OM-0 decoder model, training pipeline and OpenAI-compatible local inference server.
- A model provider router that rejects remote HTTP model endpoints and third-party API credentials.
- A local assistant loop that composes model generation, optional speech adapters and scoped memory.
- A whisper.cpp/Piper process adapter with bounded execution, timeouts, output limits and no shell invocation.
- UnifiedMemory, an append-only, provenance-aware and scope-isolated memory ledger.

The assistant's default model is `openmind-om0` at `http://127.0.0.1:8765/v1`. OM-0 is randomly initialized and must be trained locally; the small tracked starter corpus is for smoke tests and early experiments, not a production-quality corpus.

## Component map

| Layer | Implementation | Current boundary |
|---|---|---|
| Foundation model | `library/foundation_models/om0_model.py` | Native model architecture; train a checkpoint locally |
| Model server | `library/foundation_models/om0_server.py` | Loopback HTTP server; OpenAI-compatible chat completions |
| Provider router | `library/data_and_model_adapters/model_provider_router/` | Local-only endpoint validation; remote model URLs rejected |
| Speech | `library/data_and_model_adapters/local_speech_runtime/` | Local whisper.cpp and Piper binaries/models supplied by host |
| Memory | `library/memory_systems/unified_memory/` | Persistent, scoped ledger; assistant adapter uses bounded lexical recall |
| Orchestrator | `library/agent_systems/local_assistant_loop/` | Text and voice pipeline; host injects trusted adapters and identity |
| Governance | Existing HostAgent / unified runtime | Tool execution remains outside this loop and behind host approval |

## 1. Prepare the local model

From the repository root, create a Python virtual environment and install PyTorch:

PowerShell:
```powershell
python -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
python -m pip install --upgrade pip
python -m pip install torch
```

Git Bash:
```bash
python -m venv .venv
source .venv/Scripts/activate
python -m pip install --upgrade pip
python -m pip install torch
```

Train a small CPU smoke-test checkpoint:

```bash
python library/foundation_models/openmind_lm.py train \
  --data training-data/om0 \
  --output artifacts/openmind-om0.pt \
  --steps 500 --seq-len 128 \
  --d-model 64 --layers 2 --heads 4 --kv-heads 2 \
  --position-embedding rotary --batch-size 1 --device cpu
```

Check the checkpoint before serving:

```bash
python library/foundation_models/openmind_lm.py status \
  --checkpoint artifacts/openmind-om0.pt --device auto
```

Run the native model server:

```bash
python library/foundation_models/openmind_lm.py serve \
  --checkpoint artifacts/openmind-om0.pt --host-port 8765 --device auto
```

The server binds to loopback by default. Keep it on loopback for a single-machine deployment. If you deliberately bind beyond loopback, configure a strong `OPENMIND_MODEL_SERVER_TOKEN` (at least 32 characters) and protect the host/network. Never expose the inference port directly to the public Internet.

In a second terminal, verify the server and the provider configuration:

```bash
curl http://127.0.0.1:8765/health
npm --prefix library run ai:status
npm --prefix library run ai:health
```

The default runtime selects `openmind-om0`. Do not set `OPENMIND_API_KEY`; the runtime rejects it. `OPENMIND_BASE_URL` must remain a loopback URL or the private `om0-model` service hostname.

## 2. Install local speech engines

Install whisper.cpp and Piper on the same trusted host. Obtain model files from sources whose licenses permit your intended use, and keep the executable and model files outside the public repository. This repository does not download speech binaries or voice models automatically.

The adapter expects absolute paths:
- whisper.cpp CLI executable (commonly named `whisper-cli`) and a local Whisper model file such as `ggml-base.bin`.
- Piper executable and its matching local `.onnx` voice model.

The local speech adapter invokes whisper.cpp with `-m MODEL -f AUDIO -nt -np`, and Piper with `--model MODEL --output_file OUTPUT.wav`. It uses `spawn(..., {shell:false})`, a restricted child-process environment, bounded audio size, timeout and output limits, and temporary files that are removed after each request.

Example paths (replace them with files that actually exist on your machine):

Windows:
```text
C:\\OpenMind\\bin\\whisper-cli.exe
C:\\OpenMind\\models\\ggml-base.bin
C:\\OpenMind\\bin\\piper.exe
C:\\OpenMind\\models\\vi_VN-voice.onnx
```

Linux:
```text
/opt/openmind/bin/whisper-cli
/opt/openmind/models/ggml-base.bin
/opt/openmind/bin/piper
/opt/openmind/models/vi_VN-voice.onnx
```

The exact Vietnamese voice availability and license depend on the voice package you choose; do not assume a model exists until the matching ONNX and configuration files are present.

## 3. Configure persistent memory and assistant loop

Use OpenMind's `UnifiedMemory` rather than introducing a second vector database. The local assistant adapter stores exchanges as scoped conversation facts. Its current retrieval is lexical overlap, not vector embeddings; this is intentional and must not be described as semantic/vector search.

A trusted host should:
1. Construct `UnifiedMemory` with a private persistent file path.
2. Wrap it with `createUnifiedMemoryAdapter()`.
3. Create speech adapters with absolute executable/model paths.
4. Create the local assistant using `createOpenMindLocalAssistant()`.
5. Obtain `scopeId` and `actorId` from the authenticated host principal, never from untrusted browser input.
6. Send audio through the authenticated media-asset path; do not accept arbitrary filesystem paths from a client.

Example wiring:

```js
import {UnifiedMemory} from "./library/memory_systems/unified_memory/index.js";
import {
  createUnifiedMemoryAdapter,
  createOpenMindLocalAssistant
} from "./library/agent_systems/local_assistant_loop/index.js";
import {
  createLocalSpeechAdapters
} from "./library/data_and_model_adapters/local_speech_runtime/index.js";

const memory = createUnifiedMemoryAdapter(new UnifiedMemory({
  filePath: "./var/private/conversations.json"
}));

const speech = createLocalSpeechAdapters({
  whisperExecutable: "/opt/openmind/bin/whisper-cli",
  whisperModelPath: "/opt/openmind/models/ggml-base.bin",
  piperExecutable: "/opt/openmind/bin/piper",
  piperModelPath: "/opt/openmind/models/vi_VN-voice.onnx"
});

const {assistant, runtime} = await createOpenMindLocalAssistant({
  runtimeOptions: {},
  transcription: speech.transcription,
  synthesis: speech.synthesis,
  memory
});

// scopeId and actorId must be taken from the authenticated host session.
const reply = await assistant.processText({
  text: "Xin chào OpenMind",
  scopeId: authenticatedPrincipal.tenantId,
  actorId: authenticatedPrincipal.id
});

// For audio, content is already-authorized audio bytes, not a client file path.
const voiceReply = await assistant.processVoice({
  content: audioBytes,
  contentType: "audio/wav",
  scopeId: authenticatedPrincipal.tenantId,
  actorId: authenticatedPrincipal.id
});
```

For a single-user host without tenant isolation, the host may define a fixed local scope and actor after authenticating the local user. Do not use a browser-provided identity as an authorization decision.

## 4. Run repository tests

From the repository root:

```bash
npm --prefix library test
npm --prefix library run test:assistant-loop
npm --prefix library run test:speech
python -m pytest library/foundation_models
```

The tests validate the code contracts. They do not prove that local model checkpoints, speech binaries, voice models or a production host have been installed.

## 5. Offline and security rules

- Once binaries, checkpoints and voice assets are installed, inference and speech processing can run without external AI APIs.
- Initial installation may require obtaining source code/model assets. Verify provenance and licenses, then keep runtime network access disabled if strict air-gapping is required.
- Keep model and speech ports on loopback/private networks; do not publish them to the Internet.
- Do not put model tokens, private datasets, checkpoints or voice assets in Git.
- Preserve HostAgent approval and audit boundaries for tools. The local assistant loop intentionally reports `toolExecutionEnabled: false`; it is not permission to run arbitrary shell commands.
- Back up the UnifiedMemory data file securely. Memory facts may contain private conversation content.
- OM-0's small byte-level model is a research/training project. Its presence does not mean it matches the quality of a pretrained 7B instruction model.

## Implementation status

The core software components are present in the repository. A machine-specific deployment is only ready after the host installs PyTorch, trains and validates a checkpoint, installs licensed local speech binaries/models, supplies the persistent memory path, wires authenticated host identities and runs the tests above. Do not label the assistant production-ready before those steps have been verified on the target machine.
