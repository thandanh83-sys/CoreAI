/**
 * Remote OpenAI-compatible vision, transcription and speech endpoints are
 * disabled. OpenMind media inference must be executed by installed local
 * processors (for example the whisper.cpp/Piper adapters) and local model
 * assets. This module remains as an explicit fail-closed compatibility export.
 */
export function createOpenAICompatibleMediaAdapters() {
  const error = new Error(
    "Remote AI media providers are disabled. Configure OpenMind local vision/speech processors and local model files."
  );
  error.code = "EXTERNAL_AI_MEDIA_DISABLED";
  throw error;
}

export default createOpenAICompatibleMediaAdapters;
