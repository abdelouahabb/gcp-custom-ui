import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  Copy,
  Database,
  Download,
  FileCode2,
  FileText,
  Filter,
  GitCompare,
  Layers,
  Lock,
  Pin,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  StudioShell,
  StudioHeader,
  StudioCard,
  SegmentedToggle,
  CollapsibleStrip,
  KpiStrip,
  KpiTile,
  ActionFooter,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';

function downloadText(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content || ''], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatAttrValue(val) {
  if (Array.isArray(val)) return val.length ? val.join(', ') : '[]';
  if (val === null || val === undefined || val === '') return '—';
  return String(val);
}

const CATEGORY_META = {
  CLICK_OPS_DRIFT: {
    label: 'Click-Ops Drifted',
    shortLabel: 'Drifted',
    badgeClass:
      'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300',
  },
  UNMANAGED_SHADOW: {
    label: 'Unmanaged Shadow',
    shortLabel: 'Shadow',
    badgeClass:
      'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  },
  ORPHANED_STATE: {
    label: 'Orphaned State',
    shortLabel: 'Orphaned',
    badgeClass:
      'border-orange-500/35 bg-orange-500/10 text-orange-800 dark:text-orange-300',
  },
  IN_SYNC: {
    label: 'In Sync',
    shortLabel: 'In Sync',
    badgeClass:
      'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
};

export default function TerraformDriftControlPlane({
  projectId,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const activeProjectRef = useRef(projectId);
  const discoveryAbortRef = useRef(null);
  const analyzeAbortRef = useRef(null);
  const fileInputRef = useRef(null);

  const [sourceMode, setSourceMode] = useState('GCS_LIVE'); // GCS_LIVE | PASTE_UPLOAD
  const [discovering, setDiscovering] = useState(false);
  const [discovery, setDiscovery] = useState(null);
  const [selectedBucket, setSelectedBucket] = useState('');
  const [selectedObject, setSelectedObject] = useState('');

  const [pastedStateJson, setPastedStateJson] = useState('');
  const [pastedLockJson, setPastedLockJson] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRows, setExpandedRows] = useState({});
  const [artifactTab, setArtifactTab] = useState('RECONCILIATION_TF'); // RECONCILIATION_TF | PR_REPORT_MD
  const [pinnedIds, setPinnedIds] = useState({});

  const notifyToast = useCallback(
    (msg) => {
      if (typeof onShowToast === 'function') onShowToast(msg);
    },
    [onShowToast]
  );

  const notifyError = useCallback(
    (msg) => {
      setErrorBanner(msg);
      if (typeof onShowError === 'function') onShowError(msg);
    },
    [onShowError]
  );

  const copyText = useCallback(
    async (text, label) => {
      try {
        await navigator.clipboard.writeText(text || '');
        notifyToast(`Copied ${label} to clipboard`);
      } catch {
        notifyError(`Unable to copy ${label} to clipboard.`);
      }
    },
    [notifyToast, notifyError]
  );

  const discoverStates = useCallback(
    async (targetProject) => {
      const reqProj = targetProject || activeProjectRef.current;
      if (!reqProj) return;

      discoveryAbortRef.current?.abort();
      const controller = new AbortController();
      discoveryAbortRef.current = controller;

      setDiscovering(true);
      setErrorBanner('');

      try {
        const { data } = await axios.get(
          `/api/project/${encodeURIComponent(reqProj)}/tf-drift/states`,
          { signal: controller.signal }
        );
        if (activeProjectRef.current !== reqProj) return;
        setDiscovery(data);
        const firstPrimary =
          (data?.states || []).find((s) => !s.isBackup) || (data?.states || [])[0];
        if (firstPrimary) {
          setSelectedBucket(firstPrimary.bucket);
          setSelectedObject(firstPrimary.object);
        }
      } catch (err) {
        if (axios.isCancel(err) || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        if (activeProjectRef.current !== reqProj) return;
        const msg =
          err?.response?.data?.error ||
          err?.message ||
          'Failed to scan GCS buckets for Terraform remote states.';
        notifyError(msg);
      } finally {
        if (activeProjectRef.current === reqProj) {
          setDiscovering(false);
        }
      }
    },
    [notifyError]
  );

  // Reset state & abort in-flight requests whenever projectId changes
  useEffect(() => {
    activeProjectRef.current = projectId;
    discoveryAbortRef.current?.abort();
    analyzeAbortRef.current?.abort();

    setDiscovery(null);
    setSelectedBucket('');
    setSelectedObject('');
    setResult(null);
    setErrorBanner('');
    setCategoryFilter('ALL');
    setSearchQuery('');
    setExpandedRows({});
    setPinnedIds({});
    setAnalyzing(false);

    if (projectId) {
      discoverStates(projectId);
    }

    return () => {
      discoveryAbortRef.current?.abort();
      analyzeAbortRef.current?.abort();
    };
  }, [projectId, discoverStates]);

  const handleStateFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      notifyError(`Selected state file "${file.name}" (${formatBytes(file.size)}) exceeds the 5 MB limit.`);
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setPastedStateJson(text);
      setUploadedFileName(file.name);
      notifyToast(`Loaded ${file.name} (${formatBytes(file.size)})`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const runDriftAnalysis = async () => {
    const reqProj = activeProjectRef.current;
    if (!reqProj) return;

    const payload =
      sourceMode === 'GCS_LIVE'
        ? {
            bucket: selectedBucket.trim(),
            object: selectedObject.trim(),
          }
        : {
            stateJson: pastedStateJson.trim(),
            ...(pastedLockJson.trim() ? { lockJson: pastedLockJson.trim() } : {}),
          };

    if (sourceMode === 'GCS_LIVE' && (!payload.bucket || !payload.object)) {
      notifyError('Select a discovered GCS .tfstate object or enter a bucket and object path.');
      return;
    }
    if (sourceMode === 'PASTE_UPLOAD' && !payload.stateJson) {
      notifyError('Paste a .tfstate JSON payload or upload a .tfstate file first.');
      return;
    }

    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setAnalyzing(true);
    setErrorBanner('');

    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(reqProj)}/tf-drift/analyze`,
        payload,
        { signal: controller.signal }
      );
      if (activeProjectRef.current !== reqProj) return;
      setResult(data);
      setCategoryFilter('ALL');
      // Auto-expand first 3 drifted rows for immediate inspection
      const autoExpand = {};
      for (const item of (data?.items || []).filter((i) => i.category === 'CLICK_OPS_DRIFT').slice(0, 3)) {
        autoExpand[item.id] = true;
      }
      setExpandedRows(autoExpand);
      notifyToast(
        `Drift analysis complete: ${data?.driftScorePct ?? 0}% IaC coverage (${data?.summary?.driftedCount || 0} drifted, ${data?.summary?.shadowCount || 0} shadow, ${data?.summary?.orphanedCount || 0} orphaned)`
      );
    } catch (err) {
      if (axios.isCancel(err) || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      if (activeProjectRef.current !== reqProj) return;
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Terraform Click-Ops drift analysis failed.';
      notifyError(msg);
    } finally {
      if (activeProjectRef.current === reqProj) {
        setAnalyzing(false);
      }
    }
  };

  const handlePinToIncident = (item) => {
    if (!item) return;
    const catLabel = CATEGORY_META[item.category]?.label || item.category;
    const diffSummary =
      item.diffs?.length > 0
        ? item.diffs
            .map(
              (d) =>
                `${d.attribute}: state=${formatAttrValue(d.stateValue)} vs live=${formatAttrValue(d.liveValue)}`
            )
            .join('; ')
        : item.remediation?.summary || '';

    window.dispatchEvent(
      new CustomEvent('cloudpulse:pin-incident-evidence', {
        detail: {
          projectId,
          sourceStudio: 'TF_DRIFT_CONTROL_PLANE',
          title: `[${catLabel}] ${item.tfType}: ${item.resourceName}`,
          severity: item.severity || 'HIGH',
          summary: `${catLabel} detected on ${item.resourceName} (${item.location}). ${diffSummary}`,
          resource: item.resourceName,
          command: item.importCli || item.remediation?.stateRmCli || item.remediation?.refreshOnlyCli || '',
          pinnedAt: new Date().toISOString(),
        },
      })
    );
    setPinnedIds((prev) => ({ ...prev, [item.id]: true }));
    notifyToast(`Pinned "${item.resourceName}" drift evidence to Incident Case`);
  };

  // Active lock banner: prefer analyzed result's lockInfo, fallback to discovered locks for selected state
  const activeLocks = useMemo(() => {
    if (result?.lockInfo?.locked) {
      return [
        {
          ...result.lockInfo,
          gcsUri:
            result.source?.bucket && result.source?.siblingLockObject
              ? `gs://${result.source.bucket}/${result.source.siblingLockObject}`
              : result.lockInfo.path || 'Inline .tflock',
        },
      ];
    }
    const discovered = Array.isArray(discovery?.locks) ? discovery.locks : [];
    return discovered.filter((lk) => lk?.locked);
  }, [result, discovery]);

  const filteredItems = useMemo(() => {
    const items = Array.isArray(result?.items) ? result.items : [];
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (!q) return true;
      const haystack = [
        item.resourceName,
        item.tfType,
        item.tfAddress,
        item.suggestedTfAddress,
        item.location,
        item.resourceTypeLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [result, categoryFilter, searchQuery]);

  const summary = result?.summary || {
    inSyncCount: 0,
    driftedCount: 0,
    shadowCount: 0,
    orphanedCount: 0,
    totalLiveCount: 0,
    totalStateCount: 0,
    totalEvaluated: 0,
  };

  const canAnalyze =
    Boolean(projectId) &&
    !analyzing &&
    (sourceMode === 'GCS_LIVE'
      ? Boolean(selectedBucket.trim() && selectedObject.trim())
      : Boolean(pastedStateJson.trim()));

  const coverageTone =
    (result?.driftScorePct ?? 100) >= 85
      ? 'success'
      : (result?.driftScorePct ?? 100) >= 55
        ? 'warning'
        : 'danger';

  return (
    <StudioShell>
      <StudioHeader
        icon={GitCompare}
        title="Terraform Remote State, .tflock & Click-Ops Drift Control Plane"
        badge="LIVE GCS + 6-DOMAIN DIFF"
        subtitle="Diff real GCS .tfstate files against live Compute, Storage, Cloud Run, Cloud SQL, GKE, and VPC Firewall infrastructure and compile Terraform 1.5+ import {} plans."
        guideTitle="How Live Click-Ops Drift Detection Works"
        guide={
          <div className="space-y-1.5">
            <p>
              <strong>1. Live Remote State &amp; Lock Discovery:</strong> Scans your project&apos;s GCS buckets for{' '}
              <code className="font-mono">.tfstate</code> and active <code className="font-mono">.tflock</code> files,
              redacting any embedded secrets or passwords before analysis.
            </p>
            <p>
              <strong>2. 4-Way Live Diff:</strong> Compares managed state resources against live GCP REST APIs to flag{' '}
              <strong>Click-Ops Drifted</strong> attributes, <strong>Unmanaged Shadow</strong> resources created in the
              Console, and <strong>Orphaned State</strong> entries deleted out-of-band.
            </p>
            <p>
              <strong>3. Reconciliation Compiler:</strong> Emits copy-ready Terraform 1.5+{' '}
              <code className="font-mono">import &#123; &#125;</code> blocks (<code className="font-mono">reconciliation.tf</code>),{' '}
              <code className="font-mono">terraform state rm</code> commands, and a GitHub PR Markdown Drift Report.
            </p>
          </div>
        }
        actions={
          <>
            <SecondaryButton
              icon={RefreshCw}
              loading={discovering}
              disabled={!projectId || discovering}
              onClick={() => discoverStates(projectId)}
            >
              Rescan GCS
            </SecondaryButton>
            {result && (
              <SecondaryButton
                icon={Download}
                onClick={() => {
                  downloadText(
                    `reconciliation-${projectId}.tf`,
                    result.reconciliationTf,
                    'text/plain;charset=utf-8'
                  );
                  notifyToast('Downloaded reconciliation.tf');
                }}
              >
                reconciliation.tf
              </SecondaryButton>
            )}
            {result && (
              <SecondaryButton
                icon={FileText}
                onClick={() => {
                  downloadText(
                    `tf-drift-report-${projectId}.md`,
                    result.prDriftReportMd,
                    'text/markdown;charset=utf-8'
                  );
                  notifyToast('Downloaded PR Drift Report (.md)');
                }}
              >
                PR Report .md
              </SecondaryButton>
            )}
          </>
        }
      />

      {/* Active .tflock Alert Card */}
      {activeLocks.length > 0 && (
        <div className="space-y-3">
          {activeLocks.map((lk, idx) => (
            <StudioCard
              key={`${lk.id || idx}-${lk.gcsUri || idx}`}
              variant="alert"
              padding="sm"
              icon={Lock}
              title={
                lk.isStale
                  ? `Stale Terraform State Lock Detected (${lk.ageMinutes}m > ${lk.staleThresholdMinutes}m)`
                  : 'Active Terraform Remote State Lock (.tflock)'
              }
              badge={lk.isStale ? 'STALE LOCK' : 'LOCKED'}
              subtitle={lk.gcsUri || lk.path || 'Remote GCS backend lock'}
              actions={
                <>
                  {lk.forceUnlockCli && (
                    <SecondaryButton
                      size="sm"
                      icon={Copy}
                      onClick={() => copyText(lk.forceUnlockCli, 'force-unlock CLI')}
                    >
                      Copy force-unlock
                    </SecondaryButton>
                  )}
                  {lk.forceUnlockCli && typeof onRunInShell === 'function' && (
                    <SecondaryButton
                      size="sm"
                      icon={Terminal}
                      onClick={() => onRunInShell(lk.forceUnlockCli)}
                    >
                      Open in Shell
                    </SecondaryButton>
                  )}
                </>
              }
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-md border border-amber-500/25 bg-white/70 dark:bg-zinc-900/70 px-3 py-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Lock Holder (Who)
                  </div>
                  <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                    {lk.who || 'unknown'}
                  </div>
                </div>
                <div className="rounded-md border border-amber-500/25 bg-white/70 dark:bg-zinc-900/70 px-3 py-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Operation
                  </div>
                  <div className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate mt-0.5">
                    {lk.operation || 'OperationTypeApply'}
                  </div>
                </div>
                <div className="rounded-md border border-amber-500/25 bg-white/70 dark:bg-zinc-900/70 px-3 py-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Lock Age
                  </div>
                  <div
                    className={`font-mono tabular-nums text-xs font-bold mt-0.5 ${
                      lk.isStale
                        ? 'text-red-700 dark:text-red-300'
                        : 'text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {lk.ageMinutes !== null && lk.ageMinutes !== undefined
                      ? `${lk.ageMinutes} min${lk.isStale ? ' (STALE)' : ''}`
                      : 'Unknown'}
                  </div>
                </div>
                <div className="rounded-md border border-amber-500/25 bg-white/70 dark:bg-zinc-900/70 px-3 py-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Lock ID
                  </div>
                  <div className="font-mono text-xs text-zinc-800 dark:text-zinc-200 truncate mt-0.5">
                    {lk.id}
                  </div>
                </div>
              </div>
              {lk.forceUnlockCli && (
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 px-3 py-2 font-mono text-xs flex items-center justify-between gap-2 overflow-x-auto">
                  <code className="whitespace-nowrap">{lk.forceUnlockCli}</code>
                  <span className="text-[11px] text-amber-300 shrink-0">
                    Verify no CI runner is active before unlocking
                  </span>
                </div>
              )}
            </StudioCard>
          ))}
        </div>
      )}

      {/* State Source Selector Card */}
      <StudioCard
        icon={Database}
        title="Remote State Source & Live Diff Configuration"
        subtitle="Select a live GCS .tfstate object discovered in this project or paste/upload a local .tfstate file."
        badge={projectId || 'No Project'}
      >
        <SegmentedToggle
          ariaLabel="Terraform state input mode"
          value={sourceMode}
          onChange={setSourceMode}
          options={[
            {
              value: 'GCS_LIVE',
              label: 'Live GCS .tfstate Discovery',
              icon: Cloud,
              badge: discovery?.states?.length ?? 0,
            },
            {
              value: 'PASTE_UPLOAD',
              label: 'Paste / Upload .tfstate',
              icon: Upload,
            },
          ]}
          hint={
            sourceMode === 'GCS_LIVE'
              ? discovery
                ? `Scanned ${discovery.scannedBuckets} of ${discovery.totalBuckets} bucket(s)`
                : 'Scanning project GCS buckets...'
              : 'Secrets and passwords are automatically redacted before diffing'
          }
        />

        {errorBanner && (
          <div className="rounded-md border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
        )}

        {sourceMode === 'GCS_LIVE' ? (
          <div className="space-y-3.5">
            {discovery?.warning && (
              <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                {discovery.warning}
              </div>
            )}

            {Array.isArray(discovery?.states) && discovery.states.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Discovered Remote States ({discovery.states.length})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {discovery.states.map((st) => {
                    const isSelected =
                      selectedBucket === st.bucket && selectedObject === st.object;
                    return (
                      <button
                        key={st.gcsUri}
                        type="button"
                        onClick={() => {
                          setSelectedBucket(st.bucket);
                          setSelectedObject(st.object);
                        }}
                        className={`text-left rounded-md border px-3.5 py-2.5 transition-colors cursor-pointer space-y-1 ${
                          isSelected
                            ? 'border-amber-500 bg-amber-500/15 text-amber-950 dark:text-amber-100'
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] text-zinc-800 dark:text-zinc-200 hover:border-amber-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold truncate">
                            {st.gcsUri}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {st.hasActiveLock && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-red-500/35 bg-red-500/10 text-[11px] font-semibold text-red-700 dark:text-red-300">
                                <Lock className="w-3 h-3" />
                                Locked
                              </span>
                            )}
                            {st.isBackup && (
                              <span className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                                Backup
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                          <span>{formatBytes(st.size)}</span>
                          {st.location && <span>{st.location}</span>}
                          {st.updated && (
                            <span>Updated {new Date(st.updated).toLocaleString()}</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              !discovering && (
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] px-4 py-3 text-xs text-zinc-600 dark:text-zinc-400">
                  No <code className="font-mono">.tfstate</code> files were auto-discovered in the scanned buckets.
                  Enter a bucket &amp; object path below or switch to <strong>Paste / Upload .tfstate</strong>.
                </div>
              )
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  GCS State Bucket
                </label>
                <input
                  type="text"
                  value={selectedBucket}
                  onChange={(e) => setSelectedBucket(e.target.value)}
                  placeholder="e.g. my-org-terraform-state"
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0b0f17] px-3 py-2 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  State Object Path
                </label>
                <input
                  type="text"
                  value={selectedObject}
                  onChange={(e) => setSelectedObject(e.target.value)}
                  placeholder="e.g. env/prod/default.tfstate"
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0b0f17] px-3 py-2 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Terraform State v4 JSON (.tfstate)
                {uploadedFileName && (
                  <span className="ml-2 font-mono text-[11px] text-amber-700 dark:text-amber-300">
                    Loaded: {uploadedFileName}
                  </span>
                )}
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".tfstate,.json,application/json"
                  onChange={handleStateFileUpload}
                  className="hidden"
                />
                <SecondaryButton
                  size="sm"
                  icon={Upload}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload .tfstate File
                </SecondaryButton>
                {pastedStateJson && (
                  <SecondaryButton
                    size="sm"
                    icon={Trash2}
                    onClick={() => {
                      setPastedStateJson('');
                      setUploadedFileName('');
                    }}
                  >
                    Clear
                  </SecondaryButton>
                )}
              </div>
            </div>

            <textarea
              rows={7}
              value={pastedStateJson}
              onChange={(e) => setPastedStateJson(e.target.value)}
              placeholder='Paste Terraform state v4 JSON (e.g. { "version": 4, "terraform_version": "1.9.0", "resources": [ ... ] })'
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0b0f17] p-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
            />

            <CollapsibleStrip
              label="Optional: Paste .tflock JSON"
              summary="Check lock age & generate force-unlock CLI"
              icon={Lock}
              defaultOpen={false}
            >
              <textarea
                rows={4}
                value={pastedLockJson}
                onChange={(e) => setPastedLockJson(e.target.value)}
                placeholder='Optional .tflock JSON: { "ID": "...", "Operation": "OperationTypeApply", "Who": "ci@runner", "Created": "2026-..." }'
                className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0b0f17] p-3 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </CollapsibleStrip>
          </div>
        )}

        <ActionFooter
          hint={
            result
              ? `Last analyzed ${new Date(result.analyzedAt).toLocaleTimeString()} · ${summary.totalStateCount} state vs ${summary.totalLiveCount} live GCP resource(s)`
              : 'Queries live Compute, GCS, Cloud Run, Cloud SQL, GKE & Firewall APIs in parallel'
          }
          primaryAction={
            <PrimaryButton
              icon={Play}
              loading={analyzing}
              disabled={!canAnalyze}
              onClick={runDriftAnalysis}
            >
              {analyzing ? 'Diffing Live GCP Estate...' : 'Run Live Click-Ops Drift Diff'}
            </PrimaryButton>
          }
        />
      </StudioCard>

      {/* Results Area */}
      {result && (
        <>
          {/* 4-KPI Strip */}
          <KpiStrip columns={4}>
            <KpiTile
              label="IaC Coverage"
              value={`${result.driftScorePct}%`}
              sublabel={`${summary.inSyncCount} in sync · ${summary.totalLiveCount} live`}
              icon={CheckCircle2}
              tone={coverageTone}
              active={categoryFilter === 'ALL'}
              onClick={() => setCategoryFilter('ALL')}
            />
            <KpiTile
              label="Click-Ops Drifted"
              value={summary.driftedCount}
              sublabel="State vs live attribute diff"
              icon={ShieldAlert}
              tone={summary.driftedCount > 0 ? 'danger' : 'success'}
              active={categoryFilter === 'CLICK_OPS_DRIFT'}
              onClick={() =>
                setCategoryFilter((prev) =>
                  prev === 'CLICK_OPS_DRIFT' ? 'ALL' : 'CLICK_OPS_DRIFT'
                )
              }
            />
            <KpiTile
              label="Unmanaged Shadow"
              value={summary.shadowCount}
              sublabel="Live GCP outside .tfstate"
              icon={Layers}
              tone={summary.shadowCount > 0 ? 'warning' : 'success'}
              active={categoryFilter === 'UNMANAGED_SHADOW'}
              onClick={() =>
                setCategoryFilter((prev) =>
                  prev === 'UNMANAGED_SHADOW' ? 'ALL' : 'UNMANAGED_SHADOW'
                )
              }
            />
            <KpiTile
              label="Orphaned State"
              value={summary.orphanedCount}
              sublabel="Deleted out-of-band in GCP"
              icon={AlertTriangle}
              tone={summary.orphanedCount > 0 ? 'warning' : 'success'}
              active={categoryFilter === 'ORPHANED_STATE'}
              onClick={() =>
                setCategoryFilter((prev) =>
                  prev === 'ORPHANED_STATE' ? 'ALL' : 'ORPHANED_STATE'
                )
              }
            />
          </KpiStrip>

          {/* Filterable Drift Diff Table */}
          <StudioCard
            icon={Filter}
            title="Live State vs GCP Infrastructure Diff"
            badge={`${filteredItems.length} of ${result.items?.length || 0}`}
            subtitle={
              result.stateMeta?.terraformVersion
                ? `Terraform v${result.stateMeta.terraformVersion} · Serial ${result.stateMeta.serial ?? 'n/a'} · ${result.source?.gcsUri || 'Inline .tfstate'}`
                : result.source?.gcsUri || 'Inline .tfstate'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedToggle
                size="sm"
                ariaLabel="Drift category filter"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: 'ALL', label: 'All', badge: result.items?.length || 0 },
                  { value: 'CLICK_OPS_DRIFT', label: 'Drifted', badge: summary.driftedCount },
                  { value: 'UNMANAGED_SHADOW', label: 'Shadow', badge: summary.shadowCount },
                  { value: 'ORPHANED_STATE', label: 'Orphaned', badge: summary.orphanedCount },
                  { value: 'IN_SYNC', label: 'In Sync', badge: summary.inSyncCount },
                ]}
              />

              <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by resource, type, region..."
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#0b0f17] pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] px-4 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                No resources match the current filter.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredItems.map((item) => {
                  const meta = CATEGORY_META[item.category] || CATEGORY_META.IN_SYNC;
                  const isExpanded = Boolean(expandedRows[item.id]);
                  const hasDetails =
                    (item.diffs && item.diffs.length > 0) ||
                    Boolean(item.importBlockHcl) ||
                    Boolean(item.remediation?.stateRmCli) ||
                    Boolean(item.liveAttributes);

                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141925] overflow-hidden"
                    >
                      <div className="px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRows((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="flex items-start gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                        >
                          {hasDetails &&
                            (isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                            ))}
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                              <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                {item.resourceName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                                {item.resourceTypeLabel}
                              </span>
                              {item.location && (
                                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {item.location}
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                              {item.tfAddress || item.suggestedTfAddress || item.tfType}
                              {item.diffs?.length > 0 && (
                                <span className="ml-2 text-red-700 dark:text-red-300 font-semibold">
                                  ({item.diffs.length} attribute diff
                                  {item.diffs.length === 1 ? '' : 's'})
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {item.category === 'UNMANAGED_SHADOW' && item.importCli && (
                            <SecondaryButton
                              size="sm"
                              icon={Copy}
                              onClick={() => copyText(item.importCli, 'terraform import CLI')}
                            >
                              Copy import
                            </SecondaryButton>
                          )}
                          {item.category === 'ORPHANED_STATE' && item.remediation?.stateRmCli && (
                            <SecondaryButton
                              size="sm"
                              icon={Copy}
                              onClick={() =>
                                copyText(item.remediation.stateRmCli, 'terraform state rm CLI')
                              }
                            >
                              Copy state rm
                            </SecondaryButton>
                          )}
                          {item.category !== 'IN_SYNC' && (
                            <SecondaryButton
                              size="sm"
                              icon={Pin}
                              active={Boolean(pinnedIds[item.id])}
                              onClick={() => handlePinToIncident(item)}
                            >
                              {pinnedIds[item.id] ? 'Pinned' : 'Pin to Incident'}
                            </SecondaryButton>
                          )}
                        </div>
                      </div>

                      {isExpanded && hasDetails && (
                        <div className="px-4 pb-3.5 pt-2.5 border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#0f131c] space-y-3">
                          {/* Side-by-side State vs Live GCP attribute diff */}
                          {item.category === 'CLICK_OPS_DRIFT' && item.diffs?.length > 0 && (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs">
                                <thead>
                                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                    <th className="py-1.5 pr-3">Attribute</th>
                                    <th className="py-1.5 px-3">.tfstate (Expected)</th>
                                    <th className="py-1.5 pl-3">Live GCP (Actual)</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 font-mono">
                                  {item.diffs.map((df) => (
                                    <tr key={df.attribute}>
                                      <td className="py-2 pr-3 font-semibold text-zinc-800 dark:text-zinc-200">
                                        {df.attribute}
                                      </td>
                                      <td className="py-2 px-3 text-emerald-700 dark:text-emerald-300 bg-emerald-500/5">
                                        {formatAttrValue(df.stateValue)}
                                      </td>
                                      <td className="py-2 pl-3 text-red-700 dark:text-red-300 bg-red-500/5">
                                        {formatAttrValue(df.liveValue)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {/* Shadow Resource Terraform 1.5+ import {} HCL block */}
                          {item.category === 'UNMANAGED_SHADOW' && item.importBlockHcl && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                  Terraform 1.5+ Declarative Import Block
                                </span>
                                <SecondaryButton
                                  size="sm"
                                  icon={Copy}
                                  onClick={() =>
                                    copyText(item.importBlockHcl, 'import {} HCL block')
                                  }
                                >
                                  Copy HCL
                                </SecondaryButton>
                              </div>
                              <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-3 font-mono text-xs overflow-x-auto">
                                {item.importBlockHcl}
                              </pre>
                            </div>
                          )}

                          {/* Orphaned State Cleanup CLI */}
                          {item.category === 'ORPHANED_STATE' && item.remediation && (
                            <div className="space-y-1.5 text-xs">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                                Recommended State Reconciliation CLI
                              </div>
                              <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-3 font-mono text-xs overflow-x-auto">
                                {[
                                  item.remediation.stateRmCli,
                                  '# Or refresh state non-destructively:',
                                  item.remediation.refreshOnlyCli,
                                ]
                                  .filter(Boolean)
                                  .join('\n')}
                              </pre>
                            </div>
                          )}

                          {/* In-Sync tracked attributes snapshot */}
                          {item.category === 'IN_SYNC' && item.liveAttributes && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                              {Object.entries(item.liveAttributes).map(([k, v]) => (
                                <div
                                  key={k}
                                  className="rounded border border-zinc-200/80 dark:border-zinc-800 px-2.5 py-1.5"
                                >
                                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                    {k}
                                  </div>
                                  <div className="font-mono text-xs text-zinc-900 dark:text-zinc-100 truncate">
                                    {formatAttrValue(v)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </StudioCard>

          {/* Reconciliation HCL & PR Drift Report Artifacts */}
          <StudioCard
            icon={FileCode2}
            title="Compiled Reconciliation Plan & PR Drift Report"
            subtitle="Ready-to-apply Terraform 1.5+ import {} blocks and copy-paste GitHub Pull Request Markdown summary."
            actions={
              <>
                <SecondaryButton
                  size="sm"
                  icon={Copy}
                  onClick={() =>
                    copyText(
                      artifactTab === 'RECONCILIATION_TF'
                        ? result.reconciliationTf
                        : result.prDriftReportMd,
                      artifactTab === 'RECONCILIATION_TF'
                        ? 'reconciliation.tf'
                        : 'PR Drift Report (.md)'
                    )
                  }
                >
                  Copy
                </SecondaryButton>
                <SecondaryButton
                  size="sm"
                  icon={Download}
                  onClick={() => {
                    if (artifactTab === 'RECONCILIATION_TF') {
                      downloadText(
                        `reconciliation-${projectId}.tf`,
                        result.reconciliationTf,
                        'text/plain;charset=utf-8'
                      );
                      notifyToast('Downloaded reconciliation.tf');
                    } else {
                      downloadText(
                        `tf-drift-report-${projectId}.md`,
                        result.prDriftReportMd,
                        'text/markdown;charset=utf-8'
                      );
                      notifyToast('Downloaded PR Drift Report (.md)');
                    }
                  }}
                >
                  Download
                </SecondaryButton>
              </>
            }
          >
            <SegmentedToggle
              size="sm"
              ariaLabel="Reconciliation artifact view"
              value={artifactTab}
              onChange={setArtifactTab}
              options={[
                {
                  value: 'RECONCILIATION_TF',
                  label: 'reconciliation.tf (import {} blocks)',
                  icon: FileCode2,
                },
                {
                  value: 'PR_REPORT_MD',
                  label: 'GitHub PR Drift Report (.md)',
                  icon: FileText,
                },
              ]}
            />

            <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-4 font-mono text-xs leading-relaxed overflow-x-auto max-h-[420px]">
              {artifactTab === 'RECONCILIATION_TF'
                ? result.reconciliationTf
                : result.prDriftReportMd}
            </pre>
          </StudioCard>
        </>
      )}
    </StudioShell>
  );
}
