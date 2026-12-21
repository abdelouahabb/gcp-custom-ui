import {
  CASE_ID_RE,
  VALID_SEVERITIES,
  VALID_STATUSES,
  listCases,
  getCase,
  createCase,
  addEvidence,
  updateCase,
  deleteCase,
  buildShareableSnapshot,
} from './incidentCaseStore.js';

async function resolveActorLabel(req, resolveRequestAuth) {
  if (typeof resolveRequestAuth !== 'function') return '';
  try {
    const auth = await resolveRequestAuth(req);
    return String(auth?.account || '').trim();
  } catch {
    return '';
  }
}

/**
 * Registers Unified Incident Investigation Case & Redacted Snapshot REST endpoints.
 * Persists locally in `.cloudpulse-logs/incident-cases.json` with secret redaction.
 */
export function registerIncidentCaseRoutes(app, { resolveRequestAuth } = {}) {
  async function requireCloudRunAuth(req, res) {
    if (!process.env.K_SERVICE) return true;
    if (typeof resolveRequestAuth !== 'function') {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return false;
    }
    try {
      const { token } = (await resolveRequestAuth(req)) || {};
      if (!token) {
        res.status(401).json({ ok: false, error: 'Authentication required.' });
        return false;
      }
      return true;
    } catch {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return false;
    }
  }

  // 1. List cases (optional ?projectId=&status=)
  app.get('/api/incident-cases', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const projectId = String(req.query.projectId || '').trim();
      const status = String(req.query.status || '').trim().toUpperCase();
      if (status && status !== 'ALL' && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          ok: false,
          error: `Invalid status filter "${status}". Allowed: ${VALID_STATUSES.join(', ')}.`,
        });
      }
      const cases = listCases({ projectId, status });
      return res.json({ ok: true, cases, total: cases.length });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to list incident cases.' });
    }
  });

  // 2. Create a new incident case
  app.post('/api/incident-cases', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const { title, severity = 'SEV-2', projectId = '', summary = '', rootCause = '' } = req.body || {};
      const cleanTitle = String(title || '').trim();
      if (!cleanTitle) {
        return res.status(400).json({ ok: false, error: 'Incident case title is required.' });
      }
      const cleanSeverity = String(severity || 'SEV-2').trim().toUpperCase();
      if (!VALID_SEVERITIES.includes(cleanSeverity)) {
        return res.status(400).json({
          ok: false,
          error: `Invalid severity "${severity}". Allowed: ${VALID_SEVERITIES.join(', ')}.`,
        });
      }

      const createdBy = await resolveActorLabel(req, resolveRequestAuth);
      const incidentCase = createCase({
        title: cleanTitle,
        severity: cleanSeverity,
        projectId: String(projectId || '').trim(),
        summary: String(summary || ''),
        rootCause: String(rootCause || ''),
        createdBy,
      });

      return res.status(201).json({ ok: true, incidentCase });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err?.message || 'Failed to create incident case.' });
    }
  });

  // 3. Pin evidence into an existing incident case
  app.post('/api/incident-cases/:caseId/evidence', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const { caseId } = req.params;
      if (!CASE_ID_RE.test(String(caseId || ''))) {
        return res.status(400).json({ ok: false, error: 'Invalid incident case ID format.' });
      }

      const { sourceStudio, title, severity, summary, resource, command, meta } = req.body || {};
      if (!String(title || '').trim() && !String(summary || '').trim()) {
        return res.status(400).json({
          ok: false,
          error: 'Evidence payload must include a title or summary.',
        });
      }

      const existing = getCase(caseId);
      if (!existing) {
        return res.status(404).json({ ok: false, error: `Incident case "${caseId}" not found.` });
      }

      const result = addEvidence(caseId, {
        sourceStudio,
        title,
        severity,
        summary,
        resource,
        command,
        meta,
      });

      return res.status(201).json({
        ok: true,
        incidentCase: result.incidentCase,
        evidence: result.evidence,
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err?.message || 'Failed to pin evidence.' });
    }
  });

  // 4. Update incident case status, summary, rootCause, title, or severity
  app.patch('/api/incident-cases/:caseId', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const { caseId } = req.params;
      if (!CASE_ID_RE.test(String(caseId || ''))) {
        return res.status(400).json({ ok: false, error: 'Invalid incident case ID format.' });
      }

      const existing = getCase(caseId);
      if (!existing) {
        return res.status(404).json({ ok: false, error: `Incident case "${caseId}" not found.` });
      }

      const { status, summary, rootCause, title, severity } = req.body || {};
      if (status !== undefined && !VALID_STATUSES.includes(String(status).trim().toUpperCase())) {
        return res.status(400).json({
          ok: false,
          error: `Invalid status "${status}". Allowed: ${VALID_STATUSES.join(', ')}.`,
        });
      }
      if (severity !== undefined && !VALID_SEVERITIES.includes(String(severity).trim().toUpperCase())) {
        return res.status(400).json({
          ok: false,
          error: `Invalid severity "${severity}". Allowed: ${VALID_SEVERITIES.join(', ')}.`,
        });
      }

      const incidentCase = updateCase(caseId, { status, summary, rootCause, title, severity });
      return res.json({ ok: true, incidentCase });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err?.message || 'Failed to update incident case.' });
    }
  });

  // 5. Export GDE-redacted (or raw) shareable snapshot
  app.post('/api/incident-cases/:caseId/export', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const { caseId } = req.params;
      if (!CASE_ID_RE.test(String(caseId || ''))) {
        return res.status(400).json({ ok: false, error: 'Invalid incident case ID format.' });
      }

      const incidentCase = getCase(caseId);
      if (!incidentCase) {
        return res.status(404).json({ ok: false, error: `Incident case "${caseId}" not found.` });
      }

      const format = String(req.body?.format || 'markdown').toLowerCase() === 'json' ? 'json' : 'markdown';
      const redact = req.body?.redact !== undefined ? Boolean(req.body.redact) : true;
      const snapshot = buildShareableSnapshot(incidentCase, { format, redact });

      return res.json({
        ok: true,
        format: snapshot.format,
        redacted: snapshot.redacted,
        filename: snapshot.filename,
        content: snapshot.content,
      });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err?.message || 'Failed to export incident snapshot.' });
    }
  });

  // 6. Delete an incident case
  app.delete('/api/incident-cases/:caseId', async (req, res) => {
    if (!(await requireCloudRunAuth(req, res))) return;
    try {
      const { caseId } = req.params;
      if (!CASE_ID_RE.test(String(caseId || ''))) {
        return res.status(400).json({ ok: false, error: 'Invalid incident case ID format.' });
      }

      const result = deleteCase(caseId);
      if (!result.deleted) {
        return res.status(404).json({ ok: false, error: `Incident case "${caseId}" not found.` });
      }

      return res.json({ ok: true, deletedId: caseId });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err?.message || 'Failed to delete incident case.' });
    }
  });
}
