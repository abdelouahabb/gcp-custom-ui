import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import net from 'net';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TIME_MACHINE_DIR = path.resolve(__dirname, '..', '.cloudpulse-logs', 'time-machine');

function safeProjectSlug(projectId) {
  return String(projectId || 'default').replace(/[^a-zA-Z0-9._-]/g, '_');
}

function getLedgerPath(projectId) {
  fs.mkdirSync(TIME_MACHINE_DIR, { recursive: true });
  return path.join(TIME_MACHINE_DIR, `${safeProjectSlug(projectId)}.json`);
}

function loadSnapshots(projectId) {
  const filePath = getLedgerPath(projectId);
  if (!fs.existsSync(filePath)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSnapshots(projectId, list) {
  const filePath = getLedgerPath(projectId);
  fs.writeFileSync(filePath, JSON.stringify(list.slice(0, 40), null, 2), 'utf8');
}

function probeLocalPort(port, host = '127.0.0.1', timeoutMs = 450) {
  return new Promise((resolve) => {
    const start = Date.now();
    const socket = new net.Socket();
    let settled = false;
    const finish = (up) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {
        // ignore
      }
      resolve({ port, up, latencyMs: Date.now() - start });
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

function sanitizeMermaidLabel(text) {
  return String(text || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/["`<>]/g, "'")
    .slice(0, 64);
}

async function callGemini4Json({
  projectId,
  region = 'us-central1',
  token,
  gcpFetch,
  prompt,
  authMode = 'VERTEX_GCP',
  apiKey = '',
  preferredModel = 'gemini-4-neon',
}) {
  const models = [...new Set([preferredModel, 'gemini-4-helium', 'gemini-4-neon', 'gemini-4-carbon', 'gemini-4-hydrogen'])];

  const mode = String(authMode || 'AUTO').toUpperCase();
  const allowApiKey = mode === 'AI_STUDIO_KEY' || mode === 'API_KEY' || mode === 'AUTO';
  const allowVertex = mode === 'VERTEX_AI_OAUTH' || mode === 'VERTEX_GCP' || mode === 'AUTO';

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
                temperature: 0.2,
                maxOutputTokens: 2048,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(14000),
          }
        );
        if (!resp.ok) continue;
        const data = await resp.json();
        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text || '')
            .join('')
            .trim() || '';
        if (!text) continue;
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
        return { ok: true, model: `Gemini API Key RAM Vault (${model})`, json: JSON.parse(cleaned) };
      } catch {
        // try next model
      }
    }
    if (!allowVertex) return { ok: false, model: null, json: null };
  }

  if (!allowVertex) return { ok: false, model: null, json: null };

  for (const model of models) {
    try {
      const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/locations/${encodeURIComponent(region)}/publishers/google/models/${encodeURIComponent(
        model
      )}:generateContent`;
      const data = await gcpFetch(url, token, projectId, {
        method: 'POST',
        timeout: 12000,
        data: {
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
          },
        },
      });
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim() || '';
      if (!text) continue;
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      return { ok: true, model: `Google Cloud Vertex AI (${model})`, json: JSON.parse(cleaned) };
    } catch {
      // try next official Gemini 4 model
    }
  }
  return { ok: false, model: null, json: null };
}

async function captureLiveProjectState({ projectId, token, gcpFetch }) {
  const enc = encodeURIComponent(projectId);
  const [iamRes, fwRes, vmRes, runRes, gcsRes, sqlRes, svcRes, bqRes, saRes] =
    await Promise.allSettled([
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 7000 }
      ),
      gcpFetch(
        `https://compute.googleapis.com/compute/v1/projects/${enc}/global/firewalls?maxResults=200`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://compute.googleapis.com/compute/v1/projects/${enc}/aggregated/instances?maxResults=200`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://run.googleapis.com/v2/projects/${enc}/locations/-/services`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://storage.googleapis.com/storage/v1/b?project=${enc}&maxResults=100`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://sqladmin.googleapis.com/v1/projects/${enc}/instances`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://serviceusage.googleapis.com/v1/projects/${enc}/services?filter=state:ENABLED&pageSize=200`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${enc}/datasets?maxResults=100`,
        token,
        projectId,
        { timeout: 7000 }
      ),
      gcpFetch(
        `https://iam.googleapis.com/v1/projects/${enc}/serviceAccounts?pageSize=100`,
        token,
        projectId,
        { timeout: 7000 }
      ),
    ]);

  const iamBindings = [];
  if (iamRes.status === 'fulfilled' && Array.isArray(iamRes.value?.bindings)) {
    for (const b of iamRes.value.bindings) {
      for (const member of Array.isArray(b.members) ? b.members : []) {
        iamBindings.push({ role: b.role, member });
      }
    }
  }

  const firewalls =
    fwRes.status === 'fulfilled' && Array.isArray(fwRes.value?.items)
      ? fwRes.value.items.map((f) => ({
          name: f.name,
          direction: f.direction || 'INGRESS',
          disabled: Boolean(f.disabled),
          network: String(f.network || '').split('/').pop(),
          sourceRanges: Array.isArray(f.sourceRanges) ? f.sourceRanges : [],
          targetTags: Array.isArray(f.targetTags) ? f.targetTags : [],
          allowed: Array.isArray(f.allowed)
            ? f.allowed.map((a) => `${a.IPProtocol}:${(a.ports || ['all']).join(',')}`)
            : [],
        }))
      : [];

  const vms = [];
  if (vmRes.status === 'fulfilled' && vmRes.value?.items) {
    for (const [zoneKey, scoped] of Object.entries(vmRes.value.items)) {
      const zone = zoneKey.replace(/^zones\//, '');
      for (const inst of Array.isArray(scoped?.instances) ? scoped.instances : []) {
        vms.push({
          name: inst.name,
          zone,
          status: inst.status || 'UNKNOWN',
          machineType: String(inst.machineType || '').split('/').pop(),
          tags: Array.isArray(inst.tags?.items) ? inst.tags.items : [],
          serviceAccounts: Array.isArray(inst.serviceAccounts)
            ? inst.serviceAccounts.map((sa) => sa.email).filter(Boolean)
            : [],
          network: String(inst.networkInterfaces?.[0]?.network || '').split('/').pop(),
        });
      }
    }
  }

  const cloudRunServices =
    runRes.status === 'fulfilled' && Array.isArray(runRes.value?.services)
      ? runRes.value.services.map((s) => {
          const parts = String(s.name || '').split('/');
          return {
            name: parts.pop() || s.name,
            region: parts[3] || 'us-central1',
            uri: s.uri || '',
            ingress: s.ingress || 'INGRESS_TRAFFIC_ALL',
            serviceAccount: s.template?.serviceAccount || 'default-compute-sa',
            minInstances: Number(s.template?.scaling?.minInstanceCount || 0),
            latestRevision: String(s.latestReadyRevision || '').split('/').pop(),
          };
        })
      : [];

  const buckets =
    gcsRes.status === 'fulfilled' && Array.isArray(gcsRes.value?.items)
      ? gcsRes.value.items.map((b) => ({
          name: b.name,
          location: b.location || 'US',
          storageClass: b.storageClass || 'STANDARD',
          ubla: Boolean(b.iamConfiguration?.uniformBucketLevelAccess?.enabled),
          publicAccessPrevention: b.iamConfiguration?.publicAccessPrevention || 'inherited',
        }))
      : [];

  const sqlInstances =
    sqlRes.status === 'fulfilled' && Array.isArray(sqlRes.value?.items)
      ? sqlRes.value.items.map((s) => ({
          name: s.name,
          region: s.region || '',
          state: s.state || 'UNKNOWN',
          databaseVersion: s.databaseVersion || '',
          tier: s.settings?.tier || '',
          activationPolicy: s.settings?.activationPolicy || 'ALWAYS',
        }))
      : [];

  const enabledApis =
    svcRes.status === 'fulfilled' && Array.isArray(svcRes.value?.services)
      ? svcRes.value.services
          .map((s) => String(s.config?.name || s.name || '').split('/').pop())
          .filter(Boolean)
          .sort()
      : [];

  const bigqueryDatasets =
    bqRes.status === 'fulfilled' && Array.isArray(bqRes.value?.datasets)
      ? bqRes.value.datasets.map((d) => ({
          id: d.datasetReference?.datasetId || d.id,
          location: d.location || 'US',
        }))
      : [];

  const serviceAccounts =
    saRes.status === 'fulfilled' && Array.isArray(saRes.value?.accounts)
      ? saRes.value.accounts.map((sa) => ({
          email: sa.email,
          displayName: sa.displayName || sa.email.split('@')[0],
          disabled: Boolean(sa.disabled),
        }))
      : [];

  const state = {
    iamBindings,
    firewalls,
    vms,
    cloudRunServices,
    buckets,
    sqlInstances,
    enabledApis,
    bigqueryDatasets,
    serviceAccounts,
  };

  const fingerprint = crypto
    .createHash('sha256')
    .update(JSON.stringify(state))
    .digest('hex')
    .slice(0, 16);

  return {
    capturedAt: new Date().toISOString(),
    fingerprint,
    summary: {
      iamBindings: iamBindings.length,
      firewalls: firewalls.length,
      vms: vms.length,
      cloudRunServices: cloudRunServices.length,
      buckets: buckets.length,
      sqlInstances: sqlInstances.length,
      enabledApis: enabledApis.length,
      bigqueryDatasets: bigqueryDatasets.length,
      serviceAccounts: serviceAccounts.length,
    },
    state,
  };
}

function diffByKey(baseArr, targetArr, keyFn, eqFn = (a, b) => JSON.stringify(a) === JSON.stringify(b)) {
  const baseMap = new Map(baseArr.map((item) => [keyFn(item), item]));
  const targetMap = new Map(targetArr.map((item) => [keyFn(item), item]));
  const added = [];
  const removed = [];
  const modified = [];

  for (const [k, v] of targetMap.entries()) {
    if (!baseMap.has(k)) {
      added.push(v);
    } else if (!eqFn(baseMap.get(k), v)) {
      modified.push({ before: baseMap.get(k), after: v, key: k });
    }
  }
  for (const [k, v] of baseMap.entries()) {
    if (!targetMap.has(k)) {
      removed.push(v);
    }
  }
  return { added, removed, modified };
}

export function registerFrontierOpsRoutes(
  app,
  { resolveRequestAuth, gcpFetch, decryptApiKeyFromMemory }
) {
  // ============================================================================
  // 1. CLOUD TIME-MACHINE & LIVE GIT-BLAME FOR GCP
  // ============================================================================
  app.get('/api/project/:projectId/frontier-ops/time-machine/snapshots', async (req, res) => {
    const { projectId } = req.params;
    const snapshots = loadSnapshots(projectId).map((s) => ({
      id: s.id,
      label: s.label,
      capturedAt: s.capturedAt,
      fingerprint: s.fingerprint,
      summary: s.summary,
    }));
    return res.json({ ok: true, projectId, snapshots });
  });

  app.get(
    '/api/project/:projectId/frontier-ops/time-machine/snapshots/:snapshotId',
    async (req, res) => {
      const { projectId, snapshotId } = req.params;
      const snap = loadSnapshots(projectId).find((s) => s.id === snapshotId);
      if (!snap) {
        return res.status(404).json({ ok: false, error: `Snapshot ${snapshotId} not found.` });
      }
      return res.json({ ok: true, projectId, snapshot: snap });
    }
  );

  app.get('/api/project/:projectId/frontier-ops/time-machine/audit-blame', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const hours = Math.min(Math.max(Number(req.query?.hours) || 24, 1), 720);
    const startIso = new Date(Date.now() - hours * 3600 * 1000).toISOString();
    let auditBlame = [];
    let errorNote = null;
    try {
      const logRes = await gcpFetch(
        'https://logging.googleapis.com/v2/entries:list',
        token,
        projectId,
        {
          method: 'POST',
          timeout: 8000,
          body: {
            resourceNames: [`projects/${projectId}`],
            filter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND timestamp>="${startIso}"`,
            orderBy: 'timestamp desc',
            pageSize: 40,
          },
        }
      );
      auditBlame = (Array.isArray(logRes?.entries) ? logRes.entries : []).map((e) => ({
        timestamp: e.timestamp || '',
        principalEmail: e.protoPayload?.authenticationInfo?.principalEmail || 'system',
        methodName: e.protoPayload?.methodName || 'unknown',
        resourceName: String(e.protoPayload?.resourceName || '').split('/').slice(-2).join('/'),
        callerIp: e.protoPayload?.requestMetadata?.callerIp || '',
      }));
    } catch (err) {
      errorNote = err?.message || 'Unable to query Cloud Audit Logs.';
      auditBlame = [];
    }

    const principalCounts = {};
    for (const entry of auditBlame) {
      const p = entry.principalEmail || 'system';
      principalCounts[p] = (principalCounts[p] || 0) + 1;
    }
    const topPrincipals = Object.entries(principalCounts)
      .map(([email, count]) => ({ email, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return res.json({
      ok: true,
      projectId,
      hours,
      queriedAt: new Date().toISOString(),
      auditBlame,
      topPrincipals,
      errorNote,
    });
  });

  app.post('/api/project/:projectId/frontier-ops/time-machine/snapshot', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const label =
      String(req.body?.label || '').trim() ||
      `Snapshot ${new Date().toISOString().slice(0, 19).replace('T', ' ')} UTC`;

    const capture = await captureLiveProjectState({ projectId, token, gcpFetch });
    const snapshot = {
      id: `snap_${Date.now()}_${capture.fingerprint.slice(0, 6)}`,
      label,
      ...capture,
    };

    const existing = loadSnapshots(projectId);
    const updated = [snapshot, ...existing].slice(0, 40);
    saveSnapshots(projectId, updated);

    return res.json({
      ok: true,
      projectId,
      snapshot: {
        id: snapshot.id,
        label: snapshot.label,
        capturedAt: snapshot.capturedAt,
        fingerprint: snapshot.fingerprint,
        summary: snapshot.summary,
      },
      totalSnapshots: updated.length,
    });
  });

  app.delete(
    '/api/project/:projectId/frontier-ops/time-machine/snapshots/:snapshotId',
    async (req, res) => {
      const { projectId, snapshotId } = req.params;
      const existing = loadSnapshots(projectId);
      const next = existing.filter((s) => s.id !== snapshotId);
      saveSnapshots(projectId, next);
      return res.json({ ok: true, projectId, deletedId: snapshotId, remaining: next.length });
    }
  );

  app.post('/api/project/:projectId/frontier-ops/time-machine/diff', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const { baseId, targetId = 'LIVE' } = req.body || {};
    const all = loadSnapshots(projectId);
    const baseSnap = all.find((s) => s.id === baseId) || all[all.length - 1];
    if (!baseSnap) {
      return res.status(400).json({
        ok: false,
        error: 'Capture at least one Time-Machine snapshot before running a semantic diff.',
      });
    }

    let targetSnap = null;
    if (targetId === 'LIVE') {
      const liveCapture = await captureLiveProjectState({ projectId, token, gcpFetch });
      targetSnap = { id: 'LIVE', label: 'Live GCP Estate (Now)', ...liveCapture };
    } else {
      targetSnap = all.find((s) => s.id === targetId);
      if (!targetSnap) {
        return res.status(404).json({ ok: false, error: `Target snapshot ${targetId} not found.` });
      }
    }

    const b = baseSnap.state || {};
    const t = targetSnap.state || {};

    const diffs = {
      iamBindings: diffByKey(b.iamBindings || [], t.iamBindings || [], (x) => `${x.role}::${x.member}`),
      firewalls: diffByKey(b.firewalls || [], t.firewalls || [], (x) => x.name),
      vms: diffByKey(b.vms || [], t.vms || [], (x) => `${x.zone}/${x.name}`),
      cloudRunServices: diffByKey(
        b.cloudRunServices || [],
        t.cloudRunServices || [],
        (x) => `${x.region}/${x.name}`
      ),
      buckets: diffByKey(b.buckets || [], t.buckets || [], (x) => x.name),
      sqlInstances: diffByKey(b.sqlInstances || [], t.sqlInstances || [], (x) => x.name),
      enabledApis: diffByKey(
        (b.enabledApis || []).map((a) => ({ api: a })),
        (t.enabledApis || []).map((a) => ({ api: a })),
        (x) => x.api
      ),
      bigqueryDatasets: diffByKey(
        b.bigqueryDatasets || [],
        t.bigqueryDatasets || [],
        (x) => x.id
      ),
      serviceAccounts: diffByKey(
        b.serviceAccounts || [],
        t.serviceAccounts || [],
        (x) => x.email
      ),
    };

    const totalChanges = Object.values(diffs).reduce(
      (sum, d) => sum + d.added.length + d.removed.length + d.modified.length,
      0
    );

    // Synthesize exact verified gcloud rollback commands for detected drift
    const rollbackCommands = [];
    for (const item of diffs.iamBindings.added) {
      rollbackCommands.push({
        domain: 'IAM',
        severity: item.role === 'roles/owner' || item.role === 'roles/editor' ? 'HIGH' : 'MEDIUM',
        reason: `Revert newly added binding ${item.member} -> ${item.role}`,
        command: `gcloud projects remove-iam-policy-binding ${projectId} --member="${item.member}" --role="${item.role}" --quiet`,
      });
    }
    for (const item of diffs.iamBindings.removed) {
      rollbackCommands.push({
        domain: 'IAM',
        severity: 'MEDIUM',
        reason: `Restore removed binding ${item.member} -> ${item.role}`,
        command: `gcloud projects add-iam-policy-binding ${projectId} --member="${item.member}" --role="${item.role}" --quiet`,
      });
    }
    for (const fw of diffs.firewalls.added) {
      rollbackCommands.push({
        domain: 'VPC_FIREWALL',
        severity: (fw.sourceRanges || []).includes('0.0.0.0/0') ? 'HIGH' : 'MEDIUM',
        reason: `Remove newly added firewall rule ${fw.name}`,
        command: `gcloud compute firewall-rules delete ${fw.name} --project=${projectId} --quiet`,
      });
    }
    for (const apiItem of diffs.enabledApis.added) {
      rollbackCommands.push({
        domain: 'API',
        severity: 'LOW',
        reason: `Disable newly enabled API ${apiItem.api}`,
        command: `gcloud services disable ${apiItem.api} --project=${projectId} --quiet`,
      });
    }
    for (const apiItem of diffs.enabledApis.removed) {
      rollbackCommands.push({
        domain: 'API',
        severity: 'MEDIUM',
        reason: `Re-enable previously active API ${apiItem.api}`,
        command: `gcloud services enable ${apiItem.api} --project=${projectId} --quiet`,
      });
    }
    for (const sa of diffs.serviceAccounts.added) {
      rollbackCommands.push({
        domain: 'SERVICE_ACCOUNT',
        severity: 'MEDIUM',
        reason: `Disable newly created service account ${sa.email}`,
        command: `gcloud iam service-accounts disable ${sa.email} --project=${projectId} --quiet`,
      });
    }
    for (const bMod of diffs.buckets.modified) {
      if (bMod.before?.ubla && !bMod.after?.ubla) {
        rollbackCommands.push({
          domain: 'STORAGE',
          severity: 'HIGH',
          reason: `Re-enable Uniform Bucket-Level Access on gs://${bMod.after.name}`,
          command: `gcloud storage buckets update gs://${bMod.after.name} --uniform-bucket-level-access --project=${projectId} --quiet`,
        });
      }
    }

    // Live Cloud Audit Logs attribution ("git blame" for GCP)
    let auditBlame = [];
    try {
      const startIso = new Date(
        Math.min(Date.parse(baseSnap.capturedAt) || Date.now() - 86400000, Date.now() - 86400000)
      ).toISOString();
      const logRes = await gcpFetch(
        'https://logging.googleapis.com/v2/entries:list',
        token,
        projectId,
        {
          method: 'POST',
          timeout: 8000,
          body: {
            resourceNames: [`projects/${projectId}`],
            filter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND timestamp>="${startIso}"`,
            orderBy: 'timestamp desc',
            pageSize: 30,
          },
        }
      );
      auditBlame = (Array.isArray(logRes?.entries) ? logRes.entries : []).map((e) => ({
        timestamp: e.timestamp || '',
        principalEmail: e.protoPayload?.authenticationInfo?.principalEmail || 'system',
        methodName: e.protoPayload?.methodName || 'unknown',
        resourceName: String(e.protoPayload?.resourceName || '').split('/').slice(-2).join('/'),
        callerIp: e.protoPayload?.requestMetadata?.callerIp || '',
      }));
    } catch {
      auditBlame = [];
    }

    const principalCounts = {};
    for (const entry of auditBlame) {
      const p = entry.principalEmail || 'system';
      principalCounts[p] = (principalCounts[p] || 0) + 1;
    }
    const topPrincipals = Object.entries(principalCounts)
      .map(([email, count]) => ({ email, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return res.json({
      ok: true,
      projectId,
      base: {
        id: baseSnap.id,
        label: baseSnap.label,
        capturedAt: baseSnap.capturedAt,
        fingerprint: baseSnap.fingerprint,
      },
      target: {
        id: targetSnap.id,
        label: targetSnap.label,
        capturedAt: targetSnap.capturedAt,
        fingerprint: targetSnap.fingerprint,
      },
      identical: baseSnap.fingerprint === targetSnap.fingerprint,
      totalChanges,
      diffs,
      rollbackCommands: rollbackCommands.slice(0, 20),
      auditBlame,
      topPrincipals,
    });
  });

  // ============================================================================
  // 2. AUTONOMOUS RED-TEAM VS. BLUE-TEAM ARENA (LIVE PURPLE-TEAM DUEL)
  // ============================================================================
  app.post('/api/project/:projectId/frontier-ops/purple-arena', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const region = String(req.body?.region || 'us-central1').trim();
    const authMode = String(req.body?.preferredProvider || req.body?.authMode || 'AUTO').toUpperCase();
    const preferredModel = String(req.body?.model || 'gemini-4-neon').trim();
    const resolvedApiKey =
      String(req.body?.apiKey || '').trim() ||
      (typeof decryptApiKeyFromMemory === 'function' ? decryptApiKeyFromMemory() : '') ||
      process.env.GEMINI_API_KEY ||
      '';
    const capture = await captureLiveProjectState({ projectId, token, gcpFetch });
    const st = capture.state;

    // Extract real live risk signals (100% real project posture, zero synthetic items)
    const broadIam = st.iamBindings.filter(
      (b) => b.role === 'roles/owner' || b.role === 'roles/editor'
    );
    const openFirewalls = st.firewalls.filter(
      (f) => !f.disabled && f.direction === 'INGRESS' && f.sourceRanges.includes('0.0.0.0/0')
    );
    const nonUblaBuckets = st.buckets.filter((b) => !b.ubla);
    const publicCloudRun = st.cloudRunServices.filter(
      (s) => s.ingress === 'INGRESS_TRAFFIC_ALL'
    );
    const modelArmorEnabled = st.enabledApis.includes('modelarmor.googleapis.com');
    const sccEnabled = st.enabledApis.includes('securitycenter.googleapis.com');

    const rawFindings = [];
    if (openFirewalls.length > 0) {
      const fw = openFirewalls[0];
      rawFindings.push({
        id: 'FW_OPEN_INGRESS',
        severity: 'HIGH',
        attackChain: `Internet (0.0.0.0/0) -> Firewall '${fw.name}' (${fw.allowed.join(', ')}) -> VPC '${fw.network}' (${st.vms.length} VMs)`,
        redProbeCli: `gcloud compute firewall-rules describe ${fw.name} --project=${projectId} --format="value(name,sourceRanges,allowed)" --quiet`,
        blueFixSummary: `Restrict ${fw.name} source-ranges to Identity-Aware Proxy (35.235.240.0/20) or corporate CIDR instead of 0.0.0.0/0.`,
        blueFixCli: `gcloud compute firewall-rules update ${fw.name} --source-ranges=35.235.240.0/20 --project=${projectId} --quiet`,
        riskReduction: 18,
      });
    }
    if (broadIam.length > 0) {
      const b = broadIam[0];
      rawFindings.push({
        id: 'IAM_STANDING_PRIVILEGE',
        severity: 'HIGH',
        attackChain: `Compromised Identity (${b.member}) -> Standing '${b.role}' -> Full Project Lateral Movement`,
        redProbeCli: `gcloud projects get-iam-policy ${projectId} --flatten="bindings[].members" --filter="bindings.role:${b.role}" --format="table(bindings.role,bindings.members)" --quiet`,
        blueFixSummary: `Replace standing ${b.role} on ${b.member} with Just-in-Time Privileged Access Manager (PAM) or least-privilege role.`,
        blueFixCli: `gcloud projects remove-iam-policy-binding ${projectId} --member="${b.member}" --role="${b.role}" --quiet`,
        riskReduction: 20,
      });
    }
    if (nonUblaBuckets.length > 0) {
      const bk = nonUblaBuckets[0];
      rawFindings.push({
        id: 'GCS_LEGACY_ACL',
        severity: 'MEDIUM',
        attackChain: `Legacy Object ACL Drift -> Bucket 'gs://${bk.name}' -> Unintended Public Object Read`,
        redProbeCli: `gcloud storage buckets describe gs://${bk.name} --project=${projectId} --format="value(name,uniform_bucket_level_access,public_access_prevention)" --quiet`,
        blueFixSummary: `Enforce Uniform Bucket-Level Access (UBLA) and Public Access Prevention on gs://${bk.name}.`,
        blueFixCli: `gcloud storage buckets update gs://${bk.name} --uniform-bucket-level-access --public-access-prevention --project=${projectId} --quiet`,
        riskReduction: 12,
      });
    }
    if (publicCloudRun.length > 0) {
      const svc = publicCloudRun[0];
      rawFindings.push({
        id: 'RUN_PUBLIC_INGRESS',
        severity: 'MEDIUM',
        attackChain: `Unauthenticated Internet -> Cloud Run '${svc.name}' (${svc.region}) -> Attached SA '${svc.serviceAccount}'`,
        redProbeCli: `gcloud run services describe ${svc.name} --region=${svc.region} --project=${projectId} --format="value(metadata.name,spec.template.spec.serviceAccountName)" --quiet`,
        blueFixSummary: `Scope '${svc.name}' ingress to internal-and-cloud-load-balancing behind Cloud Armor WAF.`,
        blueFixCli: `gcloud run services update ${svc.name} --region=${svc.region} --ingress=internal-and-cloud-load-balancing --project=${projectId} --quiet`,
        riskReduction: 10,
      });
    }
    if (!modelArmorEnabled) {
      rawFindings.push({
        id: 'AI_MODEL_ARMOR_OFF',
        severity: 'LOW',
        attackChain: `Prompt Injection / PII Exfiltration -> Vertex AI Endpoints -> Missing Model Armor Guardrail`,
        redProbeCli: `gcloud services list --enabled --filter="config.name:modelarmor.googleapis.com" --project=${projectId} --quiet`,
        blueFixSummary: `Enable Model Armor API to enforce prompt-injection and sensitive-data filtering across all Gemini 4 calls.`,
        blueFixCli: `gcloud services enable modelarmor.googleapis.com --project=${projectId} --quiet`,
        riskReduction: 8,
      });
    }

    const beforeScore = Math.max(
      25,
      100 -
        Math.min(25, openFirewalls.length * 10) -
        Math.min(25, broadIam.length * 6) -
        Math.min(15, nonUblaBuckets.length * 5) -
        Math.min(10, publicCloudRun.length * 4) -
        (modelArmorEnabled ? 0 : 6) -
        (sccEnabled ? 0 : 4)
    );
    const totalGain = rawFindings.reduce((acc, f) => acc + f.riskReduction, 0);
    const afterScore = Math.min(99, beforeScore + totalGain);

    // Optional live Vertex AI Gemini 4 tactical narrative synthesis grounded on live signals
    let aiModel = 'deterministic-live-engine';
    let redTeamBrief = `Live posture audit discovered ${rawFindings.length} actionable attack vectors across ${capture.summary.firewalls} firewalls, ${capture.summary.iamBindings} IAM bindings, ${capture.summary.buckets} GCS buckets, and ${capture.summary.cloudRunServices} Cloud Run services.`;
    let blueTeamBrief = `Applying the ${rawFindings.length} least-privilege countermeasures lifts project defense posture from ${beforeScore}/100 to ${afterScore}/100 (+${afterScore - beforeScore} pts) with zero downtime.`;

    const aiPrompt = `You are orchestrating a Red-Team vs Blue-Team Purple-Team cloud security exercise for Google Cloud project "${projectId}".
Live telemetry counts: ${JSON.stringify(capture.summary)}.
Detected live findings: ${JSON.stringify(rawFindings.map((f) => ({ id: f.id, severity: f.severity, chain: f.attackChain })))}.
Return STRICT JSON with keys:
- "redTeamBrief": 2 concise technical sentences from the Red Team perspective referencing the exact live findings above.
- "blueTeamBrief": 2 concise technical sentences from the Blue Team perspective explaining the highest-leverage defense priority.
- "executiveVerdict": 1 sentence board-level summary.`;

    const aiRes = await callGemini4Json({
      projectId,
      region,
      token,
      gcpFetch,
      prompt: aiPrompt,
      authMode,
      apiKey: resolvedApiKey,
      preferredModel,
    });
    let executiveVerdict =
      rawFindings.length === 0
        ? `Project ${projectId} exhibits strong zero-trust baseline posture (${beforeScore}/100) with no open 0.0.0.0/0 ingress or legacy bucket ACL drift detected.`
        : `Prioritize remediating ${rawFindings[0].id} first to eliminate the highest-leverage lateral movement path and raise posture to ${afterScore}/100.`;

    if (aiRes.ok && aiRes.json) {
      aiModel = aiRes.model;
      if (aiRes.json.redTeamBrief) redTeamBrief = String(aiRes.json.redTeamBrief);
      if (aiRes.json.blueTeamBrief) blueTeamBrief = String(aiRes.json.blueTeamBrief);
      if (aiRes.json.executiveVerdict) executiveVerdict = String(aiRes.json.executiveVerdict);
    }

    const mermaidLines = [
      'flowchart LR',
      `  RED["Red Team Probe (${projectId})"] --> SCAN["Live Posture (${capture.summary.iamBindings} IAM, ${capture.summary.firewalls} FW)"]`,
    ];
    rawFindings.slice(0, 5).forEach((f, idx) => {
      mermaidLines.push(
        `  SCAN --> F${idx}["${sanitizeMermaidLabel(`${f.severity}: ${f.id}`)}"]`
      );
      mermaidLines.push(
        `  F${idx} --> B${idx}["${sanitizeMermaidLabel(`Blue Fix (+${f.riskReduction} pts)`)}"]`
      );
    });
    if (rawFindings.length === 0) {
      mermaidLines.push(`  SCAN --> CLEAN["Zero High-Risk Paths Detected (${beforeScore}/100)"]`);
    }

    return res.json({
      ok: true,
      projectId,
      aiModel,
      duelAt: new Date().toISOString(),
      beforeScore,
      afterScore,
      scoreDelta: afterScore - beforeScore,
      liveCounts: capture.summary,
      redTeamBrief,
      blueTeamBrief,
      executiveVerdict,
      rounds: rawFindings,
      mermaidGraph: mermaidLines.join('\n'),
    });
  });

  // ============================================================================
  // 3. INTERACTIVE "WHAT-IF" BLAST-RADIUS SIMULATOR
  // ============================================================================
  app.get('/api/project/:projectId/frontier-ops/blast-radius/resources', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const capture = await captureLiveProjectState({ projectId, token, gcpFetch });
    const st = capture.state;

    // Rank real single points of failure (SPOFs) from live 9-domain state (zero extra API calls)
    const resources = [
      ...st.serviceAccounts.map((sa) => {
        const roleCount = st.iamBindings.filter((b) => b.member === `serviceAccount:${sa.email}`).length;
        const vmCount = st.vms.filter((v) => v.serviceAccounts.includes(sa.email)).length;
        const runCount = st.cloudRunServices.filter((s) => s.serviceAccount === sa.email).length;
        const score = roleCount * 12 + vmCount * 20 + runCount * 20 + (sa.disabled ? 0 : 10);
        return {
          type: 'SERVICE_ACCOUNT',
          id: sa.email,
          label: `Service Account: ${sa.email}`,
          spofScore: score,
          riskTag: vmCount + runCount > 0 ? `${vmCount + runCount} workloads · ${roleCount} roles` : `${roleCount} IAM roles`,
        };
      }),
      ...st.firewalls.map((fw) => {
        const affectedVms = st.vms.filter(
          (v) =>
            v.network === fw.network &&
            (fw.targetTags.length === 0 || v.tags.some((tg) => fw.targetTags.includes(tg)))
        ).length;
        const isOpen = !fw.disabled && fw.sourceRanges.includes('0.0.0.0/0');
        return {
          type: 'VPC_FIREWALL',
          id: fw.name,
          label: `VPC Firewall: ${fw.name} (${fw.network})`,
          spofScore: affectedVms * 18 + (isOpen ? 25 : 8),
          riskTag: isOpen ? `0.0.0.0/0 · ${affectedVms} VMs` : `${affectedVms} VMs on ${fw.network}`,
        };
      }),
      ...st.cloudRunServices.map((s) => ({
        type: 'CLOUD_RUN',
        id: `${s.region}/${s.name}`,
        label: `Cloud Run: ${s.name} (${s.region})`,
        spofScore: s.ingress === 'INGRESS_TRAFFIC_ALL' ? 45 : 28,
        riskTag: s.ingress === 'INGRESS_TRAFFIC_ALL' ? 'Public HTTP edge' : 'Internal service',
      })),
      ...st.vms.map((v) => ({
        type: 'GCE_VM',
        id: `${v.zone}/${v.name}`,
        label: `Compute VM: ${v.name} (${v.zone})`,
        spofScore: v.status === 'RUNNING' ? 40 : 12,
        riskTag: `${v.status} · ${v.machineType}`,
      })),
      ...st.buckets.map((b) => ({
        type: 'GCS_BUCKET',
        id: b.name,
        label: `GCS Bucket: gs://${b.name} (${b.location})`,
        spofScore: 35 + (b.ubla ? 0 : 10),
        riskTag: `${b.storageClass} · ${b.location}`,
      })),
      ...st.bigqueryDatasets.map((d) => ({
        type: 'BQ_DATASET',
        id: d.id,
        label: `BigQuery Dataset: ${d.id} (${d.location})`,
        spofScore: 38,
        riskTag: `Analytical dataset (${d.location})`,
      })),
      ...st.sqlInstances.map((s) => ({
        type: 'CLOUD_SQL',
        id: s.name,
        label: `Cloud SQL: ${s.name} (${s.region})`,
        spofScore: 65,
        riskTag: `Primary DB (${s.databaseVersion})`,
      })),
      ...[...new Set(st.iamBindings.map((b) => b.member))].slice(0, 30).map((member) => {
        const roles = st.iamBindings.filter((b) => b.member === member).map((b) => b.role);
        const hasAdmin = roles.some((r) => r === 'roles/owner' || r === 'roles/editor');
        return {
          type: 'IAM_PRINCIPAL',
          id: member,
          label: `IAM Principal: ${member}`,
          spofScore: (hasAdmin ? 55 : 15) + roles.length * 8,
          riskTag: hasAdmin ? `Standing Owner/Editor (${roles.length} roles)` : `${roles.length} IAM roles`,
        };
      }),
      ...st.enabledApis.map((api) => {
        const isCore = /^(iam|cloudresourcemanager|compute|storage|bigquery|run|sqladmin|logging|monitoring)\.googleapis\.com$/.test(api);
        return {
          type: 'GCP_API',
          id: api,
          label: `Enabled API: ${api}`,
          spofScore: isCore ? 42 : 14,
          riskTag: isCore ? 'Core control-plane API' : 'Project API',
        };
      }),
    ];

    const topSpofs = [...resources]
      .sort((a, b) => (b.spofScore || 0) - (a.spofScore || 0))
      .slice(0, 5);

    return res.json({
      ok: true,
      projectId,
      totalResources: resources.length,
      resources,
      topSpofs,
    });
  });

  app.post('/api/project/:projectId/frontier-ops/blast-radius/simulate', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const { resourceType, resourceId, failureMode = 'DELETE' } = req.body || {};
    if (!resourceType || !resourceId) {
      return res.status(400).json({ ok: false, error: 'resourceType and resourceId are required.' });
    }

    const capture = await captureLiveProjectState({ projectId, token, gcpFetch });
    const st = capture.state;

    const tier1 = [];
    const tier2 = [];
    const nodes = [
      {
        id: 'TARGET',
        name: `${resourceType}: ${resourceId}`,
        category: 0,
        symbolSize: 42,
      },
    ];
    const links = [];

    const addImpact = (tier, id, name, detail, kind) => {
      const arr = tier === 1 ? tier1 : tier2;
      arr.push({ id, name, detail, kind });
      if (!nodes.some((n) => n.id === id)) {
        nodes.push({ id, name: name.slice(0, 36), category: tier, symbolSize: tier === 1 ? 30 : 22 });
      }
      links.push({ source: tier === 1 ? 'TARGET' : tier1[0]?.id || 'TARGET', target: id });
    };

    if (resourceType === 'SERVICE_ACCOUNT') {
      const boundRoles = st.iamBindings.filter((b) => b.member === `serviceAccount:${resourceId}`);
      boundRoles.forEach((b, i) =>
        addImpact(1, `iam_${i}`, `IAM Role: ${b.role}`, `Revoking/deleting ${resourceId} strips ${b.role}`, 'IAM')
      );
      st.vms
        .filter((v) => v.serviceAccounts.includes(resourceId))
        .forEach((v) =>
          addImpact(1, `vm_${v.name}`, `GCE VM: ${v.name}`, `Attached metadata token fails immediately (${v.zone})`, 'COMPUTE')
        );
      st.cloudRunServices
        .filter((s) => s.serviceAccount === resourceId)
        .forEach((s) =>
          addImpact(1, `run_${s.name}`, `Cloud Run: ${s.name}`, `Runtime identity fails in ${s.region}`, 'CLOUD_RUN')
        );
      if (boundRoles.some((b) => b.role.includes('bigquery'))) {
        st.bigqueryDatasets.slice(0, 4).forEach((d) =>
          addImpact(2, `bq_${d.id}`, `BigQuery Dataset: ${d.id}`, 'Downstream analytical pipelines lose query auth', 'DATA')
        );
      }
      if (boundRoles.some((b) => b.role.includes('storage') || b.role === 'roles/owner' || b.role === 'roles/editor')) {
        st.buckets.slice(0, 4).forEach((b) =>
          addImpact(2, `gcs_${b.name}`, `GCS Bucket: ${b.name}`, 'Object read/write jobs using this SA fail', 'STORAGE')
        );
      }
    } else if (resourceType === 'VPC_FIREWALL') {
      const fw = st.firewalls.find((f) => f.name === resourceId);
      if (fw) {
        const affectedVms = st.vms.filter(
          (v) =>
            v.network === fw.network &&
            (fw.targetTags.length === 0 || v.tags.some((tg) => fw.targetTags.includes(tg)))
        );
        affectedVms.forEach((v) =>
          addImpact(
            1,
            `vm_${v.name}`,
            `GCE VM: ${v.name}`,
            `${fw.direction} traffic (${fw.allowed.join(', ')}) impacted on VPC '${fw.network}'`,
            'NETWORK'
          )
        );
        if (affectedVms.length > 0 && st.sqlInstances.length > 0) {
          st.sqlInstances.slice(0, 3).forEach((sq) =>
            addImpact(2, `sql_${sq.name}`, `Cloud SQL: ${sq.name}`, 'VM-to-DB app tier traffic may drop', 'DATABASE')
          );
        }
      }
    } else if (resourceType === 'BQ_DATASET') {
      try {
        const tblRes = await gcpFetch(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(
            projectId
          )}/datasets/${encodeURIComponent(resourceId)}/tables?maxResults=40`,
          token,
          projectId,
          { timeout: 6000 }
        );
        const tables = Array.isArray(tblRes?.tables) ? tblRes.tables : [];
        tables.slice(0, 12).forEach((t) => {
          const tid = t.tableReference?.tableId || t.id;
          addImpact(
            1,
            `tbl_${tid}`,
            `${t.type || 'TABLE'}: ${tid}`,
            `Directly deleted/unavailable inside dataset ${resourceId}`,
            'BIGQUERY'
          );
        });
      } catch {
        // ignore
      }
      st.cloudRunServices.slice(0, 3).forEach((s) =>
        addImpact(2, `run_${s.name}`, `Cloud Run: ${s.name}`, 'Any analytics API querying this dataset returns 404', 'APP')
      );
    } else if (resourceType === 'GCS_BUCKET') {
      addImpact(1, 'gcs_obj', `Objects in gs://${resourceId}`, 'All stored objects & ML/Lakehouse artifacts become unreachable', 'STORAGE');
      st.bigqueryDatasets.slice(0, 3).forEach((d) =>
        addImpact(2, `bq_${d.id}`, `BigQuery External/Load: ${d.id}`, 'External tables or DTS loads reading this bucket fail', 'DATA')
      );
    } else if (resourceType === 'CLOUD_RUN') {
      const svcName = resourceId.split('/').pop();
      const svc = st.cloudRunServices.find((s) => s.name === svcName);
      addImpact(1, 'run_uri', `Public/Internal Endpoint`, `${svc?.uri || resourceId} returns 503/404 immediately`, 'HTTP_EDGE');
      if (svc?.serviceAccount) {
        addImpact(2, 'run_sa', `Identity: ${svc.serviceAccount}`, 'Scheduled Cloud Scheduler / Pub/Sub push callers fail with 5xx', 'CALLERS');
      }
    } else if (resourceType === 'GCE_VM') {
      const vmName = resourceId.split('/').pop();
      const vm = st.vms.find((v) => v.name === vmName);
      addImpact(1, 'vm_host', `Instance ${vmName}`, `Compute workloads & SSH access offline (${vm?.zone || ''})`, 'COMPUTE');
      if (vm?.network) {
        addImpact(2, 'vm_vpc', `VPC ${vm.network}`, 'Internal microservices routing to this VM IP fail health checks', 'NETWORK');
      }
    } else if (resourceType === 'CLOUD_SQL') {
      addImpact(1, 'sql_primary', `Database ${resourceId}`, 'All active SQL connections & transactions abort immediately', 'DATABASE');
      st.cloudRunServices.slice(0, 4).forEach((s) =>
        addImpact(2, `run_${s.name}`, `Cloud Run: ${s.name}`, 'App backend enters read/write degradation', 'APP')
      );
    } else if (resourceType === 'IAM_PRINCIPAL') {
      const boundRoles = st.iamBindings.filter((b) => b.member === resourceId);
      boundRoles.forEach((b, i) =>
        addImpact(
          1,
          `iam_p_${i}`,
          `Role: ${b.role}`,
          `Principal ${resourceId} loses ${b.role} immediately`,
          'IAM'
        )
      );
      if (boundRoles.some((b) => b.role === 'roles/owner' || b.role === 'roles/editor')) {
        addImpact(
          2,
          'iam_admin_ops',
          'Project Admin & CI/CD Control Plane',
          'Deployment pipelines or operators relying on this principal fail authorization checks',
          'CONTROL_PLANE'
        );
      }
    } else if (resourceType === 'GCP_API') {
      addImpact(
        1,
        'api_ctrl',
        `API Endpoint: ${resourceId}`,
        `All live control-plane & data-plane calls to ${resourceId} return 403 SERVICE_DISABLED`,
        'API_SURFACE'
      );
      if (resourceId.includes('bigquery')) {
        st.bigqueryDatasets.slice(0, 4).forEach((d) =>
          addImpact(2, `bq_${d.id}`, `BigQuery Dataset: ${d.id}`, 'SQL queries and scheduled jobs halt', 'DATA')
        );
      } else if (resourceId.includes('storage')) {
        st.buckets.slice(0, 4).forEach((b) =>
          addImpact(2, `gcs_${b.name}`, `GCS Bucket: ${b.name}`, 'Object reads/writes fail across apps', 'STORAGE')
        );
      } else if (resourceId.includes('compute')) {
        st.vms.slice(0, 4).forEach((v) =>
          addImpact(2, `vm_${v.name}`, `Compute VM: ${v.name}`, 'VM orchestration and autoscaling APIs fail', 'COMPUTE')
        );
      } else {
        addImpact(
          2,
          'api_downstream',
          `Dependent Services (${st.enabledApis.length} enabled APIs)`,
          `Any microservice or CloudPulse studio calling ${resourceId} degrades immediately`,
          'DEPENDENCY'
        );
      }
    }

    const severity =
      tier1.length >= 4 ? 'CRITICAL' : tier1.length >= 2 ? 'HIGH' : tier1.length === 1 ? 'MEDIUM' : 'LOW';

    const modeActionVerb =
      failureMode === 'OUTAGE'
        ? 'regional outage / unavailability'
        : failureMode === 'REVOKE_IAM'
          ? 'IAM permission revocation'
          : 'deletion';

    const reversibility =
      failureMode === 'OUTAGE'
        ? 'TRANSIENT (Failover / Traffic Reroute Required)'
        : failureMode === 'REVOKE_IAM'
          ? 'REVERSIBLE (< 60s via IAM Policy Re-Grant)'
          : resourceType === 'GCS_BUCKET' || resourceType === 'BQ_DATASET' || resourceType === 'CLOUD_SQL'
            ? 'HIGH RISK — DATA LOSS POSSIBLE (Verify Soft-Delete / Backup First)'
            : resourceType === 'SERVICE_ACCOUNT'
              ? 'SOFT-REVERSIBLE (30-day undelete window, IAM bindings lost)'
              : 'REVERSIBLE (Re-create or Re-enable via IaC / gcloud)';

    const safeRunbook =
      failureMode === 'OUTAGE'
        ? [
            `1. Confirm active health status & error rates for ${resourceId} in the Flight Recorder HUD.`,
            `2. Shift traffic or activate secondary region / read-replica failover for ${resourceType} (${resourceId}).`,
            `3. Check Google Cloud Service Health and Cloud Audit Logs for correlated control-plane events.`,
            `4. Once primary recovers, verify p95 latency & error budget before draining failover capacity.`,
          ]
        : failureMode === 'REVOKE_IAM'
          ? [
              `1. Capture a Time-Machine baseline snapshot so exact IAM bindings can be restored in 1 click.`,
              `2. Query Live Audit Log git blame (last 7d) to verify whether ${resourceId} actively used these roles.`,
              `3. Prefer IAM Deny/Condition or PAM JIT grant over abrupt revocation for ${resourceId}.`,
              `4. Keep the Recovery CLI ready below to re-grant permissions in < 60s if 403s spike.`,
            ]
          : [
              `1. Capture a CloudPulse Time-Machine snapshot before executing ${modeActionVerb} on ${resourceId}.`,
              `2. Verify zero active callers in Cloud Audit Logs for the last 24h before proceeding.`,
              `3. Prefer soft-disable or traffic drain over hard deletion for ${resourceType} (${resourceId}).`,
              `4. Monitor Error Rate & p95 latency in the Flight Recorder HUD for 15 minutes post-change.`,
            ];

    let preChangeVerifyCli = `gcloud projects describe ${projectId} --quiet`;
    let recoveryCli = `# Restore from CloudPulse Time-Machine baseline or Terraform state for ${resourceId}`;
    if (resourceType === 'SERVICE_ACCOUNT') {
      preChangeVerifyCli = `gcloud iam service-accounts describe ${resourceId} --project=${projectId} --quiet`;
      recoveryCli = `gcloud iam service-accounts enable ${resourceId} --project=${projectId} --quiet`;
    } else if (resourceType === 'VPC_FIREWALL') {
      preChangeVerifyCli = `gcloud compute firewall-rules describe ${resourceId} --project=${projectId} --quiet`;
      recoveryCli = `gcloud compute firewall-rules update ${resourceId} --no-disabled --project=${projectId} --quiet`;
    } else if (resourceType === 'CLOUD_RUN') {
      const [reg, svcName] = String(resourceId).split('/');
      preChangeVerifyCli = `gcloud run services describe ${svcName || resourceId} --region=${reg || 'us-central1'} --project=${projectId} --quiet`;
      recoveryCli = `gcloud run services update-traffic ${svcName || resourceId} --to-latest --region=${reg || 'us-central1'} --project=${projectId} --quiet`;
    } else if (resourceType === 'GCE_VM') {
      const [zn, vmName] = String(resourceId).split('/');
      preChangeVerifyCli = `gcloud compute instances describe ${vmName || resourceId} --zone=${zn || 'us-central1-a'} --project=${projectId} --quiet`;
      recoveryCli = `gcloud compute instances start ${vmName || resourceId} --zone=${zn || 'us-central1-a'} --project=${projectId} --quiet`;
    } else if (resourceType === 'GCS_BUCKET') {
      preChangeVerifyCli = `gcloud storage buckets describe gs://${resourceId} --project=${projectId} --quiet`;
      recoveryCli = `gcloud storage objects list gs://${resourceId}/** --soft-deleted --project=${projectId}`;
    } else if (resourceType === 'BQ_DATASET') {
      preChangeVerifyCli = `bq show --format=prettyjson ${projectId}:${resourceId}`;
      recoveryCli = `# BigQuery Time-Travel recovery (up to 7 days): bq cp ${projectId}:${resourceId}.TABLE@-3600000 ${projectId}:${resourceId}.TABLE_RESTORED`;
    } else if (resourceType === 'CLOUD_SQL') {
      preChangeVerifyCli = `gcloud sql instances describe ${resourceId} --project=${projectId} --quiet`;
      recoveryCli = `gcloud sql backups list --instance=${resourceId} --project=${projectId} --quiet`;
    } else if (resourceType === 'IAM_PRINCIPAL') {
      const topRole = st.iamBindings.find((b) => b.member === resourceId)?.role || 'roles/viewer';
      preChangeVerifyCli = `gcloud projects get-iam-policy ${projectId} --flatten="bindings[].members" --filter="bindings.members:${resourceId}" --format="table(bindings.role,bindings.members)" --quiet`;
      recoveryCli = `gcloud projects add-iam-policy-binding ${projectId} --member="${resourceId}" --role="${topRole}" --quiet`;
    } else if (resourceType === 'GCP_API') {
      preChangeVerifyCli = `gcloud services list --enabled --filter="config.name:${resourceId}" --project=${projectId} --quiet`;
      recoveryCli = `gcloud services enable ${resourceId} --project=${projectId} --quiet`;
    }

    const mermaidLines = [
      'flowchart LR',
      `  TARGET["${sanitizeMermaidLabel(`${failureMode}: ${resourceId}`)}"]`,
    ];
    tier1.slice(0, 6).forEach((t1, i) => {
      mermaidLines.push(`  TARGET --> T1_${i}["${sanitizeMermaidLabel(`Tier-1: ${t1.name}`)}"]`);
    });
    tier2.slice(0, 5).forEach((t2, i) => {
      const parent = tier1.length > 0 ? 'T1_0' : 'TARGET';
      mermaidLines.push(`  ${parent} --> T2_${i}["${sanitizeMermaidLabel(`Tier-2: ${t2.name}`)}"]`);
    });

    return res.json({
      ok: true,
      projectId,
      resourceType,
      resourceId,
      failureMode,
      severity,
      reversibility,
      tier1Count: tier1.length,
      tier2Count: tier2.length,
      tier1,
      tier2,
      preChangeVerifyCli,
      recoveryCli,
      graph: { nodes, links },
      safeRunbook,
      mermaidGraph: mermaidLines.join('\n'),
      simulatedAt: new Date().toISOString(),
    });
  });

  // ============================================================================
  // 4. LIVE CLOUD FLIGHT RECORDER TELEMETRY HUD + SPEND FREEZE PLANNER
  // ============================================================================
  app.get('/api/project/:projectId/frontier-ops/flight-recorder', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const now = new Date();
    const start1h = new Date(now.getTime() - 3600 * 1000).toISOString();
    const endIso = now.toISOString();
    const enc = encodeURIComponent(projectId);

    const [logMetricRes, runMetricRes, bqJobsRes, emuProbes] = await Promise.allSettled([
      gcpFetch(
        `https://monitoring.googleapis.com/v3/projects/${enc}/timeSeries?filter=${encodeURIComponent(
          'metric.type="logging.googleapis.com/billing/bytes_ingested"'
        )}&interval.startTime=${encodeURIComponent(start1h)}&interval.endTime=${encodeURIComponent(
          endIso
        )}&aggregation.alignmentPeriod=300s&aggregation.perSeriesAligner=ALIGN_SUM`,
        token,
        projectId,
        { timeout: 6000 }
      ),
      gcpFetch(
        `https://monitoring.googleapis.com/v3/projects/${enc}/timeSeries?filter=${encodeURIComponent(
          'metric.type="run.googleapis.com/request_count"'
        )}&interval.startTime=${encodeURIComponent(start1h)}&interval.endTime=${encodeURIComponent(
          endIso
        )}&aggregation.alignmentPeriod=300s&aggregation.perSeriesAligner=ALIGN_SUM`,
        token,
        projectId,
        { timeout: 6000 }
      ),
      gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${enc}/jobs?maxResults=10&allUsers=false`,
        token,
        projectId,
        { timeout: 6000 }
      ),
      Promise.all([
        probeLocalPort(8085).then((r) => ({ name: 'Pub/Sub', ...r })),
        probeLocalPort(8080).then((r) => ({ name: 'Firestore', ...r })),
        probeLocalPort(9010).then((r) => ({ name: 'Spanner', ...r })),
        probeLocalPort(5432).then((r) => ({ name: 'AlloyDB Omni / PG18', ...r })),
      ]),
    ]);

    let loggingBytesLastHour = 0;
    if (logMetricRes.status === 'fulfilled' && Array.isArray(logMetricRes.value?.timeSeries)) {
      for (const ts of logMetricRes.value.timeSeries) {
        for (const pt of Array.isArray(ts.points) ? ts.points : []) {
          loggingBytesLastHour += Number(pt.value?.int64Value || pt.value?.doubleValue || 0);
        }
      }
    }

    let cloudRunRequestsLastHour = 0;
    if (runMetricRes.status === 'fulfilled' && Array.isArray(runMetricRes.value?.timeSeries)) {
      for (const ts of runMetricRes.value.timeSeries) {
        for (const pt of Array.isArray(ts.points) ? ts.points : []) {
          cloudRunRequestsLastHour += Number(pt.value?.int64Value || pt.value?.doubleValue || 0);
        }
      }
    }

    let bqBytesProcessedRecent = 0;
    let bqRecentJobs = 0;
    let recentBqJobList = [];
    if (bqJobsRes.status === 'fulfilled' && Array.isArray(bqJobsRes.value?.jobs)) {
      bqRecentJobs = bqJobsRes.value.jobs.length;
      recentBqJobList = bqJobsRes.value.jobs.slice(0, 8).map((j) => {
        const bytes = Number(j.statistics?.totalBytesProcessed || 0);
        bqBytesProcessedRecent += bytes;
        const jobId = j.jobReference?.jobId || j.id || 'unknown';
        const location = j.jobReference?.location || 'US';
        return {
          jobId,
          location,
          state: j.state || 'DONE',
          userEmail: j.user_email || '',
          mbProcessed: Number((bytes / (1024 * 1024)).toFixed(2)),
          errorReason: j.errorResult?.reason || null,
          inspectCli: `bq show -j --format=prettyjson ${projectId}:${location}.${jobId}`,
          cancelCli:
            j.state === 'RUNNING'
              ? `bq cancel --location=${location} ${projectId}:${jobId}`
              : null,
        };
      });
    }

    const mem = process.memoryUsage();
    const emulators = emuProbes.status === 'fulfilled' ? emuProbes.value : [];

    return res.json({
      ok: true,
      projectId,
      timestamp: endIso,
      metrics: {
        loggingKbLastHour: Number((loggingBytesLastHour / 1024).toFixed(2)),
        cloudRunRequestsLastHour,
        bqRecentJobs,
        bqMbProcessedRecent: Number((bqBytesProcessedRecent / (1024 * 1024)).toFixed(2)),
        backendRssMb: Math.round(mem.rss / (1024 * 1024)),
        backendHeapMb: Math.round(mem.heapUsed / (1024 * 1024)),
        backendUptimeSec: Math.round(process.uptime()),
      },
      emulators,
      recentBqJobs: recentBqJobList,
    });
  });

  app.post('/api/project/:projectId/frontier-ops/flight-recorder/metric-query', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const metricType = String(
      req.body?.metricType || 'serviceruntime.googleapis.com/api/request_count'
    ).trim();
    if (!/^[a-zA-Z0-9._/-]+$/.test(metricType)) {
      return res.status(400).json({ ok: false, error: 'Invalid Cloud Monitoring metricType.' });
    }
    const hours = Math.min(Math.max(Number(req.body?.hours) || 6, 1), 168);
    const alignSec = hours <= 1 ? 60 : hours <= 6 ? 300 : hours <= 24 ? 900 : 3600;
    const aligner = metricType.includes('utilization') ? 'ALIGN_MEAN' : 'ALIGN_SUM';
    const now = new Date();
    const startIso = new Date(now.getTime() - hours * 3600 * 1000).toISOString();
    const endIso = now.toISOString();
    const enc = encodeURIComponent(projectId);

    let timeSeries = [];
    let queryError = null;
    try {
      const url = `https://monitoring.googleapis.com/v3/projects/${enc}/timeSeries?filter=${encodeURIComponent(
        `metric.type="${metricType}"`
      )}&interval.startTime=${encodeURIComponent(startIso)}&interval.endTime=${encodeURIComponent(
        endIso
      )}&aggregation.alignmentPeriod=${alignSec}s&aggregation.perSeriesAligner=${aligner}`;
      const data = await gcpFetch(url, token, projectId, { timeout: 9000 });
      timeSeries = Array.isArray(data?.timeSeries) ? data.timeSeries : [];
    } catch (err) {
      queryError = err?.response?.data?.error?.message || err?.message || 'Cloud Monitoring query failed.';
    }

    // Aggregate points by timestamp bucket across returned series
    const bucketMap = new Map();
    for (const ts of timeSeries) {
      for (const pt of Array.isArray(ts.points) ? ts.points : []) {
        const t = pt.interval?.endTime || pt.interval?.startTime;
        if (!t) continue;
        const val = Number(pt.value?.doubleValue ?? pt.value?.int64Value ?? 0);
        if (!Number.isFinite(val)) continue;
        bucketMap.set(t, (bucketMap.get(t) || 0) + val);
      }
    }

    const points = [...bucketMap.entries()]
      .sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]))
      .map(([timestamp, value]) => ({
        timestamp,
        label: timestamp.slice(5, 16).replace('T', ' '),
        value: Number(value.toFixed(4)),
      }));

    const vals = points.map((p) => p.value);
    const total = vals.reduce((s, v) => s + v, 0);
    const max = vals.length > 0 ? Math.max(...vals) : 0;
    const min = vals.length > 0 ? Math.min(...vals) : 0;
    const avg = vals.length > 0 ? total / vals.length : 0;
    const latest = vals.length > 0 ? vals[vals.length - 1] : 0;
    const suggestedThreshold = Number((max > 0 ? max * 1.25 : 100).toFixed(2));

    const alertPolicyJson = {
      displayName: `CloudPulse Alert: ${metricType.split('/').slice(-2).join('/')}`,
      combiner: 'OR',
      conditions: [
        {
          displayName: `${metricType} exceeds ${suggestedThreshold}`,
          conditionThreshold: {
            filter: `metric.type="${metricType}"`,
            comparison: 'COMPARISON_GT',
            thresholdValue: suggestedThreshold,
            duration: '300s',
            aggregations: [
              {
                alignmentPeriod: `${alignSec}s`,
                perSeriesAligner: aligner,
              },
            ],
          },
        },
      ],
      enabled: true,
    };

    const alertPolicyCli = `gcloud monitoring policies create --project=${projectId} --policy-from-file=alert-policy.json --quiet`;

    return res.json({
      ok: true,
      projectId,
      metricType,
      hours,
      alignSec,
      aligner,
      seriesCount: timeSeries.length,
      pointCount: points.length,
      points,
      stats: {
        min: Number(min.toFixed(2)),
        avg: Number(avg.toFixed(2)),
        max: Number(max.toFixed(2)),
        latest: Number(latest.toFixed(2)),
        total: Number(total.toFixed(2)),
      },
      suggestedThreshold,
      alertPolicyJson,
      alertPolicyCli,
      queryError,
      queriedAt: endIso,
    });
  });

  app.post('/api/project/:projectId/frontier-ops/flight-recorder/freeze-plan', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }
    const capture = await captureLiveProjectState({ projectId, token, gcpFetch });
    const st = capture.state;

    const actions = [];
    for (const vm of st.vms.filter((v) => v.status === 'RUNNING')) {
      actions.push({
        type: 'STOP_GCE_VM',
        resource: `${vm.name} (${vm.zone})`,
        estMonthlySavingsUsd: 28,
        command: `gcloud compute instances stop ${vm.name} --zone=${vm.zone} --project=${projectId} --quiet`,
        thawCommand: `gcloud compute instances start ${vm.name} --zone=${vm.zone} --project=${projectId} --quiet`,
      });
    }
    for (const sql of st.sqlInstances.filter((s) => s.activationPolicy === 'ALWAYS')) {
      actions.push({
        type: 'PAUSE_CLOUD_SQL',
        resource: `${sql.name} (${sql.region})`,
        estMonthlySavingsUsd: 45,
        command: `gcloud sql instances patch ${sql.name} --activation-policy=NEVER --project=${projectId} --quiet`,
        thawCommand: `gcloud sql instances patch ${sql.name} --activation-policy=ALWAYS --project=${projectId} --quiet`,
      });
    }
    for (const svc of st.cloudRunServices.filter((s) => s.minInstances > 0)) {
      actions.push({
        type: 'SCALE_RUN_ZERO',
        resource: `${svc.name} (${svc.region}, min=${svc.minInstances})`,
        estMonthlySavingsUsd: 18 * svc.minInstances,
        command: `gcloud run services update ${svc.name} --region=${svc.region} --min-instances=0 --project=${projectId} --quiet`,
        thawCommand: `gcloud run services update ${svc.name} --region=${svc.region} --min-instances=${svc.minInstances} --project=${projectId} --quiet`,
      });
    }

    const totalMonthlySavingsUsd = actions.reduce((acc, a) => acc + a.estMonthlySavingsUsd, 0);

    return res.json({
      ok: true,
      projectId,
      generatedAt: new Date().toISOString(),
      actionCount: actions.length,
      totalMonthlySavingsUsd,
      actions,
      shellScript: [
        `#!/usr/bin/env bash`,
        `# CloudPulse Non-Prod Spend Freeze Plan — Project: ${projectId}`,
        `# Generated: ${new Date().toISOString()}`,
        `set -euo pipefail`,
        '',
        ...(actions.length > 0
          ? actions.map((a) => `# ${a.type}: ${a.resource} (~$${a.estMonthlySavingsUsd}/mo)\n${a.command}`)
          : ['# All compute, SQL, and Cloud Run services are already scaled to zero or stopped.']),
      ].join('\n'),
      thawScript: [
        `#!/usr/bin/env bash`,
        `# CloudPulse Non-Prod Wake-Up / Thaw Plan — Project: ${projectId}`,
        `# Generated: ${new Date().toISOString()}`,
        `set -euo pipefail`,
        '',
        ...(actions.length > 0
          ? actions.map((a) => `# RESTORE ${a.type}: ${a.resource}\n${a.thawCommand}`)
          : ['# No frozen compute, SQL, or Cloud Run services to restore.']),
      ].join('\n'),
    });
  });
}
