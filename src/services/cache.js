/**
 * Lightweight two-tier TTL cache (in-memory Map + localStorage fallback)
 * and in-flight request deduplicator to protect free Open-Meteo rate limits.
 */

const MEMORY_CACHE = new Map();
const IN_FLIGHT = new Map();
const STORAGE_PREFIX = 'atmos_cache_v2:';

function hasStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

/**
 * Read cached entry if present and within ttlMs.
 */
export function getCached(key, ttlMs) {
  const now = Date.now();
  const mem = MEMORY_CACHE.get(key);
  if (mem) {
    if (now - mem.timestamp < ttlMs) return mem.data;
    MEMORY_CACHE.delete(key);
  }

  if (hasStorage()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && now - parsed.timestamp < ttlMs) {
          MEMORY_CACHE.set(key, parsed);
          return parsed.data;
        }
        window.localStorage.removeItem(STORAGE_PREFIX + key);
      }
    } catch {
      // Ignore storage quota or JSON corruption safely
    }
  }

  return null;
}

/**
 * Persist a cache entry in memory and localStorage.
 */
export function setCached(key, data) {
  const entry = { timestamp: Date.now(), data };
  MEMORY_CACHE.set(key, entry);

  if (hasStorage()) {
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
}

/**
 * Ensure multiple components asking for the same key simultaneously
 * share one network request instead of firing duplicate API calls.
 */
export function dedupeRequest(key, fetcher) {
  if (IN_FLIGHT.has(key)) {
    return IN_FLIGHT.get(key);
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .finally(() => {
      IN_FLIGHT.delete(key);
    });

  IN_FLIGHT.set(key, promise);
  return promise;
}
