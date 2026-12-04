import { createInterface } from "node:readline/promises";
import { createNativeOM0Provider } from "./native-om0-provider.js";
import { createOpenMindRuntime, resolveOpenMindRuntimeConfig } from "./runtime.js";

function printOpenMindCLIHelp(output = process.stdout) {
  output.write([
    "OpenMind — native local AI", "",
    "Commands:",
    "  npm --prefix library run ai:status",
    "  npm --prefix library run ai:health",
    "  npm --prefix library run ai:chat",
    "  npm --prefix library run ai:ask -- \"Câu hỏi của bạn\"",
    "  npm --prefix library run ai:plan -- \"Mục tiêu cần lập kế hoạch\"", "",
    "Environment: OPENMIND_CHECKPOINT_PATH, OPENMIND_PYTHON, OPENMIND_DEVICE, OPENMIND_TIMEOUT_MS, OPENMIND_MAX_TOKENS",
    "Default model: openmind-om0 (local checkpoint; private Python/PyTorch worker over stdio)",
    "No model HTTP server, external inference endpoint, API key or provider account is used.",
    "Plans are validated drafts only; they do not execute agents."
  ].join("\n") + "\n");
}

export async function runOpenMindCLI(argv = process.argv.slice(2), {
  env = process.env, input = process.stdin, output = process.stdout, registry = null, core = null
} = {}) {
  const [command = "help", ...args] = argv;
  if (["help", "--help", "-h"].includes(command)) {
    printOpenMindCLIHelp(output);
    return { ok: true, command: "help" };
  }
  const config = resolveOpenMindRuntimeConfig(env);

  if (command === "status") {
    const [{ AgentRegistry, componentLoadReport }, { openMindCore }] = await Promise.all([
      import("../../agent_systems/registry.js"),
      import("../../core_systems/component_registry.js")
    ]);
    const selectedRegistry = registry || AgentRegistry;
    const selectedCore = core || openMindCore;
    output.write(JSON.stringify({
      model: config.model, checkpointPath: config.checkpointPath,
      backend: config.backend, networkAccess: false,
      agentCount: selectedRegistry.getAllAgentKeys().length,
      capabilityCount: selectedRegistry.listCapabilities().length,
      componentLoad: {
        loaded: componentLoadReport.loaded?.length ?? null,
        errors: componentLoadReport.errors?.length ?? null
      }
    }, null, 2) + "\n");
    return { ok: true, command: "status", checkpointValidated: false };
  }

  if (command === "health") {
    const provider = createNativeOM0Provider(config);
    try {
      const result = await provider.healthCheck();
      output.write(JSON.stringify({
        providerId: provider.id, model: config.model, checkpointPath: config.checkpointPath,
        backend: "native-stdio", networkAccess: false,
        ok: result.ok, status: result.status, device: result.device ?? null,
        code: result.code ?? null, error: result.error ?? null
      }, null, 2) + "\n");
      return result;
    } finally {
      await provider.close();
    }
  }

  if (!["chat", "ask", "plan"].includes(command)) {
    output.write("Unknown command: " + command + "\n");
    printOpenMindCLIHelp(output);
    return { ok: false, code: "UNKNOWN_COMMAND" };
  }

  const runtime = await createOpenMindRuntime({ ...config, registry, core });
  try {
    if (command === "plan") {
      const goalText = args.join(" ").trim();
      if (!goalText) throw new Error("Provide a goal after --.");
      const plan = await runtime.master.plan({ text: goalText });
      output.write(JSON.stringify(plan, null, 2) + "\n");
      return plan;
    }
    if (command === "ask") {
      const message = args.join(" ").trim();
      if (!message) throw new Error("Provide a question after --.");
      const result = await runtime.conversation.reply({ sessionId: "openmind-cli-" + process.pid, message });
      output.write((result.ok ? result.message : "OpenMind error: " + result.code) + "\n");
      return result;
    }
    output.write("OpenMind · " + runtime.config.model + "\nNhập /exit để kết thúc.\n");
    const terminal = createInterface({ input, output });
    const sessionId = "openmind-cli-" + process.pid;
    try {
      while (true) {
        const line = await terminal.question("Bạn: ");
        const message = line.trim();
        if (!message) continue;
        if (["/exit", "/quit", "exit"].includes(message.toLocaleLowerCase())) break;
        const result = await runtime.conversation.reply({ sessionId, message });
        output.write((result.ok ? "OpenMind: " + result.message : "OpenMind error: " + result.code) + "\n\n");
      }
    } finally {
      terminal.close();
    }
    return { ok: true, command: "chat" };
  } finally {
    await runtime.close();
  }
}
