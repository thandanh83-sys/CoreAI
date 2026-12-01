export const capabilityInfo = Object.freeze({
  id:"reading-comprehension", purpose:"Parse supplied text into a neutral structural reading summary."
});

export function comprehendText({ text = "" } = {}) {
  if (typeof text !== "string") throw new TypeError("text must be a string");
  const normalized = text.replace(/\\r\\n?/g, "\\n").trim();
  const lines = normalized.split("\\n");
  const headings = lines.filter(line => /^\\s{0,3}#{1,6}\\s+/.test(line)).map(line => line.replace(/^\\s{0,3}#{1,6}\\s+/, "").trim());
  const sentences = normalized.split(/(?<=[.!?。！？])\\s+/u).map(item => item.trim()).filter(Boolean);
  const words = normalized.match(/[\\p{L}\\p{N}]+/gu) || [];
  const paragraphs = normalized.split(/\\n\\s*\\n/u).map(item => item.trim()).filter(Boolean);
  return {
    ok:true, capability:capabilityInfo.id,
    structure:{lineCount:normalized ? lines.length : 0, paragraphCount:paragraphs.length, sentenceCount:sentences.length, wordCount:words.length},
    headings,
    openingSentences:sentences.slice(0, Math.min(5, sentences.length)),
    extractedTerms:[...new Set(words.map(word => word.toLocaleLowerCase()))].slice(0, 30),
    limitation:"Structural extraction only; semantic interpretation and factual validation require a separate specialist or evidence source."
  };
}
