import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { redactSecretsDeep, isPrivateOrBlockedIp } from './lib/securityGuards.js';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(__filename), '..');

export const DEFAULT_STORE_PATH = path.join(
  ROOT_DIR,
  '.cloudpulse-logs',
  'incident-cases.json'
);
export const MAX_CASES = 100;
export const MAX_EVIDENCE_PER_CASE = 200;
export const MAX_META_BYTES = 16 * 1024;
export const VALID_SEVERITIES = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'];
export const VALID_STATUSES = ['OPEN', 'MITIGATED', 'RESOLVED'];
export const CASE_ID_RE = /^case-[a-zA-Z0-9_-]{4,64}$/;

const SEVERITY_ALIAS_MAP = {
  CRITICAL: 'SEV-1',
  HIGH: 'SEV-2',
  MEDIUM: 'SEV-3',
  LOW: 'SEV-4',
};

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g;
const JWT_INLINE_RE = /\beyJ[A-Za-z0-9_-]{6,}\.eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\b/g;
const BEARER_INLINE_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}\b/gi;
const GCP_OAUTH_TOKEN_RE = /\bya29\.[A-Za-z0-9._-]{12,}\b/g;
const GOOGLE_API_KEY_RE = /\bAIza[0-9A-Za-z_-]{20,}\b/g;
const PEM_BLOCK_RE =
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi;

function resolveStorePath(options = {}) {
  const candidate =
    typeof options === 'string'
      ? options
      : options?.storePath || process.env.INCIDENT_CASE_STORE_PATH || DEFAULT_STORE_PATH;
  return path.resolve(candidate);
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeText(value, maxLen = 4000) {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  return str.length > maxLen ? `${str.slice(0, maxLen)}…` : str;
}

function sanitizeStoredString(value, maxLen = 4000) {
  const text = normalizeText(value, maxLen);
  if (!text) return '';
  return text
    .replace(PEM_BLOCK_RE, '[REDACTED_PEM]')
    .replace(BEARER_INLINE_RE, 'Bearer [REDACTED]')
    .replace(JWT_INLINE_RE, '[REDACTED_JWT]')
    .replace(GCP_OAUTH_TOKEN_RE, '[REDACTED_TOKEN]')
    .replace(GOOGLE_API_KEY_RE, '[REDACTED_API_KEY]');
}

function normalizeSeverity(raw, fallback = 'INFO') {
  const upper = normalizeText(raw, 16).toUpperCase();
  if (VALID_SEVERITIES.includes(upper)) return upper;
  if (SEVERITY_ALIAS_MAP[upper]) return SEVERITY_ALIAS_MAP[upper];
  return fallback;
}

function sanitizeMetaLeaves(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return sanitizeStoredString(value, 4000);
  if (typeof value !== 'object') return value;
  if (depth >= 8) return '[TRUNCATED_MAX_DEPTH]';
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMetaLeaves(item, depth + 1));
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = sanitizeMetaLeaves(v, depth + 1);
  }
  return out;
}

function sanitizeAndCapMeta(rawMeta) {
  if (!rawMeta || typeof rawMeta !== 'object') return {};
  const redacted = sanitizeMetaLeaves(redactSecretsDeep(rawMeta));
  try {
    const serialized = JSON.stringify(redacted);
    const byteLen = Buffer.byteLength(serialized, 'utf8');
    if (byteLen <= MAX_META_BYTES) return redacted;
    return {
      _truncated: true,
      _originalBytes: byteLen,
      preview: serialized.slice(0, MAX_META_BYTES - 256),
    };
  } catch {
    return {};
  }
}

function readCasesFile(storePath) {
  try {
    if (!fs.existsSync(storePath)) return [];
    const raw = fs.readFileSync(storePath, 'utf8').trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.cases)) return parsed.cases;
    return [];
  } catch {
    return [];
  }
}

