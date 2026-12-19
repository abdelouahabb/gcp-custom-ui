import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  Leaf,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';

const PILLARS = [
  {
    id: 'AUTOPILOT',
    label: 'Autonomous Cloud Autopilot',
    subtitle: 'Intent → Live Estate Plan → Gated CLI',
    icon: Bot,
    featureId: 'H2027_TAB_AUTOPILOT',
  },
  {
    id: 'READINESS_2027',
    label: '2027 Deprecation Radar',
    subtitle: 'Python 3.14, gsutil, SQL & GKE Cutoffs',
    icon: CalendarClock,
    featureId: 'H2027_TAB_READINESS',
  },
  {
    id: 'CARBON_SOVEREIGN',
    label: 'Carbon-Zero & Sovereign Arbiter',
    subtitle: 'Live CFE% × Cost × Residency Placement',
    icon: Leaf,
    featureId: 'H2027_TAB_CARBON',
  },
  {
    id: 'AGENTIC_MESH',
    label: 'Agentic Identity Zero-Trust Mesh',
    subtitle: 'Agent ID GA, Model Armor & MCP Policy',
    icon: ShieldCheck,
    featureId: 'H2027_TAB_AGENTIC',
  },
];

const SAMPLE_INTENTS = [
  'Audit all GCS buckets, VMs, and Cloud Run services in this project for 2027 zero-trust & cost waste, then generate exact remediation steps.',
  'Prepare this project for EU Sovereign & DORA compliance using Model Armor data residency, Dataplex semantic governance, and PAM JIT access.',
  'Design a zero-downtime migration plan to move our highest-carbon workloads to 90%+ CFE regions while preserving data residency.',
];

