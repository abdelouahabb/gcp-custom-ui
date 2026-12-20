import { diagnoseCloudBuildFailure } from './cloudBuildAutopsyEngine.js';

async function callDualEngineGemini4Build({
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
        return {
          ok: true,
          modelUsed: `Gemini API Key RAM Vault (${model})`,
          json: JSON.parse(cleaned),
        };
      } catch {
        // try next model
      }
    }
    if (!allowVertex) {
      return {
        ok: false,
        modelUsed: null,
        json: null,
        reason: 'Gemini API Key call failed or no key unlocked in RAM Vault.',
      };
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
        return {
          ok: true,
          modelUsed: `Vertex AI (${model})`,
          json: JSON.parse(cleaned),
        };
      } catch {
        // try next model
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

function summarizeBuildForList(b) {
  const steps = Array.isArray(b?.steps) ? b.steps : [];
  const failedStep = steps.find(
    (s) =>
      ['FAILURE', 'TIMEOUT', 'INTERNAL_ERROR'].includes(String(s?.status || '').toUpperCase()) ||
      (s?.exitCode !== undefined && s?.exitCode !== null && Number(s.exitCode) !== 0)
  );
  const startMs = b?.startTime ? Date.parse(b.startTime) : NaN;
  const endMs = b?.finishTime ? Date.parse(b.finishTime) : NaN;
  const durationSec =
    Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs
      ? Number(((endMs - startMs) / 1000).toFixed(1))
      : null;

  return {
    id: b.id,
    shortId: String(b.id || '').slice(0, 8),
    status: String(b.status || 'UNKNOWN').toUpperCase(),
    statusDetail: b.statusDetail || '',
    createTime: b.createTime || '',
    startTime: b.startTime || '',
    finishTime: b.finishTime || '',
    durationSec,
    stepCount: steps.length,
    failedStepName: failedStep ? failedStep.id || failedStep.name : '',
    serviceAccount: b.serviceAccount || '',
    workerPool: b.options?.pool?.name || b.options?.workerPool || '',
    images: Array.isArray(b.images) ? b.images : [],
    logUrl: b.logUrl || '',
    buildTriggerId: b.buildTriggerId || '',
    rawBuild: b,
  };
}

function summarizeRepository(r) {
  const fullName = String(r?.name || '');
  const m = fullName.match(/locations\/([^/]+)\/repositories\/([^/]+)$/);
  return {
    name: fullName,
    location: m ? m[1] : 'unknown',
    repositoryId: m ? m[2] : fullName,
    format: r.format || 'DOCKER',
    mode: r.mode || 'STANDARD_REPOSITORY',
    immutableTags: Boolean(r.dockerConfig?.immutableTags),
    sizeBytes: Number(r.sizeBytes || 0),
    description: r.description || '',
  };
}

/**
 * Live Cloud Build & Artifact Registry Failure Autopsy Routes
 * 100% Live Cloud Build API v1 + Artifact Registry API v1 + Cloud Logging API v2
 */
export function registerCloudBuildAutopsyRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. List recent live Cloud Builds + live Artifact Registry repositories
  app.get('/api/project/:projectId/build-autopsy/builds', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const enc = encodeURIComponent(projectId);
    const [buildsRes, reposRes] = await Promise.allSettled([
      gcpFetch(
        `https://cloudbuild.googleapis.com/v1/projects/${enc}/builds?pageSize=25`,
        token,
        projectId,
        { timeout: 9000 }
      ),
      gcpFetch(
        `https://artifactregistry.googleapis.com/v1/projects/${enc}/locations/-/repositories?pageSize=25`,
        token,
        projectId,
        { timeout: 8000 }
      ),
    ]);

    const rawBuilds =
      buildsRes.status === 'fulfilled' && Array.isArray(buildsRes.value?.builds)
        ? buildsRes.value.builds
        : [];
    const rawRepos =
      reposRes.status === 'fulfilled' && Array.isArray(reposRes.value?.repositories)
        ? reposRes.value.repositories
        : [];

    const cloudBuildNote =
      buildsRes.status === 'rejected'
        ? buildsRes.reason?.message || 'Cloud Build API is not enabled or has no builds.'
        : null;
    const artifactRegistryNote =
      reposRes.status === 'rejected'
        ? reposRes.reason?.message || 'Artifact Registry API is not enabled or has no repositories.'
        : null;

    return res.json({
      ok: true,
      projectId,
      builds: rawBuilds.map(summarizeBuildForList),
      repositories: rawRepos.map(summarizeRepository),
      cloudBuildNote,
      artifactRegistryNote,
    });
  });

  // 2. Run live Cloud Build & Artifact Registry failure autopsy
  app.post('/api/project/:projectId/build-autopsy/diagnose', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const buildId = String(req.body?.buildId || req.body?.buildObj?.id || '').trim();
    const providedBuild =
      req.body?.buildObj && typeof req.body.buildObj === 'object' ? req.body.buildObj : null;
    const engine = String(req.body?.engine || 'DETERMINISTIC').toUpperCase();
    const aiModel = String(req.body?.aiModel || 'gemini-4-helium');
    const preferredProvider = String(req.body?.preferredProvider || 'AUTO');

    if (!buildId && !providedBuild) {
      return res.status(400).json({
        ok: false,
        error: 'Provide a buildId or buildObj to diagnose.',
      });
    }

    if (buildId && !/^[a-zA-Z0-9._-]{1,128}$/.test(buildId)) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid buildId format. Expected 1-128 characters matching [a-zA-Z0-9._-].',
      });
    }

    const encProj = encodeURIComponent(projectId);
    const encBuild = encodeURIComponent(buildId);
    const safeBuildFilterId = buildId
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/[\r\n]+/g, ' ');

    const [buildRes, logsRes, reposRes] = await Promise.allSettled([
      buildId
        ? gcpFetch(
            `https://cloudbuild.googleapis.com/v1/projects/${encProj}/builds/${encBuild}`,
            token,
            projectId,
            { timeout: 8000 }
          )
        : Promise.resolve(providedBuild),
      buildId
        ? gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
            method: 'POST',
            timeout: 9000,
            body: {
              resourceNames: [`projects/${projectId}`],
              filter: `resource.type="build" AND resource.labels.build_id="${safeBuildFilterId}"`,
              orderBy: 'timestamp desc',
              pageSize: 60,
            },
          })
        : Promise.resolve({ entries: [] }),
      gcpFetch(
        `https://artifactregistry.googleapis.com/v1/projects/${encProj}/locations/-/repositories?pageSize=25`,
        token,
        projectId,
        { timeout: 7000 }
      ),
    ]);

    const liveBuild =
      buildRes.status === 'fulfilled' && buildRes.value
        ? buildRes.value
        : providedBuild;

    if (!liveBuild) {
      return res.status(404).json({
        ok: false,
        error:
          buildRes.status === 'rejected'
            ? buildRes.reason?.message || `Unable to fetch Cloud Build "${buildId}".`
            : `Cloud Build "${buildId}" not found.`,
      });
    }

    const rawEntries =
      logsRes.status === 'fulfilled' && Array.isArray(logsRes.value?.entries)
        ? logsRes.value.entries
        : [];
    const logEntries = rawEntries
      .slice()
      .reverse()
      .map((e) => ({
        timestamp: e.timestamp || '',
        severity: e.severity || 'INFO',
        message:
          e.textPayload ||
          e.jsonPayload?.message ||
          e.protoPayload?.status?.message ||
          (e.jsonPayload ? JSON.stringify(e.jsonPayload).slice(0, 280) : ''),
      }))
      .filter((e) => e.message);

    const repositories =
      reposRes.status === 'fulfilled' && Array.isArray(reposRes.value?.repositories)
        ? reposRes.value.repositories
        : [];

    const diagnosis = diagnoseCloudBuildFailure({
      build: liveBuild,
      logEntries,
      projectId,
      repositories,
    });

    let aiAnalysis = null;
    if (engine === 'GEMINI_4') {
      const prompt = [
        'You are a Principal Google Cloud Build, Artifact Registry, IAM & CI/CD Architect.',
        'Analyze this live Cloud Build failure autopsy and return ONLY valid JSON with keys:',
        '- diagnosis: 2 concise sentences explaining the exact root cause',
        '- actionPlan: array of 2-3 concrete remediation steps',
        '- recommendedCli: single exact gcloud command to fix or verify the issue',
        '',
        'LIVE CLOUD BUILD AUTOPSY:',
        `- Project: ${projectId}`,
        `- Build ID: ${diagnosis.buildSummary.id} (${diagnosis.buildSummary.status})`,
        `- Root Cause Classification: ${diagnosis.rootCauseCode}`,
        `- Service Account: ${diagnosis.buildSummary.serviceAccount}`,
        `- Worker Pool: ${diagnosis.buildSummary.workerPool}`,
        `- Failing Step: ${JSON.stringify(diagnosis.failingStep)}`,
        `- Evidence: ${diagnosis.evidenceSnippet}`,
        `- Recent Error Logs: ${JSON.stringify(diagnosis.errorLogs.slice(0, 8))}`,
      ].join('\n');

      const aiRes = await callDualEngineGemini4Build({
        projectId,
        token,
        gcpFetch,
        decryptApiKeyFromMemory,
        preferredProvider,
        selectedModel: aiModel,
        prompt,
      });

      aiAnalysis =
        aiRes.ok && aiRes.json
          ? { ok: true, modelUsed: aiRes.modelUsed, ...aiRes.json }
          : { ok: false, reason: aiRes.reason };
    }

    return res.json({
      ok: true,
      projectId,
      evaluatedAt: new Date().toISOString(),
      ...diagnosis,
      aiAnalysis,
    });
  });
}
