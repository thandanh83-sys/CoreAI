export const capabilityInfo = Object.freeze({
  id:"information-management", purpose:"Store, version, retrieve and scope structured information records."
});

const clone = value => structuredClone(value);

export class InformationStore {
  constructor() { this.records = new Map(); }

  put({ tenantId, id, value, source = null, tags = [] } = {}) {
    if (typeof tenantId !== "string" || !tenantId.trim()) throw new TypeError("tenantId is required");
    if (typeof id !== "string" || !id.trim()) throw new TypeError("id is required");
    if (!Array.isArray(tags) || tags.some(tag => typeof tag !== "string")) throw new TypeError("tags must be strings");
    const key = JSON.stringify([tenantId, id]);
    const previous = this.records.get(key);
    const record = Object.freeze({
      tenantId, id, version:(previous?.version || 0) + 1,
      value:clone(value), source:source === null ? null : clone(source),
      tags:[...new Set(tags)], updatedAt:new Date().toISOString()
    });
    this.records.set(key, record);
    return clone(record);
  }

  get({ tenantId, id } = {}) {
    if (typeof tenantId !== "string" || typeof id !== "string") return null;
    const record = this.records.get(JSON.stringify([tenantId, id]));
    return record ? clone(record) : null;
  }

  search({ tenantId, query = "", tags = [], limit = 20 } = {}) {
    if (typeof tenantId !== "string" || !tenantId.trim()) throw new TypeError("tenantId is required");
    if (!Array.isArray(tags) || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new TypeError("invalid search options");
    const needle = String(query).toLocaleLowerCase();
    return [...this.records.values()]
      .filter(record => record.tenantId === tenantId)
      .filter(record => !needle || JSON.stringify(record.value).toLocaleLowerCase().includes(needle))
      .filter(record => tags.every(tag => record.tags.includes(tag)))
      .slice(0, limit).map(clone);
  }

  delete({ tenantId, id } = {}) {
    if (typeof tenantId !== "string" || typeof id !== "string") return false;
    return this.records.delete(JSON.stringify([tenantId, id]));
  }
}
