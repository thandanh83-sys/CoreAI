import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { ModelProviderRouter } from "./router.js";
import { runOpenMindCLI } from "./cli.js";

export { ModelProviderRouter } from "./router.js";
export { createOpenAICompatibleProvider } from "./openai-compatible-provider.js";
export { createHybridMoEProvider } from "./hybrid-moe-provider.js";
export { createAnthropicMessagesProvider, createHybridSolverReviewer } from "./hybrid_solver_reviewer.js";
export { GenerativeAI } from "./generative-ai.js";
export { GenerativeConversation } from "./generative-conversation.js";
export { resolveOpenMindRuntimeConfig, createOpenMindRuntime } from "./runtime.js";
export { runOpenMindCLI } from "./cli.js";

export default ModelProviderRouter;

const directExecution = process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (directExecution) {
  runOpenMindCLI()
    .then(result => {
      if (result?.ok === false) process.exitCode = 1;
    })
    .catch(error => {
      process.stderr.write("OpenMind CLI failed: " + (error?.message || String(error)) + "\n");
      process.stderr.write("Check that a trained local OM-0 checkpoint is installed and that the native worker can load it.\n");
      process.exitCode = 1;
    });
}
