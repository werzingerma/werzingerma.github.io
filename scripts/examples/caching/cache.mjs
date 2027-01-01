// The baseline caches only completed reads. A late reply can undo invalidate().
export function cacheValues(ttlMs, now = () => performance.now()) {
  const entries = new Map();
  return {
    invalidate: key => entries.delete(key),
    async get(key, load) {
      const hit = entries.get(key);
      if (hit && now() < hit.until) return hit.value;

      const value = await load();
      entries.set(key, { value, until: now() + ttlMs });
      return value;
    },
  };
}

// One local cache per API instance. No background eviction or size limit.
export function cachePromises(ttlMs, now = () => performance.now()) {
  const entries = new Map();
  return {
    invalidate: key => entries.delete(key),
    get(key, load) {
      const hit = entries.get(key);
      if (hit && now() < hit.until) return hit.promise;

      // Publish the entry before starting the read. Only completed reads age.
      const entry = { until: Infinity };
      entry.promise = Promise.resolve().then(load).then(value => {
        entry.until = now() + ttlMs;
        return value;
      }, error => {
        // A replacement may already be serving the same key.
        if (entries.get(key) === entry) entries.delete(key);
        throw error;
      });
      entries.set(key, entry);
      return entry.promise;
    },
  };
}
