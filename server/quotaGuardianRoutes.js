import { evaluateQuotaHotspots, simulateDeployPreflight } from './quotaGuardianEngine.js';

/**
 * Live Quota & Capacity "Will My Deploy Fail?" Pre-Flight Guardian Routes
 * 100% Live Compute Engine Project & Regional Quotas API
 */
export function registerQuotaGuardianRoutes(app, { resolveRequestAuth, gcpFetch }) {
  // 1. Live Quota Posture Across Global + All Active Regions
  app.get('/api/project/:projectId/quota-guardian/overview', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const enc = encodeURIComponent(projectId);
    const [projRes, regRes] = await Promise.allSettled([
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}`, token, projectId, { timeout: 8000 }),
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/regions`, token, projectId, { timeout: 9000 }),
    ]);

    const allQuotas = [];
    const regions = [];

    if (projRes.status === 'fulfilled' && Array.isArray(projRes.value?.quotas)) {
      for (const q of projRes.value.quotas) {
        allQuotas.push({ scope: 'global', metric: q.metric, usage: q.usage, limit: q.limit });
      }
    }

    if (regRes.status === 'fulfilled' && Array.isArray(regRes.value?.items)) {
      for (const reg of regRes.value.items) {
        const regName = reg.name || '';
        if (!regName) continue;
        regions.push(regName);
        for (const q of Array.isArray(reg.quotas) ? reg.quotas : []) {
          allQuotas.push({ scope: regName, metric: q.metric, usage: q.usage, limit: q.limit });
        }
      }
    }

    const posture = evaluateQuotaHotspots(allQuotas);
    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      regions: regions.sort(),
      ...posture,
    });
  });

  // 2. Live Deploy Pre-Flight Quota Simulation for a Target Region
  app.post('/api/project/:projectId/quota-guardian/preflight', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const region = String(req.body?.region || 'us-central1').trim();
    const plan = req.body?.plan || {};
    const enc = encodeURIComponent(projectId);
    const encReg = encodeURIComponent(region);

    const [projRes, regRes] = await Promise.allSettled([
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}`, token, projectId, { timeout: 7000 }),
      gcpFetch(`https://compute.googleapis.com/compute/v1/projects/${enc}/regions/${encReg}`, token, projectId, { timeout: 7000 }),
    ]);

    const mergedQuotas = [
      ...(regRes.status === 'fulfilled' && Array.isArray(regRes.value?.quotas) ? regRes.value.quotas : []),
      ...(projRes.status === 'fulfilled' && Array.isArray(projRes.value?.quotas) ? projRes.value.quotas : []),
    ];

    const simulation = simulateDeployPreflight({
      projectId,
      region,
      regionalQuotas: mergedQuotas,
      plan,
    });

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      ...simulation,
    });
  });
}
