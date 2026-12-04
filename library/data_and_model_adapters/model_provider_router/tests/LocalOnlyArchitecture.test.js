import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {
  createAnthropicMessagesProvider,
  createHybridMoEProvider,
  createOpenAICompatibleProvider,
  createOpenMindRuntime,
  resolveOpenMindRuntimeConfig,
  runOpenMindCLI
} from "../index.js";

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

test("the default runtime is native OM-0 with no network transport", () => {
  const config = resolveOpenMindRuntimeConfig({});
  assert.equal(config.model, "openmind-om0");
  assert.equal(config.modelDisplayName, "Mộc");
  assert.equal(config.backend, "openmind-native-stdio");
  assert.equal(config.networkAccess, false);
  assert.equal(config.checkpointPath, path.join(REPOSITORY_ROOT, "artifacts", "openmind-om0.pt"));
});

test("Mộc aliases resolve to the one native model", () => {
  for (const name of ["Mộc", "mộc", "moc", "om-0", "openmind-om0"]) {
    const config = resolveOpenMindRuntimeConfig({OPENMIND_MODEL: name});
    assert.equal(config.model, "openmind-om0");
    assert.equal(config.modelDisplayName, "Mộc");
  }
});

test("API keys, model URLs, alternate models and Hybrid HTTP are rejected", async () => {
  for (const env of [
    {OPENMIND_API_KEY: "secret"},
    {OPENMIND_MODEL_SERVER_TOKEN: "secret"},
    {OPENMIND_BASE_URL: "http://127.0.0.1:8765/v1"},
    {OPENMIND_BASE_URL: "https://api.example.test/v1"},
    {OPENMIND_HYBRID_MOE: "true"},
    {OPENMIND_MODEL: "gpt-4.1"}
  ]) {
    assert.throws(() => resolveOpenMindRuntimeConfig(env));
  }
  await assert.rejects(
    createOpenMindRuntime({fetchImpl: async () => { throw new Error("network must never be called"); }}),
    /Injected HTTP fetch transports are disabled/
  );
});

test("third-party and HTTP model factories fail closed", () => {
  assert.throws(() => createOpenAICompatibleProvider(), error => error.code === "HTTP_MODEL_INFERENCE_DISABLED");
  assert.throws(() => createHybridMoEProvider(), error => error.code === "HYBRID_MOE_HTTP_DISABLED");
  assert.throws(() => createAnthropicMessagesProvider(), error => error.code === "EXTERNAL_AI_PROVIDER_DISABLED");
});

test("retired server entrypoints do not contain active model HTTP listeners", async () => {
  const files = [
    "library/adapters/model_gateway/server.js",
    "library/foundation_models/om0_server.py",
    "library/foundation_models/hybrid_moe_server.py"
  ];
  for (const relative of files) {
    const source = await readFile(path.join(REPOSITORY_ROOT, relative), "utf8");
    assert.doesNotMatch(source, /ThreadingHTTPServer|createServer\s*\(|listen\s*\(/);
    assert.match(source, /disabled|retired/i);
  }
});

test("teacher generation has no HTTP client path", async () => {
  const source = await readFile(path.join(REPOSITORY_ROOT, "library/foundation_models/teacher_data_pipeline.py"), "utf8");
  assert.doesNotMatch(source, /urllib|urlopen|requests\.|httpx|huggingface_hub|Ollama/i);
  assert.match(source, /openmind-native-checkpoint/);
});

test("CLI help advertises the native worker and requires no model server", async () => {
  let output = "";
  const result = await runOpenMindCLI(["help"], {output: {write: value => { output += value; }}});
  assert.equal(result.ok, true);
  assert.match(output, /native local AI/);
  assert.match(output, /No model HTTP server/);
  assert.doesNotMatch(output, /Ollama|OPENMIND_API_KEY|OPENMIND_BASE_URL/);
});

test("training asset helper never downloads hosted model or dataset assets", async () => {
  const source = await readFile(path.join(REPOSITORY_ROOT, "tools/fetch_open_training_assets.py"), "utf8");
  assert.doesNotMatch(source, /huggingface_hub|HfApi|snapshot_download|hf_hub_download|requests\.|httpx|urlopen|urllib\.request/i);
  assert.match(source, /Automatic model\/dataset downloads are disabled/);
  assert.match(source, /if args\.models or args\.datasets is not None/);
  assert.match(source, /network_operations.*git source fetch/s);
  assert.match(source, /--verify-local/);
});

test("canonical runtimes compose one OpenMind master, not a multi-master network", async () => {
  const generative = await readFile(path.join(REPOSITORY_ROOT, "library/agent_systems/generative_runtime/index.js"), "utf8");
  const nativeRuntime = await readFile(path.join(REPOSITORY_ROOT, "library/data_and_model_adapters/model_provider_router/runtime.js"), "utf8");
  assert.match(generative, /createOpenMindMaster\(/);
  assert.doesNotMatch(generative, /createOpenMindMasterNetwork/);
  assert.match(nativeRuntime, /createOpenMindMaster\(/);
  assert.doesNotMatch(nativeRuntime, /createOpenMindMasterNetwork/);
  assert.match(generative, /SINGLE_INTELLIGENCE_ONLY/);
});

test("the product does not ship a browser chat workspace", async () => {
  await assert.rejects(
    readFile(path.join(REPOSITORY_ROOT, "assistant.html"), "utf8"),
    error => error && error.code === "ENOENT"
  );
  const readme = await readFile(path.join(REPOSITORY_ROOT, "README.md"), "utf8");
  const landingPage = await readFile(path.join(REPOSITORY_ROOT, "index.html"), "utf8");
  assert.doesNotMatch(readme, /assistant\\.html|AI Workspace/);
  assert.doesNotMatch(landingPage, /assistant\\.html/);
});
