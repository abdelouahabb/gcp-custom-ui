import React, { useState, useMemo } from 'react';
import axios from 'axios';
import EChartWrapper from './ui/EChartWrapper';
import {
  ArrowRight,
  Download,
  FileText,
  Globe,
  HelpCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

function downloadText(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function MultiProjectFleetMatrix({
  activeProjectId,
  availableProjects = [],
  onSelectProject,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('POSTURE_ASC'); // POSTURE_ASC | POSTURE_DESC | APIS_DESC
  const [kpiFilter, setKpiFilter] = useState('ALL'); // ALL | HEALTHY | AT_RISK | ACTIVE_COMPUTE
  const [showGuide, setShowGuide] = useState(false);

  const scanFleet = async () => {
    setBusy(true);
    try {
      const ids = (availableProjects || [])
        .map((p) => (typeof p === 'string' ? p : p?.projectId))
        .filter(Boolean)
        .slice(0, 10);
      const { data: resp } = await axios.post('/api/innovation/fleet-matrix', {
        projectIds: ids,
      });
      setData(resp);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Scanned ${resp?.fleetSummary?.scannedCount || 0} live GCP projects (avg posture ${resp?.fleetSummary?.avgPostureScore || 0}/100)`
        );
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'Multi-project fleet scan failed.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  };

  const rows = useMemo(() => {
    const list = Array.isArray(data?.projects) ? data.projects : [];
    const q = search.trim().toLowerCase();
    const filtered = list.filter((p) => {
      if (q && !String(p.projectId || '').toLowerCase().includes(q)) return false;
      if (kpiFilter === 'HEALTHY') return p.ok && (p.postureScore || 0) >= 85;
      if (kpiFilter === 'AT_RISK') {
        return !p.ok || (p.counts?.broadIam || 0) > 0 || (p.counts?.openFirewalls || 0) > 0 || (p.postureScore || 0) < 85;
      }
      if (kpiFilter === 'ACTIVE_COMPUTE') {
        return (p.counts?.runningVms || 0) > 0 || (p.counts?.cloudRunServices || 0) > 0 || (p.counts?.sqlInstances || 0) > 0;
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'POSTURE_DESC') return (b.postureScore || 0) - (a.postureScore || 0);
      if (sortBy === 'APIS_DESC') return (b.counts?.enabledApis || 0) - (a.counts?.enabledApis || 0);
      return (a.postureScore || 0) - (b.postureScore || 0);
    });
  }, [data, search, sortBy, kpiFilter]);

  const postureChartOption = useMemo(() => {
    if (!rows.length) return null;
    const sorted = [...rows].slice(0, 10).reverse();
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const p = params?.[0];
          if (!p) return '';
          const row = sorted[p.dataIndex];
          return `<strong>${row.projectId}</strong><br/>Posture: <strong>${row.postureScore}/100</strong><br/>Broad IAM: ${row.counts?.broadIam || 0} · Open FW: ${row.counts?.openFirewalls || 0} · APIs: ${row.counts?.enabledApis || 0}`;
        },
      },
      grid: { left: 140, right: 32, top: 8, bottom: 20 },
      xAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.15)' } },
      },
      yAxis: {
        type: 'category',
        data: sorted.map((r) => r.projectId),
        axisLabel: { color: '#94a3b8', fontSize: 10, width: 130, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          data: sorted.map((r) => ({
            value: r.postureScore || 0,
            itemStyle: {
              borderRadius: [0, 4, 4, 0],
              color:
                (r.postureScore || 0) >= 85
                  ? '#10b981'
                  : (r.postureScore || 0) >= 65
                    ? '#f59e0b'
                    : '#ef4444',
            },
          })),
        },
      ],
    };
  }, [rows]);

  const exportMarkdown = () => {
    if (!data?.projects?.length) return;
    const s = data.fleetSummary || {};
    const lines = [
      '# CloudPulse Live Multi-Project Fleet Posture Report',
      '',
      `- **Scanned At**: ${data.scannedAt}`,
      `- **Projects Scanned**: ${s.scannedCount || 0} (Healthy >= 85: ${s.healthyCount || 0})`,
      `- **Average Fleet Posture**: **${s.avgPostureScore || 0}/100**`,
      `- **Total Standing Owner/Editor Bindings**: ${s.totalBroadIam || 0}`,
      `- **Total Open 0.0.0.0/0 Firewalls**: ${s.totalOpenFirewalls || 0}`,
      '',
      '| Project ID | Posture | Broad IAM | Open FW | VMs (Run) | Cloud Run | GCS | SQL | APIs |',
      '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
      ...data.projects.map(
        (p) =>
          `| \`${p.projectId}\` | ${p.postureScore}/100 | ${p.counts?.broadIam || 0} | ${p.counts?.openFirewalls || 0} | ${p.counts?.runningVms || 0}/${p.counts?.vms || 0} | ${p.counts?.cloudRunServices || 0} | ${p.counts?.buckets || 0} | ${p.counts?.sqlInstances || 0} | ${p.counts?.enabledApis || 0} |`
      ),
    ];
    downloadText('cloudpulse-multi-project-fleet-report.md', lines.join('\n'), 'text/markdown');
    if (typeof onShowToast === 'function') onShowToast('Exported Multi-Project Fleet Report (.md)');
  };

  const exportCsv = () => {
    if (!data?.projects?.length) return;
    const header = 'project_id,posture_score,broad_iam,open_firewalls,running_vms,total_vms,cloud_run,buckets,sql,enabled_apis,latency_ms';
    const body = data.projects.map((p) =>
      [
        p.projectId,
        p.postureScore || 0,
        p.counts?.broadIam || 0,
        p.counts?.openFirewalls || 0,
        p.counts?.runningVms || 0,
        p.counts?.vms || 0,
        p.counts?.cloudRunServices || 0,
        p.counts?.buckets || 0,
        p.counts?.sqlInstances || 0,
        p.counts?.enabledApis || 0,
        p.latencyMs || 0,
      ].join(',')
    );
    downloadText('cloudpulse-multi-project-fleet.csv', [header, ...body].join('\n'), 'text/csv');
    if (typeof onShowToast === 'function') onShowToast('Exported Multi-Project Fleet Matrix (.csv)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live Multi-Project Fleet Command Matrix
          </h3>
          <button
            type="button"
            data-feature-id="INNOV_FLEET_TOGGLE_GUIDE"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {data?.projects?.length > 0 && (
            <>
              <button
                type="button"
                data-feature-id="INNOV_FLEET_EXPORT_MD"
                onClick={exportMarkdown}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-500" />
                <span>Report .md</span>
              </button>
              <button
                type="button"
                data-feature-id="INNOV_FLEET_EXPORT_CSV"
                onClick={exportCsv}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-500" />
                <span>CSV</span>
              </button>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={scanFleet}
            data-feature-id="INNOV_FLEET_SCAN_BTN"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>
              {busy
                ? 'Scanning Live Fleet...'
                : data
                  ? 'Re-Scan Live Fleet'
                  : `Scan Live Fleet (${Math.min(availableProjects.length || 10, 10)} Projects)`}
            </span>
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            What is the Multi-Project Fleet Matrix? One single glass pane across all your GCP projects simultaneously.
          </div>
          <p className="leading-relaxed">
            Instead of switching projects one by one in Google Cloud Console, this fans out in parallel across up to 10 active GCP projects to score live security posture, surface standing Owner/Editor bindings, open 0.0.0.0/0 firewalls, running compute/Cloud Run/SQL/GCS inventory, and let you jump straight into the riskiest project in 1 click.
          </p>
        </div>
      )}

      {!data && (
        <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 text-xs text-zinc-600 dark:text-zinc-400">
          Click <strong>Scan Live Fleet</strong> above to query up to 10 accessible GCP projects in parallel (IAM, Firewalls, VMs, Cloud Run, GCS, Cloud SQL, BigQuery, and Enabled APIs — 100% read-only).
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setKpiFilter('ALL')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                kpiFilter === 'ALL'
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 hover:border-amber-500/40'
              }`}
            >
              <div className="text-[11px] font-bold text-zinc-500">Projects Scanned</div>
              <div className="text-xl font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                {data.fleetSummary?.scannedCount || 0}
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                Click to show all projects
              </div>
            </button>
            <button
              type="button"
              onClick={() => setKpiFilter((v) => (v === 'HEALTHY' ? 'ALL' : 'HEALTHY'))}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                kpiFilter === 'HEALTHY'
                  ? 'border-amber-500 bg-amber-500/15'
                  : 'border-emerald-500/35 bg-emerald-500/10 hover:border-amber-500/50'
              }`}
            >
              <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">Avg Fleet Posture</div>
              <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5 tabular-nums">
                {data.fleetSummary?.avgPostureScore || 0}/100
              </div>
              <div className="text-[11px] text-zinc-500">
                {data.fleetSummary?.healthyCount || 0} healthy (&ge;85) · Click to filter
              </div>
            </button>
            <button
              type="button"
              onClick={() => setKpiFilter((v) => (v === 'AT_RISK' ? 'ALL' : 'AT_RISK'))}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                kpiFilter === 'AT_RISK'
                  ? 'border-amber-500 bg-amber-500/15'
                  : 'border-red-500/35 bg-red-500/10 hover:border-amber-500/50'
              }`}
            >
              <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">Standing Owner/Editor</div>
              <div className="text-xl font-extrabold text-red-600 dark:text-red-400 mt-0.5 tabular-nums">
                {data.fleetSummary?.totalBroadIam || 0}
              </div>
              <div className="text-[11px] text-zinc-500">
                {data.fleetSummary?.totalOpenFirewalls || 0} open 0.0.0.0/0 FW · Click to isolate risk
              </div>
            </button>
            <button
              type="button"
              onClick={() => setKpiFilter((v) => (v === 'ACTIVE_COMPUTE' ? 'ALL' : 'ACTIVE_COMPUTE'))}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                kpiFilter === 'ACTIVE_COMPUTE'
                  ? 'border-amber-500 bg-amber-500/15'
                  : 'border-blue-500/35 bg-blue-500/10 hover:border-amber-500/50'
              }`}
            >
              <div className="text-[11px] font-bold text-zinc-600 dark:text-zinc-400">Active Fleet Compute</div>
              <div className="text-xl font-extrabold text-blue-700 dark:text-blue-300 mt-0.5 tabular-nums">
                {data.fleetSummary?.totalRunningVms || 0} VMs · {data.fleetSummary?.totalCloudRun || 0} Run
              </div>
              <div className="text-[11px] text-zinc-500">
                {data.fleetSummary?.totalBuckets || 0} GCS · {data.fleetSummary?.totalSql || 0} SQL · Click to filter
              </div>
            </button>
          </div>

          {postureChartOption && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-4">
              <div className="flex items-center justify-between text-[11px] font-bold text-zinc-600 dark:text-zinc-400 mb-1">
                <span>Live Cross-Project Posture Comparison (0–100)</span>
                {kpiFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setKpiFilter('ALL')}
                    className="text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    Filter: {kpiFilter} (Clear)
                  </button>
                )}
              </div>
              <EChartWrapper
                option={postureChartOption}
                style={{ height: Math.max(130, Math.min(260, rows.length * 26 + 32)) }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter project ID..."
                className="pl-8 pr-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs w-56"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold"
            >
              <option value="POSTURE_ASC">Sort: Riskiest First</option>
              <option value="POSTURE_DESC">Sort: Healthiest First</option>
              <option value="APIS_DESC">Sort: Most Enabled APIs</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500 text-[11px]">
                <tr>
                  <th className="px-3 py-2">Project ID</th>
                  <th className="px-3 py-2">Posture</th>
                  <th className="px-3 py-2">Broad IAM</th>
                  <th className="px-3 py-2">Open FW</th>
                  <th className="px-3 py-2">VMs / Run</th>
                  <th className="px-3 py-2">GCS / SQL / BQ</th>
                  <th className="px-3 py-2">APIs</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-6 text-center text-zinc-500">
                      No projects match the current filter.{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setKpiFilter('ALL');
                        }}
                        className="text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer"
                      >
                        Reset filter
                      </button>
                    </td>
                  </tr>
                )}
                {rows.map((p) => {
                  const isActive = p.projectId === activeProjectId;
                  return (
                    <tr
                      key={p.projectId}
                      className={
                        isActive
                          ? 'bg-amber-500/10'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/40'
                      }
                    >
                      <td className="px-3 py-2 font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{p.projectId}</span>
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 text-[11px] font-extrabold">
                              ACTIVE
                            </span>
                          )}
                          {p.ok && p.latencyMs > 0 && (
                            <span className="text-[11px] font-normal text-zinc-400">
                              {p.latencyMs}ms
                            </span>
                          )}
                        </div>
                        {!p.ok && p.error && (
                          <div className="text-[11px] font-normal text-red-500 mt-0.5">
                            {p.error}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-extrabold ${
                            p.postureScore >= 85
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : p.postureScore >= 65
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {p.postureScore >= 85 ? (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          )}
                          {p.postureScore}/100
                        </span>
                      </td>
                      <td className="px-3 py-2 font-semibold">{p.counts?.broadIam || 0}</td>
                      <td className="px-3 py-2 font-semibold">{p.counts?.openFirewalls || 0}</td>
                      <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                        {p.counts?.runningVms || 0}/{p.counts?.vms || 0} · {p.counts?.cloudRunServices || 0}
                      </td>
                      <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                        {p.counts?.buckets || 0} · {p.counts?.sqlInstances || 0} · {p.counts?.datasets || 0}
                      </td>
                      <td className="px-3 py-2 font-semibold">{p.counts?.enabledApis || 0}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {!isActive && typeof onSelectProject === 'function' && (
                            <button
                              type="button"
                              onClick={() => onSelectProject(p.projectId)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                            >
                              <span>Switch</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          {typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              onClick={() =>
                                onRunInShell(
                                  `gcloud projects get-iam-policy ${p.projectId} --flatten="bindings[].members" --filter="bindings.role:(roles/owner OR roles/editor)" --format="table(bindings.role,bindings.members)" --quiet`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-bold cursor-pointer"
                            >
                              <Terminal className="w-3 h-3" />
                              <span>IAM</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
