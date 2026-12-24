import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Radio,
  FileText,
  Database,
  Network,
  Table2,
  Layers,
  CloudUpload,
  GitCompareArrows,
  FileCode2,
  Terminal,
  Rocket,
  Copy,
  Check,
  Download,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Loader2,
  PlusCircle,
  Equal,
  Cloud,
  Info,
} from 'lucide-react';

const PROMOTE_ENGINES = [
  { id: 'PUBSUB', label: 'Pub/Sub', icon: Radio },
  { id: 'SPANNER', label: 'Spanner', icon: Network },
  { id: 'BIGTABLE', label: 'Bigtable', icon: Table2 },
  { id: 'FIRESTORE', label: 'Firestore', icon: FileText },
  { id: 'DATASTORE', label: 'Datastore', icon: Database },
  { id: 'ALLOYDB_OMNI', label: 'AlloyDB Omni', icon: Layers },
];

const OUTPUT_TABS = [
  {
    id: 'TERRAFORM',
    label: 'Terraform (.tf)',
    icon: FileCode2,
    featureId: 'EMU_PROMOTE_TAB_TERRAFORM',
  },
  {
    id: 'GCLOUD',
    label: 'gcloud CLI (.sh)',
    icon: Terminal,
    featureId: 'EMU_PROMOTE_TAB_GCLOUD',
  },
  {
    id: 'APPLY_LIVE',
    label: 'Apply Live to GCP',
    icon: Rocket,
    featureId: 'EMU_PROMOTE_TAB_APPLY_LIVE',
  },
];

const TAB_ACTIVE =
  'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300';
const TAB_INACTIVE =
  'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/45 hover:text-zinc-900 dark:hover:text-zinc-100';

const INPUT_CLS =
  'w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-amber-500';

function isCancelled(err) {
  return Boolean(err?.__cancelledByUser || err?.response?.status === 499);
}

