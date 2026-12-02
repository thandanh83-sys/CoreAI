import test from "node:test";
import assert from "node:assert/strict";
import {EventEmitter} from "node:events";
import {PassThrough} from "node:stream";
import {writeFileSync} from "node:fs";
import {
  createLocalSpeechAdapters,
  registerLocalSpeechAdapters
} from "../index.js";

function fakeSpawn({stdout = "", code = 0, onStart = null} = {}) {
  return (executable, args, options) => {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.stdin = new PassThrough();
    child.kill = () => true;
    assert.equal(options.shell, false);
    assert.equal(options.env.OPENAI_API_KEY, undefined);
    onStart?.({executable, args, child});
    queueMicrotask(() => {
      child.stdout.end(stdout);
      child.stderr.end();
      child.emit("close", code);
    });
    return child;
  };
}

const paths = {
  whisperExecutable: "/opt/openmind/bin/whisper-cli",
  whisperModelPath: "/opt/openmind/models/ggml-base.bin",
  piperExecutable: "/opt/openmind/bin/piper",
  piperModelPath: "/opt/openmind/models/vi_VN-model.onnx"
};

test("local speech adapters require explicit absolute executable and model paths", () => {
  assert.throws(() => createLocalSpeechAdapters(), /absolute filesystem path/);
  assert.throws(() => createLocalSpeechAdapters({...paths, whisperExecutable: "whisper-cli"}), /absolute filesystem path/);
});

test("whisper adapter writes a bounded temporary audio file and returns transcript text", async () => {
  let invocation;
  const adapters = createLocalSpeechAdapters({
    ...paths,
    processEnv: {PATH: "/usr/bin", OPENAI_API_KEY: "must-not-leak"},
    spawnImpl: fakeSpawn({
      stdout: "  Xin chào OpenMind.\n",
      onStart: value => { invocation = value; }
    })
  });
  const result = await adapters.transcription.handler({
    content: Buffer.from("fake-audio"),
    contentType: "audio/wav"
  });
  assert.deepEqual(result, {text: "Xin chào OpenMind."});
  assert.equal(invocation.executable, paths.whisperExecutable);
  assert.deepEqual(invocation.args.slice(0, 3), ["-m", paths.whisperModelPath, "-f"]);
  assert.equal(invocation.args.includes("-nt"), true);
  assert.equal(invocation.args.includes("-np"), true);
});

test("whisper adapter rejects unsupported and oversized audio", async () => {
  const adapters = createLocalSpeechAdapters({...paths, maxAssetBytes: 1024});
  await assert.rejects(
    adapters.transcription.handler({content: Buffer.from("x"), contentType: "audio/aac"}),
    error => error.code === "LOCAL_SPEECH_UNSUPPORTED_AUDIO"
  );
  await assert.rejects(
    adapters.transcription.handler({content: Buffer.alloc(1025), contentType: "audio/wav"}),
    error => error.code === "LOCAL_SPEECH_INVALID_AUDIO_SIZE"
  );
});

test("piper adapter writes generated WAV output and returns bytes", async () => {
  const expected = Buffer.from("RIFF-fake-wave");
  const adapters = createLocalSpeechAdapters({
    ...paths,
    spawnImpl: fakeSpawn({
      onStart: ({args}) => {
        const outputIndex = args.indexOf("--output_file");
        writeFileSync(args[outputIndex + 1], expected);
      }
    })
  });
  const result = await adapters.synthesis.handler({text: "Xin chào OpenMind"});
  assert.equal(result.contentType, "audio/wav");
  assert.deepEqual(result.content, expected);
});

test("piper adapter rejects blank and oversized text", async () => {
  const adapters = createLocalSpeechAdapters({...paths, maxSpeechCharacters: 12});
  await assert.rejects(
    adapters.synthesis.handler({text: "   "}),
    error => error.code === "LOCAL_SPEECH_INVALID_TEXT"
  );
  await assert.rejects(
    adapters.synthesis.handler({text: "This text is too long"}),
    error => error.code === "LOCAL_SPEECH_INVALID_TEXT"
  );
});

test("non-zero local executable exit codes fail closed", async () => {
  const adapters = createLocalSpeechAdapters({...paths, spawnImpl: fakeSpawn({code: 1})});
  await assert.rejects(
    adapters.transcription.handler({content: Buffer.from("audio"), contentType: "audio/wav"}),
    error => error.code === "LOCAL_SPEECH_PROCESS_FAILED"
  );
});

test("local adapters register with the existing media router", () => {
  const registered = [];
  const router = {register(adapter) {registered.push(adapter);}};
  registerLocalSpeechAdapters(router, {...paths});
  assert.deepEqual(registered.map(item => item.id), [
    "local-whisper-cpp-transcription",
    "local-piper-audio-synthesis"
  ]);
});
