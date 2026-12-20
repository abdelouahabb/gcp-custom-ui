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
}
