/**
 * CloudPulse 2026 — Persistent 2-Person Gatekeeper Approval Queue Store
 *
 * Persists high-blast-radius change requests in `.cloudpulse-logs/approval-queue.json`
 * using atomic temp-file + rename writes, 200-item cap, secret redaction via
 * `redactSecretsDeep`, 2-person separation-of-duties enforcement, and single-use
 * short-lived (15m TTL) approval tokens for server-side mutation verification.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { redactSecretsDeep } from './lib/securityGuards.js';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(__filename), '..');

export const DEFAULT_STORE_PATH = path.join(
  ROOT_DIR,
  '.cloudpulse-logs',
  'approval-queue.json'
);
export const MAX_APPROVALS = 200;
export const MAX_META_KEYS = 32;
export const MAX_META_BYTES = 8 * 1024; // 8 KB
export const APPROVAL_ID_RE = /^apr-[a-zA-Z0-9_-]{4,64}$/;
export const APPROVAL_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const VALID_STATUSES = Object.freeze(['PENDING', 'APPROVED', 'REJECTED']);
export const VALID_BLAST_RADII = Object.freeze(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);

const INLINE_JWT_RE = /\beyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\b/g;
const INLINE_BEARER_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}\b/gi;
const INLINE_GCP_TOKEN_RE = /\bya29\.[A-Za-z0-9._-]{12,}\b/g;
const INLINE_API_KEY_RE = /\bAIza[0-9A-Za-z_-]{20,}\b/g;
const INLINE_PEM_RE =
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi;

function resolveStorePath(options = {}) {
  const candidate =
    typeof options === 'string'
      ? options
      : options?.storePath ||
        process.env.APPROVAL_QUEUE_STORE_PATH ||
        DEFAULT_STORE_PATH;
  return path.resolve(candidate);
}

function sanitizeString(value, maxLen = 1000) {
  if (value === null || value === undefined) return '';
  const redacted = String(value)
    .trim()
    .replace(INLINE_PEM_RE, '[REDACTED_PEM]')
    .replace(INLINE_BEARER_RE, 'Bearer [REDACTED]')
    .replace(INLINE_JWT_RE, '[REDACTED_JWT]')
    .replace(INLINE_GCP_TOKEN_RE, '[REDACTED_TOKEN]')
    .replace(INLINE_API_KEY_RE, '[REDACTED_API_KEY]');
  return redacted.length > maxLen ? `${redacted.slice(0, maxLen)}...` : redacted;
}

function sanitizeMeta(rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) {
    return undefined;
  }
  const sanitized = sanitizePayload(rawMeta);
  const entries = Object.entries(sanitized);
  const out = {};
  let truncated = false;

  for (const [k, v] of entries) {
    if (Object.keys(out).length >= MAX_META_KEYS) {
      truncated = true;
      break;
    }
    const candidate = { ...out, [k]: v };
    if (Buffer.byteLength(JSON.stringify(candidate), 'utf8') > MAX_META_BYTES) {
      truncated = true;
      continue;
    }
    out[k] = v;
  }

  if (truncated) {
    const withFlag = { ...out, _truncated: true };
    if (Buffer.byteLength(JSON.stringify(withFlag), 'utf8') <= MAX_META_BYTES) {
      return withFlag;
    }
  }
  return out;
}

function timingSafeStringEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sanitizePayload(payload) {
  if (!payload || typeof payload !== 'object') return {};
  const redacted = redactSecretsDeep(payload);
  const walk = (val, depth = 0) => {
    if (val === null || val === undefined) return val;
    if (typeof val === 'string') return sanitizeString(val, 2000);
    if (typeof val !== 'object') return val;
    if (depth >= 6) return '[TRUNCATED]';
    if (Array.isArray(val)) return val.map((item) => walk(item, depth + 1));
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = walk(v, depth + 1);
    }
    return out;
  };
  return walk(redacted);
}

function readQueueFile(storePath) {
  try {
    if (!fs.existsSync(storePath)) return [];
    const raw = fs.readFileSync(storePath, 'utf8').trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.approvals)) return parsed.approvals;
    return [];
  } catch {
    return [];
  }
}

function writeQueueFileAtomic(storePath, approvals) {
  const dir = path.dirname(storePath);
  fs.mkdirSync(dir, { recursive: true });
  const trimmed = Array.isArray(approvals) ? approvals.slice(0, MAX_APPROVALS) : [];
  const serialized = JSON.stringify(
    {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      approvals: trimmed,
    },
    null,
    2
  );
  const tmpPath = `${storePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(tmpPath, `${serialized}\n`, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, storePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }
}

function generateApprovalId() {
  return `apr-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

function generateApprovalToken() {
  return `aprtok_${crypto.randomBytes(24).toString('hex')}`;
}

function makeCodedError(message, code) {
  const err = new Error(message);
  err.code = code;
  return err;
}

/**
 * Lists approval requests filtered by optional status and projectId.
 */
