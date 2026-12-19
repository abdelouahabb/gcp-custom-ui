import React, { useState } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileSearch,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';

const SAMPLE_LEGACY_SCRIPT = `#!/usr/bin/env bash
export CLOUDSDK_PYTHON=/usr/bin/python3.10
gcloud data-catalog search "revenue" --include-project-ids=my-proj
gcloud data-catalog entry-groups list --location=us-central1
gcloud data-catalog tag-templates list --location=us-central1
bq mk --connection --s3_service_directory_service=projects/p/locations/l/namespaces/n/services/s conn1
gsutil -m rsync -r gs://legacy-bucket gs://archive-bucket`;

export function Sdk596MigrationDoctorPanel({ projectId, onNotify }) {
  const [scriptText, setScriptText] = useState(SAMPLE_LEGACY_SCRIPT);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const runAudit = async (mode = 'PASTE') => {
    if (!projectId) return;
    setRunning(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/sdk596/migration-doctor`,
        { mode, scriptText }
      );
      setResult(data);
      if (typeof onNotify === 'function' && data?.summary) {
        onNotify(data.summary);
      }
    } catch (err) {
      setResult({
        ok: false,
        error: err?.response?.data?.error || err?.message || 'Audit failed',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleCopyRewrite = () => {
    if (!result?.rewrittenScript) return;
    navigator.clipboard?.writeText(result.rewrittenScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    if (typeof onNotify === 'function') {
      onNotify('Copied auto-migrated SDK 596.0.1 script to clipboard.');
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-amber-500/35 bg-amber-500/5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Wrench className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
            SDK 596.0.1 Breaking-Change &amp; Migration Doctor
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={running}
            onClick={() => runAudit('WORKSPACE_SCAN')}
            data-testid="sdk596-workspace-scan-btn"
            data-feature-id="SDK596_BTN_SCAN_REPO"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[10.5px] font-mono font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer disabled:opacity-50"
          >
            <FileSearch className="w-3 h-3" />
            <span>Scan Repo</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => runAudit('PASTE')}
            data-testid="sdk596-audit-script-btn"
            data-feature-id="SDK596_BTN_AUDIT_REWRITE"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3" />
            <span>{running ? 'Auditing...' : 'Audit & Auto-Rewrite'}</span>
          </button>
        </div>
      </div>

      <textarea
        value={scriptText}
        onChange={(e) => setScriptText(e.target.value)}
        rows={5}
        data-testid="sdk596-migration-textarea"
        placeholder="Paste shell script, GitHub Actions YAML, or Cloud Build steps..."
        className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-950 text-zinc-100 font-mono text-[10.5px] p-2.5 focus:outline-none focus:ring-1 focus:ring-amber-500"
      />

      {result && (
        <div
          data-testid="sdk596-migration-result"
          className="space-y-2 pt-1 border-t border-zinc-200 dark:border-zinc-800"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold">
              {result.ok === false ? (
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              ) : result.breakingCount > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
              <span className="text-zinc-900 dark:text-zinc-100">
                {result.error || result.summary}
              </span>
            </div>
            {result.rewrittenScript && result.changedLinesCount > 0 && (
              <button
                type="button"
                onClick={handleCopyRewrite}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-mono font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{copied ? 'Copied!' : 'Copy Migrated Script'}</span>
              </button>
            )}
          </div>

          {Array.isArray(result.findings) && result.findings.length > 0 && (
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {result.findings.map((f, idx) => (
                <div
                  key={`${f.ruleId}-${f.lineNumber}-${idx}`}
                  className={`p-2 rounded-lg border text-[10.5px] font-mono ${
                    f.severity === 'BREAKING'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-200'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  <div className="font-bold">
                    [{f.severity} · SDK {f.sdkVersion}]{' '}
                    {f.file ? `${f.file}:` : 'L'}
                    {f.lineNumber} — {f.title}
                  </div>
                  <div className="text-[10px] opacity-85 mt-0.5">{f.detail}</div>
                  {f.rewrittenLine && (
                    <div className="mt-1 text-[10px] text-emerald-700 dark:text-emerald-300 truncate">
                      → {f.rewrittenLine}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {result.rewrittenScript && result.changedLinesCount > 0 && (
            <pre
              data-testid="sdk596-rewritten-script"
              className="p-2.5 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap border border-emerald-500/30"
            >
              {result.rewrittenScript}
            </pre>
          )}
        </div>
      )}

      {compStatus && (
        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              {compStatus.ok
                ? `gcloud Components: ${compStatus.installedCount} installed · ${compStatus.updatesAvailableCount} update(s) available`
                : compStatus.error}
            </span>
            {compStatus.updatesAvailableCount > 0 && compStatus.updateCommand && (
              <button
                type="button"
                onClick={() =>
                  typeof onRunInShell === 'function'
                    ? onRunInShell(compStatus.updateCommand)
                    : navigator.clipboard?.writeText(compStatus.updateCommand)
                }
                className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold text-[10px] cursor-pointer"
              >
                {typeof onRunInShell === 'function' ? '$ Run Update' : 'Copy Update CLI'}
              </button>
            )}
          </div>
          {Array.isArray(compStatus.keyComponents) && compStatus.keyComponents.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {compStatus.keyComponents.map((c) => (
                <span
                  key={c.id}
                  className={`px-2 py-0.5 rounded border text-[10px] ${
                    /update available/i.test(c.state)
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                      : /installed/i.test(c.state)
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {c.id}: {c.currentVersion !== '-' ? c.currentVersion : c.state}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function DataplexSemanticSearchPanel({ projectId, onNotify, onRunInShell }) {
  const [query, setQuery] = useState('*');
  const [semanticSearch, setSemanticSearch] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const handleSearch = async (e) => {
    e?.preventDefault?.();
    if (!projectId) return;
    setRunning(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/sdk596/dataplex-search`,
        { query, semanticSearch, limit: 20 }
      );
      setResult(data);
    } catch (err) {
      setResult({
        ok: false,
        status: 'ERROR',
        diagnostic: err?.response?.data?.error || err?.message || 'Dataplex search failed',
        entries: [],
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-amber-500 shrink-0" />
          <div>
            <h4 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
              Live Dataplex Semantic Entry Search (SDK 596.0.1 — Replaces Removed data-catalog CLI)
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Executes <code className="font-mono">gcloud dataplex entries search --semantic-search</code> against live project <code className="font-mono">{projectId}</code>.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tables, datasets, buckets, or semantic concepts (e.g. revenue, customer)..."
          className="flex-1 min-w-[220px] rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-xs font-mono text-zinc-900 dark:text-zinc-100"
        />
        <label className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-700 dark:text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={semanticSearch}
            onChange={(e) => setSemanticSearch(e.target.checked)}
            className="rounded border-zinc-400"
          />
          <span>--semantic-search</span>
        </label>
        <button
          type="submit"
          disabled={running}
          data-feature-id="SDK596_BTN_DATAPLEX_SEARCH"
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
        >
          <Search className="w-3.5 h-3.5" />
          <span>{running ? 'Searching...' : 'Search Dataplex'}</span>
        </button>
      </form>

      {result && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <span
              className={
                result.ok
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'text-amber-600 dark:text-amber-400 font-bold'
              }
            >
              [{result.status}] {result.diagnostic}
            </span>
            {result.durationMs != null && (
              <span className="text-zinc-500">{result.durationMs}ms</span>
            )}
          </div>
          {result.enableCommand && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-950 text-amber-300 font-mono text-[10.5px]">
              <code className="truncate">{result.enableCommand}</code>
              <div className="flex items-center gap-1 shrink-0">
                {typeof onRunInShell === 'function' && (
                  <button
                    type="button"
                    onClick={() => onRunInShell(result.enableCommand)}
                    className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                  >
                    $ Shell
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(result.enableCommand);
                    onNotify?.('Copied enable-API command.');
                  }}
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] cursor-pointer"
                >
                  Copy
                </button>
              </div>
            </div>
          )}
          {Array.isArray(result.entries) && result.entries.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-[11px] font-mono">
                <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
                  <tr>
                    <th className="px-2.5 py-1.5">Display Name</th>
                    <th className="px-2.5 py-1.5">System</th>
                    <th className="px-2.5 py-1.5">Type</th>
                    <th className="px-2.5 py-1.5">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {result.entries.map((entry) => (
                    <tr key={entry.name} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
                      <td className="px-2.5 py-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                        {entry.displayName}
                      </td>
                      <td className="px-2.5 py-1.5 text-zinc-600 dark:text-zinc-300">
                        {entry.system}
                      </td>
                      <td className="px-2.5 py-1.5 text-zinc-500">{entry.entryType}</td>
                      <td className="px-2.5 py-1.5 text-zinc-500">{entry.location}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {compStatus && (
        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              {compStatus.ok
                ? `gcloud Components: ${compStatus.installedCount} installed · ${compStatus.updatesAvailableCount} update(s) available`
                : compStatus.error}
            </span>
            {compStatus.updatesAvailableCount > 0 && compStatus.updateCommand && (
              <button
                type="button"
                onClick={() =>
                  typeof onRunInShell === 'function'
                    ? onRunInShell(compStatus.updateCommand)
                    : navigator.clipboard?.writeText(compStatus.updateCommand)
                }
                className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold text-[10px] cursor-pointer"
              >
                {typeof onRunInShell === 'function' ? '$ Run Update' : 'Copy Update CLI'}
              </button>
            )}
          </div>
          {Array.isArray(compStatus.keyComponents) && compStatus.keyComponents.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {compStatus.keyComponents.map((c) => (
                <span
                  key={c.id}
                  className={`px-2 py-0.5 rounded border text-[10px] ${
                    /update available/i.test(c.state)
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                      : /installed/i.test(c.state)
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {c.id}: {c.currentVersion !== '-' ? c.currentVersion : c.state}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AiSemanticGovernancePanel({ projectId, region = 'us-central1', onNotify }) {
  const [running, setRunning] = useState(false);
  const [audit, setAudit] = useState(null);

  const runGovernanceAudit = async () => {
    if (!projectId) return;
    setRunning(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/sdk596/governance-audit`,
        { region }
      );
      setAudit(data);
    } catch (err) {
      setAudit({
        ok: false,
        error: err?.response?.data?.error || err?.message || 'Governance audit failed',
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <div>
            <h4 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
              SDK 596.0.1 Live AI Semantic Governance, Model Armor Residency &amp; Agent Identity Audit
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Live parallel probe of <code className="font-mono">ai semantic-governance-policies</code>, <code className="font-mono">model-armor floorsettings</code> (<code className="font-mono">--data-residency-compliant</code>), and <code className="font-mono">agent-identity auth-providers</code>.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={runGovernanceAudit}
          data-feature-id="SDK596_BTN_GOV_AUDIT"
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
          <span>{running ? 'Auditing...' : 'Run Live Governance Audit'}</span>
        </button>
      </div>

      {audit && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px] font-mono">
          {[
            {
              title: 'AI Semantic Governance Policies',
              data: audit.semanticGovernance,
              metric: `${audit.semanticGovernance?.policies?.length || 0} policy(ies)`,
            },
            {
              title: 'Model Armor Floor Residency',
              data: audit.modelArmorFloor,
              metric: audit.modelArmorFloor?.dataResidencyCompliant
                ? 'Residency Compliant'
                : 'Not Enforced',
            },
            {
              title: 'Agent Identity Auth Providers [GA]',
              data: audit.agentIdentity,
              metric: `${audit.agentIdentity?.providers?.length || 0} provider(s)`,
            },
          ].map((card) => (
            <div
              key={card.title}
              className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold text-zinc-900 dark:text-zinc-100">{card.title}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${
                    card.data?.status === 'OK' || card.data?.status === 'EMPTY_OK'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {card.data?.status || 'UNKNOWN'}
                </span>
              </div>
              <div className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                {card.metric}
              </div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                {card.data?.diagnostic}
              </div>
              {card.data?.enableCommand && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(card.data.enableCommand);
                    onNotify?.(`Copied: ${card.data.enableCommand}`);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <Terminal className="w-3 h-3" />
                  <span>Copy Enable API CLI</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {audit?.modelArmorFloor?.enableResidencyCli && (
        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10px]">
          <code className="truncate">{audit.modelArmorFloor.enableResidencyCli}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(audit.modelArmorFloor.enableResidencyCli);
              onNotify?.('Copied Model Armor --data-residency-compliant CLI.');
            }}
            className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] shrink-0 cursor-pointer"
          >
            Copy
          </button>
        </div>
      )}
    </div>
  );
}

const SDK596_DOMAINS = [
  { id: 'FILESTORE_VOLUME_POOLS', label: 'Filestore Volume Pools [BETA]' },
  { id: 'GKE_TARGET_NODE_VERSION', label: 'GKE Target Node Version [BETA]' },
  { id: 'BQ_EDITION_RESERVATIONS', label: 'BigQuery bq 2.1.43 Edition & Secrets' },
  { id: 'BUILDS_RANKED_SERIES', label: 'Cloud Build Ranked + Dataflow [GA]' },
  { id: 'BIGTABLE_RESTORE_BACKUP_DR', label: 'Bigtable Restore & Backup-DR Labels' },
  { id: 'VPC_NETWORK_ATTACHMENTS', label: 'VPC Attachments & Run Revision Tests' },
];

export function Sdk596InteractiveDomainLab({
  projectId,
  region = 'us-central1',
  onLoadCommand,
  onRunInShell,
  onNotify,
}) {
  const [activeDomain, setActiveDomain] = useState('FILESTORE_VOLUME_POOLS');
  const [running, setRunning] = useState(false);
  const [probe, setProbe] = useState(null);
  const [compLoading, setCompLoading] = useState(false);
  const [compStatus, setCompStatus] = useState(null);

  const checkComponentsDrift = async () => {
    setCompLoading(true);
    try {
      const { data } = await axios.get('/api/sdk/components-status?force=1');
      setCompStatus(data);
    } catch (err) {
      setCompStatus({
        ok: false,
        error: err?.response?.data?.error || err?.message || 'Components check failed',
      });
    } finally {
      setCompLoading(false);
    }
  };

  const runDomainProbe = async (domainId = activeDomain) => {
    if (!projectId) return;
    setActiveDomain(domainId);
    setRunning(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/sdk596/live-probe`,
        { domain: domainId, region }
      );
      setProbe(data);
    } catch (err) {
      setProbe({
        ok: false,
        status: 'ERROR',
        diagnostic: err?.response?.data?.error || err?.message || 'Probe failed',
        items: [],
        synthesizedCommands: [],
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-amber-500 shrink-0" />
          <div>
            <h4 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
              SDK 596.0.1 Live 6-Domain Explorer &amp; Command Synthesizer
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Probe live project resources for the newest 596.0.1 GA/Beta services and synthesize exact project-bound CLI commands.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={compLoading}
            onClick={checkComponentsDrift}
            data-feature-id="SDK596_BTN_COMPONENTS_CHECK"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-3 py-1.5 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${compLoading ? 'animate-spin' : ''}`} />
            <span>{compLoading ? 'Checking...' : 'Check gcloud Components'}</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => runDomainProbe(activeDomain)}
            data-feature-id="SDK596_BTN_DOMAIN_PROBE"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>{running ? 'Probing...' : 'Probe Active Domain'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SDK596_DOMAINS.map((d) => {
          const selected = activeDomain === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => runDomainProbe(d.id)}
              className={`px-2.5 py-1 rounded-md text-[10.5px] font-mono font-bold border transition-colors cursor-pointer ${
                selected
                  ? 'bg-amber-500 text-zinc-950 border-amber-500'
                  : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
              }`}
            >
              {d.label}
            </button>
          );
        })}
      </div>

      {probe && (
        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              [{probe.status}] {probe.diagnostic}
            </span>
            <span className="text-zinc-500">
              {probe.items?.length || 0} item(s) · {probe.durationMs || 0}ms
            </span>
          </div>
          {probe.enableCommand && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-[10.5px]">
              <code className="truncate">{probe.enableCommand}</code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(probe.enableCommand);
                  onNotify?.('Copied enable-API command.');
                }}
                className="px-2 py-0.5 rounded bg-zinc-900 text-white text-[10px] shrink-0 cursor-pointer"
              >
                Copy
              </button>
            </div>
          )}
          {Array.isArray(probe.synthesizedCommands) && probe.synthesizedCommands.length > 0 && (
            <div className="space-y-1.5">
              {probe.synthesizedCommands.map((cmd, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-950 text-emerald-300 text-[10px]"
                >
                  <code className="overflow-x-auto whitespace-pre-wrap">{cmd}</code>
                  <div className="flex items-center gap-1 shrink-0">
                    {typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(cmd)}
                        className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                      >
                        $ Shell
                      </button>
                    )}
                    {typeof onLoadCommand === 'function' && cmd.startsWith('gcloud ') && (
                      <button
                        type="button"
                        onClick={() => onLoadCommand(cmd, activeDomain)}
                        className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-amber-300 text-[10px] cursor-pointer"
                      >
                        Validate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(cmd);
                        onNotify?.('Copied SDK 596.0.1 command.');
                      }}
                      className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {compStatus && (
        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px] font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">
              {compStatus.ok
                ? `gcloud Components: ${compStatus.installedCount} installed · ${compStatus.updatesAvailableCount} update(s) available`
                : compStatus.error}
            </span>
            {compStatus.updatesAvailableCount > 0 && compStatus.updateCommand && (
              <button
                type="button"
                onClick={() =>
                  typeof onRunInShell === 'function'
                    ? onRunInShell(compStatus.updateCommand)
                    : navigator.clipboard?.writeText(compStatus.updateCommand)
                }
                className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold text-[10px] cursor-pointer"
              >
                {typeof onRunInShell === 'function' ? '$ Run Update' : 'Copy Update CLI'}
              </button>
            )}
          </div>
          {Array.isArray(compStatus.keyComponents) && compStatus.keyComponents.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {compStatus.keyComponents.map((c) => (
                <span
                  key={c.id}
                  className={`px-2 py-0.5 rounded border text-[10px] ${
                    /update available/i.test(c.state)
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                      : /installed/i.test(c.state)
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-500'
                  }`}
                >
                  {c.id}: {c.currentVersion !== '-' ? c.currentVersion : c.state}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
