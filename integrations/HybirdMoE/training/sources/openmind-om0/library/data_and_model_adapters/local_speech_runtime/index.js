const MEDIA_CAPABILITIES_FROZEN = "MEDIA_CAPABILITIES_FROZEN";

function frozenMediaError() {
  const error = new Error("Audio processing is frozen in the current OpenMind text-only runtime.");
  error.code = MEDIA_CAPABILITIES_FROZEN;
  return error;
}

/**
 * Legacy whisper.cpp / Piper entrypoint.
 * The implementation is intentionally disabled; retain this module path for
 * stable imports while the audio feature remains frozen.
 */
export function createLocalSpeechAdapters() {
  throw frozenMediaError();
}

export function registerLocalSpeechAdapters() {
  throw frozenMediaError();
}

export default createLocalSpeechAdapters;
