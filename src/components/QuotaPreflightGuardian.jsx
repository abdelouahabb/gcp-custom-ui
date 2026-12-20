import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Gauge,
  Play,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  Terminal,
  Copy,
  Download,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

const DEPLOY_PRESETS = [
  {
    id: 'WEB_FLEET',
    label: 'High-Scale Web Fleet (+16 vCPU, +4 VMs, +4 IPs)',
    plan: { vcpus: 16, instances: 4, ips: 4, ssdGb: 400, gpus: 0 },
  },
  {
    id: 'AI_GPU_POOL',
    label: 'AI GPU Inference Pool (+32 vCPU, +4 GPUs, +1000GB SSD)',
    plan: { vcpus: 32, instances: 4, ips: 4, ssdGb: 1000, gpus: 4 },
  },
  {
    id: 'DATA_SPARK',
    label: 'Spark / Data Cluster (+64 vCPU, +8 VMs, +2000GB SSD)',
    plan: { vcpus: 64, instances: 8, ips: 8, ssdGb: 2000, gpus: 0 },
  },
];

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function QuotaPreflightGuardian({
  projectId,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [region, setRegion] = useState('us-central1');
  const [plan, setPlan] = useState({ vcpus: 16, instances: 4, ips: 4, ssdGb: 500, gpus: 0 });
  const [simBusy, setSimBusy] = useState(false);
  const [simResult, setSimResult] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const [hotspotRegionFilter, setHotspotRegionFilter] = useState('ALL');
  const [hotspotStatusFilter, setHotspotStatusFilter] = useState('ALL');
  const [hotspotSearch, setHotspotSearch] = useState('');

  const loadOverview = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/quota-guardian/overview`
      );
      setOverview(data);
      if (Array.isArray(data?.regions) && data.regions.length > 0 && !data.regions.includes(region)) {
        setRegion(data.regions.includes('us-central1') ? 'us-central1' : data.regions[0]);
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Failed to load live GCP quotas.');
      }
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    setSimResult(null);
    setOverview(null);
    loadOverview();
  }, [loadOverview]);

  const runPreflight = async (overridePlan = null, overrideRegion = null) => {
    if (!projectId) return;
    const targetReg = overrideRegion || region;
    setSimBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/quota-guardian/preflight`,
        { region: targetReg, plan: overridePlan || plan }
      );
      setSimResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(`Quota Pre-Flight (${targetReg}): ${data?.overallVerdict || 'DONE'}`);
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Quota pre-flight simulation failed.');
      }
    } finally {
      setSimBusy(false);
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  const exportReport = () => {
    if (!simResult) return;
    const lines = [
      `# CloudPulse Quota Pre-Flight Capacity Report`,
      '',
      `- **Project**: \`${projectId}\``,
      `- **Target Region**: \`${simResult.region}\``,
      `- **Verdict**: **${simResult.overallVerdict}** — ${simResult.summary}`,
      '',
      '## Capacity Checks',
      ...(simResult.checks || []).map(
        (c) =>
          `- **${c.metric}**: current \`${c.currentUsage}\` + planned \`+${c.requestedDelta}\` = \`${c.projectedUsage}\` / limit \`${c.limit}\` (**${c.status}**)`
      ),
    ];
    downloadText(`cloudpulse-quota-preflight-${projectId}-${simResult.region}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') onShowToast('Exported Quota Pre-Flight Report (.md)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live Quota &amp; Capacity &ldquo;Will My Deploy Fail?&rdquo; Pre-Flight Guardian
          </h3>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-feature-id="QUOTA_GUARDIAN_REFRESH_BTN"
            onClick={loadOverview}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Live Quotas</span>
          </button>
          {simResult && (
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-500" />
              <span>Report .md</span>
            </button>
          )}
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            Catch QUOTA_EXCEEDED before Terraform apply or GKE scale-up fails mid-deploy.
          </div>
          <p className="leading-relaxed">
            Queries live Compute Engine global &amp; regional quotas across your project, highlights hot quotas (&ge; 65%), and simulates your planned deployment delta (+vCPUs, +GPUs, +Instances, +IPs, +SSD GB) against the exact live headroom in your target region — compiling 1-click <code className="font-mono">gcloud beta quotas preferences create</code> increase commands when a quota will block you.
          </p>
        </div>
      )}

      {/* Clickable KPI Strip */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Live Quotas Tracked', val: overview.totalTracked || 0, tone: 'text-zinc-900 dark:text-zinc-100', filter: 'ALL' },
            { label: 'Active Non-Zero Quotas', val: overview.activeUsageCount || 0, tone: 'text-blue-600 dark:text-blue-400', filter: 'ALL' },
            { label: 'Warning (>=65%)', val: overview.warningCount || 0, tone: 'text-amber-600 dark:text-amber-400', filter: 'WARNING' },
            { label: 'Critical (>=85%)', val: overview.criticalCount || 0, tone: 'text-red-600 dark:text-red-400', filter: 'CRITICAL' },
          ].map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={() => setHotspotStatusFilter(k.filter)}
              className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                hotspotStatusFilter === k.filter && k.filter !== 'ALL'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-amber-500/40'
              }`}
            >
              <div className="text-[10px] font-bold text-zinc-500">{k.label}</div>
              <div className={`text-lg font-extrabold mt-0.5 ${k.tone}`}>{k.val}</div>
            </button>
          ))}
        </div>
      )}

      {/* 1-Click Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-bold text-zinc-500 mr-1">Workload Scale-Up Presets:</span>
        {DEPLOY_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPlan(p.plan);
              runPreflight(p.plan);
            }}
            className="px-2.5 py-1 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-bold text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Simulator Inputs + Bottom Action Bar */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-3 text-xs">
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Target Region</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs"
            >
              {(overview?.regions?.length ? overview.regions : ['us-central1', 'us-east1', 'europe-west1']).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          {[
            { key: 'vcpus', label: '+vCPUs' },
            { key: 'instances', label: '+VMs / Nodes' },
            { key: 'ips', label: '+IP Addresses' },
            { key: 'ssdGb', label: '+SSD (GB)' },
            { key: 'gpus', label: '+GPUs' },
          ].map((f) => (
            <div key={f.key}>
              <label className="block text-[10px] font-bold text-zinc-500 mb-1">{f.label}</label>
              <input
                type="number"
                min={0}
                value={plan[f.key]}
                onChange={(e) => setPlan((prev) => ({ ...prev, [f.key]: Number(e.target.value) || 0 }))}
                className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs font-mono"
              />
            </div>
          ))}
        </div>
        <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Region: <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{region}</code> ·
            Delta: +{plan.vcpus} vCPU, +{plan.instances} VMs, +{plan.ips} IPs, +{plan.ssdGb}GB SSD, +{plan.gpus} GPUs
          </div>
          <button
            type="button"
            data-feature-id="QUOTA_GUARDIAN_RUN_PREFLIGHT_BTN"
            disabled={simBusy}
            onClick={() => runPreflight()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-xs shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{simBusy ? 'Simulating Deploy...' : 'Run Pre-Flight Check ($0.00)'}</span>
          </button>
        </div>
      </div>

      {/* Simulation Verdict */}
      {simResult && (
        <div className="space-y-3 text-xs">
          <div
            className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
              simResult.overallVerdict === 'PASS'
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : simResult.overallVerdict === 'UNVERIFIED'
                  ? 'border-amber-500/45 bg-amber-500/10'
                  : 'border-red-500/45 bg-red-500/10'
            }`}
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 font-extrabold text-zinc-900 dark:text-zinc-100">
                {simResult.overallVerdict === 'PASS' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                ) : simResult.overallVerdict === 'UNVERIFIED' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-500" />
                )}
                <span>Pre-Flight Verdict: {simResult.overallVerdict}</span>
              </div>
              <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300">{simResult.summary}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {simResult.consolidatedIncreaseCli && typeof onRunInShell === 'function' && (
                <button
                  type="button"
                  onClick={() => onRunInShell(simResult.consolidatedIncreaseCli)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Request All Missing Quotas</span>
                </button>
              )}
              {simResult.ciQuotaGateScript && (
                <>
                  <button
                    type="button"
                    data-feature-id="QUOTA_GUARDIAN_CI_GATE_BTN"
                    onClick={() => copyText(simResult.ciQuotaGateScript, 'CI Quota Gate script')}
                    className="px-2.5 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                  >
                    Copy CI Gate .sh
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      downloadText(`ci-quota-preflight-${projectId}-${simResult.region}.sh`, simResult.ciQuotaGateScript);
                      if (typeof onShowToast === 'function') onShowToast('Downloaded ci-quota-preflight.sh');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3 text-amber-500" />
                    <span>ci-quota-preflight.sh</span>
                  </button>
                </>
              )}
              {simResult.verifyRegionCli && typeof onRunInShell === 'function' && (
                <button
                  type="button"
                  onClick={() => onRunInShell(simResult.verifyRegionCli)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10.5px] font-bold cursor-pointer"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Verify in Shell</span>
                </button>
              )}
            </div>
          </div>

          {/* Multi-Region Best-Fit Capacity Recommender */}
          {simResult.bestFit && (
            <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/[0.04] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  Multi-Region Best-Fit Capacity: {simResult.bestFit.readyRegionCount} / {simResult.bestFit.totalRegionsEvaluated} GCP Regions Can Host This Deploy Today
                </span>
                <span className="text-[10px] text-zinc-500">Click any ready region to switch &amp; verify</span>
              </div>
              {simResult.bestFit.topReadyRegions?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {simResult.bestFit.topReadyRegions.map((r) => (
                    <button
                      key={r.region}
                      type="button"
                      onClick={() => {
                        setRegion(r.region);
                        runPreflight(plan, r.region);
                      }}
                      className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-colors ${
                        r.region === simResult.region
                          ? 'border-amber-500 bg-amber-500 text-zinc-950'
                          : 'border-emerald-500/40 bg-white dark:bg-zinc-950 text-emerald-800 dark:text-emerald-300 hover:border-amber-500/60'
                      }`}
                    >
                      {r.region} ({r.cpuHeadroom} vCPU free)
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-red-700 dark:text-red-300 font-semibold">
                  No GCP region currently has enough headroom for this scale-up — submit a quota increase request above.
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            {(simResult.checks || []).map((c) => (
              <div
                key={c.metric}
                className={`p-3 rounded-xl border space-y-1.5 ${
                  c.willFail
                    ? 'border-red-500/45 bg-red-500/[0.06]'
                    : c.status === 'TIGHT_HEADROOM'
                      ? 'border-amber-500/40 bg-amber-500/[0.05]'
                      : 'border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    {c.willFail ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    <span>{c.label}</span>
                    <code className="font-mono text-[10.5px] text-zinc-500">{c.metric}</code>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-mono font-bold">
                      {c.currentUsage} + {c.requestedDelta} = {c.projectedUsage} / {c.limit} ({c.projectedPct}%)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        c.willFail
                          ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                </div>
                {c.increaseCli && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-red-500/20">
                    <code className="font-mono text-[10px] text-zinc-800 dark:text-zinc-200 break-all">
                      {c.increaseCli}
                    </code>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {typeof onRunInShell === 'function' && (
                        <button
                          type="button"
                          onClick={() => onRunInShell(c.increaseCli)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold cursor-pointer"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>Request Increase</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyText(c.increaseCli, c.metric)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty-State Notice When Compute Engine Quotas API Has No Active Quotas */}
      {overview && (!overview.hotspots || overview.hotspots.length === 0) && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.05] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-zinc-700 dark:text-zinc-300">
            No Compute Engine regional quotas returned for <strong>{projectId}</strong> — Compute Engine API may not be enabled in this project yet.
          </div>
          {typeof onRunInShell === 'function' && (
            <button
              type="button"
              onClick={() =>
                onRunInShell(`gcloud services enable compute.googleapis.com --project=${projectId} --quiet`)
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer shrink-0"
            >
              <Terminal className="w-3 h-3" />
              <span>Enable Compute API</span>
            </button>
          )}
        </div>
      )}

      {/* Filterable Live Quota Explorer */}
      {overview && Array.isArray(overview.hotspots) && overview.hotspots.length > 0 && (() => {
        const filtered = overview.hotspots.filter((q) => {
          if (hotspotRegionFilter !== 'ALL' && q.scope !== hotspotRegionFilter) return false;
          if (hotspotStatusFilter !== 'ALL' && q.status !== hotspotStatusFilter) return false;
          if (hotspotSearch.trim()) {
            const needle = hotspotSearch.trim().toLowerCase();
            if (!`${q.metric} ${q.scope}`.toLowerCase().includes(needle)) return false;
          }
          return true;
        });
        const uniqueScopes = [...new Set(overview.hotspots.map((q) => q.scope))].sort();
        return (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Live Quota Hotspots Explorer ({filtered.length} matching)
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <input
                  value={hotspotSearch}
                  onChange={(e) => setHotspotSearch(e.target.value)}
                  placeholder="Filter metric (e.g. CPUS, GPU)..."
                  className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-[11px] w-44"
                />
                <select
                  value={hotspotRegionFilter}
                  onChange={(e) => setHotspotRegionFilter(e.target.value)}
                  className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1 text-[11px]"
                >
                  <option value="ALL">All Scopes</option>
                  {uniqueScopes.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
                {['ALL', 'CRITICAL', 'WARNING'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setHotspotStatusFilter(st)}
                    className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                      hotspotStatusFilter === st
                        ? 'border-amber-500 bg-amber-500 text-zinc-950'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="text-[11px] text-zinc-500">No quotas match the current filter.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {filtered.slice(0, 12).map((q, idx) => (
                  <div
                    key={`${q.scope}-${q.metric}-${idx}`}
                    className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {q.metric}
                      </span>
                      <span className="text-[10px] font-bold text-zinc-500 shrink-0">{q.scope}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          q.status === 'CRITICAL'
                            ? 'bg-red-500'
                            : q.status === 'WARNING'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(2, q.pct))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10.5px] text-zinc-500">
                      <span>
                        {q.usage} / {q.limit} used
                      </span>
                      <span className="font-extrabold text-zinc-700 dark:text-zinc-300">{q.pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
