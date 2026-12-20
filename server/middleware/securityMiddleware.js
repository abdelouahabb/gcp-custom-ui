/**
 * CloudPulse 2026 — Express Security Middleware
 * Zero-dependency security headers, bounded sliding-window rate limiter,
 * and server-side destructive DELETE Gatekeeper.
 */

const SAFE_LOCAL_DELETE_PREFIXES = [
  '/api/emulators',
  '/api/local-audit-log',
];

const SAFE_LOCAL_DELETE_PATTERNS = [
  /^\/api\/project\/[^/]+\/billing-guardian\/sync-console-credits$/,
];

/**
 * Sets baseline browser security headers on all HTTP responses.
 */
export function securityHeadersMiddleware(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

/**
 * Creates a bounded in-memory sliding-window rate limiter middleware.
 * Auto-prunes expired entries on access so memory stays bounded without
 * leaking background intervals.
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 60,
  keyPrefix = 'api',
  maxKeys = 5_000,
} = {}) {
  const safeWindowMs = Math.max(1, Number(windowMs) || 60_000);
  const safeMax = Math.max(1, Number(max) || 60);
  const safeMaxKeys = Math.max(10, Number(maxKeys) || 5_000);
  const buckets = new Map();
  let lastPruneAt = 0;

  function pruneExpired(now) {
    const windowStart = now - safeWindowMs;
    for (const [k, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((t) => t > windowStart);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else if (fresh.length !== timestamps.length) {
        buckets.set(k, fresh);
      }
    }
    // Enforce hard upper bound on distinct keys (evict oldest-inserted entries)
    while (buckets.size > safeMaxKeys) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey === undefined) break;
      buckets.delete(oldestKey);
    }
    lastPruneAt = now;
  }

  return function rateLimiterMiddleware(req, res, next) {
    const now = Date.now();
    if (now - lastPruneAt >= safeWindowMs || buckets.size > safeMaxKeys) {
      pruneExpired(now);
    }

    const clientIp =
      req.ip ||
      req.socket?.remoteAddress ||
      req.connection?.remoteAddress ||
      'unknown';
    const key = `${keyPrefix}:${clientIp}`;
    const windowStart = now - safeWindowMs;

    const existing = buckets.get(key) || [];
    const recent = existing.filter((t) => t > windowStart);

    if (recent.length >= safeMax) {
      const oldestInWindow = recent[0];
      const retryAfterMs = Math.max(1_000, oldestInWindow + safeWindowMs - now);
      const retryAfterSeconds = Math.ceil(retryAfterMs / 1_000);
      buckets.set(key, recent);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        ok: false,
        error: 'Rate limit exceeded. Please retry shortly.',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfterSeconds,
      });
    }

    recent.push(now);
    // Refresh Map insertion order so recently active keys are not evicted first
    buckets.delete(key);
    buckets.set(key, recent);
    return next();
  };
}

/**
 * Server-side enforcement of the Mandatory Destructive Action Gatekeeper.
 * Blocks any HTTP DELETE request under /api/... unless the client explicitly
 * sends `x-confirmed-delete: true` (matching src/utils/destructiveGatekeeper.js),
 * exempting safe local UI/emulator/audit-log helpers.
 */
export function serverSideDestructiveGatekeeper(req, res, next) {
  if (String(req.method || '').toUpperCase() !== 'DELETE') {
    return next();
  }

  const rawPath = req.originalUrl
    ? String(req.originalUrl).split('?')[0]
    : `${req.baseUrl || ''}${req.path || ''}`;

  if (!rawPath.startsWith('/api/')) {
    return next();
  }

  const hasDotDotTraversal = rawPath
    .split('/')
    .some((seg) => seg === '..' || seg.toLowerCase() === '%2e%2e');
  if (hasDotDotTraversal) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid path traversal segment in DELETE request.',
      code: 'INVALID_PATH_TRAVERSAL',
    });
  }

  const isExemptLocalHelper =
    SAFE_LOCAL_DELETE_PREFIXES.some(
      (prefix) => rawPath === prefix || rawPath.startsWith(`${prefix}/`)
    ) || SAFE_LOCAL_DELETE_PATTERNS.some((re) => re.test(rawPath));
  if (isExemptLocalHelper) {
    return next();
  }

  const confirmedHeader = String(
    req.headers?.['x-confirmed-delete'] || ''
  )
    .trim()
    .toLowerCase();

  if (confirmedHeader === 'true') {
    return next();
  }

  return res.status(412).json({
    ok: false,
    error:
      'Destructive DELETE blocked by server-side Gatekeeper: missing x-confirmed-delete: true confirmation header.',
    code: 'GATEKEEPER_CONFIRMATION_REQUIRED',
  });
}
