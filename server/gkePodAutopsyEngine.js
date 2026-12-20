/**
 * Pure, deterministic GKE "Why Is My Pod Pending / CrashLoopBackOff?" Autopsy Engine
 * (Zero I/O, 100% unit-testable).
 */

export function analyzeGkePodAutopsy({
  projectId,
  clusterName,
  location = 'us-central1',
  namespace = '',
  clusterSpec = null,
  logs = [],
}) {
  const safeCluster = String(clusterName || 'cluster').trim();
  const safeLoc = String(location || 'us-central1').trim();
  const nsFlag = namespace ? `-n ${namespace}` : '--all-namespaces';
  const isAutopilot = Boolean(clusterSpec?.autopilot?.enabled);
  const workloadIdentityPool = clusterSpec?.workloadIdentityConfig?.workloadPool || '';
  const clusterStatus = clusterSpec?.status || 'UNKNOWN';
  const nodePools = Array.isArray(clusterSpec?.nodePools) ? clusterSpec.nodePools : [];
  const k8sVersion = clusterSpec?.currentMasterVersion || '';

  const logEntries = (Array.isArray(logs) ? logs : []).map((l) => ({
    timestamp: l.timestamp || '',
    severity: l.severity || 'WARNING',
    namespace: l.namespace || 'default',
    podName: l.podName || '',
    containerName: l.containerName || '',
    message: String(l.message || '').trim(),
  }));

  const findings = [];
  let iamHandoff = null;
  let quotaHandoff = false;

  // 1. ImagePullBackOff / Artifact Registry 403
  const imagePullLogs = logEntries.filter((l) =>
    /ImagePullBackOff|ErrImagePull|Failed to pull image|artifactregistry\.repositories\.downloadArtifacts|unauthorized: failed to pull/i.test(
      l.message
    )
  );
  if (imagePullLogs.length > 0) {
    iamHandoff = {
      errorText: imagePullLogs[0].message.slice(0, 380),
      permission: 'artifactregistry.repositories.downloadArtifacts',
      principal: '',
      source: 'GKE_POD_AUTOPSY',
    };
    findings.push({
      code: 'IMAGE_PULL_BACKOFF',
      severity: 'CRITICAL',
      title: `ImagePullBackOff / Artifact Registry Access Denied (${imagePullLogs.length} events)`,
      sampleLog: imagePullLogs[0].message.slice(0, 260),
      explanation:
        'GKE nodes cannot pull the container image. Usually caused by missing roles/artifactregistry.reader on the GKE node Service Account or a mistyped image tag.',
      fixCli: `gcloud container clusters get-credentials ${safeCluster} --location=${safeLoc} --project=${projectId} && kubectl describe pod ${imagePullLogs[0].podName || '<POD>'} -n ${imagePullLogs[0].namespace || 'default'}`,
    });
  }

  // 2. OOMKilled (Exit Code 137)
  const oomLogs = logEntries.filter((l) =>
    /OOMKilled|Exit Code:\s*137|exit code 137|Out of memory|memory cgroup out of memory/i.test(
      l.message
    )
  );
  if (oomLogs.length > 0) {
    findings.push({
      code: 'OOM_KILLED_137',
      severity: 'CRITICAL',
      title: `Container OOMKilled — Exit Code 137 (${oomLogs.length} events)`,
      sampleLog: oomLogs[0].message.slice(0, 260),
      explanation:
        'Kubernetes killed the container because it exceeded its memory limit. Raise resources.limits.memory on the Deployment or inspect for memory leaks.',
      fixCli: `kubectl get pods ${nsFlag} -o jsonpath='{range .items[*]}{.metadata.name}{"\\t"}{.status.containerStatuses[*].lastState.terminated.reason}{"\\n"}{end}'`,
    });
  }

  // 3. CrashLoopBackOff / Startup & Liveness Probe Failure
  const crashLogs = logEntries.filter((l) =>
    /CrashLoopBackOff|Back-off restarting failed container|Liveness probe failed|Readiness probe failed|Startup probe failed/i.test(
      l.message
    )
  );
  if (crashLogs.length > 0) {
    findings.push({
      code: 'CRASH_LOOP_BACKOFF',
      severity: 'CRITICAL',
      title: `CrashLoopBackOff / Health Probe Failure (${crashLogs.length} events)`,
      sampleLog: crashLogs[0].message.slice(0, 260),
      explanation:
        'The container is crashing shortly after start or failing its liveness/readiness probe. Inspect the previous container logs (--previous) and verify initialDelaySeconds.',
      fixCli: `kubectl logs ${crashLogs[0].podName || '<POD>'} -n ${crashLogs[0].namespace || 'default'} --previous --tail=80`,
    });
  }

  // 4. Unschedulable / Insufficient CPU, Memory, or GPU Capacity
  const pendingLogs = logEntries.filter((l) =>
    /Insufficient cpu|Insufficient memory|Insufficient nvidia\.com\/gpu|nodes are available|FailedScheduling|Unschedulable|QUOTA_EXCEEDED/i.test(
      l.message
    )
  );
  if (pendingLogs.length > 0) {
    quotaHandoff = true;
    findings.push({
      code: 'POD_UNSCHEDULABLE_CAPACITY',
      severity: 'HIGH',
      title: `Pending / Unschedulable Pod — Node or Regional Quota Exhausted (${pendingLogs.length} events)`,
      sampleLog: pendingLogs[0].message.slice(0, 260),
      explanation:
        'The scheduler cannot place the pod due to insufficient CPU/memory/GPU on existing nodes or a regional GCP quota limit blocking Cluster Autoscaler.',
      fixCli: `kubectl get events ${nsFlag} --field-selector reason=FailedScheduling --sort-by='.lastTimestamp'`,
    });
  }

  // 5. Workload Identity / Runtime GCP 403 Permission Denied
  const wiLogs = logEntries.filter(
    (l) =>
      !/ImagePullBackOff|ErrImagePull/i.test(l.message) &&
      /\b(403|PERMISSION_DENIED|workload identity|Unable to generate access token|does not have .* permission)\b/i.test(
        l.message
      )
  );
  if (wiLogs.length > 0) {
    const sample = wiLogs[0].message;
    const permMatch = sample.match(/([a-z][a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)/);
    const detectedPerm =
      permMatch && !/googleapis\.com|gserviceaccount\.com/i.test(permMatch[1])
        ? permMatch[1]
        : '';
    if (!iamHandoff) {
      iamHandoff = {
        errorText: sample.slice(0, 380),
        permission: detectedPerm,
        principal: '',
        source: 'GKE_POD_AUTOPSY',
      };
    }
    findings.push({
      code: 'WORKLOAD_IDENTITY_403',
      severity: 'HIGH',
      title: `Workload Identity / Pod GCP 403 PERMISSION_DENIED${detectedPerm ? ` (${detectedPerm})` : ''}`,
      sampleLog: sample.slice(0, 260),
      explanation:
        'A running pod received 403 PERMISSION_DENIED calling a Google Cloud API. Verify the KSA → GSA iam.gke.io/gcp-service-account annotation and least-privilege GSA role.',
      fixCli: `kubectl get serviceaccounts ${nsFlag} -o custom-columns=NAMESPACE:.metadata.namespace,NAME:.metadata.name,GSA:.metadata.annotations.'iam\\.gke\\.io/gcp-service-account'`,
    });
  }

  // 6. Cluster Config Check: Workload Identity Disabled on Standard Cluster
  if (clusterSpec && !isAutopilot && !workloadIdentityPool) {
    findings.push({
      code: 'WORKLOAD_IDENTITY_DISABLED',
      severity: 'MEDIUM',
      title: 'Workload Identity Federation for GKE Is Disabled',
      sampleLog: '',
      explanation:
        'Pods inherit the node VM Service Account instead of per-workload least-privilege GSAs. Enable Workload Identity to eliminate static JSON keys.',
      fixCli: `gcloud container clusters update ${safeCluster} --project=${projectId} --location=${safeLoc} --workload-pool=${projectId}.svc.id.goog --quiet`,
    });
  }

  const overallStatus = findings.some((f) => f.severity === 'CRITICAL')
    ? 'CRITICAL_CRASH'
    : findings.some((f) => f.severity === 'HIGH')
      ? 'DEGRADED'
      : findings.length > 0
        ? 'OPTIMIZABLE'
        : 'HEALTHY';

  return {
    overallStatus,
    clusterSummary: {
      clusterName: safeCluster,
      location: safeLoc,
      mode: isAutopilot ? 'Autopilot' : 'Standard',
      status: clusterStatus,
      k8sVersion: k8sVersion || 'N/A',
      nodePoolCount: nodePools.length,
      workloadIdentityPool: workloadIdentityPool || 'Disabled',
    },
    findings,
    iamHandoff,
    quotaHandoff,
    errorLogCount: logEntries.filter((l) => l.severity === 'ERROR' || l.severity === 'CRITICAL').length,
    recentLogs: logEntries.slice(0, 15),
    getCredentialsCli: `gcloud container clusters get-credentials ${safeCluster} --location=${safeLoc} --project=${projectId} --quiet`,
  };
}
