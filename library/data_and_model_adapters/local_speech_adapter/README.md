# Local Speech Adapter

This adapter supplies a local-only Whisper.cpp STT function and Piper TTS function for injection into the existing media capability router or multimodal adapter registry.

## Host requirements

- Install a trusted Whisper.cpp CLI binary and an approved Whisper model.
- Install Piper and an approved voice model.
- Configure absolute executable and model paths on the trusted host.
- Keep model downloads and voice licensing review outside runtime startup.

## Example

Example integration (the host supplies asset resolution and storage):

import {createLocalSpeechAdapters, registerLocalSpeechAdapters} from "./index.js";
import {MediaCapabilityRouter} from "../media_capability_router/index.js";

const speech = createLocalSpeechAdapters({
  whisperExecutable: process.env.OPENMIND_WHISPER_BIN,
  whisperModel: process.env.OPENMIND_WHISPER_MODEL,
  piperExecutable: process.env.OPENMIND_PIPER_BIN,
  piperModel: process.env.OPENMIND_PIPER_MODEL
});

const mediaRouter = new MediaCapabilityRouter({ resolveAsset, storeGeneratedAsset });
registerLocalSpeechAdapters(mediaRouter, speech);

const transcript = await speech.transcribe({
  content: audioBytes,
  contentType: "audio/wav",
  signal
});
const audio = await speech.synthesize({text: "Xin chào OpenMind", signal});


The caller must enforce tenant authorization before invoking either function. The functions accept bytes/text only, never client-provided paths or commands. Process execution uses shell=false, bounded time/output, temporary directories and cleanup. The adapter does not download binaries/models or expose host paths to clients.

## Status

The adapter is implemented and unit-testable with an injected process runner. It is not enabled by default. A host must install the executables/models and perform Vietnamese accuracy, latency, concurrency and privacy acceptance before enabling it.
