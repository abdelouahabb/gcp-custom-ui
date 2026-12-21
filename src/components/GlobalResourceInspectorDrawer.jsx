import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  X,
  Copy,
  Check,
  RefreshCw,
  Loader2,
  ScanSearch,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  ArrowRight,
  ExternalLink,
  MapPin,
  Clock,
  Activity,
  CheckCircle2,
  FileWarning,
  Users,
  BookmarkPlus,
} from 'lucide-react';

function getStatusPillClasses(status) {
  const s = String(status || '').toUpperCase();
  if (
    s === 'RUNNING' ||
    s === 'ACTIVE' ||
    s === 'READY' ||
    s === 'HEALTHY' ||
    s === 'ENABLED' ||
    s === 'OK'
  ) {
    return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  }
  if (
    s === 'WARNING' ||
    s === 'DEGRADED' ||
    s === 'PROVISIONING' ||
    s === 'UPDATING' ||
    s === 'RECONCILING' ||
    s === 'STOPPED' ||
    s === 'SUSPENDED'
  ) {
    return 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30';
  }
  if (
    s === 'ERROR' ||
    s === 'FAILED' ||
    s === 'TERMINATED' ||
    s === 'DELETING' ||
    s === 'CRITICAL'
  ) {
    return 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30';
  }
  return 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/30';
}

function getSeverityPillClasses(severity) {
  const s = String(severity || '').toUpperCase();
  if (s === 'CRITICAL' || s === 'ALERT' || s === 'EMERGENCY' || s === 'ERROR') {
    return 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30';
  }
  return 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30';
}

function formatLogTimestamp(iso) {
  if (!iso) return 'Unknown time';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

function buildFallbackDiagnostics(type) {
  const lower = String(type || '').toLowerCase();
  const list = [];
  if (lower.includes('gke') || lower.includes('kubernetes') || lower.includes('pod')) {
    list.push({
      id: 'gke-pod-autopsy',
      label: 'GKE Pod Autopsy',
      studioId: 'GKE_STUDIO',
      subTabId: 'POD_AUTOPSY',
      path: '/gke/autopsy',
      badge: 'Primary',
      handoffType: 'GKE',
    });
  } else if (lower.includes('cloud run')) {
    list.push({
      id: 'cloud-run-autopsy',
      label: 'Cloud Run Crash Autopsy',
      studioId: 'CLOUD_RUN',
      subTabId: 'CRASH_AUTOPSY',
      path: '/cloud-run/autopsy',
      badge: 'Primary',
      handoffType: 'CLOUD_RUN',
    });
  } else if (
    lower.includes('vm') ||
    lower.includes('compute') ||
    lower.includes('vpc') ||
    lower.includes('firewall')
  ) {
    list.push({
      id: 'vpc-reachability',
      label: 'VPC Reachability Debugger',
      studioId: 'VPC_NETWORKS',
      subTabId: 'REACHABILITY_DEBUGGER',
      path: '/vpc/reachability',
      badge: 'Primary',
      handoffType: 'VPC',
    });
  }
  list.push(
    {
      id: 'cloud-logs-shell',
      label: 'Cloud Logs & Shell',
      studioId: 'LOGS_SHELL',
      subTabId: 'CLOUD_LOGS_SHELL',
      path: '/logs',
      badge: 'Logs',
      handoffType: 'LOGS',
    },
    {
      id: 'iam-debugger',
      label: 'IAM 403 Debugger',
      studioId: 'SOVEREIGN_STUDIO',
      subTabId: 'IAM_DEBUGGER',
      path: '/iam/debugger',
      badge: 'IAM',
      handoffType: 'IAM',
    }
  );
  return list;
}

function extractMetadataEntries(target) {
  const entries = [];
  if (!target) return entries;
  const meta = target.meta && typeof target.meta === 'object' ? target.meta : {};

  if (target.location) {
    entries.push({ label: 'Location', value: String(target.location), mono: true });
  }
  if (meta.source) {
    entries.push({
      label: 'Source',
      value: meta.source === 'LIVE_GCP' ? 'Live GCP API' : String(meta.source),
      mono: false,
    });
  }
  if (typeof meta.monthlyCostUsd === 'number') {
    entries.push({
      label: 'Est. Monthly Spend',
      value: `$${meta.monthlyCostUsd.toFixed(2)}/mo`,
      mono: true,
    });
  }
  if (meta.storageClass) {
    entries.push({ label: 'Class / Tier', value: String(meta.storageClass), mono: true });
  }
  if (typeof meta.p95LatencyMs === 'number' && meta.p95LatencyMs > 0) {
    entries.push({ label: 'P95 Latency', value: `${meta.p95LatencyMs} ms`, mono: true });
  }

  const details = meta.details && typeof meta.details === 'object' ? meta.details : {};
  let addedDetails = 0;
  for (const [k, v] of Object.entries(details)) {
    if (addedDetails >= 6) break;
    if (v === null || v === undefined || v === '' || typeof v === 'object') continue;
    entries.push({
      label: k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()),
      value: String(v),
      mono: true,
    });
    addedDetails += 1;
  }

  return entries;
}

