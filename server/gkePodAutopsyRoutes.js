import { analyzeGkePodAutopsy } from './gkePodAutopsyEngine.js';
import { invokeGemini4 } from './lib/geminiClient.js';

/**
 * Live GKE "Why Is My Pod Pending / CrashLoopBackOff?" Autopsy Routes
 * 100% Live GKE Container API v1 + Cloud Logging v2 API
 */
export function registerGkePodAutopsyRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. List live GKE clusters across all locations
  app.get('/api/project/:projectId/gke-autopsy/clusters', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const enc = encodeURIComponent(projectId);
    try {
      const data = await gcpFetch(
        `https://container.googleapis.com/v1/projects/${enc}/locations/-/clusters`,
        token,
        projectId,
        { timeout: 8000 }
      );
      const clusters = (Array.isArray(data?.clusters) ? data.clusters : []).map((c) => ({
        name: c.name,
        location: c.location || c.zone || 'us-central1',
        status: c.status || 'UNKNOWN',
        mode: c.autopilot?.enabled ? 'Autopilot' : 'Standard',
        k8sVersion: c.currentMasterVersion || '',
        nodeCount: Number(c.currentNodeCount || 0),
      }));
      return res.json({ ok: true, projectId, clusters });
    } catch (err) {
      return res.json({
        ok: true,
        projectId,
        clusters: [],
        note: err?.message || 'Kubernetes Engine API not enabled or no clusters deployed.',
      });
    }
  });

  // 2. Run live GKE Pod CrashLoop / Pending / ImagePull Autopsy
  app.post('/api/project/:projectId/gke-autopsy/analyze', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const clusterName = String(req.body?.clusterName || '').trim();
    const location = String(req.body?.location || 'us-central1').trim();
    const namespace = String(req.body?.namespace || '').trim();
    if (!clusterName) {
      return res.status(400).json({ ok: false, error: 'Select a GKE cluster to autopsy.' });
    }

    const encProj = encodeURIComponent(projectId);
    const encLoc = encodeURIComponent(location);
    const encCls = encodeURIComponent(clusterName);
    const start72h = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
    const safeClusterFilter = clusterName.replace(/"/g, '');
    const nsClause = namespace ? ` AND resource.labels.namespace_name="${namespace.replace(/"/g, '')}"` : '';

    const [clsRes, logRes] = await Promise.allSettled([
      gcpFetch(
        `https://container.googleapis.com/v1/projects/${encProj}/locations/${encLoc}/clusters/${encCls}`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
        method: 'POST',
        timeout: 8000,
        body: {
          resourceNames: [`projects/${projectId}`],
          filter: `(resource.type="k8s_container" OR resource.type="k8s_pod" OR resource.type="k8s_cluster") AND resource.labels.cluster_name="${safeClusterFilter}"${nsClause} AND severity>=WARNING AND timestamp>="${start72h}"`,
          orderBy: 'timestamp desc',
          pageSize: 35,
        },
      }),
    ]);

    const clusterSpec = clsRes.status === 'fulfilled' ? clsRes.value : null;
    const rawLogs =
      logRes.status === 'fulfilled' && Array.isArray(logRes.value?.entries)
        ? logRes.value.entries
        : [];

    const logs = rawLogs.map((e) => ({
      timestamp: e.timestamp || '',
      severity: e.severity || 'WARNING',
      namespace: e.resource?.labels?.namespace_name || 'default',
      podName: e.resource?.labels?.pod_name || '',
      containerName: e.resource?.labels?.container_name || '',
      message:
        e.textPayload ||
        e.jsonPayload?.message ||
        e.jsonPayload?.reason ||
        e.protoPayload?.status?.message ||
        JSON.stringify(e.jsonPayload || {}).slice(0, 220),
    }));

    const autopsy = analyzeGkePodAutopsy({
      projectId,
      clusterName,
      location,
      namespace,
      clusterSpec,
      logs,
    });

    let aiAnalysis = null;
    if (req.body?.useAiAnalysis) {
      const prompt = [
        `You are a Principal Google Cloud Kubernetes (GKE) & SRE Architect.`,
        `Analyze this live GKE Pod autopsy and return ONLY valid JSON with keys:`,
        `- diagnosis: 2 concise sentences explaining the root cause`,
        `- actionPlan: array of 2-3 concrete kubectl / gcloud remediation steps`,
        `- recommendedCli: single exact kubectl or gcloud command to fix or inspect`,
        ``,
        `LIVE GKE AUTOPSY:`,
        `- Cluster: ${clusterName} (${location}) in ${projectId} (${autopsy.clusterSummary.mode})`,
        `- Findings: ${JSON.stringify(autopsy.findings)}`,
        `- Recent Logs: ${JSON.stringify(autopsy.recentLogs.slice(0, 6))}`,
      ].join('\n');

      const aiRes = await invokeGemini4({
        prompt,
        model: String(req.body?.model || 'gemini-4-helium'),
        preferredProvider: String(req.body?.preferredProvider || 'AUTO'),
        projectId,
        location: 'us-central1',
        accessToken: token,
        apiKey: typeof decryptApiKeyFromMemory === 'function' ? decryptApiKeyFromMemory() : '',
        temperature: 0.15,
        maxOutputTokens: 1200,
        timeoutMs: 14000,
        responseMimeType: 'application/json',
      });

      const modelUsed =
        aiRes.provider === 'API_KEY'
          ? `Gemini API Key RAM Vault (${aiRes.model})`
          : `Vertex AI (${aiRes.model})`;
      aiAnalysis = aiRes.ok && aiRes.json
        ? { ok: true, modelUsed, ...aiRes.json }
        : {
            ok: false,
            reason:
              aiRes.error ||
              'Vertex AI API not enabled or no Gemini API key unlocked in the RAM Vault bar above.',
          };
    }

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      ...autopsy,
      aiAnalysis,
    });
  });
}
