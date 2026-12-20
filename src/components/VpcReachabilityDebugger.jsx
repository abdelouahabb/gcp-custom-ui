import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Network,
  Play,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  HelpCircle,
  RefreshCw,
  Terminal,
  Copy,
  Download,
  ArrowRight,
  FileCode2,
  Route,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';

const QUICK_FLOW_PRESETS = [
  {
    id: 'IAP_SSH',
    label: 'IAP Tunnel → VM SSH (22)',
    sourceIp: '35.235.240.0/20',
    protocol: 'tcp',
    port: 22,
    checkEgress: false,
  },
  {
    id: 'INTERNET_HTTPS',
    label: 'Internet → HTTPS (443)',
    sourceIp: '0.0.0.0/0',
    protocol: 'tcp',
    port: 443,
    checkEgress: false,
  },
  {
    id: 'INTERNAL_PG',
    label: 'VPC Internal → Postgres / AlloyDB (5432)',
    sourceIp: '10.128.0.10',
    protocol: 'tcp',
    port: 5432,
    checkEgress: true,
  },
  {
    id: 'INTERNAL_API',
    label: 'VPC Internal → App API (8080)',
    sourceIp: '10.128.0.10',
    protocol: 'tcp',
    port: 8080,
    checkEgress: true,
  },
];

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

