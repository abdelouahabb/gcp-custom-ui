import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  Database,
  Play,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Terminal,
  Copy,
  Download,
  Key,
  Network,
  AlertTriangle,
  Cpu,
  HardDrive,
  Activity,
  Users,
  FileCode2,
  Search,
  Lock,
  Info,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';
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

function vitalTone(pct) {
  if (pct === null || pct === undefined) return 'neutral';
  if (pct >= 85) return 'danger';
  if (pct >= 70) return 'warning';
  return 'success';
}

function formatPct(pct) {
  if (pct === null || pct === undefined) return 'N/A';
  return `${pct}%`;
}

export default function SqlLockDoctorStudio({
  projectId,
  onSelectTab,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [instances, setInstances] = useState([]);
  const [counts, setCounts] = useState({ ALL: 0, CLOUD_SQL: 0, SPANNER: 0, ALLOYDB: 0 });
  const [apiNotes, setApiNotes] = useState({});
  const [loadingInstances, setLoadingInstances] = useState(false);

  const [engineFilter, setEngineFilter] = useState('ALL'); // ALL | CLOUD_SQL | SPANNER | ALLOYDB
  const [selectedId, setSelectedId] = useState('');
  const [manualInstanceName, setManualInstanceName] = useState('');
  const [manualEngineType, setManualEngineType] = useState('CLOUD_SQL');

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [fixTab, setFixTab] = useState('CLI'); // CLI | TERRAFORM
  const [logSearch, setLogSearch] = useState('');

  const activeProjectRef = useRef(projectId);
  const instancesAbortRef = useRef(null);
  const diagnoseAbortRef = useRef(null);

  const isAbortError = (err) =>
    axios.isCancel?.(err) || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError';

  const loadInstances = useCallback(async () => {
    if (!projectId) return;
    const reqProject = projectId;
    instancesAbortRef.current?.abort();
    const controller = new AbortController();
    instancesAbortRef.current = controller;

    setLoadingInstances(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(reqProject)}/sql-doctor/instances`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      const list = Array.isArray(data?.instances) ? data.instances : [];
      setInstances(list);
      setCounts(
        data?.counts || {
          ALL: list.length,
          CLOUD_SQL: list.filter((i) => i.engineType === 'CLOUD_SQL').length,
          SPANNER: list.filter((i) => i.engineType === 'SPANNER').length,
          ALLOYDB: list.filter((i) => i.engineType === 'ALLOYDB').length,
        }
      );
      setApiNotes(data?.apiNotes || {});
      if (list.length > 0) {
        setSelectedId((prev) => (list.some((i) => i.id === prev) ? prev : list[0].id));
      } else {
        setSelectedId('');
      }
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || activeProjectRef.current !== reqProject) {
        return;
      }
      setInstances([]);
      setCounts({ ALL: 0, CLOUD_SQL: 0, SPANNER: 0, ALLOYDB: 0 });
      setApiNotes({
        cloudSql:
          err?.response?.data?.error || err?.message || 'Unable to fetch live database instances.',
      });
    } finally {
      if (activeProjectRef.current === reqProject && instancesAbortRef.current === controller) {
        setLoadingInstances(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    activeProjectRef.current = projectId;
    instancesAbortRef.current?.abort();
    diagnoseAbortRef.current?.abort();
    setResult(null);
    setBusy(false);
    setSelectedId('');
    setManualInstanceName('');
    loadInstances();
    return () => {
      instancesAbortRef.current?.abort();
      diagnoseAbortRef.current?.abort();
    };
  }, [projectId, loadInstances]);

  const visibleInstances = useMemo(() => {
    if (engineFilter === 'ALL') return instances;
    return instances.filter((i) => i.engineType === engineFilter);
  }, [instances, engineFilter]);

  const selectedRecord = useMemo(
    () => instances.find((i) => i.id === selectedId) || null,
    [instances, selectedId]
  );

  const effectiveInstanceName = manualInstanceName.trim() || selectedRecord?.name || '';
  const effectiveEngineType = manualInstanceName.trim()
    ? manualEngineType
    : selectedRecord?.engineType || 'CLOUD_SQL';
  const effectiveRegion = selectedRecord?.region || 'us-central1';

  const activeApiNotes = useMemo(
    () =>
      Object.entries(apiNotes || {})
        .filter(([, msg]) => Boolean(msg))
        .map(([k, msg]) => ({ key: k, msg })),
    [apiNotes]
  );

  const runDiagnosis = async () => {
    if (!projectId || !effectiveInstanceName) return;
    const reqProject = projectId;
    diagnoseAbortRef.current?.abort();
    const controller = new AbortController();
    diagnoseAbortRef.current = controller;

    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(reqProject)}/sql-doctor/diagnose`,
        {
          engineType: effectiveEngineType,
          instanceName: effectiveInstanceName,
          region: effectiveRegion,
          instanceObj: !manualInstanceName.trim() ? selectedRecord?.rawInstance : undefined,
          engine: analysisEngine,
          aiModel,
          preferredProvider,
        },
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      setResult(data);
      setFixTab('CLI');
      if (typeof onShowToast === 'function') {
        onShowToast(
          `SQL & Lock Doctor complete: ${data?.rootCauseCode || 'DONE'} (${effectiveInstanceName})`
        );
      }
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || activeProjectRef.current !== reqProject) {
        return;
      }
      if (typeof onShowError === 'function') {
        onShowError(
          err?.response?.data?.error || err?.message || 'Database health diagnosis failed.'
        );
      }
    } finally {
      if (activeProjectRef.current === reqProject && diagnoseAbortRef.current === controller) {
        setBusy(false);
      }
    }
  };

  const handleHandoff = (handoff) => {
    if (!handoff) return;
    if (handoff.studio === 'SOVEREIGN_STUDIO') {
      try {
        sessionStorage.setItem(
          'cloudpulse_iam_debugger_handoff',
          JSON.stringify({ id: `${Date.now()}-sql-doctor`, ...handoff })
        );
      } catch {
        // ignore storage restrictions
      }
      onSelectTab?.('SOVEREIGN_STUDIO', handoff.subTab || 'IAM_DEBUGGER', null, {
        skipConfirm: true,
      });
      return;
    }
    if (handoff.studio === 'VPC_NETWORKS') {
      try {
        sessionStorage.setItem(
          'cloudpulse_vpc_debugger_handoff',
          JSON.stringify({ id: `${Date.now()}-sql-doctor`, ...handoff })
        );
      } catch {
        // ignore storage restrictions
      }
      onSelectTab?.('VPC_NETWORKS', handoff.subTab || 'REACHABILITY_DEBUGGER', null, {
        skipConfirm: true,
      });
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') {
      onShowToast(`Copied ${label} to clipboard`);
    }
  };

  const exportDossier = () => {
    if (!result) return;
    const inst = result.instanceSummary || {};
    const v = result.vitals || {};
    const lines = [
      '# CloudPulse Cloud SQL & Spanner Live Query / Lock Doctor Report',
      '',
      `- **Project**: \`${projectId}\``,
      `- **Database**: \`${inst.name}\` (${inst.engineType} · ${inst.dialect})`,
      `- **Region / Tier**: ${inst.region} · ${inst.tier}`,
      `- **Root Cause**: **${result.rootCauseCode}** (${result.severity})`,
      `- **Vitals (1h)**: CPU ${formatPct(v.cpuPct)} | Memory ${formatPct(v.memoryPct)} | Disk ${formatPct(v.diskPct)} | Connections ${v.connections ?? 'N/A'} / ${v.maxConnections ?? 'N/A'}`,
      '',
      '## Diagnosis',
      result.summary || '',
      '',
      '## Evidence',
      '```',
      result.evidenceSnippet || '',
      '```',
      '',
      '## Remediation CLI',
      '```bash',
      result.remediationCli || '',
      '```',
      '',
      '## Terraform HCL',
      '```hcl',
      result.terraformHcl || '',
      '```',
    ];
    downloadText(`cloudpulse-sql-doctor-${inst.name || projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') {
      onShowToast('Exported SQL & Lock Doctor Report (.md)');
    }
  };

  const filteredLogs = useMemo(() => {
    const list = Array.isArray(result?.errorLogs) ? result.errorLogs : [];
    const q = logSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (l) =>
        String(l.message || '').toLowerCase().includes(q) ||
        String(l.severity || '').toLowerCase().includes(q)
    );
  }, [result, logSearch]);

  return (
    <StudioShell>
      <StudioHeader
        icon={Database}
        title="Cloud SQL & Spanner Live Query / Lock Doctor"
        badge="Live Diagnostic #7"
        subtitle="Diagnoses live connection pool exhaustion, deadlocks, Spanner ABORTED lock contention, disk/CPU saturation, and IAM/VPC auth failures with copyable diagnostic SQL, gcloud, and Terraform fixes."
        guideTitle="Live database vitals + lock & query triage across Cloud SQL, Spanner, and AlloyDB."
        guide={
          <p>
            Queries live Cloud Monitoring v3 time-series (CPU, Memory, Connections, Disk over the
            past 1 hour) and Cloud Logging error/slow-query streams across{' '}
            <code className="font-mono">sqladmin.googleapis.com</code>,{' '}
            <code className="font-mono">spanner.googleapis.com</code>, and{' '}
            <code className="font-mono">alloydb.googleapis.com</code>. Classifies 6 production
            database failure modes with 1-click handoffs into the IAM Debugger and VPC Reachability
            Debugger.
          </p>
        }
        actions={
          <>
            <SecondaryButton
              icon={RefreshCw}
              loading={loadingInstances}
              onClick={loadInstances}
            >
              Refresh Databases ({counts.ALL})
            </SecondaryButton>
            {result && (
              <SecondaryButton icon={Download} onClick={exportDossier}>
                Report .md
              </SecondaryButton>
            )}
          </>
        }
      />

      {/* Engine Switcher */}
      <div className="space-y-2.5">
        <SegmentedToggle
          ariaLabel="Analysis Engine"
          value={analysisEngine}
          onChange={setAnalysisEngine}
          options={[
            { value: 'DETERMINISTIC', label: 'Deterministic ($0.00)', icon: Database },
            { value: 'GEMINI_4', label: 'Gemini 4 LLM', icon: Sparkles },
          ]}
          hint={
            analysisEngine === 'GEMINI_4'
              ? 'Live Cloud Monitoring + Cloud Logging triage enriched with Gemini 4 DBA synthesis'
              : 'Instant live Cloud Monitoring + Cloud Logging + Lock Doctor rules ($0.00)'
          }
        />

        {analysisEngine === 'GEMINI_4' && (
          <ZeroSniffingWebCryptoEnclaveBar
            projectId={projectId}
            compact
            selectedModel={aiModel}
            onChangeModel={setAiModel}
            preferredProvider={preferredProvider}
            onChangePreferredProvider={setPreferredProvider}
            onShowToast={onShowToast}
          />
        )}
      </div>

      {/* Live Database Selector */}
      <StudioCard
        icon={Database}
        title="Select Live Database Instance"
        subtitle={`Discovering live Cloud SQL, Spanner, and AlloyDB resources in ${projectId}`}
        actions={
          <SegmentedToggle
            size="sm"
            ariaLabel="Database Engine Filter"
            value={engineFilter}
            onChange={(next) => {
              setEngineFilter(next);
              const pool =
                next === 'ALL' ? instances : instances.filter((i) => i.engineType === next);
              if (pool.length > 0 && !pool.some((i) => i.id === selectedId)) {
                setSelectedId(pool[0].id);
              }
            }}
            options={[
              { value: 'ALL', label: 'All', badge: counts.ALL },
              { value: 'CLOUD_SQL', label: 'Cloud SQL', badge: counts.CLOUD_SQL },
              { value: 'SPANNER', label: 'Spanner', badge: counts.SPANNER },
              { value: 'ALLOYDB', label: 'AlloyDB', badge: counts.ALLOYDB },
            ]}
          />
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-7 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Discovered Databases ({visibleInstances.length} matching)
            </label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setManualInstanceName('');
              }}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            >
              {visibleInstances.length === 0 && (
                <option value="">
                  {engineFilter === 'ALL'
                    ? `No Cloud SQL, Spanner, or AlloyDB instances found in ${projectId}`
                    : `No ${engineFilter.replace('_', ' ')} instances found (switch filter or enter name)`}
                </option>
              )}
              {visibleInstances.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  [{inst.engineType}] {inst.name} · {inst.region} · {inst.databaseVersion} ·{' '}
                  {inst.tier} ({inst.state})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Or Enter Instance Name
            </label>
            <input
              value={manualInstanceName}
              onChange={(e) => setManualInstanceName(e.target.value)}
              placeholder="e.g. prod-pg-primary"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Manual Engine
            </label>
            <select
              value={manualEngineType}
              onChange={(e) => setManualEngineType(e.target.value)}
              disabled={!manualInstanceName.trim()}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100 disabled:opacity-50"
            >
              <option value="CLOUD_SQL">Cloud SQL</option>
              <option value="SPANNER">Spanner</option>
              <option value="ALLOYDB">AlloyDB</option>
            </select>
          </div>
        </div>

        {activeApiNotes.length > 0 && (
          <CollapsibleStrip
            icon={Info}
            label="Database API Discovery Notes"
            count={activeApiNotes.length}
            summary="Some database APIs are disabled or returned empty responses"
            defaultOpen={false}
          >
            <div className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              {activeApiNotes.map((n) => (
                <div key={n.key}>
                  <strong className="uppercase text-zinc-800 dark:text-zinc-200">{n.key}:</strong>{' '}
                  {n.msg}
                </div>
              ))}
            </div>
          </CollapsibleStrip>
        )}

        <ActionFooter
          hint={
            effectiveInstanceName ? (
              <span>
                Target:{' '}
                <code className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {effectiveInstanceName}
                </code>{' '}
                ({effectiveEngineType.replace('_', ' ')} · {effectiveRegion})
              </span>
            ) : (
              'Select a live database instance or type an instance name to begin diagnosis'
            )
          }
          primaryAction={
            <PrimaryButton
              icon={analysisEngine === 'GEMINI_4' ? Sparkles : Play}
              loading={busy}
              disabled={!effectiveInstanceName}
              onClick={runDiagnosis}
            >
              {busy
                ? analysisEngine === 'GEMINI_4'
                  ? 'Diagnosing + Gemini 4...'
                  : 'Running SQL & Lock Doctor...'
                : analysisEngine === 'GEMINI_4'
                  ? 'Run Live Diagnosis + Gemini 4'
                  : 'Run Live Diagnosis ($0.00)'}
            </PrimaryButton>
          }
        />
      </StudioCard>

      {/* Diagnosis Results */}
      {result && (
        <div className="space-y-5">
          {/* Live Vitals KPI Strip */}
          <KpiStrip columns={4}>
            <KpiTile
              label="CPU Utilization (1h)"
              value={formatPct(result.vitals?.cpuPct)}
              sublabel={`Tier: ${result.instanceSummary?.tier || 'standard'}`}
              icon={Cpu}
              tone={vitalTone(result.vitals?.cpuPct)}
            />
            <KpiTile
              label="Memory Utilization (1h)"
              value={formatPct(result.vitals?.memoryPct)}
              sublabel={`Dialect: ${result.instanceSummary?.dialect || 'POSTGRES'}`}
              icon={Activity}
              tone={vitalTone(result.vitals?.memoryPct)}
            />
            <KpiTile
              label="Active Connections"
              value={
                result.vitals?.connections !== null && result.vitals?.connections !== undefined
                  ? `${result.vitals.connections}${result.vitals?.maxConnections ? ` / ${result.vitals.maxConnections}` : ''}`
                  : 'N/A'
              }
              sublabel={
                result.vitals?.connectionPct !== null && result.vitals?.connectionPct !== undefined
                  ? `${result.vitals.connectionPct}% of pool capacity`
                  : 'Monitoring metric window: 1h'
              }
              icon={Users}
              tone={vitalTone(result.vitals?.connectionPct)}
            />
            <KpiTile
              label="Disk / Storage (1h)"
              value={formatPct(result.vitals?.diskPct)}
              sublabel={
                result.instanceSummary?.engineType === 'CLOUD_SQL'
                  ? `${result.vitals?.storageSizeGb || 0} GB · Auto-resize ${result.vitals?.storageAutoResize ? 'ON' : 'OFF'}`
                  : result.instanceSummary?.region || 'Managed storage'
              }
              icon={HardDrive}
              tone={vitalTone(result.vitals?.diskPct)}
            />
          </KpiStrip>

          {/* Optional Gemini 4 Synthesis */}
          {analysisEngine === 'GEMINI_4' && result.aiAnalysis && (
            <StudioCard
              variant="alert"
              icon={Sparkles}
              title="Gemini 4 Database Reliability Diagnosis"
              badge={result.aiAnalysis.ok ? result.aiAnalysis.modelUsed : 'Unavailable'}
            >
              {result.aiAnalysis.ok ? (
                <div className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                  <p className="leading-relaxed">{result.aiAnalysis.diagnosis}</p>
                  {Array.isArray(result.aiAnalysis.actionPlan) && (
                    <ul className="list-disc pl-5 space-y-1">
                      {result.aiAnalysis.actionPlan.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  )}
                  {result.aiAnalysis.recommendedCli && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 px-3 py-2">
                      <code className="text-xs font-mono text-emerald-300 break-all">
                        {result.aiAnalysis.recommendedCli}
                      </code>
                      <SecondaryButton
                        size="sm"
                        icon={Copy}
                        onClick={() =>
                          copyText(result.aiAnalysis.recommendedCli, 'Gemini 4 CLI')
                        }
                      >
                        Copy
                      </SecondaryButton>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {result.aiAnalysis.reason}
                </p>
              )}
            </StudioCard>
          )}

          {/* Root-Cause Diagnosis Card */}
          <StudioCard
            icon={
              result.severity === 'CRITICAL'
                ? ShieldAlert
                : result.severity === 'INFO'
                  ? ShieldCheck
                  : AlertTriangle
            }
            title={result.title}
            badge={result.rootCauseCode}
            subtitle={`${result.instanceSummary?.engineType} · ${result.instanceSummary?.connectionName || result.instanceSummary?.name}`}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                {result.handoff?.studio === 'SOVEREIGN_STUDIO' && (
                  <SecondaryButton
                    icon={Key}
                    active
                    onClick={() => handleHandoff(result.handoff)}
                  >
                    Debug 403 in IAM →
                  </SecondaryButton>
                )}
                {result.handoff?.studio === 'VPC_NETWORKS' && (
                  <SecondaryButton
                    icon={Network}
                    active
                    onClick={() => handleHandoff(result.handoff)}
                  >
                    Trace VPC Path →
                  </SecondaryButton>
                )}
              </div>
            }
          >
            <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300">
              {result.summary}
            </p>

            {result.evidenceSnippet && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Live Telemetry & Log Evidence
                </div>
                <pre className="rounded-md border border-amber-500/35 bg-zinc-950 p-3 font-mono text-xs text-amber-200 overflow-x-auto whitespace-pre-wrap break-all">
                  {result.evidenceSnippet}
                </pre>
              </div>
            )}

            {/* gcloud CLI + Terraform Fix Tabs */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SegmentedToggle
                  size="sm"
                  ariaLabel="Remediation Format"
                  value={fixTab}
                  onChange={setFixTab}
                  options={[
                    { value: 'CLI', label: 'gcloud CLI Fix', icon: Terminal },
                    { value: 'TERRAFORM', label: 'Terraform HCL', icon: FileCode2 },
                  ]}
                />
                <div className="flex flex-wrap items-center gap-2">
                  {fixTab === 'CLI' ? (
                    <>
                      <SecondaryButton
                        size="sm"
                        icon={Copy}
                        onClick={() => copyText(result.remediationCli, 'gcloud fix')}
                      >
                        Copy gcloud Fix
                      </SecondaryButton>
                      {typeof onRunInShell === 'function' && result.remediationCli && (
                        <SecondaryButton
                          size="sm"
                          icon={Terminal}
                          onClick={() => onRunInShell(result.remediationCli)}
                        >
                          Run in Shell
                        </SecondaryButton>
                      )}
                    </>
                  ) : (
                    <SecondaryButton
                      size="sm"
                      icon={Copy}
                      onClick={() => copyText(result.terraformHcl, 'Terraform HCL')}
                    >
                      Copy .tf
                    </SecondaryButton>
                  )}
                </div>
              </div>

              {fixTab === 'CLI' ? (
                <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                  {result.remediationCli}
                </pre>
              ) : (
                <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-sky-300 overflow-x-auto whitespace-pre-wrap">
                  {result.terraformHcl}
                </pre>
              )}
            </div>

            {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Recommended DBA Actions
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </StudioCard>

          {/* Diagnostic SQL & Lock-Killer Inspector */}
          <StudioCard
            icon={Lock}
            title="Diagnostic SQL & Lock-Killer Inspector"
            badge={`${(result.diagnosticQueries || []).length} queries · ${result.instanceSummary?.dialect || 'POSTGRES'}`}
            subtitle="Copy-ready read-only lock/query inspection statements and guarded lock termination SQL."
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {(result.diagnosticQueries || []).map((q) => (
                <div
                  key={q.id}
                  className="rounded-md border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/80 dark:bg-[#141925] p-3.5 space-y-2.5 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {q.title}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold ${
                            q.readOnly
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {q.readOnly ? 'Read-Only' : 'Manual Mutating'}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                        {q.purpose}
                      </p>
                    </div>
                    <SecondaryButton
                      size="sm"
                      icon={Copy}
                      onClick={() => copyText(q.sql, q.title)}
                    >
                      Copy SQL
                    </SecondaryButton>
                  </div>
                  <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-200 overflow-x-auto whitespace-pre flex-1">
                    {q.sql}
                  </pre>
                </div>
              ))}
            </div>
          </StudioCard>

          {/* Filterable DB Error Log Stream */}
          <StudioCard
            icon={Terminal}
            title="Database Error & Slow-Query Log Stream (24h)"
            badge={`${filteredLogs.length} / ${result.totalLogCount || 0} lines`}
            actions={
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter logs (deadlock, 403, clients)..."
                    className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 w-56"
                  />
                </div>
                {filteredLogs.length > 0 && (
                  <SecondaryButton
                    size="sm"
                    icon={Copy}
                    onClick={() =>
                      copyText(
                        filteredLogs.map((l) => l.message).join('\n'),
                        'database error logs'
                      )
                    }
                  >
                    Copy Logs
                  </SecondaryButton>
                )}
              </div>
            }
          >
            {filteredLogs.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No matching error or warning log lines found for this database in the past 24 hours.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 space-y-1 font-mono text-xs">
                {filteredLogs.map((entry, idx) => (
                  <div key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                        entry.severity === 'ERROR' || entry.severity === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {entry.severity}
                    </span>
                    <span className="text-zinc-200 break-all">{entry.message}</span>
                  </div>
                ))}
              </div>
            )}
          </StudioCard>
        </div>
      )}
    </StudioShell>
  );
}