export default function Horizon2027Studio({
  projectId,
  initialSubTab = 'AUTOPILOT',
  subTabNonce = 0,
  onSubTabChange,
  onRunInShell,
  onNavigateTab,
  onShowToast,
  onShowError,
}) {
  const [activeTab, setActiveTab] = useState(() =>
    PILLARS.some((p) => p.id === initialSubTab) ? initialSubTab : 'AUTOPILOT'
  );
  const [region, setRegion] = useState('us-central1');
  const [aiModel, setAiModel] = useState('gemini-4-carbon');

  // Pillar 1: Autonomous Intent Autopilot
  const [intentText, setIntentText] = useState(SAMPLE_INTENTS[0]);
  const [autopilotBusy, setAutopilotBusy] = useState(false);
  const [autopilotData, setAutopilotData] = useState(null);

  // Pillar 2: 2027 Readiness Radar
  const [readinessBusy, setReadinessBusy] = useState(false);
  const [readinessData, setReadinessData] = useState(null);

  // Pillar 3: Carbon-Zero & Sovereign Arbiter
  const [carbonBusy, setCarbonBusy] = useState(false);
  const [carbonData, setCarbonData] = useState(null);

  // Pillar 4: Agentic Zero-Trust Mesh
  const [agenticBusy, setAgenticBusy] = useState(false);
  const [agenticData, setAgenticData] = useState(null);

  useEffect(() => {
    if (initialSubTab && PILLARS.some((p) => p.id === initialSubTab)) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab, subTabNonce]);

  const switchTab = (nextId) => {
    setActiveTab(nextId);
    onSubTabChange?.(nextId);
  };

  const notify = (msg) => onShowToast?.(msg);
  const fail = (err, fallback) =>
    onShowError?.(err?.response?.data?.error || err?.message || fallback);

  const copyCli = (cmd, label = 'CLI command') => {
    navigator.clipboard?.writeText(cmd);
    notify(`Copied ${label} to clipboard.`);
  };

  const runAutopilot = async () => {
    if (!projectId || !intentText.trim()) return;
    setAutopilotBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/autopilot-intent`,
        { intent: intentText, region, model: aiModel }
      );
      setAutopilotData(data);
      notify(`Synthesized ${data?.plan?.steps?.length || 0}-step 2027 Autopilot plan.`);
    } catch (err) {
      fail(err, 'Autopilot synthesis failed.');
    } finally {
      setAutopilotBusy(false);
    }
  };

  const runReadinessRadar = useCallback(async () => {
    if (!projectId) return;
    setReadinessBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/readiness-radar`,
        {}
      );
      setReadinessData(data);
    } catch (err) {
      fail(err, '2027 Readiness scan failed.');
    } finally {
      setReadinessBusy(false);
    }
  }, [projectId]);

  const runCarbonArbiter = useCallback(async () => {
    if (!projectId) return;
    setCarbonBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/carbon-sovereign-arbiter`,
        {}
      );
      setCarbonData(data);
    } catch (err) {
      fail(err, 'Carbon-Zero Arbiter scan failed.');
    } finally {
      setCarbonBusy(false);
    }
  }, [projectId]);

  const runAgenticAudit = useCallback(async () => {
    if (!projectId) return;
    setAgenticBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/agentic-zero-trust`,
        { region }
      );
      setAgenticData(data);
    } catch (err) {
      fail(err, 'Agentic Zero-Trust audit failed.');
    } finally {
      setAgenticBusy(false);
    }
  }, [projectId, region]);

  // Auto-load passive live scan when switching to Readiness / Carbon / Agentic tabs
  useEffect(() => {
    if (!projectId) return;
    if (activeTab === 'READINESS_2027' && !readinessData && !readinessBusy) {
      runReadinessRadar();
    } else if (activeTab === 'CARBON_SOVEREIGN' && !carbonData && !carbonBusy) {
      runCarbonArbiter();
    } else if (activeTab === 'AGENTIC_MESH' && !agenticData && !agenticBusy) {
      runAgenticAudit();
    }
  }, [
    activeTab,
    projectId,
    readinessData,
    readinessBusy,
    carbonData,
    carbonBusy,
    agenticData,
    agenticBusy,
    runReadinessRadar,
    runCarbonArbiter,
    runAgenticAudit,
  ]);

  const readinessGaugeOption = readinessData
    ? {
        backgroundColor: 'transparent',
        series: [
          {
            type: 'gauge',
            startAngle: 200,
            endAngle: -20,
            min: 0,
            max: 100,
            progress: { show: true, width: 14, itemStyle: { color: '#f59e0b' } },
            axisLine: { lineStyle: { width: 14, color: [[1, 'rgba(148,163,184,0.22)']] } },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            pointer: { show: false },
            title: { show: true, offsetCenter: [0, '28%'], fontSize: 11, color: '#94a3b8' },
            detail: {
              valueAnimation: true,
              fontSize: 28,
              fontWeight: 800,
              fontFamily: 'monospace',
              color: '#f59e0b',
              offsetCenter: [0, '-4%'],
              formatter: '{value}%',
            },
            data: [{ value: readinessData.readinessScore, name: '2027 Readiness' }],
          },
        ],
      }
    : null;

  const carbonChartOption = carbonData
    ? {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'item',
          formatter: (p) => {
            const w = p.data?.meta;
            if (!w) return '';
            return `<b>${w.name}</b> (${w.kind})<br/>Region: ${w.region} (${w.sovereignZone})<br/>CFE: ${w.cfePct}% · Grid: ${w.gridCarbonGCo2} gCO₂/kWh<br/>Est: $${w.estMonthlyUsd}/mo`;
          },
        },
        grid: { left: 48, right: 20, top: 24, bottom: 38 },
        xAxis: {
          name: 'CFE % (Higher = Cleaner)',
          nameLocation: 'middle',
          nameGap: 24,
          min: 0,
          max: 100,
          axisLabel: { color: '#94a3b8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
        },
        yAxis: {
          name: 'gCO₂/kWh',
          axisLabel: { color: '#94a3b8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
        },
        series: [
          {
            type: 'scatter',
            symbolSize: (val) => Math.max(12, Math.min(34, (val[2] || 10) * 0.6 + 10)),
            itemStyle: {
              color: (p) => ((p.data?.value?.[0] || 0) >= 85 ? '#10b981' : '#f59e0b'),
            },
            data: (carbonData.workloads || []).map((w) => ({
              value: [w.cfePct, w.gridCarbonGCo2, w.estMonthlyUsd],
              meta: w,
            })),
          },
        ],
      }
    : null;

  return (
    <div className="space-y-4">
      {/* Top 2027 Horizon Banner */}
      <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-blue-500/10 to-emerald-500/10 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[10.5px] font-mono font-extrabold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>2027 HORIZON STUDIO · LIVE ZERO-MOCK CONTROL PLANE</span>
              </span>
              <span className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                Project: <strong>{projectId}</strong> · Gemini 4 + SDK 596.0.1
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
              The Future of Cloud (2027) — Autonomous Intent Autopilot, Deprecation Radar, Carbon-Zero Arbiter &amp; Agentic Zero-Trust
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Every metric, graph, and CLI step is computed live from your real Google Cloud project (<code className="font-mono">{projectId}</code>) — zero mocks, zero hardcoded estates, 100% gated execution.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Target region"
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200"
            >
              <option value="us-central1">us-central1</option>
              <option value="us-west1">us-west1 (89% CFE)</option>
              <option value="europe-north1">europe-north1 (97% CFE)</option>
              <option value="europe-west1">europe-west1 (82% CFE)</option>
              <option value="europe-west9">europe-west9 (91% CFE)</option>
              <option value="northamerica-northeast1">northamerica-northeast1 (100% CFE)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4-Pillar Warm-Amber Tab Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          const isActive = activeTab === p.id;
          return (
            <button
              key={p.id}
              type="button"
              data-feature-id={p.featureId}
              onClick={() => switchTab(p.id)}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                isActive
                  ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                  : 'bg-white dark:bg-[#18181b] text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">{p.label}</div>
                <div
                  className={`text-[10.5px] font-mono truncate mt-0.5 ${
                    isActive ? 'text-zinc-900/80' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {p.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* PILLAR 1: AUTONOMOUS MULTI-AGENT CLOUD AUTOPILOT                     */}
      {/* ==================================================================== */}
      {activeTab === 'AUTOPILOT' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                Autonomous Cloud Intent Autopilot (Live Estate Grounding + Gemini 4)
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200"
              >
                <option value="gemini-4-carbon">gemini-4-carbon</option>
                <option value="gemini-4-neon">gemini-4-neon</option>
                <option value="gemini-4-hydrogen">gemini-4-hydrogen</option>
              </select>
              <button
                type="button"
                disabled={autopilotBusy || !intentText.trim()}
                onClick={runAutopilot}
                data-feature-id="H2027_BTN_SYNTHESIZE_PLAN"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{autopilotBusy ? 'Synthesizing Live Plan...' : 'Synthesize Live Execution Plan'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_INTENTS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setIntentText(sample)}
                className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-[10.5px] font-mono text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Preset {idx + 1}: {sample.slice(0, 56)}…
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={intentText}
            onChange={(e) => setIntentText(e.target.value)}
            placeholder="Describe any 2027 cloud architecture, FinOps, security, or migration goal..."
            className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-3 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />

          {autopilotData && (
            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {autopilotData.plan?.executiveSummary}
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                  {autopilotData.engineUsed}
                </span>
              </div>

              {autopilotData.mermaidGraph && (
                <MermaidArchitectureDiagram
                  title="Autonomous Execution DAG"
                  code={autopilotData.mermaidGraph}
                  defaultExpanded={false}
                />
              )}

              <div className="space-y-2">
                {(autopilotData.plan?.steps || []).map((st) => (
                  <div
                    key={st.id}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-mono font-extrabold">
                          {st.id} · {st.phase}
                        </span>
                        <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                          {st.title}
                        </span>
                        {st.mutating && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[9.5px] font-mono font-bold">
                            MUTATING
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            onClick={() => onRunInShell(st.command)}
                            className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-mono font-bold cursor-pointer"
                          >
                            $ Shell
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copyCli(st.command, st.id)}
                          className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[10px] font-mono font-bold cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{st.rationale}</p>
                    <pre className="p-2 rounded bg-zinc-950 text-emerald-300 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                      {st.command}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 2: 2027 READINESS & DEPRECATION RADAR                         */}
      {/* ==================================================================== */}
      {activeTab === 'READINESS_2027' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                2027 Readiness Score
              </h3>
              <button
                type="button"
                disabled={readinessBusy}
                onClick={runReadinessRadar}
                data-feature-id="H2027_BTN_RUN_READINESS"
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${readinessBusy ? 'animate-spin' : ''}`} />
                <span>Rescan</span>
              </button>
            </div>
            {readinessGaugeOption ? (
              <ReactECharts option={readinessGaugeOption} style={{ height: 210 }} />
            ) : (
              <div className="h-[210px] flex items-center justify-center text-xs font-mono text-zinc-500">
                {readinessBusy ? 'Auditing live GCP project...' : 'Click Rescan to audit'}
              </div>
            )}
            {readinessData && (
              <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {readinessData.readyCount}
                  </div>
                  <div className="text-[10px] text-zinc-500">Ready</div>
                </div>
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    {readinessData.warningCount}
                  </div>
                  <div className="text-[10px] text-zinc-500">Watch</div>
                </div>
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30">
                  <div className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                    {readinessData.actionCount}
                  </div>
                  <div className="text-[10px] text-zinc-500">Action</div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-2.5">
            <h3 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
              Live 2027 Platform Cutoff &amp; Deprecation Matrix ({projectId})
            </h3>
            {(readinessData?.checks || []).map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {c.status === 'READY' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {c.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      Cutoff: {c.deadline}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold ${
                        c.status === 'READY'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : c.status === 'WARNING'
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{c.detail}</p>
                {c.remediationCli && (
                  <div className="flex items-center justify-between gap-2 p-2 rounded bg-zinc-950 text-emerald-300 font-mono text-[10px]">
                    <code className="truncate">{c.remediationCli}</code>
                    <div className="flex items-center gap-1 shrink-0">
                      {typeof onRunInShell === 'function' && (
                        <button
                          type="button"
                          onClick={() => onRunInShell(c.remediationCli)}
                          className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold cursor-pointer"
                        >
                          $ Shell
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyCli(c.remediationCli, c.id)}
                        className="px-2 py-0.5 rounded bg-zinc-800 text-white cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 3: CARBON-ZERO & SOVEREIGN AI FINOPS ARBITER                  */}
      {/* ==================================================================== */}
      {activeTab === 'CARBON_SOVEREIGN' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                  Live Workload Carbon × CFE% Placement Matrix ({carbonData?.totalWorkloads || 0} Resources)
                </h3>
                <button
                  type="button"
                  disabled={carbonBusy}
                  onClick={runCarbonArbiter}
                  data-feature-id="H2027_BTN_RUN_CARBON"
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 text-[11px] font-mono font-bold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${carbonBusy ? 'animate-spin' : ''}`} />
                  <span>Scan Estate</span>
                </button>
              </div>
              {carbonChartOption ? (
                <ReactECharts option={carbonChartOption} style={{ height: 240 }} />
              ) : (
                <div className="h-[240px] flex items-center justify-center text-xs font-mono text-zinc-500">
                  {carbonBusy ? 'Scanning deployed regions...' : 'No workloads scanned yet'}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
              <h3 className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                Top 2027 Ultra-Low-Carbon Sovereign Regions
              </h3>
              <div className="grid grid-cols-3 gap-2 font-mono text-center">
                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                    {carbonData?.avgCfePct ?? '—'}%
                  </div>
                  <div className="text-[10px] text-zinc-500">Avg CFE%</div>
                </div>
                <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                    {carbonData?.avgGridCo2 ?? '—'}
                  </div>
                  <div className="text-[10px] text-zinc-500">Avg gCO₂/kWh</div>
                </div>
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <div className="text-base font-extrabold text-amber-600 dark:text-amber-400">
                    {carbonData?.optimizableCount ?? 0}
                  </div>
                  <div className="text-[10px] text-zinc-500">Optimizable</div>
                </div>
              </div>
              <div className="space-y-1.5 text-[11px] font-mono">
                {(carbonData?.greenestRegions || []).map((r) => (
                  <div
                    key={r.region}
                    className="flex items-center justify-between p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
                  >
                    <div>
                      <strong className="text-zinc-900 dark:text-zinc-100">{r.region}</strong>{' '}
                      <span className="text-zinc-500">({r.label} · {r.sovereign})</span>
                    </div>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {r.cfe}% CFE · {r.gCo2}g
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {Array.isArray(carbonData?.workloads) && carbonData.workloads.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono">
                <thead className="text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="py-1.5 pr-3">Resource</th>
                    <th className="py-1.5 pr-3">Kind</th>
                    <th className="py-1.5 pr-3">Current Region</th>
                    <th className="py-1.5 pr-3">CFE%</th>
                    <th className="py-1.5 pr-3">2027 Sovereign Target</th>
                    <th className="py-1.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {carbonData.workloads.slice(0, 20).map((w) => (
                    <tr key={`${w.kind}-${w.name}`}>
                      <td className="py-2 pr-3 font-bold text-zinc-900 dark:text-zinc-100">{w.name}</td>
                      <td className="py-2 pr-3 text-zinc-500">{w.kind}</td>
                      <td className="py-2 pr-3">{w.region}</td>
                      <td className="py-2 pr-3">{w.cfePct}%</td>
                      <td className="py-2 pr-3 text-emerald-600 dark:text-emerald-400">
                        {w.carbonReductionPct > 0
                          ? `${w.recommendedRegion} (-${w.carbonReductionPct}% CO₂)`
                          : 'Optimal in zone'}
                      </td>
                      <td className="py-2">
                        {w.migrationCli ? (
                          <button
                            type="button"
                            onClick={() => copyCli(w.migrationCli, `${w.name} migration`)}
                            className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-[10px] font-bold cursor-pointer"
                          >
                            Copy Move CLI
                          </button>
                        ) : (
                          <span className="text-emerald-500">Clean</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 4: AGENTIC IDENTITY & MCP ZERO-TRUST MESH AUDITOR             */}
      {/* ==================================================================== */}
      {activeTab === 'AGENTIC_MESH' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                2027 Agentic Identity &amp; MCP Zero-Trust Mesh Auditor
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {agenticData && (
                <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-mono font-extrabold">
                  Zero-Trust Score: {agenticData.postureScore}/100
                </span>
              )}
              <button
                type="button"
                disabled={agenticBusy}
                onClick={runAgenticAudit}
                data-feature-id="H2027_BTN_RUN_AGENTIC"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${agenticBusy ? 'animate-spin' : ''}`} />
                <span>{agenticBusy ? 'Auditing...' : 'Audit Agentic Mesh'}</span>
              </button>
            </div>
          </div>

          {agenticData?.mermaidGraph && (
            <MermaidArchitectureDiagram
              title="Agentic Zero-Trust Control Plane Graph"
              code={agenticData.mermaidGraph}
              defaultExpanded={false}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {(agenticData?.pillars || []).map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-1.5 font-mono text-[11px]"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">{p.title}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold shrink-0 ${
                      p.status === 'OK' || p.status === 'EMPTY_OK'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">{p.diagnostic}</div>
                {p.enableCommand && (
                  <button
                    type="button"
                    onClick={() => copyCli(p.enableCommand, p.serviceApi)}
                    className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Copy Enable API CLI
                  </button>
                )}
              </div>
            ))}
          </div>

          {Array.isArray(agenticData?.hardeningCommands) && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-300">
                1-Click 2027 Zero-Trust Hardening Commands (SDK 596.0.1):
              </div>
              {agenticData.hardeningCommands.map((cmd, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10px]"
                >
                  <code className="overflow-x-auto whitespace-pre-wrap">{cmd}</code>
                  <div className="flex items-center gap-1 shrink-0">
                    {typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(cmd)}
                        className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold cursor-pointer"
                      >
                        $ Shell
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyCli(cmd, 'hardening CLI')}
                      className="px-2 py-0.5 rounded bg-zinc-800 text-white cursor-pointer"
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
    </div>
  );
}
