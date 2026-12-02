import test from "node:test";
import assert from "node:assert/strict";
import {getSupportedAudioMimeType} from "../../js/assistant-voice.js";

test("voice capture reports unavailable when MediaRecorder is absent", () => {
  assert.equal(getSupportedAudioMimeType(null), "");
});

test("voice capture selects the first browser-supported audio format", () => {
  class Recorder {
    static isTypeSupported(type) {
      return type === "audio/ogg;codecs=opus";
    }
  }
  assert.equal(getSupportedAudioMimeType(Recorder), "audio/ogg;codecs=opus");
});

test("voice capture returns no format when the browser rejects all candidates", () => {
  class Recorder {
    static isTypeSupported() {
      return false;
    }
  }
  assert.equal(getSupportedAudioMimeType(Recorder), "");
});
