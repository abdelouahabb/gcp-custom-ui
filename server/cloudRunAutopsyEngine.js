/**
 * Pure, deterministic Cloud Run "Why Did My Revision Crash / Cold-Start?" Autopsy Engine
 * (Zero I/O, 100% unit-testable).
 */

function parseMemoryMi(memStr = '512Mi') {
  const s = String(memStr || '512Mi').trim();
  const gi = s.match(/^(\d+(?:\.\d+)?)Gi$/i);
  if (gi) return Math.round(Number(gi[1]) * 1024);
  const mi = s.match(/^(\d+(?:\.\d+)?)Mi$/i);
  if (mi) return Math.round(Number(mi[1]));
  return 512;
}

function nextMemoryStep(currentMi = 512) {
  if (currentMi < 512) return '512Mi';
  if (currentMi < 1024) return '1Gi';
  if (currentMi < 2048) return '2Gi';
  if (currentMi < 4096) return '4Gi';
  return '8Gi';
}

export function analyzeCloudRunAutopsy({
  projectId,
  serviceName,
  region = 'us-central1',
  serviceSpec = null,
  revisions = [],
  logs = [],
}) {
  const tpl = serviceSpec?.template || {};
  const container = Array.isArray(tpl.containers) ? tpl.containers[0] || {} : {};
  const limits = container?.resources?.limits || {};
  const memory = limits.memory || '512Mi';
  const cpu = limits.cpu || '1';
  const memoryMi = parseMemoryMi(memory);
  const scaling = tpl.scaling || {};
  const minInstances = Number(scaling.minInstanceCount || 0);
  const maxInstances = Number(scaling.maxInstanceCount || 100);
  const concurrency = Number(tpl.maxInstanceRequestConcurrency || 80);
  const serviceAccount = tpl.serviceAccount || '';
  const startupCpuBoost = Boolean(container?.resources?.startupCpuBoost);
  const cpuIdle = container?.resources?.cpuIdle !== false;

  const logTexts = (Array.isArray(logs) ? logs : []).map((l) => ({
    timestamp: l.timestamp || '',
    severity: l.severity || 'INFO',
    message: String(l.message || l.textPayload || '').trim(),
    revision: l.revision || '',
    httpStatus: Number(l.httpStatus || 0),
  }));

  const findings = [];
  let iamHandoff = null;
  let vpcHandoff = false;

  // 1. OOMKilled / Memory Limit Exceeded
  const oomLogs = logTexts.filter((l) =>
    /Memory limit of .* exceeded|Out of memory|OOMKilled|exit code 137|SIGKILL/i.test(l.message)
  );
  if (oomLogs.length > 0) {
    const nextMem = nextMemoryStep(memoryMi);
    findings.push({
      code: 'OOM_KILLED',
      severity: 'CRITICAL',
      title: `Container OOMKilled (Memory limit ${memory} exceeded)`,
      evidenceCount: oomLogs.length,
      sampleLog: oomLogs[0].message.slice(0, 260),
      explanation: `Cloud Run terminated your container (${oomLogs.length} event${oomLogs.length > 1 ? 's' : ''}) for exceeding ${memory}. Increase memory to ${nextMem} or reduce per-instance concurrency (${concurrency}).`,
      fixCli: `gcloud run services update ${serviceName} --project=${projectId} --region=${region} --memory=${nextMem} --quiet`,
    });
  }

  // 2. Startup Probe / PORT Binding Timeout
  const portLogs = logTexts.filter((l) =>
    /failed to start and then listen on the port|PORT environment variable|startup probe failed|Container called exit\(1\)/i.test(
      l.message
    )
  );
  if (portLogs.length > 0) {
    findings.push({
      code: 'PORT_BIND_TIMEOUT',
      severity: 'CRITICAL',
      title: 'Container Failed to Bind $PORT / Startup Probe Timeout',
      evidenceCount: portLogs.length,
      sampleLog: portLogs[0].message.slice(0, 260),
      explanation:
        'Cloud Run expects the process to listen on 0.0.0.0:$PORT (default 8080) before the startup timeout. Enable Startup CPU Boost and verify your server binds 0.0.0.0 rather than 127.0.0.1.',
      fixCli: `gcloud run services update ${serviceName} --project=${projectId} --region=${region} --cpu-boost --port=8080 --quiet`,
    });
  }

  // 3. IAM 403 / Secret Manager / Cloud SQL Permission Denied
  const iamLogs = logTexts.filter(
    (l) =>
      l.httpStatus === 403 ||
      /\b(403|PERMISSION_DENIED|Access Denied|Permission\s+['"`]?[a-z0-9._]+['"`]?\s+denied|does not have .* permission|secretmanager\.versions\.access)\b/i.test(
        l.message
      )
  );
  if (iamLogs.length > 0) {
    const sample = iamLogs[0].message;
    const permMatch = sample.match(/([a-z][a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)/);
    const detectedPerm =
      permMatch && !/googleapis\.com|gserviceaccount\.com/i.test(permMatch[1])
        ? permMatch[1]
        : '';
    iamHandoff = {
      errorText: sample.slice(0, 400),
      permission: detectedPerm,
      principal: serviceAccount
        ? serviceAccount.includes(':')
          ? serviceAccount
          : `serviceAccount:${serviceAccount}`
        : '',
      source: 'CLOUD_RUN_AUTOPSY',
    };
    findings.push({
      code: 'IAM_403_PERMISSION_DENIED',
      severity: 'HIGH',
      title: `Runtime IAM 403 PERMISSION_DENIED${detectedPerm ? ` (${detectedPerm})` : ''}`,
      evidenceCount: iamLogs.length,
      sampleLog: sample.slice(0, 260),
      explanation: `The Cloud Run runtime Service Account (${serviceAccount || 'default compute SA'}) is missing an IAM permission. Send directly to the IAM Debugger for a surgical least-privilege role fix.`,
      fixCli: `gcloud run services describe ${serviceName} --project=${projectId} --region=${region} --format="value(spec.template.spec.serviceAccountName)" --quiet`,
    });
  }

  // 4. VPC Egress / Database Connection Timeout
  const vpcLogs = logTexts.filter((l) =>
    /ETIMEDOUT|ECONNREFUSED|ENETUNREACH|VPC connector|Direct VPC egress|connection timed out/i.test(
      l.message
    )
  );
  if (vpcLogs.length > 0) {
    vpcHandoff = true;
    findings.push({
      code: 'VPC_EGRESS_TIMEOUT',
      severity: 'HIGH',
      title: 'Private VPC / Database Connection Timeout',
      evidenceCount: vpcLogs.length,
      sampleLog: vpcLogs[0].message.slice(0, 260),
      explanation:
        'Requests to private IPs (AlloyDB, Cloud SQL, Redis, internal VMs) are timing out. Check Direct VPC Egress / Serverless VPC Connector and VPC ingress firewall rules.',
      fixCli: `gcloud run services describe ${serviceName} --project=${projectId} --region=${region} --format="yaml(spec.template.metadata.annotations)" --quiet`,
    });
  }

  // 5. 503 / 429 Concurrency & Max-Instances Saturation
  const satLogs = logTexts.filter(
    (l) =>
      l.httpStatus === 503 ||
      l.httpStatus === 429 ||
      /request was aborted|max-instances|The request failed because either the HTTP response was malformed|no available instance/i.test(
        l.message
      )
  );
  if (satLogs.length > 0) {
    const nextMax = Math.min(Math.max(maxInstances * 2, 20), 1000);
    findings.push({
      code: 'CONCURRENCY_503_SATURATION',
      severity: 'HIGH',
      title: '503 / 429 Instance Saturation or Aborted Requests',
      evidenceCount: satLogs.length,
      sampleLog: satLogs[0].message.slice(0, 260),
      explanation: `Traffic hit instance saturation (${satLogs.length} 503/429/abort events). Raise --max-instances (currently ${maxInstances}) or lower --concurrency (${concurrency}).`,
      fixCli: `gcloud run services update ${serviceName} --project=${projectId} --region=${region} --max-instances=${nextMax} --quiet`,
    });
  }

  // 6. Cold-Start Optimization Risk (Spec-based, deterministic even with 0 crash logs)
  if (minInstances === 0 && !startupCpuBoost) {
    findings.push({
      code: 'COLD_START_BOTTLENECK',
      severity: 'MEDIUM',
      title: 'Cold-Start Risk: min-instances=0 & Startup CPU Boost Disabled',
      evidenceCount: 0,
      sampleLog: '',
      explanation:
        'Scale-to-zero saves cost, but without --cpu-boost (or --min-instances=1 for latency-sensitive APIs), first-request latency can spike 2–8s.',
      fixCli: `gcloud run services update ${serviceName} --project=${projectId} --region=${region} --cpu-boost --quiet`,
    });
  }

  // Identify last healthy ready revision for 1-click rollback + compute Revision-to-Revision Diff
  const readyRevisions = (Array.isArray(revisions) ? revisions : [])
    .map((r) => {
      const shortName = String(r.name || '').split('/').pop() || '';
      const readyCond = (r.conditions || []).find((c) => c.type === 'Ready');
      const revContainer = Array.isArray(r.containers) ? r.containers[0] || {} : {};
      const revLimits = revContainer?.resources?.limits || {};
      const revEnvKeys = Array.isArray(revContainer.env)
        ? revContainer.env.map((e) => e?.name).filter(Boolean).sort()
        : [];
      return {
        name: shortName,
        createTime: r.createTime || '',
        ready: readyCond?.state === 'CONDITION_SUCCEEDED' || readyCond?.status === 'True',
        message: readyCond?.message || '',
        image: revContainer.image || '',
        memory: revLimits.memory || '',
        cpu: revLimits.cpu || '',
        concurrency: Number(r.maxInstanceRequestConcurrency || 0),
        serviceAccount: r.serviceAccount || '',
        envKeys: revEnvKeys,
      };
    })
    .filter((r) => r.name);

  const latestRev = readyRevisions[0] || null;
  const lastHealthyRevObj = readyRevisions.find((r) => r.ready) || null;
  const compareTarget =
    latestRev && lastHealthyRevObj && latestRev.name !== lastHealthyRevObj.name
      ? lastHealthyRevObj
      : readyRevisions[1] || null;

  const revisionDiff = [];
  if (latestRev && compareTarget) {
    if (latestRev.image && compareTarget.image && latestRev.image !== compareTarget.image) {
      revisionDiff.push({ field: 'Container Image', before: compareTarget.image, after: latestRev.image });
    }
    if (latestRev.memory && compareTarget.memory && latestRev.memory !== compareTarget.memory) {
      revisionDiff.push({ field: 'Memory Limit', before: compareTarget.memory, after: latestRev.memory });
    }
    if (latestRev.cpu && compareTarget.cpu && latestRev.cpu !== compareTarget.cpu) {
      revisionDiff.push({ field: 'CPU Limit', before: compareTarget.cpu, after: latestRev.cpu });
    }
    if (latestRev.concurrency && compareTarget.concurrency && latestRev.concurrency !== compareTarget.concurrency) {
      revisionDiff.push({ field: 'Max Concurrency', before: String(compareTarget.concurrency), after: String(latestRev.concurrency) });
    }
    if (latestRev.serviceAccount !== compareTarget.serviceAccount) {
      revisionDiff.push({
        field: 'Service Account',
        before: compareTarget.serviceAccount || '(default)',
        after: latestRev.serviceAccount || '(default)',
      });
    }
    const addedEnvs = latestRev.envKeys.filter((k) => !compareTarget.envKeys.includes(k));
    const removedEnvs = compareTarget.envKeys.filter((k) => !latestRev.envKeys.includes(k));
    if (addedEnvs.length > 0 || removedEnvs.length > 0) {
      revisionDiff.push({
        field: 'Env Vars Changed',
        before: removedEnvs.length ? `Removed: ${removedEnvs.join(', ')}` : '—',
        after: addedEnvs.length ? `Added: ${addedEnvs.join(', ')}` : '—',
      });
    }
  }

  const lastHealthyRev = lastHealthyRevObj?.name || null;
  const rollbackCli = lastHealthyRev
    ? `gcloud run services update-traffic ${serviceName} --project=${projectId} --region=${region} --to-revisions=${lastHealthyRev}=100 --quiet`
    : null;

  // Extract live Runtime Dependency X-Ray (Secrets, Cloud SQL sockets, VPC Egress, Ingress)
  const secretRefs = new Set();
  for (const e of Array.isArray(container.env) ? container.env : []) {
    if (e?.valueSource?.secretKeyRef?.secret) {
      secretRefs.add(String(e.valueSource.secretKeyRef.secret));
    }
  }
  const cloudSqlInstances = [];
  for (const v of Array.isArray(tpl.volumes) ? tpl.volumes : []) {
    if (v?.secret?.secret) secretRefs.add(String(v.secret.secret));
    if (Array.isArray(v?.cloudSqlInstance?.instances)) {
      for (const inst of v.cloudSqlInstance.instances) cloudSqlInstances.push(String(inst));
    }
  }
  const vpcAccess = tpl.vpcAccess || {};
  const vpcMode = vpcAccess.connector
    ? `VPC Connector (${String(vpcAccess.connector).split('/').pop()})`
    : Array.isArray(vpcAccess.networkInterfaces) && vpcAccess.networkInterfaces.length > 0
      ? `Direct VPC Egress (${vpcAccess.networkInterfaces[0]?.network || 'default'})`
      : 'None (Public Egress)';
  const vpcEgressPolicy = vpcAccess.egress || 'PRIVATE_RANGES_ONLY';
  const ingressPolicy = serviceSpec?.ingress || 'INGRESS_TRAFFIC_ALL';

  const overallStatus = findings.some((f) => f.severity === 'CRITICAL')
    ? 'CRITICAL_CRASH'
    : findings.some((f) => f.severity === 'HIGH')
      ? 'DEGRADED'
      : findings.length > 0
        ? 'OPTIMIZABLE'
        : 'HEALTHY';

  return {
    overallStatus,
    specSummary: {
      serviceName,
      region,
      memory,
      cpu,
      minInstances,
      maxInstances,
      concurrency,
      startupCpuBoost,
      cpuIdle,
      serviceAccount: serviceAccount || '(default Compute Engine SA)',
      uri: serviceSpec?.uri || '',
      image: container.image || '',
    },
    dependencies: {
      secrets: [...secretRefs],
      cloudSqlInstances,
      vpcMode,
      vpcEgressPolicy,
      ingressPolicy,
    },
    findings,
    readyRevisions: readyRevisions.slice(0, 6),
    revisionDiff: {
      latestRevision: latestRev?.name || null,
      comparedRevision: compareTarget?.name || null,
      changes: revisionDiff,
    },
    lastHealthyRev,
    rollbackCli,
    iamHandoff,
    vpcHandoff,
    errorLogCount: logTexts.filter((l) => l.severity === 'ERROR' || l.severity === 'CRITICAL' || l.httpStatus >= 500).length,
    recentErrorLogs: logTexts.slice(0, 15),
  };
}
