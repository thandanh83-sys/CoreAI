# Multimodal Capability Runtime

Provider-neutral routing contracts for vision, OCR, image generation, code, formal math, embeddings, reranking, audio, video, computer use and spatial models.

The runtime does not bundle weights, download models, start servers, or claim upstream capabilities are installed. Host code injects provider adapters.

Computer-use providers fail closed unless the host approval gate explicitly returns true. Network, file, device and OS permissions remain the host responsibility. Audit callbacks should never log secrets, prompts, raw media or personal data.

A registered provider is not proof of model availability or quality. Concrete model transports, weights, datasets and benchmarks remain separate integrations.
