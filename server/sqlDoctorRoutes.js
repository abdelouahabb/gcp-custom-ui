import { diagnoseSqlAndSpannerHealth } from './sqlDoctorEngine.js';

async function callDualEngineGemini4Sql({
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

function escapeFilterValue(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function extractLatestMetricValue(timeSeriesResponse, { multiplyBy100 = false } = {}) {
  const series = Array.isArray(timeSeriesResponse?.timeSeries)
    ? timeSeriesResponse.timeSeries
    : [];
  if (series.length === 0) return null;

  let latestVal = null;
  let latestMs = -1;
  for (const ts of series) {
    const points = Array.isArray(ts?.points) ? ts.points : [];
    for (const pt of points) {
      const endMs = pt?.interval?.endTime ? Date.parse(pt.interval.endTime) : 0;
      const raw =
        pt?.value?.doubleValue ??
        (pt?.value?.int64Value !== undefined ? Number(pt.value.int64Value) : null);
      if (raw !== null && Number.isFinite(Number(raw)) && endMs >= latestMs) {
        latestMs = endMs;
        latestVal = Number(raw);
      }
    }
  }
  if (latestVal === null) return null;
  return multiplyBy100 ? Number((latestVal * 100).toFixed(1)) : Number(latestVal.toFixed(1));
}

async function queryMonitoringMetric({
  projectId,
  token,
  gcpFetch,
  filter,
  startIso,
  endIso,
  multiplyBy100 = false,
}) {
  try {
    const params = new URLSearchParams({
      filter,
      'interval.startTime': startIso,
      'interval.endTime': endIso,
      'aggregation.alignmentPeriod': '300s',
      'aggregation.perSeriesAligner': 'ALIGN_MEAN',
    });
    const url = `https://monitoring.googleapis.com/v3/projects/${encodeURIComponent(
      projectId
    )}/timeSeries?${params.toString()}`;
    const data = await gcpFetch(url, token, projectId, { timeout: 8000 });
    return extractLatestMetricValue(data, { multiplyBy100 });
  } catch {
    return null;
  }
}

function summarizeCloudSqlInstance(inst) {
  const ips = Array.isArray(inst?.ipAddresses) ? inst.ipAddresses : [];
  const privateIp = ips.find((i) => i.type === 'PRIVATE')?.ipAddress || '';
  const publicIp = ips.find((i) => i.type === 'PRIMARY')?.ipAddress || '';
  return {
    id: `CLOUD_SQL:${inst.name}`,
    engineType: 'CLOUD_SQL',
    name: inst.name,
    displayName: inst.name,
    region: inst.region || 'us-central1',
    databaseVersion: inst.databaseVersion || 'POSTGRES_16',
    state: String(inst.state || 'RUNNABLE').toUpperCase(),
    tier: inst.settings?.tier || 'standard',
    storageGb: Number(inst.settings?.dataDiskSizeGb || 0),
    storageAutoResize: inst.settings?.storageAutoResize !== false,
    connectionName: inst.connectionName || '',
    privateIp,
    publicIp,
    rawInstance: inst,
  };
}

function summarizeSpannerInstance(inst) {
  const fullName = String(inst?.name || '');
  const shortName = fullName.split('/').pop() || fullName;
  const configShort = String(inst?.config || '').split('/').pop() || 'regional-us-central1';
  const region = configShort.replace(/^(regional-|nam-|eur-)/, '') || 'us-central1';
  const pu = Number(inst?.processingUnits || (inst?.nodeCount ? inst.nodeCount * 1000 : 100));
  return {
    id: `SPANNER:${shortName}`,
    engineType: 'SPANNER',
    name: shortName,
    displayName: inst.displayName || shortName,
    region,
    databaseVersion: 'SPANNER_GOOGLESQL',
    state: String(inst.state || 'READY').toUpperCase(),
    tier: `${pu} PU`,
    storageGb: 0,
    storageAutoResize: true,
    connectionName: fullName,
    privateIp: '',
    publicIp: '',
    rawInstance: inst,
  };
}

function summarizeAlloyDbCluster(cluster) {
  const fullName = String(cluster?.name || '');
  const m = fullName.match(/locations\/([^/]+)\/clusters\/([^/]+)$/);
  const region = m ? m[1] : 'us-central1';
  const shortName = m ? m[2] : fullName.split('/').pop() || fullName;
  return {
    id: `ALLOYDB:${shortName}`,
    engineType: 'ALLOYDB',
    name: shortName,
    displayName: cluster.displayName || shortName,
    region,
    databaseVersion: cluster.databaseVersion || 'POSTGRES_16',
    state: String(cluster.state || 'READY').toUpperCase(),
    tier: cluster.clusterType || 'PRIMARY',
    storageGb: 0,
    storageAutoResize: true,
    connectionName: fullName,
    privateIp: '',
    publicIp: '',
    rawInstance: cluster,
  };
}

/**
 * Live Diagnostic #7 — Cloud SQL, Spanner & AlloyDB Live Query / Lock Doctor Routes
 * 100% Live Cloud SQL Admin API + Spanner API + AlloyDB API + Cloud Monitoring v3 + Cloud Logging v2
 */
export function registerSqlDoctorRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // 1. Discover live Cloud SQL instances, Spanner instances, and AlloyDB clusters
  app.get('/api/project/:projectId/sql-doctor/instances', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const enc = encodeURIComponent(projectId);
    const [sqlRes, spannerRes, alloyRes] = await Promise.allSettled([
      gcpFetch(
        `https://sqladmin.googleapis.com/v1/projects/${enc}/instances`,
        token,
        projectId,
        { timeout: 9000 }
      ),
      gcpFetch(
        `https://spanner.googleapis.com/v1/projects/${enc}/instances`,
        token,
        projectId,
        { timeout: 9000 }
      ),
      gcpFetch(
        `https://alloydb.googleapis.com/v1/projects/${enc}/locations/-/clusters`,
        token,
        projectId,
        { timeout: 9000 }
      ),
    ]);

    const cloudSqlInstances =
      sqlRes.status === 'fulfilled' && Array.isArray(sqlRes.value?.items)
        ? sqlRes.value.items.map(summarizeCloudSqlInstance)
        : [];
    const spannerInstances =
      spannerRes.status === 'fulfilled' && Array.isArray(spannerRes.value?.instances)
        ? spannerRes.value.instances.map(summarizeSpannerInstance)
        : [];
    const alloyDbClusters =
      alloyRes.status === 'fulfilled' && Array.isArray(alloyRes.value?.clusters)
        ? alloyRes.value.clusters.map(summarizeAlloyDbCluster)
        : [];

    const apiNotes = {
      cloudSql:
        sqlRes.status === 'rejected'
          ? sqlRes.reason?.message || 'Cloud SQL Admin API is not enabled or has no instances.'
          : null,
      spanner:
        spannerRes.status === 'rejected'
          ? spannerRes.reason?.message || 'Cloud Spanner API is not enabled or has no instances.'
          : null,
      alloyDb:
        alloyRes.status === 'rejected'
          ? alloyRes.reason?.message || 'AlloyDB API is not enabled or has no clusters.'
          : null,
    };

    const instances = [...cloudSqlInstances, ...spannerInstances, ...alloyDbClusters];

    return res.json({
      ok: true,
      projectId,
      instances,
      counts: {
        CLOUD_SQL: cloudSqlInstances.length,
        SPANNER: spannerInstances.length,
        ALLOYDB: alloyDbClusters.length,
        ALL: instances.length,
      },
      apiNotes,
    });
  });

  // 2. Run live Cloud SQL / Spanner / AlloyDB Query & Lock Doctor diagnosis
  app.post('/api/project/:projectId/sql-doctor/diagnose', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const engineType = String(req.body?.engineType || 'CLOUD_SQL').toUpperCase();
    const instanceName = String(req.body?.instanceName || '').trim();
    const rawRegion =
      req.body?.region !== undefined && req.body?.region !== null
        ? String(req.body.region).trim()
        : '';
    const region = rawRegion || 'us-central1';
    const providedInstance =
      req.body?.instanceObj && typeof req.body.instanceObj === 'object'
        ? req.body.instanceObj
        : null;
    const engine = String(req.body?.engine || 'DETERMINISTIC').toUpperCase();
    const aiModel = String(req.body?.aiModel || 'gemini-4-helium');
    const preferredProvider = String(req.body?.preferredProvider || 'AUTO');

    if (
      !instanceName ||
      instanceName === '.' ||
      instanceName === '..' ||
      instanceName.includes('..') ||
      !/^[a-zA-Z0-9._-]{1,128}$/.test(instanceName)
    ) {
      return res.status(400).json({
        ok: false,
        error:
          'Invalid or missing instanceName. Expected 1-128 characters matching [a-zA-Z0-9._-] without path traversal ("..").',
      });
    }

    if (!/^[a-z0-9-]{2,40}$/i.test(region)) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid region format. Expected 2-40 characters matching [a-z0-9-].',
      });
    }

    if (!['CLOUD_SQL', 'SPANNER', 'ALLOYDB'].includes(engineType)) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid engineType. Expected CLOUD_SQL, SPANNER, or ALLOYDB.',
      });
    }

    const encProj = encodeURIComponent(projectId);
    const encInst = encodeURIComponent(instanceName);
    const encRegion = encodeURIComponent(region);

    const safeProj = escapeFilterValue(projectId);
    const safeInst = escapeFilterValue(instanceName);

    const nowMs = Date.now();
    const endIso = new Date(nowMs).toISOString();
    const startIso = new Date(nowMs - 60 * 60 * 1000).toISOString(); // past 1h
    const logStartIso = new Date(nowMs - 24 * 60 * 60 * 1000).toISOString(); // past 24h

    // Fetch live instance metadata
    const instancePromise =
      engineType === 'SPANNER'
        ? gcpFetch(
            `https://spanner.googleapis.com/v1/projects/${encProj}/instances/${encInst}`,
            token,
            projectId,
            { timeout: 8000 }
          )
        : engineType === 'ALLOYDB'
          ? gcpFetch(
              `https://alloydb.googleapis.com/v1/projects/${encProj}/locations/${encRegion}/clusters/${encInst}`,
              token,
              projectId,
              { timeout: 8000 }
            )
          : gcpFetch(
              `https://sqladmin.googleapis.com/v1/projects/${encProj}/instances/${encInst}`,
              token,
              projectId,
              { timeout: 8000 }
            );

    // Build Monitoring v3 filters + Cloud Logging v2 filter per engine
    let cpuFilter;
    let memFilter;
    let diskFilter;
    let connFilter;
    let logFilter;

    if (engineType === 'SPANNER') {
      cpuFilter = `metric.type="spanner.googleapis.com/instance/cpu/utilization" AND resource.labels.instance_id="${safeInst}"`;
      memFilter = null;
      diskFilter = `metric.type="spanner.googleapis.com/instance/storage/utilization" AND resource.labels.instance_id="${safeInst}"`;
      connFilter = `metric.type="spanner.googleapis.com/instance/session_count" AND resource.labels.instance_id="${safeInst}"`;
      logFilter = `resource.type="spanner_instance" AND resource.labels.instance_id="${safeInst}" AND timestamp>="${logStartIso}" AND (severity>=WARNING OR protoPayload.status.code!=0)`;
    } else if (engineType === 'ALLOYDB') {
      cpuFilter = `metric.type="alloydb.googleapis.com/instance/cpu/average_utilization" AND resource.labels.cluster_id="${safeInst}"`;
      memFilter = null;
      diskFilter = null;
      connFilter = `metric.type="alloydb.googleapis.com/database/postgresql/backends" AND resource.labels.cluster_id="${safeInst}"`;
      logFilter = `resource.type="alloydb.googleapis.com/Instance" AND resource.labels.cluster_id="${safeInst}" AND timestamp>="${logStartIso}" AND (severity>=WARNING OR textPayload:"deadlock" OR textPayload:"too many clients" OR textPayload:"lock")`;
    } else {
      const dbId = `${safeProj}:${safeInst}`;
      cpuFilter = `metric.type="cloudsql.googleapis.com/database/cpu/utilization" AND resource.labels.database_id="${dbId}"`;
      memFilter = `metric.type="cloudsql.googleapis.com/database/memory/utilization" AND resource.labels.database_id="${dbId}"`;
      diskFilter = `metric.type="cloudsql.googleapis.com/database/disk/utilization" AND resource.labels.database_id="${dbId}"`;
      connFilter = `metric.type="cloudsql.googleapis.com/database/network/connections" AND resource.labels.database_id="${dbId}"`;
      logFilter = `resource.type="cloudsql_database" AND resource.labels.database_id="${dbId}" AND timestamp>="${logStartIso}" AND (severity>=WARNING OR textPayload:"deadlock" OR textPayload:"too many clients" OR textPayload:"lock" OR textPayload:"PERMISSION_DENIED")`;
    }

    const [
      instRes,
      cpuPct,
      memoryPct,
      diskPct,
      connections,
      logsRes,
    ] = await Promise.all([
      instancePromise.then(
        (v) => ({ ok: true, value: v }),
        (e) => ({ ok: false, error: e })
      ),
      cpuFilter
        ? queryMonitoringMetric({
            projectId,
            token,
            gcpFetch,
            filter: cpuFilter,
            startIso,
            endIso,
            multiplyBy100: true,
          })
        : Promise.resolve(null),
      memFilter
        ? queryMonitoringMetric({
            projectId,
            token,
            gcpFetch,
            filter: memFilter,
            startIso,
            endIso,
            multiplyBy100: true,
          })
        : Promise.resolve(null),
      diskFilter
        ? queryMonitoringMetric({
            projectId,
            token,
            gcpFetch,
            filter: diskFilter,
            startIso,
            endIso,
            multiplyBy100: engineType !== 'ALLOYDB',
          })
        : Promise.resolve(null),
      connFilter
        ? queryMonitoringMetric({
            projectId,
            token,
            gcpFetch,
            filter: connFilter,
            startIso,
            endIso,
            multiplyBy100: false,
          })
        : Promise.resolve(null),
      gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
        method: 'POST',
        timeout: 9000,
        body: {
          resourceNames: [`projects/${projectId}`],
          filter: logFilter,
          orderBy: 'timestamp desc',
          pageSize: 60,
        },
      }).then(
        (v) => ({ ok: true, value: v }),
        (e) => ({ ok: false, error: e })
      ),
    ]);

    const liveInstance =
      instRes.ok && instRes.value
        ? instRes.value
        : providedInstance || { name: instanceName, region };

    const rawEntries =
      logsRes.ok && Array.isArray(logsRes.value?.entries) ? logsRes.value.entries : [];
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

    const metrics = {
      cpuPct,
      memoryPct,
      diskPct: engineType === 'ALLOYDB' ? null : diskPct,
      connections,
    };

    const diagnosis = diagnoseSqlAndSpannerHealth({
      engineType,
      instance: liveInstance,
      metrics,
      logEntries,
      projectId,
    });

    let aiAnalysis = null;
    if (engine === 'GEMINI_4') {
      const prompt = [
        'You are a Principal Google Cloud SQL, Spanner, AlloyDB & Database Reliability Engineer.',
        'Analyze this live database health & lock diagnosis and return ONLY valid JSON with keys:',
        '- diagnosis: 2 concise sentences explaining the exact database bottleneck or failure mode',
        '- actionPlan: array of 2-3 concrete, safe remediation steps',
        '- recommendedCli: single exact gcloud or diagnostic SQL command to fix or verify',
        '',
        'LIVE DATABASE TELEMETRY:',
        `- Project: ${projectId}`,
        `- Engine: ${engineType} (${diagnosis.instanceSummary.dialect})`,
        `- Instance: ${diagnosis.instanceSummary.name} (${diagnosis.instanceSummary.region}, tier: ${diagnosis.instanceSummary.tier})`,
        `- Classification: ${diagnosis.rootCauseCode} (${diagnosis.severity})`,
        `- Vitals (1h): ${JSON.stringify(diagnosis.vitals)}`,
        `- Evidence: ${diagnosis.evidenceSnippet}`,
        `- Recent Error Logs: ${JSON.stringify(diagnosis.errorLogs.slice(0, 8))}`,
      ].join('\n');

      const aiRes = await callDualEngineGemini4Sql({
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
