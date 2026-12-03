import React, { useEffect, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { BarChart3, Play, RefreshCw, ShieldCheck, Zap } from 'lucide-react';

/**
 * Live MCP Latency & Tool-Safety Benchmark Matrix (ECharts)
 * Runs live parallel ping + initialize + tools/list across flagship Google Cloud Remote MCP servers
 * and visualizes latency comparison + readOnly vs destructive tool safety distribution.
 */
export default function McpBenchmarkMatrix({
  benchmarkData,
  runningBenchmark,
  onRunBenchmark,
  onSelectServer,
}) {
  const latencyChartRef = useRef(null);
  const safetyChartRef = useRef(null);
  const [chartTab, setChartTab] = useState('LATENCY'); // 'LATENCY' | 'SAFETY' | 'BOTH'

  useEffect(() => {
    const onlineRows = (benchmarkData?.rows || []).filter((r) => r.online);
    if (onlineRows.length === 0) return undefined;

    const isDark = document.documentElement.classList.contains('dark');
    const textColor = isDark ? '#d4d4d8' : '#3f3f46';
    const gridLineColor = isDark ? '#27272a' : '#e4e4e7';

    const instances = [];

    if ((chartTab === 'LATENCY' || chartTab === 'BOTH') && latencyChartRef.current) {
      const chart = echarts.init(latencyChartRef.current);
      const sorted = [...onlineRows].reverse();
      chart.setOption({
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: {
          top: 0,
          textStyle: { color: textColor, fontSize: 11, fontFamily: 'monospace' },
        },
        grid: { left: 105, right: 20, top: 32, bottom: 24 },
        xAxis: {
          type: 'value',
          name: 'ms',
          nameTextStyle: { color: textColor, fontSize: 10 },
          axisLabel: { color: textColor, fontSize: 10, fontFamily: 'monospace' },
          splitLine: { lineStyle: { color: gridLineColor } },
        },
        yAxis: {
          type: 'category',
          data: sorted.map((r) => r.serverId),
          axisLabel: { color: textColor, fontSize: 10.5, fontFamily: 'monospace' },
        },
        series: [
          {
            name: 'ping (ms)',
            type: 'bar',
            data: sorted.map((r) => r.pingMs),
            itemStyle: { color: '#f59e0b', borderRadius: [0, 3, 3, 0] },
          },
          {
            name: 'tools/list (ms)',
            type: 'bar',
            data: sorted.map((r) => r.toolsListMs),
            itemStyle: { color: '#2563eb', borderRadius: [0, 3, 3, 0] },
          },
        ],
      });
      instances.push(chart);
    }

    if ((chartTab === 'SAFETY' || chartTab === 'BOTH') && safetyChartRef.current) {
      const chart = echarts.init(safetyChartRef.current);
      const sorted = [...onlineRows].sort((a, b) => a.toolCount - b.toolCount);
      chart.setOption({
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: {
          top: 0,
          textStyle: { color: textColor, fontSize: 11, fontFamily: 'monospace' },
        },
        grid: { left: 105, right: 20, top: 32, bottom: 24 },
        xAxis: {
          type: 'value',
          axisLabel: { color: textColor, fontSize: 10, fontFamily: 'monospace' },
          splitLine: { lineStyle: { color: gridLineColor } },
        },
        yAxis: {
          type: 'category',
          data: sorted.map((r) => r.serverId),
          axisLabel: { color: textColor, fontSize: 10.5, fontFamily: 'monospace' },
        },
        series: [
          {
            name: 'Read-Only',
            type: 'bar',
            stack: 'tools',
            data: sorted.map((r) => r.readOnlyCount),
            itemStyle: { color: '#10b981' },
          },
          {
            name: 'Destructive (Gated)',
            type: 'bar',
            stack: 'tools',
            data: sorted.map((r) => r.destructiveCount),
            itemStyle: { color: '#ef4444' },
          },
          {
            name: 'Other / Mutating',
            type: 'bar',
            stack: 'tools',
            data: sorted.map((r) => r.otherCount),
            itemStyle: { color: '#f59e0b' },
          },
        ],
      });
      instances.push(chart);
    }

    const onResize = () => instances.forEach((c) => c.resize());
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      instances.forEach((c) => c.dispose());
    };
  }, [benchmarkData, chartTab]);

  const summary = benchmarkData?.summary;

  return (
    <div
      id="mcp-benchmark-matrix"
      className="scroll-mt-24 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>LIVE MCP ESTATE BENCHMARK · ECHARTS TELEMETRY</span>
          </div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Live MCP Latency &amp; Tool-Safety Benchmark Matrix
          </h3>
          <p className="text-xs text-zinc-500">
            Fires live parallel <code className="font-mono">ping</code>,{' '}
            <code className="font-mono">initialize</code>, and{' '}
            <code className="font-mono">tools/list</code> across flagship{' '}
            <code className="font-mono">*.googleapis.com/mcp</code> endpoints to benchmark response speed and safety posture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {benchmarkData && (
            <div className="inline-flex rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-0.5 text-[10.5px] font-mono font-bold">
              {[
                { id: 'LATENCY', label: 'Latency' },
                { id: 'SAFETY', label: 'Tool Safety' },
                { id: 'BOTH', label: 'Side-by-Side' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setChartTab(t.id)}
                  className={`px-2 py-1 rounded cursor-pointer transition-colors ${
                    chartTab === t.id
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            data-feature-id="MCP_RUN_BENCHMARK_BTN"
            disabled={runningBenchmark}
            onClick={onRunBenchmark}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-55"
          >
            {runningBenchmark ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>
              {runningBenchmark ? 'Benchmarking Live MCPs…' : 'Benchmark Online MCP Servers'}
            </span>
          </button>
        </div>
      </div>

      {summary && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs font-mono">
            {[
              { label: 'Online / Tested', value: `${summary.onlineCount}/${summary.testedCount}`, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Fastest Server', value: summary.fastestServer ? `${summary.fastestServer} (${summary.fastestMs}ms)` : '—', tone: 'text-amber-600 dark:text-amber-400' },
              { label: 'Avg ping', value: `${summary.avgPingMs}ms`, tone: 'text-blue-600 dark:text-blue-400' },
              { label: 'Avg tools/list', value: `${summary.avgToolsListMs}ms`, tone: 'text-blue-600 dark:text-blue-400' },
              { label: 'Safe Read-Only Tools', value: summary.totalReadOnly, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Destructive (Gated)', value: summary.totalDestructive, tone: 'text-red-600 dark:text-red-400' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70"
              >
                <div className="text-[10px] text-zinc-500 truncate">{kpi.label}</div>
                <div className={`text-xs font-extrabold mt-0.5 truncate ${kpi.tone}`}>
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>

          <div
            className={`grid grid-cols-1 ${
              chartTab === 'BOTH' ? 'lg:grid-cols-2' : ''
            } gap-4`}
          >
            {(chartTab === 'LATENCY' || chartTab === 'BOTH') && (
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-extrabold text-zinc-800 dark:text-zinc-200 mb-2">
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>Live JSON-RPC 2.0 Latency (ping vs tools/list in ms)</span>
                </div>
                <div ref={latencyChartRef} className="w-full h-72" />
              </div>
            )}

            {(chartTab === 'SAFETY' || chartTab === 'BOTH') && (
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-extrabold text-zinc-800 dark:text-zinc-200 mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Advertised Tool Safety Posture (Read-Only vs Destructive)</span>
                </div>
                <div ref={safetyChartRef} className="w-full h-72" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 text-[10.5px] font-mono">
            {(benchmarkData.rows || [])
              .filter((r) => r.online)
              .map((r) => (
                <button
                  key={r.serverId}
                  type="button"
                  onClick={() => onSelectServer?.(r.serverId)}
                  className="px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/60 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  <strong>{r.serverId}</strong> · {r.toolsListMs}ms · {r.toolCount} tools
                </button>
              ))}
          </div>
        </>
      )}
    </div>
  );
}
