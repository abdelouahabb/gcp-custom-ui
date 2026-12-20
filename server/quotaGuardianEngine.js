/**
 * Pure, deterministic GCP Quota & Capacity "Will My Deploy Fail?" Pre-Flight Engine
 * (Zero I/O, 100% unit-testable).
 */

export function evaluateQuotaHotspots(quotas = []) {
  const normalized = (Array.isArray(quotas) ? quotas : [])
    .map((q) => {
      const limit = Number(q.limit || 0);
      const usage = Number(q.usage || 0);
      const pct = limit > 0 ? Math.round((usage / limit) * 1000) / 10 : 0;
      const status =
        limit > 0 && pct >= 85
          ? 'CRITICAL'
          : limit > 0 && pct >= 65
            ? 'WARNING'
            : 'HEALTHY';
      return {
        scope: q.scope || 'global',
        metric: String(q.metric || '').trim(),
        usage,
        limit,
        headroom: Math.max(0, limit - usage),
        pct,
        status,
      };
    })
    .filter((q) => q.metric && q.limit > 0)
    .sort((a, b) => {
      if (b.pct !== a.pct) return b.pct - a.pct;
      return b.usage - a.usage;
    });

  return {
    totalTracked: normalized.length,
    criticalCount: normalized.filter((q) => q.status === 'CRITICAL').length,
    warningCount: normalized.filter((q) => q.status === 'WARNING').length,
    activeUsageCount: normalized.filter((q) => q.usage > 0).length,
    hotspots: normalized.slice(0, 30),
  };
}

export function simulateDeployPreflight({
  projectId,
  region = 'us-central1',
  regionalQuotas = [],
  plan = {},
}) {
  const checksSpec = [
    { metric: 'CPUS', label: 'Regional vCPUs (CPUS)', delta: Number(plan.vcpus || 0) },
    { metric: 'INSTANCES', label: 'VM Instances (INSTANCES)', delta: Number(plan.instances || 0) },
    { metric: 'IN_USE_ADDRESSES', label: 'In-Use Static/Ephemeral IPs', delta: Number(plan.ips || 0) },
    { metric: 'SSD_TOTAL_GB', label: 'Regional SSD Storage (GB)', delta: Number(plan.ssdGb || 0) },
    { metric: 'GPUS_ALL_REGIONS', label: 'GPUs (NVIDIA_L4 / GPUS)', delta: Number(plan.gpus || 0), fallbackMetrics: ['NVIDIA_L4_GPUS', 'NVIDIA_T4_GPUS', 'NVIDIA_A100_GPUS'] },
  ].filter((c) => c.delta > 0);

  const byMetric = new Map();
  for (const q of Array.isArray(regionalQuotas) ? regionalQuotas : []) {
    if (q?.metric) byMetric.set(String(q.metric).toUpperCase(), q);
  }

  const results = checksSpec.map((spec) => {
    let found = byMetric.get(spec.metric.toUpperCase());
    if (!found && Array.isArray(spec.fallbackMetrics)) {
      for (const fm of spec.fallbackMetrics) {
        if (byMetric.has(fm)) {
          found = byMetric.get(fm);
          break;
        }
      }
    }
    const usage = Number(found?.usage || 0);
    const limit = Number(found?.limit ?? 0);
    const projected = usage + spec.delta;
    const willFail = found ? projected > limit : false;
    const projectedPct = limit > 0 ? Math.round((projected / limit) * 1000) / 10 : 0;
    const deficit = willFail ? projected - limit : 0;
    const requestedNewLimit = willFail ? Math.ceil(projected * 1.25) : limit;
    const metricName = found?.metric || spec.metric;

    return {
      metric: metricName,
      label: spec.label,
      foundInRegion: Boolean(found),
      currentUsage: usage,
      requestedDelta: spec.delta,
      projectedUsage: projected,
      limit,
      projectedPct,
      willFail,
      deficit,
      status: !found
        ? 'UNMAPPED'
        : willFail
          ? 'WILL_FAIL'
          : projectedPct >= 85
            ? 'TIGHT_HEADROOM'
            : 'PASS',
      increaseCli: willFail
        ? `gcloud beta quotas preferences create --project=${projectId} --service=compute.googleapis.com --quota-id=${metricName} --preferred-value=${requestedNewLimit} --dimensions=region=${region} --justification="Pre-flight scale-up capacity request via CloudPulse" --quiet`
        : null,
    };
  });

  const blockers = results.filter((r) => r.willFail);
  const overallVerdict = blockers.length > 0 ? 'WILL_FAIL' : 'PASS';
  const summary =
    blockers.length > 0
      ? `Deploy in ${region} WILL FAIL with QUOTA_EXCEEDED on ${blockers.length} quota(s): ${blockers.map((b) => `${b.metric} (need ${b.projectedUsage}, limit ${b.limit})`).join(', ')}.`
      : `All ${results.length} checked quota(s) in ${region} have sufficient headroom for this deployment.`;

  return {
    overallVerdict,
    region,
    summary,
    blockerCount: blockers.length,
    checks: results,
    verifyRegionCli: `gcloud compute regions describe ${region} --project=${projectId} --format="table(quotas.metric,quotas.usage,quotas.limit)" --quiet`,
  };
}
