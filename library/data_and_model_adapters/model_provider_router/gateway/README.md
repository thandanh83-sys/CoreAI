# OpenMind Model Gateway

A standalone authenticated OpenAI Chat Completions-compatible application gateway reusing `createOpenAICompatibleProvider()`; it is not a generic forward proxy.

Run from `library/` with `OPENMIND_GATEWAY_API_KEY` set to at least 32 random characters, then run `npm run gateway:start`. Configure `OPENMIND_GATEWAY_MODEL`, `OPENMIND_GATEWAY_UPSTREAM_URL`, `OPENMIND_GATEWAY_UPSTREAM_ALLOWLIST`, `OPENMIND_API_KEY`, `OPENMIND_GATEWAY_HOST` and `OPENMIND_GATEWAY_PORT` as required.

Routes: `GET /healthz` (liveness), authenticated `GET /v1/models`, authenticated `POST /v1/chat/completions`. Chat is text-only and non-streaming. Exact upstream-origin allowlisting, HTTPS for non-loopback upstreams, fixed routes, no redirects, bounded body/concurrency/per-IP rate, and no payload logging are enforced. Arbitrary URLs and model IDs are rejected.

The gateway binds to loopback by default and does not terminate TLS. If exposed beyond localhost, use a trusted TLS ingress, restrict network access, store secrets in a secret manager, and apply distributed edge rate limiting. Never deploy it as an open proxy.
