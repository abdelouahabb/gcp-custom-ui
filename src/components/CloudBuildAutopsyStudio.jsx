import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  Hammer,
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
  Package,
  Clock,
  FileCode2,
  Search,
  ExternalLink,
  CheckCircle2,
  XCircle,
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

const FAILED_STATUSES = new Set([
  'FAILURE',
  'INTERNAL_ERROR',
  'TIMEOUT',
  'EXPIRED',
  'CANCELLED',
]);

function statusBadgeClass(status) {
  const s = String(status || '').toUpperCase();
  if (s === 'SUCCESS') {
    return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  }
  if (FAILED_STATUSES.has(s)) {
    return 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300';
  }
  return 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300';
}

export default function CloudBuildAutopsyStudio({
  projectId,
  onSelectTab,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [builds, setBuilds] = useState([]);
  const [repositories, setRepositories] = useState([]);
  const [cloudBuildNote, setCloudBuildNote] = useState(null);
  const [artifactRegistryNote, setArtifactRegistryNote] = useState(null);
  const [loadingBuilds, setLoadingBuilds] = useState(false);

  const [buildFilter, setBuildFilter] = useState('FAILED'); // FAILED | ALL
  const [selectedBuildId, setSelectedBuildId] = useState('');
  const [manualBuildId, setManualBuildId] = useState('');

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [logSearch, setLogSearch] = useState('');
  const [showTerraform, setShowTerraform] = useState(false);

  const loadBuilds = useCallback(async () => {
    if (!projectId) return;
    setLoadingBuilds(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/build-autopsy/builds`
      );
      const list = Array.isArray(data?.builds) ? data.builds : [];
      const repos = Array.isArray(data?.repositories) ? data.repositories : [];
      setBuilds(list);
      setRepositories(repos);
      setCloudBuildNote(data?.cloudBuildNote || null);
      setArtifactRegistryNote(data?.artifactRegistryNote || null);

      const firstFailed = list.find((b) => FAILED_STATUSES.has(b.status));
      if (firstFailed) {
        setBuildFilter('FAILED');
        setSelectedBuildId(firstFailed.id);
      } else if (list.length > 0) {
        setBuildFilter('ALL');
        setSelectedBuildId(list[0].id);
      } else {
        setSelectedBuildId('');
      }
    } catch (err) {
      setBuilds([]);
      setRepositories([]);
      setCloudBuildNote(
        err?.response?.data?.error || err?.message || 'Unable to fetch live Cloud Builds.'
      );
    } finally {
      setLoadingBuilds(false);
    }
  }, [projectId]);

  useEffect(() => {
    setResult(null);
    setSelectedBuildId('');
    setManualBuildId('');
    loadBuilds();
  }, [loadBuilds]);

  const failedCount = useMemo(
    () => builds.filter((b) => FAILED_STATUSES.has(b.status)).length,
    [builds]
  );

  const visibleBuilds = useMemo(() => {
    if (buildFilter === 'FAILED') {
      return builds.filter((b) => FAILED_STATUSES.has(b.status));
    }
    return builds;
  }, [builds, buildFilter]);

  const effectiveBuildId = manualBuildId.trim() || selectedBuildId;

  const selectedBuildRecord = useMemo(
    () => builds.find((b) => b.id === effectiveBuildId) || null,
    [builds, effectiveBuildId]
  );

  const runDiagnosis = async () => {
    if (!projectId || !effectiveBuildId) return;
    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/build-autopsy/diagnose`,
        {
          buildId: effectiveBuildId,
          buildObj: selectedBuildRecord?.rawBuild || undefined,
          engine: analysisEngine,
          aiModel,
          preferredProvider,
        }
      );
      setResult(data);
      setShowTerraform(false);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Cloud Build Autopsy complete: ${data?.rootCauseCode || 'DONE'} (${effectiveBuildId.slice(0, 8)})`
        );
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(
          err?.response?.data?.error || err?.message || 'Cloud Build autopsy failed.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleHandoff = (handoff) => {
    if (!handoff) return;
    if (handoff.studio === 'SOVEREIGN_STUDIO') {
      try {
        sessionStorage.setItem(
          'cloudpulse_iam_debugger_handoff',
          JSON.stringify({ id: `${Date.now()}-build-autopsy`, ...handoff })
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
          JSON.stringify({ id: `${Date.now()}-build-autopsy`, ...handoff })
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
    const b = result.buildSummary || {};
    const lines = [
      '# CloudPulse Cloud Build & Artifact Registry Failure Autopsy',
      '',
      `- **Project**: \`${projectId}\``,
      `- **Build ID**: \`${b.id}\``,
      `- **Status**: **${b.status}**`,
      `- **Root Cause**: **${result.rootCauseCode}** (${result.severity})`,
      `- **Service Account**: \`${b.serviceAccount}\``,
      `- **Worker Pool**: \`${b.workerPool}\``,
      `- **Duration**: ${b.durationSec}s`,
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
    downloadText(`cloudpulse-build-autopsy-${b.shortId || projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') {
      onShowToast('Exported Cloud Build Autopsy Dossier (.md)');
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
        icon={Hammer}
        title="Cloud Build & Artifact Registry Failure Autopsy"
        badge="Live Diagnostic #6"
        subtitle="Pinpoints the exact failing Cloud Build step, classifies IAM 403 / Artifact Registry / OOM / Private Pool VPC egress root causes, and compiles copyable gcloud + Terraform fixes."
        guideTitle="Zero-guesswork CI/CD & Artifact Registry autopsy."
        guide={
          <p>
            Fetches live builds from <code className="font-mono">cloudbuild.googleapis.com</code>,
            live Docker/package repos from <code className="font-mono">artifactregistry.googleapis.com</code>,
            and step logs from <code className="font-mono">logging.googleapis.com</code> to reconstruct
            the exact step waterfall and classify 6 production failure modes with 1-click handoffs into
            the IAM Debugger and VPC Reachability Debugger.
          </p>
        }
        actions={
          <>
            <SecondaryButton
              icon={RefreshCw}
              loading={loadingBuilds}
              onClick={loadBuilds}
            >
              Refresh Builds ({builds.length})
            </SecondaryButton>
            {result && (
              <SecondaryButton icon={Download} onClick={exportDossier}>
                Dossier .md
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
            { value: 'DETERMINISTIC', label: 'Deterministic ($0.00)', icon: Hammer },
            { value: 'GEMINI_4', label: 'Gemini 4 LLM', icon: Sparkles },
          ]}
          hint={
            analysisEngine === 'GEMINI_4'
              ? 'Deterministic step autopsy + Gemini 4 root-cause synthesis & CLI plan'
              : 'Instant live Cloud Build API + Artifact Registry + Cloud Logging autopsy ($0.00)'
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

      {/* Build Selector & Target Workbench */}
      <StudioCard
        icon={Hammer}
        title="Select Live Cloud Build to Autopsy"
        subtitle={`Inspecting live Cloud Build executions in ${projectId}`}
        actions={
          <SegmentedToggle
            size="sm"
            ariaLabel="Build status filter"
            value={buildFilter}
            onChange={(next) => {
              setBuildFilter(next);
              const pool =
                next === 'FAILED'
                  ? builds.filter((b) => FAILED_STATUSES.has(b.status))
                  : builds;
              if (pool.length > 0 && !pool.some((b) => b.id === selectedBuildId)) {
                setSelectedBuildId(pool[0].id);
              }
            }}
            options={[
              { value: 'FAILED', label: 'Failed Only', badge: failedCount },
              { value: 'ALL', label: 'All Builds', badge: builds.length },
            ]}
          />
        }
      >
        {(cloudBuildNote || artifactRegistryNote) && (
          <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            {cloudBuildNote && (
              <div>
                <strong>Cloud Build API:</strong> {cloudBuildNote}
              </div>
            )}
            {artifactRegistryNote && (
              <div>
                <strong>Artifact Registry API:</strong> {artifactRegistryNote}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-8 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Recent Builds ({visibleBuilds.length} matching)
            </label>
            <select
              value={selectedBuildId}
              onChange={(e) => {
                setSelectedBuildId(e.target.value);
                setManualBuildId('');
              }}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            >
              {visibleBuilds.length === 0 && (
                <option value="">
                  {buildFilter === 'FAILED'
                    ? `No failed builds in recent 25 runs (switch to All Builds)`
                    : `No Cloud Builds found in ${projectId}`}
                </option>
              )}
              {visibleBuilds.map((b) => (
                <option key={b.id} value={b.id}>
                  [{b.status}] {b.shortId} · {b.stepCount} steps
                  {b.durationSec !== null ? ` · ${b.durationSec}s` : ''}
                  {b.failedStepName ? ` · failed: ${b.failedStepName}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Or Paste Specific Build ID
            </label>
            <input
              value={manualBuildId}
              onChange={(e) => setManualBuildId(e.target.value)}
              placeholder="e.g. a1b2c3d4-5678-..."
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {/* Live Artifact Registry Repositories Strip (Collapsed by Default) */}
        <CollapsibleStrip
          icon={Package}
          label="Live Artifact Registry Repositories"
          count={repositories.length}
          summary={
            repositories.length > 0
              ? repositories
                  .slice(0, 3)
                  .map((r) => `${r.repositoryId} (${r.location})`)
                  .join(' · ')
              : 'No repositories discovered'
          }
          defaultOpen={false}
        >
          {repositories.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No Artifact Registry repositories found in {projectId}.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {repositories.map((repo) => (
                <div
                  key={repo.name}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#10141d] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono text-zinc-900 dark:text-zinc-100 truncate">
                      {repo.repositoryId}
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      {repo.format}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono">{repo.location}</span>
                    {repo.immutableTags && (
                      <span className="px-1.5 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold">
                        Immutable Tags
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsibleStrip>

        <ActionFooter
          hint={
            effectiveBuildId ? (
              <span>
                Target Build:{' '}
                <code className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {effectiveBuildId.slice(0, 12)}
                </code>
                {selectedBuildRecord?.status ? ` · ${selectedBuildRecord.status}` : ''}
              </span>
            ) : (
              'Select a live build or paste a Build ID to begin autopsy'
            )
          }
          primaryAction={
            <PrimaryButton
              icon={analysisEngine === 'GEMINI_4' ? Sparkles : Play}
              loading={busy}
              disabled={!effectiveBuildId}
              onClick={runDiagnosis}
            >
              {busy
                ? analysisEngine === 'GEMINI_4'
                  ? 'Running Autopsy + Gemini 4...'
                  : 'Running Build Autopsy...'
                : analysisEngine === 'GEMINI_4'
                  ? 'Run Build Autopsy + Gemini 4'
                  : 'Run Build Autopsy ($0.00)'}
            </PrimaryButton>
          }
        />
      </StudioCard>

      {/* Diagnosis Results */}
      {result && (
        <div className="space-y-5">
          {/* KPI Summary Strip */}
          <KpiStrip columns={4}>
            <KpiTile
              label="Build Status"
              value={result.buildSummary?.status || 'UNKNOWN'}
              sublabel={`ID: ${result.buildSummary?.shortId || 'N/A'}`}
              tone={
                result.buildSummary?.status === 'SUCCESS'
                  ? 'success'
                  : FAILED_STATUSES.has(result.buildSummary?.status)
                    ? 'danger'
                    : 'warning'
              }
            />
            <KpiTile
              label="Root Cause"
              value={result.rootCauseCode}
              sublabel={`Severity: ${result.severity}`}
              tone={
                result.severity === 'CRITICAL'
                  ? 'danger'
                  : result.severity === 'HIGH'
                    ? 'warning'
                    : 'success'
              }
            />
            <KpiTile
              label="Failing Step"
              value={
                result.failingStep
                  ? `Step #${result.failingStep.stepNumber}`
                  : 'None'
              }
              sublabel={
                result.failingStep
                  ? `${result.failingStep.id} (exit ${result.failingStep.exitCode ?? 'ERR'})`
                  : `${result.buildSummary?.stepCount || 0} total steps`
              }
              tone={result.failingStep ? 'danger' : 'success'}
            />
            <KpiTile
              label="Duration & Pool"
              value={`${result.buildSummary?.durationSec ?? 0}s`}
              sublabel={
                result.buildSummary?.isPrivatePool
                  ? 'Private Worker Pool'
                  : 'Default Managed Pool'
              }
              icon={Clock}
            />
          </KpiStrip>

          {/* Optional Gemini 4 Synthesis */}
          {analysisEngine === 'GEMINI_4' && result.aiAnalysis && (
            <StudioCard
              variant="alert"
              icon={Sparkles}
              title="Gemini 4 CI/CD & Cloud Build Diagnosis"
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
                        Copy CLI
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

          {/* Root-Cause Autopsy Card */}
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
            subtitle={`Service Account: ${result.buildSummary?.serviceAccount || 'default'}`}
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
                    Trace VPC Egress →
                  </SecondaryButton>
                )}
                {result.buildSummary?.logUrl && (
                  <a
                    href={result.buildSummary.logUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                    <span>Cloud Console Logs</span>
                  </a>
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
                  Matched Failure Evidence
                </div>
                <pre className="rounded-md border border-red-500/30 bg-zinc-950 p-3 font-mono text-xs text-amber-200 overflow-x-auto whitespace-pre-wrap break-all">
                  {result.evidenceSnippet}
                </pre>
              </div>
            )}

            {/* Remediation CLI + Terraform HCL */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Remediation Command (gcloud)
                </span>
                <div className="flex flex-wrap items-center gap-2">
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
                  <SecondaryButton
                    size="sm"
                    icon={FileCode2}
                    active={showTerraform}
                    onClick={() => setShowTerraform((v) => !v)}
                  >
                    {showTerraform ? 'Hide Terraform HCL' : 'Terraform HCL'}
                  </SecondaryButton>
                </div>
              </div>
              <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                {result.remediationCli}
              </pre>

              {showTerraform && result.terraformHcl && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Terraform HCL Snippet
                    </span>
                    <SecondaryButton
                      size="sm"
                      icon={Copy}
                      onClick={() => copyText(result.terraformHcl, 'Terraform HCL')}
                    >
                      Copy .tf
                    </SecondaryButton>
                  </div>
                  <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-sky-300 overflow-x-auto whitespace-pre-wrap">
                    {result.terraformHcl}
                  </pre>
                </div>
              )}
            </div>

            {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Actionable Next Steps
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </StudioCard>

          {/* Step-by-Step Build Waterfall */}
          <StudioCard
            icon={Clock}
            title="Step-by-Step Build Waterfall"
            badge={`${(result.stepWaterfall || []).length} steps`}
            subtitle="Exact execution timeline — failing step highlighted in red."
          >
            {(!result.stepWaterfall || result.stepWaterfall.length === 0) ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No step timing metadata returned by Cloud Build API for this build.
              </p>
            ) : (
              <div className="space-y-2.5">
                {result.stepWaterfall.map((step) => (
                  <div
                    key={step.index}
                    className={`rounded-md border p-3 space-y-2 ${
                      step.isFailing
                        ? 'border-red-500/50 bg-red-500/[0.07]'
                        : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#151a25]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {step.isFailing ? (
                          <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          Step #{step.stepNumber}: {step.id}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[11px] font-semibold ${statusBadgeClass(
                            step.status
                          )}`}
                        >
                          {step.status}
                          {step.exitCode !== null ? ` (exit ${step.exitCode})` : ''}
                        </span>
                      </div>
                      <span className="text-xs font-mono tabular-nums font-semibold text-zinc-700 dark:text-zinc-300">
                        {step.durationSec}s
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 truncate">
                      {step.commandPreview}
                    </div>

                    {/* Waterfall timing bar */}
                    <div className="h-2 w-full rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden relative">
                      <div
                        className={`h-full rounded-full absolute top-0 ${
                          step.isFailing
                            ? 'bg-red-500'
                            : step.status === 'SUCCESS'
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                        }`}
                        style={{
                          left: `${step.offsetPct}%`,
                          width: `${step.widthPct}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </StudioCard>

          {/* Filterable Build Error Logs */}
          <StudioCard
            icon={Terminal}
            title="Build Error & Diagnostic Log Stream"
            badge={`${filteredLogs.length} / ${result.totalLogCount || 0} lines`}
            actions={
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter logs (e.g. 403, OOM, denied)..."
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
                        'build error logs'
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
                No matching error or warning log lines found for this build.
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
