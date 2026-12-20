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
  const [selectedKey, setSelectedKey] = useState(''); // `${region}::${name}`

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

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
    }
  }, [projectId]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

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
          <button
            type="button"
            disabled={busy || !selectedKey}
            onClick={() => runAutopsy()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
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

      {/* 2-Engine Selector */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAnalysisEngine('DETERMINISTIC')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              analysisEngine === 'DETERMINISTIC'
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-amber-500/40'
            }`}
          >
            <div>
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-amber-500" />
                <span>Engine 1: Deterministic Spec &amp; 72h Crash-Log Autopsy</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Instant OOM, $PORT, 403 IAM, VPC timeout, 503 &amp; cold-start detection · Zero LLM cost
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
              $0.00 FREE
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAnalysisEngine('GEMINI_4')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              analysisEngine === 'GEMINI_4'
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-amber-500/40'
            }`}
          >
            <div>
              <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Engine 2: Gemini 4 Deep SRE Crash Synthesizer</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Synthesizes app stack traces + revision config into a stabilization plan · Vertex AI or API Key
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold shrink-0">
              LLM MODE
            </span>
          </button>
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

      {/* Live Service Selector */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 flex flex-wrap items-end gap-3 text-xs">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-[10px] font-bold text-zinc-500 mb-1">
            Live Cloud Run Service ({services.length} deployed in {projectId})
          </label>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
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
            onClick={() => onRunInShell(result.rollbackCli)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 font-extrabold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rollback 100% → {result.lastHealthyRev}</span>
          </button>
        )}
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
                          onClick={() =>
                            onSelectTab('VPC_NETWORKS', 'REACHABILITY_DEBUGGER', null, {
                              skipConfirm: true,
                            })
                          }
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

          {/* Revisions Health */}
          {Array.isArray(result.readyRevisions) && result.readyRevisions.length > 0 && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-1.5">
              <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Recent Revisions ({result.readyRevisions.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {result.readyRevisions.map((rev) => (
                  <div
                    key={rev.name}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40"
                  >
                    <code className="font-mono text-[11px] font-bold truncate">{rev.name}</code>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
