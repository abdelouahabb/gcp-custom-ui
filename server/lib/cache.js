/**
 * Bounded O(1) LRU Cache + Jittered Exponential Backoff Utilities
 * Used across CloudPulse backend services to bound in-memory state and
 * handle transient GCP HTTP 429 / 503 throttling gracefully.
 */

/**
 * Creates a Map-backed O(1) LRU cache with optional lazy TTL expiry.
 * Compatible with standard Map `.get/.set/.has/.delete/.clear/.size` calls.
 *
 * @param {{ max?: number, ttlMs?: number }} [options]
 */
export function createLruCache({ max = 500, ttlMs = 0 } = {}) {
  const maxEntries = Math.max(1, Math.floor(Number(max) || 500));
  const defaultTtlMs = Math.max(0, Number(ttlMs) || 0);
  const store = new Map();

  function isExpired(entry) {
    return entry.expiresAt > 0 && Date.now() >= entry.expiresAt;
  }

  const cache = {
    get(key) {
      const entry = store.get(key);
      if (!entry) return undefined;
      if (isExpired(entry)) {
        store.delete(key);
        return undefined;
      }
      // Refresh recency (move to tail of Map insertion order)
      store.delete(key);
      store.set(key, entry);
      return entry.value;
    },

    set(key, value, customTtlMs) {
      const effectiveTtl =
        customTtlMs !== undefined ? Math.max(0, Number(customTtlMs) || 0) : defaultTtlMs;
      const expiresAt = effectiveTtl > 0 ? Date.now() + effectiveTtl : 0;

      if (store.has(key)) {
        store.delete(key);
      }
      store.set(key, { value, expiresAt });

      while (store.size > maxEntries) {
        const oldestKey = store.keys().next().value;
        store.delete(oldestKey);
      }
      return cache;
    },

    has(key) {
      const entry = store.get(key);
      if (!entry) return false;
      if (isExpired(entry)) {
        store.delete(key);
        return false;
      }
      return true;
    },

    delete(key) {
      return store.delete(key);
    },

    clear() {
      store.clear();
    },

    get size() {
      return store.size;
    },
  };

  return cache;
}

/**
 * Extracts HTTP status code from an Axios or Fetch-style error.
 * @param {any} err
 * @returns {number | undefined}
 */
function extractHttpStatus(err) {
  const raw = err?.response?.status ?? err?.status ?? err?.statusCode;
  return typeof raw === 'number' ? raw : undefined;
}

/**
 * Parses a Retry-After header (seconds or HTTP-date) into milliseconds,
 * returning null if absent or unparseable.
 * @param {any} err
 * @returns {number | null}
 */
export function parseRetryAfterMs(err) {
  const headers = err?.response?.headers || err?.headers;
  if (!headers) return null;

  let raw;
  if (typeof headers.get === 'function') {
    raw = headers.get('retry-after');
  } else if (typeof headers === 'object') {
    for (const [k, v] of Object.entries(headers)) {
      if (k.toLowerCase() === 'retry-after') {
        raw = v;
        break;
      }
    }
  }

  if (raw === undefined || raw === null || raw === '') return null;
  const trimmed = String(raw).trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const seconds = Number(trimmed);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return Math.round(seconds * 1000);
    }
  }

  const parsedDate = Date.parse(trimmed);
  if (Number.isFinite(parsedDate)) {
    return Math.max(0, parsedDate - Date.now());
  }
  return null;
}

/**
 * Default retry predicate: retries transient HTTP 429 (Too Many Requests)
 * and HTTP 503 (Service Unavailable) responses.
 * @param {any} err
 */
export function isTransientHttpError(err) {
  const status = extractHttpStatus(err);
  return status === 429 || status === 503;
}

/**
 * Executes an async function with jittered exponential backoff for transient
 * errors (default: HTTP 429 / 503), honoring Retry-After headers capped at maxDelayMs.
 *
 * @template T
 * @param {(attempt: number) => Promise<T>} fn
 * @param {{
 *   maxRetries?: number,
 *   baseDelayMs?: number,
 *   maxDelayMs?: number,
 *   shouldRetry?: (err: any, attempt: number) => boolean,
 *   sleep?: (ms: number) => Promise<void>,
 *   random?: () => number,
 * }} [options]
 * @returns {Promise<T>}
 */
export async function withRetryBackoff(
  fn,
  {
    maxRetries = 2,
    baseDelayMs = 200,
    maxDelayMs = 2000,
    shouldRetry = isTransientHttpError,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    random = Math.random,
  } = {}
) {
  const retries = Math.max(0, Math.floor(Number(maxRetries) || 0));
  const base = Math.max(1, Number(baseDelayMs) || 200);
  const cap = Math.max(base, Number(maxDelayMs) || 2000);

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (attempt >= retries || !shouldRetry(err, attempt)) {
        throw err;
      }

      const retryAfterMs = parseRetryAfterMs(err);
      let delayMs;
      if (retryAfterMs !== null) {
        delayMs = Math.min(cap, Math.max(0, retryAfterMs));
      } else {
        const expDelay = Math.min(cap, base * 2 ** attempt);
        // Equal jitter in [0.5 * expDelay, expDelay], always <= cap
        const jitterFactor = 0.5 + Math.min(1, Math.max(0, random())) * 0.5;
        delayMs = Math.min(cap, Math.round(expDelay * jitterFactor));
      }

      await sleep(delayMs);
    }
  }
}
