import test from "node:test";
import assert from "node:assert/strict";
import {
  createLocalSpeechAdapters,
  registerLocalSpeechAdapters
} from "../index.js";

test("direct local speech adapter construction is frozen", () => {
  assert.throws(
    () => createLocalSpeechAdapters({
      whisperExecutable: "/usr/bin/whisper",
      whisperModelPath: "/models/whisper.bin",
      piperExecutable: "/usr/bin/piper",
      piperModelPath: "/models/piper.onnx"
    }),
    error => error?.code === "MEDIA_CAPABILITIES_FROZEN"
  );
});

test("speech adapters cannot be registered into an independently supplied media router", () => {
  const registered = [];
  const router = { register(adapter) { registered.push(adapter); } };
  assert.throws(
    () => registerLocalSpeechAdapters(router, {}),
    error => error?.code === "MEDIA_CAPABILITIES_FROZEN"
  );
  assert.deepEqual(registered, []);
});
