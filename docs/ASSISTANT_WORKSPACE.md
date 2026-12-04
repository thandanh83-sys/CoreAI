# Browser AI Workspace — retired

**Status:** removed from the OpenMind product on 2026-12-04.

The former `assistant.html` page and its browser chat assets have been removed. OpenMind is not a hosted chatbot website and does not require a browser interface, a remote application API, or an external AI provider.

## Current operating path

- Use the local CLI commands documented in [AI_GENERATIVE_RUNTIME.md](AI_GENERATIVE_RUNTIME.md).
- Node.js starts the OpenMind Python/PyTorch inference worker on demand and communicates through a private stdin/stdout JSON-lines pipe.
- The worker does not expose a model HTTP listener and the canonical runtime rejects external model API keys, URLs, and HTTP inference transports.
- The worker is a local background process for an active CLI session. An always-on operating-system daemon is not yet implemented.

## Verified limitations

- The canonical runtime currently accepts only the OpenMind OM-0 model ID.
- The repository does not contain a trained, evaluated OM-0 checkpoint. OM-0 starts from random initialization; a working training script is not evidence of useful assistant quality.
- The bundled sample corpus is not approved for training because its source, license, and privacy reviews are pending.
- The supported model scope is text-only. Audio, image, and video capabilities remain frozen.
- A successful source test does not prove offline operation or model quality on the target computer.

This file is retained only as a migration note explaining why the former browser workspace is no longer part of the product.
