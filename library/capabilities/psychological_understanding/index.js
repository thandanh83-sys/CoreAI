export const capabilityInfo = Object.freeze({
  id:"psychological-understanding", purpose:"Identify explicit communication cues and suggest a considerate response without diagnosing a person."
});

const CUES = [
  { id:"worry_language", patterns:[/\\b(tôi|mình|em|con) (đang )?(lo|lo lắng|bất an)\\b/iu, /\\b(worried|anxious|nervous)\\b/iu] },
  { id:"sadness_language", patterns:[/\\b(tôi|mình|em|con) (đang )?(buồn|thất vọng|chán nản)\\b/iu, /\\b(sad|disappointed|down)\\b/iu] },
  { id:"overwhelm_language", patterns:[/\\b(quá tải|áp lực|không biết bắt đầu từ đâu)\\b/iu, /\\b(overwhelmed|too much to handle)\\b/iu] },
  { id:"positive_engagement", patterns:[/\\b(hào hứng|mong đợi|vui vì|tự tin)\\b/iu, /\\b(excited|looking forward|confident)\\b/iu] }
];

export function analyzeCommunicationSignals({ text = "" } = {}) {
  if (typeof text !== "string") throw new TypeError("text must be a string");
  const cues = CUES.filter(cue => cue.patterns.some(pattern => pattern.test(text))).map(cue => cue.id);
  return {
    ok:true,
    capability:capabilityInfo.id,
    observedLanguageCues:cues,
    responseGuidance:cues.includes("overwhelm_language") || cues.includes("worry_language")
      ? "Acknowledge the stated concern, avoid assumptions, and offer one manageable next step."
      : cues.includes("sadness_language")
        ? "Acknowledge the expressed feeling without minimizing it or claiming to know its cause."
        : "Use neutral, respectful language and ask for clarification only when necessary.",
    diagnostic:false,
    certaintyBoundary:"This analyzes wording only; it does not determine a person's mental state or provide a clinical diagnosis."
  };
}
