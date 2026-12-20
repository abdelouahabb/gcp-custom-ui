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
  ArrowLeftRight,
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
  const [activeHopIdx, setActiveHopIdx] = useState(null);
  const [deniesBusy, setDeniesBusy] = useState(false);
  const [recentDenies, setRecentDenies] = useState(null);
  const [handoffLabel, setHandoffLabel] = useState('');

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
    let hasPendingHandoff = false;
    try {
      hasPendingHandoff = Boolean(sessionStorage.getItem('cloudpulse_vpc_debugger_handoff'));
    } catch {
      // ignore
    }
    if (!hasPendingHandoff) {
      setResult(null);
      setActiveHopIdx(null);
      setRecentDenies(null);
    }
    loadEndpoints();
  }, [loadEndpoints]);

  // Consume 1-click handoff from GCE VM Fleet (/vms) or Cloud Run Autopsy (/cloud-run/autopsy)
  useEffect(() => {
    if (!projectId) return;
    try {
      const raw = sessionStorage.getItem('cloudpulse_vpc_debugger_handoff');
      if (!raw) return;
      const payload = JSON.parse(raw);
      const handoffId = payload?.id || `${payload?.destIp}:${payload?.port}`;
      if (payload.network) setNetwork(payload.network);
      if (payload.sourceIp) setSourceIp(payload.sourceIp);
      if (payload.destIp) setDestIp(payload.destIp);
      if (payload.protocol) setProtocol(payload.protocol);
      if (payload.port) setPort(Number(payload.port));
      if (Array.isArray(payload.destTags)) setDestTags(payload.destTags.join(', '));
      if (typeof payload.checkEgress === 'boolean') setCheckEgress(payload.checkEgress);
      setHandoffLabel(
        payload.source === 'CLOUD_RUN_AUTOPSY'
          ? `Handed Off From Cloud Run (${payload.vmName || 'service'})`
          : `Handed Off From VM Fleet (${payload.vmName || payload.destIp})`
      );
      setTimeout(() => {
        try {
          sessionStorage.removeItem('cloudpulse_vpc_debugger_handoff');
        } catch {
          // ignore
        }
      }, 250);
      if (window.__cpLastVpcHandoffId === handoffId) return;
      window.__cpLastVpcHandoffId = handoffId;
      runTrace({
        network: payload.network || network,
        sourceIp: payload.sourceIp || sourceIp,
        destIp: payload.destIp || destIp,
        protocol: payload.protocol || 'tcp',
        port: Number(payload.port || 22),
        destTags: Array.isArray(payload.destTags) ? payload.destTags : [],
        checkEgress: typeof payload.checkEgress === 'boolean' ? payload.checkEgress : false,
      });
    } catch {
      // ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const harvestFirewallDenies = async () => {
    if (!projectId) return;
    setDeniesBusy(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/vpc-debugger/recent-denies`
      );
      setRecentDenies(data);
      if (typeof onShowToast === 'function') {
        onShowToast(`Harvested ${data?.count || 0} live VPC firewall DENIED packet event(s) (7d)`);
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Failed to harvest VPC firewall logs.');
      }
    } finally {
      setDeniesBusy(false);
    }
  };

  const swapEndpoints = () => {
    const prevSrc = sourceIp;
    const prevDst = destIp;
    const prevSrcTags = sourceTags;
    const prevDstTags = destTags;
    setSourceIp(prevDst);
    setDestIp(prevSrc);
    setSourceTags(prevDstTags);
    setDestTags(prevSrcTags);
    setCheckEgress(true);
  };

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
          {handoffLabel && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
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
            data-feature-id="VPC_DEBUGGER_HARVEST_DENIES_BTN"
            disabled={deniesBusy}
            onClick={harvestFirewallDenies}
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${deniesBusy ? 'animate-spin' : ''}`} />
            <span>{deniesBusy ? 'Harvesting...' : 'Harvest Live Firewall Denies (7d)'}</span>
          </button>
          <button
            type="button"
            data-feature-id="VPC_DEBUGGER_REFRESH_FLEET_BTN"
            onClick={loadEndpoints}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-500 ${loadingEndpoints ? 'animate-spin' : ''}`} />
            <span>Refresh Live Fleet ({endpoints.length})</span>
          </button>
          {result && (
            <button
              type="button"
              data-feature-id="VPC_DEBUGGER_EXPORT_MD_BTN"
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
            data-feature-id="VPC_DEBUGGER_AI_ENGINE_BTN"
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

      {/* Live Harvested 7d VPC Firewall Denied Packets */}
      {recentDenies && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.05] p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              Live 7-Day VPC Firewall Denied Packets ({recentDenies.count || 0})
            </span>
            <button
              type="button"
              onClick={() => setRecentDenies(null)}
              className="text-[10.5px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          {(!recentDenies.denies || recentDenies.denies.length === 0) ? (
            <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
              No DENIED VPC firewall log entries recorded in {projectId} over the last 7 days
              {recentDenies.note ? ` (${recentDenies.note})` : ' (enable Firewall Rules Logging on rules to capture drops)'}.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {recentDenies.denies.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    if (d.srcIp) setSourceIp(d.srcIp);
                    if (d.destIp) setDestIp(d.destIp);
                    if (d.protocol) setProtocol(d.protocol);
                    if (d.destPort) setPort(d.destPort);
                    if (d.vpc) setNetwork(d.vpc);
                    runTrace({
                      sourceIp: d.srcIp || sourceIp,
                      destIp: d.destIp || destIp,
                      protocol: d.protocol || 'tcp',
                      port: d.destPort || 443,
                      network: d.vpc || network,
                    });
                  }}
                  className="w-full text-left p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-amber-500/50 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold text-red-600 dark:text-red-400">
                      {d.srcIp} → {d.destIp} ({String(d.protocol).toUpperCase()}:{d.destPort})
                    </span>
                    <span className="text-zinc-500">{String(d.timestamp).slice(0, 19).replace('T', ' ')}</span>
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    VPC: <strong>{d.vpc}</strong> · Dropped by <code className="font-mono">{d.ruleName}</code> ({d.direction})
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Quick-Fill Source (IAP / Internet / Live VM)
            </label>
            <select
              value=""
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                if (v === '__IAP__') {
                  setSourceIp('35.235.240.0/20');
                  setSourceTags('');
                  setCheckEgress(false);
                  return;
                }
                if (v === '__HC__') {
                  setSourceIp('35.191.0.0/16');
                  setSourceTags('');
                  setCheckEgress(false);
                  return;
                }
                if (v === '__INET__') {
                  setSourceIp('0.0.0.0/0');
                  setSourceTags('');
                  setCheckEgress(false);
                  return;
                }
                const ep = endpoints.find((x) => x.id === v);
                if (!ep) return;
                setSourceIp(ep.ip);
                setSourceTags((ep.tags || []).join(', '));
                setCheckEgress(true);
              }}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            >
              <option value="">-- Fill source from preset or live VM --</option>
              <option value="__IAP__">[GCP IAP] Identity-Aware Proxy (35.235.240.0/20)</option>
              <option value="__HC__">[GCP LB] Cloud Load Balancer Health Checks (35.191.0.0/16)</option>
              <option value="__INET__">[External] Public Internet (0.0.0.0/0)</option>
              {endpoints.map((ep) => (
                <option key={`src-${ep.id}`} value={ep.id}>
                  [{ep.kind}] {ep.label} · vpc:{ep.network}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Quick-Fill Target ({endpoints.length} live discovered)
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
          <div className="md:col-span-2">
            <button
              type="button"
              data-feature-id="VPC_DEBUGGER_SWAP_BTN"
              onClick={swapEndpoints}
              title="Swap Source and Target to test reverse packet path"
              className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-500" />
              <span>Swap A ↔ B</span>
            </button>
          </div>
          <div className="md:col-span-2 pb-1">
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Source Network Tags (Optional)</label>
            <input
              value={sourceTags}
              onChange={(e) => setSourceTags(e.target.value)}
              placeholder="web-tier, app"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Target Network Tags (Optional)</label>
            <input
              value={destTags}
              onChange={(e) => setDestTags(e.target.value)}
              placeholder="db-tier, ssh-allowed"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Bottom Form Action Bar — Primary CTA sits naturally after choosing all options */}
        <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Flow:{' '}
            <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
              {sourceIp || '?'} → {destIp || '?'}
            </code>{' '}
            ({String(protocol || 'tcp').toUpperCase()}
            {protocol !== 'icmp' ? `:${port}` : ''}) · VPC{' '}
            <code className="font-mono font-bold">{network}</code>
          </div>
          <button
            type="button"
            data-feature-id="VPC_DEBUGGER_RUN_TRACE_BTN"
            disabled={busy}
            onClick={() => runTrace()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-xs"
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

      {/* Results */}
      {result && (
        <div className="space-y-3 text-xs">
          {/* Visual End-to-End Packet Path Strip */}
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 overflow-x-auto">
            <div className="flex items-center gap-2 min-w-[640px] text-[10.5px]">
              {[
                {
                  label: 'Source',
                  val: result.input?.sourceIp,
                  tone: 'neutral',
                },
                {
                  label: 'Egress FW',
                  val: result.hops?.[0]?.status || 'SKIPPED',
                  tone:
                    result.hops?.[0]?.status === 'DENY'
                      ? 'fail'
                      : 'ok',
                },
                {
                  label: 'VPC Route',
                  val: result.hops?.[1]?.status || 'ROUTED',
                  tone:
                    result.hops?.[1]?.status === 'BLACKHOLE'
                      ? 'fail'
                      : 'ok',
                },
                {
                  label: 'Subnet / PGA',
                  val: result.subnetPga?.found
                    ? `PGA ${result.subnetPga.privateIpGoogleAccess ? 'ON' : 'OFF'}`
                    : 'External/Unmatched',
                  tone: result.subnetPga?.found
                    ? result.subnetPga.privateIpGoogleAccess
                      ? 'ok'
                      : 'warn'
                    : 'neutral',
                },
                {
                  label: 'Ingress FW',
                  val: result.hops?.[2]?.status || 'DENY',
                  tone: result.hops?.[2]?.status === 'ALLOW' ? 'ok' : 'fail',
                },
                {
                  label: `Target (${String(result.input?.protocol || '').toUpperCase()}:${result.input?.port})`,
                  val: result.input?.destIp,
                  tone: result.overallVerdict === 'REACHABLE' ? 'ok' : 'fail',
                },
              ].map((node, i, arr) => (
                <React.Fragment key={node.label}>
                  <div
                    className={`flex-1 px-2.5 py-1.5 rounded-lg border text-center ${
                      node.tone === 'ok'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                        : node.tone === 'fail'
                          ? 'border-red-500/45 bg-red-500/10 text-red-800 dark:text-red-300'
                          : node.tone === 'warn'
                            ? 'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                            : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <div className="text-[9.5px] font-bold opacity-75">{node.label}</div>
                    <div className="font-mono font-extrabold truncate">{node.val}</div>
                  </div>
                  {i < arr.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Live Subnet & Private Google Access (PGA) Strip */}
          {result.subnetPga?.found && (
            <div
              className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                result.subnetPga.privateIpGoogleAccess
                  ? 'border-emerald-500/35 bg-emerald-500/[0.05]'
                  : 'border-amber-500/45 bg-amber-500/[0.06]'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  Target Subnet: <code className="font-mono">{result.subnetPga.name}</code> ({result.subnetPga.region})
                </span>
                <code className="font-mono text-[10.5px] text-zinc-600 dark:text-zinc-400">
                  {result.subnetPga.cidr}
                </code>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                    result.subnetPga.privateIpGoogleAccess
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  Private Google Access: {result.subnetPga.privateIpGoogleAccess ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>
              {result.subnetPga.enablePgaCli && (
                <div className="flex items-center gap-1.5">
                  {typeof onRunInShell === 'function' && (
                    <button
                      type="button"
                      onClick={() => onRunInShell(result.subnetPga.enablePgaCli)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold cursor-pointer"
                    >
                      <Terminal className="w-3 h-3" />
                      <span>Enable PGA in Shell</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyText(result.subnetPga.enablePgaCli, 'Enable PGA CLI')}
                    className="px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                  >
                    Copy CLI
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 6-Port Critical Reachability & Exposure Matrix */}
          {Array.isArray(result.portMatrix) && result.portMatrix.length > 0 && (
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  6-Port Reachability &amp; Exposure Matrix ({result.portMatrix.filter((p) => p.reachable).length} / {result.portMatrix.length} Reachable from {result.input?.sourceIp})
                </span>
                <span className="text-[10px] text-zinc-500">Click any port chip to trace its full path</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {result.portMatrix.map((pm) => {
                  const isCurrent = Number(result.input?.port) === pm.port;
                  return (
                    <button
                      key={pm.port}
                      type="button"
                      onClick={() => {
                        setProtocol(pm.protocol);
                        setPort(pm.port);
                        runTrace({ protocol: pm.protocol, port: pm.port });
                      }}
                      title={`${pm.label} (${pm.port}): ${pm.verdict} via ${pm.ruleName} (priority ${pm.priority})`}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-all ${
                        isCurrent
                          ? 'border-amber-500 ring-1 ring-amber-500/40'
                          : pm.reachable
                            ? 'border-emerald-500/35 bg-emerald-500/[0.05] hover:border-emerald-500/70'
                            : 'border-red-500/35 bg-red-500/[0.05] hover:border-red-500/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono font-extrabold text-[11px] text-zinc-900 dark:text-zinc-100">
                          :{pm.port}
                        </span>
                        <span
                          className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full ${
                            pm.reachable
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-red-500/15 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {pm.reachable ? 'OPEN' : 'BLOCKED'}
                        </span>
                      </div>
                      <div className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400 truncate mt-0.5">
                        {pm.label}
                      </div>
                      <div className="text-[9.5px] font-mono text-zinc-500 truncate">{pm.ruleName}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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

          {/* 3-Hop Interactive Packet Trace Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(result.hops || []).map((hop, idx) => {
              const ok = hop.status === 'ALLOW' || hop.status === 'ROUTED' || hop.status === 'SKIPPED';
              const isSelected = activeHopIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveHopIdx((prev) => (prev === idx ? null : idx))}
                  title="Click to inspect all matching & shadowed rules for this hop"
                  className={`text-left p-3 rounded-xl border space-y-1 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-amber-500 ring-1 ring-amber-500/40 bg-amber-500/[0.08]'
                      : ok
                        ? 'border-emerald-500/35 bg-emerald-500/[0.04] hover:border-emerald-500/60'
                        : 'border-red-500/40 bg-red-500/[0.06] hover:border-red-500/70'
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
                </button>
              );
            })}
          </div>

          {/* Matched & Shadowed Firewall Rules X-Ray Drawer */}
          {activeHopIdx !== null && (
            <div className="p-3 rounded-xl border border-amber-500/35 bg-zinc-50/80 dark:bg-zinc-900/60 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  Hop X-Ray · {result.hops?.[activeHopIdx]?.stage}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveHopIdx(null)}
                  className="text-[10px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  Close
                </button>
              </div>
              {activeHopIdx === 1 ? (
                <div className="text-zinc-700 dark:text-zinc-300">
                  {result.route?.winningRoute ? (
                    <>
                      Winning longest-prefix route: <code className="font-mono font-bold">{result.route.winningRoute.name}</code>{' '}
                      (<code className="font-mono">{result.route.winningRoute.destRange}</code> → {result.route.winningRoute.nextHop}, priority {result.route.winningRoute.priority}; {result.route.candidateCount} matching route(s)).
                    </>
                  ) : (
                    'No matching VPC route found for this destination CIDR.'
                  )}
                </div>
              ) : (() => {
                const dirObj = activeHopIdx === 0 ? result.egress : result.ingress;
                const matches = Array.isArray(dirObj?.matchingRules) ? dirObj.matchingRules : [];
                return matches.length === 0 ? (
                  <div className="text-zinc-600 dark:text-zinc-400">
                    No explicit firewall rule matched — fell through to GCP implied priority 65535 rule (<code className="font-mono">{dirObj?.winningRule?.name}</code>).
                  </div>
                ) : (
                  <div className="space-y-1">
                    {matches.map((m, i) => (
                      <div
                        key={m.name}
                        className={`flex flex-wrap items-center justify-between gap-2 p-1.5 rounded border ${
                          i === 0
                            ? 'border-amber-500/45 bg-amber-500/10'
                            : 'border-zinc-200 dark:border-zinc-800 opacity-75'
                        }`}
                      >
                        <div>
                          <span className="font-extrabold mr-1.5">{i === 0 ? '[WINNER]' : '[SHADOWED]'}</span>
                          <code className="font-mono font-bold">{m.name}</code>
                          <span className="ml-1.5 text-[10px] text-zinc-500">priority {m.priority}</span>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${
                            m.action === 'ALLOW'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-red-500/15 text-red-700 dark:text-red-300'
                          }`}
                        >
                          {m.action}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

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

          {/* Auto-Hardened 0.0.0.0/0 Security Notice */}
          {result.remediation?.hardenedFromOpenInternet && (
            <div className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-900 dark:text-amber-200 font-semibold">
              Zero-Trust Guardrail: Replaced <code className="font-mono">0.0.0.0/0</code> on sensitive port <code className="font-mono">{result.input?.port}</code> with Google IAP range <code className="font-mono">35.235.240.0/20</code> in generated remediation artifacts.
            </div>
          )}

          {/* Surgical Remediation Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {[
              {
                title: `1. Surgical Firewall Fix (Priority ${result.remediation?.priority})`,
                subtitle: 'Scoped strictly to source CIDR & port — zero 0.0.0.0/0 admin exposure',
                icon: ShieldCheck,
                cmd: result.remediation?.gcloudCli || '',
                shell: true,
                recommended: result.overallVerdict !== 'REACHABLE',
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
                downloadTf: true,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className={`rounded-xl border p-3 flex flex-col justify-between space-y-2 ${
                    card.recommended
                      ? 'border-amber-500/60 bg-amber-500/[0.06] ring-1 ring-amber-500/20'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{card.title}</span>
                      </span>
                      {card.recommended && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[9px] font-extrabold shrink-0">
                          RECOMMENDED
                        </span>
                      )}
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
                    {card.downloadTf && (
                      <button
                        type="button"
                        onClick={() => {
                          downloadText(`vpc-firewall-${projectId}.tf`, card.cmd);
                          if (typeof onShowToast === 'function') {
                            onShowToast('Downloaded vpc-firewall.tf');
                          }
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-bold cursor-pointer"
                      >
                        <Download className="w-3 h-3 text-amber-500" />
                        <span>Export .tf</span>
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
