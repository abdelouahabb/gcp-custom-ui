import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Cpu,
  Play,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  HelpCircle,
  RefreshCw,
  Terminal,
  Copy,
  Download,
  Key,
  Gauge,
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

export default function GkePodAutopsyStudio({
  projectId,
  onSelectTab,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [clusters, setClusters] = useState([]);
  const [loadingClusters, setLoadingClusters] = useState(false);
  const [selectedKey, setSelectedKey] = useState(''); // `${location}::${name}`
  const [namespace, setNamespace] = useState('');

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  const loadClusters = useCallback(async () => {
    if (!projectId) return;
    setLoadingClusters(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/gke-autopsy/clusters`
      );
      const list = Array.isArray(data?.clusters) ? data.clusters : [];
      setClusters(list);
      if (list.length > 0) {
        setSelectedKey((prev) => prev || `${list[0].location}::${list[0].name}`);
      } else {
        setSelectedKey('');
      }
    } catch {
      setClusters([]);
    } finally {
      setLoadingClusters(false);
    }
  }, [projectId]);

  useEffect(() => {
    setResult(null);
    setSelectedKey('');
    loadClusters();
  }, [loadClusters]);

  const runAutopsy = async () => {
    if (!projectId || !selectedKey) return;
    const [location, clusterName] = selectedKey.split('::');
    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/gke-autopsy/analyze`,
        {
          clusterName,
          location,
          namespace: namespace.trim(),
          useAiAnalysis: analysisEngine === 'GEMINI_4',
          model: aiModel,
          preferredProvider,
        }
      );
      setResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(`GKE Pod Autopsy complete: ${data?.overallStatus || 'DONE'} (${clusterName})`);
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'GKE pod autopsy failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handoffToIam = (handoff) => {
    if (!handoff) return;
    try {
      sessionStorage.setItem(
        'cloudpulse_iam_debugger_handoff',
        JSON.stringify({ id: `${Date.now()}-gke-autopsy`, ...handoff })
      );
    } catch {
      // ignore
    }
    onSelectTab?.('SOVEREIGN_STUDIO', 'IAM_DEBUGGER', null, { skipConfirm: true });
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  const exportDossier = () => {
    if (!result) return;
    const c = result.clusterSummary || {};
    const lines = [
      `# CloudPulse GKE Pod CrashLoop / Pending Autopsy Dossier`,
      '',
      `- **Project**: \`${projectId}\``,
      `- **Cluster**: \`${c.clusterName}\` (\`${c.location}\`, ${c.mode})`,
      `- **Status**: **${result.overallStatus}**`,
      '',
      '## Findings & Remediation',
      ...(result.findings || []).map(
        (f) => `- **[${f.severity}] ${f.title}**: ${f.explanation}\n  \`\`\`bash\n  ${f.fixCli}\n  \`\`\``
      ),
    ];
    downloadText(`cloudpulse-gke-autopsy-${c.clusterName || projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') onShowToast('Exported GKE Pod Autopsy Dossier (.md)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live GKE &ldquo;Why Is My Pod Pending / CrashLoopBackOff?&rdquo; Autopsy Debugger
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
            data-feature-id="GKE_AUTOPSY_REFRESH_BTN"
            onClick={loadClusters}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${loadingClusters ? 'animate-spin' : ''}`} />
            <span>Refresh Clusters ({clusters.length})</span>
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
            Instant GKE Pod &amp; Cluster Autopsy without hunting across kubectl and Cloud Logging.
          </div>
          <p className="leading-relaxed">
            Correlates live GKE cluster specs with 72h <code className="font-mono">k8s_container</code> / <code className="font-mono">k8s_pod</code> warning &amp; error streams to diagnose <strong>ImagePullBackOff</strong> (with 1-click IAM Debugger handoff), <strong>OOMKilled (137)</strong>, <strong>CrashLoopBackOff / Probe Failures</strong>, <strong>Pending / Unschedulable</strong> (with 1-click Quota Pre-Flight handoff), and <strong>Workload Identity 403s</strong>.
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
                <Cpu className="w-3.5 h-3.5 text-amber-500" />
                <span>Engine 1: Deterministic GKE Spec &amp; 72h Pod-Log Autopsy</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Instant ImagePull, OOM 137, CrashLoop, Unschedulable &amp; Workload Identity diagnosis · Zero LLM cost
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
              $0.00 FREE
            </span>
          </button>

          <button
            type="button"
            data-feature-id="GKE_AUTOPSY_AI_ENGINE_BTN"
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
                <span>Engine 2: Gemini 4 Deep Kubernetes SRE Synthesizer</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Synthesizes container logs, probe failures &amp; cluster config into exact kubectl fixes · Vertex AI or API Key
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

      {/* Input Workbench + Bottom Action Bar */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-3 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-8">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Live GKE Cluster ({clusters.length} deployed in {projectId})
            </label>
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            >
              {clusters.length === 0 && (
                <option value="">No live GKE clusters found in {projectId}</option>
              )}
              {clusters.map((c) => (
                <option key={`${c.location}::${c.name}`} value={`${c.location}::${c.name}`}>
                  {c.name} ({c.location}) · {c.mode} · {c.status}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Namespace Filter (Optional)
            </label>
            <input
              value={namespace}
              onChange={(e) => setNamespace(e.target.value)}
              placeholder="e.g. prod, default (blank = all)"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
        </div>

        <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Target:{' '}
            <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
              {selectedKey ? selectedKey.replace('::', ' / ') : 'no cluster'}
            </code>
            {namespace.trim() ? ` · ns:${namespace.trim()}` : ' · all namespaces'}
          </div>
          <button
            type="button"
            data-feature-id="GKE_AUTOPSY_RUN_BTN"
            disabled={busy || !selectedKey}
            onClick={runAutopsy}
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
                  : 'Running Live GKE Autopsy...'
                : analysisEngine === 'GEMINI_4'
                  ? 'Run GKE Autopsy + Gemini 4'
                  : 'Run GKE Pod Autopsy ($0.00)'}
            </span>
          </button>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-3 text-xs">
          {/* Cluster Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {[
              { label: 'Overall Status', val: result.overallStatus },
              { label: 'Cluster Mode', val: result.clusterSummary?.mode },
              { label: 'K8s Version', val: result.clusterSummary?.k8sVersion },
              { label: 'Node Pools', val: String(result.clusterSummary?.nodePoolCount || 0) },
              { label: 'Workload Identity', val: result.clusterSummary?.workloadIdentityPool },
              { label: '72h Error Logs', val: String(result.errorLogCount || 0) },
            ].map((k) => (
              <div
                key={k.label}
                className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40"
              >
                <div className="text-[10px] font-bold text-zinc-500">{k.label}</div>
                <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                  {k.val}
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
                  <span>Gemini 4 Kubernetes SRE Diagnosis</span>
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

          {/* Findings */}
          {(!result.findings || result.findings.length === 0) ? (
            <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>No ImagePullBackOff, OOMKilled, CrashLoopBackOff, or Pending pod failures detected in the last 72h.</span>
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
                      {(f.code === 'IMAGE_PULL_BACKOFF' || f.code === 'WORKLOAD_IDENTITY_403') && result.iamHandoff && (
                        <button
                          type="button"
                          onClick={() => handoffToIam(result.iamHandoff)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                        >
                          <Key className="w-3 h-3" />
                          <span>Debug 403 in IAM →</span>
                        </button>
                      )}
                      {f.code === 'POD_UNSCHEDULABLE_CAPACITY' && typeof onSelectTab === 'function' && (
                        <button
                          type="button"
                          onClick={() => onSelectTab('FINOPS', 'QUOTA_GUARDIAN', null, { skipConfirm: true })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                        >
                          <Gauge className="w-3 h-3" />
                          <span>Check Regional Quotas →</span>
                        </button>
                      )}
                      {f.fixCli && typeof onRunInShell === 'function' && (
                        <button
                          type="button"
                          onClick={() => onRunInShell(f.fixCli)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-extrabold cursor-pointer"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>Run in Shell</span>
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
        </div>
      )}
    </div>
  );
}
