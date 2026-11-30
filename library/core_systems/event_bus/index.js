function eventName(value) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError("event name must be a non-empty string");
  return value;
}

export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  subscribe(name, handler) {
    const key = eventName(name);
    if (typeof handler !== "function") throw new TypeError("handler must be a function");
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    const bucket = this.listeners.get(key);
    bucket.add(handler);
    let active = true;
    return () => {
      if (!active) return false;
      active = false;
      const removed = bucket.delete(handler);
      if (bucket.size === 0) this.listeners.delete(key);
      return removed;
    };
  }

  once(name, handler) {
    if (typeof handler !== "function") throw new TypeError("handler must be a function");
    let unsubscribe;
    const wrapper = payload => {
      unsubscribe();
      return handler(payload);
    };
    unsubscribe = this.subscribe(name, wrapper);
    return unsubscribe;
  }

  publish(name, payload) {
    const key = eventName(name);
    const handlers = [...(this.listeners.get(key) ?? [])];
    const errors = [];
    let delivered = 0;
    for (const handler of handlers) {
      try {
        handler(payload);
        delivered += 1;
      } catch (error) {
        errors.push({ handler, message: error instanceof Error ? error.message : String(error) });
      }
    }
    return { event: key, delivered, errors };
  }

  listenerCount(name) {
    return this.listeners.get(eventName(name))?.size ?? 0;
  }

  clear(name = null) {
    if (name === null) {
      const count = [...this.listeners.values()].reduce((sum, bucket) => sum + bucket.size, 0);
      this.listeners.clear();
      return count;
    }
    const key = eventName(name);
    const count = this.listeners.get(key)?.size ?? 0;
    this.listeners.delete(key);
    return count;
  }
}

export default EventBus;
