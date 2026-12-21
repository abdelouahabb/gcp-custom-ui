/**
 * CloudPulse 2026 — L1 Enterprise Identity & RBAC Middleware
 *
 * Extracts operator identity from Cloud Run IAP headers when deployed
 * (K_SERVICE set) or resolves to a single local ADMIN operator when running
 * on loopback locally. Enforces least-privilege VIEWER/OPERATOR/ADMIN RBAC.
 */

export const ROLE_RANK = Object.freeze({
  VIEWER: 1,
  OPERATOR: 2,
  ADMIN: 3,
});

export const VALID_ROLES = Object.freeze(['VIEWER', 'OPERATOR', 'ADMIN']);

const IAP_EMAIL_PREFIX_RE = /^accounts\.google\.com:/i;

function readHeader(req, name) {
  if (!req) return '';
  if (typeof req.get === 'function') {
    const val = req.get(name);
    if (val !== undefined && val !== null) return String(val).trim();
  }
  const headers = req.headers || {};
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) {
      if (Array.isArray(v)) return String(v[0] || '').trim();
      return String(v || '').trim();
    }
  }
  return '';
}

function parseEmailList(raw) {
  return new Set(
    String(raw || '')
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function normalizeRole(rawRole, fallback = 'VIEWER') {
  const upper = String(rawRole || '').trim().toUpperCase();
  if (Object.prototype.hasOwnProperty.call(ROLE_RANK, upper)) {
    return upper;
  }
  return fallback;
}

export function isLoopbackIp(rawIp) {
  const ip = String(rawIp || '')
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .split('%')[0];
  if (!ip) return false;
  if (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' || ip === 'localhost') {
    return true;
  }
  if (ip.startsWith('127.')) return true;
  if (ip.startsWith('::ffff:127.')) return true;
  return false;
}

/**
 * Safely base64url-decodes the payload segment of an X-Goog-IAP-JWT-Assertion
 * header for attribution/audit purposes. Validates `iss` (when present) and
 * rejects expired `exp` tokens. Never throws on malformed JWTs.
 *
 * Note: Cloud Run deployments behind IAP rely on Google Front End stripping and
 * verifying IAP headers; add Google IAP JWKS ES256 signature verification if
 * direct Cloud Run ingress is ever exposed without IAP.
 */
export function decodeIapJwtClaims(rawJwt) {
  const token = String(rawJwt || '').trim();
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const decoded = Buffer.from(padded, 'base64').toString('utf8');
    const payload = JSON.parse(decoded);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return null;
    }

    const iss = typeof payload.iss === 'string' ? payload.iss.trim() : '';
    if (iss && iss !== 'https://cloud.google.com/iap') {
      return null;
    }

    let exp = null;
    if (payload.exp !== undefined && payload.exp !== null) {
      const parsedExp = Number(payload.exp);
      if (!Number.isFinite(parsedExp) || parsedExp <= Math.floor(Date.now() / 1000)) {
        return null;
      }
      exp = parsedExp;
    }

    return {
      email: typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '',
      sub: typeof payload.sub === 'string' ? payload.sub : '',
      aud: typeof payload.aud === 'string' ? payload.aud : '',
      iss,
      hd: typeof payload.hd === 'string' ? payload.hd : '',
      iat: Number.isFinite(Number(payload.iat)) ? Number(payload.iat) : null,
      exp,
    };
  } catch {
    return null;
  }
}

export function getRoleCapabilities(role) {
  const normalized = normalizeRole(role, 'VIEWER');
  const rank = ROLE_RANK[normalized] || 1;
  return {
    canRead: rank >= ROLE_RANK.VIEWER,
    canMutate: rank >= ROLE_RANK.OPERATOR,
    canApprove: rank >= ROLE_RANK.ADMIN,
    canAdmin: rank >= ROLE_RANK.ADMIN,
  };
}

/**
 * Resolves the active operator identity and RBAC role for an Express request.
 *
 * - Local mode (no K_SERVICE and loopback IP 127.0.0.1 / ::1):
 *   returns { email: 'local-operator@localhost', mode: 'LOCAL_SINGLE_OPERATOR', role: 'ADMIN', iapVerified: false }
 * - Cloud Run mode (K_SERVICE set):
 *   extracts X-Goog-Authenticated-User-Email (stripping accounts.google.com:)
 *   and X-Goog-IAP-JWT-Assertion claims, and maps email against RBAC_ADMINS,
 *   RBAC_OPERATORS, defaulting to RBAC_DEFAULT_ROLE || 'VIEWER' (least privilege).
 */