export function listApprovals({ status = '', projectId = '' } = {}, options = {}) {
  const storePath = resolveStorePath(options);
  const items = readQueueFile(storePath);
  const cleanStatus = sanitizeString(status, 32).toUpperCase();
  const cleanProject = sanitizeString(projectId, 128);

  return items
    .filter((item) => {
      if (cleanStatus && cleanStatus !== 'ALL' && item.status !== cleanStatus) {
        return false;
      }
      if (cleanProject && item.projectId !== cleanProject) {
        return false;
      }
      return true;
    })
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

/**
 * Creates a new 2-person Gatekeeper approval request and persists it atomically.
 */
export function createApprovalRequest(
  {
    projectId = '',
    actionType = '',
    resource = '',
    method = 'POST',
    path: requestPath = '',
    reason = '',
    requestedBy = '',
    blastRadius = 'HIGH',
    meta = undefined,
  } = {},
  options = {}
) {
  const redactedInput = sanitizePayload({
    projectId,
    actionType,
    resource,
    method,
    path: requestPath,
    reason,
    requestedBy,
    blastRadius,
  });
  const sanitizedMeta = sanitizeMeta(meta);

  const cleanActionType = sanitizeString(redactedInput.actionType, 120);
  const cleanResource = sanitizeString(redactedInput.resource, 256);
  const cleanReason = sanitizeString(redactedInput.reason, 1000);
  const cleanRequestedBy = sanitizeString(redactedInput.requestedBy, 200).toLowerCase();

  if (!cleanActionType) {
    throw makeCodedError('actionType is required to create an approval request.', 'INVALID_APPROVAL_REQUEST');
  }
  if (!cleanResource) {
    throw makeCodedError('resource is required to create an approval request.', 'INVALID_APPROVAL_REQUEST');
  }

  const rawBlast = sanitizeString(redactedInput.blastRadius || 'HIGH', 16).toUpperCase();
  const normalizedBlastRadius = VALID_BLAST_RADII.includes(rawBlast) ? rawBlast : 'HIGH';
  const normalizedMethod = sanitizeString(redactedInput.method || 'POST', 12).toUpperCase();

  const now = new Date().toISOString();
  const record = {
    id: generateApprovalId(),
    projectId: sanitizeString(redactedInput.projectId, 128),
    actionType: cleanActionType,
    resource: cleanResource,
    method: normalizedMethod,
    path: sanitizeString(redactedInput.path, 512),
    reason: cleanReason,
    requestedBy: cleanRequestedBy || 'local-operator@localhost',
    blastRadius: normalizedBlastRadius,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
    decidedBy: null,
    decidedAt: null,
    decisionNote: '',
    approvalToken: null,
    approvalTokenExpiresAt: null,
    approvalTokenConsumedAt: null,
    ...(sanitizedMeta ? { meta: sanitizedMeta } : {}),
  };

  const storePath = resolveStorePath(options);
  const existing = readQueueFile(storePath);
  const next = [record, ...existing].slice(0, MAX_APPROVALS);
  writeQueueFileAtomic(storePath, next);
  return record;
}

/**
 * Approves or rejects a pending approval request.
 * Enforces 2-person separation of duties when `enforceTwoPerson === true`
 * (blocking self-approval with `SELF_APPROVAL_BLOCKED`).
 * On APPROVE, mints a single-use short-lived approvalToken (15m TTL).
 */
export function decideApproval(
  id,
  { decision, decidedBy, note = '', enforceTwoPerson = true } = {},
  options = {}
) {
  const cleanId = sanitizeString(id, 80);
  if (!APPROVAL_ID_RE.test(cleanId)) {
    throw makeCodedError('Invalid approval request ID format.', 'INVALID_APPROVAL_ID');
  }

  const normalizedDecision = sanitizeString(decision, 16).toUpperCase();
  if (normalizedDecision !== 'APPROVE' && normalizedDecision !== 'REJECT') {
    throw makeCodedError(
      'Decision must be either APPROVE or REJECT.',
      'INVALID_DECISION'
    );
  }

  const cleanDecidedBy = sanitizeString(decidedBy, 200).toLowerCase();
  if (!cleanDecidedBy) {
    throw makeCodedError('decidedBy identity is required.', 'MISSING_DECIDER');
  }

  const storePath = resolveStorePath(options);
  const items = readQueueFile(storePath);
  const idx = items.findIndex((entry) => entry.id === cleanId);
  if (idx === -1) {
    throw makeCodedError(`Approval request "${cleanId}" not found.`, 'APPROVAL_NOT_FOUND');
  }

  const target = items[idx];
  if (target.status !== 'PENDING') {
    throw makeCodedError(
      `Approval request "${cleanId}" has already been decided (${target.status}).`,
      'APPROVAL_ALREADY_DECIDED'
    );
  }

  const requester = String(target.requestedBy || '').trim().toLowerCase();
  if (enforceTwoPerson === true && requester && cleanDecidedBy === requester) {
    throw makeCodedError(
      `2-person separation of duties violation: ${cleanDecidedBy} cannot ${normalizedDecision.toLowerCase()} their own request (${cleanId}).`,
      'SELF_APPROVAL_BLOCKED'
    );
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const redactedNote = sanitizeString(
    sanitizePayload({ note }).note || '',
    1000
  );

  const updated = {
    ...target,
    status: normalizedDecision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
    decidedBy: cleanDecidedBy,
    decidedAt: nowIso,
    updatedAt: nowIso,
    decisionNote: redactedNote,
    approvalToken:
      normalizedDecision === 'APPROVE' ? generateApprovalToken() : null,
    approvalTokenExpiresAt:
      normalizedDecision === 'APPROVE'
        ? new Date(nowMs + APPROVAL_TOKEN_TTL_MS).toISOString()
        : null,
    approvalTokenConsumedAt: null,
  };

  items[idx] = updated;
  writeQueueFileAtomic(storePath, items);
  return updated;
}

/**
 * Verifies and consumes a single-use approval token minted by `decideApproval`.
 * Succeeds at most once within the 15-minute TTL and rejects any replay attempt.
 */
export function consumeApprovalToken(token, options = {}) {
  const cleanToken = String(token || '').trim();
  if (!cleanToken) {
    return {
      valid: false,
      ok: false,
      code: 'APPROVAL_TOKEN_INVALID',
      error: 'Approval token is required.',
    };
  }

  const storePath = resolveStorePath(options);
  const items = readQueueFile(storePath);
  const idx = items.findIndex(
    (entry) => entry.approvalToken && timingSafeStringEqual(entry.approvalToken, cleanToken)
  );

  if (idx === -1) {
    return {
      valid: false,
      ok: false,
      code: 'APPROVAL_TOKEN_INVALID',
      error: 'Approval token not found.',
    };
  }

  const record = items[idx];
  if (record.status !== 'APPROVED') {
    return {
      valid: false,
      ok: false,
      code: 'APPROVAL_TOKEN_INVALID',
      error: 'Approval request is not in APPROVED state.',
    };
  }

  if (record.approvalTokenConsumedAt) {
    return {
      valid: false,
      ok: false,
      code: 'APPROVAL_TOKEN_ALREADY_CONSUMED',
      error: 'Approval token has already been consumed (replay blocked).',
      approvalId: record.id,
      consumedAt: record.approvalTokenConsumedAt,
    };
  }

  const expiresAtMs = record.approvalTokenExpiresAt
    ? new Date(record.approvalTokenExpiresAt).getTime()
    : 0;
  if (!expiresAtMs || Date.now() > expiresAtMs) {
    return {
      valid: false,
      ok: false,
      code: 'APPROVAL_TOKEN_EXPIRED',
      error: 'Approval token has expired (15m TTL exceeded).',
      approvalId: record.id,
      expiredAt: record.approvalTokenExpiresAt,
    };
  }

  const consumedAt = new Date().toISOString();
  items[idx] = {
    ...record,
    approvalTokenConsumedAt: consumedAt,
    updatedAt: consumedAt,
  };
  writeQueueFileAtomic(storePath, items);

  return {
    valid: true,
    ok: true,
    approvalId: record.id,
    projectId: record.projectId,
    actionType: record.actionType,
    resource: record.resource,
    method: record.method,
    path: record.path,
    requestedBy: record.requestedBy,
    decidedBy: record.decidedBy,
    consumedAt,
  };
}