function errorText(err, fallback) {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

function formatDiffItem(item) {
  if (item === null || item === undefined) {
    return { kind: '', name: '', detail: '' };
  }
  if (typeof item === 'string') {
    return { kind: '', name: item, detail: '' };
  }
  const kind = item.kind || item.type || item.resourceType || '';
  const name =
    item.name ||
    item.id ||
    item.resource ||
    item.label ||
    item.table ||
    item.topic ||
    JSON.stringify(item);
  const detail = item.detail || item.error || item.description || item.reason || item.status || '';
  return { kind: String(kind), name: String(name), detail: String(detail) };
}

function triggerDownload(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([String(content || '')], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function EmulatorPromoteToCloudPanel({
  projectId,
  emulators = [],
  toast,
}) {
  const byType = useMemo(
    () => Object.fromEntries((emulators || []).map((e) => [e.emulatorType, e])),
    [emulators]
  );

  const [selectedEngine, setSelectedEngine] = useState(() => {
    const firstRunning = PROMOTE_ENGINES.find(
      (eng) => byType[eng.id]?.status === 'RUNNING'
    );
    return firstRunning ? firstRunning.id : 'PUBSUB';
  });
  const [targetInstanceId, setTargetInstanceId] = useState('');
  const [targetDatabaseId, setTargetDatabaseId] = useState('');
  const [allowPermissiveRules, setAllowPermissiveRules] = useState(false);

  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');
  const [planResult, setPlanResult] = useState(null);

  const [activeOutputTab, setActiveOutputTab] = useState('TERRAFORM');
  const [copiedKey, setCopiedKey] = useState(null);

  const [applyBusy, setApplyBusy] = useState(false);
  const [applyError, setApplyError] = useState('');
  const [applyReceipt, setApplyReceipt] = useState(null);

  const activeProjectRef = useRef(projectId);
  const activeEngineRef = useRef(selectedEngine);
  const planReqIdRef = useRef(0);
  const applyReqIdRef = useRef(0);

  activeProjectRef.current = projectId;
  activeEngineRef.current = selectedEngine;

  // Reset stale plan/receipt and invalidate in-flight requests when switching GCP project
  useEffect(() => {
    planReqIdRef.current += 1;
    applyReqIdRef.current += 1;
    setPlanBusy(false);
    setApplyBusy(false);
    setPlanResult(null);
    setPlanError('');
    setApplyReceipt(null);
    setApplyError('');
    setAllowPermissiveRules(false);
  }, [projectId]);

  const handleSelectEngine = (engineId) => {
    planReqIdRef.current += 1;
    applyReqIdRef.current += 1;
    activeEngineRef.current = engineId;
    setSelectedEngine(engineId);
    setPlanBusy(false);
    setApplyBusy(false);
    setPlanResult(null);
    setPlanError('');
    setApplyReceipt(null);
    setApplyError('');
    setAllowPermissiveRules(false);
  };

  const notify = useCallback(
    (msg) => {
      if (typeof toast === 'function' && msg) toast(msg);
    },
    [toast]
  );

  const handleCopy = useCallback(
    (key, text, label) => {
      navigator.clipboard?.writeText(String(text || ''));
      setCopiedKey(key);
      notify(label || 'Copied to clipboard.');
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    },
    [notify]
  );

  const needsInstance =
    selectedEngine === 'SPANNER' || selectedEngine === 'BIGTABLE';
  const needsDatabase = selectedEngine === 'SPANNER';

  const handlePreviewPlan = async () => {
    if (!projectId) {
      setPlanError('Select an active Google Cloud project first.');
      return;
    }
    const reqId = ++planReqIdRef.current;
    const reqProject = projectId;
    const reqEngine = selectedEngine;
    const isStale = () =>
      planReqIdRef.current !== reqId ||
      activeProjectRef.current !== reqProject ||
      activeEngineRef.current !== reqEngine;

    setPlanBusy(true);
    setPlanError('');
    setApplyReceipt(null);
    setApplyError('');
    try {
      const payload = {
        emulatorType: reqEngine,
      };
      if (needsInstance && targetInstanceId.trim()) {
        payload.targetInstanceId = targetInstanceId.trim();
      }
      if (needsDatabase && targetDatabaseId.trim()) {
        payload.targetDatabaseId = targetDatabaseId.trim();
      }
      const res = await axios.post(
        `/api/project/${encodeURIComponent(reqProject)}/emulators/promote/plan`,
        payload
      );
      if (isStale()) return;
      setPlanResult(res.data);
      const count = res.data?.diff?.summary?.toCreateCount ?? res.data?.diff?.toCreate?.length ?? 0;
      notify(
        `Read-only diff ready for ${reqEngine}: ${count} additive item(s) to create in Cloud.`
      );
    } catch (err) {
      if (isCancelled(err) || isStale()) return;
      const msg = errorText(
        err,
        `Failed to compute Local -> Cloud diff for ${reqEngine}.`
      );
      setPlanError(msg);
      notify(msg);
    } finally {
      if (!isStale()) setPlanBusy(false);
    }
  };

  const handleApplyLive = async () => {
    if (!projectId || !planResult) return;
    const reqId = ++applyReqIdRef.current;
    const reqProject = projectId;
    const reqEngine = selectedEngine;
    const isStale = () =>
      applyReqIdRef.current !== reqId ||
      activeProjectRef.current !== reqProject ||
      activeEngineRef.current !== reqEngine;

    setApplyBusy(true);
    setApplyError('');
    try {
      const payload = {
        emulatorType: reqEngine,
        allowPermissiveRules: Boolean(allowPermissiveRules),
      };
      if (needsInstance && (targetInstanceId.trim() || planResult.targetInstanceId)) {
        payload.targetInstanceId =
          targetInstanceId.trim() || planResult.targetInstanceId;
      }
      if (needsDatabase && (targetDatabaseId.trim() || planResult.targetDatabaseId)) {
        payload.targetDatabaseId =
          targetDatabaseId.trim() || planResult.targetDatabaseId;
      }
      const res = await axios.post(
        `/api/project/${encodeURIComponent(reqProject)}/emulators/promote/apply`,
        payload
      );
      if (isStale()) return;
      setApplyReceipt(res.data);
      const appliedCount = (res.data?.applied || []).length;
      const errorCount = (res.data?.errors || []).length;
      notify(
        errorCount > 0
          ? `Promotion finished with ${appliedCount} applied and ${errorCount} error(s).`
          : `Promoted ${appliedCount} additive item(s) to ${reqProject}.`
      );
    } catch (err) {
      if (isCancelled(err) || isStale()) return;
      const msg = errorText(
        err,
        `Failed to apply additive schema promotion for ${reqEngine}.`
      );
      setApplyError(msg);
      notify(msg);
    } finally {
      if (!isStale()) setApplyBusy(false);
    }
  };

  const diff = planResult?.diff || {};
  const toCreate = Array.isArray(diff.toCreate) ? diff.toCreate : [];
  const alreadyInCloud = Array.isArray(diff.alreadyInCloud)
    ? diff.alreadyInCloud
    : [];
  const cloudOnly = Array.isArray(diff.cloudOnly) ? diff.cloudOnly : [];
  const toCreateCount = diff.summary?.toCreateCount ?? toCreate.length;
  const alreadyInCloudCount =
    diff.summary?.alreadyInCloudCount ?? alreadyInCloud.length;
  const cloudOnlyCount = diff.summary?.cloudOnlyCount ?? cloudOnly.length;
  const warnings = Array.isArray(planResult?.warnings) ? planResult.warnings : [];
  const hasPermissiveWarning = warnings.some(
    (w) => w?.code === 'FIRESTORE_PERMISSIVE_RULES'
  );
  const blockedByPermissiveRules =
    selectedEngine === 'FIRESTORE' && hasPermissiveWarning && !allowPermissiveRules;
  const canApplyLive = planResult?.canApplyLive !== false;
  const selectedEmulator = byType[selectedEngine];
  const selectedRunning = selectedEmulator?.status === 'RUNNING';

  const safeFileSlug = `${selectedEngine.toLowerCase()}-${(projectId || 'gcp').replace(
    /[^a-zA-Z0-9_-]+/g,
    '-'
  )}`;

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
            <CloudUpload className="w-4 h-4 text-amber-500" />
            <span>Promote Local → Cloud (Additive Schema Promotion)</span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Diff your running local <code className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">127.0.0.1</code>{' '}
            emulator schema against live Google Cloud project{' '}
            <code className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">{projectId || 'active-project'}</code>.
            Strictly additive: Cloud-only resources are never modified or deleted.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
            selectedRunning
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
              : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              selectedRunning ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
            }`}
          />
          {selectedRunning
            ? `${selectedEngine} RUNNING locally (${selectedEmulator?.hostPort || '127.0.0.1'})`
            : `${selectedEngine} STOPPED locally`}
        </span>
      </div>

      {/* Engine Selector Pills */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Select Local Engine to Promote
        </div>
        <div className="flex flex-wrap gap-2">
          {PROMOTE_ENGINES.map((eng) => {
            const Icon = eng.icon;
            const running = byType[eng.id]?.status === 'RUNNING';
            const active = selectedEngine === eng.id;
            return (
              <button
                key={eng.id}
                type="button"
                data-feature-id="EMU_PROMOTE_ENGINE_SELECT"
                onClick={() => handleSelectEngine(eng.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  active ? TAB_ACTIVE : TAB_INACTIVE
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{eng.label}</span>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] font-bold ${
                    running
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      running ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
                    }`}
                  />
                  {running ? 'RUNNING' : 'STOPPED'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Conditional Target Cloud Instance / Database inputs for Spanner & Bigtable */}
      {needsInstance && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-3">
          <div>
            <label
              htmlFor="promote-target-instance"
              className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1"
            >
              Target Cloud {selectedEngine === 'SPANNER' ? 'Spanner' : 'Bigtable'} Instance ID
            </label>
            <input
              id="promote-target-instance"
              type="text"
              value={targetInstanceId}
              onChange={(e) => setTargetInstanceId(e.target.value)}
              placeholder={
                selectedEngine === 'SPANNER'
                  ? 'e.g. prod-spanner-instance (optional)'
                  : 'e.g. prod-bigtable-instance (optional)'
              }
              className={INPUT_CLS}
            />
          </div>
          {needsDatabase && (
            <div>
              <label
                htmlFor="promote-target-database"
                className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1"
              >
                Target Cloud Spanner Database ID
              </label>
              <input
                id="promote-target-database"
                type="text"
                value={targetDatabaseId}
                onChange={(e) => setTargetDatabaseId(e.target.value)}
                placeholder="e.g. app-core-db (optional)"
                className={INPUT_CLS}
              />
            </div>
          )}
        </div>
      )}

      {/* Primary Action Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-feature-id="EMU_PROMOTE_PREVIEW_DIFF"
          onClick={handlePreviewPlan}
          disabled={planBusy || !projectId}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border transition ${
            planBusy || !projectId
              ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-400 dark:text-zinc-600 border-zinc-200 dark:border-zinc-800 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-700 cursor-pointer'
          }`}
        >
          {planBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <GitCompareArrows className="w-3.5 h-3.5" />
          )}
          <span>Preview Local → Cloud Diff (Read-Only)</span>
        </button>

        {!selectedRunning && (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Start the local {selectedEngine} emulator above to inspect live local schema.
          </span>
        )}
      </div>

      {/* Plan Error */}
      {planError && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{planError}</span>
        </div>
      )}

      {/* Plan Results */}
      {planResult && (
        <div className="space-y-4 pt-1">
          {/* Production Safety Warnings Banner */}
          {warnings.length > 0 && (
            <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Production Safety Warnings ({warnings.length})</span>
              </div>
              <ul className="space-y-1.5">
                {warnings.map((w, idx) => {
                  const sev = String(w?.severity || 'WARN').toUpperCase();
                  const isHigh = sev === 'HIGH' || sev === 'CRITICAL' || sev === 'ERROR';
                  return (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs text-zinc-800 dark:text-zinc-200"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold shrink-0 ${
                          isHigh
                            ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            : 'bg-amber-500/20 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        {sev}
                      </span>
                      <span className="leading-relaxed">{w?.message || String(w)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Optional Cloud Note */}
          {planResult.cloudNote && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-xs text-zinc-700 dark:text-zinc-300 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>{planResult.cloudNote}</span>
            </div>
          )}

          {/* 3-Column Additive Diff Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Column 1: + To Create in Cloud */}
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <PlusCircle className="w-3.5 h-3.5" />
                  + To Create in Cloud
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  {toCreateCount}
                </span>
              </div>
              {toCreate.length === 0 ? (
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Local and Cloud are already in sync (0 new items).
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-48 overflow-auto pr-1">
                  {toCreate.map((item, idx) => {
                    const f = formatDiffItem(item);
                    return (
                      <li
                        key={`create-${idx}-${f.name}`}
                        className="rounded border border-emerald-500/25 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {f.kind && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[11px] font-semibold">
                              {f.kind}
                            </span>
                          )}
                          <span className="font-mono text-xs break-all">{f.name}</span>
                        </div>
                        {f.detail && (
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {f.detail}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Column 2: = Already in Cloud */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  <Equal className="w-3.5 h-3.5 text-zinc-500" />
                  = Already in Cloud
                </span>
                <span className="px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-bold">
                  {alreadyInCloudCount}
                </span>
              </div>
              {alreadyInCloud.length === 0 ? (
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  No overlapping resources detected.
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-48 overflow-auto pr-1">
                  {alreadyInCloud.map((item, idx) => {
                    const f = formatDiffItem(item);
                    return (
                      <li
                        key={`same-${idx}-${f.name}`}
                        className="rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs text-zinc-700 dark:text-zinc-300"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {f.kind && (
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-mono text-[11px] font-semibold">
                              {f.kind}
                            </span>
                          )}
                          <span className="font-mono text-xs break-all">{f.name}</span>
                        </div>
                        {f.detail && (
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {f.detail}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Column 3: Cloud-Only Untouched */}
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/5 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Cloud className="w-3.5 h-3.5" />
                  Cloud-Only Untouched
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                  {cloudOnlyCount}
                </span>
              </div>
              {cloudOnly.length === 0 ? (
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  No cloud-only resources outside local emulator.
                </div>
              ) : (
                <ul className="space-y-1.5 max-h-48 overflow-auto pr-1">
                  {cloudOnly.map((item, idx) => {
                    const f = formatDiffItem(item);
                    return (
                      <li
                        key={`cloud-${idx}-${f.name}`}
                        className="rounded border border-amber-500/25 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs text-zinc-700 dark:text-zinc-300"
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {f.kind && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 font-mono text-[11px] font-semibold">
                              {f.kind}
                            </span>
                          )}
                          <span className="font-mono text-xs break-all">{f.name}</span>
                        </div>
                        {f.detail && (
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {f.detail}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* 3-Tab Promotion Output */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {OUTPUT_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeOutputTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-feature-id={tab.featureId}
                      onClick={() => setActiveOutputTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold transition cursor-pointer ${
                        active ? TAB_ACTIVE : TAB_INACTIVE
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeOutputTab === 'TERRAFORM' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-feature-id="EMU_PROMOTE_COPY_HCL"
                    onClick={() =>
                      handleCopy(
                        'hcl',
                        planResult.terraformHcl || '',
                        'Terraform HCL copied to clipboard.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    {copiedKey === 'hcl' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'hcl' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    data-feature-id="EMU_PROMOTE_DOWNLOAD_HCL"
                    onClick={() => {
                      triggerDownload(
                        `promote-${safeFileSlug}.tf`,
                        planResult.terraformHcl || ''
                      );
                      notify(`Downloaded promote-${safeFileSlug}.tf`);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .tf</span>
                  </button>
                </div>
              )}

              {activeOutputTab === 'GCLOUD' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-feature-id="EMU_PROMOTE_COPY_GCLOUD"
                    onClick={() =>
                      handleCopy(
                        'gcloud',
                        planResult.gcloudScript || '',
                        'gcloud CLI promotion script copied.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    {copiedKey === 'gcloud' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === 'gcloud' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    data-feature-id="EMU_PROMOTE_DOWNLOAD_GCLOUD"
                    onClick={() => {
                      triggerDownload(
                        `promote-${safeFileSlug}.sh`,
                        planResult.gcloudScript || ''
                      );
                      notify(`Downloaded promote-${safeFileSlug}.sh`);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .sh</span>
                  </button>
                </div>
              )}
            </div>

            {/* Tab 1: Terraform (.tf) */}
            {activeOutputTab === 'TERRAFORM' && (
              <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-3 font-mono text-xs overflow-auto max-h-80 leading-relaxed whitespace-pre">
                {planResult.terraformHcl ||
                  '# No additive Terraform resources required for this diff.'}
              </pre>
            )}

            {/* Tab 2: gcloud CLI (.sh) */}
            {activeOutputTab === 'GCLOUD' && (
              <pre className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 p-3 font-mono text-xs overflow-auto max-h-80 leading-relaxed whitespace-pre">
                {planResult.gcloudScript ||
                  '# No additive gcloud CLI commands required for this diff.'}
              </pre>
            )}

            {/* Tab 3: Apply Live to GCP */}
            {activeOutputTab === 'APPLY_LIVE' && (
              <div className="space-y-3">
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 space-y-2">
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Exact Additive Items to Create in{' '}
                    <code className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-mono text-[11px]">
                      {projectId}
                    </code>
                    {planResult.targetInstanceId
                      ? ` / ${planResult.targetInstanceId}`
                      : ''}
                    {planResult.targetDatabaseId
                      ? ` / ${planResult.targetDatabaseId}`
                      : ''}
                  </div>
                  {toCreate.length === 0 ? (
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      Nothing new to create — all local items already exist in Cloud.
                    </div>
                  ) : (
                    <ul className="space-y-1 max-h-40 overflow-auto">
                      {toCreate.map((item, idx) => {
                        const f = formatDiffItem(item);
                        return (
                          <li
                            key={`apply-item-${idx}-${f.name}`}
                            className="flex items-center gap-2 text-xs text-zinc-800 dark:text-zinc-200"
                          >
                            <PlusCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            {f.kind && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-mono text-[11px]">
                                {f.kind}
                              </span>
                            )}
                            <span className="font-mono break-all">{f.name}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {selectedEngine === 'FIRESTORE' && hasPermissiveWarning && (
                    <label className="flex items-start gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs text-amber-800 dark:text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowPermissiveRules}
                        onChange={(e) => setAllowPermissiveRules(e.target.checked)}
                        className="mt-0.5 rounded border-amber-500 text-amber-600 focus:ring-amber-500"
                      />
                      <span>
                        Acknowledge permissive Firestore rules warning (allow
                        deploying rules containing open access such as{' '}
                        <code className="font-mono text-[11px]">if true</code>).
                      </span>
                    </label>
                  )}

                  {!canApplyLive && (
                    <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Direct live apply is disabled for {selectedEngine} in this
                        plan. Export the Terraform (.tf) or gcloud CLI (.sh) tabs
                        above to promote safely via GitOps or CLI.
                      </span>
                    </div>
                  )}

                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      data-feature-id="EMU_PROMOTE_APPLY_LIVE"
                      onClick={handleApplyLive}
                      disabled={
                        applyBusy ||
                        !canApplyLive ||
                        toCreate.length === 0 ||
                        blockedByPermissiveRules
                      }
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold border transition ${
                        applyBusy ||
                        !canApplyLive ||
                        toCreate.length === 0 ||
                        blockedByPermissiveRules
                          ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-400 dark:text-zinc-600 border-zinc-200 dark:border-zinc-800 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-700 cursor-pointer'
                      }`}
                    >
                      {applyBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Rocket className="w-3.5 h-3.5" />
                      )}
                      <span>Promote Additive Schema to Cloud</span>
                    </button>
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Protected by Destructive Action Gatekeeper confirmation modal.
                    </span>
                  </div>
                </div>

                {/* Apply Error */}
                {applyError && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{applyError}</span>
                  </div>
                )}

                {/* Live Apply Receipt */}
                {applyReceipt && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Live Promotion Receipt ({applyReceipt.emulatorType || selectedEngine})</span>
                      </div>
                      {applyReceipt.durationMs !== undefined && (
                        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          {applyReceipt.durationMs} ms
                        </span>
                      )}
                    </div>

                    {applyReceipt.note && (
                      <div className="text-xs text-zinc-700 dark:text-zinc-300">
                        {applyReceipt.note}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div className="rounded border border-emerald-500/30 bg-white dark:bg-zinc-950 p-2.5 space-y-1">
                        <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          Applied ({(applyReceipt.applied || []).length})
                        </div>
                        {(applyReceipt.applied || []).length === 0 ? (
                          <div className="text-[11px] text-zinc-500">None</div>
                        ) : (
                          (applyReceipt.applied || []).map((it, idx) => {
                            const f = formatDiffItem(it);
                            return (
                              <div
                                key={`rec-app-${idx}`}
                                className="font-mono text-[11px] text-zinc-800 dark:text-zinc-200 break-all"
                              >
                                {f.kind ? `[${f.kind}] ` : ''}
                                {f.name}
                              </div>
                            );
                          })
                        )}
                      </div>

                      <div className="rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 space-y-1">
                        <div className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                          Skipped ({(applyReceipt.skipped || []).length})
                        </div>
                        {(applyReceipt.skipped || []).length === 0 ? (
                          <div className="text-[11px] text-zinc-500">None</div>
                        ) : (
                          (applyReceipt.skipped || []).map((it, idx) => {
                            const f = formatDiffItem(it);
                            return (
                              <div
                                key={`rec-skip-${idx}`}
                                className="font-mono text-[11px] text-zinc-600 dark:text-zinc-400 break-all"
                              >
                                {f.kind ? `[${f.kind}] ` : ''}
                                {f.name}
                                {f.detail ? ` (${f.detail})` : ''}
                              </div>
                            );
                          })
                        )}
                      </div>

                      <div className="rounded border border-rose-500/30 bg-white dark:bg-zinc-950 p-2.5 space-y-1">
                        <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          Errors ({(applyReceipt.errors || []).length})
                        </div>
                        {(applyReceipt.errors || []).length === 0 ? (
                          <div className="text-[11px] text-zinc-500">0 errors</div>
                        ) : (
                          (applyReceipt.errors || []).map((it, idx) => {
                            const f = formatDiffItem(it);
                            return (
                              <div
                                key={`rec-err-${idx}`}
                                className="font-mono text-[11px] text-rose-700 dark:text-rose-300 break-all"
                              >
                                {f.kind ? `[${f.kind}] ` : ''}
                                {f.name}
                                {f.detail ? `: ${f.detail}` : ''}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
