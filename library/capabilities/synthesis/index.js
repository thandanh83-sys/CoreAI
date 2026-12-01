export const capabilityInfo = Object.freeze({
  id:"synthesis", purpose:"Combine supplied evidence records and expose conflicts without inventing missing facts."
});

export function synthesizeEvidence({ sources = [], key = "claim" } = {}) {
  if (!Array.isArray(sources)) throw new TypeError("sources must be an array");
  const groups = new Map();
  for (const [index, source] of sources.entries()) {
    if (!source || typeof source !== "object" || Array.isArray(source)) throw new TypeError("each source must be a record");
    const claim = String(source[key] ?? "").trim();
    if (!claim) continue;
    const normalized = claim.normalize("NFKC").toLocaleLowerCase();
    const group = groups.get(normalized) || { claim, sources:[] };
    group.sources.push({
      sourceId: typeof source.sourceId === "string" ? source.sourceId : "source-" + (index + 1),
      value: source.value ?? null,
      confidence: Number.isFinite(source.confidence) ? Math.max(0, Math.min(1, source.confidence)) : null
    });
    groups.set(normalized, group);
  }
  const claims = [...groups.values()].map(group => ({
    ...group,
    values:[...new Set(group.sources.map(item => JSON.stringify(item.value)))].map(value => JSON.parse(value)),
    conflict:new Set(group.sources.map(item => JSON.stringify(item.value))).size > 1
  }));
  return {
    ok:true,
    capability:capabilityInfo.id,
    claimCount:claims.length,
    conflictCount:claims.filter(item => item.conflict).length,
    claims,
    note:"Synthesis only combines supplied records; it does not independently verify their truth."
  };
}
