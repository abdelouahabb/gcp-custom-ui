import {
  parseTerraformStateV4,
  parseTerraformLock,
  normalizeLiveGcpResources,
  computeClickOpsDrift,
} from './tfDriftEngine.js';

const BUCKET_NAME_RE = /^[a-z0-9._-]{3,222}$/;
const MAX_BUCKETS_TO_SCAN = 15;
const MAX_LOCKS_TO_FETCH = 10;
const MAX_STATE_BYTES = 5 * 1024 * 1024; // 5 MB cap
const MAX_LOCK_BYTES = 64 * 1024; // 64 KB cap

function isValidObjectPath(obj) {
  if (typeof obj !== 'string') return false;
  const s = obj.trim();
  if (!s || s.length > 1024) return false;
  if (s.startsWith('/') || s.includes('..')) return false;
  if (/[\x00-\x1f\x7f\\]/.test(s)) return false;
  if (/%(?:2e|2f|5c|00)/i.test(s)) return false;
  return true;
}

function payloadByteLength(val) {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'string') return Buffer.byteLength(val, 'utf8');
  try {
    return Buffer.byteLength(JSON.stringify(val), 'utf8');
  } catch {
    return Infinity;
  }
}

function deriveSiblingLockObject(stateObjectName) {
  const s = String(stateObjectName || '').trim();
  if (s.endsWith('.tfstate')) {
    return `${s.slice(0, -'.tfstate'.length)}.tflock`;
  }
  return `${s}.tflock`;
}

function flattenAggregatedInstances(aggResp) {
  const out = [];
  const items = aggResp?.items;
  if (!items || typeof items !== 'object') return out;
  for (const zoneData of Object.values(items)) {
    if (Array.isArray(zoneData?.instances)) {
      out.push(...zoneData.instances);
    }
  }
  return out;
}

/**
 * Live Terraform Remote State (.tfstate), .tflock & Click-Ops Drift Control Plane Routes.
 * 100% live GCS + Compute + Storage + Cloud Run + Cloud SQL + GKE + Firewall REST APIs.
 */
