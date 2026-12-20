import dns from 'dns';
import net from 'net';

export const SECRET_KEY_RE =
  /password|passphrase|secret|token|apikey|api_key|authorization|privatekey|private_key|credential|cookie|client_secret|refresh_token|pem|jwt|bearer|dsn|sshkey|ssh_key|accesskey|access_key/i;

const PEM_PRIVATE_KEY_RE = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/i;
const JWT_VALUE_RE = /^eyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}$/;
const BEARER_VALUE_RE = /^Bearer\s+\S+/i;

/**
 * Checks whether an HTTP/WebSocket Origin header is allowed.
 * - Allows empty/absent Origin (CLI, curl, non-browser clients).
 * - Allows localhost, 127.0.0.1, and [::1] on any port (http/https).
 * - Allows same-origin requests when `reqHost` matches `new URL(origin).host`.
 * - Allows any origin listed in comma-separated process.env.ALLOWED_ORIGINS.
 * - Rejects all other origins (including "null").
 */
export function isAllowedOrigin(origin, reqHost) {
  if (origin === undefined || origin === null) return true;
  const raw = String(origin).trim();
  if (!raw) return true;
  if (raw.toLowerCase() === 'null') return false;

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1') {
    return true;
  }

  const expectedHost = String(reqHost || '').trim().toLowerCase();
  if (expectedHost && parsed.host.toLowerCase() === expectedHost) {
    return true;
  }

  const configured = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const allowed of configured) {
    try {
      if (new URL(allowed).origin === parsed.origin) {
        return true;
      }
    } catch {
      if (allowed === raw) {
        return true;
      }
    }
  }

  return false;
}

function expandIpv6Groups(ip) {
  let clean = ip.toLowerCase().split('%')[0];
  // Handle IPv4-embedded IPv6 suffix (e.g. ::ffff:127.0.0.1)
  const lastColon = clean.lastIndexOf(':');
  if (lastColon !== -1 && clean.slice(lastColon + 1).includes('.')) {
    const ipv4Part = clean.slice(lastColon + 1);
    if (net.isIPv4(ipv4Part)) {
      const octets = ipv4Part.split('.').map(Number);
      const hi = ((octets[0] << 8) | octets[1]).toString(16);
      const lo = ((octets[2] << 8) | octets[3]).toString(16);
      clean = `${clean.slice(0, lastColon)}:${hi}:${lo}`;
    }
  }

  const halves = clean.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && missing !== 0) return null;
  if (missing < 0) return null;

  const full = [...left, ...Array(missing).fill('0'), ...right];
  if (full.length !== 8) return null;
  const groups = full.map((g) => parseInt(g, 16));
  if (groups.some((n) => Number.isNaN(n) || n < 0 || n > 0xffff)) return null;
  return groups;
}

/**
 * Returns true if an IPv4 or IPv6 address is loopback, link-local, RFC1918,
 * metadata, unspecified, multicast, CGNAT, or otherwise non-public.
 */
export function isPrivateOrBlockedIp(rawIp) {
  const ip = String(rawIp || '').trim().replace(/^\[|\]$/g, '').split('%')[0];
  if (!ip) return true;

  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b, c] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
    if (a === 127) return true; // 127.0.0.0/8 (loopback)
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
    if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
    if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
    if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmarking)
    if (a >= 224) return true; // multicast + reserved + broadcast
    return false;
  }

  if (net.isIPv6(ip)) {
    const groups = expandIpv6Groups(ip);
    if (!groups) return true;
    const isAllZero = groups.every((g) => g === 0);
    if (isAllZero) return true; // ::
    const isLoopback = groups.slice(0, 7).every((g) => g === 0) && groups[7] === 1;
    if (isLoopback) return true; // ::1
    // Deprecated IPv4-compatible ::/96 (e.g. ::127.0.0.1, ::169.254.169.254)
    if (groups.slice(0, 6).every((g) => g === 0)) {
      return true;
    }
    // IPv4-mapped ::ffff:0:0/96
    if (groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff) {
      const a = (groups[6] >> 8) & 0xff;
      const b = groups[6] & 0xff;
      const c = (groups[7] >> 8) & 0xff;
      const d = groups[7] & 0xff;
      return isPrivateOrBlockedIp(`${a}.${b}.${c}.${d}`);
    }
    // NAT64 well-known prefix 64:ff9b::/96 (RFC 6052) and local-use 64:ff9b:1::/48 (RFC 8215)
    if (
      groups[0] === 0x0064 &&
      groups[1] === 0xff9b &&
      ((groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0) ||
        groups[2] === 0x0001)
    ) {
      return true;
    }
    const g0 = groups[0];
    if ((g0 & 0xfe00) === 0xfc00) return true; // fc00::/7 (ULA)
    if ((g0 & 0xffc0) === 0xfe80) return true; // fe80::/10 (link-local)
    if ((g0 & 0xff00) === 0xff00) return true; // ff00::/8 (multicast)
    return false;
  }

  return true;
}

function isBlockedHostnameLiteral(hostname) {
  const clean = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!clean) return true;
  if (clean === 'localhost' || clean.endsWith('.localhost')) return true;
  if (clean === 'metadata.google.internal' || clean === 'metadata') return true;
  if (clean.endsWith('.internal') || clean.endsWith('.local')) return true;
  return false;
}

function matchesAllowlistDomains(hostname, allowlistDomains) {
  if (!Array.isArray(allowlistDomains) || allowlistDomains.length === 0) return true;
  const clean = String(hostname || '').trim().toLowerCase().replace(/\.$/, '');
  return allowlistDomains.some((domain) => {
    const suffix = String(domain || '').trim().toLowerCase().replace(/^\./, '').replace(/\.$/, '');
    if (!suffix) return false;
    return clean === suffix || clean.endsWith(`.${suffix}`);
  });
}

