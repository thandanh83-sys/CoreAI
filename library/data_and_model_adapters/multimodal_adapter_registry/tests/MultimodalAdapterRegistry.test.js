import test from "node:test";
import assert from "node:assert/strict";
import {
  MultimodalAdapterRegistry,
  createTransformersModalityHandler,
  createTransformersSpeechRecognition,
  createTransformersSpeechSynthesis
} from "../index.js";

test("the multimodal registry cannot be constructed in the text-only runtime", () => {
  assert.throws(
    () => new MultimodalAdapterRegistry(),
    error => error?.code === "MEDIA_CAPABILITIES_FROZEN"
  );
});

test("speech, image and video adapter factories remain frozen even with local adapters", () => {
  const adapter = { task: "automatic-speech-recognition", async run() { return { text: "not used" }; } };
  for (const factory of [
    () => createTransformersSpeechRecognition(adapter),
    () => createTransformersSpeechSynthesis({ ...adapter, task: "text-to-audio" }),
    () => createTransformersModalityHandler(adapter)
  ]) {
    assert.throws(factory, error => error?.code === "MEDIA_CAPABILITIES_FROZEN");
  }
});
