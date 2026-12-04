import test from "node:test";
import assert from "node:assert/strict";
import {createOpenAICompatibleMediaAdapters} from "../openai-compatible-media-adapters.js";

test("remote OpenAI-compatible vision, transcription and synthesis are disabled", () => {
  assert.throws(
    () => createOpenAICompatibleMediaAdapters({baseURL: "https://models.example/v1", apiKey: "secret"}),
    error => error.code === "EXTERNAL_AI_MEDIA_DISABLED"
  );
  assert.throws(
    () => createOpenAICompatibleMediaAdapters({baseURL: "http://127.0.0.1:9000/v1"}),
    error => error.code === "EXTERNAL_AI_MEDIA_DISABLED"
  );
});
