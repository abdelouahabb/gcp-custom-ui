import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  Terminal,
  Code2,
  Camera,
  Copy,
  Check,
  Download,
  RefreshCw,
  RotateCcw,
  Trash2,
  Play,
  AlertTriangle,
  Database,
  FileCode2,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  StudioCard,
  SegmentedToggle,
  ActionFooter,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';

const ENV_FORMAT_OPTIONS = [
  { value: 'dotenv', label: '.env (dotenv)', featureId: 'EMU_DBMS_ENV_FORMAT' },
  { value: 'shell', label: 'POSIX Shell', featureId: 'EMU_DBMS_ENV_FORMAT' },
  { value: 'fish', label: 'Fish', featureId: 'EMU_DBMS_ENV_FORMAT' },
  { value: 'vscode', label: 'VS Code launch.json', featureId: 'EMU_DBMS_ENV_FORMAT' },
];

const ENV_DOWNLOAD_META = {
  dotenv: { filename: '.env.emulators', label: 'Download .env.emulators' },
  shell: { filename: 'emulators.env.sh', label: 'Download emulators.env.sh' },
  fish: { filename: 'emulators.env.fish', label: 'Download emulators.env.fish' },
  vscode: { filename: 'launch.emulators.json', label: 'Download launch.emulators.json' },
};

const SDK_TAB_OPTIONS = [
  { value: 'node', label: 'Node.js', featureId: 'EMU_DBMS_CONNECT_CODE' },
  { value: 'python', label: 'Python', featureId: 'EMU_DBMS_CONNECT_CODE' },
  { value: 'go', label: 'Go', featureId: 'EMU_DBMS_CONNECT_CODE' },
  { value: 'curl_psql', label: 'cURL / psql', featureId: 'EMU_DBMS_CONNECT_CODE' },
];

const HOOK_FORMAT_OPTIONS = [
  { value: 'beforeEach', label: 'beforeEach() (JS / TS)', featureId: 'EMU_DBMS_SNAPSHOT_RESTORE' },
  { value: 'pytest', label: 'pytest Fixture (Python)', featureId: 'EMU_DBMS_SNAPSHOT_RESTORE' },
];

const SNAPSHOT_NAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;

function isAbortError(err) {
  return Boolean(
    err?.code === 'ERR_CANCELED' ||
      err?.name === 'CanceledError' ||
      err?.name === 'AbortError'
  );
}

function isGatekeeperCancelled(err) {
  return Boolean(err?.__cancelledByUser || err?.response?.status === 499);
}

