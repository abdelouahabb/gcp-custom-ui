import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Activity,
  Play,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  HelpCircle,
  RefreshCw,
  Terminal,
  Copy,
  Download,
  RotateCcw,
  Key,
  Network,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';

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

export default function CloudRunCrashAutopsy({
  projectId,
  onSelectTab,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [selectedKey, setSelectedKey] = useState(''); // `${region}::${name}`

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [handoffLabel, setHandoffLabel] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [logFilter, setLogFilter] = useState('ALL'); // ALL | ERROR | HTTP_ERR
  const [fleetBusy, setFleetBusy] = useState(false);
  const [fleetRadar, setFleetRadar] = useState(null);
  const [probeBusy, setProbeBusy] = useState(false);
  const [probeResult, setProbeResult] = useState(null);
  const [tuningOpts, setTuningOpts] = useState({
    cpuBoost: true,
    minInstances1: false,
    memoryUpgrade: '',
    lowerConcurrency: false,
  });

  const loadServices = useCallback(async () => {
    if (!projectId) return;
    setLoadingServices(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/cloudrun-autopsy/services`
      );
      const list = Array.isArray(data?.services) ? data.services : [];
      setServices(list);
      if (list.length > 0) {
        setSelectedKey((prev) => prev || `${list[0].region}::${list[0].name}`);
      } else {
        setSelectedKey('');
      }
    } catch {
      setServices([]);
    } finally {
      setLoadingServices(false);
      setServicesLoaded(true);
    }
  }, [projectId]);

  useEffect(() => {
    let hasPendingHandoff = false;
    try {
      hasPendingHandoff = Boolean(sessionStorage.getItem('cloudpulse_cloudrun_autopsy_handoff'));
    } catch {
      // ignore
    }
    if (!hasPendingHandoff) {
      setResult(null);
      setFleetRadar(null);
      setProbeResult(null);
      setSelectedKey('');
      setHandoffLabel('');
    }
    setServicesLoaded(false);
    loadServices();
  }, [loadServices]);

  // Consume 1-click handoff from Pub/Sub & Eventarc DLQ Workbench (/pubsub/dlq) or sister studios
  useEffect(() => {
    if (!projectId) return;
    try {
      const raw = sessionStorage.getItem('cloudpulse_cloudrun_autopsy_handoff');
      if (!raw) return;
      const payload = JSON.parse(raw);
      const targetName = String(payload?.serviceName || '').trim();
      const payloadRegion = String(payload?.region || '').trim();
      if (!targetName) return;

      let resolvedKey = payloadRegion ? `${payloadRegion}::${targetName}` : '';
      if (!resolvedKey) {
        if (!servicesLoaded || loadingServices) return; // Wait for live service discovery to resolve region
        const matched =
          services.find((s) => s.name === targetName) ||
          services.find((s) => s.name?.toLowerCase() === targetName.toLowerCase());
        resolvedKey = matched ? `${matched.region}::${matched.name}` : `us-central1::${targetName}`;
      }

      const handoffId = payload?.id || `${resolvedKey}:${payload?.source || ''}`;
      setSelectedKey(resolvedKey);
      setHandoffLabel(
        payload.source === 'PUBSUB_DLQ_WORKBENCH'
          ? `Handed Off From Pub/Sub DLQ Workbench (${targetName}${payload.httpStatus ? ` · HTTP ${payload.httpStatus}` : ''})`
          : payload.source === 'RESOURCE_XRAY'
            ? `Handed Off From Resource X-Ray (${targetName})`
            : `Handed Off (${targetName})`
      );
      setTimeout(() => {
        try {
          sessionStorage.removeItem('cloudpulse_cloudrun_autopsy_handoff');
        } catch {
          // ignore
        }
      }, 250);
      if (window.__cpLastRunHandoffId === handoffId) return;
      window.__cpLastRunHandoffId = handoffId;
      runAutopsy(resolvedKey);
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, services, loadingServices, servicesLoaded]);

  const scanFleetRadar = async () => {
    if (!projectId) return;
    setFleetBusy(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/cloudrun-autopsy/fleet-radar`
      );
      setFleetRadar(data);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Scanned ${data?.totalServices || 0} Cloud Run service(s) (${data?.bleedingCount || 0} with 72h errors)`
        );
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Fleet Crash Radar scan failed.');
      }
    } finally {
      setFleetBusy(false);
    }
  };

  const runLiveUrlProbe = async (uri) => {
    if (!projectId || !uri) return;
    setProbeBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/cloudrun-autopsy/probe`,
        { uri }
      );
      setProbeResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(`Live Probe: HTTP ${data?.httpStatus} in ${data?.latencyMs}ms (${data?.classification})`);
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Live URL probe failed.');
      }
    } finally {
      setProbeBusy(false);
    }
  };

  const runAutopsy = async (overrideKey = null) => {
    if (!projectId) return;
    const key = overrideKey || selectedKey;
    if (!key) {
      if (typeof onShowError === 'function') {
        onShowError('No live Cloud Run service selected in this project.');
      }
      return;
    }
    const [region, serviceName] = key.split('::');
    setBusy(true);
    setProbeResult(null);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/cloudrun-autopsy/analyze`,
        {
          serviceName,
          region,
          useAiAnalysis: analysisEngine === 'GEMINI_4',
          model: aiModel,
          preferredProvider,
        }
      );
      setResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(`Cloud Run Autopsy complete: ${data?.overallStatus || 'DONE'} (${serviceName})`);
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'Cloud Run autopsy failed.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handoffToIamDebugger = (handoff) => {
    if (!handoff) return;
    try {
      sessionStorage.setItem(
        'cloudpulse_iam_debugger_handoff',
        JSON.stringify({
          id: `${Date.now()}-run-autopsy`,
          ...handoff,
        })
      );
    } catch {
      // ignore
    }
    if (typeof onSelectTab === 'function') {
      onSelectTab('SOVEREIGN_STUDIO', 'IAM_DEBUGGER', null, { skipConfirm: true });
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  const exportDossier = () => {
    if (!result) return;
    const s = result.specSummary || {};
    const lines = [
      `# CloudPulse Cloud Run Revision Autopsy Dossier`,
      '',
      `- **Project**: \`${projectId}\``,
      `- **Service**: \`${s.serviceName}\` (\`${s.region}\`)`,
      `- **Overall Status**: **${result.overallStatus}**`,
      `- **Resources**: CPU \`${s.cpu}\` · Memory \`${s.memory}\` · Min/Max \`${s.minInstances}/${s.maxInstances}\` · Concurrency \`${s.concurrency}\``,
      `- **Service Account**: \`${s.serviceAccount}\``,
      '',
      '## Findings & Remediation',
      ...(result.findings || []).map(
        (f) => `- **[${f.severity}] ${f.title}**: ${f.explanation}\n  \`\`\`bash\n  ${f.fixCli}\n  \`\`\``
      ),
    ];
    downloadText(`cloudpulse-cloudrun-autopsy-${s.serviceName || projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') onShowToast('Exported Cloud Run Autopsy Dossier (.md)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live Cloud Run &ldquo;Why Did My Revision Crash / Cold-Start?&rdquo; Autopsy Debugger
          </h3>
          {handoffLabel && (
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold">
              {handoffLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-feature-id="CLOUDRUN_AUTOPSY_FLEET_RADAR_BTN"
            disabled={fleetBusy}
            onClick={scanFleetRadar}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fleetBusy ? 'animate-spin' : ''}`} />
            <span>{fleetBusy ? 'Scanning Fleet...' : 'Scan Entire Fleet (72h Errors)'}</span>
          </button>
          <button
            type="button"
            onClick={loadServices}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${loadingServices ? 'animate-spin' : ''}`} />
            <span>Refresh ({services.length})</span>
          </button>
          {result && (
            <button
              type="button"
              onClick={exportDossier}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-500" />
              <span>Dossier .md</span>
            </button>
          )}
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            Correlates live Cloud Run v2 revision specs + 72h Cloud Logging error streams in 1 click.
          </div>
          <p className="leading-relaxed">
            Detects <strong>OOMKilled (exit 137)</strong>, <strong>$PORT bind timeouts</strong>, <strong>IAM 403 / Secret Manager denials</strong> (with 1-click handoff straight into the IAM Debugger), <strong>VPC Egress timeouts</strong> (with 1-click handoff to VPC Debugger), <strong>503 saturation</strong>, and <strong>cold-start risks</strong> — and builds 1-click <code className="font-mono">gcloud run services update</code> or rollback commands.
          </p>
        </div>
      )}

      {/* Compact Segmented Engine Switcher — Calm, Low-Noise UX */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setAnalysisEngine('DETERMINISTIC')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                analysisEngine === 'DETERMINISTIC'
                  ? 'bg-white dark:bg-zinc-800 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-amber-500" />
              <span>Deterministic ($0.00)</span>
            </button>
            <button
              type="button"
              data-feature-id="CLOUDRUN_AUTOPSY_AI_ENGINE_BTN"
              onClick={() => setAnalysisEngine('GEMINI_4')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                analysisEngine === 'GEMINI_4'
                  ? 'bg-white dark:bg-zinc-800 text-amber-700 dark:text-amber-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Gemini 4 LLM</span>
            </button>
          </div>
          <span className="text-[11px] text-zinc-500">
            {analysisEngine === 'GEMINI_4'
              ? 'Synthesizes stack traces & revision config into a stabilization plan'
              : 'Live Cloud Run v2 revision diff + 72h crash-log autopsy'}
          </span>
        </div>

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

      {/* All-Services Fleet Crash Radar */}
      {fleetRadar && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.05] p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              Cloud Run Fleet Crash Radar ({fleetRadar.bleedingCount} / {fleetRadar.totalServices} Services with 72h Errors)
            </span>
            <button
              type="button"
              onClick={() => setFleetRadar(null)}
              className="text-[10.5px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          {(!fleetRadar.services || fleetRadar.services.length === 0) ? (
            <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
              No Cloud Run services deployed in {projectId}.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {fleetRadar.services.map((svc) => (
                <button
                  key={`${svc.region}::${svc.name}`}
                  type="button"
                  onClick={() => {
                    const key = `${svc.region}::${svc.name}`;
                    setSelectedKey(key);
                    setProbeResult(null);
                    runAutopsy(key);
                  }}
                  className={`w-full text-left flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                    svc.errorCount72h > 0
                      ? 'border-red-500/40 bg-red-500/[0.06] hover:border-red-500/70'
                      : 'border-emerald-500/30 bg-white dark:bg-zinc-950 hover:border-amber-500/50'
                  }`}
                >
                  <div className="truncate">
                    <strong className="text-zinc-900 dark:text-zinc-100">{svc.name}</strong>
                    <span className="ml-1.5 text-[10px] text-zinc-500">({svc.region})</span>
                    {svc.lastErrorSample && (
                      <div className="text-[10px] font-mono text-zinc-500 truncate mt-0.5">
                        {svc.lastErrorSample}
                      </div>
                    )}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                      svc.errorCount72h > 0
                        ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {svc.errorCount72h} errors (72h)
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Live Service Selector */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-wrap items-end gap-3 text-xs">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-[10px] font-bold text-zinc-500 mb-1">
            Live Cloud Run Service ({services.length} deployed in {projectId})
          </label>
          <select
            value={selectedKey}
            onChange={(e) => {
              setSelectedKey(e.target.value);
              setProbeResult(null);
            }}
            className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
          >
            {services.length === 0 && (
              <option value="">No live Cloud Run services found in {projectId}</option>
            )}
            {services.map((s) => (
              <option key={`${s.region}::${s.name}`} value={`${s.region}::${s.name}`}>
                {s.name} ({s.region}) · Ready: {s.latestReadyRevision || 'none'}
              </option>
            ))}
          </select>
        </div>
        {result?.rollbackCli && typeof onRunInShell === 'function' && (
          <button
            type="button"
            data-feature-id="CLOUDRUN_AUTOPSY_ROLLBACK_BTN"
            onClick={() => onRunInShell(result.rollbackCli)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rollback 100% → {result.lastHealthyRev}</span>
          </button>
        )}
        <button
          type="button"
          data-feature-id="CLOUDRUN_AUTOPSY_RUN_BTN"
          disabled={busy || !selectedKey}
          onClick={() => runAutopsy()}
          className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-xs shrink-0"
        >
          {analysisEngine === 'GEMINI_4' ? (
            <Sparkles className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" />
          )}
          <span>
            {busy
              ? analysisEngine === 'GEMINI_4'
                ? 'Running Autopsy + Gemini 4...'
                : 'Running Live Autopsy...'
              : analysisEngine === 'GEMINI_4'
                ? 'Run Autopsy + Gemini 4'
                : 'Run Live Autopsy ($0.00)'}
          </span>
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-3 text-xs">
          {/* Spec Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {[
              { label: 'Status', val: result.overallStatus },
              { label: 'CPU / Memory', val: `${result.specSummary?.cpu} vCPU · ${result.specSummary?.memory}` },
              { label: 'Min / Max Inst', val: `${result.specSummary?.minInstances} / ${result.specSummary?.maxInstances}` },
              { label: 'Concurrency', val: String(result.specSummary?.concurrency) },
              { label: 'CPU Boost', val: result.specSummary?.startupCpuBoost ? 'Enabled' : 'Disabled' },
              { label: '72h Error Logs', val: String(result.errorLogCount || 0) },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40"
              >
                <div className="text-[10px] font-bold text-zinc-500">{kpi.label}</div>
                <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                  {kpi.val}
                </div>
              </div>
            ))}
          </div>

          {/* Live URL Health & Cold-Start Latency Probe + Runtime Dependency X-Ray */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  Runtime Dependency X-Ray:
                </span>
                <span
                  title={(result.dependencies?.secrets || []).join(', ') || 'No secrets mounted'}
                  className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 font-bold text-[10px]"
                >
                  Secrets: {result.dependencies?.secrets?.length || 0}
                  {result.dependencies?.secrets?.length > 0
                    ? ` (${result.dependencies.secrets.slice(0, 2).join(', ')}${result.dependencies.secrets.length > 2 ? '…' : ''})`
                    : ''}
                </span>
                <span
                  title={(result.dependencies?.cloudSqlInstances || []).join(', ') || 'No Cloud SQL sockets'}
                  className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 font-bold text-[10px]"
                >
                  Cloud SQL: {result.dependencies?.cloudSqlInstances?.length || 0}
                  {result.dependencies?.cloudSqlInstances?.length > 0
                    ? ` (${result.dependencies.cloudSqlInstances[0].split(':').pop()})`
                    : ''}
                </span>
                <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 font-bold text-[10px]">
                  VPC: {result.dependencies?.vpcMode || 'Public Egress'}
                </span>
                <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 font-bold text-[10px]">
                  Ingress: {String(result.dependencies?.ingressPolicy || 'ALL').replace('INGRESS_TRAFFIC_', '')}
                </span>
              </div>
              {result.specSummary?.uri && (
                <button
                  type="button"
                  data-feature-id="CLOUDRUN_AUTOPSY_PROBE_URL_BTN"
                  disabled={probeBusy}
                  onClick={() => runLiveUrlProbe(result.specSummary.uri)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/45 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[10.5px] font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <Activity className={`w-3 h-3 ${probeBusy ? 'animate-spin' : ''}`} />
                  <span>{probeBusy ? 'Probing Live URL...' : 'Probe Live URL (Latency & Status)'}</span>
                </button>
              )}
            </div>
            {probeResult && (
              <div
                className={`p-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                  probeResult.classification === 'WARM' || probeResult.classification === 'IAM_PROTECTED'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : probeResult.classification === 'COLD_START' || probeResult.classification === 'MODERATE'
                      ? 'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                      : 'border-red-500/45 bg-red-500/10 text-red-800 dark:text-red-300'
                }`}
              >
                <span className="font-mono font-bold truncate">{probeResult.uri}</span>
                <span className="font-extrabold shrink-0">
                  HTTP {probeResult.httpStatus || 'ERR'} · {probeResult.latencyMs}ms · {probeResult.classification}
                </span>
              </div>
            )}
          </div>

          {/* Engine 2 Gemini 4 Summary */}
          {analysisEngine === 'GEMINI_4' && result.aiAnalysis && (
            <div className="rounded-xl border border-amber-500/45 bg-amber-500/[0.06] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Gemini 4 SRE Crash Diagnosis</span>
                </div>
                {result.aiAnalysis.ok && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    {result.aiAnalysis.modelUsed}
                  </span>
                )}
              </div>
              {result.aiAnalysis.ok ? (
                <>
                  <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300">{result.aiAnalysis.diagnosis}</p>
                  {Array.isArray(result.aiAnalysis.actionPlan) && (
                    <ul className="text-[11px] text-zinc-600 dark:text-zinc-400 list-disc pl-4 space-y-0.5">
                      {result.aiAnalysis.actionPlan.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <div className="text-[11px] text-zinc-600 dark:text-zinc-400">{result.aiAnalysis.reason}</div>
              )}
            </div>
          )}

          {/* Findings List */}
          {(!result.findings || result.findings.length === 0) ? (
            <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>No crashes, OOMs, 403s, or cold-start bottlenecks detected in the last 72h.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {result.findings.map((f) => (
                <div
                  key={f.code}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    f.severity === 'CRITICAL'
                      ? 'border-red-500/45 bg-red-500/[0.06]'
                      : f.severity === 'HIGH'
                        ? 'border-amber-500/45 bg-amber-500/[0.06]'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-extrabold text-zinc-900 dark:text-zinc-100">
                      {f.severity === 'CRITICAL' ? (
                        <ShieldAlert className="w-4 h-4 text-red-500" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                      )}
                      <span>{f.title}</span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-900/10 dark:bg-zinc-950/60 text-[10px]">
                        {f.severity}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {f.code === 'IAM_403_PERMISSION_DENIED' && result.iamHandoff && (
                        <button
                          type="button"
                          onClick={() => handoffToIamDebugger(result.iamHandoff)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                        >
                          <Key className="w-3 h-3" />
                          <span>Debug 403 in IAM →</span>
                        </button>
                      )}
                      {f.code === 'VPC_EGRESS_TIMEOUT' && typeof onSelectTab === 'function' && (
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              sessionStorage.setItem(
                                'cloudpulse_vpc_debugger_handoff',
                                JSON.stringify({
                                  id: `${Date.now()}-run-vpc`,
                                  network: 'default',
                                  sourceIp: '10.128.0.10',
                                  destIp: '10.128.0.2',
                                  protocol: 'tcp',
                                  port: 5432,
                                  checkEgress: true,
                                  vmName: result.specSummary?.serviceName || 'Cloud Run',
                                  source: 'CLOUD_RUN_AUTOPSY',
                                })
                              );
                            } catch {
                              // ignore
                            }
                            onSelectTab('VPC_NETWORKS', 'REACHABILITY_DEBUGGER', null, {
                              skipConfirm: true,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                        >
                          <Network className="w-3 h-3" />
                          <span>Trace in VPC Debugger →</span>
                        </button>
                      )}
                      {f.fixCli && typeof onRunInShell === 'function' && (
                        <button
                          type="button"
                          onClick={() => onRunInShell(f.fixCli)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-extrabold cursor-pointer"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>Run Fix in Shell</span>
                        </button>
                      )}
                      {f.fixCli && (
                        <button
                          type="button"
                          onClick={() => copyText(f.fixCli, f.code)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy CLI</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300">{f.explanation}</p>
                  {f.sampleLog && (
                    <pre className="p-2 rounded-lg bg-zinc-950 text-amber-200 font-mono text-[10px] overflow-x-auto whitespace-pre-wrap break-all">
                      {f.sampleLog}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Revisions Health + Revision-to-Revision Diff */}
          {Array.isArray(result.readyRevisions) && result.readyRevisions.length > 0 && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2.5">
              <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Recent Revisions ({result.readyRevisions.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {result.readyRevisions.map((rev) => (
                  <div
                    key={rev.name}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40"
                  >
                    <div className="truncate">
                      <code className="font-mono text-[11px] font-bold">{rev.name}</code>
                      {rev.memory && (
                        <span className="ml-1.5 text-[10px] text-zinc-500">
                          ({rev.cpu || '1'} vCPU · {rev.memory})
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        rev.ready
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/15 text-red-700 dark:text-red-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{rev.ready ? 'READY' : 'FAILED'}</span>
                    </span>
                  </div>
                ))}
              </div>

              {result.revisionDiff?.changes?.length > 0 && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                  <div className="text-[11px] font-extrabold text-zinc-900 dark:text-zinc-100">
                    Revision Diff: <code className="font-mono">{result.revisionDiff.comparedRevision}</code> →{' '}
                    <code className="font-mono">{result.revisionDiff.latestRevision}</code>
                  </div>
                  <div className="space-y-1">
                    {result.revisionDiff.changes.map((chg) => (
                      <div
                        key={chg.field}
                        className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded bg-amber-500/[0.06] border border-amber-500/30 text-[10.5px]"
                      >
                        <strong className="text-zinc-900 dark:text-zinc-100">{chg.field}</strong>
                        <span className="font-mono text-zinc-600 dark:text-zinc-300 break-all">
                          {chg.before} → <strong className="text-amber-800 dark:text-amber-300">{chg.after}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Interactive Cold-Start & Memory Sizing Simulator */}
          {result.specSummary?.serviceName && (() => {
            const flags = [];
            if (tuningOpts.cpuBoost) flags.push('--cpu-boost');
            if (tuningOpts.minInstances1) flags.push('--min-instances=1');
            if (tuningOpts.memoryUpgrade) flags.push(`--memory=${tuningOpts.memoryUpgrade}`);
            if (tuningOpts.lowerConcurrency) flags.push('--concurrency=40');
            const estIdleCost = tuningOpts.minInstances1
              ? tuningOpts.memoryUpgrade === '2Gi'
                ? '~$18–$28/mo idle warm instance'
                : '~$10–$16/mo idle warm instance'
              : '$0.00/mo idle (scale-to-zero preserved)';
            const simCli = `gcloud run services update ${result.specSummary.serviceName} --project=${projectId} --region=${result.specSummary.region} ${flags.length ? flags.join(' ') : '--cpu-boost'} --quiet`;
            return (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    Interactive Cold-Start &amp; Memory Tuning Simulator
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                    {estIdleCost}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tuningOpts.cpuBoost}
                      onChange={(e) => setTuningOpts((p) => ({ ...p, cpuBoost: e.target.checked }))}
                      className="accent-amber-500"
                    />
                    <span>Startup CPU Boost ($0 idle)</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tuningOpts.minInstances1}
                      onChange={(e) => setTuningOpts((p) => ({ ...p, minInstances1: e.target.checked }))}
                      className="accent-amber-500"
                    />
                    <span>Warm min-instances=1</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tuningOpts.lowerConcurrency}
                      onChange={(e) => setTuningOpts((p) => ({ ...p, lowerConcurrency: e.target.checked }))}
                      className="accent-amber-500"
                    />
                    <span>Concurrency=40</span>
                  </label>
                  <select
                    value={tuningOpts.memoryUpgrade}
                    onChange={(e) => setTuningOpts((p) => ({ ...p, memoryUpgrade: e.target.value }))}
                    className="rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-0.5 text-[11px]"
                  >
                    <option value="">Keep Memory ({result.specSummary.memory})</option>
                    <option value="1Gi">Upgrade → 1Gi</option>
                    <option value="2Gi">Upgrade → 2Gi</option>
                    <option value="4Gi">Upgrade → 4Gi</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-200 dark:border-zinc-800">
                  <code className="font-mono text-[10.5px] text-zinc-800 dark:text-zinc-200 break-all">
                    {simCli}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(simCli)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        <span>Run in Shell</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyText(simCli, 'Cloud Run tuning CLI')}
                      className="px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const s = result.specSummary;
                        const tfName = `run_${String(s.serviceName || 'svc').replace(/[^a-zA-Z0-9_]/g, '_')}`;
                        const tfHcl = [
                          `# Tuned Cloud Run v2 Service (Generated by CloudPulse Autopsy)`,
                          `resource "google_cloud_run_v2_service" "${tfName}" {`,
                          `  project  = "${projectId}"`,
                          `  name     = "${s.serviceName}"`,
                          `  location = "${s.region}"`,
                          `  template {`,
                          `    max_instance_request_concurrency = ${tuningOpts.lowerConcurrency ? 40 : s.concurrency}`,
                          `    scaling {`,
                          `      min_instance_count = ${tuningOpts.minInstances1 ? 1 : s.minInstances}`,
                          `      max_instance_count = ${s.maxInstances}`,
                          `    }`,
                          `    containers {`,
                          `      image = "${s.image || 'REGION-docker.pkg.dev/PROJECT/REPO/IMAGE:TAG'}"`,
                          `      resources {`,
                          `        startup_cpu_boost = ${tuningOpts.cpuBoost ? 'true' : 'false'}`,
                          `        limits = {`,
                          `          cpu    = "${s.cpu}"`,
                          `          memory = "${tuningOpts.memoryUpgrade || s.memory}"`,
                          `        }`,
                          `      }`,
                          `    }`,
                          `  }`,
                          `}`,
                        ].join('\n');
                        downloadText(`cloudrun-tuned-${s.serviceName}.tf`, tfHcl);
                        if (typeof onShowToast === 'function') {
                          onShowToast(`Exported cloudrun-tuned-${s.serviceName}.tf`);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10px] font-bold cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-amber-500" />
                      <span>Export .tf</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Live 72h Cloud Logging Error & Crash Stream */}
          {Array.isArray(result.recentErrorLogs) && result.recentErrorLogs.length > 0 && (() => {
            const filteredLogs = result.recentErrorLogs.filter((l) => {
              if (logFilter === 'ERROR') return l.severity === 'ERROR' || l.severity === 'CRITICAL';
              if (logFilter === 'HTTP_ERR') return Number(l.httpStatus) >= 400;
              return true;
            });
            return (
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    Live 72h Warning / Error Logs ({filteredLogs.length} / {result.recentErrorLogs.length})
                  </span>
                  <div className="flex items-center gap-1 text-[10px]">
                    {[
                      { id: 'ALL', label: 'All' },
                      { id: 'ERROR', label: 'ERROR/CRIT' },
                      { id: 'HTTP_ERR', label: '4xx/5xx' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setLogFilter(f.id)}
                        className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                          logFilter === f.id
                            ? 'border-amber-500 bg-amber-500 text-zinc-950'
                            : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {filteredLogs.map((l, i) => {
                    const is403 =
                      Number(l.httpStatus) === 403 ||
                      /\b(403|PERMISSION_DENIED|Access Denied)\b/i.test(l.message || '');
                    return (
                      <div
                        key={i}
                        className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950 space-y-1 text-[11px]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[11px] font-extrabold ${
                                l.severity === 'ERROR' || l.severity === 'CRITICAL'
                                  ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                                  : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                              }`}
                            >
                              {l.severity}
                            </span>
                            {l.httpStatus > 0 && (
                              <span className="font-mono text-[10px] font-bold text-zinc-600 dark:text-zinc-400">
                                HTTP {l.httpStatus}
                              </span>
                            )}
                            {l.revision && (
                              <code className="font-mono text-[10px] text-zinc-500">{l.revision}</code>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {is403 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handoffToIamDebugger({
                                    errorText: l.message,
                                    principal: result.specSummary?.serviceAccount?.includes('@')
                                      ? `serviceAccount:${result.specSummary.serviceAccount}`
                                      : '',
                                    source: 'CLOUD_RUN_AUTOPSY',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[11px] font-extrabold cursor-pointer"
                              >
                                <Key className="w-2.5 h-2.5" />
                                <span>Debug 403 in IAM →</span>
                              </button>
                            )}
                            <span className="text-[10px] text-zinc-500">
                              {String(l.timestamp).slice(0, 19).replace('T', ' ')}
                            </span>
                          </div>
                        </div>
                        <div className="font-mono text-[10.5px] text-zinc-800 dark:text-zinc-200 break-words">
                          {l.message}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
