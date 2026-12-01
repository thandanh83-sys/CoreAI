export const capabilityInfo = Object.freeze({
  id:"domain-expertise", purpose:"Route a domain question to one explicitly registered expert handler."
});

export function createDomainExpertiseCapability({ expertRegistry } = {}) {
  if (!expertRegistry || typeof expertRegistry.resolve !== "function") throw new TypeError("expertRegistry must implement resolve()");
  return Object.freeze({
    capabilityInfo,
    async execute({ domain, task, input, signal = null } = {}) {
      if (typeof domain !== "string" || !domain.trim()) throw new TypeError("domain is required");
      if (typeof task !== "string" || !task.trim()) throw new TypeError("task is required");
      if (signal?.aborted) return { ok:false, status:"cancelled", code:"EXPERT_TASK_CANCELLED" };
      const expert = expertRegistry.resolve(domain.trim());
      if (!expert || typeof expert.execute !== "function") return {
        ok:false, status:"unavailable", code:"DOMAIN_EXPERT_NOT_REGISTERED", domain:domain.trim()
      };
      const result = await expert.execute({ task:task.trim(), input, signal });
      return { ok:true, capability:capabilityInfo.id, domain:domain.trim(), expertId:expert.expertInfo.id, result };
    }
  });
}
