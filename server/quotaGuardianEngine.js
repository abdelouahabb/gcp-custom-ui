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
    hotspots: normalized.slice(0, 250),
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
  const allUnmapped = results.length > 0 && results.every((r) => !r.foundInRegion);
  const overallVerdict = allUnmapped
    ? 'UNVERIFIED'
    : blockers.length > 0
      ? 'WILL_FAIL'
      : 'PASS';
  const summary = allUnmapped
    ? `Could not verify quotas in ${region} — Compute Engine API returned 0 quotas for this project/region (enable compute.googleapis.com first).`
    : blockers.length > 0
      ? `Deploy in ${region} WILL FAIL with QUOTA_EXCEEDED on ${blockers.length} quota(s): ${blockers.map((b) => `${b.metric} (need ${b.projectedUsage}, limit ${b.limit})`).join(', ')}.`
      : `All ${results.length} checked quota(s) in ${region} have sufficient headroom for this deployment.`;

  return {
    overallVerdict,
    region,
    summary,
    blockerCount: blockers.length,
    checks: results,
    consolidatedIncreaseCli: blockers.map((b) => b.increaseCli).filter(Boolean).join('\n'),
    ciQuotaGateScript: buildCiQuotaGateScript({ projectId, region, plan }),
    verifyRegionCli: `gcloud compute regions describe ${region} --project=${projectId} --format="table(quotas.metric,quotas.usage,quotas.limit)" --quiet`,
  };
}

/**
 * Evaluates a deployment plan against EVERY live GCP region and ranks ready regions
 * by available vCPU / instance headroom so engineers can deploy immediately without waiting.
 */
export function findBestFitRegions({ projectId, allRegionsData = [], globalQuotas = [], plan = {} }) {
  const candidates = (Array.isArray(allRegionsData) ? allRegionsData : [])
    .map((reg) => {
      const regName = String(reg?.name || '').trim();
      if (!regName) return null;
      const merged = [
        ...(Array.isArray(reg.quotas) ? reg.quotas : []),
        ...(Array.isArray(globalQuotas) ? globalQuotas : []),
      ];
      const sim = simulateDeployPreflight({
        projectId,
        region: regName,
        regionalQuotas: merged,
        plan,
      });
      const cpuQ = (reg.quotas || []).find((q) => String(q.metric).toUpperCase() === 'CPUS');
      const cpuHeadroom = cpuQ ? Math.max(0, Number(cpuQ.limit || 0) - Number(cpuQ.usage || 0)) : 0;
      return {
        region: regName,
        pass: sim.overallVerdict === 'PASS',
        blockerCount: sim.blockerCount,
        cpuHeadroom,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.pass !== b.pass) return a.pass ? -1 : 1;
      return b.cpuHeadroom - a.cpuHeadroom;
    });

  return {
    readyRegionCount: candidates.filter((c) => c.pass).length,
    totalRegionsEvaluated: candidates.length,
    topReadyRegions: candidates.filter((c) => c.pass).slice(0, 8),
  };
}

export function buildCiQuotaGateScript({ projectId, region = 'us-central1', plan = {} }) {
  const safeRegion = String(region || 'us-central1').replace(/[^a-z0-9-]/gi, '');
  const reqVcpu = Number(plan.vcpus || 0);
  const reqInst = Number(plan.instances || 0);
  const reqIps = Number(plan.ips || 0);
  const reqSsd = Number(plan.ssdGb || 0);
  const reqGpus = Number(plan.gpus || 0);
  return [
    `#!/usr/bin/env bash`,
    `# CloudPulse GCP Quota Pre-Flight CI/CD Gatekeeper`,
    `# Exits 1 BEFORE terraform apply if ${safeRegion} lacks quota headroom.`,
    `set -euo pipefail`,
    `PROJECT_ID="\${GCP_PROJECT_ID:-${projectId}}"`,
    `REGION="\${GCP_REGION:-${safeRegion}}"`,
    `QUOTAS_JSON="$(gcloud compute regions describe "\${REGION}" --project="\${PROJECT_ID}" --format=json --quiet)"`,
    `node -e '`,
    `  const d = JSON.parse(process.argv[1] || "{}");`,
    `  const map = new Map((d.quotas || []).map(q => [q.metric, q]));`,
    `  const checks = [["CPUS", ${reqVcpu}], ["INSTANCES", ${reqInst}], ["IN_USE_ADDRESSES", ${reqIps}], ["SSD_TOTAL_GB", ${reqSsd}], ["NVIDIA_L4_GPUS", ${reqGpus}]].filter(([,v]) => v > 0);`,
    `  const fails = [];`,
    `  for (const [m, delta] of checks) {`,
    `    const q = map.get(m);`,
    `    if (q && (Number(q.usage || 0) + delta) > Number(q.limit || 0)) {`,
    `      fails.push(m + ": need " + (Number(q.usage || 0) + delta) + " > limit " + q.limit);`,
    `    }`,
    `  }`,
    `  if (fails.length) { console.error("QUOTA PRE-FLIGHT FAILED in ${safeRegion}:\\n" + fails.join("\\n")); process.exit(1); }`,
    `  console.log("QUOTA PRE-FLIGHT PASSED in ${safeRegion}.");`,
    `' "\${QUOTAS_JSON}"`,
  ].join('\n');
}
