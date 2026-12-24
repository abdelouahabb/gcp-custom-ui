import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import EChartWrapper from './ui/EChartWrapper';
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  Download,
  FlaskConical,
  Leaf,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ArrowLeftRight,
  Check,
  Wrench,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';

const PILLARS = [
  {
    id: 'AUTOPILOT',
    label: 'Autonomous Cloud Autopilot',
    subtitle: 'Intent → Live Plan → Verify → .sh',
    icon: Bot,
    featureId: 'H2027_TAB_AUTOPILOT',
  },
  {
    id: 'READINESS_2027',
    label: '2027 Deprecation Radar',
    subtitle: '10 Live Cutoffs, Runway & Fix .sh',
    icon: CalendarClock,
    featureId: 'H2027_TAB_READINESS',
  },
  {
    id: 'CARBON_SOVEREIGN',
    label: 'Carbon-Zero & Sovereign Arbiter',
    subtitle: 'CFE% × kg CO₂ Saved × Sovereignty',
    icon: Leaf,
    featureId: 'H2027_TAB_CARBON',
  },
  {
    id: 'AGENTIC_MESH',
    label: 'Agentic Identity Zero-Trust Mesh',
    subtitle: 'Policy Builder, SA Audit & Model Armor',
    icon: ShieldCheck,
    featureId: 'H2027_TAB_AGENTIC',
  },
  {
    id: 'SCIENTIFIC_LAB',
    label: 'Scientific Hypothesis Lab',
    subtitle: 'Live A/B p50/p95/p99 & Welch t-test',
    icon: FlaskConical,
    featureId: 'H2027_TAB_SCIENTIFIC',
  },
];

const SAMPLE_INTENTS = [
  'Audit all GCS buckets, VMs, and Cloud Run services in this project for 2027 zero-trust & cost waste, then generate exact remediation steps.',
  'Prepare this project for EU Sovereign & DORA compliance using Model Armor data residency, Dataplex semantic governance, and PAM JIT access.',
  'Design a zero-downtime migration plan to move our highest-carbon workloads to 90%+ CFE regions while preserving data residency.',
];