export function registerTfDriftRoutes(app, { resolveRequestAuth, gcpFetch }) {
  // 1. Auto-discover .tfstate & .tflock objects across project GCS buckets (bounded to first 15 buckets)
  app.get('/api/project/:projectId/tf-drift/states', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const encProj = encodeURIComponent(projectId);
    let buckets = [];
    let warning = null;

    try {
      const bResp = await gcpFetch(
        `https://storage.googleapis.com/storage/v1/b?project=${encProj}&maxResults=100`,
        token,
        projectId,
        { timeout: 8000 }
      );
      buckets = Array.isArray(bResp?.items) ? bResp.items : [];
    } catch (err) {
      const status = err?.response?.status;
      warning =
        status === 403 || status === 404
          ? 'Cloud Storage API is disabled or caller lacks storage.buckets.list permission. You can still paste or upload a .tfstate file.'
          : err?.response?.data?.error?.message ||
            err?.message ||
            'Unable to list GCS buckets for state discovery.';
      return res.json({
        ok: true,
        projectId,
        scannedAt: new Date().toISOString(),
        scannedBuckets: 0,
        totalBuckets: 0,
        states: [],
        locks: [],
        warning,
      });
    }

    const boundedBuckets = buckets.slice(0, MAX_BUCKETS_TO_SCAN);
    const objectScans = await Promise.allSettled(
      boundedBuckets.map((b) =>
        gcpFetch(
          `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(b.name)}/o?maxResults=200`,
          token,
          projectId,
          { timeout: 7000 }
        ).then((resp) => ({
          bucket: b.name,
          location: b.location || '',
          items: Array.isArray(resp?.items) ? resp.items : [],
        }))
      )
    );

    const states = [];
    const rawLocks = [];
    const lockSetByBucket = new Map();

    for (const scan of objectScans) {
      if (scan.status !== 'fulfilled') continue;
      const { bucket, location, items } = scan.value;
      const lockNames = new Set();

      for (const obj of items) {
        const name = String(obj?.name || '');
        if (!name) continue;
        if (name.endsWith('.tflock')) {
          lockNames.add(name);
          rawLocks.push({
            bucket,
            object: name,
            size: Number(obj.size || 0),
            updated: obj.updated || null,
          });
        }
      }
      lockSetByBucket.set(bucket, lockNames);

      for (const obj of items) {
        const name = String(obj?.name || '');
        if (!name) continue;
        if (name.endsWith('.tfstate') || name.endsWith('.tfstate.backup')) {
          const siblingLock = deriveSiblingLockObject(name);
          states.push({
            bucket,
            object: name,
            gcsUri: `gs://${bucket}/${name}`,
            location,
            size: Number(obj.size || 0),
            updated: obj.updated || null,
            generation: obj.generation || null,
            isBackup: name.endsWith('.tfstate.backup'),
            hasActiveLock: lockNames.has(siblingLock),
            siblingLockObject: lockNames.has(siblingLock) ? siblingLock : null,
          });
        }
      }
    }

    // Fetch live .tflock contents for discovered locks (bounded)
    const lockDetails = [];
    const lockFetches = await Promise.allSettled(
      rawLocks.slice(0, MAX_LOCKS_TO_FETCH).map((lk) =>
        gcpFetch(
          `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(lk.bucket)}/o/${encodeURIComponent(lk.object)}?alt=media`,
          token,
          projectId,
          { timeout: 6000 }
        ).then((payload) => ({
          ...lk,
          gcsUri: `gs://${lk.bucket}/${lk.object}`,
          parsed: parseTerraformLock(payload),
        }))
      )
    );

    for (const lf of lockFetches) {
      if (lf.status === 'fulfilled' && lf.value?.parsed?.locked) {
        lockDetails.push({
          bucket: lf.value.bucket,
          object: lf.value.object,
          gcsUri: lf.value.gcsUri,
          updated: lf.value.updated,
          ...lf.value.parsed,
        });
      }
    }

    states.sort((a, b) => {
      if (a.isBackup !== b.isBackup) return a.isBackup ? 1 : -1;
      return String(b.updated || '').localeCompare(String(a.updated || ''));
    });

    if (buckets.length > MAX_BUCKETS_TO_SCAN) {
      warning = `Scanned first ${MAX_BUCKETS_TO_SCAN} of ${buckets.length} GCS buckets. You can also specify any bucket & object path directly.`;
    }

    return res.json({
      ok: true,
      projectId,
      scannedAt: new Date().toISOString(),
      scannedBuckets: boundedBuckets.length,
      totalBuckets: buckets.length,
      states,
      locks: lockDetails,
      warning,
    });
  });

  // 2. Analyze .tfstate (from GCS bucket/object OR pasted/uploaded stateJson) vs live GCP infrastructure
  app.post('/api/project/:projectId/tf-drift/analyze', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const body = req.body || {};
    const hasGcsTarget = Boolean(body.bucket && body.object);
    const hasInlineState = body.stateJson !== undefined && body.stateJson !== null && body.stateJson !== '';

    if (!hasGcsTarget && !hasInlineState) {
      return res.status(400).json({
        ok: false,
        error: 'Provide either { bucket, object } for a live GCS .tfstate or { stateJson }.',
      });
    }

    if (body.lockJson !== undefined && body.lockJson !== null && body.lockJson !== '') {
      if (payloadByteLength(body.lockJson) > MAX_LOCK_BYTES) {
        return res.status(413).json({
          ok: false,
          error: `Terraform lock payload exceeds maximum allowed size of ${Math.round(MAX_LOCK_BYTES / 1024)} KB.`,
        });
      }
    }

    let rawStatePayload = null;
    let rawLockPayload = body.lockJson || null;
    let source = { mode: 'INLINE_UPLOAD', bucket: null, object: null, gcsUri: null };

    if (hasGcsTarget) {
      const bucket = String(body.bucket).trim();
      const object = String(body.object).trim();

      if (!BUCKET_NAME_RE.test(bucket)) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid GCS bucket name format.',
        });
      }
      if (!isValidObjectPath(object)) {
        return res.status(400).json({
          ok: false,
          error: 'Invalid GCS object path (must be non-empty and must not contain "..").',
        });
      }

      const encBucket = encodeURIComponent(bucket);
      const encObj = encodeURIComponent(object);
      const siblingLockObj = deriveSiblingLockObject(object);
      const encLock = encodeURIComponent(siblingLockObj);

      // Pre-check object size before downloading media to prevent OOM DoS
      try {
        const meta = await gcpFetch(
          `https://storage.googleapis.com/storage/v1/b/${encBucket}/o/${encObj}?fields=size`,
          token,
          projectId,
          { timeout: 6000 }
        );
        const remoteSize = Number(meta?.size || 0);
        if (remoteSize > MAX_STATE_BYTES) {
          return res.status(413).json({
            ok: false,
            error: `GCS state object gs://${bucket}/${object} (${(remoteSize / (1024 * 1024)).toFixed(2)} MB) exceeds maximum allowed size of ${Math.round(MAX_STATE_BYTES / (1024 * 1024))} MB.`,
          });
        }
      } catch (err) {
        const status = err?.response?.status || 502;
        return res.status(status >= 400 && status < 500 ? status : 502).json({
          ok: false,
          error:
            err?.response?.data?.error?.message ||
            err?.message ||
            `Failed to inspect gs://${bucket}/${object} metadata in Cloud Storage.`,
        });
      }

      const [stateFetch, lockFetch] = await Promise.allSettled([
        gcpFetch(
          `https://storage.googleapis.com/storage/v1/b/${encBucket}/o/${encObj}?alt=media`,
          token,
          projectId,
          { timeout: 10000 }
        ),
        gcpFetch(
          `https://storage.googleapis.com/storage/v1/b/${encBucket}/o/${encLock}?alt=media`,
          token,
          projectId,
          { timeout: 5000 }
        ),
      ]);

      if (stateFetch.status !== 'fulfilled') {
        const err = stateFetch.reason;
        const status = err?.response?.status || 502;
        return res.status(status >= 400 && status < 500 ? status : 502).json({
          ok: false,
          error:
            err?.response?.data?.error?.message ||
            err?.message ||
            `Failed to download gs://${bucket}/${object} from Cloud Storage.`,
        });
      }

      if (payloadByteLength(stateFetch.value) > MAX_STATE_BYTES) {
        return res.status(413).json({
          ok: false,
          error: `Downloaded Terraform state exceeds maximum allowed size of ${Math.round(MAX_STATE_BYTES / (1024 * 1024))} MB.`,
        });
      }

      rawStatePayload = stateFetch.value;
      if (
        lockFetch.status === 'fulfilled' &&
        lockFetch.value &&
        payloadByteLength(lockFetch.value) <= MAX_LOCK_BYTES
      ) {
        rawLockPayload = lockFetch.value;
      }

      source = {
        mode: 'GCS_LIVE',
        bucket,
        object,
        gcsUri: `gs://${bucket}/${object}`,
        siblingLockObject: siblingLockObj,
      };
    } else {
      if (payloadByteLength(body.stateJson) > MAX_STATE_BYTES) {
        return res.status(413).json({
          ok: false,
          error: `Terraform state payload exceeds maximum allowed size of ${Math.round(MAX_STATE_BYTES / (1024 * 1024))} MB.`,
        });
      }
      rawStatePayload = body.stateJson;
    }

    const parsedState = parseTerraformStateV4(rawStatePayload);
    if (!parsedState.ok) {
      return res.status(400).json({
        ok: false,
        error: parsedState.error || 'Unable to parse Terraform state payload.',
      });
    }

    const lockInfo = parseTerraformLock(rawLockPayload);

    // Fetch live GCP resources across 6 core domains in parallel
    const encProj = encodeURIComponent(projectId);
    const [vmsRes, bucketsRes, runRes, sqlRes, gkeRes, fwRes] = await Promise.allSettled([
      gcpFetch(
        `https://compute.googleapis.com/compute/v1/projects/${encProj}/aggregated/instances?maxResults=200`,
        token,
        projectId,
        { timeout: 9000 }
      ),
      gcpFetch(
        `https://storage.googleapis.com/storage/v1/b?project=${encProj}&maxResults=200`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      gcpFetch(
        `https://run.googleapis.com/v2/projects/${encProj}/locations/-/services`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      gcpFetch(
        `https://sqladmin.googleapis.com/v1/projects/${encProj}/instances`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      gcpFetch(
        `https://container.googleapis.com/v1/projects/${encProj}/locations/-/clusters`,
        token,
        projectId,
        { timeout: 8000 }
      ),
      gcpFetch(
        `https://compute.googleapis.com/compute/v1/projects/${encProj}/global/firewalls?maxResults=200`,
        token,
        projectId,
        { timeout: 8000 }
      ),
    ]);

    const liveResources = normalizeLiveGcpResources({
      vms: vmsRes.status === 'fulfilled' ? flattenAggregatedInstances(vmsRes.value) : [],
      buckets: bucketsRes.status === 'fulfilled' && Array.isArray(bucketsRes.value?.items) ? bucketsRes.value.items : [],
      cloudRunServices: runRes.status === 'fulfilled' && Array.isArray(runRes.value?.services) ? runRes.value.services : [],
      sqlInstances: sqlRes.status === 'fulfilled' && Array.isArray(sqlRes.value?.items) ? sqlRes.value.items : [],
      gkeClusters: gkeRes.status === 'fulfilled' && Array.isArray(gkeRes.value?.clusters) ? gkeRes.value.clusters : [],
      firewalls: fwRes.status === 'fulfilled' && Array.isArray(fwRes.value?.items) ? fwRes.value.items : [],
      projectId,
    });

    const apiCoverage = {
      computeVms: vmsRes.status === 'fulfilled',
      storageBuckets: bucketsRes.status === 'fulfilled',
      cloudRun: runRes.status === 'fulfilled',
      cloudSql: sqlRes.status === 'fulfilled',
      gkeClusters: gkeRes.status === 'fulfilled',
      vpcFirewalls: fwRes.status === 'fulfilled',
    };

    const stateMeta = {
      version: parsedState.version,
      terraformVersion: parsedState.terraformVersion,
      serial: parsedState.serial,
      lineage: parsedState.lineage,
      totalManagedCount: parsedState.totalManagedCount,
      trackedStateCount: parsedState.resources.length,
      unsupportedCount: parsedState.unsupportedCount,
      bucket: source.bucket,
      object: source.object,
    };

    const driftResult = computeClickOpsDrift({
      stateResources: parsedState.resources,
      liveResources,
      projectId,
      stateMeta,
      lockInfo,
    });

    return res.json({
      ok: true,
      projectId,
      analyzedAt: new Date().toISOString(),
      source,
      stateMeta,
      lockInfo,
      apiCoverage,
      ...driftResult,
    });
  });
}
