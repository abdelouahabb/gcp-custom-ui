import React, { useState } from 'react';
import axios from 'axios';
import {
  Trash2,
  RefreshCw,
  Loader2,
  DollarSign,
  HardDrive,
  Globe,
  Server,
  Database,
  Terminal,
  CheckCircle2,
  PowerOff,
} from 'lucide-react';

export default function FinOpsZombieExecutorPanel({
  projectId,
  onRunInShell,
  onNavigateTab,
  onShowToast,
  onShowError,
}) {
  const [loading, setLoading] = useState(false);
  const [executingId, setExecutingId] = useState(null);
  const [scope, setScope] = useState('PROJECT'); // 'PROJECT' | 'ALL_PROJECTS'
  const [data, setData] = useState(null);

  const runScan = async (scopeOverride) => {
    const activeScope = scopeOverride || scope;
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave27/zombie-reaper`,
        { action: 'SCAN', scope: activeScope }
      );
      setData(res.data || null);
      if (onShowToast) {
        const scannedCount = res.data?.scannedProjectsCount || 1;
        onShowToast(
          `Zombie scan finished across ${scannedCount} project${scannedCount === 1 ? '' : 's'}: ${res.data?.summary?.totalZombies ?? 0} idle resource(s) ($${res.data?.summary?.totalMonthlySavingsUsd ?? 0}/mo recoverable).`
        );
      }
    } catch (e) {
      const msg = e.response?.data?.error || e.message || 'Idle-zombie scan failed';
      if (onShowError) onShowError(msg);
    } finally {
      setLoading(false);
    }
  };

  const executeRemediation = async (z) => {
    if (!projectId || !z?.remediationAction) return;
    setExecutingId(z.id);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave27/zombie-reaper`,
        {
          action: z.remediationAction,
          targetProjectId: z.projectId || projectId,
          name: z.name,
          zone: z.zone,
          region: z.region,
          monthlySavingsUsd: z.monthlySavingsUsd,
        }
      );
      if (onShowToast) {
        onShowToast(
          `Executed ${z.remediationLabel} on "${z.name}" (${z.projectId || projectId}) — op: ${res.data?.operation || 'submitted'}.`
        );
      }
      runScan(scope);
    } catch (e) {
      if (e?.__cancelledByGatekeeper) return;
      const msg = e.response?.data?.error || e.message || `Failed to execute ${z.remediationLabel}`;
      if (onShowError) onShowError(msg);
    } finally {
      setExecutingId(null);
    }
  };

  const iconForType = (t) => {
    if (t === 'UNATTACHED_DISK' || t === 'AGING_SNAPSHOT') return <HardDrive className="w-4 h-4 text-amber-500" />;
    if (t === 'UNUSED_STATIC_IP') return <Globe className="w-4 h-4 text-blue-500" />;
    if (t === 'ALWAYS_ON_SQL') return <Database className="w-4 h-4 text-emerald-500" />;
    if (t === 'UNLIFECYCLED_BUCKET') return <HardDrive className="w-4 h-4 text-cyan-500" />;
    return <Server className="w-4 h-4 text-zinc-500" />;
  };

  return (
    <section className="rounded-xl border border-zinc-200 dark:border-[#1e2433] bg-white dark:bg-[#0d111a] p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              FinOps Idle-Zombie Executor (Live 7-Engine Remediation)
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Scans Persistent Disks, Static IPs, VMs, Cloud SQL, Cloud Run, Snapshots, and Storage Buckets — with 1-click gated remediation right here.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-100 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                setScope('PROJECT');
                runScan('PROJECT');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                scope === 'PROJECT'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              This Project
            </button>
            <button
              type="button"
              onClick={() => {
                setScope('ALL_PROJECTS');
                runScan('ALL_PROJECTS');
              }}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                scope === 'ALL_PROJECTS'
                  ? 'bg-amber-500 text-zinc-950'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              All Projects
            </button>
          </div>

          <button
            type="button"
            disabled={loading || !projectId}
            onClick={() => runScan(scope)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {loading
              ? scope === 'ALL_PROJECTS'
                ? 'Sweeping All Projects...'
                : 'Scanning Zombies...'
              : 'Scan Idle Zombies'}
          </button>
        </div>
      </div>

      {!data && !loading && (
        <div className="rounded-lg border border-dashed border-zinc-300 dark:border-[#242c3f] p-4 text-xs text-zinc-500 dark:text-zinc-400">
          Click <strong>Scan Idle Zombies</strong> to inspect live Compute Engine disks, static IPs, idle VMs, and Cloud SQL instances for recoverable monthly spend.
        </div>
      )}

      {data && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-zinc-200 dark:border-[#1e2433] bg-zinc-50 dark:bg-[#0a0e17] p-3">
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Idle Zombies Found</div>
              <div className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                {data.summary.totalZombies}
              </div>
              <div className="text-[11px] text-zinc-500">
                {data.summary.actionableCount} 1-click actionable ·{' '}
                {data.scannedProjectsCount || 1} project{(data.scannedProjectsCount || 1) === 1 ? '' : 's'}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-[#1e2433] bg-zinc-50 dark:bg-[#0a0e17] p-3">
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5" /> Monthly Savings
              </div>
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                ${data.summary.totalMonthlySavingsUsd.toFixed(2)}/mo
              </div>
              <div className="text-[11px] text-zinc-500">
                ${data.summary.totalAnnualSavingsUsd.toFixed(2)}/yr annualized
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-[#1e2433] bg-zinc-50 dark:bg-[#0a0e17] p-3">
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">Compute &amp; Storage</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mt-1">
                Disks: {data.apiStatus?.computeDisks} · Buckets: {data.apiStatus?.cloudStorage || 'N/A'}
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-[#1e2433] bg-zinc-50 dark:bg-[#0a0e17] p-3">
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">SQL, Run &amp; VMs</div>
              <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mt-1">
                SQL: {data.apiStatus?.cloudSql} · Run: {data.apiStatus?.cloudRun || 'N/A'}
              </div>
            </div>
          </div>

          {data.zombies?.length === 0 ? (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Zero idle zombies detected across Persistent Disks, Static External IPs, VMs, Cloud SQL, Cloud Run, Snapshots, and Cloud Storage Buckets.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-[#1e2433]">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-[#0a0e17] text-zinc-600 dark:text-zinc-400 border-b border-zinc-200 dark:border-[#1e2433]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Resource</th>
                    <th className="px-3 py-2 font-medium">Location</th>
                    <th className="px-3 py-2 font-medium">Details</th>
                    <th className="px-3 py-2 font-medium">Est. Savings</th>
                    <th className="px-3 py-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-[#1e2433]">
                  {data.zombies.map((z) => (
                    <tr key={z.id} className="hover:bg-zinc-50/70 dark:hover:bg-[#111726]">
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          {iconForType(z.resourceType)}
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-medium text-zinc-900 dark:text-zinc-100">{z.name}</span>
                              {data.scope === 'ALL_PROJECTS' && z.projectId && (
                                <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-mono text-zinc-600 dark:text-zinc-300">
                                  {z.projectId}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-500">{z.label}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                        {z.location}
                      </td>
                      <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300 max-w-xs">
                        {z.detail}
                      </td>
                      <td className="px-3 py-2 font-semibold text-emerald-600 dark:text-emerald-400">
                        ${Number(z.monthlySavingsUsd || 0).toFixed(2)}/mo
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {z.remediationAction && (
                            <button
                              type="button"
                              disabled={executingId === z.id}
                              onClick={() => executeRemediation(z)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md disabled:opacity-50 text-[11px] font-semibold cursor-pointer whitespace-nowrap transition ${
                                z.destructive
                                  ? 'border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                              }`}
                            >
                              {executingId === z.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : z.destructive ? (
                                <Trash2 className="w-3 h-3" />
                              ) : (
                                <PowerOff className="w-3 h-3" />
                              )}
                              {executingId === z.id ? 'Executing…' : z.remediationLabel}
                            </button>
                          )}
                          {onRunInShell && (
                            <button
                              type="button"
                              onClick={() => onRunInShell(z.gcloudCmd)}
                              className="p-1.5 rounded-md border border-zinc-200 dark:border-[#1e2433] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-[#161e2e]"
                              title="Run gcloud in Cloud Shell"
                            >
                              <Terminal className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
