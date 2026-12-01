import { createOpenAICompatibleProvider } from "../../data_and_model_adapters/model_provider_router/openai-compatible-provider.js";
import { ModelProviderRouter } from "../../data_and_model_adapters/model_provider_router/router.js";
import { resolveOpenMindRuntimeConfig } from "../../data_and_model_adapters/model_provider_router/runtime.js";
import { createOpenMindModelGateway } from "./index.js";

const env = process.env;
const token = env.OPENMIND_GATEWAY_TOKEN;
if (typeof token !== "string" || token.length < 32) {
  throw new Error("Set OPENMIND_GATEWAY_TOKEN to a host-managed secret of at least 32 characters.");
}
const config = resolveOpenMindRuntimeConfig(env);
const provider = createOpenAICompatibleProvider({
  id: "openmind-configured-model",
  baseURL: config.baseURL,
  model: config.model,
  apiKey: config.apiKey,
  timeoutMs: config.timeoutMs,
  maxTokens: config.maxTokens
});
const router = new ModelProviderRouter({ providers: [provider] });
const gateway = await createOpenMindModelGateway({
  router,
  token,
  host: "127.0.0.1",
  port: Number(env.OPENMIND_GATEWAY_PORT || 8766),
  maxBodyBytes: Number(env.OPENMIND_GATEWAY_MAX_BODY_BYTES || 1_048_576),
  maxConcurrentRequests: Number(env.OPENMIND_GATEWAY_MAX_CONCURRENT || 16),
  requestsPerMinute: Number(env.OPENMIND_GATEWAY_REQUESTS_PER_MINUTE || 60),
  requestTimeoutMs: config.timeoutMs,
  authorize: async ({ model }) => model === config.model
});
process.stdout.write("OpenMind model gateway listening on http://127.0.0.1:" + gateway.address.port + "\n");
process.stdout.write("Configured model: " + config.model + "\n");

const shutdown = async () => {
  await gateway.close();
  process.exit(0);
};
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
