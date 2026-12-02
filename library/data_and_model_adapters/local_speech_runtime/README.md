# Local Speech Runtime

Opt-in local speech adapters for OpenMind's existing `MediaCapabilityRouter`.

## Supported engines

- **Speech-to-text:** whisper.cpp CLI (`whisper-cli` or a compatible build).
- **Text-to-speech:** Piper CLI.

The component does not download, bundle, or silently execute third-party binaries or model weights. Install and verify the binaries and model files on the host yourself. The adapter requires absolute executable/model paths, invokes processes without a shell, uses private temporary directories, enforces time/output/input limits, and removes temporary files after each request.

## Register with the existing media router

```js
import {registerLocalSpeechAdapters} from "./library/data_and_model_adapters/local_speech_runtime/index.js";

registerLocalSpeechAdapters(mediaRouter, {
  whisperExecutable: "/opt/openmind/bin/whisper-cli",
  whisperModelPath: "/opt/openmind/models/ggml-base.bin",
  piperExecutable: "/opt/openmind/bin/piper",
  piperModelPath: "/opt/openmind/models/vi_VN-model.onnx",
  timeoutMs: 120000,
  maxAssetBytes: 20 * 1024 * 1024
});
```

Use the returned adapters only with the authenticated, tenant-scoped asset flow already provided by `MediaCapabilityRouter`. Do not expose arbitrary executable paths or model paths to browser requests.

## Voice workspace flow

1. The browser asks for microphone access only after the user presses the record button.
2. The user stops recording and explicitly submits the audio asset.
3. The authenticated host resolves the asset and calls the registered transcription adapter.
4. The generated answer can be sent to the existing synthesis operation if the host/UI enables it.

This does not add wake-word detection. It also does not make the browser or API ready until the host has installed compatible binaries/models and verified them with an end-to-end audio test.

## Test

```bash
npm --prefix library test
```