function downloadTextFile(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Horizon2027Studio({
  projectId,
  initialSubTab = 'AUTOPILOT',
  singlePillar = null,
  embedded = false,
  subTabNonce = 0,
  onSubTabChange,
  onRunInShell,
  onNavigateTab,
  onShowToast,
  onShowError,
}) {
  const [activeTab, setActiveTab] = useState(() =>
    singlePillar && PILLARS.some((p) => p.id === singlePillar)
      ? singlePillar
      : PILLARS.some((p) => p.id === initialSubTab)
        ? initialSubTab
        : 'AUTOPILOT'
  );

  useEffect(() => {
    if (singlePillar && PILLARS.some((p) => p.id === singlePillar) && singlePillar !== activeTab) {
      setActiveTab(singlePillar);
    }
  }, [singlePillar, activeTab]);
  const [region, setRegion] = useState('us-central1');
  const [liveSdkVersion, setLiveSdkVersion] = useState('Latest SDK');
  const [aiModel, setAiModel] = useState('gemini-4-carbon');
  const [aiPreferredProvider, setAiPreferredProvider] = useState('AUTO'); // AUTO | VERTEX_AI_OAUTH | AI_STUDIO_KEY

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get('/api/gcloud-lab/release-notes', { signal: controller.signal })
      .then((res) => {
        const ver = res.data?.sdkVersion || res.data?.coreVersion;
        if (ver) setLiveSdkVersion(ver);
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, []);

  // Pillar 1: Autonomous Intent Autopilot
  const [intentText, setIntentText] = useState(SAMPLE_INTENTS[0]);
  const [autopilotBusy, setAutopilotBusy] = useState(false);
  const [autopilotData, setAutopilotData] = useState(null);
  const [stepVerifyMap, setStepVerifyMap] = useState({});
  const [verifyingStepId, setVerifyingStepId] = useState('');
  const [verifyingAll, setVerifyingAll] = useState(false);
  const [runningReadOnlyId, setRunningReadOnlyId] = useState('');
  const [runningAllReadOnly, setRunningAllReadOnly] = useState(false);
  const [stepOutputMap, setStepOutputMap] = useState({});
  const [selectedStepIds, setSelectedStepIds] = useState({});
  const [editedCommands, setEditedCommands] = useState({});
  const [editingStepId, setEditingStepId] = useState('');
  const [timeMachineSeal, setTimeMachineSeal] = useState(null);
  const [sealingTm, setSealingTm] = useState(false);
  const [planHistory, setPlanHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`cp_h2027_plans_${projectId || 'default'}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Pillar 2: 2027 Readiness Radar
  const [readinessBusy, setReadinessBusy] = useState(false);
  const [readinessData, setReadinessData] = useState(null);
  const [readinessFilter, setReadinessFilter] = useState('ALL'); // ALL | ACTION_REQUIRED | WARNING | READY
  const [readinessCategory, setReadinessCategory] = useState('ALL');
  const [readinessSort, setReadinessSort] = useState('DEADLINE'); // DEADLINE | SEVERITY
  const [radarRunningId, setRadarRunningId] = useState('');
  const [radarOutputMap, setRadarOutputMap] = useState({});

  // Pillar 3: Carbon-Zero & Sovereign Arbiter
  const [carbonBusy, setCarbonBusy] = useState(false);
  const [carbonData, setCarbonData] = useState(null);
  const [carbonFilter, setCarbonFilter] = useState('ALL'); // ALL | EU | US | OPTIMIZABLE
  const [simSovereignty, setSimSovereignty] = useState('EU'); // EU | US | CA | CH | APAC | ALL
  const [simFromRegion, setSimFromRegion] = useState('europe-west3');
  const [simMonthlyUsd, setSimMonthlyUsd] = useState(250);

  // Pillar 4: Agentic Zero-Trust Mesh + Interactive Semantic Governance Policy Builder
  const [agenticBusy, setAgenticBusy] = useState(false);
  const [agenticData, setAgenticData] = useState(null);
  const [policyId, setPolicyId] = useState('cp-2027-prod-guard');
  const [policyAgent, setPolicyAgent] = useState('cp-ops-agent');
  const [policyConstraint, setPolicyConstraint] = useState(
    'Block destructive production mutations and PII exports unless approved by a human SRE'
  );
  const [policyMcpTools, setPolicyMcpTools] = useState('bigquery_execute,gcs_delete,iam_mutate');
  const [policyIgnoreConflicts, setPolicyIgnoreConflicts] = useState(false);
  const [policyVerifyRes, setPolicyVerifyRes] = useState(null);
  const [policyVerifying, setPolicyVerifying] = useState(false);

  // Pillar 5: Cloud Scientific Hypothesis & Live A/B Telemetry Lab
  const [expTargetA, setExpTargetA] = useState('https://storage.googleapis.com/generate_204');
  const [expTargetB, setExpTargetB] = useState('https://compute.googleapis.com/');
  const [expSamples, setExpSamples] = useState(8);
  const [expP95Threshold, setExpP95Threshold] = useState(450);
  const [expCustomHypothesis, setExpCustomHypothesis] = useState('');
  const [expBusy, setExpBusy] = useState(false);
  const [expData, setExpData] = useState(null);
  const [expTargets, setExpTargets] = useState([]);

  const describeEndpoint = useCallback(
    (rawUrl) => {
      const match = expTargets.find((t) => t.url === rawUrl);
      if (match?.label) return match.label;
      try {
        const u = new URL(rawUrl);
        return u.hostname;
      } catch {
        return rawUrl || 'Target';
      }
    },
    [expTargets]
  );

  const autoHypothesis = useMemo(
    () =>
      `${describeEndpoint(expTargetA)} is faster than ${describeEndpoint(expTargetB)} (lower p50) and stays under p95 < ${expP95Threshold}ms`,
    [describeEndpoint, expTargetA, expTargetB, expP95Threshold]
  );
  const expHypothesis = expCustomHypothesis.trim() ? expCustomHypothesis : autoHypothesis;
  const [expHistory, setExpHistory] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`cp_h2027_exp_${projectId || 'default'}`) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!projectId || activeTab !== 'SCIENTIFIC_LAB') return;
    let cancelled = false;
    axios
      .get(`/api/project/${encodeURIComponent(projectId)}/horizon2027/experiment-targets`)
      .then((res) => {
        if (!cancelled && Array.isArray(res.data?.targets)) {
          setExpTargets(res.data.targets);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [projectId, activeTab]);

  const runScientificExperiment = async () => {
    if (!projectId) return;
    setExpBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/scientific-experiment`,
        {
          hypothesis: expHypothesis,
          targetAUrl: expTargetA,
          targetBUrl: expTargetB,
          sampleCount: expSamples,
          p95ThresholdMs: expP95Threshold,
        }
      );
      setExpData(data);
      const entry = {
        measuredAt: data.measuredAt,
        targetA: data.targetA?.url,
        targetB: data.targetB?.url,
        meanA: data.targetA?.meanMs,
        meanB: data.targetB?.meanMs,
        pValue: data.welchTest?.pValue,
        cohensD: data.welchTest?.cohensD,
        verdict: data.welchTest?.verdict,
      };
      setExpHistory((prev) => {
        const next = [entry, ...prev].slice(0, 8);
        try {
          localStorage.setItem(`cp_h2027_exp_${projectId}`, JSON.stringify(next));
        } catch {
          // ignore storage quota
        }
        return next;
      });
      notify(`Experiment complete: ${data?.welchTest?.verdict} (p=${data?.welchTest?.pValue}, d=${data?.welchTest?.cohensD})`);
    } catch (err) {
      fail(err, 'Scientific experiment failed.');
    } finally {
      setExpBusy(false);
    }
  };

  const exportLabNotebook = () => {
    if (!expData?.targetA || !expData?.targetB) return;
    const { targetA: a, targetB: b, welchTest: w } = expData;
    const md = [
      `# CloudPulse 2027 Scientific Lab Notebook — \`${projectId}\``,
      '',
      `- **Measured At**: ${expData.measuredAt}`,
      `- **Hypothesis ($H_1$)**: ${expData.hypothesisText}`,
      `- **Sample Size ($N$)**: ${expData.sampleCount} live HTTPS probes per target`,
      `- **Verdict**: **${w.verdict}** (Welch's $t = ${w.tStat}$, two-tailed $p = ${w.pValue}$, ${w.statisticallySignificant ? 'Statistically Significant $p < 0.05$' : 'Not Statistically Significant $p \\ge 0.05$'})`,
      '',
      '## Quantitative Telemetry Summary',
      '| Metric | Target A | Target B |',
      '|---|---:|---:|',
      `| URL | \`${a.url}\` | \`${b.url}\` |`,
      `| Success Rate | ${a.successRatePct}% | ${b.successRatePct}% |`,
      `| Mean ± 95% CI | ${a.meanMs} ± ${a.ci95HalfWidthMs} ms | ${b.meanMs} ± ${b.ci95HalfWidthMs} ms |`,
      `| p50 (Median) | ${a.p50Ms} ms | ${b.p50Ms} ms |`,
      `| p95 | ${a.p95Ms} ms | ${b.p95Ms} ms |`,
      `| p99 | ${a.p99Ms} ms | ${b.p99Ms} ms |`,
      `| Jitter ($\\sigma$) | ${a.stdDevMs} ms | ${b.stdDevMs} ms |`,
      '',
      '## Raw Measured Samples (ms)',
      `- **Target A**: \`[${a.samples.join(', ')}]\``,
      `- **Target B**: \`[${b.samples.join(', ')}]\``,
    ].join('\n');
    downloadTextFile(`${projectId}-scientific-lab-notebook.md`, md, 'text/markdown');
    notify(`Exported ${projectId}-scientific-lab-notebook.md`);
  };

  const exportExperimentCsv = () => {
    if (!expData?.targetA || !expData?.targetB) return;
    const a = expData.targetA;
    const b = expData.targetB;
    const n = Math.max(a.samples?.length || 0, b.samples?.length || 0);
    const rows = [
      ['SampleIndex', 'TargetA_URL', 'TargetA_ms', 'TargetB_URL', 'TargetB_ms', 'Welch_pValue', 'Cohens_d', 'Verdict'].join(','),
      ...Array.from({ length: n }, (_, i) =>
        [
          i + 1,
          `"${a.url}"`,
          a.samples?.[i] ?? '',
          `"${b.url}"`,
          b.samples?.[i] ?? '',
          expData.welchTest?.pValue ?? '',
          expData.welchTest?.cohensD ?? '',
          `"${expData.welchTest?.verdict || ''}"`,
        ].join(',')
      ),
    ];
    downloadTextFile(`${projectId}-ab-telemetry-samples.csv`, rows.join('\n'), 'text/csv');
    notify(`Exported ${projectId}-ab-telemetry-samples.csv (${n} paired live samples)`);
  };

  const LAB_BENCHMARK_PRESETS = [
    {
      label: 'GCS Edge vs. Compute API',
      a: 'https://storage.googleapis.com/generate_204',
      b: 'https://compute.googleapis.com/',
    },
    {
      label: 'BigQuery API vs. Cloud Run API',
      a: 'https://bigquery.googleapis.com/',
      b: 'https://run.googleapis.com/',
    },
    {
      label: 'Vertex AI vs. Dataplex API',
      a: 'https://aiplatform.googleapis.com/',
      b: 'https://dataplex.googleapis.com/',
    },
    {
      label: 'GCS Edge vs. BigQuery API',
      a: 'https://storage.googleapis.com/generate_204',
      b: 'https://bigquery.googleapis.com/',
    },
  ];

  const expWaterfallOption = expData?.targetA?.waterfall && expData?.targetB?.waterfall
    ? {
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { textStyle: { color: '#94a3b8', fontSize: 10 }, top: 0 },
        grid: { left: 68, right: 20, top: 30, bottom: 24 },
        xAxis: {
          type: 'value',
          name: 'ms',
          axisLabel: { color: '#94a3b8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
        },
        yAxis: {
          type: 'category',
          data: ['Target B', 'Target A'],
          axisLabel: { color: '#94a3b8', fontSize: 11, fontWeight: 'bold' },
        },
        series: [
          {
            name: 'DNS Lookup',
            type: 'bar',
            stack: 'wf',
            itemStyle: { color: '#38bdf8' },
            data: [expData.targetB.waterfall.dnsMs, expData.targetA.waterfall.dnsMs],
          },
          {
            name: 'TCP Connect',
            type: 'bar',
            stack: 'wf',
            itemStyle: { color: '#f59e0b' },
            data: [expData.targetB.waterfall.tcpMs, expData.targetA.waterfall.tcpMs],
          },
          {
            name: 'TLS Handshake',
            type: 'bar',
            stack: 'wf',
            itemStyle: { color: '#a855f7' },
            data: [expData.targetB.waterfall.tlsMs, expData.targetA.waterfall.tlsMs],
          },
          {
            name: 'Server TTFB',
            type: 'bar',
            stack: 'wf',
            itemStyle: { color: '#10b981' },
            data: [expData.targetB.waterfall.ttfbMs, expData.targetA.waterfall.ttfbMs],
          },
        ],
      }
    : null;

  const expTimeSeriesOption = expData
    ? {
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis' },
        legend: { textStyle: { color: '#94a3b8', fontSize: 11 }, top: 0 },
        grid: { left: 48, right: 20, top: 32, bottom: 28 },
        xAxis: {
          type: 'category',
          data: (expData.targetA?.samples || []).map((_, i) => `#${i + 1}${i === 0 ? ' (Cold)' : ''}`),
          axisLabel: { color: '#94a3b8', fontSize: 10 },
        },
        yAxis: {
          type: 'value',
          name: 'ms',
          axisLabel: { color: '#94a3b8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
        },
        series: [
          {
            name: 'Target A (Sample RTT)',
            type: 'line',
            smooth: true,
            itemStyle: { color: '#f59e0b' },
            data: expData.targetA?.samples || [],
          },
          {
            name: 'Target B (Sample RTT)',
            type: 'line',
            smooth: true,
            itemStyle: { color: '#3b82f6' },
            data: expData.targetB?.samples || [],
          },
        ],
      }
    : null;

  const expChartOption = expData
    ? {
        backgroundColor: 'transparent',
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { textStyle: { color: '#94a3b8', fontSize: 11 }, top: 0 },
        grid: { left: 48, right: 20, top: 32, bottom: 28 },
        xAxis: {
          type: 'category',
          data: ['Mean', 'p50', 'p95', 'p99', 'Jitter (σ)'],
          axisLabel: { color: '#94a3b8', fontSize: 11 },
        },
        yAxis: {
          type: 'value',
          name: 'ms',
          axisLabel: { color: '#94a3b8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
        },
        series: [
          {
            name: 'Target A',
            type: 'bar',
            itemStyle: { color: '#f59e0b', borderRadius: [4, 4, 0, 0] },
            data: [
              expData.targetA.meanMs,
              expData.targetA.p50Ms,
              expData.targetA.p95Ms,
              expData.targetA.p99Ms,
              expData.targetA.stdDevMs,
            ],
          },
          {
            name: 'Target B',
            type: 'bar',
            itemStyle: { color: '#3b82f6', borderRadius: [4, 4, 0, 0] },
            data: [
              expData.targetB.meanMs,
              expData.targetB.p50Ms,
              expData.targetB.p95Ms,
              expData.targetB.p99Ms,
              expData.targetB.stdDevMs,
            ],
          },
        ],
      }
    : null;

  useEffect(() => {
    if (initialSubTab && PILLARS.some((p) => p.id === initialSubTab)) {
      setActiveTab(initialSubTab);
    }
  }, [initialSubTab, subTabNonce]);

  // Reset per-project live scan caches & reload experiment history on project switch
  useEffect(() => {
    setAutopilotData(null);
    setStepVerifyMap({});
    setStepOutputMap({});
    setSelectedStepIds({});
    setEditedCommands({});
    setEditingStepId('');
    setTimeMachineSeal(null);
    setReadinessData(null);
    setCarbonData(null);
    setAgenticData(null);
    setExpData(null);
    try {
      const savedPlans = JSON.parse(localStorage.getItem(`cp_h2027_plans_${projectId || 'default'}`) || '[]');
      setPlanHistory(Array.isArray(savedPlans) ? savedPlans : []);
    } catch {
      setPlanHistory([]);
    }
    try {
      const saved = JSON.parse(localStorage.getItem(`cp_h2027_exp_${projectId || 'default'}`) || '[]');
      setExpHistory(Array.isArray(saved) ? saved : []);
    } catch {
      setExpHistory([]);
    }
  }, [projectId]);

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

  const getEffectiveCommand = (step) =>
    editedCommands[step.id] !== undefined ? editedCommands[step.id] : step.command;

  const runAutopilot = async (liveDiscoveryContext = null) => {
    if (!projectId || !intentText.trim()) return;
    setAutopilotBusy(true);
    setStepVerifyMap({});
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/autopilot-intent`,
        {
          intent: intentText,
          region,
          model: aiModel,
          preferredProvider: aiPreferredProvider,
          ...(Array.isArray(liveDiscoveryContext) && liveDiscoveryContext.length > 0
            ? { liveDiscoveryContext }
            : {}),
        }
      );
      setAutopilotData(data);
      setStepVerifyMap({});
      setStepOutputMap({});
      setEditedCommands({});
      setEditingStepId('');
      const initSel = {};
      for (const st of data?.plan?.steps || []) {
        initSel[st.id] = true;
      }
      setSelectedStepIds(initSel);
      const historyEntry = {
        generatedAt: data.generatedAt || new Date().toISOString(),
        intent: intentText,
        engineUsed: data.engineUsed,
        stepCount: data?.plan?.steps?.length || 0,
        data,
      };
      setPlanHistory((prev) => {
        const next = [historyEntry, ...prev.filter((p) => p.intent !== intentText)].slice(0, 6);
        try {
          localStorage.setItem(`cp_h2027_plans_${projectId}`, JSON.stringify(next));
        } catch {
          // ignore storage quota
        }
        return next;
      });
      notify(
        Array.isArray(liveDiscoveryContext) && liveDiscoveryContext.length > 0
          ? `Refined plan using ${liveDiscoveryContext.length} live discovery outputs.`
          : `Synthesized ${data?.plan?.steps?.length || 0}-step 2027 Autopilot plan.`
      );
    } catch (err) {
      fail(err, 'Autopilot synthesis failed.');
    } finally {
      setAutopilotBusy(false);
    }
  };

  const verifyAutopilotStep = async (step) => {
    const cmd = getEffectiveCommand(step);
    if (!projectId || !cmd) return;
    setVerifyingStepId(step.id);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/verify-step`,
        { command: cmd }
      );
      setStepVerifyMap((prev) => ({ ...prev, [step.id]: data }));
      notify(data?.note || `Verified ${step.id}.`);
    } catch (err) {
      fail(err, `Verification failed for ${step.id}.`);
    } finally {
      setVerifyingStepId('');
    }
  };

  const verifyAllAutopilotSteps = async () => {
    const steps = (autopilotData?.plan?.steps || []).map((st) => ({
      ...st,
      command: getEffectiveCommand(st),
    }));
    if (!projectId || steps.length === 0) return;
    setVerifyingAll(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/verify-all-steps`,
        { steps }
      );
      if (data?.results) {
        setStepVerifyMap(data.results);
      }
      notify(
        `SDK ${liveSdkVersion} Pre-Flight: ${data?.verifiedCount || 0}/${data?.totalCount || steps.length} steps verified (${data?.totalDurationMs || 0}ms).`
      );
    } catch (err) {
      fail(err, 'Batch step verification failed.');
    } finally {
      setVerifyingAll(false);
    }
  };

  const runReadOnlyAutopilotStep = async (step) => {
    const cmd = getEffectiveCommand(step);
    if (!projectId || !cmd) return null;
    setRunningReadOnlyId(step.id);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/run-readonly-step`,
        { command: cmd }
      );
      setStepOutputMap((prev) => ({ ...prev, [step.id]: data }));
      notify(
        data?.success
          ? `Read-only step ${step.id} completed (${data.durationMs}ms).`
          : `Step ${step.id} returned non-zero status (${data?.durationMs || 0}ms).`
      );
      return data;
    } catch (err) {
      fail(err, `Read-only execution failed for ${step.id}.`);
      return null;
    } finally {
      setRunningReadOnlyId('');
    }
  };

  const runAllReadOnlySteps = async () => {
    const roSteps = (autopilotData?.plan?.steps || []).filter((st) => !st.mutating);
    if (!projectId || roSteps.length === 0) return;
    setRunningAllReadOnly(true);
    let okCount = 0;
    for (const st of roSteps) {
      const res = await runReadOnlyAutopilotStep(st);
      if (res?.success) okCount += 1;
    }
    setRunningAllReadOnly(false);
    notify(`Closed-loop discovery finished: ${okCount}/${roSteps.length} read-only steps succeeded.`);
  };

  const refinePlanWithLiveOutputs = () => {
    const steps = autopilotData?.plan?.steps || [];
    const ctx = steps
      .filter((st) => stepOutputMap[st.id]?.stdout)
      .map((st) => ({
        stepId: st.id,
        title: st.title,
        command: getEffectiveCommand(st),
        stdout: stepOutputMap[st.id].stdout,
      }));
    if (ctx.length === 0) return;
    runAutopilot(ctx);
  };

  const sealTimeMachineBaseline = async () => {
    if (!projectId) return;
    setSealingTm(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/frontier-ops/time-machine/snapshot`,
        { label: `Pre-Autopilot: ${intentText.slice(0, 42)}` }
      );
      setTimeMachineSeal(data?.snapshot || null);
      notify(`Time-Machine baseline sealed (SHA:${data?.snapshot?.fingerprint?.slice(0, 10)})`);
    } catch (err) {
      fail(err, 'Failed to seal Time-Machine baseline.');
    } finally {
      setSealingTm(false);
    }
  };

  const exportAutopilotRunbook = () => {
    const allSteps = autopilotData?.plan?.steps || [];
    if (allSteps.length === 0) return;
    const chosen = allSteps.filter((st) => selectedStepIds[st.id] !== false);
    const activeSteps = chosen.length > 0 ? chosen : allSteps;
    const rollbackSteps = [...activeSteps].reverse().filter((st) => st.rollbackCommand);
    const lines = [
      '#!/usr/bin/env bash',
      `# CloudPulse 2027 Horizon Autopilot Runbook — Project: ${projectId} (${region})`,
      `# Intent: ${intentText.replace(/\r?\n/g, ' ')}`,
      `# Engine: ${autopilotData.engineUsed}`,
      timeMachineSeal?.fingerprint ? `# Time-Machine Baseline SHA: ${timeMachineSeal.fingerprint}` : null,
      `# Usage: ./${projectId}-horizon-2027-runbook.sh [--rollback]`,
      'set -euo pipefail',
      '',
      'if [[ "${1:-}" == "--rollback" ]]; then',
      '  echo "Executing CloudPulse Rollback Sequence..."',
      ...(rollbackSteps.length > 0
        ? rollbackSteps.map((st) => `  # Rollback [${st.id}] ${st.title}\n  ${st.rollbackCommand}`)
        : ['  echo "No mutating rollback commands in selected steps."']),
      '  exit 0',
      'fi',
      '',
    ].filter((l) => l !== null);
    for (const st of activeSteps) {
      lines.push(`# [${st.id} · ${st.phase}] ${st.title}${st.mutating ? ' (MUTATING)' : ''}`);
      lines.push(`# Rationale: ${st.rationale}`);
      lines.push(getEffectiveCommand(st));
      lines.push('');
    }
    downloadTextFile(
      `${projectId}-horizon-2027-runbook.sh`,
      lines.join('\n'),
      'text/x-shellscript'
    );
    notify(`Exported ${projectId}-horizon-2027-runbook.sh (${activeSteps.length} steps + --rollback mode)`);
  };

  const exportCloudBuildYaml = () => {
    const allSteps = autopilotData?.plan?.steps || [];
    if (allSteps.length === 0) return;
    const chosen = allSteps.filter((st) => selectedStepIds[st.id] !== false);
    const activeSteps = chosen.length > 0 ? chosen : allSteps;
    const yaml = [
      `# CloudPulse 2027 Autopilot GitOps Pipeline — Project: ${projectId}`,
      `# Intent: ${intentText.replace(/\r?\n/g, ' ')}`,
      'steps:',
      ...activeSteps.flatMap((st) => [
        `  - id: "${st.id}-${String(st.phase || 'step').toLowerCase()}"`,
        `    name: "gcr.io/google.com/cloudsdktool/google-cloud-cli:slim"`,
        `    entrypoint: "bash"`,
        `    args:`,
        `      - "-ceu"`,
        `      - |`,
        `        # ${st.title}`,
        `        ${getEffectiveCommand(st)}`,
      ]),
      'options:',
      '  logging: CLOUD_LOGGING_ONLY',
    ].join('\n');
    downloadTextFile(`${projectId}-autopilot-cloudbuild.yaml`, yaml, 'text/yaml');
    notify(`Exported ${projectId}-autopilot-cloudbuild.yaml (${activeSteps.length} Cloud Build steps)`);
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

  const exportReadinessDossier = () => {
    if (!readinessData?.checks?.length) return;
    const md = [
      `# CloudPulse 2027 Readiness & Deprecation Dossier — \`${projectId}\``,
      '',
      `- **Generated**: ${new Date().toISOString()}`,
      `- **2027 Readiness Score**: **${readinessData.readinessScore}%** (${readinessData.readyCount} Ready · ${readinessData.warningCount} Watch · ${readinessData.actionCount} Action Required)`,
      `- **Local SDK**: \`${readinessData.sdkVersion}\` (Python \`${readinessData.pythonVersion}\`)`,
      '',
      '## Live 2027 Cutoff Matrix',
      '| Cutoff | Days Left | Category | Status | Check |',
      '|---|---:|---|---|---|',
      ...readinessData.checks.map(
        (c) =>
          `| ${c.deadline} | ${c.daysRemaining != null ? `T-${c.daysRemaining}d` : '—'} | ${c.category} | **${c.status}** | ${c.title} |`
      ),
      '',
      '## Remediation Commands',
      ...readinessData.checks.map(
        (c) => `### ${c.title}\n${c.detail}\n\`\`\`bash\n${c.remediationCli}\n\`\`\`\n`
      ),
    ].join('\n');
    downloadTextFile(`${projectId}-2027-readiness-dossier.md`, md, 'text/markdown');
    notify(`Exported ${projectId}-2027-readiness-dossier.md`);
  };

  const exportReadinessRemediationSh = () => {
    if (!readinessData?.checks?.length) return;
    const pending = readinessData.checks.filter((c) => c.status !== 'READY' && c.remediationCli);
    const list = pending.length > 0 ? pending : readinessData.checks.filter((c) => c.remediationCli);
    const lines = [
      '#!/usr/bin/env bash',
      `# CloudPulse 2027 Readiness Remediation Plan — Project: ${projectId}`,
      `# Readiness Score: ${readinessData.readinessScore}% (${readinessData.actionCount} Action, ${readinessData.warningCount} Watch)`,
      'set -euo pipefail',
      '',
      ...list.flatMap((c) => [
        `# [${c.status} · Cutoff ${c.deadline}] ${c.title}`,
        c.remediationCli,
        '',
      ]),
    ];
    downloadTextFile(`${projectId}-2027-readiness-fix.sh`, lines.join('\n'), 'text/x-shellscript');
    notify(`Exported ${projectId}-2027-readiness-fix.sh (${list.length} commands)`);
  };

  const exportReadinessCalendarIcs = () => {
    const checks = readinessData?.checks || [];
    if (checks.length === 0) return;
    const pending = checks.filter((c) => c.status !== 'READY');
    const items = pending.length > 0 ? pending : checks;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const events = items.flatMap((c) => {
      const dt = String(c.deadline || '2027-06-01').replace(/-/g, '');
      return [
        'BEGIN:VEVENT',
        `UID:${c.id}-${projectId}@cloudpulse.local`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${dt}`,
        `SUMMARY:[GCP 2027 Cutoff · ${c.status}] ${c.title} (${projectId})`,
        `DESCRIPTION:${String(c.detail || '').replace(/[\r\n]+/g, ' ')} | CLI: ${String(c.remediationCli || '')}`,
        'END:VEVENT',
      ];
    });
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CloudPulse 2026//2027 Readiness Radar//EN',
      ...events,
      'END:VCALENDAR',
    ].join('\r\n');
    downloadTextFile(`${projectId}-2027-cutoffs.ics`, ics, 'text/calendar');
    notify(`Exported ${projectId}-2027-cutoffs.ics (${items.length} Google Calendar cutoff reminders)`);
  };

  const exportReadinessCsv = () => {
    const checks = readinessData?.checks || [];
    if (checks.length === 0) return;
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['ID', 'Deadline', 'DaysRemaining', 'Category', 'Status', 'Title', 'Detail', 'AffectedResources', 'RemediationCLI'].join(','),
      ...checks.map((c) =>
        [
          c.id,
          c.deadline,
          c.daysRemaining ?? '',
          c.category,
          c.status,
          c.title,
          c.detail,
          (c.affectedResources || []).join('; '),
          c.remediationCli || '',
        ]
          .map(esc)
          .join(',')
      ),
    ];
    downloadTextFile(`${projectId}-2027-readiness.csv`, rows.join('\n'), 'text/csv');
    notify(`Exported ${projectId}-2027-readiness.csv (${checks.length} checks)`);
  };

  const sendRadarBlockersToAutopilot = () => {
    const checks = readinessData?.checks || [];
    const blockers = checks.filter((c) => c.status !== 'READY');
    const summary =
      blockers.length > 0
        ? `Remediate my ${blockers.length} live 2027 Readiness blockers in ${projectId}: ${blockers
            .map((b) => `${b.title} (${b.deadline})`)
            .join('; ')}`
        : `Verify and harden all 10 Google Cloud 2027 Readiness controls (KMS PQC, UBLA/PAP, Gen2 Cloud Run, Zero-Standing IAM) in ${projectId}`;
    setIntentText(summary);
    switchTab('AUTOPILOT');
    notify('Loaded 2027 Readiness blockers into Autonomous Cloud Intent Autopilot.');
  };

  const runRadarReadOnlyAudit = async (check) => {
    if (!projectId || !check?.remediationCli) return;
    setRadarRunningId(check.id);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/run-readonly-step`,
        { command: check.remediationCli }
      );
      setRadarOutputMap((prev) => ({ ...prev, [check.id]: data }));
      notify(`Live audit completed for ${check.id} (${data?.durationMs || 0}ms).`);
    } catch (err) {
      fail(err, `Inline audit blocked or failed for ${check.id} (use $ Shell for mutating commands).`);
    } finally {
      setRadarRunningId('');
    }
  };

  const readinessCategories = useMemo(() => {
    const set = new Set((readinessData?.checks || []).map((c) => c.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [readinessData]);

  const filteredReadinessChecks = useMemo(() => {
    const raw = readinessData?.checks || [];
    const filtered = raw.filter(
      (c) =>
        (readinessFilter === 'ALL' || c.status === readinessFilter) &&
        (readinessCategory === 'ALL' || c.category === readinessCategory)
    );
    const sevOrder = { ACTION_REQUIRED: 0, WARNING: 1, READY: 2 };
    return [...filtered].sort((a, b) => {
      if (readinessSort === 'SEVERITY') {
        const diff = (sevOrder[a.status] ?? 9) - (sevOrder[b.status] ?? 9);
        if (diff !== 0) return diff;
      }
      return (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999);
    });
  }, [readinessData, readinessFilter, readinessCategory, readinessSort]);

  const readinessTimelineOption = useMemo(() => {
    const checks = readinessData?.checks || [];
    if (checks.length === 0) return null;
    const sorted = [...checks].sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999));
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 108, right: 24, top: 8, bottom: 20 },
      xAxis: {
        type: 'value',
        name: 'days',
        axisLabel: { color: '#94a3b8', fontSize: 9 },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.12)' } },
      },
      yAxis: {
        type: 'category',
        data: sorted.map((c) => c.id.replace(/_2027$/, '').replace(/_/g, ' ').slice(0, 16)),
        axisLabel: { color: '#94a3b8', fontSize: 9 },
      },
      series: [
        {
          type: 'bar',
          data: sorted.map((c) => ({
            value: c.daysRemaining ?? 0,
            itemStyle: {
              color:
                c.status === 'READY'
                  ? '#10b981'
                  : c.status === 'WARNING'
                  ? '#f59e0b'
                  : '#f43f5e',
              borderRadius: [0, 4, 4, 0],
            },
          })),
        },
      ],
    };
  }, [readinessData]);

  const runCarbonArbiter = useCallback(async (forceRefreshCarbon = false) => {
    if (!projectId) return;
    setCarbonBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/carbon-sovereign-arbiter`,
        { forceRefreshCarbon: Boolean(forceRefreshCarbon) }
      );
      setCarbonData(data);
      if (forceRefreshCarbon && data?.carbonDataset) {
        notify(
          data.carbonDataset.changed
            ? `NEW Google Carbon data detected! Synced ${data.carbonDataset.year}.csv (SHA:${data.carbonDataset.contentSha} · ${data.carbonDataset.regionCount} regions).`
            : `Up to date with Google GitHub (${data.carbonDataset.year}.csv · SHA:${data.carbonDataset.contentSha} · ${data.carbonDataset.regionCount} regions).`
        );
      }
    } catch (err) {
      fail(err, 'Carbon-Zero Arbiter scan failed.');
    } finally {
      setCarbonBusy(false);
    }
  }, [projectId]);

  const filteredWorkloads = useMemo(() => {
    const list = carbonData?.workloads || [];
    if (carbonFilter === 'EU') return list.filter((w) => w.sovereignZone === 'EU');
    if (carbonFilter === 'US') return list.filter((w) => w.sovereignZone === 'US');
    if (carbonFilter === 'OPTIMIZABLE') return list.filter((w) => w.carbonReductionPct >= 15);
    return list;
  }, [carbonData, carbonFilter]);

  const exportCarbonMigrationPlan = () => {
    const targets = (carbonData?.workloads || []).filter((w) => w.migrationCli);
    if (targets.length === 0) {
      notify('All discovered workloads are already in optimal low-carbon regions.');
      return;
    }
    const lines = [
      '#!/usr/bin/env bash',
      `# CloudPulse 2027 Carbon-Zero Sovereign Migration Plan — Project: ${projectId}`,
      `# Estimated Annual CO2 Saved: ~${carbonData.estAnnualCo2SavedKg || 0} kg CO2eq/yr`,
      'set -euo pipefail',
      '',
      ...targets.flatMap((w) => [
        `# ${w.kind} ${w.name}: ${w.region} (${w.cfePct}% CFE) -> ${w.recommendedRegion} (${w.recommendedCfePct}% CFE, -${w.carbonReductionPct}% CO2, Sovereign: ${w.sovereignZone})`,
        w.migrationCli,
        '',
      ]),
    ];
    downloadTextFile(
      `${projectId}-carbon-zero-migration.sh`,
      lines.join('\n'),
      'text/x-shellscript'
    );
    notify(`Exported ${projectId}-carbon-zero-migration.sh (${targets.length} workloads).`);
  };

  const exportCarbonEsgReport = () => {
    if (!carbonData) return;
    const md = [
      `# CloudPulse 2027 Carbon-Zero & Sovereign ESG Report — \`${projectId}\``,
      '',
      `- **Scanned At**: ${carbonData.scannedAt || new Date().toISOString()}`,
      `- **Live Workloads Audited**: ${carbonData.workloads?.length || 0}`,
      `- **Average Carbon-Free Energy (CFE%)**: **${carbonData.avgCfePct}%**`,
      `- **Average Grid Carbon Intensity**: **${carbonData.avgGridCo2} gCO₂eq/kWh**`,
      `- **Optimizable Workloads (-15%+ CO₂)**: ${carbonData.optimizableCount}`,
      `- **Estimated Annual Carbon Savings**: **${carbonData.estAnnualCo2SavedKg} kg CO₂/yr**`,
      '',
      '## Top Ultra-Low-Carbon Sovereign Regions',
      '| Region | Location | Jurisdiction | CFE% | gCO₂/kWh |',
      '|---|---|---|---:|---:|',
      ...(carbonData.greenestRegions || []).map(
        (r) => `| \`${r.region}\` | ${r.label} | ${r.sovereign} | ${r.cfe}% | ${r.gCo2} |`
      ),
      '',
      '## Live Workload Placement Audit',
      ...(carbonData.workloads?.length
        ? [
            '| Resource | Kind | Current Region | CFE% | Sovereign Target | Reduction |',
            '|---|---|---|---:|---|---:|',
            ...carbonData.workloads.map(
              (w) =>
                `| \`${w.name}\` | ${w.kind} | \`${w.region}\` | ${w.cfePct}% | \`${w.recommendedRegion}\` | ${
                  w.carbonReductionPct > 0 ? `-${w.carbonReductionPct}%` : 'Optimal'
                } |`
            ),
          ]
        : ['No active compute/data workloads detected; use the Sovereign Placement Simulator to pick a 90%+ CFE region before deploying.']),
    ].join('\n');
    downloadTextFile(`${projectId}-2027-carbon-esg-report.md`, md, 'text/markdown');
    notify(`Exported ${projectId}-2027-carbon-esg-report.md`);
  };

  const simResult = useMemo(() => {
    const catalog = carbonData?.allRegions || carbonData?.greenestRegions || [];
    if (catalog.length === 0) return null;
    const pool =
      simSovereignty === 'ALL'
        ? catalog
        : catalog.filter((r) => r.sovereign === simSovereignty);
    const best = (pool.length > 0 ? pool : catalog)[0];
    const from =
      catalog.find((r) => r.region === simFromRegion) ||
      catalog[catalog.length - 1] ||
      best;
    const estAnnualKwh = Math.max(10, Number(simMonthlyUsd || 0)) * 2.8 * 12;
    const currentKg = Math.round((estAnnualKwh * (from.gCo2 || 200)) / 1000);
    const targetKg = Math.round((estAnnualKwh * (best.gCo2 || 50)) / 1000);
    const savedKg = Math.max(0, currentKg - targetKg);
    const pctSaved = currentKg > 0 ? Math.round((savedKg / currentKg) * 100) : 0;
    const treesEq = Number((savedKg / 21).toFixed(1));
    return { from, best, currentKg, targetKg, savedKg, pctSaved, treesEq, catalog };
  }, [carbonData, simSovereignty, simFromRegion, simMonthlyUsd]);

  const sendCarbonPlanToAutopilot = () => {
    const optimizable = (carbonData?.workloads || []).filter((w) => w.carbonReductionPct >= 15);
    const targetRegion =
      simResult?.best?.region || carbonData?.greenestRegions?.[0]?.region || 'europe-north1';
    const intent =
      optimizable.length > 0
        ? `Migrate ${optimizable.length} carbon-heavy workloads in ${projectId} (${optimizable
            .slice(0, 4)
            .map((w) => `${w.name} -> ${w.recommendedRegion}`)
            .join(', ')}) to achieve ${carbonData?.estAnnualCo2SavedKg || 0} kg CO2/yr savings within sovereign boundaries`
        : `Configure default low-carbon sovereign deployment posture for ${projectId} targeting ${targetRegion} (90%+ CFE) and audit FinOps/Carbon placement`;
    setIntentText(intent);
    switchTab('AUTOPILOT');
    notify('Loaded Carbon-Zero migration objective into Autonomous Cloud Intent Autopilot.');
  };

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

  const AGENTIC_POLICY_TEMPLATES = [
    {
      label: 'Prod Blast-Radius Guard',
      id: 'cp-2027-prod-guard',
      agent: 'cp-ops-agent',
      tools: 'bigquery_execute,gcs_delete,iam_mutate,compute_delete',
      constraint: 'Block destructive production mutations and IAM changes unless approved by a human SRE',
    },
    {
      label: 'EU GDPR / DORA PII Shield',
      id: 'cp-2027-eu-pii-shield',
      agent: 'cp-data-agent',
      tools: 'bigquery_export,gcs_copy,vertex_predict',
      constraint: 'Block any PII or regulated EU customer data export outside european-union sovereign regions',
    },
    {
      label: 'FinOps Spend Cap Guard',
      id: 'cp-2027-finops-cap',
      agent: 'cp-finops-agent',
      tools: 'compute_create,gke_scale,bigquery_query',
      constraint: 'Require human FinOps approval before GPU/TPU provisioning or BigQuery scans exceeding 1TB',
    },
    {
      label: 'MCP Read-Only Allowlist',
      id: 'cp-2027-mcp-readonly',
      agent: 'cp-audit-agent',
      tools: 'mcp_list,mcp_describe,logging_read,monitoring_read',
      constraint: 'Restrict agent strictly to read-only observability MCP tools and deny all write actions',
    },
  ];

  const verifyPolicyCliLive = async () => {
    if (!projectId || !synthesizedPolicyCli) return;
    setPolicyVerifying(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/horizon2027/verify-step`,
        { command: synthesizedPolicyCli }
      );
      setPolicyVerifyRes(data);
      notify(data?.note || `Verified Semantic Governance policy CLI against SDK ${liveSdkVersion}.`);
    } catch (err) {
      fail(err, 'Policy CLI verification failed.');
    } finally {
      setPolicyVerifying(false);
    }
  };

  const exportAgenticHardeningSh = () => {
    const lines = [
      '#!/usr/bin/env bash',
      `# CloudPulse 2027 Agentic Identity & MCP Zero-Trust Hardening Script — Project: ${projectId}`,
      `# Current Zero-Trust Score: ${agenticData?.postureScore ?? 'N/A'}/100`,
      'set -euo pipefail',
      '',
      '# 1. Enable Required Agentic Governance APIs',
      ...((agenticData?.pillars || [])
        .filter((p) => p.enableCommand)
        .map((p) => p.enableCommand)),
      '',
      '# 2. Enforce Model Armor Data-Residency Floor & Semantic Governance Policy',
      ...(agenticData?.hardeningCommands || []),
      synthesizedPolicyCli,
      '',
      '# 3. Over-Privileged Service Account Revocations (review before uncommenting)',
      ...((agenticData?.overPrivilegedSas || []).map(
        (sa) =>
          `# gcloud projects remove-iam-policy-binding ${projectId} --member="${sa.member}" --role="${sa.role}" --quiet`
      )),
    ];
    downloadTextFile(`${projectId}-agentic-zero-trust.sh`, lines.join('\n'), 'text/x-shellscript');
    notify(`Exported ${projectId}-agentic-zero-trust.sh`);
  };

  const exportAgenticDossierMd = () => {
    if (!agenticData) return;
    const md = [
      `# CloudPulse 2027 Agentic Identity & MCP Zero-Trust Dossier — \`${projectId}\``,
      '',
      `- **Scanned At**: ${agenticData.scannedAt || new Date().toISOString()}`,
      `- **Zero-Trust Posture Score**: **${agenticData.postureScore}/100**`,
      `- **Model Armor Data Residency**: ${agenticData.residencyCompliant ? 'COMPLIANT' : 'NOT ENABLED'}`,
      `- **Over-Privileged Non-Human SAs**: ${agenticData.overPrivilegedSas?.length || 0}`,
      '',
      '## 4-Pillar Control Plane Audit',
      '| Pillar | Status | Diagnostic |',
      '|---|---|---|',
      ...(agenticData.pillars || []).map((p) => `| ${p.title} | **${p.status}** | ${p.diagnostic} |`),
      '',
      `## Synthesized AI Semantic Governance Policy (SDK ${liveSdkVersion})`,
      '```bash',
      synthesizedPolicyCli,
      '```',
    ].join('\n');
    downloadTextFile(`${projectId}-agentic-zero-trust-dossier.md`, md, 'text/markdown');
    notify(`Exported ${projectId}-agentic-zero-trust-dossier.md`);
  };

  const sendAgenticGapsToAutopilot = () => {
    const gaps = (agenticData?.pillars || []).filter((p) => p.status !== 'OK' && p.status !== 'EMPTY_OK');
    const intent = `Harden Agentic Identity & MCP Zero-Trust Mesh in ${projectId} (current score ${
      agenticData?.postureScore ?? 0
    }/100): enable Model Armor data-residency, deploy AI Semantic Governance policy "${policyId}", and address ${
      gaps.length
    } control-plane gaps + ${agenticData?.overPrivilegedSas?.length || 0} over-privileged SAs`;
    setIntentText(intent);
    switchTab('AUTOPILOT');
    notify('Loaded Agentic Zero-Trust hardening objective into Autonomous Cloud Intent Autopilot.');
  };

  const synthesizedPolicyCli = useMemo(() => {
    const cleanId = policyId.trim() || 'cp-2027-guard';
    const cleanAgent = policyAgent.trim() || 'cp-ops-agent';
    const cleanConstraint = policyConstraint.replace(/"/g, '\\"').trim();
    const toolsFlag = policyMcpTools.trim() ? ` --mcp-tools=${policyMcpTools.trim()}` : '';
    const ignoreFlag = policyIgnoreConflicts ? ' --ignore-conflicts' : '';
    return `gcloud ai semantic-governance-policies create ${cleanId} --location=${region} --agent=${cleanAgent} --display-name="${cleanId}" --natural-language-constraint="${cleanConstraint}"${toolsFlag}${ignoreFlag} --project=${projectId} --quiet`;
  }, [policyId, policyAgent, policyConstraint, policyMcpTools, policyIgnoreConflicts, region, projectId]);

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
            data: filteredWorkloads.map((w) => ({
              value: [w.cfePct, w.gridCarbonGCo2, w.estMonthlyUsd],
              meta: w,
            })),
          },
        ],
      }
    : null;

  return (
    <div className="space-y-4">
      {/* Top 2027 Horizon Banner (omitted when embedded inside Cloud Innovation or singlePillar) */}
      {!singlePillar && !embedded && (
      <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-blue-500/10 to-emerald-500/10 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[11px] font-extrabold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>2027 HORIZON STUDIO · 10X LIVE CONTROL PLANE</span>
              </span>
              <span className="text-[11px] text-zinc-600 dark:text-zinc-300">
                Project: <strong>{projectId}</strong> · Gemini 4 + SDK {liveSdkVersion}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100">
              The Future of Cloud (2027) — Autonomous Intent Autopilot, 10-Point Cutoff Radar, Carbon-Zero Arbiter &amp; Agentic Zero-Trust
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Every metric, graph, step verification, and exported runbook is computed live from your real Google Cloud project (<code className="font-mono">{projectId}</code>) — zero mocks, 100% gated execution.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label="Target region"
              className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200"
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
      )}

      {/* 5-Pillar Warm-Amber Tab Switcher (omitted only in singlePillar mode) */}
      {!singlePillar && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                  className={`text-xs truncate mt-0.5 ${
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
      )}

      {/* ==================================================================== */}
      {/* PILLAR 1: 10X AUTONOMOUS MULTI-AGENT CLOUD AUTOPILOT                 */}
      {/* ==================================================================== */}
      {activeTab === 'AUTOPILOT' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Autonomous Cloud Intent Autopilot (Live Grounding + Step Verifier + .sh Runbook)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {autopilotData?.plan?.steps?.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={runningAllReadOnly}
                    onClick={runAllReadOnlySteps}
                    data-feature-id="H2027_AUTOPILOT_RUN_ALL_RO"
                    className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{runningAllReadOnly ? 'Discovering...' : 'Run All Read-Only'}</span>
                  </button>
                  {Object.values(stepOutputMap).some((o) => o?.stdout) && (
                    <button
                      type="button"
                      disabled={autopilotBusy}
                      onClick={refinePlanWithLiveOutputs}
                      data-feature-id="H2027_AUTOPILOT_REFINE_PLAN"
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Refine Plan with Live Output</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={verifyingAll}
                    onClick={verifyAllAutopilotSteps}
                    data-testid="h2027-verify-all-btn"
                    data-feature-id="H2027_AUTOPILOT_VERIFY_ALL"
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{verifyingAll ? 'Verifying All...' : `Verify All (SDK ${liveSdkVersion})`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportCloudBuildYaml}
                    data-feature-id="H2027_AUTOPILOT_EXPORT_CB"
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Cloud Build .yaml</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportAutopilotRunbook}
                    data-feature-id="H2027_BTN_EXPORT_RUNBOOK"
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export .sh (+Rollback)</span>
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={autopilotBusy || !intentText.trim()}
                onClick={() => runAutopilot()}
                data-feature-id="H2027_BTN_SYNTHESIZE_PLAN"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{autopilotBusy ? 'Synthesizing Live Plan...' : 'Synthesize Live Execution Plan'}</span>
              </button>
            </div>
          </div>

          <ZeroSniffingWebCryptoEnclaveBar
            projectId={projectId}
            compact
            selectedModel={aiModel}
            onChangeModel={setAiModel}
            preferredProvider={aiPreferredProvider}
            onChangePreferredProvider={setAiPreferredProvider}
            onShowToast={notify}
          />

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_INTENTS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                data-feature-id="H2027_BTN_INTENT_PRESET"
                onClick={() => setIntentText(sample)}
                className="px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer"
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

          {planHistory.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-zinc-500 font-bold">Recent Plans:</span>
              {planHistory.map((h, i) => (
                <button
                  key={`${h.generatedAt}-${i}`}
                  type="button"
                  data-feature-id="H2027_AUTOPILOT_HISTORY_ITEM"
                  onClick={() => {
                    setIntentText(h.intent);
                    setAutopilotData(h.data);
                    setStepVerifyMap({});
                    setStepOutputMap({});
                    const sel = {};
                    for (const st of h.data?.plan?.steps || []) sel[st.id] = true;
                    setSelectedStepIds(sel);
                  }}
                  className="px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  {h.intent.slice(0, 38)}… ({h.stepCount} steps)
                </button>
              ))}
            </div>
          )}

          {autopilotData && (
            <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              {/* 4-Metric Pre-Flight Readiness & Time-Machine Seal Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                <div className="p-4.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
                  <div className="text-xs text-zinc-500">Risk Level</div>
                  <div
                    className={`text-sm font-extrabold ${
                      autopilotData.plan?.riskLevel === 'HIGH'
                        ? 'text-rose-500'
                        : autopilotData.plan?.riskLevel === 'MEDIUM'
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                    }`}
                  >
                    {autopilotData.plan?.riskLevel || 'LOW'}
                  </div>
                </div>
                <div className="p-4.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
                  <div className="text-xs text-zinc-500">Step Safety Mix</div>
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    {(autopilotData.plan?.steps || []).filter((s) => !s.mutating).length} RO ·{' '}
                    {(autopilotData.plan?.steps || []).filter((s) => s.mutating).length} Mutating
                  </div>
                </div>
                <div className="p-4.5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04]">
                  <div className="text-xs text-zinc-500">SDK {liveSdkVersion} Verification</div>
                  <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {Object.values(stepVerifyMap).filter((v) => v?.verified).length}/
                    {(autopilotData.plan?.steps || []).length} Verified
                  </div>
                </div>
                <div className="p-4.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.05] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-zinc-500">Time-Machine Seal</div>
                    <div className="text-xs font-extrabold text-amber-700 dark:text-amber-300 truncate">
                      {timeMachineSeal?.fingerprint
                        ? `SHA:${timeMachineSeal.fingerprint.slice(0, 10)}`
                        : 'Not Sealed Yet'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sealingTm}
                    onClick={sealTimeMachineBaseline}
                    data-feature-id="H2027_AUTOPILOT_SEAL_TM"
                    className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {sealingTm ? 'Sealing...' : timeMachineSeal ? 'Re-Seal' : 'Seal Now'}
                  </button>
                </div>
              </div>

              {/* Live Estate Grounding Strip */}
              {autopilotData.liveEstate?.counts && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-zinc-500 font-bold">Live Grounded Estate:</span>
                  {Object.entries(autopilotData.liveEstate.counts).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                    >
                      {k}: <strong>{v}</strong>
                    </span>
                  ))}
                  {typeof autopilotData.plan?.estimatedMonthlySavingsUsd === 'number' && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold">
                      Est. Savings: ${autopilotData.plan.estimatedMonthlySavingsUsd}/mo
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {autopilotData.plan?.executiveSummary}
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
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
                {(autopilotData.plan?.steps || []).map((st) => {
                  const vRes = stepVerifyMap[st.id];
                  const outRes = stepOutputMap[st.id];
                  const isChecked = selectedStepIds[st.id] !== false;
                  return (
                    <div
                      key={st.id}
                      className={`p-3 rounded-xl border transition-colors space-y-1.5 ${
                        isChecked
                          ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60'
                          : 'border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/30 dark:bg-zinc-950/30 opacity-65'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            data-feature-id="H2027_AUTOPILOT_STEP_SELECT"
                            onChange={(e) =>
                              setSelectedStepIds((prev) => ({ ...prev, [st.id]: e.target.checked }))
                            }
                            title="Include step in exported .sh runbook"
                            className="rounded border-zinc-400 accent-amber-500 cursor-pointer"
                          />
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-extrabold">
                            {st.id} · {st.phase}
                          </span>
                          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                            {st.title}
                          </span>
                          {st.mutating ? (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[11px] font-bold">
                              MUTATING
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-700 dark:text-sky-300 text-[11px] font-bold">
                              READ-ONLY
                            </span>
                          )}
                          {vRes && (
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold ${
                                vRes.verified
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                              {vRes.verified ? `VERIFIED (${vRes.durationMs}ms)` : 'CHECK CLI'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            data-feature-id="H2027_BTN_VERIFY_STEP"
                            disabled={verifyingStepId === st.id}
                            onClick={() => verifyAutopilotStep(st)}
                            className="px-2 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {verifyingStepId === st.id ? 'Verifying...' : 'Verify Live'}
                          </button>
                          {!st.mutating && (
                            <button
                              type="button"
                              data-feature-id="H2027_AUTOPILOT_RUN_READONLY"
                              disabled={runningReadOnlyId === st.id}
                              onClick={() => runReadOnlyAutopilotStep(st)}
                              className="px-2 py-0.5 rounded border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              {runningReadOnlyId === st.id ? 'Running...' : 'Run Read-Only'}
                            </button>
                          )}
                          {typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              data-feature-id="H2027_BTN_RUN_SHELL"
                              onClick={() => onRunInShell(getEffectiveCommand(st))}
                              className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold cursor-pointer"
                            >
                              $ Shell
                            </button>
                          )}
                          <button
                            type="button"
                            data-feature-id="H2027_AUTOPILOT_EDIT_CLI"
                            onClick={() =>
                              setEditingStepId((cur) => (cur === st.id ? '' : st.id))
                            }
                            className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 text-xs font-bold cursor-pointer"
                          >
                            {editingStepId === st.id ? 'Done Edit' : 'Edit CLI'}
                          </button>
                          <button
                            type="button"
                            data-feature-id="H2027_BTN_COPY_CLI"
                            onClick={() => copyCli(getEffectiveCommand(st), st.id)}
                            className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold cursor-pointer"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{st.rationale}</p>
                      {editingStepId === st.id ? (
                        <div className="space-y-1">
                          <textarea
                            rows={2}
                            value={getEffectiveCommand(st)}
                            onChange={(e) =>
                              setEditedCommands((prev) => ({ ...prev, [st.id]: e.target.value }))
                            }
                            className="w-full p-2 rounded bg-zinc-950 border border-amber-500/60 text-emerald-300 font-mono text-xs"
                          />
                          {editedCommands[st.id] !== undefined && editedCommands[st.id] !== st.command && (
                            <button
                              type="button"
                              data-feature-id="H2027_AUTOPILOT_EDIT_CLI"
                              onClick={() =>
                                setEditedCommands((prev) => {
                                  const next = { ...prev };
                                  delete next[st.id];
                                  return next;
                                })
                              }
                              className="text-xs text-amber-500 hover:underline cursor-pointer"
                            >
                              Reset command to original
                            </button>
                          )}
                        </div>
                      ) : (
                        <pre className="p-2 rounded bg-zinc-950 text-emerald-300 font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                          {getEffectiveCommand(st)}
                        </pre>
                      )}
                      {st.rollbackCommand && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.04] text-xs">
                          <div className="min-w-0 text-rose-700 dark:text-rose-300 break-all">
                            <span className="font-extrabold">Rollback:</span> {st.rollbackCommand}
                          </div>
                          <button
                            type="button"
                            data-feature-id="H2027_AUTOPILOT_COPY_ROLLBACK"
                            onClick={() => copyCli(st.rollbackCommand, `${st.id} rollback`)}
                            className="px-2 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-bold cursor-pointer shrink-0"
                          >
                            Copy Rollback
                          </button>
                        </div>
                      )}
                      {outRes && (
                        <div className="rounded-lg border border-sky-500/30 bg-zinc-950 p-4.5 space-y-1 font-mono text-xs">
                          <div className="flex items-center justify-between text-sky-300 font-bold">
                            <span>
                              Live Read-Only Output ({outRes.success ? 'EXIT 0' : 'NON-ZERO'} ·{' '}
                              {outRes.durationMs}ms)
                            </span>
                          </div>
                          <pre className="text-zinc-200 overflow-x-auto max-h-48 whitespace-pre-wrap">
                            {outRes.stdout || outRes.stderr || '(no output)'}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 2: 10X 2027 READINESS & DEPRECATION RADAR                     */}
      {/* ==================================================================== */}
      {activeTab === 'READINESS_2027' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                2027 Readiness Score ({readinessData?.checks?.length || 10} Live Checks)
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {readinessData?.checks?.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={sendRadarBlockersToAutopilot}
                      data-feature-id="H2027_RADAR_SEND_AUTOPILOT"
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 px-2 py-1 text-xs font-bold cursor-pointer"
                    >
                      <Bot className="w-3 h-3" />
                      <span>Plan in Autopilot</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportReadinessRemediationSh}
                      data-feature-id="H2027_RADAR_EXPORT_SH"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-1 text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Fix .sh</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportReadinessCalendarIcs}
                      data-feature-id="H2027_RADAR_EXPORT_ICS"
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2 py-1 text-xs font-bold cursor-pointer"
                    >
                      <CalendarClock className="w-3 h-3" />
                      <span>.ics</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportReadinessCsv}
                      data-feature-id="H2027_RADAR_EXPORT_CSV"
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2 py-1 text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>.csv</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportReadinessDossier}
                      data-feature-id="H2027_BTN_EXPORT_DOSSIER"
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2 py-1 text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>.md</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={readinessBusy}
                  onClick={runReadinessRadar}
                  data-feature-id="H2027_BTN_RUN_READINESS"
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${readinessBusy ? 'animate-spin' : ''}`} />
                  <span>Rescan</span>
                </button>
              </div>
            </div>
            {readinessGaugeOption ? (
              <EChartWrapper option={readinessGaugeOption} style={{ height: 210 }} />
            ) : (
              <div className="h-[210px] flex items-center justify-center text-xs text-zinc-500">
                {readinessBusy ? 'Auditing live GCP project...' : 'Click Rescan to audit'}
              </div>
            )}
            {readinessData && (
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <button
                  type="button"
                  data-feature-id="H2027_RADAR_FILTER"
                  onClick={() => setReadinessFilter((f) => (f === 'READY' ? 'ALL' : 'READY'))}
                  className={`p-2 rounded-lg bg-emerald-500/10 border cursor-pointer transition-all ${
                    readinessFilter === 'READY'
                      ? 'border-emerald-500 ring-1 ring-emerald-500'
                      : 'border-emerald-500/30 hover:border-emerald-500/60'
                  }`}
                >
                  <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {readinessData.readyCount}
                  </div>
                  <div className="text-xs text-zinc-500">Ready</div>
                </button>
                <button
                  type="button"
                  data-feature-id="H2027_RADAR_FILTER"
                  onClick={() => setReadinessFilter((f) => (f === 'WARNING' ? 'ALL' : 'WARNING'))}
                  className={`p-2 rounded-lg bg-amber-500/10 border cursor-pointer transition-all ${
                    readinessFilter === 'WARNING'
                      ? 'border-amber-500 ring-1 ring-amber-500'
                      : 'border-amber-500/30 hover:border-amber-500/60'
                  }`}
                >
                  <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    {readinessData.warningCount}
                  </div>
                  <div className="text-xs text-zinc-500">Watch</div>
                </button>
                <button
                  type="button"
                  data-feature-id="H2027_RADAR_FILTER"
                  onClick={() =>
                    setReadinessFilter((f) => (f === 'ACTION_REQUIRED' ? 'ALL' : 'ACTION_REQUIRED'))
                  }
                  className={`p-2 rounded-lg bg-rose-500/10 border cursor-pointer transition-all ${
                    readinessFilter === 'ACTION_REQUIRED'
                      ? 'border-rose-500 ring-1 ring-rose-500'
                      : 'border-rose-500/30 hover:border-rose-500/60'
                  }`}
                >
                  <div className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                    {readinessData.actionCount}
                  </div>
                  <div className="text-xs text-zinc-500">Action</div>
                </button>
              </div>
            )}
            {readinessTimelineOption && (
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
                <div className="text-xs font-bold text-zinc-500">
                  2027 Cutoff Runway (Days Remaining)
                </div>
                <EChartWrapper option={readinessTimelineOption} style={{ height: 220 }} />
              </div>
            )}
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                Live 2027 Platform Cutoff &amp; Deprecation Matrix ({projectId})
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {['ALL', 'ACTION_REQUIRED', 'WARNING', 'READY'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    data-feature-id="H2027_RADAR_FILTER"
                    onClick={() => setReadinessFilter(st)}
                    className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                      readinessFilter === st
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {st === 'ACTION_REQUIRED' ? 'ACTION' : st}
                  </button>
                ))}
                <select
                  aria-label="Filter by Category"
                  value={readinessCategory}
                  onChange={(e) => setReadinessCategory(e.target.value)}
                  data-feature-id="H2027_RADAR_CATEGORY"
                  className="px-2 py-0.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-bold cursor-pointer"
                >
                  {readinessCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  data-feature-id="H2027_RADAR_SORT"
                  onClick={() =>
                    setReadinessSort((s) => (s === 'DEADLINE' ? 'SEVERITY' : 'DEADLINE'))
                  }
                  className="px-2 py-0.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-bold cursor-pointer"
                >
                  Sort: {readinessSort === 'DEADLINE' ? 'Cutoff Date' : 'Severity'}
                </button>
              </div>
            </div>
            {filteredReadinessChecks.map((c) => (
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
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {c.daysRemaining != null && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-extrabold">
                        T-{c.daysRemaining}d
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      {c.deadline}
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
                    {typeof onNavigateTab === 'function' && c.ownerTab && (
                      <button
                        type="button"
                        data-feature-id="H2027_BTN_OPEN_STUDIO"
                        onClick={() => onNavigateTab(c.ownerTab)}
                        className="px-1.5 py-0.5 rounded bg-blue-600/15 hover:bg-blue-600/25 text-blue-700 dark:text-blue-300 border border-blue-500/30 font-bold cursor-pointer"
                      >
                        Open Studio →
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">{c.detail}</p>
                {Array.isArray(c.affectedResources) && c.affectedResources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 text-xs">
                    <span className="text-zinc-500 font-bold">Detected:</span>
                    {c.affectedResources.map((resName, idx) => (
                      <span
                        key={idx}
                        className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300"
                      >
                        {resName}
                      </span>
                    ))}
                  </div>
                )}
                {c.remediationCli && (
                  <div className="flex items-center justify-between gap-2 p-2 rounded bg-zinc-950 text-emerald-300 font-mono text-xs">
                    <code className="truncate">{c.remediationCli}</code>
                    <div className="flex items-center gap-1 shrink-0">
                      {/^gcloud\s+.*\b(list|describe|get-iam-policy|search|version)\b/.test(
                        c.remediationCli
                      ) && (
                        <button
                          type="button"
                          disabled={radarRunningId === c.id}
                          data-feature-id="H2027_RADAR_RUN_AUDIT"
                          onClick={() => runRadarReadOnlyAudit(c)}
                          className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 font-bold cursor-pointer disabled:opacity-50"
                        >
                          {radarRunningId === c.id ? 'Auditing...' : 'Run Audit'}
                        </button>
                      )}
                      {typeof onRunInShell === 'function' && (
                        <button
                          type="button"
                          data-feature-id="H2027_BTN_RUN_SHELL"
                          onClick={() => onRunInShell(c.remediationCli)}
                          className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 font-bold cursor-pointer"
                        >
                          $ Shell
                        </button>
                      )}
                      <button
                        type="button"
                        data-feature-id="H2027_BTN_COPY_CLI"
                        onClick={() => copyCli(c.remediationCli, c.id)}
                        className="px-2 py-0.5 rounded bg-zinc-800 text-white cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}
                {radarOutputMap[c.id] && (
                  <div className="rounded-lg border border-sky-500/30 bg-zinc-950 p-4 font-mono text-xs">
                    <div className="text-sky-300 font-bold mb-1">
                      Live Audit Output ({radarOutputMap[c.id].success ? 'EXIT 0' : 'NON-ZERO'} ·{' '}
                      {radarOutputMap[c.id].durationMs}ms)
                    </div>
                    <pre className="text-zinc-200 overflow-x-auto max-h-40 whitespace-pre-wrap">
                      {radarOutputMap[c.id].stdout || radarOutputMap[c.id].stderr || '(empty output)'}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 3: 10X CARBON-ZERO & SOVEREIGN AI FINOPS ARBITER              */}
      {/* ==================================================================== */}
      {activeTab === 'CARBON_SOVEREIGN' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  Live Workload Carbon × CFE% Placement Matrix ({filteredWorkloads.length} Shown)
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={sendCarbonPlanToAutopilot}
                    data-feature-id="H2027_CARBON_SEND_AUTOPILOT"
                    className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 px-2.5 py-1 text-xs font-bold cursor-pointer"
                  >
                    <Bot className="w-3 h-3" />
                    <span>Plan in Autopilot</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportCarbonEsgReport}
                    data-feature-id="H2027_CARBON_ESG_MD"
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>ESG .md</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportCarbonMigrationPlan}
                    data-feature-id="H2027_BTN_EXPORT_CARBON"
                    className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-1 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Export .sh Plan</span>
                  </button>
                  <button
                    type="button"
                    disabled={carbonBusy}
                    onClick={() => runCarbonArbiter(true)}
                    data-feature-id="H2027_CARBON_SYNC_LIVE"
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${carbonBusy ? 'animate-spin' : ''}`} />
                    <span>Sync Google Carbon CSV</span>
                  </button>
                  <button
                    type="button"
                    disabled={carbonBusy}
                    onClick={() => runCarbonArbiter(false)}
                    data-feature-id="H2027_BTN_RUN_CARBON"
                    className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${carbonBusy ? 'animate-spin' : ''}`} />
                    <span>Scan Estate</span>
                  </button>
                </div>
              </div>

              {/* Sovereignty Policy Filter Pills */}
              <div className="flex flex-wrap gap-1.5 text-xs">
                {[
                  { id: 'ALL', label: 'All Workloads' },
                  { id: 'EU', label: 'EU Sovereign' },
                  { id: 'US', label: 'US Sovereign' },
                  { id: 'OPTIMIZABLE', label: 'Optimizable (-15%+ CO₂)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    data-feature-id="H2027_BTN_CARBON_FILTER"
                    onClick={() => setCarbonFilter(f.id)}
                    className={`px-2.5 py-1 rounded-md border font-bold cursor-pointer ${
                      carbonFilter === f.id
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {carbonChartOption ? (
                <EChartWrapper option={carbonChartOption} style={{ height: 230 }} />
              ) : (
                <div className="h-[230px] flex items-center justify-center text-xs text-zinc-500">
                  {carbonBusy ? 'Scanning deployed regions...' : 'No workloads scanned yet'}
                </div>
              )}
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  Top 2027 Ultra-Low-Carbon Sovereign Regions
                </h3>
                {carbonData?.carbonDataset && (
                  <span
                    title={`Source: ${carbonData.carbonDataset.source} · SHA-256: ${carbonData.carbonDataset.contentSha} · Synced: ${carbonData.carbonDataset.syncedAt || 'baseline'}`}
                    className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold"
                  >
                    Live Google Carbon CSV · SHA:{carbonData.carbonDataset.contentSha?.slice(0, 8)} · {carbonData.carbonDataset.regionCount} regions
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {carbonData?.avgCfePct ?? '—'}%
                  </div>
                  <div className="text-xs text-zinc-500">Avg CFE%</div>
                </div>
                <div className="p-4 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    {carbonData?.avgGridCo2 ?? '—'}
                  </div>
                  <div className="text-xs text-zinc-500">Avg gCO₂</div>
                </div>
                <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30">
                  <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    {carbonData?.optimizableCount ?? 0}
                  </div>
                  <div className="text-xs text-zinc-500">Optimizable</div>
                </div>
                <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {carbonData?.estAnnualCo2SavedKg ?? 0}kg
                  </div>
                  <div className="text-xs text-zinc-500">CO₂ Saved/yr</div>
                </div>
              </div>
              <div className="space-y-1.5 text-[11px]">
                {(carbonData?.greenestRegions || []).map((r) => (
                  <div
                    key={r.region}
                    className="flex items-center justify-between gap-2 p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800"
                  >
                    <div className="truncate">
                      <strong className="text-zinc-900 dark:text-zinc-100">{r.region}</strong>{' '}
                      <span className="text-zinc-500">({r.label} · {r.sovereign})</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        {r.cfe}% CFE · {r.gCo2}g
                      </span>
                      <button
                        type="button"
                        data-feature-id="H2027_BTN_SET_DEFAULT_REGION"
                        onClick={() =>
                          copyCli(
                            `gcloud config set compute/region ${r.region} --quiet`,
                            `default region ${r.region}`
                          )
                        }
                        className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-bold cursor-pointer"
                      >
                        Set Default
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive What-If Sovereign Placement & Carbon Savings Simulator */}
          {simResult && (
            <div
              data-feature-id="H2027_CARBON_SIMULATOR"
              className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.04] dark:bg-emerald-950/15 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-emerald-500" />
                  <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                    Interactive What-If Sovereign Carbon Placement Simulator (CSRD / ISO-14064)
                  </h4>
                </div>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Cleanest in {simSovereignty}: {simResult.best.region} ({simResult.best.cfe}% CFE · {simResult.best.gCo2}g CO₂/kWh)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs items-end">
                <div className="md:col-span-3">
                  <label className="block text-xs text-zinc-500 mb-1">Sovereignty Boundary</label>
                  <select
                    value={simSovereignty}
                    onChange={(e) => setSimSovereignty(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                  >
                    <option value="EU">EU Sovereign (GDPR/DORA)</option>
                    <option value="US">US Sovereign (FedRAMP)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="CH">Switzerland (CH)</option>
                    <option value="APAC">Asia-Pacific (APAC)</option>
                    <option value="ALL">Global (Unrestricted)</option>
                  </select>
                </div>
                <div className="md:col-span-4">
                  <label className="block text-xs text-zinc-500 mb-1">Baseline / Current Region</label>
                  <select
                    value={simFromRegion}
                    onChange={(e) => setSimFromRegion(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                  >
                    {simResult.catalog.map((r) => (
                      <option key={r.region} value={r.region}>
                        {r.region} — {r.label} ({r.cfe}% CFE · {r.gCo2}g)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-zinc-500 mb-1">Monthly Spend ($)</label>
                  <input
                    type="number"
                    min={10}
                    max={500000}
                    value={simMonthlyUsd}
                    onChange={(e) => setSimMonthlyUsd(Number(e.target.value) || 100)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="md:col-span-3 flex items-center justify-between gap-2 p-4 rounded-lg bg-white/80 dark:bg-zinc-950/70 border border-emerald-500/30">
                  <div>
                    <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      -{simResult.savedKg} kg CO₂/yr ({simResult.pctSaved}%)
                    </div>
                    <div className="text-xs text-zinc-500">
                      ≈ {simResult.treesEq} trees/yr · {simResult.from.region} → {simResult.best.region}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {filteredWorkloads.length > 0 && (
            <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 overflow-x-auto">
              <table className="w-full text-left text-[11px]">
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
                  {filteredWorkloads.slice(0, 25).map((w) => (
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
                          <div className="flex items-center gap-1.5">
                            {typeof onRunInShell === 'function' && (
                              <button
                                type="button"
                                data-feature-id="H2027_BTN_RUN_SHELL"
                                onClick={() => onRunInShell(w.migrationCli)}
                                className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-xs font-bold cursor-pointer"
                              >
                                $ Shell
                              </button>
                            )}
                            <button
                              type="button"
                              data-feature-id="H2027_BTN_COPY_CLI"
                              onClick={() => copyCli(w.migrationCli, `${w.name} migration`)}
                              className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-bold cursor-pointer"
                            >
                              Copy
                            </button>
                          </div>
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
      {/* PILLAR 4: 10X AGENTIC IDENTITY & MCP ZERO-TRUST MESH AUDITOR         */}
      {/* ==================================================================== */}
      {activeTab === 'AGENTIC_MESH' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                  2027 Agentic Identity &amp; MCP Zero-Trust Mesh Auditor
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {agenticData && (
                  <>
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
                      Zero-Trust Score: {agenticData.postureScore}/100
                    </span>
                    <button
                      type="button"
                      onClick={sendAgenticGapsToAutopilot}
                      data-feature-id="H2027_AGENTIC_SEND_AUTOPILOT"
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Plan in Autopilot</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportAgenticHardeningSh}
                      data-feature-id="H2027_AGENTIC_EXPORT_SH"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Hardening .sh</span>
                    </button>
                    <button
                      type="button"
                      onClick={exportAgenticDossierMd}
                      data-feature-id="H2027_AGENTIC_EXPORT_MD"
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Dossier .md</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  disabled={agenticBusy}
                  onClick={runAgenticAudit}
                  data-feature-id="H2027_BTN_RUN_AGENTIC"
                  className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${agenticBusy ? 'animate-spin' : ''}`} />
                  <span>{agenticBusy ? 'Auditing...' : 'Audit Agentic Mesh'}</span>
                </button>
              </div>
            </div>

            {/* Zero-Trust Posture Progress Strip & 3 Actionable KPI Cards */}
            {agenticData && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/50">
                <div
                  data-feature-id="H2027_AGENTIC_KPI_SCORE"
                  className="lg:col-span-4 flex flex-col justify-center space-y-1.5 pr-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-700 dark:text-zinc-300">
                      Agentic Zero-Trust Maturity
                    </span>
                    <span className="font-extrabold text-amber-600 dark:text-amber-400">
                      {agenticData.postureScore}/100
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        agenticData.postureScore >= 80
                          ? 'bg-emerald-500'
                          : agenticData.postureScore >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(4, Math.min(100, agenticData.postureScore || 0))}%` }}
                    />
                  </div>
                  <div className="text-xs text-zinc-500">
                    Hover any card for details · click actions to harden live
                  </div>
                </div>
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left">
                  <div
                    data-feature-id="H2027_AGENTIC_KPI_CONTROLS"
                    className="flex flex-col justify-between p-4.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-500">Controls Active</div>
                      <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                        {(agenticData.pillars || []).filter((p) => p.status === 'OK' || p.status === 'EMPTY_OK').length}/
                        {(agenticData.pillars || []).length} Pillars Ready
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={agenticBusy}
                      onClick={runAgenticAudit}
                      data-feature-id="H2027_BTN_RUN_AGENTIC"
                      className="mt-2 self-start text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Re-scan Controls ↻
                    </button>
                  </div>

                  <div
                    data-feature-id="H2027_AGENTIC_KPI_ARMOR"
                    className={`flex flex-col justify-between p-4.5 rounded-lg bg-white dark:bg-zinc-950 border transition-colors ${
                      agenticData.residencyCompliant
                        ? 'border-emerald-500/35 hover:border-emerald-500/60'
                        : 'border-amber-500/40 hover:border-amber-500/70'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-500">
                        Model Armor Data Residency
                      </div>
                      <div
                        className={`text-sm font-extrabold ${
                          agenticData.residencyCompliant
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {agenticData.residencyCompliant ? 'ENFORCED' : 'NOT ENFORCED'}
                      </div>
                    </div>
                    {!agenticData.residencyCompliant && typeof onRunInShell === 'function' ? (
                      <button
                        type="button"
                        data-feature-id="H2027_BTN_RUN_SHELL"
                        onClick={() =>
                          onRunInShell(
                            `gcloud model-armor floorsettings update --full-uri=projects/${projectId}/locations/global/floorSetting --data-residency-compliant --quiet`
                          )
                        }
                        className="mt-2 self-start px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Enforce in Shell →
                      </button>
                    ) : (
                      <span className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        Sovereign guardrail active
                      </span>
                    )}
                  </div>

                  <div
                    data-feature-id="H2027_AGENTIC_KPI_BROAD_SA"
                    className={`flex flex-col justify-between p-4.5 rounded-lg bg-white dark:bg-zinc-950 border transition-colors ${
                      (agenticData.overPrivilegedSas?.length || 0) === 0
                        ? 'border-emerald-500/35 hover:border-emerald-500/60'
                        : 'border-rose-500/40 hover:border-rose-500/70'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-500">
                        Broad Non-Human SAs
                      </div>
                      <div
                        className={`text-sm font-extrabold ${
                          (agenticData.overPrivilegedSas?.length || 0) === 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {agenticData.overPrivilegedSas?.length || 0} Holding Owner/Editor
                      </div>
                    </div>
                    {(agenticData.overPrivilegedSas?.length || 0) > 0 &&
                    typeof onRunInShell === 'function' ? (
                      <button
                        type="button"
                        data-feature-id="H2027_BTN_RUN_SHELL"
                        onClick={() => {
                          const sa = agenticData.overPrivilegedSas[0];
                          onRunInShell(
                            `gcloud projects remove-iam-policy-binding ${projectId} --member="${sa.member}" --role="${sa.role}" --quiet`
                          );
                        }}
                        className="mt-2 self-start px-2 py-0.5 rounded bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Revoke Top SA →
                      </button>
                    ) : (
                      <span className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        Least-privilege compliant
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Guided "What To Do Next" Action Queue (Computed from Live Audit) */}
            {agenticData && (() => {
              const nextActions = [];
              if (Array.isArray(agenticData.overPrivilegedSas) && agenticData.overPrivilegedSas.length > 0) {
                const topSa = agenticData.overPrivilegedSas[0];
                nextActions.push({
                  id: 'ACTION_REVOKE_SA',
                  priority: 'CRITICAL',
                  title: `Remove standing ${topSa.role} from ${topSa.member}`,
                  why: 'Non-human identities with Owner/Editor allow full lateral movement if an agent or key is compromised.',
                  cli: `gcloud projects remove-iam-policy-binding ${projectId} --member="${topSa.member}" --role="${topSa.role}" --quiet`,
                  ctaLabel: '$ Revoke in Shell',
                });
              }
              if (!agenticData.residencyCompliant) {
                nextActions.push({
                  id: 'ACTION_MODEL_ARMOR',
                  priority: 'HIGH',
                  title: 'Enforce Model Armor Data-Residency Guardrail',
                  why: 'Blocks prompt injection and prevents sensitive PII from leaving your sovereign boundary.',
                  cli: `gcloud model-armor floorsettings update --full-uri=projects/${projectId}/locations/global/floorSetting --data-residency-compliant --quiet`,
                  ctaLabel: '$ Enforce in Shell',
                });
              }
              const disabledPillars = (agenticData.pillars || []).filter((p) => p.enableCommand);
              for (const dp of disabledPillars.slice(0, 2)) {
                nextActions.push({
                  id: `ACTION_ENABLE_${dp.id}`,
                  priority: 'MEDIUM',
                  title: `Enable ${dp.title} API`,
                  why: dp.diagnostic,
                  cli: dp.enableCommand,
                  ctaLabel: '$ Enable API',
                });
              }
              nextActions.push({
                id: 'ACTION_DEPLOY_POLICY',
                priority: 'RECOMMENDED',
                title: `Deploy AI Semantic Governance Policy ("${policyId}")`,
                why: 'Enforces natural-language guardrails on MCP tools before agents can mutate production resources.',
                cli: synthesizedPolicyCli,
                ctaLabel: '$ Deploy Policy',
              });

              return (
                <div
                  data-feature-id="H2027_AGENTIC_NEXT_ACTION"
                  className="rounded-xl border border-amber-500/40 bg-amber-500/[0.04] dark:bg-amber-950/15 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-[11px] font-extrabold">
                        !
                      </span>
                      <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                        Start Here — Recommended Next Actions ({nextActions.length} Steps to Reach 100/100)
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      Ordered by highest security impact · 1-click shell dispatch
                    </span>
                  </div>
                  <div className="space-y-2">
                    {nextActions.map((act, idx) => (
                      <div
                        key={act.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-4.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50 transition-colors"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-zinc-200 dark:bg-zinc-800 text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">
                              {idx + 1}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-extrabold ${
                                act.priority === 'CRITICAL'
                                  ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                                  : act.priority === 'HIGH'
                                  ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                                  : 'bg-blue-500/20 text-blue-700 dark:text-blue-300'
                              }`}
                            >
                              {act.priority}
                            </span>
                            <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                              {act.title}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 pl-6">
                            {act.why}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
                          {typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              data-feature-id="H2027_BTN_RUN_SHELL"
                              onClick={() => onRunInShell(act.cli)}
                              className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold cursor-pointer"
                            >
                              {act.ctaLabel}
                            </button>
                          )}
                          <button
                            type="button"
                            data-feature-id="H2027_BTN_COPY_CLI"
                            onClick={() => copyCli(act.cli, act.title)}
                            className="px-2 py-1 rounded-md bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold cursor-pointer"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {agenticData?.mermaidGraph && (
              <MermaidArchitectureDiagram
                title="Agentic Zero-Trust Control Plane Graph"
                code={agenticData.mermaidGraph}
                defaultExpanded={false}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {(agenticData?.pillars || []).map((p) => {
                const isHealthy = p.status === 'OK' || p.status === 'EMPTY_OK';
                return (
                  <div
                    key={p.id}
                    className={`flex flex-col justify-between p-3.5 rounded-xl border border-l-4 transition-all hover:shadow-md text-[11px] ${
                      isHealthy
                        ? 'border-zinc-200 dark:border-zinc-800 border-l-emerald-500 bg-emerald-500/[0.03] dark:bg-emerald-950/15 hover:border-emerald-500/60'
                        : 'border-zinc-200 dark:border-zinc-800 border-l-amber-500 bg-amber-500/[0.03] dark:bg-amber-950/15 hover:border-amber-500/60'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-extrabold text-zinc-900 dark:text-zinc-100 leading-snug">
                          {p.title}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-xs font-extrabold shrink-0 ${
                            isHealthy
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {p.diagnostic}
                      </div>
                    </div>
                    {p.enableCommand && (
                      <div className="flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-zinc-200/70 dark:border-zinc-800/70">
                        {typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            data-feature-id="H2027_BTN_RUN_SHELL"
                            onClick={() => onRunInShell(p.enableCommand)}
                            className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            $ Enable API
                          </button>
                        )}
                        <button
                          type="button"
                          data-feature-id="H2027_BTN_COPY_CLI"
                          onClick={() => copyCli(p.enableCommand, p.serviceApi)}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                        >
                          Copy CLI
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Live Over-Privileged Service Accounts Table */}
            {Array.isArray(agenticData?.overPrivilegedSas) && agenticData.overPrivilegedSas.length > 0 && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/5 space-y-2 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-rose-700 dark:text-rose-300">
                    Over-Privileged Non-Human Service Accounts ({agenticData.overPrivilegedSas.length} Holding Owner/Editor)
                  </span>
                  {typeof onNavigateTab === 'function' && (
                    <button
                      type="button"
                      data-feature-id="H2027_BTN_OPEN_STUDIO"
                      onClick={() => onNavigateTab('SOVEREIGN_STUDIO')}
                      className="px-2 py-0.5 rounded bg-blue-600/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-bold cursor-pointer"
                    >
                      Open IAM Surgeon →
                    </button>
                  )}
                </div>
                <div className="space-y-1.5">
                  {agenticData.overPrivilegedSas.slice(0, 8).map((sa, idx) => {
                    const revokeCli = `gcloud projects remove-iam-policy-binding ${projectId} --member="${sa.member}" --role="${sa.role}" --quiet`;
                    return (
                      <div
                        key={`${sa.member}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-lg bg-white/80 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800"
                      >
                        <div className="truncate">
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">{sa.member}</span>{' '}
                          <span className="text-rose-600 dark:text-rose-400">({sa.role})</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {typeof onRunInShell === 'function' && (
                            <button
                              type="button"
                              data-feature-id="H2027_BTN_RUN_SHELL"
                              onClick={() => onRunInShell(revokeCli)}
                              className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold cursor-pointer"
                            >
                              $ Revoke in Shell
                            </button>
                          )}
                          <button
                            type="button"
                            data-feature-id="H2027_BTN_COPY_CLI"
                            onClick={() => copyCli(revokeCli, 'revoke binding CLI')}
                            className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-xs font-bold cursor-pointer"
                          >
                            Copy Revoke CLI
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2-Column Interactive SDK AI Semantic Governance Policy Studio */}
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-500" />
                <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  Interactive AI Semantic Governance Policy Builder (SDK {liveSdkVersion} --mcp-tools &amp; --ignore-conflicts)
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-zinc-500 font-bold">Quick Templates:</span>
                {AGENTIC_POLICY_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    data-feature-id="H2027_AGENTIC_TEMPLATE"
                    onClick={() => {
                      setPolicyId(tpl.id);
                      setPolicyAgent(tpl.agent);
                      setPolicyMcpTools(tpl.tools);
                      setPolicyConstraint(tpl.constraint);
                      setPolicyVerifyRes(null);
                    }}
                    className={`px-2 py-1 rounded-md border font-bold cursor-pointer transition-colors ${
                      policyId === tpl.id
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              {/* Left: Policy Parameters */}
              <div className="lg:col-span-7 space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs text-zinc-500 font-bold mb-1">Policy ID</label>
                    <input
                      value={policyId}
                      onChange={(e) => setPolicyId(e.target.value)}
                      className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 font-bold mb-1">Target Agent ID</label>
                    <input
                      value={policyAgent}
                      onChange={(e) => setPolicyAgent(e.target.value)}
                      className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 font-bold mb-1">
                    Governed MCP Tools (--mcp-tools)
                  </label>
                  <input
                    value={policyMcpTools}
                    onChange={(e) => setPolicyMcpTools(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-zinc-500 font-bold">
                      Natural-Language Guardrail Constraint
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer text-zinc-600 dark:text-zinc-300">
                      <input
                        type="checkbox"
                        checked={policyIgnoreConflicts}
                        onChange={(e) => setPolicyIgnoreConflicts(e.target.checked)}
                        className="accent-amber-500"
                      />
                      <span>--ignore-conflicts</span>
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={policyConstraint}
                    onChange={(e) => setPolicyConstraint(e.target.value)}
                    placeholder="Natural-language guardrail constraint..."
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              {/* Right: Synthesized Terminal Command Preview Card */}
              <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800">
                  <span className="text-[11px] font-extrabold text-zinc-400 uppercase tracking-wider">
                    Live SDK {liveSdkVersion} Command
                  </span>
                  {policyVerifyRes && (
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        policyVerifyRes.verified
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {policyVerifyRes.verified
                        ? `VERIFIED (${policyVerifyRes.durationMs}ms)`
                        : 'CHECK CLI'}
                    </span>
                  )}
                </div>
                <pre className="text-emerald-300 text-xs leading-relaxed overflow-x-auto whitespace-pre-wrap break-all flex-1">
                  {synthesizedPolicyCli}
                </pre>
                <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-zinc-800">
                  <button
                    type="button"
                    disabled={policyVerifying}
                    onClick={verifyPolicyCliLive}
                    data-feature-id="H2027_AGENTIC_VERIFY_POLICY"
                    className="px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {policyVerifying ? 'Verifying...' : 'Verify CLI'}
                  </button>
                  {typeof onRunInShell === 'function' && (
                    <button
                      type="button"
                      data-feature-id="H2027_BTN_RUN_SHELL"
                      onClick={() => onRunInShell(synthesizedPolicyCli)}
                      className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold cursor-pointer"
                    >
                      $ Run in Shell
                    </button>
                  )}
                  <button
                    type="button"
                    data-feature-id="H2027_BTN_COPY_CLI"
                    onClick={() => copyCli(synthesizedPolicyCli, 'Semantic Governance policy CLI')}
                    className="px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* PILLAR 5: CLOUD SCIENTIFIC HYPOTHESIS & LIVE A/B TELEMETRY LAB       */}
      {/* ==================================================================== */}
      {activeTab === 'SCIENTIFIC_LAB' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Cloud Scientific Hypothesis &amp; Live A/B Telemetry Lab (Welch&apos;s t-test + 95% CI)
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {expData && (
                <>
                  <button
                    type="button"
                    onClick={exportExperimentCsv}
                    data-feature-id="H2027_LAB_EXPORT_CSV"
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Raw Samples .csv</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportLabNotebook}
                    data-feature-id="H2027_BTN_EXPORT_LAB_NOTEBOOK"
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Lab Notebook .md</span>
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={expBusy}
                onClick={runScientificExperiment}
                data-testid="h2027-run-experiment-btn"
                data-feature-id="H2027_BTN_RUN_EXPERIMENT"
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{expBusy ? `Measuring ${expSamples}x2 Live Probes...` : 'Run Live A/B Experiment'}</span>
              </button>
            </div>
          </div>

          {/* 1-Click Scientific Benchmark Scenarios */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-zinc-500 font-bold">Quick Benchmarks:</span>
            {LAB_BENCHMARK_PRESETS.map((preset) => {
              const isSelected = expTargetA === preset.a && expTargetB === preset.b;
              return (
                <button
                  key={preset.label}
                  type="button"
                  data-feature-id="H2027_LAB_PRESET"
                  onClick={() => {
                    setExpTargetA(preset.a);
                    setExpTargetB(preset.b);
                    setExpCustomHypothesis('');
                  }}
                  className={`px-2.5 py-1 rounded-md border font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Clean A vs B Target Picker Cards + Swap & Probe Controls */}
          {(() => {
            const runTargets = expTargets.filter((t) => t.kind === 'CLOUD_RUN');
            const fnTargets = expTargets.filter((t) => t.kind === 'CLOUD_FUNCTION');
            const apiTargets = expTargets.filter((t) => t.kind !== 'CLOUD_RUN' && t.kind !== 'CLOUD_FUNCTION');
            const hasUrl = (u) => expTargets.some((t) => t.url === u);

            const renderTargetOptions = () => (
              <>
                {runTargets.length > 0 && (
                  <optgroup label={`Live Cloud Run Services (${runTargets.length})`}>
                    {runTargets.map((t) => (
                      <option key={t.url} value={t.url}>{t.label}</option>
                    ))}
                  </optgroup>
                )}
                {fnTargets.length > 0 && (
                  <optgroup label={`Live Cloud Functions v2 (${fnTargets.length})`}>
                    {fnTargets.map((t) => (
                      <option key={t.url} value={t.url}>{t.label}</option>
                    ))}
                  </optgroup>
                )}
                {apiTargets.length > 0 && (
                  <optgroup label={`Enabled GCP APIs & Global Edges (${apiTargets.length})`}>
                    {apiTargets.map((t) => (
                      <option key={t.url} value={t.url}>{t.label}</option>
                    ))}
                  </optgroup>
                )}
                <option value="__CUSTOM__">Custom HTTPS URL…</option>
              </>
            );

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                {/* Target A Card */}
                <div
                  data-feature-id="H2027_LAB_TARGET_A"
                  className="lg:col-span-5 rounded-lg border border-amber-500/35 hover:border-amber-500/70 bg-amber-500/[0.03] dark:bg-amber-950/15 hover:shadow-md hover:shadow-amber-500/10 transition-all p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold">
                        A
                      </span>
                      <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                        Target A — Baseline / Candidate
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      {expTargets.length > 0 ? `${expTargets.length} live endpoints` : 'HTTPS'}
                    </span>
                  </div>
                  <select
                    aria-label="Select Target A Endpoint"
                    value={hasUrl(expTargetA) ? expTargetA : '__CUSTOM__'}
                    onChange={(e) => {
                      if (e.target.value !== '__CUSTOM__') setExpTargetA(e.target.value);
                    }}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 cursor-pointer"
                  >
                    {renderTargetOptions()}
                  </select>
                  <input
                    aria-label="Target A URL"
                    value={expTargetA}
                    onChange={(e) => setExpTargetA(e.target.value)}
                    placeholder="https://your-service-a.run.app/"
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                  />
                </div>

                {/* Center Swap & Probe Controls */}
                <div className="lg:col-span-2 flex flex-col justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3">
                  <button
                    type="button"
                    data-feature-id="H2027_LAB_SWAP_AB"
                    onClick={() => {
                      const prevA = expTargetA;
                      setExpTargetA(expTargetB);
                      setExpTargetB(prevA);
                    }}
                    title="Swap Target A and Target B"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/70 hover:text-amber-600 dark:hover:text-amber-400 hover:shadow-sm px-2.5 py-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer transition-all"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Swap A / B</span>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div data-feature-id="H2027_LAB_SAMPLES_N">
                      <label className="block text-xs text-zinc-500 mb-1">Samples (N)</label>
                      <input
                        type="number"
                        min={4}
                        max={16}
                        value={expSamples}
                        onChange={(e) => setExpSamples(Number(e.target.value) || 8)}
                        className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 hover:border-amber-500/50 bg-white dark:bg-zinc-950 px-2 py-1 text-xs text-center transition-colors"
                      />
                    </div>
                    <div data-feature-id="H2027_LAB_P95_SLO">
                      <label className="block text-xs text-zinc-500 mb-1">p95 SLO ms</label>
                      <input
                        type="number"
                        min={20}
                        max={5000}
                        value={expP95Threshold}
                        onChange={(e) => setExpP95Threshold(Number(e.target.value) || 450)}
                        className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 hover:border-amber-500/50 bg-white dark:bg-zinc-950 px-2 py-1 text-xs text-center transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Target B Card */}
                <div
                  data-feature-id="H2027_LAB_TARGET_B"
                  className="lg:col-span-5 rounded-lg border border-blue-500/35 hover:border-blue-500/70 bg-blue-500/[0.03] dark:bg-blue-950/15 hover:shadow-md hover:shadow-blue-500/10 transition-all p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] font-extrabold">
                        B
                      </span>
                      <span className="text-[11px] font-bold text-zinc-800 dark:text-zinc-200">
                        Target B — Comparison / Control
                      </span>
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      {expTargets.length > 0 ? `${expTargets.length} live endpoints` : 'HTTPS'}
                    </span>
                  </div>
                  <select
                    aria-label="Select Target B Endpoint"
                    value={hasUrl(expTargetB) ? expTargetB : '__CUSTOM__'}
                    onChange={(e) => {
                      if (e.target.value !== '__CUSTOM__') setExpTargetB(e.target.value);
                    }}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 cursor-pointer"
                  >
                    {renderTargetOptions()}
                  </select>
                  <input
                    aria-label="Target B URL"
                    value={expTargetB}
                    onChange={(e) => setExpTargetB(e.target.value)}
                    placeholder="https://your-service-b.run.app/"
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-2.5 py-1.5 text-[11px] text-zinc-700 dark:text-zinc-300"
                  />
                </div>
              </div>
            );
          })()}

          <div data-feature-id="H2027_LAB_TEST_ASSERTION" className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="text-zinc-500 font-bold">
                Test Assertion / Pass-Fail Claim (auto-updates with Target A, Target B &amp; p95 SLO — saved to Lab Notebook .md)
              </label>
              {expCustomHypothesis.trim() && (
                <button
                  type="button"
                  data-feature-id="H2027_BTN_RESET_HYPOTHESIS"
                  onClick={() => setExpCustomHypothesis('')}
                  className="text-amber-600 dark:text-amber-400 hover:underline font-bold cursor-pointer"
                >
                  Reset to Auto-Sync
                </button>
              )}
            </div>
            <input
              value={expCustomHypothesis ? expCustomHypothesis : autoHypothesis}
              onChange={(e) => setExpCustomHypothesis(e.target.value)}
              placeholder="Auto-generated from Target A, Target B, and p95 SLO..."
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            />
          </div>

          {expData && (
            <div data-testid="h2027-experiment-result" className="space-y-4 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              {/* Plain-English Cloud Decision Banner */}
              {expData.welchTest?.decisionHeadline && (
                <div
                  data-feature-id="H2027_LAB_DECISION_BANNER"
                  className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {expData.welchTest.decisionHeadline}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[11px] font-extrabold">
                      {expData.welchTest.verdict}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-700 dark:text-zinc-300">
                    {expData.welchTest.decisionRecommendation}
                  </p>
                </div>
              )}

              {/* Scientific Verdict & Welch's t-test Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 text-center">
                <div className="p-4.5 rounded-xl bg-amber-500/10 border border-amber-500/35 col-span-2 sm:col-span-1">
                  <div className="text-sm font-extrabold text-amber-700 dark:text-amber-300">
                    {expData.welchTest.confidencePct ?? 0}%
                  </div>
                  <div className="text-xs text-zinc-500">Confidence (1-p)</div>
                </div>
                <div className="p-4.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    t = {expData.welchTest.tStat}
                  </div>
                  <div className="text-xs text-zinc-500">Welch&apos;s t-stat</div>
                </div>
                <div className="p-4.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div
                    className={`text-sm font-extrabold ${
                      expData.welchTest.statisticallySignificant
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    p = {expData.welchTest.pValue}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {expData.welchTest.statisticallySignificant ? 'Proven (p<0.05)' : 'Network Jitter'}
                  </div>
                </div>
                <div className="p-4.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {expData.welchTest.winner} ({expData.welchTest.speedupPct}%)
                  </div>
                  <div className="text-xs text-zinc-500">Faster Endpoint</div>
                </div>
                <div className="p-4.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                    d = {expData.welchTest.cohensD ?? 0} ({expData.welchTest.effectMagnitude || 'N/A'})
                  </div>
                  <div className="text-xs text-zinc-500">Cohen&apos;s d Effect Size</div>
                </div>
              </div>

              {expWaterfallOption && (
                <div className="p-4.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40">
                  <div className="text-xs font-bold text-zinc-600 dark:text-zinc-300 px-2 pt-0.5">
                    4-Stage Network Waterfall (DNS → TCP → TLS → Server TTFB) — Where Latency Actually Comes From
                  </div>
                  <EChartWrapper option={expWaterfallOption} style={{ height: 155 }} />
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {expChartOption && (
                  <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40">
                    <div className="text-xs font-bold text-zinc-500 px-2 pt-1">
                      Percentile Distribution (Mean / p50 / p95 / p99 / Jitter)
                    </div>
                    <EChartWrapper option={expChartOption} style={{ height: 220 }} />
                  </div>
                )}
                {expTimeSeriesOption && (
                  <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40">
                    <div className="text-xs font-bold text-zinc-500 px-2 pt-1">
                      Cold-Start (#1) vs Warm Steady-State Sample RTT (ms)
                    </div>
                    <EChartWrapper option={expTimeSeriesOption} style={{ height: 220 }} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {[
                  { title: 'Target A Telemetry', s: expData.targetA },
                  { title: 'Target B Telemetry', s: expData.targetB },
                ].map(({ title, s }) => (
                  <div
                    key={title}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 space-y-1"
                  >
                    <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {title}: {s.url}
                    </div>
                    <div className="text-zinc-600 dark:text-zinc-300">
                      p50: <strong>{s.p50Ms}ms</strong> · p95: <strong>{s.p95Ms}ms</strong> · p99:{' '}
                      <strong>{s.p99Ms}ms</strong> · Cold-Start Tax: <strong>+{s.coldStartTaxMs ?? 0}ms</strong> · HTTP{' '}
                      {s.lastStatus} ({s.successRatePct}%)
                    </div>
                    {s.headers && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5 text-xs">
                        <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          Server: {s.headers.server || '—'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${s.headers.http3Quic ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>
                          {s.headers.http3Quic ? 'HTTP/3 QUIC' : 'HTTP/2'}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${s.headers.hsts ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'}`}>
                          {s.headers.hsts ? 'HSTS ON' : 'No HSTS'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 truncate max-w-[200px]">
                          Cache: {s.headers.cacheControl || 'none'}
                        </span>
                      </div>
                    )}
                    <div className="text-xs text-zinc-500 truncate">
                      Samples (ms): [{s.samples.join(', ')}]
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {expHistory.length > 0 && (
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-600 dark:text-zinc-300">
                  Recorded Experiment History Ledger ({expHistory.length} Runs)
                </span>
                <button
                  type="button"
                  data-feature-id="H2027_BTN_CLEAR_EXP_HISTORY"
                  onClick={() => {
                    setExpHistory([]);
                    try {
                      localStorage.removeItem(`cp_h2027_exp_${projectId}`);
                    } catch {
                      // ignore
                    }
                  }}
                  className="text-xs text-zinc-500 hover:text-rose-500 cursor-pointer"
                >
                  Clear History
                </button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500">
                    <tr>
                      <th className="px-2 py-1">Timestamp</th>
                      <th className="px-2 py-1">Mean A / B</th>
                      <th className="px-2 py-1">p-value</th>
                      <th className="px-2 py-1">Cohen&apos;s d</th>
                      <th className="px-2 py-1">Verdict</th>
                      <th className="px-2 py-1 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {expHistory.map((h, idx) => (
                      <tr key={`${h.measuredAt}-${idx}`} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/40">
                        <td className="px-2 py-1 text-zinc-500">{String(h.measuredAt || '').slice(11, 19)}Z</td>
                        <td className="px-2 py-1 font-bold">{h.meanA}ms / {h.meanB}ms</td>
                        <td className="px-2 py-1">p={h.pValue}</td>
                        <td className="px-2 py-1">d={h.cohensD ?? 0}</td>
                        <td className="px-2 py-1 font-bold text-amber-600 dark:text-amber-300">{h.verdict}</td>
                        <td className="px-2 py-1 text-right">
                          {h.targetA && h.targetB && (
                            <button
                              type="button"
                              data-feature-id="H2027_LAB_LOAD_HISTORY"
                              onClick={() => {
                                setExpTargetA(h.targetA);
                                setExpTargetB(h.targetB);
                                setExpCustomHypothesis('');
                                notify('Loaded historical A/B endpoints — ready to re-measure drift.');
                              }}
                              className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 font-bold cursor-pointer transition-colors"
                            >
                              Load A/B
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
