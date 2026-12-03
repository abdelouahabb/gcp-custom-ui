import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Copy,
  Download,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Cpu,
  Layers,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';

const AGENT_SCOPE_SERVERS = [
  { id: 'cloudbilling', label: 'Billing' },
  { id: 'storage', label: 'Storage' },
  { id: 'bigquery', label: 'BigQuery' },
  { id: 'logging', label: 'Logging' },
  { id: 'cloudquotas', label: 'Quotas' },
  { id: 'compute', label: 'Compute' },
  { id: 'run', label: 'Cloud Run' },
  { id: 'monitoring', label: 'Monitoring' },
];

function fmtDur(ms) {
  const n = Number(ms || 0);
  if (n >= 1000) return `${(n / 1000).toFixed(1)}s`;
  return `${n}ms`;
}

function fmtTok(n) {
  const v = Number(n || 0);
  if (v >= 1000) return `${(v / 1000).toFixed(1)}k tok`;
  return v > 0 ? `${v} tok` : '';
}

function buildRunMermaidCode(runObj, fallbackModel, projectId) {
  const turns = runObj?.reactTurns || [];
  if (turns.length === 0) return '';
  const safe = (str) => String(str || '').replace(/["\r\n[\]()]/g, ' ').trim();
  const modelShort = safe(runObj?.resolvedModelId || fallbackModel || 'Gemini 4');
  const totalWallMs = Number(runObj?.totalWallTimeMs || 0);
  const totalMcpWallMs = turns.reduce(
    (sum, t) =>
      sum +
      (Number(t.mcpParallelWallMs || 0) ||
        Math.max(0, ...(t.toolCalls || []).map((c) => Number(c.latencyMs || 0)))),
    0
  );
  const mcpPct = totalWallMs > 0 ? Math.min(100, Math.round((totalMcpWallMs / totalWallMs) * 100)) : 0;
  const llmPct = Math.max(0, 100 - mcpPct);
  const safeToolsCount = (runObj?.discoveredCatalog || []).reduce(
    (sum, s) => sum + Number(s.readOnlyToolsCount || 0),
    0
  );

  const lines = ['flowchart LR'];
  lines.push(`  subgraph Stage0["1. Request & Live MCP Discovery"]`);
  lines.push(`    USER["Architect Prompt: ${safe(projectId)}"]`);
  if (safeToolsCount > 0) {
    lines.push(`    DISC["Live tools/list: ${safeToolsCount} Safe Read-Only Tools"]`);
  }
  lines.push('  end');

  let prevNodes = [safeToolsCount > 0 ? 'DISC' : 'USER'];
  if (safeToolsCount > 0) {
    lines.push('  USER -->|Scoped Servers| DISC');
  }

  let stageNum = 2;
  turns.forEach((t, tIdx) => {
    const calls = t.toolCalls || [];
    const llmStr = t.llmLatencyMs ? fmtDur(t.llmLatencyMs) : '';
    const tokStr = t.tokenUsage?.totalTokens ? fmtTok(t.tokenUsage.totalTokens) : '';
    const turnMeta = [llmStr, tokStr].filter(Boolean).join(' · ');
    const turnNode = `T${tIdx + 1}`;

    if (calls.length > 0) {
      const mcpWall =
        Number(t.mcpParallelWallMs || 0) ||
        Math.max(0, ...calls.map((c) => Number(c.latencyMs || 0)));
      lines.push(
        `  subgraph TurnPlan_${tIdx + 1}["${stageNum}. Gemini Turn ${t.turnNumber} Planning${turnMeta ? ` · ${turnMeta}` : ''}"]`
      );
      lines.push(
        `    ${turnNode}["${modelShort}: Chose ${calls.length} Parallel MCP Tool${calls.length === 1 ? '' : 's'}"]`
      );
      lines.push('  end');
      stageNum++;

      prevNodes.forEach((pn) => {
        lines.push(`  ${pn} -->|${tIdx === 0 ? 'Advertised Schemas' : 'Live Ground Truth'}| ${turnNode}`);
      });

      lines.push(
        `  subgraph TurnMcp_${tIdx + 1}["${stageNum}. Live Google Cloud MCP Calls · Parallel ${fmtDur(mcpWall)}"]`
      );
      const nextPrev = [];
      calls.forEach((tc, cIdx) => {
        const callNode = `C${tIdx + 1}_${cIdx + 1}`;
        const statusTxt = tc.ok ? 'OK' : `HTTP ${tc.httpStatus || 500}`;
        lines.push(
          `    ${callNode}["${safe(tc.serverId)}: ${safe(tc.toolName)} · ${fmtDur(tc.latencyMs)} ${statusTxt}"]`
        );
        nextPrev.push(callNode);
      });
      lines.push('  end');
      stageNum++;

      nextPrev.forEach((cn) => {
        lines.push(`  ${turnNode} -->|JSON-RPC tools/call| ${cn}`);
      });
      prevNodes = nextPrev;
    } else {
      lines.push(
        `  subgraph FinalSynth["${stageNum}. Grounded Executive Synthesis${turnMeta ? ` · ${turnMeta}` : ''}"]`
      );
      lines.push(
        `    ${turnNode}["${modelShort} Report · Total ${fmtDur(totalWallMs)} · MCP ${mcpPct}% vs LLM ${llmPct}%"]`
      );
      lines.push('  end');
      stageNum++;

      prevNodes.forEach((pn) => {
        lines.push(`  ${pn} -->|Live Ground Truth| ${turnNode}`);
      });
      prevNodes = [turnNode];
    }
  });

  // If last turn was CALL_TOOLS without a separate FINAL_ANSWER turn, attach final report node
  const lastTurn = turns[turns.length - 1];
  if (lastTurn && lastTurn.action !== 'FINAL_ANSWER') {
    lines.push(`  subgraph FinalReport["${stageNum}. Grounded Executive Report"]`);
    lines.push(
      `    REPORT["${modelShort} Report · Total ${fmtDur(totalWallMs)} · MCP ${mcpPct}% vs LLM ${llmPct}%"]`
    );
    lines.push('  end');
    prevNodes.forEach((pn) => {
      lines.push(`  ${pn} -->|Live Ground Truth| REPORT`);
    });
  }

  return lines.join('\n');
}

function buildRunMarkdownDossier(runObj, projectId, fallbackModel, indexLabel = null) {
  const headerTitle = indexLabel
    ? `## Run ${indexLabel}: ${String(runObj.prompt || 'MCP Review').slice(0, 90)}`
    : `# CloudPulse 2026 — Gemini 4 + Google Cloud Remote MCP Dossier (${projectId})`;
  const lines = [
    headerTitle,
    '',
    `- **Project:** \`${runObj.projectId || projectId}\``,
    `- **Timestamp:** \`${runObj.ranAt || new Date().toISOString()}\``,
    `- **Model / Engine:** \`${runObj.resolvedModelId || runObj.modelUsed || fallbackModel}\` (${runObj.executionMode || 'LIVE'})`,
    `- **Mode:** \`${runObj.mode || 'REACT_AUTONOMOUS'}\``,
    `- **Total Latency:** \`${runObj.totalWallTimeMs || 0}ms\``,
    runObj.tokenUsage?.totalTokens
      ? `- **Token Usage:** \`${runObj.tokenUsage.promptTokens} in + ${runObj.tokenUsage.outputTokens} out = ${runObj.tokenUsage.totalTokens} total\``
      : null,
    '',
    '### Prompt',
    `> ${String(runObj.prompt || '').replace(/\n/g, '\n> ')}`,
    '',
  ].filter((l) => l !== null);

  const mermaid = buildRunMermaidCode(runObj, fallbackModel, projectId);
  if (mermaid) {
    lines.push('### Live MCP Execution Call Graph', '', '```mermaid', mermaid, '```', '');
  }

  const turns = runObj.reactTurns || [];
  if (turns.length > 0) {
    lines.push('### ReAct Reasoning & Live JSON-RPC 2.0 MCP Tool Calls', '');
    turns.forEach((t) => {
      lines.push(`#### Turn ${t.turnNumber} (\`${t.action}\`)`);
      if (t.thought) lines.push(`- **Thought:** ${t.thought}`);
      const calls = t.toolCalls || [];
      if (calls.length > 0) {
        lines.push('', '| MCP Server | Tool | Status | Latency | Arguments |', '| :--- | :--- | :--- | :--- | :--- |');
        calls.forEach((tc) => {
          const argsStr = JSON.stringify(tc.arguments || {}).replace(/\|/g, '\\|');
          lines.push(
            `| \`${tc.serverId}\` | \`${tc.toolName}\` | ${tc.ok ? 'OK' : `HTTP ${tc.httpStatus || 500}`} | ${tc.latencyMs || 0}ms | \`${argsStr}\` |`
          );
        });
      }
      lines.push('');
    });
  }

  lines.push('### Gemini 4 Grounded Executive Report', '');
  if (runObj.isLiveLlm && runObj.synthesis) {
    lines.push(runObj.synthesis);
  } else {
    lines.push('_Live Gemini inference did not complete for this run (Zero Synthetic Fallback Policy)._');
    (runObj.diagnostics || []).forEach((d) => lines.push(`- ${d}`));
  }
  lines.push('');
  return lines.join('\n');
}

/**
 * Upgraded UX/UI for Section 3: Gemini 4 Live MCP Review & Tool-Calling Architect
 * Supports:
 *  - Mode 1: Autonomous Multi-Turn ReAct Loop (live tools/list -> Gemini 4 picks & chains tools/call hops)
 *  - Mode 2: Fast 5-Server Snapshot (parallel 1-shot grounding)
 *  - Multi-Run Session History + Full Markdown Dossier Export (single run or all runs combined)
 */
export default function McpGeminiArchitectPanel({
  projectId,
  agentModel,
  setAgentModel,
  selectSharedModel,
  sharedGeminiModels,
  agentPreferredProvider,
  setAgentPreferredProvider,
  agentMode,
  setAgentMode,
  agentMaxTurns = 2,
  setAgentMaxTurns,
  agentSelectedServers,
  onToggleAgentServer,
  onSetAgentServerScope,
  onSelectAgentPreset,
  agentPromptIsCustom,
  onSyncPromptToScope,
  agentPrompt,
  setAgentPrompt,
  reviewPresetPrompts,
  runningAgent,
  agentElapsedSec,
  liveStreamEvents = [],
  onRunAgentChat,
  onCancelAgentChat,
  agentResult,
  agentHistory = [],
  onSelectHistoryRun,
  onClearHistory,
  onCopy,
  notify,
  McpFormattedMarkdown,
}) {
  const [resultTab, setResultTab] = useState('REPORT'); // 'REPORT' | 'REACT_TRACE' | 'SCHEMA_CONTEXT'
  const [expandedHopKey, setExpandedHopKey] = useState(null);

  const reactMermaidCode = useMemo(
    () => buildRunMermaidCode(agentResult, agentModel, projectId),
    [agentResult, agentModel, projectId]
  );

  const triggerMarkdownDownload = (mdText, filename, toastMsg) => {
    const blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify?.(toastMsg);
  };

  const handleDownloadCurrentMarkdown = () => {
    if (!agentResult) return;
    const md = buildRunMarkdownDossier(agentResult, projectId, agentModel);
    triggerMarkdownDownload(
      md,
      `cloudpulse-mcp-architect-${projectId}-${Date.now()}.md`,
      'Downloaded full MCP Architect dossier (.md) with Mermaid graph & live tool evidence.'
    );
  };

  const handleDownloadAllSessionMarkdown = () => {
    if (agentHistory.length === 0) return;
    const chronological = [...agentHistory].reverse();
    const toc = chronological
      .map(
        (r, i) =>
          `${i + 1}. **${String(r.prompt || 'MCP Review').slice(0, 85)}** (\`${r.resolvedModelId || r.modelUsed || agentModel}\` · ${(r.mcpTraces || []).length} MCP calls · ${r.totalWallTimeMs || 0}ms)`
      )
      .join('\n');
    const body = chronological
      .map((r, i) => buildRunMarkdownDossier(r, projectId, agentModel, i + 1))
      .join('\n---\n\n');
    const fullDoc = [
      `# CloudPulse 2026 — Multi-Run Gemini 4 + Google Cloud Remote MCP Session Dossier`,
      '',
      `- **Project:** \`${projectId}\``,
      `- **Exported At:** \`${new Date().toISOString()}\``,
      `- **Total Runs Included:** \`${chronological.length}\``,
      '',
      '## Table of Contents',
      toc,
      '',
      '---',
      '',
      body,
    ].join('\n');
    triggerMarkdownDownload(
      fullDoc,
      `cloudpulse-mcp-session-dossier-${projectId}-${chronological.length}runs.md`,
      `Exported all ${chronological.length} Gemini 4 + MCP runs into 1 combined Markdown dossier (.md).`
    );
  };

  const reactTurns = agentResult?.reactTurns || [];
  const totalToolHops = (agentResult?.mcpTraces || []).length;
  const discoveredCatalog = agentResult?.discoveredCatalog || [];

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] overflow-hidden shadow-sm">
      {/* Unified Header Bar */}
      <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-[10px] font-mono font-extrabold">
              <Cpu className="w-3 h-3" />
              <span>GEMINI 4 + REMOTE MCP ARCHITECT</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold">
              <ShieldCheck className="w-3 h-3" />
              <span>READ-ONLY ENFORCED · ZERO SYNTHETIC FALLBACK</span>
            </span>
          </div>
          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
            Gemini 4 Live MCP Review &amp; Autonomous Tool-Calling Architect
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {agentMode === 'REACT_AUTONOMOUS'
              ? 'Feeds live tools/list schemas into Gemini 4 so the model dynamically chooses, executes, and chains read-only JSON-RPC 2.0 tools/call hops across Google Cloud MCP servers.'
              : 'Executes a fast 1-shot parallel sweep across 5 official Google Cloud Remote MCP servers and synthesizes a grounded architect brief.'}
          </p>
        </div>

        {/* Clean Execution Mode Switcher (Engine & Active Model live in the unified enclave bar below) */}
        <div
          className="inline-flex rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-0.5 text-[11px] font-mono font-bold self-start"
          data-action-toolbar="true"
        >
          <button
            type="button"
            data-feature-id="MCP_AGENT_MODE_REACT"
            onClick={() => setAgentMode('REACT_AUTONOMOUS')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
              agentMode === 'REACT_AUTONOMOUS'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Autonomous ReAct Loop</span>
          </button>
          <button
            type="button"
            data-feature-id="MCP_AGENT_MODE_FAST"
            onClick={() => setAgentMode('PARALLEL_FAST')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
              agentMode === 'PARALLEL_FAST'
                ? 'bg-amber-500 text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Fast 5-Server Snapshot</span>
          </button>
        </div>
      </div>

      {/* Main Composer Body */}
      <div className="p-5 space-y-4">
        <ZeroSniffingWebCryptoEnclaveBar
          projectId={projectId}
          selectedModel={agentModel}
          onChangeModel={setAgentModel}
          preferredProvider={agentPreferredProvider}
          onChangePreferredProvider={setAgentPreferredProvider}
          onShowToast={notify}
          compact
        />

        {/* MCP Server Scope Selector (ReAct Mode) — Checkbox Cards synced live with Gemini Prompt */}
        {agentMode === 'REACT_AUTONOMOUS' && (
          <div
            data-feature-id="MCP_AGENT_SCOPE_GRID"
            className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-zinc-800 dark:text-zinc-200">
                  MCP Tool Discovery Scope ({agentSelectedServers.length}/6 servers)
                </span>
                <span className="text-[10px] text-zinc-500">
                  {agentPromptIsCustom
                    ? 'Custom prompt active'
                    : 'Prompt auto-syncs to selected servers'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
                {agentPromptIsCustom && agentSelectedServers.length > 0 && (
                  <button
                    type="button"
                    onClick={onSyncPromptToScope}
                    className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold text-[10.5px] hover:bg-amber-500/20 cursor-pointer"
                  >
                    Sync Prompt to Selected MCPs
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onSetAgentServerScope?.([
                      'cloudbilling',
                      'storage',
                      'bigquery',
                      'logging',
                      'cloudquotas',
                    ])
                  }
                  className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 font-bold text-[10.5px] hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Default (5)
                </button>
                <button
                  type="button"
                  onClick={() => onSetAgentServerScope?.([])}
                  className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-red-600 dark:text-red-400 font-bold text-[10.5px] hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-action-toolbar="true">
              {AGENT_SCOPE_SERVERS.map((srv) => {
                const active = agentSelectedServers.includes(srv.id);
                const disabled = !active && agentSelectedServers.length >= 6;
                return (
                  <label
                    key={srv.id}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-mono transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-500/10 text-zinc-900 dark:text-zinc-100 cursor-pointer'
                        : disabled
                          ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-100/60 dark:bg-zinc-950/40 text-zinc-400 cursor-not-allowed opacity-60'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      disabled={disabled}
                      onChange={() => onToggleAgentServer(srv.id)}
                      className="rounded border-zinc-400 accent-amber-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-extrabold truncate leading-tight">{srv.label}</div>
                      <div className="text-[10px] text-zinc-500 truncate">{srv.id}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact Preset Prompt Chips (Auto-syncs both MCP Scope + Prompt) */}
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-mono font-bold uppercase text-zinc-500">
            Quick Architect Briefs (Auto-selects matching MCP servers)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2" data-action-toolbar="true">
            {reviewPresetPrompts.map((preset) => {
              const isSelected = agentPrompt === preset.prompt;
              return (
                <button
                  key={preset.label}
                  type="button"
                  data-feature-id={preset.id}
                  onClick={() =>
                    onSelectAgentPreset ? onSelectAgentPreset(preset) : setAgentPrompt(preset.prompt)
                  }
                  className={`inline-flex items-center gap-2 px-3 py-2 min-h-[38px] rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors text-left ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                      : 'bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-900 dark:hover:bg-zinc-800 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Prompt Input & Action Bar */}
        <form onSubmit={onRunAgentChat} className="space-y-2.5">
          <textarea
            rows={3}
            value={agentPrompt}
            onChange={(e) => setAgentPrompt(e.target.value)}
            placeholder={
              agentMode === 'REACT_AUTONOMOUS' && agentSelectedServers.length === 0
                ? 'Select at least 1 MCP server above to scope your Gemini 4 review...'
                : 'Ask Gemini 4 to investigate your selected Google Cloud Remote MCP servers...'
            }
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
          <div className="flex flex-wrap items-center justify-between gap-2" data-action-toolbar="true">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                data-feature-id="MCP_EXECUTE_GROUNDED_REVIEW"
                disabled={
                  runningAgent ||
                  !agentPrompt.trim() ||
                  (agentMode === 'REACT_AUTONOMOUS' && agentSelectedServers.length === 0)
                }
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white px-4 py-2 text-xs font-mono font-extrabold cursor-pointer transition-colors shadow-sm"
              >
                {runningAgent ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {runningAgent
                    ? `Running ${agentMode === 'REACT_AUTONOMOUS' ? 'ReAct Loop' : 'Snapshot'} (${agentModel}) · ${agentElapsedSec}s`
                    : agentMode === 'REACT_AUTONOMOUS' && agentSelectedServers.length === 0
                      ? 'Select at least 1 MCP server above'
                      : agentMode === 'REACT_AUTONOMOUS'
                        ? `Run Autonomous ReAct Architect (${agentSelectedServers.length} MCPs · ${agentModel})`
                        : `Run Fast 5-Server Review (${agentModel})`}
                </span>
              </button>
              {agentMode === 'REACT_AUTONOMOUS' && setAgentMaxTurns && (
                <select
                  aria-label="ReAct Loop Reasoning Depth"
                  data-feature-id="MCP_AGENT_DEPTH_SELECT"
                  value={agentMaxTurns}
                  onChange={(e) => setAgentMaxTurns(Number(e.target.value))}
                  disabled={runningAgent}
                  className="px-2.5 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer disabled:opacity-50"
                >
                  <option value={2}>Depth: 2 Turns · Fast (~15s · 1 tool round → Report)</option>
                  <option value={3}>Depth: 3 Turns · Deep (~30s · 2-hop drill-down → Report)</option>
                </select>
              )}
              {runningAgent && (
                <button
                  type="button"
                  onClick={onCancelAgentChat}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 px-3 py-2 text-xs font-mono font-bold cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
            <span className="text-[10.5px] font-mono text-zinc-500">
              Target Project: <strong className="text-zinc-800 dark:text-zinc-200">{projectId}</strong>
            </span>
          </div>
        </form>

        {/* Live Real-Time SSE Streaming Flight-Card */}
        {runningAgent && (
          <div className="p-4 rounded-xl border border-blue-500/35 bg-blue-500/5 space-y-3 text-xs font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-extrabold text-blue-700 dark:text-blue-300">
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  {liveStreamEvents.length > 0
                    ? liveStreamEvents[liveStreamEvents.length - 1]?.label ||
                      `Streaming live MCP ReAct execution (${agentModel})…`
                    : agentMode === 'REACT_AUTONOMOUS'
                      ? 'Connecting live SSE stream · Discovering tools/list schemas…'
                      : 'Connecting live SSE stream · Calling 5 Official MCP Servers…'}
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[11px] font-bold tabular-nums">
                LIVE SSE · {agentElapsedSec}s
              </span>
            </div>

            {liveStreamEvents.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {liveStreamEvents.map((ev, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 text-[11px]"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold shrink-0 ${
                          ev.tone === 'ok'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : ev.tone === 'warn'
                              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {ev.badge}
                      </span>
                      <span className="text-zinc-800 dark:text-zinc-200 break-words">
                        {ev.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                      +{ev.tsMs || 0}ms
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {(agentMode === 'REACT_AUTONOMOUS'
                  ? agentSelectedServers
                  : ['cloudbilling', 'storage', 'bigquery', 'logging', 'cloudquotas']
                ).map((srv) => (
                  <span
                    key={srv}
                    className="px-2 py-0.5 rounded-full border font-bold bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700"
                  >
                    ⋯ {srv}.googleapis.com/mcp
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Session Run History Bar + 1-Click Combined Markdown Dossier Export */}
        {agentHistory.length > 0 && (
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2 text-xs font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-zinc-700 dark:text-zinc-300">
                Session Run History ({agentHistory.length} run{agentHistory.length === 1 ? '' : 's'})
              </span>
              <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
                <button
                  type="button"
                  data-feature-id="MCP_EXPORT_SESSION_MD_BTN"
                  onClick={handleDownloadAllSessionMarkdown}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export All {agentHistory.length} Run{agentHistory.length === 1 ? '' : 's'} (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:text-red-500 text-[10.5px] font-bold cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {agentHistory.map((run, idx) => {
                const isSelected = agentResult?.runId === run.runId;
                return (
                  <button
                    key={run.runId || idx}
                    type="button"
                    onClick={() => onSelectHistoryRun?.(run)}
                    className={`px-2.5 py-1 rounded-md border text-[10.5px] font-bold cursor-pointer truncate max-w-[260px] transition-colors ${
                      isSelected
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : 'bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700 hover:border-amber-500/50'
                    }`}
                    title={run.prompt}
                  >
                    #{agentHistory.length - idx} · {String(run.prompt || 'Review').slice(0, 34)}…
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Upgraded Tabbed Result Workspace */}
        {agentResult && (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-zinc-50/60 dark:bg-zinc-950/60">
            {/* Telemetry & Result View Tabs */}
            <div className="px-3.5 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
                {[
                  { id: 'REPORT', label: 'Executive Report' },
                  {
                    id: 'REACT_TRACE',
                    label: `ReAct Reasoning & Tool Hops (${reactTurns.length} turn${reactTurns.length === 1 ? '' : 's'} · ${totalToolHops} calls)`,
                  },
                  ...(discoveredCatalog.length > 0
                    ? [
                        {
                          id: 'SCHEMA_CONTEXT',
                          label: `Advertised Schema Context (${discoveredCatalog.reduce((s, c) => s + (c.readOnlyToolsCount || 0), 0)} tools)`,
                        },
                      ]
                    : []),
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setResultTab(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                      resultTab === tab.id
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
                <span
                  className={`px-2 py-0.5 rounded-full font-extrabold border ${
                    agentResult.isLiveLlm
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40'
                  }`}
                >
                  {agentResult.isLiveLlm ? `LIVE ${agentResult.modelUsed}` : 'LLM NOT REACHED'}
                </span>
                {agentResult.tokenUsage?.totalTokens > 0 && (
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 font-bold tabular-nums">
                    {agentResult.tokenUsage.promptTokens} in + {agentResult.tokenUsage.outputTokens} out
                  </span>
                )}
                <span className="text-zinc-500 tabular-nums">{agentResult.totalWallTimeMs}ms</span>
                <button
                  type="button"
                  data-feature-id="MCP_EXPORT_RUN_MD_BTN"
                  onClick={handleDownloadCurrentMarkdown}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-extrabold cursor-pointer"
                  title="Download full Markdown dossier (prompt + Mermaid graph + live MCP tool evidence + Gemini 4 report)"
                >
                  <Download className="w-3 h-3" />
                  <span>Export Dossier .md</span>
                </button>
                {agentResult.synthesis && (
                  <button
                    type="button"
                    onClick={() => onCopy(buildRunMarkdownDossier(agentResult, projectId, agentModel), 'Full MCP Architect Markdown Dossier')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy .md</span>
                  </button>
                )}
              </div>
            </div>

            {/* Tab 1: Executive Report */}
            {resultTab === 'REPORT' && (
              <div className="p-4 space-y-3">
                {reactMermaidCode && (
                  <MermaidArchitectureDiagram
                    code={reactMermaidCode}
                    title={`Live MCP ReAct Call-Flow Graph (${reactTurns.length} turn${reactTurns.length === 1 ? '' : 's'} · ${totalToolHops} tool calls)`}
                    defaultExpanded={false}
                  />
                )}
                {agentResult.isLiveLlm && agentResult.synthesis ? (
                  <div className="max-h-[540px] overflow-y-auto pr-1">
                    <McpFormattedMarkdown content={agentResult.synthesis} onCopy={onCopy} />
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs font-mono">
                    <div className="font-extrabold text-rose-600 dark:text-rose-300">
                      Live Gemini Inference Did Not Complete (Zero Synthetic Fallback Policy)
                    </div>
                    {(agentResult.diagnostics || []).map((diag, idx) => (
                      <div key={idx} className="text-zinc-700 dark:text-zinc-300">
                        • {diag}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: ReAct Reasoning & Live Tool Hops */}
            {resultTab === 'REACT_TRACE' && (
              <div className="p-4 space-y-3 max-h-[580px] overflow-y-auto">
                {reactMermaidCode && (
                  <MermaidArchitectureDiagram
                    code={reactMermaidCode}
                    title={`Live MCP ReAct Call-Flow Graph (${reactTurns.length} turn${reactTurns.length === 1 ? '' : 's'} · ${totalToolHops} tool calls)`}
                    defaultExpanded={false}
                  />
                )}
                {reactTurns.map((turn) => (
                  <div
                    key={turn.turnNumber}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold">
                          TURN {turn.turnNumber}
                        </span>
                        <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                          {turn.action === 'FINAL_ANSWER'
                            ? 'Final Grounded Synthesis'
                            : `Dynamic MCP Tool Execution (${(turn.toolCalls || []).length} call${(turn.toolCalls || []).length === 1 ? '' : 's'})`}
                        </span>
                      </div>
                    </div>

                    {turn.thought && (
                      <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300">
                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400 mr-1.5">
                          Gemini Thought:
                        </span>
                        {turn.thought}
                      </div>
                    )}

                    {(turn.toolCalls || []).length > 0 && (
                      <div className="space-y-2">
                        {turn.toolCalls.map((tc, idx) => {
                          const hopKey = `${turn.turnNumber}-${idx}-${tc.serverId}-${tc.toolName}`;
                          const isOpen = expandedHopKey === hopKey;
                          return (
                            <div
                              key={hopKey}
                              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/80 overflow-hidden"
                            >
                              <div
                                onClick={() => setExpandedHopKey(isOpen ? null : hopKey)}
                                className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-900 font-mono text-[11px]"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {isOpen ? (
                                    <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                  )}
                                  <Terminal className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                  <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                                    {tc.serverId} &rarr; {tc.toolName}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {tc.ok ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                  ) : (
                                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                                  )}
                                  <span className="text-zinc-500 tabular-nums">
                                    HTTP {tc.httpStatus || 200} · {tc.latencyMs}ms
                                  </span>
                                </div>
                              </div>
                              {isOpen && (
                                <div className="p-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-950 grid grid-cols-1 lg:grid-cols-2 gap-2 text-[10.5px] font-mono">
                                  <pre className="p-2 rounded bg-zinc-900 text-amber-200 border border-zinc-800 overflow-x-auto max-h-52 whitespace-pre-wrap">
                                    {JSON.stringify(
                                      tc.wireRequest || {
                                        method: 'tools/call',
                                        params: { name: tc.toolName, arguments: tc.arguments },
                                      },
                                      null,
                                      2
                                    )}
                                  </pre>
                                  <pre className="p-2 rounded bg-zinc-900 text-emerald-200 border border-zinc-800 overflow-x-auto max-h-52 whitespace-pre-wrap">
                                    {JSON.stringify(tc.rawJsonRpc || tc.parsedOutput || tc.output, null, 2)}
                                  </pre>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Tab 3: Advertised Schema Context */}
            {resultTab === 'SCHEMA_CONTEXT' && (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto">
                {discoveredCatalog.map((srv) => (
                  <div
                    key={srv.serverId}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 space-y-2 font-mono"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                        {srv.serverName} ({srv.serverId})
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        {srv.readOnlyToolsCount} safe · {srv.filteredOutDestructive} blocked
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(srv.tools || []).map((t) => (
                        <span
                          key={t.name}
                          className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] text-zinc-700 dark:text-zinc-300"
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