export function resolveOperatorIdentity(req, env = process.env) {
  const runtimeEnv = env || process.env;
  const kService = String(runtimeEnv.K_SERVICE || '').trim();
  const isCloudRun = Boolean(kService);

  const rawIp =
    req?.ip ||
    req?.socket?.remoteAddress ||
    req?.connection?.remoteAddress ||
    '';

  const rawIapEmail = readHeader(req, 'X-Goog-Authenticated-User-Email');
  const rawIapJwt = readHeader(req, 'X-Goog-IAP-JWT-Assertion');
  const jwtClaims = decodeIapJwtClaims(rawIapJwt);

  const configuredAudience = String(runtimeEnv.IAP_AUDIENCE || '').trim();
  const iapAudienceConfigured = Boolean(configuredAudience);
  const iapAudienceMatched = Boolean(
    iapAudienceConfigured && jwtClaims?.aud && jwtClaims.aud === configuredAudience
  );

  // Local single-operator mode: no K_SERVICE and loopback IP (or absent IP in local tooling)
  if (!isCloudRun && (!rawIp || isLoopbackIp(rawIp)) && !rawIapEmail && !rawIapJwt) {
    return {
      email: 'local-operator@localhost',
      mode: 'LOCAL_SINGLE_OPERATOR',
      role: 'ADMIN',
      iapVerified: false,
      iapAudienceConfigured,
      iapAudienceMatched: false,
      jwtClaims: null,
    };
  }

  const strippedHeaderEmail = rawIapEmail
    .replace(IAP_EMAIL_PREFIX_RE, '')
    .trim()
    .toLowerCase();
  const rawEmail = strippedHeaderEmail || jwtClaims?.email || '';

  const hasIapAssertion = Boolean(strippedHeaderEmail || jwtClaims?.email);
  const iapVerified = isCloudRun
    ? (iapAudienceConfigured ? Boolean(hasIapAssertion && iapAudienceMatched) : hasIapAssertion)
    : Boolean(hasIapAssertion);

  // Fail closed on Cloud Run: unverified IAP identity must never elevate roles
  if (isCloudRun && !iapVerified) {
    return {
      email: 'anonymous@unauthenticated',
      mode: 'CLOUD_RUN_IAP',
      role: 'VIEWER',
      iapVerified: false,
      iapAudienceConfigured,
      iapAudienceMatched,
      jwtClaims: jwtClaims
        ? {
            sub: jwtClaims.sub,
            aud: jwtClaims.aud,
            iss: jwtClaims.iss,
            hd: jwtClaims.hd,
            exp: jwtClaims.exp,
          }
        : null,
    };
  }

  const email = rawEmail;

  const admins = parseEmailList(runtimeEnv.RBAC_ADMINS);
  const operators = parseEmailList(runtimeEnv.RBAC_OPERATORS);
  const defaultRole = normalizeRole(runtimeEnv.RBAC_DEFAULT_ROLE, 'VIEWER');

  let role = defaultRole;
  if (email && admins.has(email)) {
    role = 'ADMIN';
  } else if (email && operators.has(email)) {
    role = 'OPERATOR';
  }

  return {
    email: email || 'anonymous@unauthenticated',
    mode: isCloudRun ? 'CLOUD_RUN_IAP' : 'NON_LOOPBACK_LOCAL',
    role,
    iapVerified,
    iapAudienceConfigured,
    iapAudienceMatched,
    jwtClaims: jwtClaims
      ? {
          sub: jwtClaims.sub,
          aud: jwtClaims.aud,
          iss: jwtClaims.iss,
          hd: jwtClaims.hd,
          exp: jwtClaims.exp,
        }
      : null,
  };
}

/**
 * Express middleware enforcing a minimum RBAC role (VIEWER | OPERATOR | ADMIN).
 * On Cloud Run, rejects unverified IAP identities with HTTP 401 (`IAP_UNVERIFIED`)
 * before evaluating role rank. Returns HTTP 403 (`RBAC_INSUFFICIENT_ROLE`) if
 * the caller's role rank is lower than the required minimum role.
 */
export function requireRole(minRole, { env } = {}) {
  const requiredRole = normalizeRole(minRole, 'VIEWER');
  const requiredRank = ROLE_RANK[requiredRole];

  return function rbacRoleGuard(req, res, next) {
    const identity = resolveOperatorIdentity(req, env || process.env);
    req.operatorIdentity = identity;

    if (identity.mode === 'CLOUD_RUN_IAP' && !identity.iapVerified) {
      return res.status(401).json({
        ok: false,
        error: 'Unverified Cloud Run IAP identity: valid IAP assertion required.',
        code: 'IAP_UNVERIFIED',
      });
    }

    const currentRank = ROLE_RANK[identity.role] || 0;
    if (currentRank < requiredRank) {
      return res.status(403).json({
        ok: false,
        error: `Insufficient RBAC role: requires ${requiredRole}, current role is ${identity.role}.`,
        requiredRole,
        currentRole: identity.role,
        code: 'RBAC_INSUFFICIENT_ROLE',
      });
    }

    return next();
  };
}
