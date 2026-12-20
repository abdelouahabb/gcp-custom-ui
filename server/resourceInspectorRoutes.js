/**
 * Global Resource Inspector Drawer (X-Ray) Routes
 * 100% Live GCP REST APIs:
 * - Cloud Logging v2 (`logging.googleapis.com/v2/entries:list`)
 * - Cloud Resource Manager v1 (`cloudresourcemanager.googleapis.com/v1/projects/:id:getIamPolicy`)
 */

const RISKY_IAM_ROLES = new Set([
  'roles/owner',
  'roles/editor',
  'roles/iam.securityAdmin',
  'roles/resourcemanager.projectIamAdmin',
]);

function escapeLoggingFilterString(value) {
  return String(value || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function extractLogSummary(entry) {
  if (!entry || typeof entry !== 'object') return 'Log entry';
  if (typeof entry.textPayload === 'string' && entry.textPayload.trim()) {
    return entry.textPayload.trim();
  }
  const jp = entry.jsonPayload;
  if (jp && typeof jp === 'object') {
    const candidate =
      jp.message ||
      jp.msg ||
      jp.error ||
      jp.errorMessage ||
      jp.detail ||
      jp.reason ||
      jp.statusMessage;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
    try {
      const serialized = JSON.stringify(jp);
      if (serialized && serialized !== '{}') return serialized.slice(0, 320);
    } catch {
      // ignore
    }
  }
  const pp = entry.protoPayload;
  if (pp && typeof pp === 'object') {
    const method = pp.methodName || '';
    const statusMsg = pp.status?.message || '';
    const resourceName = pp.resourceName || '';
    if (statusMsg) {
      return method ? `${method}: ${statusMsg}` : statusMsg;
    }
    if (method && resourceName) {
      return `${method} on ${resourceName}`;
    }
    if (method) return method;
  }
  if (entry.httpRequest?.requestUrl) {
    return `${entry.httpRequest.requestMethod || 'HTTP'} ${entry.httpRequest.status || ''} ${entry.httpRequest.requestUrl}`.trim();
  }
  return 'Structured Cloud Logging entry';
}

function detectPermissionDenied(entry, summary) {
  const statusCode = Number(
    entry?.protoPayload?.status?.code ?? entry?.httpRequest?.status ?? 0
  );
  if (statusCode === 403 || statusCode === 7) return true;
  const hay = `${summary || ''} ${entry?.protoPayload?.status?.message || ''}`.toUpperCase();
  return (
    hay.includes('PERMISSION_DENIED') ||
    hay.includes('403') ||
    hay.includes('DOES NOT HAVE') ||
    hay.includes('MISSING PERMISSION') ||
    hay.includes('INSUFFICIENT PERMISSION')
  );
}

function buildRecommendedDiagnostics(resourceType, resourceName) {
  const lower = String(resourceType || '').toLowerCase();
  const list = [];
  const seen = new Set();

  const pushUnique = (item) => {
    const key = `${item.studioId}:${item.subTabId || ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    list.push(item);
  };

  if (lower.includes('gke') || lower.includes('kubernetes') || lower.includes('pod') || lower.includes('cluster')) {
    pushUnique({
      id: 'gke-pod-autopsy',
      label: 'GKE Pod Autopsy',
      description: 'Inspect Pending, CrashLoopBackOff, and ImagePull errors live.',
      studioId: 'GKE_STUDIO',
      subTabId: 'POD_AUTOPSY',
      path: '/gke/autopsy',
      badge: 'Primary',
      handoffType: 'GKE',
    });
    pushUnique({
      id: 'gke-clusters',
      label: 'GKE Studio',
      description: 'Manage node pools, Autopilot workloads, and cluster telemetry.',
      studioId: 'GKE_STUDIO',
      subTabId: 'CLUSTERS',
      path: '/gke',
      badge: 'Studio',
      handoffType: null,
    });
  }

  if (lower.includes('cloud run') || lower.includes('run service') || lower.includes('revision')) {
    pushUnique({
      id: 'cloud-run-autopsy',
      label: 'Cloud Run Crash Autopsy',
      description: 'Diagnose OOMKilled, $PORT, cold starts, and 503 traffic drops.',
      studioId: 'CLOUD_RUN',
      subTabId: 'CRASH_AUTOPSY',
      path: '/cloud-run/autopsy',
      badge: 'Primary',
      handoffType: 'CLOUD_RUN',
    });
  }

  if (
    lower.includes('vm') ||
    lower.includes('compute') ||
    lower.includes('instance') ||
    lower.includes('vpc') ||
    lower.includes('firewall') ||
    lower.includes('network') ||
    lower.includes('subnet')
  ) {
    pushUnique({
      id: 'vpc-reachability',
      label: 'VPC Reachability Debugger',
      description: 'Trace firewall rules, routes, and Private Google Access hops.',
      studioId: 'VPC_NETWORKS',
      subTabId: 'REACHABILITY_DEBUGGER',
      path: '/vpc/reachability',
      badge: 'Primary',
      handoffType: 'VPC',
    });
    if (lower.includes('vm') || lower.includes('compute') || lower.includes('instance')) {
      pushUnique({
        id: 'vm-fleet-ssh',
        label: 'VM Fleet & Live SSH',
        description: 'Run live CVE scans, serial logs, or browser SSH on this VM.',
        studioId: 'VM_SSH',
        subTabId: 'VM_FLEET',
        path: '/vms',
        badge: 'Studio',
        handoffType: null,
      });
    }
  }

  if (lower.includes('iam') || lower.includes('service account') || lower.includes('secret') || lower.includes('kms')) {
    pushUnique({
      id: 'iam-debugger',
      label: 'IAM 403 Debugger',
      description: 'Troubleshoot missing permissions and synthesize least-privilege bindings.',
      studioId: 'SOVEREIGN_STUDIO',
      subTabId: 'IAM_DEBUGGER',
      path: '/iam/debugger',
      badge: 'Primary',
      handoffType: 'IAM',
    });
  }

  if (lower.includes('bigquery') || lower.includes('dataset') || lower.includes('table')) {
    pushUnique({
      id: 'bq-lineage',
      label: 'BigQuery Data Lineage',
      description: 'Inspect upstream/downstream blast radius and query dependencies.',
      studioId: 'BIGQUERY_STUDIO',
      subTabId: 'DATA_LINEAGE',
      path: '/bigquery/lineage',
      badge: 'Primary',
      handoffType: null,
    });
  }

  if (lower.includes('storage') || lower.includes('bucket') || lower.includes('gcs')) {
    pushUnique({
      id: 'cloud-storage',
      label: 'Cloud Storage Studio',
      description: 'Browse objects, lifecycle policies, and DLP / WORM protection.',
      studioId: 'CLOUD_STORAGE',
      subTabId: 'BUCKETS',
      path: '/storage',
      badge: 'Studio',
      handoffType: null,
    });
  }

  if (lower.includes('alloydb')) {
    pushUnique({
      id: 'alloydb-studio',
      label: 'AlloyDB Mastery Studio',
      description: 'Inspect clusters, SCaNN indexes, and live SQL connectivity.',
      studioId: 'ALLOYDB_STUDIO',
      subTabId: 'EXPRESS_QUICKSTART',
      path: '/alloydb',
      badge: 'Studio',
      handoffType: null,
    });
  } else if (lower.includes('sql')) {
    pushUnique({
      id: 'cloud-sql-studio',
      label: 'Cloud SQL Studio',
      description: 'Inspect instances, flags, replicas, and backups.',
      studioId: 'CLOUD_SQL_STUDIO',
      subTabId: '',
      path: '/cloud-sql',
      badge: 'Studio',
      handoffType: null,
    });
  }

  // Always include Cloud Logs & IAM 403 Debugger
  pushUnique({
    id: 'cloud-logs-shell',
    label: 'Cloud Logs & Shell',
    description: `Stream live Cloud Logging entries mentioning ${resourceName || 'this resource'}.`,
    studioId: 'LOGS_SHELL',
    subTabId: 'CLOUD_LOGS_SHELL',
    path: '/logs',
    badge: 'Logs',
    handoffType: 'LOGS',
  });

  pushUnique({
    id: 'iam-debugger',
    label: 'IAM 403 Debugger',
    description: 'Diagnose PERMISSION_DENIED errors and simulate least-privilege fixes.',
    studioId: 'SOVEREIGN_STUDIO',
    subTabId: 'IAM_DEBUGGER',
    path: '/iam/debugger',
    badge: 'IAM',
    handoffType: 'IAM',
  });

  return list;
}

export function registerResourceInspectorRoutes(
  app,
  { resolveRequestAuth, gcpFetch }
) {
  app.get('/api/project/:projectId/resource-inspector', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({
        ok: false,
        error: 'No active Google Cloud session token found.',
      });
    }

    const type = String(req.query?.type || 'GCP Resource').trim();
    const name = String(req.query?.name || '').trim();
    const location = String(req.query?.location || 'global').trim();

    if (!name) {
      return res.status(400).json({
        ok: false,
        error: 'Query parameter "name" is required for Resource X-Ray inspection.',
      });
    }

    const enc = encodeURIComponent(projectId);
    const sinceIso = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
    const escapedName = escapeLoggingFilterString(name);
    const logFilter = `severity>=WARNING AND timestamp>="${sinceIso}" AND "${escapedName}"`;

    const [logsRes, iamRes] = await Promise.allSettled([
      gcpFetch('https://logging.googleapis.com/v2/entries:list', token, projectId, {
        method: 'POST',
        timeout: 8000,
        body: {
          resourceNames: [`projects/${projectId}`],
          filter: logFilter,
          orderBy: 'timestamp desc',
          pageSize: 10,
        },
      }),
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        {
          method: 'POST',
          timeout: 7000,
          body: {},
        }
      ),
    ]);

    let recentErrorLogs = [];
    let loggingNote = null;
    if (logsRes.status === 'fulfilled') {
      const entries = Array.isArray(logsRes.value?.entries) ? logsRes.value.entries : [];
      recentErrorLogs = entries.slice(0, 10).map((entry, idx) => {
        const summary = extractLogSummary(entry);
        const logNameFull = String(entry?.logName || '');
        const logNameShort = logNameFull.includes('/logs/')
          ? decodeURIComponent(logNameFull.split('/logs/').pop() || '')
          : logNameFull;
        const principal = entry?.protoPayload?.authenticationInfo?.principalEmail || '';
        const methodName = entry?.protoPayload?.methodName || '';
        const statusCode =
          entry?.protoPayload?.status?.code ?? entry?.httpRequest?.status ?? null;
        const isPermissionDenied = detectPermissionDenied(entry, summary);

        return {
          id: entry?.insertId || `${entry?.timestamp || 'log'}-${idx}`,
          timestamp: entry?.timestamp || entry?.receiveTimestamp || null,
          severity: String(entry?.severity || 'WARNING').toUpperCase(),
          logName: logNameShort || 'cloudaudit',
          resourceType: entry?.resource?.type || '',
          summary: summary.slice(0, 420),
          statusCode,
          principal,
          methodName,
          isPermissionDenied,
          rawText: `${entry?.severity || 'ERROR'} ${methodName ? `[${methodName}] ` : ''}${summary}`.trim(),
        };
      });
    } else {
      loggingNote =
        logsRes.reason?.message ||
        'Cloud Logging API unavailable or insufficient logging.logEntries.list permission.';
    }

    const iamSummary = {
      totalBindings: 0,
      riskyRoleCount: 0,
      matchingMembers: [],
      policyAvailable: false,
      note: null,
    };

    if (iamRes.status === 'fulfilled' && Array.isArray(iamRes.value?.bindings)) {
      const bindings = iamRes.value.bindings;
      iamSummary.policyAvailable = true;
      iamSummary.totalBindings = bindings.length;

      const memberRolesMap = new Map();
      let riskyCount = 0;

      for (const b of bindings) {
        const role = String(b?.role || '');
        const members = Array.isArray(b?.members) ? b.members : [];
        if (
          RISKY_IAM_ROLES.has(role) ||
          members.includes('allUsers') ||
          members.includes('allAuthenticatedUsers')
        ) {
          riskyCount += 1;
        }
        for (const m of members) {
          if (!memberRolesMap.has(m)) memberRolesMap.set(m, []);
          memberRolesMap.get(m).push(role);
        }
      }

      iamSummary.riskyRoleCount = riskyCount;

      const nameLower = name.toLowerCase();
      const nameToken = nameLower.split(/[^a-z0-9]+/).find((t) => t.length >= 4) || nameLower;
      const directMatches = [];
      const serviceAccountFallbacks = [];

      for (const [member, roles] of memberRolesMap.entries()) {
        const mLower = member.toLowerCase();
        const isDirect =
          mLower.includes(nameLower) ||
          (nameToken.length >= 4 && mLower.includes(nameToken));
        const hasRiskyRole = roles.some((r) => RISKY_IAM_ROLES.has(r));

        if (isDirect) {
          directMatches.push({
            member,
            roles,
            matchedDirectly: true,
            hasRiskyRole,
          });
        } else if (member.startsWith('serviceAccount:')) {
          serviceAccountFallbacks.push({
            member,
            roles,
            matchedDirectly: false,
            hasRiskyRole,
          });
        }
      }

      // Sort direct matches first, then top service accounts up to 8 total
      directMatches.sort((a, b) => b.roles.length - a.roles.length);
      serviceAccountFallbacks.sort((a, b) => b.roles.length - a.roles.length);

      iamSummary.matchingMembers = [
        ...directMatches.slice(0, 6),
        ...serviceAccountFallbacks.slice(0, Math.max(0, 6 - directMatches.length)),
      ];
    } else if (iamRes.status === 'rejected') {
      iamSummary.note =
        iamRes.reason?.message ||
        'Project IAM policy could not be read (resourcemanager.projects.getIamPolicy required).';
    }

    const recommendedDiagnostics = buildRecommendedDiagnostics(type, name);

    return res.json({
      ok: true,
      projectId,
      resource: { type, name, location },
      recentErrorLogs,
      loggingNote,
      iamSummary,
      recommendedDiagnostics,
      inspectedAt: new Date().toISOString(),
    });
  });
}