function writeCasesFileAtomic(storePath, cases) {
  const dir = path.dirname(storePath);
  fs.mkdirSync(dir, { recursive: true });
  const trimmed = Array.isArray(cases) ? cases.slice(0, MAX_CASES) : [];
  const payload = JSON.stringify(
    {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      cases: trimmed,
    },
    null,
    2
  );
  const tmpPath = `${storePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(tmpPath, `${payload}\n`, { encoding: 'utf8', mode: 0o600 });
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

function generateCaseId() {
  return `case-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
}

function generateEvidenceId() {
  return `ev-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

export function listCases({ projectId = '', status = '' } = {}, options = {}) {
  const storePath = resolveStorePath(options);
  const cases = readCasesFile(storePath);
  const cleanProject = normalizeText(projectId, 128);
  const cleanStatus = normalizeText(status, 32).toUpperCase();

  return cases
    .filter((c) => {
      if (!c || typeof c !== 'object') return false;
      if (cleanProject && c.projectId !== cleanProject) return false;
      if (cleanStatus && cleanStatus !== 'ALL' && c.status !== cleanStatus) return false;
      return true;
    })
    .sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
}

export function getCase(caseId, options = {}) {
  if (!CASE_ID_RE.test(String(caseId || ''))) return null;
  const storePath = resolveStorePath(options);
  const cases = readCasesFile(storePath);
  return cases.find((c) => c && c.id === caseId) || null;
}

export function createCase(
  { title, severity = 'SEV-2', projectId = '', summary = '', rootCause = '', createdBy = '' } = {},
  options = {}
) {
  const cleanTitle = sanitizeStoredString(title, 200);
  if (!cleanTitle) {
    throw new Error('Incident case title is required.');
  }
  const cleanSeverity = normalizeText(severity, 16).toUpperCase() || 'SEV-2';
  if (!VALID_SEVERITIES.includes(cleanSeverity)) {
    throw new Error(`Invalid severity "${severity}". Must be one of: ${VALID_SEVERITIES.join(', ')}.`);
  }

  const now = new Date().toISOString();
  const incidentCase = {
    id: generateCaseId(),
    title: cleanTitle,
    severity: cleanSeverity,
    status: 'OPEN',
    projectId: normalizeText(projectId, 128),
    summary: sanitizeStoredString(summary, 2000),
    rootCause: sanitizeStoredString(rootCause, 2000),
    createdBy: sanitizeStoredString(createdBy, 160),
    createdAt: now,
    updatedAt: now,
    evidence: [],
  };

  const storePath = resolveStorePath(options);
  const existing = readCasesFile(storePath);
  const next = [incidentCase, ...existing].slice(0, MAX_CASES);
  writeCasesFileAtomic(storePath, next);
  return incidentCase;
}

export function addEvidence(caseId, evidence = {}, options = {}) {
  if (!CASE_ID_RE.test(String(caseId || ''))) {
    throw new Error('Invalid incident case ID format.');
  }

  const cleanTitle = sanitizeStoredString(evidence?.title, 240);
  const cleanSummary = sanitizeStoredString(evidence?.summary, 3000);
  if (!cleanTitle && !cleanSummary) {
    throw new Error('Evidence requires at least a title or summary.');
  }

  const cleanSeverity = normalizeSeverity(evidence?.severity, 'INFO');

  const sanitizedMeta = sanitizeAndCapMeta(evidence?.meta);

  const entry = {
    id: generateEvidenceId(),
    timestamp: new Date().toISOString(),
    sourceStudio: sanitizeStoredString(evidence?.sourceStudio || 'DIAGNOSTICS', 80),
    title: cleanTitle || cleanSummary.slice(0, 120),
    severity: cleanSeverity,
    summary: cleanSummary,
    resource: sanitizeStoredString(evidence?.resource, 300),
    command: sanitizeStoredString(evidence?.command, 2000),
    meta: sanitizedMeta,
  };

  const storePath = resolveStorePath(options);
  const cases = readCasesFile(storePath);
  const idx = cases.findIndex((c) => c && c.id === caseId);
  if (idx === -1) {
    throw new Error(`Incident case "${caseId}" not found.`);
  }

  const target = cases[idx];
  const currentEvidence = Array.isArray(target.evidence) ? target.evidence : [];
  const nextEvidence = [...currentEvidence, entry].slice(-MAX_EVIDENCE_PER_CASE);
  const updatedCase = {
    ...target,
    updatedAt: entry.timestamp,
    evidence: nextEvidence,
  };

  const nextCases = [updatedCase, ...cases.filter((_, i) => i !== idx)].slice(0, MAX_CASES);
  writeCasesFileAtomic(storePath, nextCases);
  return { incidentCase: updatedCase, evidence: entry };
}

export function updateCase(caseId, patch = {}, options = {}) {
  if (!CASE_ID_RE.test(String(caseId || ''))) {
    throw new Error('Invalid incident case ID format.');
  }

  const storePath = resolveStorePath(options);
  const cases = readCasesFile(storePath);
  const idx = cases.findIndex((c) => c && c.id === caseId);
  if (idx === -1) {
    throw new Error(`Incident case "${caseId}" not found.`);
  }

  const current = cases[idx];
  const next = { ...current };

  if (patch.status !== undefined) {
    const cleanStatus = normalizeText(patch.status, 32).toUpperCase();
    if (!VALID_STATUSES.includes(cleanStatus)) {
      throw new Error(`Invalid status "${patch.status}". Must be one of: ${VALID_STATUSES.join(', ')}.`);
    }
    next.status = cleanStatus;
  }

  if (patch.severity !== undefined) {
    const cleanSeverity = normalizeText(patch.severity, 16).toUpperCase();
    if (!VALID_SEVERITIES.includes(cleanSeverity)) {
      throw new Error(`Invalid severity "${patch.severity}". Must be one of: ${VALID_SEVERITIES.join(', ')}.`);
    }
    next.severity = cleanSeverity;
  }

  if (patch.title !== undefined) {
    const cleanTitle = sanitizeStoredString(patch.title, 200);
    if (!cleanTitle) throw new Error('Incident case title cannot be empty.');
    next.title = cleanTitle;
  }

  if (patch.summary !== undefined) {
    next.summary = sanitizeStoredString(patch.summary, 2000);
  }

  if (patch.rootCause !== undefined) {
    next.rootCause = sanitizeStoredString(patch.rootCause, 2000);
  }

  if (patch.projectId !== undefined) {
    next.projectId = normalizeText(patch.projectId, 128);
  }

  next.updatedAt = new Date().toISOString();

  const nextCases = [next, ...cases.filter((_, i) => i !== idx)].slice(0, MAX_CASES);
  writeCasesFileAtomic(storePath, nextCases);
  return next;
}

export function deleteCase(caseId, options = {}) {
  if (!CASE_ID_RE.test(String(caseId || ''))) {
    throw new Error('Invalid incident case ID format.');
  }

  const storePath = resolveStorePath(options);
  const cases = readCasesFile(storePath);
  const idx = cases.findIndex((c) => c && c.id === caseId);
  if (idx === -1) {
    return { deleted: false, id: caseId };
  }

  const nextCases = cases.filter((_, i) => i !== idx);
  writeCasesFileAtomic(storePath, nextCases);
  return { deleted: true, id: caseId };
}

/**
 * Deterministic GDE Privacy Shield text redactor.
 * Masks GCP project IDs, email addresses, external IPv4 addresses, and
 * bearer/JWT/OAuth/PEM secrets while preserving technical root causes,
 * IAM permissions, timestamps, and remediation CLI structure.
 */
export function redactGdeText(text, knownProjectIds = []) {
  if (typeof text !== 'string' || !text) return text || '';

  let out = text
    .replace(PEM_BLOCK_RE, '[REDACTED_PEM]')
    .replace(BEARER_INLINE_RE, 'Bearer [REDACTED]')
    .replace(JWT_INLINE_RE, '[REDACTED_JWT]')
    .replace(GCP_OAUTH_TOKEN_RE, '[REDACTED_TOKEN]')
    .replace(GOOGLE_API_KEY_RE, '[REDACTED_API_KEY]')
    .replace(EMAIL_RE, '[EMAIL_REDACTED]');

  // Mask explicit GCP project references in flags, URIs, and key-value pairs
  out = out
    .replace(/(--project(?:=|\s+))([a-z][a-z0-9-]{4,29})\b/gi, '$1[PROJECT_REDACTED]')
    .replace(/(\bprojects\/)([a-z][a-z0-9-]{4,29})\b/gi, '$1[PROJECT_REDACTED]')
    .replace(/(\bproject(?:_id|Id)\s*[:=]\s*["']?)([a-z][a-z0-9-]{4,29})\b/g, '$1[PROJECT_REDACTED]');

  // Mask known project IDs from the case/evidence deterministically
  const uniqueProjects = [...new Set(knownProjectIds.filter((p) => typeof p === 'string' && p.trim().length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const pid of uniqueProjects) {
    const re = new RegExp(`(?<![A-Za-z0-9_-])${escapeRegExp(pid.trim())}(?![A-Za-z0-9_-])`, 'g');
    out = out.replace(re, '[PROJECT_REDACTED]');
  }

  // Mask external IPv4 addresses while keeping internal/RFC1918/loopback IPs intact
  out = out.replace(IPV4_RE, (ip) => (isPrivateOrBlockedIp(ip) ? ip : '[IP_REDACTED]'));

  return out;
}

function redactValueDeep(value, knownProjectIds = [], depth = 0) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactGdeText(value, knownProjectIds);
  if (typeof value !== 'object') return value;
  if (depth >= 8) return '[REDACTED_MAX_DEPTH]';
  if (Array.isArray(value)) {
    return value.map((item) => redactValueDeep(item, knownProjectIds, depth + 1));
  }
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = redactValueDeep(v, knownProjectIds, depth + 1);
  }
  return out;
}

function collectKnownProjectIds(incidentCase) {
  const ids = [];
  if (incidentCase?.projectId) ids.push(incidentCase.projectId);
  if (Array.isArray(incidentCase?.evidence)) {
    for (const ev of incidentCase.evidence) {
      if (ev?.meta?.projectId) ids.push(String(ev.meta.projectId));
    }
  }
  return ids;
}

/**
 * Pure snapshot builder for Slack, PagerDuty, or postmortem export.
 * Defaults to GDE Privacy Shield redaction (`redact: true`).
 */
export function buildShareableSnapshot(
  incidentCase,
  { format = 'markdown', redact = true } = {}
) {
  if (!incidentCase || typeof incidentCase !== 'object') {
    throw new Error('A valid incidentCase object is required to build a snapshot.');
  }

  const normalizedFormat = String(format || 'markdown').toLowerCase() === 'json' ? 'json' : 'markdown';
  const useRedact = Boolean(redact);
  const knownProjects = collectKnownProjectIds(incidentCase);

  const safeText = (val) => {
    const cleaned = sanitizeStoredString(val, 4000);
    return useRedact ? redactGdeText(cleaned, knownProjects) : cleaned;
  };

  const sanitizedCase = {
    id: incidentCase.id || 'case-unknown',
    title: safeText(incidentCase.title || 'Untitled Incident'),
    severity: incidentCase.severity || 'SEV-2',
    status: incidentCase.status || 'OPEN',
    projectId: incidentCase.projectId
      ? useRedact
        ? '[PROJECT_REDACTED]'
        : incidentCase.projectId
      : '',
    summary: safeText(incidentCase.summary || ''),
    rootCause: safeText(incidentCase.rootCause || ''),
    createdBy: incidentCase.createdBy
      ? useRedact
        ? '[EMAIL_REDACTED]'
        : sanitizeStoredString(incidentCase.createdBy, 160)
      : '',
    createdAt: incidentCase.createdAt || '',
    updatedAt: incidentCase.updatedAt || '',
    redacted: useRedact,
    exportedAt: new Date().toISOString(),
    evidence: (Array.isArray(incidentCase.evidence) ? incidentCase.evidence : []).map((ev) => {
      const safeMeta = sanitizeMetaLeaves(redactSecretsDeep(ev?.meta || {}));
      return {
        id: ev?.id || '',
        timestamp: ev?.timestamp || '',
        sourceStudio: safeText(ev?.sourceStudio || 'DIAGNOSTICS'),
        severity: ev?.severity || 'INFO',
        title: safeText(ev?.title || ''),
        resource: safeText(ev?.resource || ''),
        summary: safeText(ev?.summary || ''),
        command: safeText(ev?.command || ''),
        meta: useRedact ? redactValueDeep(safeMeta, knownProjects) : safeMeta,
      };
    }),
  };

  const slug = String(sanitizedCase.id).replace(/[^a-zA-Z0-9_-]/g, '');
  const suffix = useRedact ? 'gde-redacted' : 'raw';
  const ext = normalizedFormat === 'json' ? 'json' : 'md';
  const filename = `${slug}-${suffix}.${ext}`;

  if (normalizedFormat === 'json') {
    return {
      format: 'json',
      redacted: useRedact,
      filename,
      content: `${JSON.stringify(sanitizedCase, null, 2)}\n`,
    };
  }

  const lines = [
    `# Incident Investigation Report: ${sanitizedCase.title}`,
    '',
    `- **Case ID:** \`${sanitizedCase.id}\``,
    `- **Severity:** \`${sanitizedCase.severity}\``,
    `- **Status:** \`${sanitizedCase.status}\``,
    `- **GCP Project:** \`${sanitizedCase.projectId || 'Unspecified'}\``,
    `- **Privacy Mode:** ${useRedact ? 'GDE Privacy Shield (Redacted)' : 'Raw Internal (Unredacted)'}`,
    `- **Created:** \`${sanitizedCase.createdAt || 'N/A'}\``,
    `- **Last Updated:** \`${sanitizedCase.updatedAt || 'N/A'}\``,
    '',
  ];

  if (sanitizedCase.summary) {
    lines.push('## Executive Summary', '', sanitizedCase.summary, '');
  }

  if (sanitizedCase.rootCause) {
    lines.push('## Root Cause Analysis', '', sanitizedCase.rootCause, '');
  }

  lines.push(`## Evidence Timeline (${sanitizedCase.evidence.length} pinned item${sanitizedCase.evidence.length === 1 ? '' : 's'})`, '');

  if (sanitizedCase.evidence.length === 0) {
    lines.push('_No evidence items pinned yet._', '');
  } else {
    sanitizedCase.evidence.forEach((ev, idx) => {
      lines.push(
        `### ${idx + 1}. [${ev.severity}] ${ev.title}`,
        `- **Timestamp:** \`${ev.timestamp || 'N/A'}\``,
        `- **Source Studio:** \`${ev.sourceStudio}\``
      );
      if (ev.resource) {
        lines.push(`- **Resource:** \`${ev.resource}\``);
      }
      if (ev.summary) {
        lines.push('', ev.summary);
      }
      if (ev.command) {
        lines.push('', '```bash', ev.command, '```');
      }
      lines.push('');
    });
  }

  lines.push(
    '---',
    `_Exported from CloudPulse 2026 Unified Incident Investigation Timeline at \`${sanitizedCase.exportedAt}\`._`,
    ''
  );

  return {
    format: 'markdown',
    redacted: useRedact,
    filename,
    content: lines.join('\n'),
  };
}
