export const capabilityInfo = Object.freeze({
  id:"question-answering", purpose:"Answer a question only from supplied evidence; report unknown when evidence is insufficient."
});

export function answerFromEvidence({ question, evidence = [] } = {}) {
  if (typeof question !== "string" || !question.trim()) throw new TypeError("question is required");
  if (!Array.isArray(evidence)) throw new TypeError("evidence must be an array");
  const terms = question.toLocaleLowerCase().match(/[\\p{L}\\p{N}]{3,}/gu) || [];
  const ranked = evidence.map((item, index) => {
    const text = typeof item === "string" ? item : String(item?.text ?? "");
    const normalized = text.toLocaleLowerCase();
    const score = terms.reduce((sum, term) => sum + (normalized.includes(term) ? 1 : 0), 0);
    return { text, sourceId:typeof item === "object" ? item.sourceId ?? null : null, score, index };
  }).filter(item => item.text.trim()).sort((a,b) => b.score - a.score || a.index - b.index);
  const selected = ranked.filter(item => item.score > 0).slice(0, 5);
  if (!selected.length) return {
    ok:true, status:"unknown", capability:capabilityInfo.id, answer:null, evidence:[],
    reason:"Không có bằng chứng được cung cấp khớp đủ với câu hỏi."
  };
  return {
    ok:true, status:"answered", capability:capabilityInfo.id,
    answer:selected.map(item => item.text).join("\n"),
    evidence:selected.map(({sourceId,score}) => ({sourceId,score})),
    method:"extractive_keyword_matching",
    note:"Đây là trích xuất theo từ khóa, không phải xác minh độc lập hay suy luận ngữ nghĩa."
  };
}
