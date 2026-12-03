import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Copy,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

/**
 * Live MCP Wire Audit Timeline
 * Filterable session ledger of every initialize, tools/list, ping, tools/call,
 * and Human-in-the-Loop safety-gate interception — with full raw wire inspection and 1-click replay.
 */
export default function McpWireAuditTimeline({
  ledgerData,
  loading,
  onRefresh,
  onReplayInWorkbench,
  onCopy,
}) {
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const entries = useMemo(() => ledgerData?.entries || [], [ledgerData]);
  const summary = ledgerData?.summary || {
    totalCalls: entries.length,
    byMethod: {},
    safetyGateBlocks: 0,
    errorCount: 0,
    avgLatencyMs: 0,
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((e) => {
      if (methodFilter === 'SAFETY_GATE' && !e.safetyGateBlocked) return false;
      if (methodFilter === 'ERRORS' && !e.isError) return false;
      if (
        !['ALL', 'SAFETY_GATE', 'ERRORS'].includes(methodFilter) &&
        (e.method || 'tools/call') !== methodFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        String(e.serverId || '').toLowerCase().includes(q) ||
        String(e.toolName || '').toLowerCase().includes(q) ||
        String(e.endpointUrl || '').toLowerCase().includes(q) ||
        String(e.preview || '').toLowerCase().includes(q)
      );
    });
  }, [entries, methodFilter, searchQuery]);

  const methodBadgeClass = (entry) => {
    if (entry.safetyGateBlocked) {
      return 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40';
    }
    if (entry.method === 'initialize') {
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35';
    }
    if (entry.method === 'tools/list') {
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35';
    }
    if (entry.method === 'ping') {
      return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/35';
    }
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35';
  };

  return (
    <div
      id="mcp-wire-audit-timeline"
      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            <span>LIVE SESSION TELEMETRY · JSON-RPC 2.0 WIRE CAPTURE</span>
          </div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Live MCP Wire Audit Timeline &amp; 1-Click Replay
          </h3>
          <p className="text-xs text-zinc-500">
            Every live <code className="font-mono">initialize</code>,{' '}
            <code className="font-mono">tools/list</code>,{' '}
            <code className="font-mono">ping</code>,{' '}
            <code className="font-mono">tools/call</code>, and Safety-Gate interception recorded during this session.
          </p>
        </div>

        <button
          type="button"
          data-feature-id="MCP_LEDGER_REFRESH_BTN"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs font-mono">
        {[
          { label: 'Total Wire Events', value: summary.totalCalls, tone: 'text-zinc-900 dark:text-zinc-100' },
          { label: 'initialize', value: summary.byMethod?.initialize || 0, tone: 'text-amber-600 dark:text-amber-400' },
          { label: 'tools/list', value: summary.byMethod?.['tools/list'] || 0, tone: 'text-sky-600 dark:text-sky-400' },
          { label: 'tools/call', value: summary.byMethod?.['tools/call'] || 0, tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Safety Gate Hits', value: summary.safetyGateBlocks || 0, tone: 'text-red-600 dark:text-red-400' },
          { label: 'Avg Latency', value: `${summary.avgLatencyMs || 0}ms`, tone: 'text-blue-600 dark:text-blue-400' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70"
          >
            <div className="text-[10px] text-zinc-500 truncate">{kpi.label}</div>
            <div className={`text-sm font-extrabold mt-0.5 tabular-nums ${kpi.tone}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
          {[
            { id: 'ALL', label: `All (${entries.length})` },
            { id: 'initialize', label: 'initialize' },
            { id: 'tools/list', label: 'tools/list' },
            { id: 'tools/call', label: 'tools/call' },
            { id: 'ping', label: 'ping' },
            { id: 'SAFETY_GATE', label: 'Safety Gate' },
            { id: 'ERRORS', label: 'Errors' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setMethodFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                methodFilter === f.id
                  ? 'bg-amber-500 text-zinc-950'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px] flex-1 sm:flex-initial">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter server, tool, or payload..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
          />
        </div>
      </div>

      {/* Timeline List */}
      {filteredEntries.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-center text-xs font-mono text-zinc-500">
          No MCP wire events match this filter yet. Select a server, run a tool, or launch the Gemini 4 ReAct loop to capture live JSON-RPC traffic.
        </div>
      ) : (
        <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
          {filteredEntries.map((entry) => {
            const isOpen = expandedId === entry.invocationId;
            return (
              <div
                key={entry.invocationId}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 overflow-hidden"
              >
                <div
                  onClick={() => setExpandedId(isOpen ? null : entry.invocationId)}
                  className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-wrap font-mono text-xs">
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                    )}
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-extrabold ${methodBadgeClass(entry)}`}>
                      {entry.safetyGateBlocked ? 'SAFETY GATE 409' : entry.method || 'tools/call'}
                    </span>
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      {entry.serverId}
                    </span>
                    {entry.toolName && entry.toolName !== entry.method && (
                      <span className="text-blue-600 dark:text-blue-400 font-bold">
                        &rarr; {entry.toolName}
                      </span>
                    )}
                    {entry.source && (
                      <span className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-[9.5px] text-zinc-600 dark:text-zinc-400">
                        {entry.source}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 font-mono text-[10.5px] shrink-0">
                    {entry.safetyGateBlocked ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                    ) : entry.isError ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    <span className="text-zinc-500 tabular-nums">
                      HTTP {entry.httpStatus} · {entry.latencyMs}ms
                    </span>
                    <span className="text-zinc-400 hidden sm:inline">
                      {entry.timestamp ? new Date(entry.timestamp).toLocaleTimeString() : ''}
                    </span>
                    {(entry.method === 'tools/call' || !entry.method) && onReplayInWorkbench && (
                      <button
                        type="button"
                        data-feature-id="MCP_LEDGER_REPLAY_BTN"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onReplayInWorkbench(entry);
                        }}
                        title="Load this server, tool, and arguments into the Workbench for replay"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5" />
                        <span>Replay</span>
                      </button>
                    )}
                  </div>
                </div>

                {isOpen && (
                  <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-950 space-y-2 text-[10.5px] font-mono">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-zinc-400">
                      <span className="truncate">{entry.endpointUrl}</span>
                      {onCopy && (
                        <button
                          type="button"
                          onClick={() =>
                            onCopy(
                              JSON.stringify(
                                {
                                  request: entry.wireRequest || { method: entry.method, arguments: entry.arguments },
                                  response: entry.wireResponse || { preview: entry.preview },
                                },
                                null,
                                2
                              ),
                              `MCP wire event (${entry.toolName})`
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-700 text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Wire JSON</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                      <pre className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-amber-200 overflow-x-auto max-h-56 whitespace-pre-wrap leading-relaxed">
                        {JSON.stringify(
                          entry.wireRequest || {
                            method: entry.method || 'tools/call',
                            toolName: entry.toolName,
                            arguments: entry.arguments,
                          },
                          null,
                          2
                        )}
                      </pre>
                      <pre className="p-2.5 rounded-lg bg-zinc-900/90 border border-zinc-800 text-emerald-200 overflow-x-auto max-h-56 whitespace-pre-wrap leading-relaxed">
                        {JSON.stringify(
                          entry.wireResponse || {
                            httpStatus: entry.httpStatus,
                            latencyMs: entry.latencyMs,
                            preview: entry.preview,
                          },
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