/**
 * Validates that an outbound HTTP/HTTPS URL targets a public host.
 * Blocks metadata.google.internal, *.internal, localhost, private/loopback/link-local
 * IP literals, and resolves DNS to verify every resolved IP is public.
 */
export async function assertSafeOutboundUrl(
  rawUrl,
  { allowlistDomains = [], requireHttps = false, lookupFn = dns.promises.lookup } = {}
) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new Error('Outbound URL is required.');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Invalid outbound URL format.');
  }

  if (requireHttps) {
    if (parsed.protocol !== 'https:') {
      throw new Error('Only https:// URLs are allowed.');
    }
  } else if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are allowed.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (isBlockedHostnameLiteral(hostname)) {
    throw new Error(`Blocked internal/metadata hostname: ${hostname}`);
  }

  if (!matchesAllowlistDomains(hostname, allowlistDomains)) {
    throw new Error(`Hostname "${hostname}" is not in the allowed domain list.`);
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error(`Blocked private/loopback/metadata IP address: ${hostname}`);
    }
    return { url: parsed, hostname, resolvedIps: [hostname] };
  }

  let records;
  try {
    records = await lookupFn(hostname, { all: true });
  } catch (err) {
    throw new Error(`DNS resolution failed for "${hostname}": ${err?.message || err}`);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error(`DNS resolution returned no addresses for "${hostname}".`);
  }

  const resolvedIps = [];
  for (const rec of records) {
    const addr = String(rec?.address || '').trim();
    if (!addr || isPrivateOrBlockedIp(addr)) {
      throw new Error(`Blocked outbound URL: "${hostname}" resolved to private/internal IP "${addr}".`);
    }
    resolvedIps.push(addr);
  }

  return { url: parsed, hostname, resolvedIps };
}

/**
 * Validates a TCP/TLS probe target host using the same DNS/IP SSRF protections.
 */
export async function assertSafeTcpHost(
  host,
  { allowlistDomains = [], lookupFn = dns.promises.lookup } = {}
) {
  const cleanHost = String(host || '').trim().replace(/^\[|\]$/g, '').toLowerCase();
  if (!cleanHost || /[\s/@\\]/.test(cleanHost)) {
    throw new Error('Invalid target host.');
  }

  if (isBlockedHostnameLiteral(cleanHost)) {
    throw new Error(`Blocked internal/metadata host: ${cleanHost}`);
  }

  if (!matchesAllowlistDomains(cleanHost, allowlistDomains)) {
    throw new Error(`Host "${cleanHost}" is not in the allowed domain list.`);
  }

  if (net.isIP(cleanHost)) {
    if (isPrivateOrBlockedIp(cleanHost)) {
      throw new Error(`Blocked private/loopback/metadata IP address: ${cleanHost}`);
    }
    return { host: cleanHost, resolvedIps: [cleanHost] };
  }

  let records;
  try {
    records = await lookupFn(cleanHost, { all: true });
  } catch (err) {
    throw new Error(`DNS resolution failed for "${cleanHost}": ${err?.message || err}`);
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error(`DNS resolution returned no addresses for "${cleanHost}".`);
  }

  const resolvedIps = [];
  for (const rec of records) {
    const addr = String(rec?.address || '').trim();
    if (!addr || isPrivateOrBlockedIp(addr)) {
      throw new Error(`Blocked TCP probe: "${cleanHost}" resolved to private/internal IP "${addr}".`);
    }
    resolvedIps.push(addr);
  }

  return { host: cleanHost, resolvedIps };
}

/**
 * Returns true if the hostname is eligible to receive a GCP OAuth2 Bearer token.
 * Requires a non-empty subdomain label before .googleapis.com or .run.app.
 */
export function isTrustedGcpOAuthHost(hostname) {
  const clean = String(hostname || '').trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!clean || clean.startsWith('.')) return false;
  if (clean.endsWith('.googleapis.com')) {
    const prefix = clean.slice(0, -'.googleapis.com'.length);
    return prefix.length > 0 && !prefix.endsWith('.');
  }
  if (clean.endsWith('.run.app')) {
    const prefix = clean.slice(0, -'.run.app'.length);
    return prefix.length > 0 && !prefix.endsWith('.');
  }
  return false;
}

/**
 * Recursively redacts secret keys and inline secret values (PEM keys, JWTs, Bearer tokens)
 * up to depth 8, preserving Date/Error/Buffer safely and guarding against circular references.
 */
export function redactSecretsDeep(value, depth = 0, seen = new WeakSet()) {
  if (value === null || value === undefined) return value;

  if (typeof value === 'string') {
    if (PEM_PRIVATE_KEY_RE.test(value)) return '[REDACTED_PEM]';
    if (BEARER_VALUE_RE.test(value.trim())) return 'Bearer [REDACTED]';
    if (JWT_VALUE_RE.test(value.trim())) return '[REDACTED_JWT]';
    return value;
  }

  if (typeof value !== 'object') return value;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
  }

  if (Buffer.isBuffer(value)) {
    return '[BUFFER_REDACTED]';
  }

  if (value instanceof Error) {
    return {
      name: String(value.name || 'Error'),
      message: redactSecretsDeep(String(value.message || ''), depth + 1, seen),
    };
  }

  if (seen.has(value)) {
    return '[CIRCULAR]';
  }

  if (depth >= 8) {
    return '[REDACTED_MAX_DEPTH]';
  }

  seen.add(value);
  try {
    if (Array.isArray(value)) {
      return value.map((item) => redactSecretsDeep(item, depth + 1, seen));
    }

    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (SECRET_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSecretsDeep(v, depth + 1, seen);
      }
    }
    return out;
  } finally {
    seen.delete(value);
  }
}
