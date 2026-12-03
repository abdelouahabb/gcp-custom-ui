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

/**
 * Upgraded UX/UI for Section 3: Gemini 4 Live MCP Review & Tool-Calling Architect
 * Supports:
 *  - Mode 1: Autonomous Multi-Turn ReAct Loop (live tools/list -> Gemini 4 picks & chains tools/call hops)
 *  - Mode 2: Fast 5-Server Snapshot (parallel 1-shot grounding)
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
  agentSelectedServers,
  onToggleAgentServer,
  agentPrompt,
  setAgentPrompt,
  reviewPresetPrompts,
  runningAgent,
  agentElapsedSec,
  liveStreamEvents = [],
  onRunAgentChat,
  onCancelAgentChat,
  agentResult,
  onCopy,
  notify,
  McpFormattedMarkdown,
}) {
  const [resultTab, setResultTab] = useState('REPORT'); // 'REPORT' | 'REACT_TRACE' | 'SCHEMA_CONTEXT'
  const [expandedHopKey, setExpandedHopKey] = useState(null);

  const reactMermaidCode = useMemo(() => {
    const turns = agentResult?.reactTurns || [];
    if (turns.length === 0) return '';
    const lines = ['flowchart LR'];
    const safeLabel = (str) => String(str || '').replace(/["\r\n[\]()]/g, ' ').trim();
    lines.push(`  USER["Architect Prompt (${safeLabel(projectId)})"]`);
    let prevNode = 'USER';
    turns.forEach((t, tIdx) => {
      const turnNode = `T${tIdx + 1}`;
      const modelShort = safeLabel(agentResult?.resolvedModelId || agentModel || 'Gemini 4');
      lines.push(`  ${turnNode}["Turn ${t.turnNumber}: ${modelShort} (${safeLabel(t.action)})"]`);
      lines.push(`  ${prevNode} --> ${turnNode}`);
      const calls = t.toolCalls || [];
      if (calls.length > 0) {
        const mergeNode = `OBS${tIdx + 1}`;
        lines.push(`  ${mergeNode}["Live MCP Observations T${t.turnNumber}"]`);
        calls.forEach((tc, cIdx) => {
          const callNode = `C${tIdx + 1}_${cIdx + 1}`;
          const statusTxt = tc.ok ? 'OK' : `HTTP ${tc.httpStatus || 500}`;
          lines.push(
            `  ${callNode}["${safeLabel(tc.serverId)}: ${safeLabel(tc.toolName)} ${tc.latencyMs || 0}ms ${statusTxt}"]`
          );
          lines.push(`  ${turnNode} --> ${callNode}`);
          lines.push(`  ${callNode} --> ${mergeNode}`);
        });
        prevNode = mergeNode;
      } else {
        prevNode = turnNode;
      }
    });
    lines.push(`  REPORT["Grounded Executive Report (${agentResult?.totalWallTimeMs || 0}ms)"]`);
    lines.push(`  ${prevNode} --> REPORT`);
    return lines.join('\n');
  }, [agentResult, agentModel, projectId]);

  const handleDownloadMarkdown = () => {
    if (!agentResult?.synthesis) return;
    const blob = new Blob([agentResult.synthesis], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudpulse-mcp-architect-${projectId}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify?.('Downloaded MCP Architect report (.md)');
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

        {/* Mode Switcher + Model/Engine Controls */}
        <div className="flex flex-col items-end gap-2">
          <div
            className="inline-flex rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-0.5 text-[11px] font-mono font-bold"
            data-action-toolbar="true"
          >
            <button
              type="button"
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

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <select
              value={agentPreferredProvider}
              onChange={(e) => setAgentPreferredProvider(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-[11px] font-mono font-bold text-zinc-800 dark:text-zinc-200"
              title="Choose how Gemini executes live MCP-grounded inference"
            >
              <option value="AUTO">Engine: Auto (Vertex AI OAuth2 / AI Studio)</option>
              <option value="VERTEX_AI_OAUTH">Engine: Keyless Vertex AI OAuth2</option>
              <option value="AI_STUDIO_KEY">Engine: Sealed AI Studio Key</option>
            </select>
            <select
              value={agentModel}
              onChange={(e) => selectSharedModel(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-[11px] font-mono font-bold text-zinc-800 dark:text-zinc-200"
              title="Choose Gemini 4 model"
            >
              {sharedGeminiModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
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

        {/* MCP Server Scope Selector (ReAct Mode) */}
        {agentMode === 'REACT_AUTONOMOUS' && (
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="font-extrabold text-zinc-700 dark:text-zinc-300">
                MCP Tool Discovery Scope ({agentSelectedServers.length}/6 servers max)
              </span>
              <span className="text-[10px] text-zinc-500">
                Gemini 4 runs live <code className="font-mono">tools/list</code> on selected servers &amp; filters out destructive tools
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5" data-action-toolbar="true">
              {AGENT_SCOPE_SERVERS.map((srv) => {
                const active = agentSelectedServers.includes(srv.id);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => onToggleAgentServer(srv.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold border cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : 'bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700 hover:border-amber-500/50'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-zinc-950' : 'bg-zinc-400'}`} />
                    <span>{srv.label}</span>
                    <span className="text-[9.5px] opacity-75">({srv.id})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact Preset Prompt Chips */}
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-mono font-bold uppercase text-zinc-500">
            Quick Architect Briefs
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2" data-action-toolbar="true">
            {reviewPresetPrompts.map((preset) => {
              const isSelected = agentPrompt === preset.prompt;
              return (
                <button
                  key={preset.label}
                  type="button"
                  data-feature-id={preset.id}
                  onClick={() => setAgentPrompt(preset.prompt)}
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
            placeholder="Ask Gemini 4 to investigate billing, storage, BigQuery datasets, logs, quotas, or compute across live Remote MCP servers..."
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
          <div className="flex flex-wrap items-center justify-between gap-2" data-action-toolbar="true">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                data-feature-id="MCP_EXECUTE_GROUNDED_REVIEW"
                disabled={runningAgent}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-mono font-extrabold cursor-pointer disabled:opacity-65 transition-colors shadow-sm"
              >
                {runningAgent ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {runningAgent
                    ? `Running ${agentMode === 'REACT_AUTONOMOUS' ? 'ReAct Loop' : 'Snapshot'} (${agentModel}) · ${agentElapsedSec}s`
                    : agentMode === 'REACT_AUTONOMOUS'
                      ? `Run Autonomous ReAct Architect (${agentModel})`
                      : `Run Fast 5-Server Review (${agentModel})`}
                </span>
              </button>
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
                {agentResult.synthesis && (
                  <>
                    <button
                      type="button"
                      onClick={() => onCopy(agentResult.synthesis, 'MCP Architect Report')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadMarkdown}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>.md</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Tab 1: Executive Report */}
            {resultTab === 'REPORT' && (
              <div className="p-4">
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
