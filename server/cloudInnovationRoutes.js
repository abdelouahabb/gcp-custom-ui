/**
 * CloudPulse Cloud Innovation Routes (Zero-Mock, 100% Live GCP REST APIs)
 *
 * 1. POST /api/innovation/fleet-matrix
 *    Parallel multi-project live posture fan-out across accessible GCP projects
 *    (IAM Owner/Editor count, Enabled APIs, VMs, Cloud Run, GCS, Cloud SQL, BQ, posture score).
 *
 * 2. POST /api/project/:projectId/innovation/custom-detectors/backtest
 *    Evaluates built-in + user-authored Custom Security & AI Agent Detector rules
 *    against live 9-domain project state AND backtests against real 30-day Cloud Audit Logs
 *    (cloudaudit.googleapis.com/activity), generating Cloud Monitoring log-based alert JSON/CLI.
 *
 * 3. GET /api/project/:projectId/innovation/estate-canvas
 *    Builds an interactive live 9-domain GCP Architecture Graph (nodes + edges + per-node
 *    live metadata, Terraform HCL snippet, read-only gcloud inspect CLI, and blast-radius preview).
 */

function sanitizeId(v) {
  return String(v || '').replace(/[^a-zA-Z0-9._:@/-]/g, '_');
}

function sanitizeTfId(v) {
  const cleaned = String(v || '')
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return 'resource_item';
  return /^[0-9]/.test(cleaned) ? `r_${cleaned}` : cleaned;
}

