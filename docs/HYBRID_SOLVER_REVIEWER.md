# Hybrid DeepSeek Solver + Claude Reviewer

## Purpose and boundary

OpenMind can run a local/open-weight model as the first-pass Solver and optionally send its draft to Claude for independent review. This is a provider-level collaboration pattern, not a merge of model weights. Claude model weights are not available for direct insertion into DeepSeek. Distillation is a separate, licensed-data training workflow and is not performed by this adapter.

This implementation plugs into the existing `UnifiedRuntime` dependency contracts:

- `specialistAI.evaluate()`: calls the configured Solver and returns a candidate.
- `contextRanker.synthesize()`: calls the optional Reviewer and returns reviewed text.
- `GovernanceGate`, `HostAgent`, request authentication, ingress controls, output egress and audit remain owned by the existing UnifiedRuntime.
- Neither model can approve a plan or execute a tool. Model output is a proposal only.

## Install and configure

Node.js 18 or newer is required. The local DeepSeek endpoint must implement the OpenAI Chat Completions API. Example local endpoint (Ollama or another compatible server):

```sh
OPENMIND_SOLVER_BASE_URL=http://127.0.0.1:11434/v1
OPENMIND_SOLVER_MODEL=deepseek-r1:8b
```

Claude review is optional and can incur Anthropic API charges. Leave it disabled to use the local Solver only. To enable review, provide the key through the host's secret manager or an untracked environment file:

```sh
ANTHROPIC_API_KEY=...
OPENMIND_REVIEWER_MODEL=claude-3-5-sonnet-latest
OPENMIND_REQUIRE_REVIEWER=true
```

Never commit real keys, put them in browser code, or expose them in logs. The adapter calls only the official HTTPS Anthropic Messages endpoint. No API call is made until the provider's `complete()` method is invoked.

## Compose the model adapters

```js
import {
  ModelProviderRouter,
  createOpenAICompatibleProvider,
  createAnthropicMessagesProvider,
  createHybridSolverReviewer
} from "../library/data_and_model_adapters/model_provider_router/index.js";

const solverModel = process.env.OPENMIND_SOLVER_MODEL || "deepseek-r1:8b";
const providerRouter = new ModelProviderRouter({
  providers: [createOpenAICompatibleProvider({
    id: "deepseek-local",
    baseURL: process.env.OPENMIND_SOLVER_BASE_URL || "http://127.0.0.1:11434/v1",
    model: solverModel,
    operations: ["generate-text"],
    capabilities: ["text-generation"],
    enabled: true
  })]
});

const solver = {
  async complete({system, prompt, signal}) {
    const result = await providerRouter.invoke(
      {systemPrompt: system, prompt},
      {operation: "generate-text", model: solverModel, preferredProvider: "deepseek-local", signal}
    );
    if (!result.ok) throw Object.assign(new Error(result.code), {code: result.code});
    return {...result.result, provider: result.providerId};
  }
};

const reviewer = process.env.ANTHROPIC_API_KEY
  ? createAnthropicMessagesProvider({
      apiKey: process.env.ANTHROPIC_API_KEY,
      model: process.env.OPENMIND_REVIEWER_MODEL || "claude-3-5-sonnet-latest"
    })
  : null;

const hybrid = createHybridSolverReviewer({
  solver,
  reviewer,
  requireReviewer: process.env.OPENMIND_REQUIRE_REVIEWER === "true"
});

// Inject hybrid into the existing UnifiedRuntime constructor:
// new UnifiedRuntime({...existingDependencies, specialistAI: hybrid, contextRanker: hybrid});
```

The existing Runtime still requires its normal request validator, profiler, ingress proxy, Meta Orchestrator, agent dispatcher, GovernanceGate, output egress and audit dependencies. Execution additionally requires HostAgent and a host-side approval verifier. This adapter alone does not start a server or make those dependencies available.

## Trust zones

- Trusted context is restricted to the task intent, goal, requested capabilities and plan proposal supplied by the host runtime.
- User content, retrieved content, tool output, Solver output and Agent proposals are treated as untrusted data.
- The Solver and Reviewer receive explicit trust-boundary instructions and delimited untrusted sections.
- Model text is never parsed as executable commands by this module.
- Do not place credentials, raw access tokens or unrelated private records in model prompts.
- Treat prompt delimiters as defense-in-depth, not a complete prompt-injection solution. Authorization and execution safety are enforced outside the model.

## Fast path and fallback

The module does not implement a privileged fast path. If the Reviewer is absent and `requireReviewer=false`, the result is explicitly marked `review.status = "skipped"` and `trust = "unreviewed-model-output"`. If review is mandatory, missing Reviewer configuration fails closed. Provider errors are surfaced; there is no automatic replay or hidden fallback.

A product-level fast path must be selected by Meta Orchestrator and must still pass the same ingress, Governance, output validation and required audit stages. Read-only classification must not be inferred from model text alone.

## OAuth / MCP authorization

This module does not implement an OAuth authorization server, dynamic client registration, consent storage, PKCE, token issuance, refresh-token rotation or MCP authorization discovery. Those are host identity/security responsibilities and must be implemented against the current MCP authorization specification by a dedicated identity adapter. In particular:

- Consent must be scoped to the exact client and resource/audience.
- Use Authorization Code + PKCE, state/nonce validation and exact registered redirect URI matching.
- Do not infer consent from a browser cookie belonging to a different client.
- Tokens must be audience-bound, short-lived where possible, and least-privilege.
- A model or agent must never mint, exchange, widen or approve credentials.

Do not describe the platform as OAuth/MCP production-ready until a conformant identity adapter and protocol-level security tests are deployed.

## Tests

Run from `library/`:

```sh
npm test
```

The focused tests cover trust-zone prompt construction, reviewed/unreviewed status, fail-closed mandatory review, the Anthropic Messages request shape and rejection of non-official endpoints. They do not verify live provider credentials, actual model quality, OAuth conformance or production deployment.
