const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/giu,"d").toLocaleLowerCase().trim();

export class ExpertRegistry {
  constructor() { this.experts = new Map(); }

  register(expert) {
    const info = expert?.expertInfo;
    if (!info || typeof info !== "object" || typeof info.id !== "string" || !info.id.trim()) throw new TypeError("Expert must expose expertInfo.id");
    if (typeof info.domain !== "string" || !info.domain.trim()) throw new TypeError("Expert must expose expertInfo.domain");
    if (typeof expert.execute !== "function") throw new TypeError("Expert must implement execute()");
    const id = info.id.trim();
    if (this.experts.has(id)) throw new Error("Duplicate expert id: " + id);
    const record = Object.freeze({
      expertInfo:Object.freeze({ id, entityId:"expert:" + id, entityType:"expert", domain:info.domain.trim(), description:String(info.description ?? ""), keywords:Object.freeze(Array.isArray(info.keywords) ? [...info.keywords] : []) }),
      execute:expert.execute.bind(expert)
    });
    this.experts.set(id, record);
    return id;
  }

  resolve(domainOrId) {
    const query = normalize(domainOrId);
    if (!query) return null;
    if (this.experts.has(domainOrId)) return this.experts.get(domainOrId);
    return [...this.experts.values()].find(expert =>
      normalize(expert.expertInfo.domain) === query ||
      expert.expertInfo.keywords.some(keyword => normalize(keyword) === query)
    ) || null;
  }

  list() {
    return [...this.experts.values()].map(({expertInfo}) => ({...expertInfo, keywords:[...expertInfo.keywords]}))
      .sort((a,b) => a.domain.localeCompare(b.domain) || a.id.localeCompare(b.id));
  }

  async execute({ domain, task, input, signal = null } = {}) {
    const expert = this.resolve(domain);
    if (!expert) return { ok:false, status:"not_found", code:"EXPERT_NOT_FOUND", domain:domain ?? null };
    if (signal?.aborted) return { ok:false, status:"cancelled", code:"EXPERT_TASK_CANCELLED" };
    const result = await expert.execute({ task, input, signal });
    return { ok:true, expertId:expert.expertInfo.id, domain:expert.expertInfo.domain, result };
  }
}
