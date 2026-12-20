import { analyzeCloudRunAutopsy } from './cloudRunAutopsyEngine.js';

async function callDualEngineGemini4Run({
  projectId,
  token,
  gcpFetch,
  decryptApiKeyFromMemory,
  preferredProvider = 'AUTO',
  selectedModel = 'gemini-4-helium',
  prompt,
}) {
  const models = [
    selectedModel || 'gemini-4-helium',
    'gemini-4-helium',
    'gemini-4-neon',
    'gemini-4-carbon',
  ].filter((v, i, a) => v && a.indexOf(v) === i);

  const apiKey =
    typeof decryptApiKeyFromMemory === 'function' ? decryptApiKeyFromMemory() : '';
  const allowApiKey = preferredProvider === 'AUTO' || preferredProvider === 'API_KEY';
  const allowVertex = preferredProvider === 'AUTO' || preferredProvider === 'VERTEX';

  if (allowApiKey && apiKey) {
    for (const model of models) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.15,
                maxOutputTokens: 1200,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(14000),
          }
        );
        if (!resp.ok) continue;
        const data = await resp.json();
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, modelUsed: `Gemini API Key RAM Vault (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // next
      }
    }
    if (!allowVertex) {
      return { ok: false, modelUsed: null, json: null, reason: 'Gemini API Key call failed or no key unlocked in RAM Vault.' };
    }
  }

  if (allowVertex && token) {
    const region = 'us-central1';
    for (const model of models) {
      try {
        const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
          projectId
        )}/locations/${region}/publishers/google/models/${encodeURIComponent(model)}:generateContent`;
        const data = await gcpFetch(url, token, projectId, {
          method: 'POST',
          timeout: 14000,
          body: {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 1200,
              responseMimeType: 'application/json',
            },
          },
        });
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, modelUsed: `Vertex AI (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // next
      }
    }
  }

  return {
    ok: false,
    modelUsed: null,
    json: null,
    reason: 'Vertex AI API not enabled or no Gemini API key unlocked in the RAM Vault bar above.',
  };
}

/**
 * Live Cloud Run "Why Did My Revision Crash / Cold-Start?" Autopsy Routes
 * 100% Live Cloud Run Admin v2 API + Cloud Logging v2 API
 */
export function registerCloudRunAutopsyRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. List live Cloud Run v2 services across all regions
  app.get('/api/project/:projectId/cloudrun-autopsy/services', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const enc = encodeURIComponent(projectId);
    try {
      const data = await gcpFetch(
        `https://run.googleapis.com/v2/projects/${enc}/locations/-/services`,
        token,
        projectId,
        { timeout: 8000 }
      );
      const services = (Array.isArray(data?.services) ? data.services : []).map((s) => {
        const parts = String(s.name || '').split('/');
        const region = parts[3] || 'us-central1';
        const name = parts[5] || s.name;
        return {
          name,
          region,
          uri: s.uri || '',
          latestReadyRevision: String(s.latestReadyRevision || '').split('/').pop() || '',
          latestCreatedRevision: String(s.latestCreatedRevision || '').split('/').pop() || '',
          updateTime: s.updateTime || '',
        };
      });
      return res.json({ ok: true, projectId, services });
    } catch (err) {
      return res.json({
        ok: true,
        projectId,
        services: [],
        note: err?.message || 'Cloud Run Admin API not enabled or no services deployed.',
      });
    }
  });

  // 2. Run live Cloud Run Revision Crash & Cold-Start Autopsy
  app.post('/api/project/:projectId/cloudrun-autopsy/analyze', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const serviceName = String(req.body?.serviceName || '').trim();
    const region = String(req.body?.region || 'us-central1').trim();
    if (!serviceName) {
      return res.status(400).json({ ok: false, error: 'Select a Cloud Run service to autopsy.' });
    }

    const encProj = encodeURIComponent(projectId);
    const encReg = encodeURIComponent(region);
    const encSvc = encodeURIComponent(serviceName);
    const start72h = new Date(Date.now() - 72 * 3600 * 1000).toISOString();

    const [svcRes, revRes, logRes] = await Promise.allSettled([
      gcpFetch(
        `https://run.googleapis.com/v2/projects/${encProj}/locations/${encReg}/services/${encSvc}`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://run.googleapis.com/v2/projects/${encProj}/locations/${encReg}/services/${encSvc}/revisions?pageSize=10`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
        method: 'POST',
        timeout: 8000,
        body: {
          resourceNames: [`projects/${projectId}`],
          filter: `resource.type="cloud_run_revision" AND resource.labels.service_name="${serviceName.replace(/"/g, '')}" AND (severity>=WARNING OR httpRequest.status>=400) AND timestamp>="${start72h}"`,
          orderBy: 'timestamp desc',
          pageSize: 30,
        },
      }),
    ]);

    const serviceSpec = svcRes.status === 'fulfilled' ? svcRes.value : null;
    const revisions =
      revRes.status === 'fulfilled' && Array.isArray(revRes.value?.revisions)
        ? revRes.value.revisions
        : [];
    const rawLogs =
      logRes.status === 'fulfilled' && Array.isArray(logRes.value?.entries)
        ? logRes.value.entries
        : [];

    const logs = rawLogs.map((e) => ({
      timestamp: e.timestamp || '',
      severity: e.severity || 'INFO',
      revision: e.resource?.labels?.revision_name || '',
      httpStatus: Number(e.httpRequest?.status || 0),
      message:
        e.textPayload ||
        e.jsonPayload?.message ||
        e.protoPayload?.status?.message ||
        (e.httpRequest?.status
          ? `HTTP ${e.httpRequest.status} ${e.httpRequest.requestMethod || ''} ${e.httpRequest.requestUrl || ''}`
          : JSON.stringify(e.jsonPayload || {}).slice(0, 220)),
    }));

    const autopsy = analyzeCloudRunAutopsy({
      projectId,
      serviceName,
      region,
      serviceSpec,
      revisions,
      logs,
    });

    let aiAnalysis = null;
    if (req.body?.useAiAnalysis) {
      const prompt = [
        `You are a Principal Google Cloud Serverless & SRE Architect.`,
        `Analyze this live Cloud Run revision autopsy and return ONLY valid JSON with keys:`,
        `- diagnosis: 2 concise sentences explaining the root cause and operational impact`,
        `- actionPlan: array of 2-3 concrete engineering fixes`,
        `- recommendedCli: single exact gcloud run command to stabilize this service`,
        ``,
        `LIVE AUTOPSY:`,
        `- Service: ${serviceName} (${region}) in ${projectId}`,
        `- Spec: ${JSON.stringify(autopsy.specSummary)}`,
        `- Deterministic Findings: ${JSON.stringify(autopsy.findings)}`,
        `- Recent Error Logs: ${JSON.stringify(autopsy.recentErrorLogs.slice(0, 6))}`,
      ].join('\n');

      const aiRes = await callDualEngineGemini4Run({
        projectId,
        token,
        gcpFetch,
        decryptApiKeyFromMemory,
        preferredProvider: String(req.body?.preferredProvider || 'AUTO'),
        selectedModel: String(req.body?.model || 'gemini-4-helium'),
        prompt,
      });

      aiAnalysis = aiRes.ok && aiRes.json
        ? { ok: true, modelUsed: aiRes.modelUsed, ...aiRes.json }
        : { ok: false, reason: aiRes.reason };
    }

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      ...autopsy,
      aiAnalysis,
    });
  });

  // 3. Live Cloud Run URL Health & Cold-Start Latency Probe (SSRF-safe: strictly *.run.app + auth required)
  app.post('/api/project/:projectId/cloudrun-autopsy/probe', async (req, res) => {
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const rawUri = String(req.body?.uri || '').trim();
    let parsedUrl;
    try {
      parsedUrl = new URL(rawUri);
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid Cloud Run URL.' });
    }
    if (
      parsedUrl.protocol !== 'https:' ||
      !parsedUrl.hostname.endsWith('.run.app')
    ) {
      return res.status(400).json({
        ok: false,
        error: 'Live probe only accepts official https://*.run.app Cloud Run endpoints.',
      });
    }

    const startedAt = Date.now();
    try {
      const resp = await fetch(parsedUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(10000),
      });
      const latencyMs = Date.now() - startedAt;
      const status = resp.status;
      const classification =
        status >= 500
          ? 'CRASHING_5XX'
          : status === 401 || status === 403
            ? 'IAM_PROTECTED'
            : latencyMs > 1200
              ? 'COLD_START'
              : latencyMs > 350
                ? 'MODERATE'
                : 'WARM';
      return res.json({
        ok: true,
        uri: parsedUrl.toString(),
        httpStatus: status,
        latencyMs,
        classification,
        probedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.json({
        ok: true,
        uri: parsedUrl.toString(),
        httpStatus: 0,
        latencyMs: Date.now() - startedAt,
        classification: 'TIMEOUT_OR_UNREACHABLE',
        error: err?.message || 'Request timed out',
        probedAt: new Date().toISOString(),
      });
    }
  });

  // 4. All-Services Fleet Crash Radar (72h Cloud Logging Error Ranking Across Every Cloud Run Service)
  app.get('/api/project/:projectId/cloudrun-autopsy/fleet-radar', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const enc = encodeURIComponent(projectId);
    const start72h = new Date(Date.now() - 72 * 3600 * 1000).toISOString();

    const [svcRes, logRes] = await Promise.allSettled([
      gcpFetch(`https://run.googleapis.com/v2/projects/${enc}/locations/-/services`, token, projectId, { timeout: 8000 }),
      gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
        method: 'POST',
        timeout: 8000,
        body: {
          resourceNames: [`projects/${projectId}`],
          filter: `resource.type="cloud_run_revision" AND (severity>=ERROR OR httpRequest.status>=500) AND timestamp>="${start72h}"`,
          orderBy: 'timestamp desc',
          pageSize: 100,
        },
      }),
    ]);

    const errorCounts = new Map();
    const lastErrorMsg = new Map();
    if (logRes.status === 'fulfilled' && Array.isArray(logRes.value?.entries)) {
      for (const e of logRes.value.entries) {
        const svc = e.resource?.labels?.service_name || 'unknown';
        const loc = e.resource?.labels?.location || '';
        const compositeKey = loc ? `${loc}::${svc}` : svc;
        errorCounts.set(compositeKey, (errorCounts.get(compositeKey) || 0) + 1);
        if (!lastErrorMsg.has(compositeKey)) {
          lastErrorMsg.set(
            compositeKey,
            String(
              e.textPayload ||
                e.jsonPayload?.message ||
                e.protoPayload?.status?.message ||
                (e.httpRequest?.status ? `HTTP ${e.httpRequest.status}` : 'Error logged')
            ).slice(0, 140)
          );
        }
      }
    }

    const services = (
      svcRes.status === 'fulfilled' && Array.isArray(svcRes.value?.services)
        ? svcRes.value.services
        : []
    ).map((s) => {
      const parts = String(s.name || '').split('/');
      const region = parts[3] || 'us-central1';
      const name = parts[5] || s.name;
      const compositeKey = `${region}::${name}`;
      const errCount = errorCounts.get(compositeKey) || errorCounts.get(name) || 0;
      return {
        name,
        region,
        uri: s.uri || '',
        errorCount72h: errCount,
        lastErrorSample: lastErrorMsg.get(compositeKey) || lastErrorMsg.get(name) || '',
        status: errCount >= 5 ? 'BLEEDING_ERRORS' : errCount > 0 ? 'WARNINGS' : 'HEALTHY',
      };
    });

    services.sort((a, b) => b.errorCount72h - a.errorCount72h || a.name.localeCompare(b.name));

    return res.json({
      ok: true,
      projectId,
      totalServices: services.length,
      bleedingCount: services.filter((s) => s.errorCount72h > 0).length,
      services,
    });
  });
}
