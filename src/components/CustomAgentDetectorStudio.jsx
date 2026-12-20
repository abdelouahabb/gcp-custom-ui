import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  Copy,
  HelpCircle,
  Play,
  ShieldAlert,
  Sparkles,
  Terminal,
} from 'lucide-react';

export default function CustomAgentDetectorStudio({
  projectId,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [lookbackDays, setLookbackDays] = useState(30);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  // User-authored Custom Detector Rule state
  const [ruleName, setRuleName] = useState('Detect IAM Policy & Service Account Key Mutations');
  const [ruleSeverity, setRuleSeverity] = useState('HIGH');
  const [methodPattern, setMethodPattern] = useState('SetIamPolicy|CreateServiceAccountKey|EnableService');
  const [resourceKeyword, setResourceKeyword] = useState('');

  // Clear stale results when active project changes
  useEffect(() => {
    setData(null);
  }, [projectId]);

  const runBacktest = async (includeCustom = true) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const { data: resp } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/innovation/custom-detectors/backtest`,
        {
          lookbackDays,
          customRule: includeCustom
            ? {
                name: ruleName,
                severity: ruleSeverity,
                methodPattern,
                resourceKeyword,
              }
            : null,
        }
      );
      setData(resp);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Backtest complete: ${resp?.triggeredCount || 0} detectors triggered across ${resp?.auditEventsScanned || 0} live audit events`
        );
      }
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'Detector backtest failed.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  };

  const copyCli = (cmd, label) => {
    navigator.clipboard?.writeText(cmd).catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label || 'CLI'} to clipboard`);
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live Custom Security &amp; AI Agent Detector Studio + Audit Backtester
          </h3>
          <button
            type="button"
            data-feature-id="INNOV_DETECTOR_TOGGLE_GUIDE"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden text-[11px] font-bold">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setLookbackDays(d)}
                className={`px-2.5 py-1 cursor-pointer ${
                  lookbackDays === d
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => runBacktest(true)}
            data-feature-id="INNOV_DETECTOR_RUN_BTN"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{busy ? 'Backtesting Live Logs...' : 'Run Live Detector Backtest'}</span>
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            What is the Custom Detector Studio &amp; Backtester? Test security &amp; AI Agent detection rules against real historical GCP Audit Logs before deploying alerts.
          </div>
          <p className="leading-relaxed">
            Evaluates 5 built-in AI Agent &amp; Zero-Trust detectors (unprotected Vertex AI without Model Armor, standing Owner/Editor identities, 0.0.0.0/0 firewalls, non-UBLA buckets, public Cloud Run agents) PLUS your own custom regex detector rule against both your live 9-domain state and your real 30-day Cloud Audit Logs — then compiles a 1-click <code className="font-mono">gcloud logging metrics create</code> alert command.
          </p>
        </div>
      )}

      {/* Custom Detector Rule Authoring Box */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-2.5 text-xs">
        <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
          Author Custom Live Detector Rule (Evaluated Against Live Estate &amp; {lookbackDays}-Day Cloud Audit Logs)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Detector Name</label>
            <input
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Audit Method Regex (protoPayload.methodName)
            </label>
            <input
              value={methodPattern}
              onChange={(e) => setMethodPattern(e.target.value)}
              placeholder="e.g. SetIamPolicy|CreateServiceAccountKey"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Keyword (Optional)</label>
            <input
              value={resourceKeyword}
              onChange={(e) => setResourceKeyword(e.target.value)}
              placeholder="e.g. owner, storage"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">Severity</label>
            <select
              value={ruleSeverity}
              onChange={(e) => setRuleSeverity(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            >
              <option value="CRITICAL">CRITICAL</option>
              <option value="HIGH">HIGH</option>
              <option value="MEDIUM">MEDIUM</option>
              <option value="LOW">LOW</option>
            </select>
          </div>
        </div>
      </div>

      {/* Backtest Results */}
      {data && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              Backtest Summary: {data.triggeredCount} of {data.detectors?.length || 0} Built-In Detectors Triggered ·{' '}
              {data.auditEventsScanned || 0} Live Audit Log Events Evaluated ({data.lookbackDays}d)
            </span>
            <span className="text-[10.5px] text-zinc-600 dark:text-zinc-400">
              Evaluated {String(data.evaluatedAt || '').slice(11, 19)} UTC
            </span>
          </div>

          {/* Custom User Detector Result */}
          {data.customResult && (
            <div className="p-3.5 rounded-xl border border-amber-500/45 bg-amber-500/[0.06] space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  Custom Rule Backtest: {data.customResult.name} ({data.customResult.severity})
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  {data.customResult.auditMatchCount} Audit Hits · {data.customResult.liveMatchCount} Live Matches
                </span>
              </div>
              {data.customResult.regexError && (
                <div className="p-2 rounded-lg border border-red-500/40 bg-red-500/10 text-[11px] text-red-700 dark:text-red-300 font-semibold">
                  Invalid regex pattern: {data.customResult.regexError}
                </div>
              )}
              {data.customResult.liveMatches?.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {data.customResult.liveMatches.slice(0, 6).map((m, i) => (
                    <div key={i} className="text-[11px] text-amber-800 dark:text-amber-200">
                      • {m}
                    </div>
                  ))}
                </div>
              )}
              {data.customResult.auditMatches?.length > 0 && (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {data.customResult.auditMatches.slice(0, 6).map((m, i) => (
                    <div key={i} className="text-[11px] text-zinc-700 dark:text-zinc-300">
                      <span className="text-zinc-500">{String(m.timestamp).slice(0, 19).replace('T', ' ')}</span> ·{' '}
                      <strong className="text-amber-700 dark:text-amber-300">{m.principal}</strong> ·{' '}
                      <code className="font-mono">{m.methodName}</code>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-amber-500/20">
                <code className="font-mono text-[10.5px] text-zinc-800 dark:text-zinc-200 break-all">
                  {data.customResult.createMetricCli}
                </code>
                <div className="flex items-center gap-1.5 shrink-0">
                  {typeof onRunInShell === 'function' && (
                    <button
                      type="button"
                      onClick={() => onRunInShell(data.customResult.createMetricCli)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                    >
                      <Terminal className="w-3 h-3" />
                      <span>Deploy Metric</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyCli(data.customResult.createMetricCli, 'custom detector metric CLI')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Built-In AI Agent & Cloud Security Detectors */}
          <div className="space-y-2.5">
            {(data.detectors || []).map((d) => (
              <div
                key={d.id}
                className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                  d.triggered
                    ? 'border-red-500/35 bg-red-500/[0.04]'
                    : 'border-emerald-500/30 bg-emerald-500/[0.03]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {d.triggered ? (
                      <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    )}
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">{d.name}</span>
                    <span className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[9.5px] font-bold text-zinc-600 dark:text-zinc-300">
                      {d.category}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      d.triggered
                        ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {d.triggered
                      ? `TRIGGERED · ${d.liveMatchCount} Live / ${d.auditMatchCount} Audit Hits`
                      : 'PASS (0 Hits)'}
                  </span>
                </div>

                {d.liveMatches?.length > 0 && (
                  <div className="space-y-1 pl-6 text-[11px] text-red-700 dark:text-red-300">
                    {d.liveMatches.slice(0, 5).map((m, idx) => (
                      <div key={idx}>• {m}</div>
                    ))}
                  </div>
                )}

                {d.auditSamples?.length > 0 && (
                  <div className="space-y-1 pl-6 text-[11px] text-zinc-700 dark:text-zinc-300">
                    {d.auditSamples.slice(0, 4).map((m, idx) => (
                      <div key={idx}>
                        <span className="text-zinc-500">
                          {String(m.timestamp || '').slice(0, 19).replace('T', ' ')}
                        </span>{' '}
                        · <strong className="text-amber-700 dark:text-amber-300">{m.principal}</strong> ·{' '}
                        <code className="font-mono">{m.methodName}</code>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800">
                  <code className="font-mono text-[10px] text-zinc-700 dark:text-zinc-300 break-all">
                    {d.remediationCli}
                  </code>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(d.remediationCli)}
                        className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                      >
                        $ Shell
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyCli(d.createLogMetricCli, `${d.id} log metric CLI`)}
                      className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                    >
                      Copy Alert Metric CLI
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
