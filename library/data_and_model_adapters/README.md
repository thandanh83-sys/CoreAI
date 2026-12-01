<p align="center"><img src="https://raw.githubusercontent.com/thandanh83-sys/OpenMind/main/assets/svg-library/brand-mark-light.svg" width="48" alt="OpenMind" /></p>

# Data & Model Adapters

<p align="center"><em>Ranh giới tích hợp với provider do host cung cấp.</em></p>

## Component

- `model-provider-router` — chọn adapter do caller inject dựa trên operation, model, capability, preference và exclusion constraints.

Router không tạo network client, không lấy credential và không đảm bảo provider availability. Transport, authentication, retry, rate limit và lifecycle thuộc host adapter; các phần này cần được kiểm thử riêng.

~~Router không phải model runtime.~~

---

<p align="center"><sub><em>OpenMind · Mở rộng tư duy. Kiến tạo AI có cấu trúc.</em></sub></p>


## Provider readiness and media routing

- `model_provider_router/` provides explicit provider selection, one-shot invocation and `router.probe(providerId)`. The OpenAI-compatible provider probes `GET /models` with a bounded timeout and reports endpoint reachability separately from whether the configured model appears in the returned model list.
- `media_capability_router/` handles host-resolved image, audio, video and document asset references. It enforces tenant-aware host resolution, media type, optional SHA-256, payload/output limits and explicit processor registration.
- Audio output is supported only when a host registers a `synthesize-audio` processor and a tenant-aware `storeGeneratedAsset` callback. No speech model, weights, storage backend or credentials are downloaded or activated implicitly.
- `transformers_js_pipeline_adapter/` already supports image, automatic speech recognition and text-to-audio task contracts, but requires a host-installed Transformers.js runtime, approved model weights and explicit handler registration.

Run `npm --prefix library run ai:health` to probe the configured provider. Run `npm --prefix library run ai:gateway` only after setting `OPENMIND_GATEWAY_TOKEN` to a host-managed secret of at least 32 characters. The gateway binds to loopback and does not expose a general-purpose proxy.
