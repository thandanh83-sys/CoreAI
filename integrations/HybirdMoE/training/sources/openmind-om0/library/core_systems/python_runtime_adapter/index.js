import { spawn } from "node:child_process";
import { realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

const MAX_INPUT_BYTES = 1024 * 1024;
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
const MAX_STDERR_BYTES = 64 * 1024;
const DEFAULT_TIMEOUT_MS = 10000;

function insideDirectory(root, target) {
  const rel = relative(root, target);
  return Boolean(rel) && rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
}

export async function invokePythonBridge({
  componentDirectory,
  bridgePath,
  payload,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  pythonExecutable = process.env.COREAI_PYTHON || (process.platform === "win32" ? "python" : "python3")
} = {}) {
  if (typeof componentDirectory !== "string" || typeof bridgePath !== "string") {
    throw new TypeError("componentDirectory and bridgePath are required");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new TypeError("Python bridge payload must be an object");
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60000) {
    throw new RangeError("timeoutMs must be between 100 and 60000");
  }

  const root = await realpath(componentDirectory);
  const target = await realpath(resolve(root, bridgePath));
  if (!insideDirectory(root, target)) {
    throw new Error("Python bridge must stay inside its component directory");
  }

  const input = JSON.stringify(payload);
  if (Buffer.byteLength(input, "utf8") > MAX_INPUT_BYTES) {
    throw new RangeError("Python bridge input exceeds the 1 MiB limit");
  }

  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(pythonExecutable, ["-I", "-B", "-X", "utf8", target], {
      cwd: root,
      shell: false,
      windowsHide: true,
      stdio: ["pipe", "pipe", "pipe"],
      env: {
        PATH: process.env.PATH || "",
        SYSTEMROOT: process.env.SYSTEMROOT || "",
        WINDIR: process.env.WINDIR || "",
        TEMP: process.env.TEMP || "",
        TMP: process.env.TMP || "",
        PYTHONIOENCODING: "utf-8",
        PYTHONUTF8: "1"
      }
    });

    let stdout = "";
    let stderr = "";
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) rejectPromise(error);
      else resolvePromise(value);
    };

    const timer = setTimeout(() => {
      child.kill();
      finish(new Error("Python component execution timed out"));
    }, timeoutMs);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", chunk => {
      stdout += chunk;
      if (Buffer.byteLength(stdout, "utf8") > MAX_OUTPUT_BYTES) {
        child.kill();
        finish(new Error("Python bridge output exceeds the 2 MiB limit"));
      }
    });
    child.stderr.on("data", chunk => {
      stderr += chunk;
      if (Buffer.byteLength(stderr, "utf8") > MAX_STDERR_BYTES) {
        stderr = stderr.slice(-MAX_STDERR_BYTES);
      }
    });
    child.on("error", error => finish(error));
    child.on("close", code => {
      if (settled) return;
      let result;
      try {
        result = JSON.parse(stdout);
      } catch {
        finish(new Error("Python bridge returned invalid JSON" + (stderr ? ": " + stderr : "")));
        return;
      }
      if (code !== 0 || result?.ok !== true) {
        finish(new Error(result?.error || stderr || "Python component failed"));
        return;
      }
      finish(null, result.result);
    });

    child.stdin.on("error", error => finish(error));
    child.stdin.end(input);
  });
}

export const PythonRuntimeAdapter = Object.freeze({
  invoke: invokePythonBridge
});

export default PythonRuntimeAdapter;