async function fetchProjectPostureSnapshot(projectId, token, gcpFetch) {
  const enc = encodeURIComponent(projectId);
  const t0 = Date.now();
  const [iamRes, svcRes, vmRes, runRes, gcsRes, sqlRes, bqRes, fwRes, saRes] =
    await Promise.allSettled([
      gcpFetch(
        `https://cloudresourcemanager.googleapis.com/v1/projects/${enc}:getIamPolicy`,
        token,
        projectId,
        { method: 'POST', body: {}, timeout: 6500 }
      ),
      gcpFetch(
        `https://serviceusage.googleapis.com/v1/projects/${enc}/services?filter=state:ENABLED&pageSize=200`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://compute.googleapis.com/compute/v1/projects/${enc}/aggregated/instances?maxResults=100`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://run.googleapis.com/v2/projects/${enc}/locations/-/services`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://storage.googleapis.com/storage/v1/b?project=${enc}&maxResults=100`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://sqladmin.googleapis.com/v1/projects/${enc}/instances`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://bigquery.googleapis.com/bigquery/v2/projects/${enc}/datasets?maxResults=100`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://compute.googleapis.com/compute/v1/projects/${enc}/global/firewalls?maxResults=100`,
        token,
        projectId,
        { timeout: 6500 }
      ),
      gcpFetch(
        `https://iam.googleapis.com/v1/projects/${enc}/serviceAccounts?pageSize=100`,
        token,
        projectId,
        { timeout: 6500 }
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
  const enabledApis =
    svcRes.status === 'fulfilled' && Array.isArray(svcRes.value?.services)
      ? svcRes.value.services
          .map((s) => String(s.config?.name || s.name || '').split('/').pop())
          .filter(Boolean)
          .sort()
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
          network: String(inst.networkInterfaces?.[0]?.network || '').split('/').pop(),
          serviceAccounts: (inst.serviceAccounts || []).map((s) => s.email).filter(Boolean),
          tags: inst.tags?.items || [],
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
          pap: b.iamConfiguration?.publicAccessPrevention || 'inherited',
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
        }))
      : [];
  const datasets =
    bqRes.status === 'fulfilled' && Array.isArray(bqRes.value?.datasets)
      ? bqRes.value.datasets.map((d) => ({
          id: d.datasetReference?.datasetId || d.id,
          location: d.location || 'US',
        }))
      : [];
  const firewalls =
    fwRes.status === 'fulfilled' && Array.isArray(fwRes.value?.items)
      ? fwRes.value.items.map((f) => ({
          name: f.name,
          direction: f.direction || 'INGRESS',
          disabled: Boolean(f.disabled),
          network: String(f.network || '').split('/').pop(),
          sourceRanges: Array.isArray(f.sourceRanges) ? f.sourceRanges : [],
          allowed: (f.allowed || []).map((a) => `${a.IPProtocol}:${(a.ports || ['all']).join(',')}`),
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

  const broadIam = iamBindings.filter(
    (b) => b.role === 'roles/owner' || b.role === 'roles/editor'
  );
  const openFirewalls = firewalls.filter(
    (f) => !f.disabled && f.direction === 'INGRESS' && f.sourceRanges.includes('0.0.0.0/0')
  );
  const nonUblaBuckets = buckets.filter((b) => !b.ubla);
  const modelArmorEnabled = enabledApis.includes('modelarmor.googleapis.com');
  const vertexEnabled = enabledApis.includes('aiplatform.googleapis.com');
  const legacyDataCatalog = enabledApis.includes('datacatalog.googleapis.com');

  const postureScore = Math.max(
    20,
    100 -
      Math.min(25, broadIam.length * 6) -
      Math.min(25, openFirewalls.length * 10) -
      Math.min(15, nonUblaBuckets.length * 5) -
      (vertexEnabled && !modelArmorEnabled ? 10 : 0) -
      (legacyDataCatalog ? 6 : 0)
  );

  return {
    projectId,
    latencyMs: Date.now() - t0,
    postureScore,
    counts: {
      iamBindings: iamBindings.length,
      broadIam: broadIam.length,
      enabledApis: enabledApis.length,
      vms: vms.length,
      runningVms: vms.filter((v) => v.status === 'RUNNING').length,
      cloudRunServices: cloudRunServices.length,
      buckets: buckets.length,
      nonUblaBuckets: nonUblaBuckets.length,
      sqlInstances: sqlInstances.length,
      datasets: datasets.length,
      firewalls: firewalls.length,
      openFirewalls: openFirewalls.length,
      serviceAccounts: serviceAccounts.length,
    },
    flags: {
      vertexEnabled,
      modelArmorEnabled,
      legacyDataCatalog,
    },
    state: {
      iamBindings,
      enabledApis,
      vms,
      cloudRunServices,
      buckets,
      sqlInstances,
      datasets,
      firewalls,
      serviceAccounts,
    },
  };
}

export function registerCloudInnovationRoutes(app, { resolveRequestAuth, gcpFetch }) {
  // ==========================================================================
  // 1. LIVE MULTI-PROJECT FLEET COMMAND MATRIX
  // ==========================================================================
  app.post('/api/innovation/fleet-matrix', async (req, res) => {
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    let projectIds = Array.isArray(req.body?.projectIds)
      ? req.body.projectIds.map((p) => String(p || '').trim()).filter(Boolean)
      : [];

    if (projectIds.length === 0) {
      try {
        const listRes = await gcpFetch(
          'https://cloudresourcemanager.googleapis.com/v1/projects?filter=lifecycleState:ACTIVE&pageSize=12',
          token,
          null,
          { timeout: 7000 }
        );
        projectIds = (listRes?.projects || []).map((p) => p.projectId).filter(Boolean);
      } catch {
        projectIds = [];
      }
    }

    const capped = [...new Set(projectIds)].slice(0, 10);
    if (capped.length === 0) {
      return res.json({ ok: true, scannedAt: new Date().toISOString(), projects: [], fleetSummary: {} });
    }

    const settled = await Promise.allSettled(
      capped.map((pid) => fetchProjectPostureSnapshot(pid, token, gcpFetch))
    );

    const projects = settled.map((r, i) => {
      if (r.status === 'fulfilled') {
        const { state: _omit, ...summaryRow } = r.value;
        return { ok: true, ...summaryRow };
      }
      return {
        ok: false,
        projectId: capped[i],
        error: r.reason?.message || 'Unable to scan project',
        postureScore: 0,
        counts: {},
        flags: {},
      };
    });

    const okRows = projects.filter((p) => p.ok);
    const fleetSummary = {
      scannedCount: projects.length,
      healthyCount: okRows.filter((p) => p.postureScore >= 85).length,
      avgPostureScore: okRows.length
        ? Math.round(okRows.reduce((s, p) => s + p.postureScore, 0) / okRows.length)
        : 0,
      totalBroadIam: okRows.reduce((s, p) => s + (p.counts?.broadIam || 0), 0),
      totalOpenFirewalls: okRows.reduce((s, p) => s + (p.counts?.openFirewalls || 0), 0),
      totalRunningVms: okRows.reduce((s, p) => s + (p.counts?.runningVms || 0), 0),
      totalCloudRun: okRows.reduce((s, p) => s + (p.counts?.cloudRunServices || 0), 0),
      totalBuckets: okRows.reduce((s, p) => s + (p.counts?.buckets || 0), 0),
      totalSql: okRows.reduce((s, p) => s + (p.counts?.sqlInstances || 0), 0),
    };

    return res.json({
      ok: true,
      scannedAt: new Date().toISOString(),
      fleetSummary,
      projects,
    });
  });

  // ==========================================================================
  // 2. LIVE CUSTOM SECURITY & AI AGENT DETECTOR STUDIO + 30-DAY AUDIT BACKTESTER
  // ==========================================================================
  app.post('/api/project/:projectId/innovation/custom-detectors/backtest', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const lookbackDays = Math.min(Math.max(Number(req.body?.lookbackDays) || 30, 1), 30);
    const customRule = req.body?.customRule || null;

    const [snap, auditRes] = await Promise.all([
      fetchProjectPostureSnapshot(projectId, token, gcpFetch),
      (async () => {
        try {
          const startIso = new Date(Date.now() - lookbackDays * 86400 * 1000).toISOString();
          const data = await gcpFetch(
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
                pageSize: 80,
              },
            }
          );
          return Array.isArray(data?.entries) ? data.entries : [];
        } catch {
          return [];
        }
      })(),
    ]);

    const st = snap.state;
    const auditEntries = auditRes.map((e) => ({
      timestamp: e.timestamp || '',
      principal: e.protoPayload?.authenticationInfo?.principalEmail || 'system',
      methodName: e.protoPayload?.methodName || '',
      resourceName: String(e.protoPayload?.resourceName || ''),
    }));

    const detectors = [
      {
        id: 'AAD_UNPROTECTED_AI_ENDPOINT',
        name: 'AI Agent / Vertex AI Without Model Armor Guardrail',
        category: 'AI_AGENT_SECURITY',
        severity: 'HIGH',
        expression: 'enabledApis.includes("aiplatform.googleapis.com") && !enabledApis.includes("modelarmor.googleapis.com")',
        liveMatches:
          st.enabledApis.includes('aiplatform.googleapis.com') &&
          !st.enabledApis.includes('modelarmor.googleapis.com')
            ? ['Vertex AI API enabled without Model Armor prompt-injection & PII filter']
            : [],
        auditMatches: auditEntries.filter((e) => /aiplatform|generativelanguage/i.test(e.methodName)),
        remediationCli: `gcloud services enable modelarmor.googleapis.com --project=${projectId} --quiet`,
        logFilter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND protoPayload.serviceName="aiplatform.googleapis.com"`,
      },
      {
        id: 'AAD_STANDING_PRIVILEGED_IDENTITY',
        name: 'Standing Owner / Editor Identity (Human or Agent SA)',
        category: 'IAM_ZERO_TRUST',
        severity: 'HIGH',
        expression: 'iamBindings.filter(b => b.role === "roles/owner" || b.role === "roles/editor")',
        liveMatches: st.iamBindings
          .filter((b) => b.role === 'roles/owner' || b.role === 'roles/editor')
          .map((b) => `${b.member} -> ${b.role}`),
        auditMatches: auditEntries.filter((e) => /SetIamPolicy|CreateServiceAccountKey/i.test(e.methodName)),
        remediationCli: `gcloud projects get-iam-policy ${projectId} --flatten="bindings[].members" --filter="bindings.role:(roles/owner OR roles/editor)" --format="table(bindings.role,bindings.members)" --quiet`,
        logFilter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND protoPayload.methodName=~"(SetIamPolicy|CreateServiceAccountKey)"`,
      },
      {
        id: 'AAD_OPEN_INGRESS_FIREWALL',
        name: 'Unrestricted 0.0.0.0/0 VPC Ingress Rule',
        category: 'NETWORK_PERIMETER',
        severity: 'CRITICAL',
        expression: 'firewalls.filter(f => !f.disabled && f.direction === "INGRESS" && f.sourceRanges.includes("0.0.0.0/0"))',
        liveMatches: st.firewalls
          .filter((f) => !f.disabled && f.direction === 'INGRESS' && f.sourceRanges.includes('0.0.0.0/0'))
          .map((f) => `${f.name} (${f.allowed.join(', ')}) on ${f.network}`),
        auditMatches: auditEntries.filter((e) => /firewalls\.(insert|patch|update)/i.test(e.methodName)),
        remediationCli: `gcloud compute firewall-rules list --project=${projectId} --filter="sourceRanges:0.0.0.0/0 AND direction=INGRESS" --quiet`,
        logFilter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND protoPayload.methodName=~"firewalls\\.(insert|patch|update)"`,
      },
      {
        id: 'AAD_LEGACY_GCS_ACL',
        name: 'GCS Bucket Missing Uniform Bucket-Level Access (UBLA)',
        category: 'DATA_EXFILTRATION',
        severity: 'MEDIUM',
        expression: 'buckets.filter(b => !b.ubla)',
        liveMatches: st.buckets
          .filter((b) => !b.ubla)
          .map((b) => `gs://${b.name} (${b.location}, PAP=${b.pap})`),
        auditMatches: auditEntries.filter((e) => /storage\.buckets\.(create|update|setIamPermissions)/i.test(e.methodName)),
        remediationCli: `gcloud storage buckets list --project=${projectId} --format="table(name,location,uniform_bucket_level_access)"`,
        logFilter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND protoPayload.serviceName="storage.googleapis.com"`,
      },
      {
        id: 'AAD_PUBLIC_CLOUD_RUN_AGENT',
        name: 'Public Internet-Exposed Cloud Run Endpoint',
        category: 'RUNTIME_AGENT',
        severity: 'MEDIUM',
        expression: 'cloudRunServices.filter(s => s.ingress === "INGRESS_TRAFFIC_ALL")',
        liveMatches: st.cloudRunServices
          .filter((s) => s.ingress === 'INGRESS_TRAFFIC_ALL')
          .map((s) => `${s.name} (${s.region}, SA=${s.serviceAccount})`),
        auditMatches: auditEntries.filter((e) => /run\.services\.(create|replace|update|setIamPolicy)/i.test(e.methodName)),
        remediationCli: `gcloud run services list --project=${projectId} --quiet`,
        logFilter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND protoPayload.serviceName="run.googleapis.com"`,
      },
    ];

    // Evaluate optional user-authored custom detector rule against live audit logs & estate
    let customResult = null;
    if (customRule && (customRule.methodPattern || customRule.resourceKeyword)) {
      const methodPattern = String(customRule.methodPattern || '').trim();
      const resourceKeyword = String(customRule.resourceKeyword || '').trim().toLowerCase();
      let regex = null;
      let regexError = null;
      if (methodPattern) {
        try {
          regex = new RegExp(methodPattern, 'i');
        } catch (err) {
          regexError = err?.message || 'Invalid regular expression';
        }
      }

      const matchedAudit = regexError
        ? []
        : auditEntries.filter((e) => {
            const mOk = regex ? regex.test(e.methodName) : true;
            const rOk = resourceKeyword
              ? e.resourceName.toLowerCase().includes(resourceKeyword) ||
                e.principal.toLowerCase().includes(resourceKeyword) ||
                e.methodName.toLowerCase().includes(resourceKeyword)
              : true;
            return mOk && rOk;
          });

      const liveTextPool = [
        ...st.enabledApis.map((a) => `API: ${a}`),
        ...st.iamBindings.map((b) => `IAM: ${b.member} -> ${b.role}`),
        ...st.buckets.map((b) => `GCS: gs://${b.name}`),
        ...st.cloudRunServices.map((s) => `CloudRun: ${s.name}`),
        ...st.vms.map((v) => `VM: ${v.name}`),
        ...st.firewalls.map((f) => `Firewall: ${f.name}`),
      ];
      const matchedLive =
        regexError || !resourceKeyword
          ? []
          : liveTextPool.filter((line) => line.toLowerCase().includes(resourceKeyword)).slice(0, 12);

      const safeFilter = `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity"${
        methodPattern && !regexError ? ` AND protoPayload.methodName=~"${methodPattern.replace(/"/g, '')}"` : ''
      }`;

      customResult = {
        id: 'CUSTOM_USER_DETECTOR',
        name: String(customRule.name || 'Custom Live Detector').trim(),
        severity: String(customRule.severity || 'HIGH').toUpperCase(),
        methodPattern,
        resourceKeyword,
        regexError,
        liveMatchCount: matchedLive.length,
        liveMatches: matchedLive,
        auditMatchCount: matchedAudit.length,
        auditMatches: matchedAudit.slice(0, 15),
        logFilter: safeFilter,
        createMetricCli: `gcloud logging metrics create custom_detector_${Date.now().toString().slice(-4)} --project=${projectId} --description="${String(customRule.name || 'Custom Detector').replace(/"/g, '')}" --log-filter='${safeFilter}' --quiet`,
      };
    }

    const enrichedDetectors = detectors.map((d) => ({
      ...d,
      liveMatchCount: d.liveMatches.length,
      auditMatchCount: d.auditMatches.length,
      auditSamples: d.auditMatches.slice(0, 5),
      triggered: d.liveMatches.length > 0 || d.auditMatches.length > 0,
      createLogMetricCli: `gcloud logging metrics create ${d.id.toLowerCase()} --project=${projectId} --description="${d.name}" --log-filter='${d.logFilter}' --quiet`,
    }));

    return res.json({
      ok: true,
      projectId,
      lookbackDays,
      evaluatedAt: new Date().toISOString(),
      auditEventsScanned: auditEntries.length,
      triggeredCount: enrichedDetectors.filter((d) => d.triggered).length,
      detectors: enrichedDetectors,
      customResult,
    });
  });

  // ==========================================================================
  // 3. INTERACTIVE LIVE ESTATE TOPOLOGY & CLICK-TO-INSPECT ARCHITECTURE CANVAS
  // ==========================================================================
  app.get('/api/project/:projectId/innovation/estate-canvas', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const snap = await fetchProjectPostureSnapshot(projectId, token, gcpFetch);
    const st = snap.state;

    const nodes = [
      {
        id: `PROJECT::${projectId}`,
        name: projectId,
        type: 'PROJECT',
        category: 0,
        symbolSize: 48,
        metadata: {
          postureScore: snap.postureScore,
          ...snap.counts,
        },
        inspectCli: `gcloud projects describe ${projectId} --quiet`,
        terraformHcl: `data "google_project" "current" {\n  project_id = "${projectId}"\n}`,
      },
    ];
    const links = [];

    const pushNode = (node, parentId = `PROJECT::${projectId}`) => {
      if (!nodes.some((n) => n.id === node.id)) {
        nodes.push(node);
      }
      links.push({ source: parentId, target: node.id });
    };

    // Category 1: Identity (IAM Principals & SAs)
    const uniquePrincipals = [...new Set(st.iamBindings.map((b) => b.member))].slice(0, 8);
    for (const member of uniquePrincipals) {
      const roles = st.iamBindings.filter((b) => b.member === member).map((b) => b.role);
      pushNode({
        id: `IAM::${sanitizeId(member)}`,
        name: member.replace(/^(user:|serviceAccount:)/, '').slice(0, 28),
        fullName: member,
        type: 'IAM_PRINCIPAL',
        category: 1,
        symbolSize: roles.some((r) => r === 'roles/owner' || r === 'roles/editor') ? 32 : 24,
        metadata: { member, roles, privileged: roles.some((r) => r === 'roles/owner' || r === 'roles/editor') },
        inspectCli: `gcloud projects get-iam-policy ${projectId} --flatten="bindings[].members" --filter="bindings.members:${member}" --format="table(bindings.role,bindings.members)" --quiet`,
        terraformHcl: `resource "google_project_iam_member" "binding_${sanitizeTfId(member).slice(0, 24)}" {\n  project = "${projectId}"\n  role    = "${roles[0] || 'roles/viewer'}"\n  member  = "${member}"\n}`,
      });
    }

    // Category 2: Compute & Serverless (VMs, Cloud Run, Firewalls)
    for (const vm of st.vms.slice(0, 8)) {
      const vmNodeId = `VM::${vm.zone}/${vm.name}`;
      pushNode({
        id: vmNodeId,
        name: vm.name,
        fullName: `${vm.zone}/${vm.name}`,
        type: 'GCE_VM',
        category: 2,
        symbolSize: 28,
        metadata: vm,
        inspectCli: `gcloud compute instances describe ${vm.name} --zone=${vm.zone} --project=${projectId} --quiet`,
        terraformHcl: `resource "google_compute_instance" "${sanitizeTfId(vm.name)}" {\n  name         = "${vm.name}"\n  machine_type = "${vm.machineType || 'e2-medium'}"\n  zone         = "${vm.zone}"\n}`,
      });
      // Wire real runtime SA dependency edge if present on canvas
      for (const saEmail of vm.serviceAccounts || []) {
        const iamId = `IAM::${sanitizeId(`serviceAccount:${saEmail}`)}`;
        if (nodes.some((n) => n.id === iamId)) {
          links.push({ source: vmNodeId, target: iamId });
        }
      }
    }
    for (const svc of st.cloudRunServices.slice(0, 8)) {
      const runNodeId = `RUN::${svc.region}/${svc.name}`;
      pushNode({
        id: runNodeId,
        name: svc.name,
        fullName: `${svc.region}/${svc.name}`,
        type: 'CLOUD_RUN',
        category: 2,
        symbolSize: 28,
        metadata: svc,
        inspectCli: `gcloud run services describe ${svc.name} --region=${svc.region} --project=${projectId} --quiet`,
        terraformHcl: `resource "google_cloud_run_v2_service" "${sanitizeTfId(svc.name)}" {\n  name     = "${svc.name}"\n  location = "${svc.region}"\n  ingress  = "${svc.ingress}"\n}`,
      });
      if (svc.serviceAccount) {
        const iamId = `IAM::${sanitizeId(`serviceAccount:${svc.serviceAccount}`)}`;
        if (nodes.some((n) => n.id === iamId)) {
          links.push({ source: runNodeId, target: iamId });
        }
      }
    }
    for (const fw of st.firewalls.slice(0, 6)) {
      const fwNodeId = `FW::${fw.name}`;
      pushNode({
        id: fwNodeId,
        name: fw.name.slice(0, 26),
        fullName: fw.name,
        type: 'VPC_FIREWALL',
        category: 2,
        symbolSize: 22,
        metadata: fw,
        inspectCli: `gcloud compute firewall-rules describe ${fw.name} --project=${projectId} --quiet`,
        terraformHcl: `resource "google_compute_firewall" "${sanitizeTfId(fw.name)}" {\n  name      = "${fw.name}"\n  network   = "${fw.network || 'default'}"\n  direction = "${fw.direction}"\n}`,
      });
      // Wire real VPC network link from firewall to VMs on the same network
      for (const vm of st.vms.slice(0, 8)) {
        if (vm.network && fw.network && vm.network === fw.network) {
          links.push({ source: fwNodeId, target: `VM::${vm.zone}/${vm.name}` });
        }
      }
    }

    // Category 3: Data & Storage (GCS, BigQuery, Cloud SQL)
    for (const b of st.buckets.slice(0, 8)) {
      pushNode({
        id: `GCS::${b.name}`,
        name: b.name.slice(0, 26),
        fullName: `gs://${b.name}`,
        type: 'GCS_BUCKET',
        category: 3,
        symbolSize: 26,
        metadata: b,
        inspectCli: `gcloud storage buckets describe gs://${b.name} --project=${projectId} --quiet`,
        terraformHcl: `resource "google_storage_bucket" "${sanitizeTfId(b.name)}" {\n  name                        = "${b.name}"\n  location                    = "${b.location}"\n  uniform_bucket_level_access = ${b.ubla ? 'true' : 'false'}\n}`,
      });
    }
    for (const d of st.datasets.slice(0, 8)) {
      pushNode({
        id: `BQ::${d.id}`,
        name: d.id,
        fullName: `${projectId}:${d.id}`,
        type: 'BQ_DATASET',
        category: 3,
        symbolSize: 26,
        metadata: d,
        inspectCli: `bq show --format=prettyjson ${projectId}:${d.id}`,
        terraformHcl: `resource "google_bigquery_dataset" "${sanitizeTfId(d.id)}" {\n  dataset_id = "${d.id}"\n  location   = "${d.location}"\n}`,
      });
    }
    for (const sq of st.sqlInstances.slice(0, 6)) {
      pushNode({
        id: `SQL::${sq.name}`,
        name: sq.name,
        fullName: `${sq.name} (${sq.region})`,
        type: 'CLOUD_SQL',
        category: 3,
        symbolSize: 30,
        metadata: sq,
        inspectCli: `gcloud sql instances describe ${sq.name} --project=${projectId} --quiet`,
        terraformHcl: `resource "google_sql_database_instance" "${sanitizeTfId(sq.name)}" {\n  name             = "${sq.name}"\n  database_version = "${sq.databaseVersion || 'POSTGRES_16'}"\n  region           = "${sq.region || 'us-central1'}"\n}`,
      });
    }

    // Category 4: Core Enabled GCP APIs (top 10 so graph stays crisp & readable)
    const coreApis = st.enabledApis
      .filter((a) =>
        /^(aiplatform|bigquery|cloudresourcemanager|compute|iam|logging|monitoring|run|sqladmin|storage|secretmanager|securitycenter|modelarmor)/.test(
          a
        )
      )
      .slice(0, 10);
    const apisToPlot = coreApis.length > 0 ? coreApis : st.enabledApis.slice(0, 8);
    for (const api of apisToPlot) {
      pushNode({
        id: `API::${api}`,
        name: api.replace(/\.googleapis\.com$/, ''),
        fullName: api,
        type: 'GCP_API',
        category: 4,
        symbolSize: 20,
        metadata: { serviceName: api, state: 'ENABLED' },
        inspectCli: `gcloud services list --enabled --filter="config.name:${api}" --project=${projectId} --quiet`,
        terraformHcl: `resource "google_project_service" "${sanitizeTfId(api.replace(/\.googleapis\.com$/, ''))}" {\n  project = "${projectId}"\n  service = "${api}"\n}`,
      });
    }

    return res.json({
      ok: true,
      projectId,
      capturedAt: new Date().toISOString(),
      postureScore: snap.postureScore,
      counts: snap.counts,
      nodeCount: nodes.length,
      edgeCount: links.length,
      nodes,
      links,
    });
  });

  // ==========================================================================
  // 4. HCSEC-2026-64 TERRAFORM ZERO-TRUST & SOVEREIGN STATE SHIELD
  // ==========================================================================
  app.post('/api/project/:projectId/innovation/terraform-zero-trust', async (req, res) => {
    const { projectId } = req.params;
    const { token } = await resolveRequestAuth(req);
    if (!token) {
      return res.status(401).json({ ok: false, error: 'No active Google Cloud session token found.' });
    }

    const enc = encodeURIComponent(projectId);
    const start30dIso = new Date(Date.now() - 30 * 86400 * 1000).toISOString();

    const [gcsRes, saRes, wifRes, tfAuditRes, snap] = await Promise.all([
      gcpFetch(
        `https://storage.googleapis.com/storage/v1/b?project=${enc}&maxResults=100`,
        token,
        projectId,
        { timeout: 7000 }
      ).catch(() => ({ items: [] })),
      gcpFetch(
        `https://iam.googleapis.com/v1/projects/${enc}/serviceAccounts?pageSize=50`,
        token,
        projectId,
        { timeout: 7000 }
      ).catch(() => ({ accounts: [] })),
      gcpFetch(
        `https://iam.googleapis.com/v1/projects/${enc}/locations/global/workloadIdentityPools`,
        token,
        projectId,
        { timeout: 7000 }
      ).catch(() => ({ workloadIdentityPools: [] })),
      gcpFetch(
        'https://logging.googleapis.com/v2/entries:list',
        token,
        projectId,
        {
          method: 'POST',
          timeout: 8000,
          body: {
            resourceNames: [`projects/${projectId}`],
            filter: `logName="projects/${projectId}/logs/cloudaudit.googleapis.com%2Factivity" AND timestamp>="${start30dIso}" AND protoPayload.requestMetadata.callerSuppliedUserAgent=~"(Terraform|OpenTofu|HashiCorp)"`,
            orderBy: 'timestamp desc',
            pageSize: 40,
          },
        }
      ).catch(() => ({ entries: [] })),
      fetchProjectPostureSnapshot(projectId, token, gcpFetch),
    ]);

    // 1. Inspect GCS buckets + prioritize state-named buckets before probing up to 8 for *.tfstate objects
    const rawBuckets = Array.isArray(gcsRes?.items) ? gcsRes.items : [];
    const prioritizedBuckets = [...rawBuckets].sort((a, b) => {
      const aMatch = /tfstate|terraform|iac-state|state/i.test(String(a.name || '')) ? 0 : 1;
      const bMatch = /tfstate|terraform|iac-state|state/i.test(String(b.name || '')) ? 0 : 1;
      return aMatch - bMatch;
    });
    const probeBuckets = prioritizedBuckets.slice(0, 8);
    const probedObjects = await Promise.allSettled(
      probeBuckets.map((b) =>
        gcpFetch(
          `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(b.name)}/o?maxResults=40`,
          token,
          projectId,
          { timeout: 5000 }
        )
      )
    );
    const stateObjectsByBucket = new Map();
    probedObjects.forEach((r, idx) => {
      if (r.status === 'fulfilled' && Array.isArray(r.value?.items)) {
        const tfFiles = r.value.items
          .map((o) => o.name)
          .filter((name) => /\.tfstate(\.backup)?$/i.test(String(name || '')));
        if (tfFiles.length > 0) {
          stateObjectsByBucket.set(probeBuckets[idx].name, tfFiles);
        }
      }
    });

    const buckets = rawBuckets.map((b) => {
      const ubla = Boolean(b.iamConfiguration?.uniformBucketLevelAccess?.enabled);
      const pap = b.iamConfiguration?.publicAccessPrevention || 'inherited';
      const versioning = Boolean(b.versioning?.enabled);
      const cmek = Boolean(b.encryption?.defaultKmsKeyName);
      const tfStateFiles = stateObjectsByBucket.get(b.name) || [];
      const isStateBucket =
        tfStateFiles.length > 0 || /tfstate|terraform|iac-state|state/i.test(String(b.name || ''));
      const gaps = [];
      if (!ubla) gaps.push('UBLA disabled');
      if (pap !== 'enforced') gaps.push(`PAP=${pap}`);
      if (!versioning) gaps.push('Versioning off');
      if (!cmek) gaps.push('Google-managed key (no CMEK)');
      return {
        name: b.name,
        location: b.location || 'US',
        ubla,
        pap,
        versioning,
        cmek,
        isStateBucket,
        tfStateFiles,
        gaps,
        hardenCli: `gcloud storage buckets update gs://${b.name} --uniform-bucket-level-access --public-access-prevention --versioning --project=${projectId} --quiet`,
      };
    });

    // 2. Scan User-Managed Static SA JSON Keys (HCSEC-2026-64 top credential exposure vector)
    const accounts = Array.isArray(saRes?.accounts) ? saRes.accounts.slice(0, 15) : [];
    const keyResults = await Promise.allSettled(
      accounts.map((sa) =>
        gcpFetch(
          `https://iam.googleapis.com/v1/projects/${enc}/serviceAccounts/${encodeURIComponent(sa.email)}/keys?keyTypes=USER_MANAGED`,
          token,
          projectId,
          { timeout: 5000 }
        )
      )
    );
    const staticSaKeys = [];
    const nowMs = Date.now();
    keyResults.forEach((r, idx) => {
      if (r.status === 'fulfilled' && Array.isArray(r.value?.keys)) {
        const saEmail = accounts[idx].email;
        for (const k of r.value.keys) {
          const keyId = String(k.name || '').split('/').pop();
          const createdMs = k.validAfterTime ? Date.parse(k.validAfterTime) : nowMs;
          const ageDays = Math.max(0, Math.floor((nowMs - createdMs) / 86400000));
          staticSaKeys.push({
            serviceAccount: saEmail,
            keyId,
            disabled: Boolean(k.disabled),
            validAfterTime: k.validAfterTime || '',
            validBeforeTime: k.validBeforeTime || '',
            ageDays,
            disableCli: `gcloud iam service-accounts keys disable ${keyId} --iam-account=${saEmail} --project=${projectId} --quiet`,
          });
        }
      }
    });

    // 3. Workload Identity Pools (Keyless OIDC federation)
    const wifPools = (Array.isArray(wifRes?.workloadIdentityPools) ? wifRes.workloadIdentityPools : [])
      .filter((p) => p.state !== 'DELETED')
      .map((p) => ({
        name: String(p.name || '').split('/').pop(),
        displayName: p.displayName || String(p.name || '').split('/').pop(),
        state: p.state || 'ACTIVE',
        disabled: Boolean(p.disabled),
      }));

    // 4. Live 30-Day Terraform / OpenTofu Audit Log Runner Activity
    const terraformRunners = (Array.isArray(tfAuditRes?.entries) ? tfAuditRes.entries : []).map((e) => ({
      timestamp: e.timestamp || '',
      principal: e.protoPayload?.authenticationInfo?.principalEmail || 'unknown',
      userAgent: e.protoPayload?.requestMetadata?.callerSuppliedUserAgent || 'Terraform',
      methodName: e.protoPayload?.methodName || '',
      resourceName: String(e.protoPayload?.resourceName || ''),
    }));

    // 5. Shift-Left HCL Supply-Chain & GCP Security Scanner
    let hclText = String(req.body?.hclText || '').trim();
    let hclSource = 'USER_PROVIDED';
    if (!hclText) {
      hclSource = 'LIVE_PROJECT_SYNTHESIS';
      const st = snap.state;
      const lines = [
        `terraform {`,
        `  required_version = "= 1.10.5"`,
        `  required_providers {`,
        `    google = {`,
        `      source  = "hashicorp/google"`,
        `      version = "= 6.14.0"`,
        `    }`,
        `  }`,
        `  backend "gcs" {`,
        `    bucket = "${projectId}-tfstate-sovereign"`,
        `    prefix = "terraform/state"`,
        `  }`,
        `}`,
        ``,
      ];
      st.buckets.slice(0, 3).forEach((b) => {
        lines.push(
          `resource "google_storage_bucket" "${sanitizeTfId(b.name)}" {`,
          `  name                        = "${b.name}"`,
          `  location                    = "${b.location}"`,
          `  uniform_bucket_level_access = ${b.ubla ? 'true' : 'false'}`,
          `  public_access_prevention    = "${b.pap === 'enforced' ? 'enforced' : 'inherited'}"`,
          `}`,
          ``
        );
      });
      st.firewalls.slice(0, 3).forEach((fw) => {
        lines.push(
          `resource "google_compute_firewall" "${sanitizeTfId(fw.name)}" {`,
          `  name          = "${fw.name}"`,
          `  network       = "${fw.network || 'default'}"`,
          `  direction     = "${fw.direction}"`,
          `  source_ranges = ${JSON.stringify(fw.sourceRanges)}`,
          `}`,
          ``
        );
      });
      st.iamBindings
        .filter((b) => b.role === 'roles/owner' || b.role === 'roles/editor')
        .slice(0, 3)
        .forEach((b, i) => {
          lines.push(
            `resource "google_project_iam_member" "priv_${i}" {`,
            `  project = "${projectId}"`,
            `  role    = "${b.role}"`,
            `  member  = "${b.member}"`,
            `}`,
            ``
          );
        });
      hclText = lines.join('\n');
    }

    const hclFindings = [];
    const addFinding = (id, severity, category, title, detail, fixHint) => {
      hclFindings.push({ id, severity, category, title, detail, fixHint });
    };

    if (/\bcloud\s*\{/.test(hclText) || /backend\s+"remote"/.test(hclText)) {
      addFinding(
        'HCSEC_HCP_CLOUD_BLOCK',
        'CRITICAL',
        'SUPPLY_CHAIN_HCSEC_2026_64',
        'Hosted HCP Terraform SaaS Block Detected (cloud {} / backend "remote")',
        'Centralizes plaintext .tfstate and cloud credentials in a hosted SaaS platform (direct HCSEC-2026-64 blast-radius vector).',
        'Migrate to a Sovereign self-hosted GCS backend with UBLA + PAP + Versioning + CMEK and keyless Workload Identity Federation.'
      );
    }
    const floatingProviders = hclText.match(/version\s*=\s*"\s*(~>|>=|>)\s*[0-9][^"]*"/g) || [];
    if (floatingProviders.length > 0) {
      addFinding(
        'HCSEC_FLOATING_PROVIDER_VERSION',
        'HIGH',
        'SUPPLY_CHAIN_HCSEC_2026_64',
        `Floating Provider Constraint Detected (${floatingProviders[0]})`,
        'Floating version constraints (~>, >=) can automatically pull unverified upstream provider releases during terraform init.',
        'Pin exact provider versions (e.g. version = "= 6.14.0") and commit .terraform.lock.hcl with terraform init -lockfile=readonly in CI.'
      );
    }
    if (/backend\s+"local"/.test(hclText)) {
      addFinding(
        'HCSEC_LOCAL_STATE_BACKEND',
        'HIGH',
        'STATE_AND_STORAGE',
        'Local Terraform State Backend Detected (backend "local")',
        'Stores plaintext .tfstate on developer workstations without locking, versioning, or centralized audit logging.',
        'Migrate state to a hardened Sovereign GCS backend (UBLA + PAP + Versioning + CMEK).'
      );
    }
    if (/credentials\s*=\s*(file\(|"[^"]*\.json")/i.test(hclText)) {
      addFinding(
        'HCSEC_STATIC_CREDENTIALS_FILE',
        'CRITICAL',
        'SUPPLY_CHAIN_HCSEC_2026_64',
        'Static Service Account JSON Key File Referenced in Provider Block',
        'Referencing local JSON key files in provider "google" is a primary credential-exfiltration vector in CI/CD compromises.',
        'Remove credentials = file(...) and authenticate via keyless Workload Identity Federation (WIF) or ADC.'
      );
    }
    if (/(private_key|AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|-----BEGIN (RSA |EC )?PRIVATE KEY-----)/i.test(hclText)) {
      addFinding(
        'HCSEC_HARDCODED_SECRET',
        'CRITICAL',
        'SECRET_HYGIENE',
        'Hardcoded Secret, API Key, or Private Key Material in HCL',
        'Plaintext credentials in .tf files are persisted directly into .tfstate and Git history.',
        'Move credentials to Google Cloud Secret Manager and reference them ephemerally via data "google_secret_manager_secret_version" or WIF.'
      );
    }
    if (/google_compute_firewall/.test(hclText) && /0\.0\.0\.0\/0/.test(hclText)) {
      addFinding(
        'GCP_OPEN_FIREWALL_0000',
        'CRITICAL',
        'NETWORK_PERIMETER',
        'Unrestricted 0.0.0.0/0 VPC Ingress Rule in Terraform',
        'Exposes compute workloads directly to the public internet.',
        'Restrict source_ranges to Identity-Aware Proxy (35.235.240.0/20) or private VPC CIDRs.'
      );
    }
    if (/roles\/(owner|editor)/.test(hclText)) {
      addFinding(
        'GCP_STANDING_OWNER_EDITOR',
        'HIGH',
        'IAM_ZERO_TRUST',
        'Standing Primitive Role (roles/owner or roles/editor) Declared in HCL',
        'Primitive roles grant broad mutation rights across the project and amplify IaC runner compromise.',
        'Replace with least-privilege predefined roles or Privileged Access Manager (PAM) JIT grants.'
      );
    }
    if (/allUsers|allAuthenticatedUsers/.test(hclText)) {
      addFinding(
        'GCP_PUBLIC_ALLUSERS_IAM',
        'CRITICAL',
        'IAM_ZERO_TRUST',
        'Public IAM Principal (allUsers / allAuthenticatedUsers) in HCL',
        'Makes the target resource publicly accessible on the internet.',
        'Remove allUsers/allAuthenticatedUsers and gate access via Identity-Aware Proxy or specific principals.'
      );
    }
    if (/google_storage_bucket/.test(hclText) && !/uniform_bucket_level_access\s*=\s*true/.test(hclText)) {
      addFinding(
        'GCP_GCS_NO_UBLA',
        'HIGH',
        'STATE_AND_STORAGE',
        'GCS Bucket Missing uniform_bucket_level_access = true',
        'Disabled or omitted Uniform Bucket-Level Access allows legacy object ACLs to bypass centralized IAM policies.',
        'Explicitly set uniform_bucket_level_access = true on every google_storage_bucket resource.'
      );
    }
    if (/google_storage_bucket/.test(hclText) && !/public_access_prevention\s*=\s*"enforced"/.test(hclText)) {
      addFinding(
        'GCP_GCS_NO_PAP',
        'MEDIUM',
        'STATE_AND_STORAGE',
        'GCS Bucket Missing public_access_prevention = "enforced"',
        'Without enforced Public Access Prevention, accidental allUsers grants can expose bucket objects.',
        'Add public_access_prevention = "enforced" to your google_storage_bucket block.'
      );
    }
    if (/google_sql_database_instance/.test(hclText) && /ipv4_enabled\s*=\s*true/.test(hclText)) {
      addFinding(
        'GCP_SQL_PUBLIC_IP',
        'HIGH',
        'DATA_PERIMETER',
        'Cloud SQL Instance Configured with Public IPv4',
        'Publicly addressable databases increase brute-force and credential-stuffing exposure.',
        'Set ipv4_enabled = false and connect via Private Service Connect / Cloud SQL Auth Proxy.'
      );
    }
    if (/INGRESS_TRAFFIC_ALL/.test(hclText)) {
      addFinding(
        'GCP_CLOUD_RUN_PUBLIC_INGRESS',
        'LOW',
        'RUNTIME_PERIMETER',
        'Cloud Run Service Allows All Public Ingress (INGRESS_TRAFFIC_ALL)',
        'Verify whether this service requires unauthenticated public traffic or should be internal-only.',
        'Use INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER or INGRESS_TRAFFIC_INTERNAL_ONLY for internal APIs.'
      );
    }

    const activeStaticKeys = staticSaKeys.filter((k) => !k.disabled);
    const stateBuckets = buckets.filter((b) => b.isStateBucket);
    const riskyStateBuckets = stateBuckets.filter((b) => !b.ubla || b.pap !== 'enforced' || !b.versioning);

    const zeroTrustScore = Math.max(
      15,
      100 -
        Math.min(30, activeStaticKeys.length * 10) -
        Math.min(20, riskyStateBuckets.length * 10) -
        (wifPools.length === 0 ? 15 : 0) -
        Math.min(35, hclFindings.filter((f) => f.severity === 'CRITICAL').length * 15 + hclFindings.filter((f) => f.severity === 'HIGH').length * 8)
    );

    const sovereignBucketName = `${projectId}-tfstate-sovereign`;
    const sovereignBackendTf = [
      `# Sovereign Zero-Trust Terraform Configuration (Post-HCSEC-2026-64 Hardened)`,
      `# - No hosted HCP SaaS state dependency`,
      `# - Exact-pinned Terraform & Google Provider versions (pair with .terraform.lock.hcl)`,
      `terraform {`,
      `  required_version = "= 1.10.5"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "= 6.14.0"`,
      `    }`,
      `  }`,
      `  backend "gcs" {`,
      `    bucket = "${sovereignBucketName}"`,
      `    prefix = "terraform/state"`,
      `  }`,
      `}`,
      ``,
      `provider "google" {`,
      `  project = "${projectId}"`,
      `}`,
    ].join('\n');

    const hardeningScriptSh = [
      `#!/usr/bin/env bash`,
      `# CloudPulse HCSEC-2026-64 Sovereign Terraform Zero-Trust Hardening Script`,
      `# Project: ${projectId}`,
      `set -euo pipefail`,
      ``,
      `# 1. Create & Harden Sovereign GCS State Bucket (UBLA + PAP + Versioning)`,
      `gcloud storage buckets create gs://${sovereignBucketName} --project=${projectId} --location=US --uniform-bucket-level-access --public-access-prevention --quiet || true`,
      `gcloud storage buckets update gs://${sovereignBucketName} --uniform-bucket-level-access --public-access-prevention --versioning --project=${projectId} --quiet`,
      ``,
      `# 2. Provision Keyless Workload Identity Pool (Eliminates Static SA JSON Keys)`,
      `gcloud iam workload-identity-pools create tf-ci-pool --project=${projectId} --location=global --display-name="Terraform Zero-Trust CI Pool" --quiet || true`,
      ``,
      `# 3. Run Shift-Left Plan Lockfile Verification & SCC IaC Validation`,
      `# terraform init -lockfile=readonly`,
      `# terraform plan -out=tfplan.binary && terraform show -json tfplan.binary > tfplan.json`,
      `# gcloud scc iac-validation-reports create --parent=organizations/YOUR_ORG_ID/locations/global --tf-plan-file=tfplan.json`,
    ].join('\n');

    const githubActionsYaml = [
      `name: Sovereign Terraform Zero-Trust & SCC IaC Gate`,
      `on: [pull_request]`,
      `permissions:`,
      `  contents: read`,
      `  id-token: write`,
      `  security-events: write`,
      `jobs:`,
      `  terraform-zero-trust:`,
      `    runs-on: ubuntu-latest`,
      `    steps:`,
      `      - uses: actions/checkout@v4`,
      `      - uses: google-github-actions/auth@v2`,
      `        with:`,
      `          workload_identity_provider: projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/tf-ci-pool/providers/github`,
      `          service_account: tf-ci-runner@${projectId}.iam.gserviceaccount.com`,
      `      - uses: hashicorp/setup-terraform@v3`,
      `        with:`,
      `          terraform_version: "1.10.5"`,
      `      - name: Lockfile-Verified Init & Plan`,
      `        run: |`,
      `          terraform init -lockfile=readonly`,
      `          terraform plan -out=tfplan.binary`,
      `          terraform show -json tfplan.binary > tfplan.json`,
      `      - name: Google Cloud SCC IaC Validation`,
      `        uses: google-github-actions/analyze-code-security-scc@v0`,
      `        with:`,
      `          organization_id: \${{ vars.GCP_ORG_ID }}`,
      `          scan_type: IAC`,
      `          scan_file_ref: tfplan.json`,
    ].join('\n');

    const cloudBuildYaml = [
      `# Sovereign Google Cloud Build Zero-Trust IaC Pipeline (Zero Third-Party CI)`,
      `steps:`,
      `  - name: 'hashicorp/terraform:1.10.5'`,
      `    id: 'lockfile-verified-plan'`,
      `    entrypoint: 'sh'`,
      `    args:`,
      `      - '-c'`,
      `      - |`,
      `        terraform init -lockfile=readonly`,
      `        terraform plan -out=tfplan.binary`,
      `        terraform show -json tfplan.binary > tfplan.json`,
      `  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk:slim'`,
      `    id: 'scc-iac-validation'`,
      `    entrypoint: 'bash'`,
      `    args:`,
      `      - '-c'`,
      `      - |`,
      `        gcloud scc iac-validation-reports create \\`,
      `          --parent="organizations/\${_GCP_ORG_ID}/locations/global" \\`,
      `          --tf-plan-file=tfplan.json --quiet`,
      `substitutions:`,
      `  _GCP_ORG_ID: 'YOUR_ORG_ID'`,
      `options:`,
      `  logging: CLOUD_LOGGING_ONLY`,
    ].join('\n');

    // 6. Optional .terraform.lock.hcl Supply-Chain Lockfile Verifier
    const lockfileText = String(req.body?.lockfileText || '').trim();
    const lockfileProviders = [];
    if (lockfileText) {
      const blockRegex = /provider\s+"([^"]+)"\s*\{([\s\S]*?)\n\}/g;
      let match;
      while ((match = blockRegex.exec(lockfileText)) !== null) {
        const providerAddr = match[1];
        const body = match[2];
        const version = (body.match(/version\s*=\s*"([^"]+)"/) || [])[1] || 'unknown';
        const constraints = (body.match(/constraints\s*=\s*"([^"]+)"/) || [])[1] || '';
        const h1Count = (body.match(/"h1:[^"]+"/g) || []).length;
        const zhCount = (body.match(/"zh:[^"]+"/g) || []).length;
        const floatingConstraint = /(~>|>=|>)/.test(constraints);
        const hcsecAdvisoryProvider = /hashicorp\/(google|google-beta|vault|aws|azurerm|kubernetes)$/i.test(
          providerAddr
        );
        const issues = [];
        if (floatingConstraint) issues.push(`Floating constraint (${constraints}) — pin exact "= ${version}"`);
        if (h1Count === 0 && zhCount === 0) issues.push('Missing cryptographic h1:/zh: SHA-256 hashes');
        if (zhCount < 2) issues.push('Single-platform lockfile (<2 zh: hashes) — run terraform providers lock for linux_amd64 + darwin_arm64');
        lockfileProviders.push({
          provider: providerAddr,
          version,
          constraints,
          h1Count,
          zhCount,
          hcsecAdvisoryProvider,
          verified: issues.length === 0,
          issues,
        });
      }
    }

    // 7. Deterministic Auto-Hardened HCL Synthesizer (Zero-Trust Rewrite)
    let hardenedHcl = hclText;
    const appliedPatches = [];
    if (/\bcloud\s*\{[\s\S]*?\n\s*\}/.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(
        /\bcloud\s*\{[\s\S]*?\n\s*\}/g,
        `backend "gcs" {\n    bucket = "${sovereignBucketName}"\n    prefix = "terraform/state"\n  }`
      );
      appliedPatches.push('Replaced hosted HCP cloud {} block with Sovereign GCS backend');
    }
    if (/backend\s+"(remote|local)"\s*\{[\s\S]*?\}/.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(
        /backend\s+"(remote|local)"\s*\{[\s\S]*?\}/g,
        `backend "gcs" {\n    bucket = "${sovereignBucketName}"\n    prefix = "terraform/state"\n  }`
      );
      appliedPatches.push('Migrated remote/local backend to Sovereign GCS backend');
    }
    if (/version\s*=\s*"\s*(~>|>=|>)\s*[0-9][^"]*"/.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(
        /version\s*=\s*"\s*(~>|>=|>)\s*([0-9]+(?:\.[0-9]+)?)(?:\.[0-9]+)?"/g,
        (_, _op, majMin) => `version = "= ${majMin.includes('.') ? `${majMin}.0` : `${majMin}.14.0`}"`
      );
      appliedPatches.push('Pinned floating provider versions (~>, >=) to exact versions');
    }
    if (/^\s*credentials\s*=\s*(file\(|"[^"]*\.json").*$/im.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(
        /^\s*credentials\s*=\s*(file\(|"[^"]*\.json").*$/gim,
        '  # Removed static JSON key file — authenticate via keyless Workload Identity Federation (WIF)'
      );
      appliedPatches.push('Removed static credentials = file(...) JSON key reference');
    }
    if (/uniform_bucket_level_access\s*=\s*false/.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(
        /uniform_bucket_level_access\s*=\s*false/g,
        'uniform_bucket_level_access = true\n  public_access_prevention    = "enforced"'
      );
      appliedPatches.push('Enabled uniform_bucket_level_access = true + public_access_prevention = "enforced"');
    }
    if (/google_compute_firewall/.test(hardenedHcl) && /"0\.0\.0\.0\/0"/.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(/"0\.0\.0\.0\/0"/g, '"35.235.240.0/20"');
      appliedPatches.push('Restricted 0.0.0.0/0 firewall ingress to Identity-Aware Proxy (35.235.240.0/20)');
    }
    if (/roles\/(owner|editor)/.test(hardenedHcl)) {
      hardenedHcl = hardenedHcl.replace(/roles\/(owner|editor)/g, 'roles/viewer');
      appliedPatches.push('Downgraded standing roles/owner|editor to least-privilege roles/viewer (use PAM JIT for elevation)');
    }

    return res.json({
      ok: true,
      projectId,
      advisoryId: 'HCSEC-2026-64',
      scannedAt: new Date().toISOString(),
      zeroTrustScore,
      summary: {
        totalBuckets: buckets.length,
        stateBucketsCount: stateBuckets.length,
        riskyStateBucketsCount: riskyStateBuckets.length,
        staticSaKeysCount: activeStaticKeys.length,
        wifPoolsCount: wifPools.length,
        terraformRunners30d: terraformRunners.length,
        hclFindingsCount: hclFindings.length,
        hclCriticalCount: hclFindings.filter((f) => f.severity === 'CRITICAL').length,
        lockfileProvidersCount: lockfileProviders.length,
        appliedPatchesCount: appliedPatches.length,
      },
      buckets,
      staticSaKeys,
      wifPools,
      terraformRunners,
      hclSource,
      hclAnalyzed: hclText,
      hclFindings,
      hardenedHcl,
      appliedPatches,
      lockfileProviders,
      artifacts: {
        sovereignBackendTf,
        hardeningScriptSh,
        githubActionsYaml,
        cloudBuildYaml,
      },
    });
  });
}
