import {spawn} from "node:child_process";
import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {isAbsolute, join} from "node:path";
import {randomUUID} from "node:crypto";
import {Buffer} from "node:buffer";

const AUDIO_EXTENSIONS = Object.freeze({
  "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/mpeg": ".mp3",
  "audio/ogg": ".ogg", "audio/webm": ".webm", "audio/mp4": ".m4a"
});
const CHILD_ENV_KEYS = Object.freeze([
  "PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "HOME", "LANG",
  "LC_ALL", "LD_LIBRARY_PATH", "DYLD_LIBRARY_PATH", "OMP_NUM_THREADS"
]);

function absoluteFile(value, name) {
  if (typeof value !== "string" || !value.trim() || !isAbsolute(value)) {
    throw new TypeError(name + " must be an absolute filesystem path");
  }
  return value;
}
function boundedInteger(value, name, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(name + " is outside the allowed range");
  }
  return value;
}
function processError(code, message) {
  return Object.assign(new Error(message), {code});
}
function runBoundedProcess(executable, args, {
  input = Buffer.alloc(0), timeoutMs, maxOutputBytes, signal = null,
  spawnImpl = spawn, env = {}
} = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(processError("LOCAL_SPEECH_ABORTED", "Speech operation was aborted"));
    let child;
    try {
      child = spawnImpl(executable, args, {
        shell: false, windowsHide: true, stdio: ["pipe", "pipe", "pipe"], env
      });
    } catch {
      return reject(processError("LOCAL_SPEECH_START_FAILED", "Could not start the configured local speech executable"));
    }
    const stdout = [], stderr = [];
    let stdoutBytes = 0, stderrBytes = 0, settled = false;
    let timer;
    const cleanup = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    };
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error); else resolve(result);
    };
    const terminate = () => { try { child.kill("SIGTERM"); } catch {} };
    const abort = () => {
      terminate();
      finish(processError("LOCAL_SPEECH_ABORTED", "Speech operation was aborted"));
    };
    timer = setTimeout(() => {
      terminate();
      finish(processError("LOCAL_SPEECH_TIMEOUT", "Local speech executable exceeded its time limit"));
    }, timeoutMs);
    signal?.addEventListener("abort", abort, {once: true});
    child.stdout.on("data", chunk => {
      const bytes = Buffer.from(chunk);
      stdoutBytes += bytes.length;
      if (stdoutBytes > maxOutputBytes) {
        terminate();
        finish(processError("LOCAL_SPEECH_OUTPUT_TOO_LARGE", "Local speech output exceeded its size limit"));
        return;
      }
      stdout.push(bytes);
    });
    child.stderr.on("data", chunk => {
      const bytes = Buffer.from(chunk);
      if (stderrBytes < 8192) {
        const accepted = bytes.subarray(0, 8192 - stderrBytes);
        stderr.push(accepted);
        stderrBytes += accepted.length;
      }
    });
    child.once("error", () => finish(
      processError("LOCAL_SPEECH_START_FAILED", "Could not start the configured local speech executable")
    ));
    child.once("close", code => {
      if (code !== 0) {
        finish(processError("LOCAL_SPEECH_PROCESS_FAILED", "Local speech executable returned a non-zero exit code"));
        return;
      }
      finish(null, {stdout: Buffer.concat(stdout).toString("utf8"), stderr: Buffer.concat(stderr).toString("utf8")});
    });
    try { child.stdin.end(input); }
    catch {
      terminate();
      finish(processError("LOCAL_SPEECH_INPUT_FAILED", "Could not send input to the local speech executable"));
    }
  });
}

/**
 * Opt-in local whisper.cpp and Piper adapters for MediaCapabilityRouter.
 * The host installs binaries/models and supplies absolute paths. No shell,
 * network request, model download or browser-controlled command is permitted.
 */
