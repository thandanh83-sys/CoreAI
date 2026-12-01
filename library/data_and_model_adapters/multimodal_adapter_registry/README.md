# Multimodal Adapter Registry

The registry connects asset references to explicit host-provided handlers. Validator acceptance of an `asset_ref` does not imply that a modality is supported.

| Media type | Handler | Capability |
|---|---|---|
| image | `handlers.image` | `process-image` |
| audio / voice input | `handlers.audio` | `process-audio` |
| video | `handlers.video` | `process-video` |
| PDF | `handlers.pdf` | `extract-pdf` |
| document | `handlers.document` | `extract-document` |

Assets are resolved by a host-owned store using opaque asset IDs and tenant scope. The returned asset must match the requested ID, scope and media type. Size limits apply; supplied SHA-256 values are checked against actual bytes. Each modality requires authorization and an installed handler. Missing adapters fail closed.

For Transformers.js voice input, configure a host pipeline with task `automatic-speech-recognition`; for speech output, use `createTransformersSpeechSynthesis()` with a `text-to-audio` adapter as `speechSynthesis`; it converts mono Float32 audio output into WAV bytes. Image tasks such as `image-classification` can be registered as `handlers.image`. The host installs Transformers.js, chooses approved models, supplies the pipeline factory, manages model weights and applies resource limits. Video, PDF and document parsing require separate real handlers.

Inject the registry as `multimodalProcessor` into `UnifiedRuntime`. Asset parts are processed before planning; safe failure is returned when a required adapter is missing. Speech output requires a separate authorization grant, host speech function and tenant-scoped asset writer.