export default function GlobalResourceInspectorDrawer({
  onNavigate,
  activeProjectId = '',
}) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [copiedName, setCopiedName] = useState(false);
  const [pinnedIncident, setPinnedIncident] = useState(false);
  const abortRef = useRef(null);

  const fetchInspection = useCallback(async (resourceTarget) => {
    if (!resourceTarget?.name) return;
    const pid = resourceTarget.projectId || activeProjectId;
    if (!pid) {
      setError('No active GCP project selected for inspection.');
      return;
    }

    if (abortRef.current) {
      try {
        abortRef.current.abort();
      } catch {
        // ignore
      }
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        type: resourceTarget.type || 'GCP Resource',
        name: resourceTarget.name,
        location: resourceTarget.location || 'global',
      });
      const res = await axios.get(
        `/api/project/${encodeURIComponent(pid)}/resource-inspector?${params.toString()}`,
        { signal: controller.signal }
      );
      if (abortRef.current !== controller) return;
      setData(res.data);
    } catch (err) {
      if (
        abortRef.current !== controller ||
        axios.isCancel(err) ||
        err?.name === 'CanceledError' ||
        err?.code === 'ERR_CANCELED'
      ) {
        return;
      }
      setError(
        err?.response?.data?.error ||
          err?.message ||
          'Failed to inspect resource telemetry.'
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [activeProjectId]);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    const handleInspect = (event) => {
      const detail = event?.detail || {};
      if (!detail.name) return;
      const normalized = {
        projectId: detail.projectId || activeProjectId || '',
        type: detail.type || 'GCP Resource',
        name: String(detail.name).trim(),
        location: detail.location || 'global',
        status: detail.status || 'ACTIVE',
        meta: detail.meta || {},
      };
      setTarget(normalized);
      setData(null);
      setError('');
      setCopiedName(false);
      setPinnedIncident(false);
      setOpen(true);
      fetchInspection(normalized);
    };

    window.addEventListener('cloudpulse:inspect-resource', handleInspect);
    return () => {
      window.removeEventListener('cloudpulse:inspect-resource', handleInspect);
    };
  }, [activeProjectId, fetchInspection]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const handleCopyName = () => {
    if (!target?.name) return;
    navigator.clipboard?.writeText(target.name).catch(() => {});
    setCopiedName(true);
    setTimeout(() => setCopiedName(false), 1800);
  };

  const handlePinToIncident = () => {
    if (!target?.name) return;
    const logs = Array.isArray(data?.recentErrorLogs) ? data.recentErrorLogs : [];
    const deniedCount = logs.filter((l) => l.isPermissionDenied).length;
    const summaryText = logs.length
      ? `${logs.length} recent error/warning log(s) detected on ${target.type} ${target.name} (${target.location}).${
          deniedCount ? ` Includes ${deniedCount} IAM 403 denial(s).` : ''
        }`
      : `Inspected live ${target.type} ${target.name} (${target.location}, status: ${
          target.status || 'ACTIVE'
        }).`;
    window.dispatchEvent(
      new CustomEvent('cloudpulse:pin-incident-evidence', {
        detail: {
          projectId: target.projectId || activeProjectId,
          sourceStudio: 'RESOURCE_XRAY',
          title: `${target.type}: ${target.name}`,
          severity: logs.length ? 'HIGH' : 'INFO',
          summary: summaryText,
          resource: target.name,
        },
      })
    );
    setPinnedIncident(true);
    setTimeout(() => setPinnedIncident(false), 2000);
  };

  const handleDebug403InIam = (logEntry) => {
    if (!target) return;
    try {
      sessionStorage.setItem(
        'cloudpulse_iam_debugger_handoff',
        JSON.stringify({
          id: `${Date.now()}-xray-403`,
          source: 'RESOURCE_XRAY',
          resource: target.name,
          principal: logEntry?.principal || '',
          errorText:
            logEntry?.rawText ||
            logEntry?.summary ||
            `PERMISSION_DENIED accessing ${target.type} ${target.name}`,
        })
      );
    } catch {
      // ignore
    }
    setOpen(false);
    onNavigate?.('SOVEREIGN_STUDIO', 'IAM_DEBUGGER');
  };

  const handleLaunchDiagnostic = (diag) => {
    if (!diag || !target) return;
    const recentLogs = Array.isArray(data?.recentErrorLogs) ? data.recentErrorLogs : [];
    const first403 = recentLogs.find((l) => l.isPermissionDenied);

    try {
      if (diag.handoffType === 'IAM') {
        if (first403) {
          sessionStorage.setItem(
            'cloudpulse_iam_debugger_handoff',
            JSON.stringify({
              id: `${Date.now()}-xray-iam`,
              source: 'RESOURCE_XRAY',
              resource: target.name,
              principal: first403.principal || '',
              errorText: first403.rawText || first403.summary || '',
            })
          );
        }
      } else if (diag.handoffType === 'VPC') {
        const details = target.meta?.details || {};
        sessionStorage.setItem(
          'cloudpulse_vpc_debugger_handoff',
          JSON.stringify({
            id: `${Date.now()}-xray-vpc`,
            source: 'RESOURCE_XRAY',
            vmName: target.name,
            network: details.network || 'default',
            destIp: details.internalIp || details.externalIp || '',
          })
        );
      }
    } catch {
      // ignore
    }

    setOpen(false);
    onNavigate?.(diag.studioId, diag.subTabId);
  };

  if (!open || !target) return null;

  const recentLogs = Array.isArray(data?.recentErrorLogs) ? data.recentErrorLogs : [];
  const iamSummary = data?.iamSummary || null;
  const diagnostics =
    Array.isArray(data?.recommendedDiagnostics) && data.recommendedDiagnostics.length > 0
      ? data.recommendedDiagnostics
      : buildFallbackDiagnostics(target.type);
  const metadataEntries = extractMetadataEntries(target);
  const permissionDeniedCount = recentLogs.filter((l) => l.isPermissionDenied).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Slide-Over Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Resource X-Ray Inspector: ${target.name}`}
        className="relative z-10 w-full max-w-xl h-full bg-white dark:bg-[#10141d] border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Sticky Identity Header */}
        <header className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#151a25] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/35">
                  <ScanSearch className="w-3.5 h-3.5" />
                  <span>Resource X-Ray</span>
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300/70 dark:border-zinc-700">
                  {target.type}
                </span>
                {target.status && (
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${getStatusPillClasses(
                      target.status
                    )}`}
                  >
                    {target.status}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 font-mono truncate">
                  {target.name}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyName}
                  title="Copy resource name"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
                >
                  {copiedName ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePinToIncident}
                  title="Pin this resource and its telemetry to an Incident Investigation Case"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-700 dark:text-zinc-200 hover:border-amber-500/60 hover:bg-amber-500/10 transition-colors shrink-0 cursor-pointer"
                >
                  {pinnedIncident ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Pinned</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>Pin to Incident</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{target.location}</span>
                </span>
                {target.projectId && (
                  <span className="truncate">project: {target.projectId}</span>
                )}
                {data?.inspectedAt && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatLogTimestamp(data.inspectedAt)}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => fetchInspection(target)}
                disabled={loading}
                aria-label="Refresh live inspection"
                title="Refresh live GCP telemetry"
                className="p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Resource X-Ray drawer"
                className="p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3.5 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Live Inspection Error</div>
                <p className="mt-0.5 leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {/* 1. Quick Launch Diagnostics Bar */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-amber-500" />
                <span>Quick Launch Diagnostics</span>
              </h3>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                1-click studio handoff
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {diagnostics.map((diag, idx) => {
                const isPrimary = idx === 0 && diag.badge === 'Primary';
                return (
                  <button
                    key={diag.id}
                    type="button"
                    onClick={() => handleLaunchDiagnostic(diag)}
                    title={diag.description || diag.label}
                    className={
                      isPrimary
                        ? 'inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer'
                        : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-800 dark:text-zinc-200 hover:border-amber-500/60 hover:bg-amber-500/5 transition-colors cursor-pointer'
                    }
                  >
                    <Terminal className="w-3.5 h-3.5 shrink-0" />
                    <span>{diag.label}</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Live Metadata & Telemetry Summary Grid */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              Live Metadata & Posture
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  72h Error Logs
                </div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                  {loading ? '...' : recentLogs.length}
                </div>
                {permissionDeniedCount > 0 && (
                  <div className="mt-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                    {permissionDeniedCount} IAM 403 hit{permissionDeniedCount > 1 ? 's' : ''}
                  </div>
                )}
              </div>

              <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  IAM Bindings
                </div>
                <div className="mt-1 text-base font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                  {loading ? '...' : iamSummary?.policyAvailable ? iamSummary.totalBindings : 'N/A'}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Project policy
                </div>
              </div>

              <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3 col-span-2 sm:col-span-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Broad IAM Roles
                </div>
                <div
                  className={`mt-1 text-base font-bold font-mono tabular-nums ${
                    (iamSummary?.riskyRoleCount || 0) > 0
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {loading ? '...' : iamSummary?.policyAvailable ? iamSummary.riskyRoleCount : 'N/A'}
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Owner / Editor / Public
                </div>
              </div>
            </div>

            {metadataEntries.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {metadataEntries.map((item) => (
                  <div
                    key={`${item.label}-${item.value}`}
                    className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] px-3 py-2.5 min-w-0"
                  >
                    <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 truncate">
                      {item.label}
                    </div>
                    <div
                      className={`mt-0.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 break-all ${
                        item.mono ? 'font-mono tabular-nums' : ''
                      }`}
                    >
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Recent Error Logs (72h) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                <FileWarning className="w-4 h-4 text-amber-500" />
                <span>Recent Error & Warning Logs (72h)</span>
              </h3>
              <span className="text-[11px] font-semibold font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                {loading ? 'Querying Cloud Logging...' : `${recentLogs.length} entries`}
              </span>
            </div>

            {loading ? (
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-6 flex items-center justify-center gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                <span>Querying live Cloud Logging v2 & IAM Policy APIs...</span>
              </div>
            ) : data?.loggingNote ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                {data.loggingNote}
              </div>
            ) : recentLogs.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Zero WARNING, ERROR, or CRITICAL log entries mentioning{' '}
                  <span className="font-mono font-bold">{target.name}</span> in the past 72h.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${getSeverityPillClasses(
                            log.severity
                          )}`}
                        >
                          {log.severity}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {log.logName}
                        </span>
                        {log.statusCode ? (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                            status {log.statusCode}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                        {formatLogTimestamp(log.timestamp)}
                      </span>
                    </div>

                    <p className="text-xs font-mono text-zinc-800 dark:text-zinc-200 break-words leading-relaxed">
                      {log.summary}
                    </p>

                    {(log.principal || log.isPermissionDenied) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-200/80 dark:border-zinc-800">
                        <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate max-w-[260px]">
                          {log.principal ? `principal: ${log.principal}` : 'IAM permission failure detected'}
                        </span>
                        {log.isPermissionDenied && (
                          <button
                            type="button"
                            onClick={() => handleDebug403InIam(log)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Debug 403 in IAM</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Relevant IAM Principals & Bindings */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-500" />
                <span>Relevant IAM Principals</span>
              </h3>
              {iamSummary?.policyAvailable && (
                <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                  {iamSummary.matchingMembers.length} surfaced
                </span>
              )}
            </div>

            {loading ? (
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-4 text-xs text-zinc-500 dark:text-zinc-400">
                Loading project IAM bindings...
              </div>
            ) : iamSummary?.note ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                {iamSummary.note}
              </div>
            ) : iamSummary?.matchingMembers?.length > 0 ? (
              <div className="space-y-2">
                {iamSummary.matchingMembers.map((entry) => (
                  <div
                    key={entry.member}
                    className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 break-all">
                        {entry.member}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border shrink-0 ${
                          entry.matchedDirectly
                            ? 'bg-amber-500/15 text-amber-900 dark:text-amber-200 border-amber-500/35'
                            : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-300/70 dark:border-zinc-700'
                        }`}
                      >
                        {entry.matchedDirectly ? 'Direct Match' : 'Service Account'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.roles.slice(0, 6).map((role) => (
                        <span
                          key={role}
                          className="px-2 py-0.5 rounded text-[11px] font-mono bg-white dark:bg-[#10141d] border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300"
                        >
                          {role}
                        </span>
                      ))}
                      {entry.roles.length > 6 && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                          +{entry.roles.length - 6} more
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-4 flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>No matching service accounts or direct IAM bindings found for this resource.</span>
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <footer className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#151a25] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Press <kbd className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 font-mono text-[11px]">Esc</kbd> to close
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-3 py-1.5 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#1a2130] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
}
