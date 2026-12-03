import React, { useState } from 'react';
import axios from 'axios';
import {
  ShieldCheck,
  ShieldAlert,
  Play,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

/**
 * Live AI Agent Blast-Radius & IAM Permission Matrix
 * Tests either the Current OAuth2 Caller (live testIamPermissions) or a Service Account
 * (live Project IAM Policy + Role Expansion) against all advertised MCP tools.
 */
export default function McpAgentIamBlastRadius({ projectId, notify }) {
  const [principalMode, setPrincipalMode] = useState('CURRENT_USER'); // 'CURRENT_USER' | 'AGENT_SA' | 'CUSTOM'
  const [customSaEmail, setCustomSaEmail] = useState('');
  const [running, setRunning] = useState(false);
  const [matrixData, setMatrixData] = useState(null);

  const resolvedPrincipal =
    principalMode === 'CURRENT_USER'
      ? 'CURRENT_USER'
      : principalMode === 'AGENT_SA'
        ? `mcp-agent-readonly@${projectId}.iam.gserviceaccount.com`
        : customSaEmail.trim();

  const handleRunAudit = async () => {
    if (!projectId) return;
    if (principalMode === 'CUSTOM' && !customSaEmail.trim()) {
      notify?.('Enter a Service Account email to audit.');
      return;
    }
    setRunning(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/agent-iam-matrix`,
        {
          principal: resolvedPrincipal,
          serverIds: ['bigquery', 'storage', 'compute', 'run', 'logging', 'cloudbilling'],
        }
      );
      setMatrixData(res.data);
      notify?.(
        `AI Agent IAM Blast-Radius audited (${res.data?.summary?.totalTools || 0} MCP tools · Least-Privilege Score: ${res.data?.summary?.leastPrivilegeScore ?? 100}%).`
      );
    } catch (err) {
      notify?.(`IAM Blast-Radius audit failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setRunning(false);
    }
  };

  const summary = matrixData?.summary;

  return (
    <div
      id="mcp-agent-iam-blast-radius"
      className="scroll-mt-24 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ZERO-TRUST AI AGENT IAM SIMULATION · LIVE testIamPermissions</span>
          </div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
            AI Agent MCP Blast-Radius &amp; Least-Privilege Matrix
          </h3>
          <p className="text-xs text-zinc-500">
            Proves live against Google Cloud IAM which advertised MCP tools an AI agent identity can execute vs which destructive tools GCP IAM blocks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
          <select
            aria-label="Choose AI Agent Principal to Audit"
            value={principalMode}
            onChange={(e) => setPrincipalMode(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer"
          >
            <option value="CURRENT_USER">Principal: Current OAuth2 Caller (testIamPermissions)</option>
            <option value="AGENT_SA">Principal: mcp-agent-readonly@{projectId}.iam.gserviceaccount.com</option>
            <option value="CUSTOM">Principal: Custom Service Account Email…</option>
          </select>

          <button
            type="button"
            data-feature-id="MCP_RUN_IAM_BLAST_RADIUS_BTN"
            disabled={running}
            onClick={handleRunAudit}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-55"
          >
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{running ? 'Auditing Live IAM…' : 'Audit Agent Blast Radius'}</span>
          </button>
        </div>
      </div>

      {principalMode === 'CUSTOM' && (
        <input
          type="email"
          value={customSaEmail}
          onChange={(e) => setCustomSaEmail(e.target.value)}
          placeholder={`my-agent-sa@${projectId}.iam.gserviceaccount.com`}
          className="w-full px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-zinc-100"
        />
      )}

      {matrixData && summary && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
            {[
              {
                label: 'Least-Privilege Score',
                value: `${summary.leastPrivilegeScore}%`,
                tone:
                  summary.leastPrivilegeScore >= 80
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400',
              },
              { label: 'MCP Tools Audited', value: summary.totalTools, tone: 'text-zinc-900 dark:text-zinc-100' },
              { label: 'Safe Read-Only Allowed', value: summary.allowedReadOnly, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Destructive Blocked', value: summary.blockedDestructive, tone: 'text-blue-600 dark:text-blue-400' },
              {
                label: 'Over-Privileged Destructive',
                value: summary.overprivilegedDestructive,
                tone: summary.overprivilegedDestructive > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400',
              },
            ].map((k) => (
              <div
                key={k.label}
                className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70"
              >
                <div className="text-[10px] text-zinc-500 truncate">{k.label}</div>
                <div className={`text-sm font-extrabold mt-0.5 ${k.tone}`}>{k.value}</div>
              </div>
            ))}
          </div>

          <div className="text-[11px] font-mono text-zinc-500 flex flex-wrap items-center justify-between gap-2">
            <span>
              Principal: <strong className="text-zinc-900 dark:text-zinc-100">{matrixData.principal}</strong> ({matrixData.evaluationMethod})
            </span>
            <span>Audited in {matrixData.wallTimeMs}ms</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(matrixData.servers || []).map((srv) => (
              <div
                key={srv.serverId}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-2 font-mono"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    {srv.serverName}
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    {srv.allowedCount}/{srv.totalTools} allowed
                  </span>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto pr-1 text-[10.5px]">
                  {(srv.tools || []).map((t) => (
                    <div
                      key={t.name}
                      className="px-2 py-1 rounded bg-white dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-1.5"
                      title={`Required IAM permission: ${t.requiredPermission}`}
                    >
                      <span className="truncate text-zinc-800 dark:text-zinc-200">{t.name}</span>
                      {t.verdict === 'OVERPRIVILEGED_RISK' ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400 text-[9px] font-extrabold shrink-0">
                          <ShieldAlert className="w-2.5 h-2.5" />
                          <span>RISK</span>
                        </span>
                      ) : t.verdict === 'SAFE_BLOCKED' ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[9px] font-extrabold shrink-0">
                          <ShieldCheck className="w-2.5 h-2.5" />
                          <span>BLOCKED</span>
                        </span>
                      ) : t.verdict === 'ALLOWED' ? (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold shrink-0">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>ALLOW</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-500 text-[9px] font-bold shrink-0">
                          <XCircle className="w-2.5 h-2.5" />
                          <span>DENY</span>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