export default function VpcReachabilityDebugger({
  projectId,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [networks, setNetworks] = useState([]);
  const [endpoints, setEndpoints] = useState([]);
  const [loadingEndpoints, setLoadingEndpoints] = useState(false);

  const [network, setNetwork] = useState('default');
  const [sourceIp, setSourceIp] = useState('35.235.240.0/20');
  const [destIp, setDestIp] = useState('10.128.0.2');
  const [sourceTags, setSourceTags] = useState('');
  const [destTags, setDestTags] = useState('');
  const [protocol, setProtocol] = useState('tcp');
  const [port, setPort] = useState(22);
  const [checkEgress, setCheckEgress] = useState(false);

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  const loadEndpoints = useCallback(async () => {
    if (!projectId) return;
    setLoadingEndpoints(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/vpc-debugger/endpoints`
      );
      const nets = Array.isArray(data?.networks) ? data.networks : [];
      const eps = Array.isArray(data?.endpoints) ? data.endpoints : [];
      setNetworks(nets);
      setEndpoints(eps);
      if (nets.length > 0 && !nets.some((n) => n.name === network)) {
        setNetwork(nets[0].name);
      }
      if (eps.length > 0) {
        const first = eps[0];
        if (first.ip) setDestIp(first.ip);
        if (first.network) setNetwork(first.network);
        if (first.tags?.length) setDestTags(first.tags.join(', '));
      }
    } catch {
      // ignore discovery error
    } finally {
      setLoadingEndpoints(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadEndpoints();
  }, [loadEndpoints]);

  const runTrace = async (overrides = {}) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const parseTags = (raw) =>
        Array.isArray(raw)
          ? raw
          : String(raw || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);

      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/vpc-debugger/trace`,
        {
          network: overrides.network ?? network,
          sourceIp: overrides.sourceIp ?? sourceIp,
          destIp: overrides.destIp ?? destIp,
          protocol: overrides.protocol ?? protocol,
          port: Number(overrides.port ?? port),
          sourceTags: parseTags(overrides.sourceTags ?? sourceTags),
          destTags: parseTags(overrides.destTags ?? destTags),
          checkEgress: overrides.checkEgress ?? checkEgress,
          useAiAnalysis:
            overrides.useAiAnalysis !== undefined
              ? Boolean(overrides.useAiAnalysis)
              : analysisEngine === 'GEMINI_4',
          model: aiModel,
          preferredProvider,
        }
      );
      setResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(`VPC Trace: ${data?.overallVerdict || 'DONE'} (${data?.liveStats?.totalFirewalls || 0} live firewalls)`);
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'VPC reachability trace failed.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  const exportDossier = () => {
    if (!result) return;
    const lines = [
      `# CloudPulse VPC "Why Can't A Reach B?" Reachability Dossier`,
      '',
      `- **Project**: \`${projectId}\``,
      `- **VPC Network**: \`${result.input?.network}\``,
      `- **Packet Flow**: \`${result.input?.sourceIp}\` → \`${result.input?.destIp}\` (\`${String(result.input?.protocol || '').toUpperCase()}:${result.input?.port}\`)`,
      `- **Verdict**: **${result.overallVerdict}** — ${result.summary}`,
      '',
      '## Hop-by-Hop Evaluation',
      ...(result.hops || []).map((h) => `- **${h.stage}**: ${h.status} — ${h.detail}`),
      '',
      '## Surgical Least-Privilege Firewall CLI',
      '```bash',
      result.remediation?.gcloudCli || '',
      '```',
      '',
      '## Terraform HCL',
      '```hcl',
      result.remediation?.terraformHcl || '',
      '```',
    ];
    downloadText(`cloudpulse-vpc-trace-${projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') onShowToast('Exported VPC Reachability Dossier (.md)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Route className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live VPC &ldquo;Why Can&apos;t A Reach B?&rdquo; Firewall &amp; Route Path Debugger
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
            onClick={loadEndpoints}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${loadingEndpoints ? 'animate-spin' : ''}`} />
            <span>Refresh Live Fleet ({endpoints.length})</span>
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
            disabled={busy}
            onClick={() => runTrace()}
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
                  ? 'Tracing + Running Gemini 4...'
                  : 'Tracing Live VPC...'
                : analysisEngine === 'GEMINI_4'
                  ? 'Trace Packet + Gemini 4 Analysis'
                  : 'Trace Packet Path ($0.00)'}
            </span>
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            Instant hop-by-hop VPC firewall &amp; route evaluation without opening 6 tabs.
          </div>
          <p className="leading-relaxed">
            Fetches every live firewall rule and route in your VPC via Compute Engine API, evaluates <strong>Source Egress</strong> → <strong>Longest-Prefix Route</strong> → <strong>Target Ingress</strong> (including GCP&apos;s Implied Priority 65535 rules and DENY-over-ALLOW precedence), and compiles a surgical least-privilege firewall fix (never <code className="font-mono">0.0.0.0/0</code>) plus Terraform HCL.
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
                <Network className="w-3.5 h-3.5 text-amber-500" />
                <span>Engine 1: Deterministic Firewall &amp; Route Evaluator</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Live Compute API priority-ordered CIDR, tag &amp; longest-prefix evaluation · Zero LLM cost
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
                <span>Engine 2: Gemini 4 Deep Network-Trap Analyzer</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Spots Cloud NAT, Shared VPC, PSC, Private Google Access &amp; OS firewall traps · Vertex AI or API Key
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

      {/* Quick Flow Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-bold text-zinc-500 mr-1">Common Packet Flows:</span>
        {QUICK_FLOW_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setSourceIp(p.sourceIp);
              setProtocol(p.protocol);
              setPort(p.port);
              setCheckEgress(p.checkEgress);
              runTrace({
                sourceIp: p.sourceIp,
                protocol: p.protocol,
                port: p.port,
                checkEgress: p.checkEgress,
              });
            }}
            className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-colors ${
              Number(port) === p.port && sourceIp === p.sourceIp
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Input Workbench */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-3 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">VPC Network</label>
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            >
              {networks.length === 0 && <option value="default">default</option>}
              {networks.map((n) => (
                <option key={n.name} value={n.name}>
                  {n.name} ({n.routingMode})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Source IP / CIDR (or Pick Live Endpoint)
            </label>
            <input
              value={sourceIp}
              onChange={(e) => setSourceIp(e.target.value)}
              placeholder="e.g. 35.235.240.0/20 or 10.128.0.5"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-mono"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Target IP / CIDR (Live VM / SQL)
            </label>
            <input
              value={destIp}
              onChange={(e) => setDestIp(e.target.value)}
              placeholder="e.g. 10.128.0.2"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-mono"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Proto</label>
            <select
              value={protocol}
              onChange={(e) => setProtocol(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-1.5 text-xs uppercase"
            >
              <option value="tcp">TCP</option>
              <option value="udp">UDP</option>
              <option value="icmp">ICMP</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Port</label>
            <input
              type="number"
              disabled={protocol === 'icmp'}
              value={port}
              onChange={(e) => setPort(Number(e.target.value))}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-mono disabled:opacity-40"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Pick Live Target Endpoint ({endpoints.length} discovered)
            </label>
            <select
              value=""
              onChange={(e) => {
                const ep = endpoints.find((x) => x.id === e.target.value);
                if (!ep) return;
                setDestIp(ep.ip);
                setNetwork(ep.network || 'default');
                setDestTags((ep.tags || []).join(', '));
              }}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            >
              <option value="">-- Fill target from live VM / Cloud SQL --</option>
              {endpoints.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  [{ep.kind}] {ep.label} · vpc:{ep.network}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Source Tags (Optional)</label>
            <input
              value={sourceTags}
              onChange={(e) => setSourceTags(e.target.value)}
              placeholder="web-tier, app"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Target Tags (Optional)</label>
            <input
              value={destTags}
              onChange={(e) => setDestTags(e.target.value)}
              placeholder="db-tier, ssh-allowed"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="md:col-span-2 pt-4">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={checkEgress}
                onChange={(e) => setCheckEgress(e.target.checked)}
                className="accent-amber-500"
              />
              <span>Evaluate Egress</span>
            </label>
          </div>
        </div>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-3 text-xs">
          {/* Verdict Banner */}
          <div
            className={`p-3.5 rounded-xl border flex flex-wrap items-start justify-between gap-3 ${
              result.overallVerdict === 'REACHABLE'
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-red-500/40 bg-red-500/10'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-extrabold text-zinc-900 dark:text-zinc-100">
                {result.overallVerdict === 'REACHABLE' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                )}
                <span>Verdict: {result.overallVerdict}</span>
                <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-900/10 dark:bg-zinc-950/60">
                  {result.input?.sourceIp} → {result.input?.destIp} ({String(result.input?.protocol || '').toUpperCase()}:{result.input?.port})
                </code>
              </div>
              <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300">{result.summary}</p>
            </div>
            <div className="text-right text-[10.5px] text-zinc-500 shrink-0">
              <div>Evaluated <strong>{result.liveStats?.totalFirewalls || 0}</strong> live firewalls</div>
              <div>Evaluated <strong>{result.liveStats?.totalRoutes || 0}</strong> live VPC routes</div>
            </div>
          </div>

          {/* 3-Hop Packet Trace Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(result.hops || []).map((hop, idx) => {
              const ok = hop.status === 'ALLOW' || hop.status === 'ROUTED' || hop.status === 'SKIPPED';
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border space-y-1 ${
                    ok
                      ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
                      : 'border-red-500/40 bg-red-500/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">{hop.stage}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        ok
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/15 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {ok ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      <span>{hop.status}</span>
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-zinc-800 dark:text-zinc-200 truncate" title={hop.rule}>
                    {hop.rule}
                  </div>
                  <div className="text-[10.5px] text-zinc-500">{hop.detail}</div>
                </div>
              );
            })}
          </div>

          {/* Engine 2 Gemini 4 Network Trap Analysis */}
          {analysisEngine === 'GEMINI_4' && result.aiAnalysis && (
            <div className="rounded-xl border border-amber-500/45 bg-amber-500/[0.06] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Gemini 4 Deep Network-Trap Diagnosis</span>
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
                  {Array.isArray(result.aiAnalysis.hiddenTrapsToCheck) && (
                    <ul className="text-[11px] text-zinc-600 dark:text-zinc-400 list-disc pl-4 space-y-0.5">
                      {result.aiAnalysis.hiddenTrapsToCheck.map((t, i) => (
                        <li key={i}>{t}</li>
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <div className="text-[11px] text-zinc-600 dark:text-zinc-400">{result.aiAnalysis.reason}</div>
              )}
            </div>
          )}

          {/* Surgical Remediation Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {[
              {
                title: `1. Surgical Firewall Fix (Priority ${result.remediation?.priority})`,
                subtitle: 'Scoped strictly to source CIDR & port — never 0.0.0.0/0',
                icon: ShieldCheck,
                cmd: result.remediation?.gcloudCli || '',
                shell: true,
              },
              {
                title: '2. Official GCP Connectivity Test CLI',
                subtitle: 'Run Google Network Management active probe',
                icon: ArrowRight,
                cmd: result.remediation?.connectivityTestCli || '',
                shell: true,
              },
              {
                title: '3. Terraform HCL (google_compute_firewall)',
                subtitle: 'GitOps-ready least-privilege firewall resource',
                icon: FileCode2,
                cmd: result.remediation?.terraformHcl || '',
                shell: false,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3 flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{card.title}</span>
                    </div>
                    <div className="text-[10.5px] text-zinc-500">{card.subtitle}</div>
                    <pre className="p-2 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10px] overflow-x-auto max-h-36 whitespace-pre-wrap break-all">
                      {card.cmd}
                    </pre>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    {card.shell && typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(card.cmd)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        <span>Run in Shell</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyText(card.cmd, card.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