function extractError(err, fallback) {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

function formatTimestamp(iso) {
  if (!iso) return 'Unknown time';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

function buildTestHookSnippet(projectId, snapshotName, format) {
  const encodedProj = encodeURIComponent(projectId || 'local-project');
  const encodedSnap = encodeURIComponent(snapshotName);
  const url = `http://127.0.0.1:4000/api/project/${encodedProj}/emulators/snapshots/${encodedSnap}/restore`;

  if (format === 'pytest') {
    return [
      'import urllib.request',
      'import pytest',
      '',
      '@pytest.fixture(autouse=True)',
      'def restore_cloudpulse_snapshot():',
      `    req = urllib.request.Request("${url}", method="POST")`,
      '    with urllib.request.urlopen(req, timeout=15) as resp:',
      '        assert resp.status == 200',
    ].join('\n');
  }

  return [
    'beforeEach(async () => {',
    `  const res = await fetch("${url}", { method: "POST" });`,
    '  if (!res.ok) {',
    '    throw new Error(`Failed to restore emulator snapshot: ${res.status}`);',
    '  }',
    '});',
  ].join('\n');
}

export default function EmulatorConnectCodePanel({
  projectId,
  emulators = [],
  onRefreshOverview,
  onShowToast,
  onRunInShell,
}) {
  const [envPayload, setEnvPayload] = useState(null);
  const [loadingEnv, setLoadingEnv] = useState(false);
  const [envError, setEnvError] = useState('');
  const [envFormat, setEnvFormat] = useState('dotenv');
  const [sdkTab, setSdkTab] = useState('node');

  const [snapshots, setSnapshots] = useState([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [snapshotsError, setSnapshotsError] = useState('');
  const [snapshotName, setSnapshotName] = useState('');
  const [snapshotDesc, setSnapshotDesc] = useState('');
  const [savingSnapshot, setSavingSnapshot] = useState(false);
  const [restoringName, setRestoringName] = useState('');
  const [deletingName, setDeletingName] = useState('');
  const [hookFormat, setHookFormat] = useState('beforeEach');

  const [copiedKey, setCopiedKey] = useState('');

  const activeProjectRef = useRef(projectId);
  const envAbortRef = useRef(null);
  const snapshotsAbortRef = useRef(null);

  useEffect(() => {
    activeProjectRef.current = projectId;
    return () => {
      envAbortRef.current?.abort();
      snapshotsAbortRef.current?.abort();
    };
  }, [projectId]);

  const encodedProject = encodeURIComponent(projectId || '');
  const apiBase = `/api/project/${encodedProject}/emulators`;

  const runningSignature = useMemo(
    () =>
      (emulators || [])
        .map((e) => `${e.emulatorType}:${e.status}:${e.port ?? ''}:${e.restPort ?? ''}`)
        .join('|'),
    [emulators]
  );

  const runningCountFromProps = useMemo(
    () => (emulators || []).filter((e) => e.status === 'RUNNING').length,
    [emulators]
  );

  const toast = useCallback(
    (msg) => {
      if (onShowToast && msg) onShowToast(msg);
    },
    [onShowToast]
  );

  const copyText = useCallback(
    (key, text, label = 'Copied to clipboard.') => {
      if (!text) return;
      navigator.clipboard?.writeText(String(text));
      setCopiedKey(key);
      toast(label);
      setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? '' : cur));
      }, 1800);
    },
    [toast]
  );

  const fetchEnvBridge = useCallback(
    async (externalSignal) => {
      if (!projectId) return;
      const reqProject = projectId;
      let signal = externalSignal;
      if (!signal) {
        envAbortRef.current?.abort();
        const controller = new AbortController();
        envAbortRef.current = controller;
        signal = controller.signal;
      }
      setLoadingEnv(true);
      setEnvError('');
      try {
        const res = await axios.get(`${apiBase}/env?format=json`, { signal });
        if (!signal?.aborted && activeProjectRef.current === reqProject) {
          setEnvPayload(res.data || null);
        }
      } catch (err) {
        if (signal?.aborted || isAbortError(err) || activeProjectRef.current !== reqProject) {
          return;
        }
        setEnvError(extractError(err, 'Failed to load live emulator environment bridge.'));
      } finally {
        if (!signal?.aborted && activeProjectRef.current === reqProject) {
          setLoadingEnv(false);
        }
      }
    },
    [apiBase, projectId]
  );

  const fetchSnapshots = useCallback(
    async (externalSignal) => {
      if (!projectId) return;
      const reqProject = projectId;
      let signal = externalSignal;
      if (!signal) {
        snapshotsAbortRef.current?.abort();
        const controller = new AbortController();
        snapshotsAbortRef.current = controller;
        signal = controller.signal;
      }
      setLoadingSnapshots(true);
      setSnapshotsError('');
      try {
        const res = await axios.get(`${apiBase}/snapshots`, { signal });
        if (!signal?.aborted && activeProjectRef.current === reqProject) {
          setSnapshots(Array.isArray(res.data?.snapshots) ? res.data.snapshots : []);
        }
      } catch (err) {
        if (signal?.aborted || isAbortError(err) || activeProjectRef.current !== reqProject) {
          return;
        }
        setSnapshotsError(extractError(err, 'Failed to load saved emulator snapshots.'));
      } finally {
        if (!signal?.aborted && activeProjectRef.current === reqProject) {
          setLoadingSnapshots(false);
        }
      }
    },
    [apiBase, projectId]
  );

  useEffect(() => {
    if (!projectId) return undefined;
    const controller = new AbortController();
    fetchEnvBridge(controller.signal);
    return () => controller.abort();
  }, [projectId, runningSignature, fetchEnvBridge]);

  useEffect(() => {
    if (!projectId) return undefined;
    const controller = new AbortController();
    fetchSnapshots(controller.signal);
    return () => controller.abort();
  }, [projectId, fetchSnapshots]);

  const runningCount =
    typeof envPayload?.runningCount === 'number'
      ? envPayload.runningCount
      : runningCountFromProps;

  const evalShellCmd =
    envPayload?.commands?.evalShell ||
    `eval "$(curl -s http://127.0.0.1:4000/api/project/${encodedProject}/emulators/env?format=shell)"`;

  const cliExecCmd =
    envPayload?.commands?.cliExec ||
    `node cli/cloudpulse-emulators.mjs exec --project=${projectId || 'local-project'} -- npm test`;

  const activeEnvBlock = envPayload?.formatted?.[envFormat] || '';
  const activeSdkCode = envPayload?.quickstarts?.[sdkTab] || '';
  const activeEnvKeys = useMemo(
    () => Object.keys(envPayload?.env || {}),
    [envPayload]
  );

  const trimmedSnapshotName = snapshotName.trim();
  const snapshotNameValid =
    Boolean(trimmedSnapshotName) &&
    trimmedSnapshotName !== '.' &&
    trimmedSnapshotName !== '..' &&
    SNAPSHOT_NAME_RE.test(trimmedSnapshotName);

  const handleDownloadEnv = () => {
    const content = activeEnvBlock;
    if (!content) return;
    const meta = ENV_DOWNLOAD_META[envFormat] || ENV_DOWNLOAD_META.dotenv;
    const blob = new Blob([content.endsWith('\n') ? content : `${content}\n`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast(`Downloaded ${meta.filename}.`);
  };

  const handleSaveSnapshot = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!projectId || !snapshotNameValid || savingSnapshot) return;
    const reqProject = projectId;
    setSavingSnapshot(true);
    setSnapshotsError('');
    try {
      const res = await axios.post(`${apiBase}/snapshots`, {
        name: trimmedSnapshotName,
        description: snapshotDesc.trim(),
      });
      if (activeProjectRef.current !== reqProject) return;
      const saved = res.data?.snapshot;
      const topicsCount = saved?.summary?.pubsubTopics ?? saved?.summary?.topics ?? 0;
      const docsCount = saved?.summary?.firestoreDocuments ?? saved?.summary?.documents ?? 0;
      toast(
        `Saved golden snapshot "${saved?.name || trimmedSnapshotName}" (${topicsCount} topics, ${docsCount} docs).`
      );
      setSnapshotName('');
      setSnapshotDesc('');
      await fetchSnapshots();
    } catch (err) {
      if (isGatekeeperCancelled(err) || activeProjectRef.current !== reqProject) return;
      const msg = extractError(err, 'Failed to save emulator snapshot.');
      setSnapshotsError(msg);
      toast(msg);
    } finally {
      if (activeProjectRef.current === reqProject) {
        setSavingSnapshot(false);
      }
    }
  };

  const handleRestoreSnapshot = async (name) => {
    if (!projectId || !name || restoringName) return;
    const reqProject = projectId;
    setRestoringName(name);
    setSnapshotsError('');
    try {
      const res = await axios.post(
        `${apiBase}/snapshots/${encodeURIComponent(name)}/restore`,
        { name }
      );
      if (activeProjectRef.current !== reqProject) return;
      const restored = res.data?.restored || res.data?.summary || {};
      const topicsCount = restored.pubsubTopics ?? restored.topics ?? 0;
      const subsCount = restored.pubsubSubscriptions ?? restored.subscriptions ?? 0;
      const docsCount = restored.firestoreDocuments ?? restored.documents ?? 0;
      toast(
        `Restored snapshot "${name}" into running local emulators (${topicsCount} topics, ${subsCount} subs, ${docsCount} docs).`
      );
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      if (isGatekeeperCancelled(err) || activeProjectRef.current !== reqProject) return;
      const msg = extractError(err, `Failed to restore snapshot "${name}".`);
      setSnapshotsError(msg);
      toast(msg);
    } finally {
      if (activeProjectRef.current === reqProject) {
        setRestoringName('');
      }
    }
  };

  const handleDeleteSnapshot = async (name) => {
    if (!projectId || !name || deletingName) return;
    const reqProject = projectId;
    setDeletingName(name);
    setSnapshotsError('');
    try {
      await axios.delete(`${apiBase}/snapshots/${encodeURIComponent(name)}`);
      if (activeProjectRef.current !== reqProject) return;
      setSnapshots((prev) => prev.filter((s) => s.name !== name));
      toast(`Deleted local emulator snapshot "${name}".`);
    } catch (err) {
      if (isGatekeeperCancelled(err) || activeProjectRef.current !== reqProject) return;
      const msg = extractError(err, `Failed to delete snapshot "${name}".`);
      setSnapshotsError(msg);
      toast(msg);
    } finally {
      if (activeProjectRef.current === reqProject) {
        setDeletingName('');
      }
    }
  };

  const downloadMeta = ENV_DOWNLOAD_META[envFormat] || ENV_DOWNLOAD_META.dotenv;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Section 1: Instant Terminal & CLI Bridge */}
      <StudioCard
        title="Instant Terminal & CLI Bridge"
        subtitle="Connect your local Node.js, Python, Go, Vitest, or pytest processes directly to CloudPulse's running 127.0.0.1 emulators with zero manual port copying."
        icon={Terminal}
        badge={
          runningCount > 0
            ? `${runningCount} running`
            : '0 running'
        }
        actions={
          <SecondaryButton
            size="sm"
            icon={RefreshCw}
            loading={loadingEnv}
            featureId="EMU_DBMS_CONNECT_CODE"
            onClick={() => fetchEnvBridge()}
          >
            Refresh Env
          </SecondaryButton>
        }
      >
        {/* Running status banner */}
        {runningCount > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-semibold">
                {runningCount} local {runningCount === 1 ? 'emulator' : 'emulators'} active on 127.0.0.1
              </span>
              {activeEnvKeys.length > 0 && (
                <span className="text-[11px] font-mono text-emerald-700/90 dark:text-emerald-300/90">
                  ({activeEnvKeys.length} env vars exported)
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
              $0.00/hr local loopback
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              No emulators are currently running. Start one or more engines in{' '}
              <strong className="font-semibold">Emulator Fleet &amp; Host Readiness</strong>{' '}
              to populate live <code className="font-mono text-[11px]">*_EMULATOR_HOST</code>{' '}
              and <code className="font-mono text-[11px]">DATABASE_URL</code> variables automatically.
            </span>
          </div>
        )}

        {envError && (
          <div className="flex items-center gap-2 rounded-md border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{envError}</span>
          </div>
        )}

        {/* 1-Line Terminal Injection + Zero-Config Test Runner */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                1-Line Terminal Injection
              </span>
              <div className="flex items-center gap-1.5">
                <SecondaryButton
                  size="sm"
                  icon={copiedKey === 'evalShell' ? Check : Copy}
                  featureId="EMU_DBMS_COPY_SNIPPET"
                  onClick={() =>
                    copyText('evalShell', evalShellCmd, 'Copied 1-line terminal injection command.')
                  }
                >
                  {copiedKey === 'evalShell' ? 'Copied' : 'Copy'}
                </SecondaryButton>
                {typeof onRunInShell === 'function' && (
                  <SecondaryButton
                    size="sm"
                    icon={Play}
                    featureId="EMU_DBMS_CONNECT_CODE"
                    onClick={() => onRunInShell(evalShellCmd)}
                  >
                    Shell
                  </SecondaryButton>
                )}
              </div>
            </div>
            <pre className="overflow-x-auto rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#090d14] px-3 py-2 text-xs font-mono text-zinc-800 dark:text-zinc-200">
              {evalShellCmd}
            </pre>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Injects all active emulator ports into your current Bash/Zsh session immediately.
            </p>
          </div>

          <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Zero-Config Test Runner
              </span>
              <div className="flex items-center gap-1.5">
                <SecondaryButton
                  size="sm"
                  icon={copiedKey === 'cliExec' ? Check : Copy}
                  featureId="EMU_DBMS_COPY_SNIPPET"
                  onClick={() =>
                    copyText('cliExec', cliExecCmd, 'Copied zero-config CLI exec command.')
                  }
                >
                  {copiedKey === 'cliExec' ? 'Copied' : 'Copy'}
                </SecondaryButton>
                {typeof onRunInShell === 'function' && (
                  <SecondaryButton
                    size="sm"
                    icon={Play}
                    featureId="EMU_DBMS_CONNECT_CODE"
                    onClick={() => onRunInShell(cliExecCmd)}
                  >
                    Shell
                  </SecondaryButton>
                )}
              </div>
            </div>
            <pre className="overflow-x-auto rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#090d14] px-3 py-2 text-xs font-mono text-zinc-800 dark:text-zinc-200">
              {cliExecCmd}
            </pre>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Wraps any command (<code className="font-mono">npm test</code>,{' '}
              <code className="font-mono">pytest</code>, <code className="font-mono">go test</code>) with live emulator env vars and optional{' '}
              <code className="font-mono">--snapshot=&lt;name&gt;</code>.
            </p>
          </div>
        </div>

        {/* Format Switcher + Env Block */}
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <SegmentedToggle
              options={ENV_FORMAT_OPTIONS}
              value={envFormat}
              onChange={setEnvFormat}
              size="sm"
              ariaLabel="Environment export format"
            />
            <div className="flex flex-wrap items-center gap-2">
              <SecondaryButton
                size="sm"
                icon={copiedKey === `env-${envFormat}` ? Check : Copy}
                disabled={!activeEnvBlock}
                featureId="EMU_DBMS_COPY_SNIPPET"
                onClick={() =>
                  copyText(
                    `env-${envFormat}`,
                    activeEnvBlock,
                    `Copied ${envFormat} emulator environment block.`
                  )
                }
              >
                {copiedKey === `env-${envFormat}` ? 'Copied' : 'Copy'}
              </SecondaryButton>
              <SecondaryButton
                size="sm"
                icon={Download}
                disabled={!activeEnvBlock}
                featureId="EMU_DBMS_ENV_FORMAT"
                onClick={handleDownloadEnv}
              >
                {downloadMeta.label}
              </SecondaryButton>
            </div>
          </div>

          <pre className="max-h-64 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#090d14] p-3.5 text-xs font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre">
            {loadingEnv && !activeEnvBlock
              ? '# Loading live emulator environment...'
              : activeEnvBlock || '# No environment block available yet.'}
          </pre>
        </div>
      </StudioCard>

      {/* Section 2: Live SDK Quickstarts */}
      <StudioCard
        title="Live SDK Quickstarts"
        subtitle="Ready-to-run client snippets pre-filled with your active project ID and live 127.0.0.1 emulator ports."
        icon={Code2}
        actions={
          <SecondaryButton
            size="sm"
            icon={copiedKey === `sdk-${sdkTab}` ? Check : Copy}
            disabled={!activeSdkCode}
            featureId="EMU_DBMS_COPY_SNIPPET"
            onClick={() =>
              copyText(
                `sdk-${sdkTab}`,
                activeSdkCode,
                `Copied ${SDK_TAB_OPTIONS.find((o) => o.value === sdkTab)?.label || sdkTab} quickstart snippet.`
              )
            }
          >
            {copiedKey === `sdk-${sdkTab}` ? 'Copied' : 'Copy Snippet'}
          </SecondaryButton>
        }
      >
        <SegmentedToggle
          options={SDK_TAB_OPTIONS}
          value={sdkTab}
          onChange={setSdkTab}
          size="sm"
          ariaLabel="SDK language quickstart"
          hint={
            projectId ? `Project: ${projectId}` : 'Select a GCP project to generate snippets'
          }
        />

        <pre className="max-h-96 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#090d14] p-3.5 text-xs font-mono leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre">
          {loadingEnv && !activeSdkCode
            ? '// Loading live SDK quickstart...'
            : activeSdkCode || '// Start an emulator or refresh to populate live SDK quickstarts.'}
        </pre>
      </StudioCard>

      {/* Section 3: Golden Data Snapshots & Test Hooks */}
      <StudioCard
        title="Golden Data Snapshots & Test Hooks"
        subtitle="Capture running Pub/Sub topics, subscriptions, and Firestore documents into reusable local fixtures, then restore them in 1 click or inside beforeEach() / pytest."
        icon={Camera}
        badge={`${snapshots.length} saved`}
        actions={
          <SecondaryButton
            size="sm"
            icon={RefreshCw}
            loading={loadingSnapshots}
            featureId="EMU_DBMS_SNAPSHOT_SAVE"
            onClick={() => fetchSnapshots()}
          >
            Refresh
          </SecondaryButton>
        }
      >
        {/* Save Snapshot Form */}
        <form
          onSubmit={handleSaveSnapshot}
          className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3.5 sm:p-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
            <div className="md:col-span-4 space-y-1">
              <label
                htmlFor="emu-snapshot-name"
                className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Snapshot Name
              </label>
              <input
                id="emu-snapshot-name"
                type="text"
                value={snapshotName}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="checkout-seeded-v1"
                maxLength={64}
                className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs font-mono text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
              {trimmedSnapshotName && !snapshotNameValid && (
                <p className="text-[11px] text-red-600 dark:text-red-400">
                  Use 1–64 characters: letters, numbers, dots, underscores, or hyphens.
                </p>
              )}
            </div>

            <div className="md:col-span-8 space-y-1">
              <label
                htmlFor="emu-snapshot-desc"
                className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Description (Optional)
              </label>
              <input
                id="emu-snapshot-desc"
                type="text"
                value={snapshotDesc}
                onChange={(e) => setSnapshotDesc(e.target.value)}
                placeholder="Orders collection + payment-events Pub/Sub topic for integration tests"
                maxLength={240}
                className="w-full px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <ActionFooter
            hint="Stored locally in .cloudpulse-logs/emulator-snapshots/ ($0.00 cloud cost)."
            primaryAction={
              <PrimaryButton
                type="submit"
                size="sm"
                icon={Camera}
                loading={savingSnapshot}
                disabled={!snapshotNameValid || savingSnapshot}
                featureId="EMU_DBMS_SNAPSHOT_SAVE"
              >
                Save Snapshot
              </PrimaryButton>
            }
          />
        </form>

        {snapshotsError && (
          <div className="flex items-center gap-2 rounded-md border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{snapshotsError}</span>
          </div>
        )}

        {/* Test Hook Format Selector */}
        {snapshots.length > 0 && (
          <SegmentedToggle
            options={HOOK_FORMAT_OPTIONS}
            value={hookFormat}
            onChange={setHookFormat}
            size="sm"
            ariaLabel="Test hook snippet format"
            hint="Choose the test hook copied by each snapshot row"
          />
        )}

        {/* Saved Snapshots List */}
        {loadingSnapshots && snapshots.length === 0 ? (
          <div className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] px-4 py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Loading saved emulator snapshots...
          </div>
        ) : snapshots.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-[#151a25]/60 px-4 py-6 text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              <Database className="w-4 h-4 text-zinc-400" />
              <span>No golden snapshots saved yet</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Seed your local Pub/Sub or Firestore emulator, then save a named snapshot above to replay it before every test run.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {snapshots.map((snap) => {
              const summary = snap.summary || {};
              const isRestoring = restoringName === snap.name;
              const isDeleting = deletingName === snap.name;
              const hookCopyKey = `hook-${snap.name}-${hookFormat}`;
              const hookLabel =
                hookFormat === 'pytest' ? 'Copy pytest Hook' : 'Copy beforeEach() Hook';

              return (
                <div
                  key={snap.name}
                  className="rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {snap.name}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {summary.pubsubTopics ?? summary.topics ?? 0} topics
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {summary.pubsubSubscriptions ?? summary.subscriptions ?? 0} subs
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                        {summary.firestoreDocuments ?? summary.documents ?? 0} docs
                      </span>
                      {snap.createdAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                          <Clock className="w-3 h-3 shrink-0" />
                          {formatTimestamp(snap.createdAt)}
                        </span>
                      )}
                    </div>
                    {snap.description && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-snug">
                        {snap.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <SecondaryButton
                      size="sm"
                      icon={RotateCcw}
                      loading={isRestoring}
                      disabled={Boolean(restoringName || deletingName)}
                      featureId="EMU_DBMS_SNAPSHOT_RESTORE"
                      onClick={() => handleRestoreSnapshot(snap.name)}
                    >
                      Restore
                    </SecondaryButton>
                    <SecondaryButton
                      size="sm"
                      icon={copiedKey === hookCopyKey ? Check : FileCode2}
                      featureId="EMU_DBMS_COPY_SNIPPET"
                      onClick={() =>
                        copyText(
                          hookCopyKey,
                          buildTestHookSnippet(projectId, snap.name, hookFormat),
                          `Copied ${hookFormat} restore hook for "${snap.name}".`
                        )
                      }
                    >
                      {copiedKey === hookCopyKey ? 'Copied Hook' : hookLabel}
                    </SecondaryButton>
                    <button
                      type="button"
                      disabled={Boolean(restoringName || deletingName)}
                      onClick={() => handleDeleteSnapshot(snap.name)}
                      data-feature-id="EMU_DBMS_SNAPSHOT_DELETE"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-semibold text-red-700 dark:text-red-300 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </StudioCard>
    </div>
  );
}
