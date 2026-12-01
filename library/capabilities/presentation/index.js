export const capabilityInfo = Object.freeze({
  id:"presentation", purpose:"Format supplied content without changing its factual meaning."
});

export function presentContent({ content, format = "plain" } = {}) {
  if (content === undefined || content === null) throw new TypeError("content is required");
  const text = typeof content === "string" ? content : JSON.stringify(content, null, 2);
  if (!["plain","bullets","numbered"].includes(format)) throw new RangeError("format must be plain, bullets, or numbered");
  if (format === "plain") return { ok:true, capability:capabilityInfo.id, format, output:text };
  const items = text.split(/\\r?\\n/).map(line => line.trim()).filter(Boolean);
  const output = items.map((item,index) => format === "bullets" ? "- " + item : (index + 1) + ". " + item).join("\\n");
  return { ok:true, capability:capabilityInfo.id, format, output };
}