export function createLocalSpeechAdapters({
  whisperExecutable, whisperModelPath, piperExecutable, piperModelPath,
  timeoutMs = 120000, maxAssetBytes = 20 * 1024 * 1024,
  maxOutputBytes = 2 * 1024 * 1024, maxSpeechCharacters = 4000,
  spawnImpl = spawn, processEnv = process.env
} = {}) {
  const whisper = absoluteFile(whisperExecutable, "whisperExecutable");
  const whisperModel = absoluteFile(whisperModelPath, "whisperModelPath");
  const piper = absoluteFile(piperExecutable, "piperExecutable");
  const piperModel = absoluteFile(piperModelPath, "piperModelPath");
  const timeout = boundedInteger(timeoutMs, "timeoutMs", 1000, 600000);
  const inputLimit = boundedInteger(maxAssetBytes, "maxAssetBytes", 1024, 100 * 1024 * 1024);
  const outputLimit = boundedInteger(maxOutputBytes, "maxOutputBytes", 1, 20 * 1024 * 1024);
  const textLimit = boundedInteger(maxSpeechCharacters, "maxSpeechCharacters", 1, 20000);
  if (typeof spawnImpl !== "function") throw new TypeError("spawnImpl must be a function");
  if (!processEnv || typeof processEnv !== "object" || Array.isArray(processEnv)) {
    throw new TypeError("processEnv must be an environment object");
  }
  // Do not leak model-provider credentials or the API process environment to child binaries.
  const childEnv = Object.fromEntries(CHILD_ENV_KEYS
    .filter(key => typeof processEnv[key] === "string")
    .map(key => [key, processEnv[key]]));

  const transcribe = async ({content, contentType, signal} = {}) => {
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content || []);
    const extension = AUDIO_EXTENSIONS[String(contentType || "").toLowerCase()];
    if (!extension) throw processError("LOCAL_SPEECH_UNSUPPORTED_AUDIO", "Unsupported local transcription audio format");
    if (!bytes.length || bytes.length > inputLimit) {
      throw processError("LOCAL_SPEECH_INVALID_AUDIO_SIZE", "Audio input is empty or exceeds the configured limit");
    }
    const directory = await mkdtemp(join(tmpdir(), "openmind-whisper-"));
    const audioPath = join(directory, randomUUID() + extension);
    try {
      await writeFile(audioPath, bytes, {mode: 0o600, flag: "wx"});
      const result = await runBoundedProcess(whisper, [
        "-m", whisperModel, "-f", audioPath, "-nt", "-np"
      ], {
        timeoutMs: timeout, maxOutputBytes: outputLimit, signal, spawnImpl, env: childEnv
      });
      const transcript = result.stdout.trim();
      if (!transcript) throw processError("LOCAL_SPEECH_EMPTY_TRANSCRIPT", "Local speech recognition returned no transcript");
      return {text: transcript};
    } finally {
      await rm(directory, {recursive: true, force: true});
    }
  };

  const synthesize = async ({text, signal} = {}) => {
    if (typeof text !== "string" || !text.trim() || text.length > textLimit) {
      throw processError("LOCAL_SPEECH_INVALID_TEXT", "Speech text is empty or exceeds the configured character limit");
    }
    const directory = await mkdtemp(join(tmpdir(), "openmind-piper-"));
    const outputPath = join(directory, "speech-" + randomUUID() + ".wav");
    try {
      await runBoundedProcess(piper, [
        "--model", piperModel, "--output_file", outputPath
      ], {
        input: Buffer.from(text.trim(), "utf8"), timeoutMs: timeout,
        maxOutputBytes: 64 * 1024, signal, spawnImpl, env: childEnv
      });
      const audio = await readFile(outputPath);
      if (!audio.length || audio.length > inputLimit) {
        throw processError("LOCAL_SPEECH_INVALID_AUDIO_OUTPUT", "Piper output is empty or exceeds the configured limit");
      }
      return {content: audio, contentType: "audio/wav"};
    } finally {
      await rm(directory, {recursive: true, force: true});
    }
  };

  return Object.freeze({
    transcription: Object.freeze({
      id: "local-whisper-cpp-transcription", mediaTypes: ["audio"],
      operation: "transcribe-audio", priority: 200, handler: transcribe
    }),
    synthesis: Object.freeze({
      id: "local-piper-audio-synthesis", mediaTypes: ["audio"],
      operation: "synthesize-audio", priority: 200, handler: synthesize
    })
  });
}

export function registerLocalSpeechAdapters(mediaRouter, options) {
  if (!mediaRouter || typeof mediaRouter.register !== "function") {
    throw new TypeError("mediaRouter must implement register()");
  }
  const adapters = createLocalSpeechAdapters(options);
  mediaRouter.register(adapters.transcription);
  mediaRouter.register(adapters.synthesis);
  return adapters;
}
export default createLocalSpeechAdapters;
