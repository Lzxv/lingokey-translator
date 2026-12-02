/**
 * Fast non-cryptographic FNV-1a 32-bit hash for cache keys.
 */
export function hashText(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function makeCacheKey({ text, targetLang, style, model, apiType }) {
  return `${apiType}:${model}:${targetLang}:${style}:${text.length}:${hashText(text)}`;
}

export class LRUCache {
  constructor(maxEntries = 500, ttlMs = 7 * 24 * 60 * 60 * 1000) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
    this.map = new Map();
  }

  get(key) {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() - entry.ts > this.ttlMs) {
      this.map.delete(key);
      return null;
    }
    // Refresh LRU position
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key, value) {
    if (this.map.has(key)) {
      this.map.delete(key);
    }
    this.map.set(key, { value, ts: Date.now() });
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
  }

  clear() {
    this.map.clear();
  }

  get size() {
    return this.map.size;
  }

  serialize() {
    return Array.from(this.map.entries());
  }

  hydrate(entries) {
    this.map.clear();
    if (!Array.isArray(entries)) return;
    const now = Date.now();
    for (const [k, v] of entries) {
      if (v && typeof v.value === 'string' && now - v.ts <= this.ttlMs) {
        this.map.set(k, v);
      }
    }
    while (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
  }
}
