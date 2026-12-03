import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Database,
  Lock,
  RefreshCw,
  Play,
  Copy,
  Sparkles,
  Terminal,
  Globe,
  ExternalLink,
  Zap,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar, {
  getSharedActiveModel,
  getSharedPreferredProvider,
} from './ZeroSniffingWebCryptoEnclaveBar';

const WAVE15_TABS = [
  {
    id: 'BQ_VECTOR_ANOMALY',
    step: '01',
    title: 'BigQuery Z-Score & Vector Anomaly SQL',
    subtitle: 'Live Z-Score, IQR & Cosine Similarity CTE',
    icon: Database,
  },
  {
    id: 'TLS_X509_INSPECTOR',
    step: '02',
    title: 'Live TLS 1.3 X.509 Certificate Inspector',
    subtitle: 'Real Socket Handshake, SANs & Expiry',
    icon: Lock,
  },
];

function renderInlineMarkdown(text, copyFn) {
  if (!text) return null;
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-zinc-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const codeTxt = part.slice(1, -1);
      return (
        <code
          key={idx}
          onClick={() => copyFn && copyFn(codeTxt)}
          title="Click to copy"
          className="px-1.5 py-0.5 mx-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-blue-700 dark:text-blue-300 font-mono text-[11px] cursor-pointer hover:bg-blue-500/20"
        >
          {codeTxt}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedMarkdown({ text, onCopy }) {
  if (!text) return null;
  const raw = String(text);
  const segments = raw.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const lines = seg.slice(3, -3).trim().split('\n');
          const firstLine = lines[0]?.trim() || '';
          const hasLang = /^[a-zA-Z0-9_-]+$/.test(firstLine);
          const lang = hasLang ? firstLine : 'bash';
          const codeBody = hasLang ? lines.slice(1).join('\n') : lines.join('\n');
          return (
            <div
              key={`code-${sIdx}`}
              className="rounded-xl overflow-hidden border border-zinc-300 dark:border-zinc-800 bg-zinc-950 text-zinc-100 my-2"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-900 border-b border-zinc-800 text-[10px] font-mono text-zinc-400">
                <span className="uppercase">{lang}</span>
                <button
                  type="button"
                  onClick={() => onCopy && onCopy(codeBody)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </button>
              </div>
              <pre className="p-3 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.split('\n');
        const blocks = [];
        let tableBuffer = [];

        const flushTable = (keyPrefix) => {
          if (tableBuffer.length === 0) return;
          const rows = tableBuffer
            .map((r) =>
              r
                .trim()
                .replace(/^\|/, '')
                .replace(/\|$/, '')
                .split('|')
                .map((c) => c.trim())
            )
            .filter((r) => r.length > 0 && !r.every((c) => /^[-:]+$/.test(c)));
          if (rows.length > 0) {
            const header = rows[0];
            const body = rows.slice(1);
            blocks.push(
              <div
                key={`tbl-${keyPrefix}`}
                className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 my-2"
              >
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
                      {header.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3 py-2 font-mono font-bold text-zinc-800 dark:text-zinc-200"
                        >
                          {renderInlineMarkdown(h, onCopy)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
                    {body.map((r, rIdx) => (
                      <tr
                        key={rIdx}
                        className="bg-white dark:bg-zinc-950/60 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                      >
                        {r.map((c, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3 py-2 text-zinc-700 dark:text-zinc-300"
                          >
                            {renderInlineMarkdown(c, onCopy)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          tableBuffer = [];
        };

        lines.forEach((line, lIdx) => {
          const trimmed = line.trim();
          if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            tableBuffer.push(trimmed);
            return;
          }
          flushTable(`${sIdx}-${lIdx}`);
          if (!trimmed) return;
          if (trimmed.startsWith('### ')) {
            blocks.push(
              <h4
                key={`h3-${sIdx}-${lIdx}`}
                className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300 pt-2"
              >
                {renderInlineMarkdown(trimmed.slice(4), onCopy)}
              </h4>
            );
          } else if (trimmed.startsWith('## ')) {
            blocks.push(
              <h3
                key={`h2-${sIdx}-${lIdx}`}
                className="text-sm font-extrabold text-zinc-900 dark:text-white pt-2"
              >
                {renderInlineMarkdown(trimmed.slice(3), onCopy)}
              </h3>
            );
          } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            blocks.push(
              <div
                key={`li-${sIdx}-${lIdx}`}
                className="flex items-start gap-2 pl-2"
              >
                <span className="text-blue-500 font-bold mt-0.5">·</span>
                <div className="flex-1">
                  {renderInlineMarkdown(trimmed.slice(2), onCopy)}
                </div>
              </div>
            );
          } else {
            blocks.push(
              <p key={`p-${sIdx}-${lIdx}`}>
                {renderInlineMarkdown(trimmed, onCopy)}
              </p>
            );
          }
        });
        flushTable(`${sIdx}-end`);

        return (
          <div key={`seg-${sIdx}`} className="space-y-2">
            {blocks}
          </div>
        );
      })}
    </div>
  );
}

export default function Wave15DysonSupplyLoggingTlsStudio({
  projectId,
  onRunInShell,
  onSelectStudioTab,
  onOpenBigQuerySql,
  onShowToast,
}) {
  const [activeTab, setActiveTab] = useState('BQ_VECTOR_ANOMALY');

  // Module 01: Live BigQuery Vector & Statistical Z-Score Anomaly SQL Engine
  const [availableTables, setAvailableTables] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [selectedMetricColumn, setSelectedMetricColumn] = useState('');
  const [semanticQuery, setSemanticQuery] = useState(
    'orbital failover latency telemetry'
  );
  const [zScoreThreshold, setZScoreThreshold] = useState(0.8);
  const [bqResult, setBqResult] = useState(null);
  const [runningBq, setRunningBq] = useState(false);
  const [bqAiBrief, setBqAiBrief] = useState(null);
  const [runningBqAi, setRunningBqAi] = useState(false);

  // Module 02: Live TLS 1.3 X.509 Certificate & Cipher Suite Inspector
  const [customHost, setCustomHost] = useState('');
  const [tlsData, setTlsData] = useState(null);
  const [runningTls, setRunningTls] = useState(false);

  const notify = useCallback(
    (msg) => {
      if (onShowToast) onShowToast(msg);
    },
    [onShowToast]
  );

  const copyText = useCallback(
    (txt, label = 'Copied to clipboard') => {
      navigator.clipboard?.writeText(String(txt || ''));
      notify(label);
    },
    [notify]
  );

  const fetchDiscoveredTables = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/wave14/time-travel-tables`
      );
      const list = res.data?.tables || [];
      setAvailableTables(list);
      if (list.length > 0) {
        setSelectedDataset((prev) => prev || list[0].datasetId);
        setSelectedTable((prev) => prev || list[0].tableId);
      }
    } catch {
      // ignore discovery notice
    }
  }, [projectId]);

  const handleRunBqAnomalyVector = async (e) => {
    if (e) e.preventDefault();
    if (!projectId) return;
    if (!selectedDataset || !selectedTable) {
      notify('Please select an existing BigQuery Dataset and Table first.');
      return;
    }
    setRunningBq(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave15/bigquery-anomaly-vector`,
        {
          datasetId: selectedDataset,
          tableId: selectedTable,
          metricColumn: selectedMetricColumn,
          semanticQuery,
          zScoreThreshold: Number(zScoreThreshold) || 0.8,
        }
      );
      setBqResult(res.data);
      if (res.data?.metricColumn && !selectedMetricColumn) {
        setSelectedMetricColumn(res.data.metricColumn);
      }
      notify(
        `BigQuery Z-Score & Cosine Vector SQL evaluated ${res.data?.stats?.rowsEvaluated || 0} rows (${res.data?.stats?.anomalyCount || 0} anomalies) in ${res.data?.latencyMs}ms!`
      );
    } catch (err) {
      notify(
        `BigQuery SQL error: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setRunningBq(false);
    }
  };

  const handleRunBqAiBrief = async () => {
    if (!projectId || !bqResult) return;
    setRunningBqAi(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave15/bigquery-anomaly-ai-brief`,
        {
          datasetId: bqResult.datasetId,
          tableId: bqResult.tableId,
          metricColumn: bqResult.metricColumn,
          zScoreThreshold: bqResult.zScoreThreshold,
          stats: bqResult.stats,
          sampleRows: bqResult.rows || [],
          model: getSharedActiveModel(),
          preferredProvider: getSharedPreferredProvider(),
        }
      );
      setBqAiBrief(res.data);
      notify(
        `Synthesized live Gemini 4 Neon Anomaly Forensics Brief (${res.data?.latencyMs}ms)!`
      );
    } catch (err) {
      notify(
        `BigQuery AI Brief notice: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setRunningBqAi(false);
    }
  };

  const handleInspectTlsEndpoints = useCallback(async () => {
    if (!projectId) return;
    setRunningTls(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave15/tls-x509-inspector`,
        {
          customHost,
        }
      );
      setTlsData(res.data);
    } catch (err) {
      notify(
        `TLS X.509 inspection error: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setRunningTls(false);
    }
  }, [projectId, customHost, notify]);

  useEffect(() => {
    fetchDiscoveredTables();
    handleInspectTlsEndpoints();
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-5">
      {/* Top Hero Banner */}
      <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase tracking-wider bg-amber-500 text-zinc-950">
                STATISTICAL ANOMALY SQL &amp; TLS 1.3 X.509 SOCKET LAB
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                100% LIVE BIGQUERY CTE &amp; NODE TLS.CONNECT · ZERO SIMULATION
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              BigQuery Z-Score / Vector Anomaly SQL &amp; Live TLS 1.3 X.509 Certificate Inspector
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-4xl">
              Execute read-only BigQuery Standard SQL CTEs computing statistical Z-scores, IQR quantiles, and token cosine similarity on your live tables, and inspect real TCP/TLS 1.3 X.509 certificate chains, SANs, and expiration windows.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/90 text-center">
              <div className="text-[10px] font-mono uppercase text-zinc-400">
                TLS 1.3 Endpoints
              </div>
              <div className="text-sm font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                {tlsData
                  ? `${tlsData.tls13Count}/${tlsData.totalInspected} TLSv1.3`
                  : 'Probing...'}
              </div>
            </div>
            {onSelectStudioTab && (
              <button
                type="button"
                onClick={() => onSelectStudioTab('WAVE9_STUDIO')}
                className="px-2.5 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-[11px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                CI/CD &amp; SLSA Supply Chain →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2-Column Bento Sub-Navigation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {WAVE15_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-feature-id={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`p-3.5 rounded-md border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                active
                  ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                  : 'bg-white dark:bg-zinc-900/80 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-amber-500/50'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className={`text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full ${
                    active
                      ? 'bg-black/15 text-zinc-950'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  MODULE {t.step}
                </span>
                <Icon className="w-4 h-4 shrink-0" />
              </div>
              <div>
                <div className="text-xs font-extrabold truncate">{t.title}</div>
                <div
                  className={`text-[10px] truncate ${
                    active
                      ? 'text-zinc-900/80'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {t.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* MODULE 01: BIGQUERY VECTOR & STATISTICAL Z-SCORE ANOMALY SQL ENGINE */}
      {activeTab === 'BQ_VECTOR_ANOMALY' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Database className="w-4 h-4 text-amber-500" />
                  <span>
                    Live BigQuery Statistical Z-Score, IQR Quantile &amp; Cosine Vector Similarity SQL Engine
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Dynamically inspects your existing BigQuery table schema via <code>bigquery.googleapis.com</code> and executes a live Standard SQL CTE computing <code>AVG()</code>, <code>STDDEV_SAMP()</code>, <code>APPROX_QUANTILES()</code> (Q1, Median Q2, Q3, IQR), per-row <code>_z_score</code>, and normalized token <code>_cosine_similarity</code>. Strictly read-only — zero datasets or tables are auto-created.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onSelectStudioTab && (
                  <button
                    type="button"
                    onClick={() => onSelectStudioTab('BIGQUERY_STUDIO', 'TABLES_SQL')}
                    className="px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-700 dark:text-zinc-300 text-xs font-mono font-bold cursor-pointer flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>BigQuery Studio</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRunBqAnomalyVector}
                  disabled={runningBq || !selectedDataset || !selectedTable}
                  className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-mono font-extrabold cursor-pointer flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {runningBq
                      ? 'Running Live BigQuery Vector CTE...'
                      : 'Run Live Z-Score & Cosine Vector SQL'}
                  </span>
                </button>
              </div>
            </div>

            {availableTables.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase text-zinc-400">
                  Existing BigQuery Tables in {projectId} (Click to Target)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableTables.map((t) => {
                    const isSelected =
                      selectedDataset === t.datasetId &&
                      selectedTable === t.tableId;
                    return (
                      <button
                        key={t.fullTableId}
                        type="button"
                        onClick={() => {
                          setSelectedDataset(t.datasetId);
                          setSelectedTable(t.tableId);
                          setSelectedMetricColumn('');
                        }}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-mono cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-amber-500 text-zinc-950 border-amber-500 font-bold'
                            : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                        }`}
                      >
                        {t.datasetId}.{t.tableId} ({t.location})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <form
              onSubmit={handleRunBqAnomalyVector}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              <div>
                <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
                  BigQuery Dataset ID
                </label>
                <input
                  type="text"
                  value={selectedDataset}
                  onChange={(e) => setSelectedDataset(e.target.value)}
                  placeholder="dataset_id"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
                  BigQuery Table ID
                </label>
                <input
                  type="text"
                  value={selectedTable}
                  onChange={(e) => setSelectedTable(e.target.value)}
                  placeholder="table_id"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
                  Evaluated Numeric Metric Column
                </label>
                {(bqResult?.availableNumericColumns || []).length > 0 ? (
                  <select
                    value={selectedMetricColumn || bqResult.metricColumn || ''}
                    onChange={(e) => setSelectedMetricColumn(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                  >
                    {bqResult.availableNumericColumns.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={selectedMetricColumn}
                    onChange={(e) => setSelectedMetricColumn(e.target.value)}
                    placeholder="Auto-detect first numeric column"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                  />
                )}
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
                  Semantic Vector Search Tokens
                </label>
                <input
                  type="text"
                  value={semanticQuery}
                  onChange={(e) => setSemanticQuery(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-zinc-500 dark:text-zinc-400 mb-1">
                  Anomaly |Z-Score| Threshold (σ)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="5.0"
                  value={zScoreThreshold}
                  onChange={(e) => setZScoreThreshold(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                />
              </div>
            </form>

            {bqResult && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
                    <div className="text-[10px] font-mono uppercase text-zinc-400">
                      Evaluated Column
                    </div>
                    <div className="text-xs font-mono font-extrabold text-blue-600 dark:text-blue-400 truncate">
                      {bqResult.metricColumn}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
                    <div className="text-[10px] font-mono uppercase text-zinc-400">
                      Sample Mean (μ)
                    </div>
                    <div className="text-sm font-mono font-extrabold text-zinc-900 dark:text-white">
                      {bqResult.stats?.mean}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
                    <div className="text-[10px] font-mono uppercase text-zinc-400">
                      StdDev (σ)
                    </div>
                    <div className="text-sm font-mono font-extrabold text-zinc-900 dark:text-white">
                      {bqResult.stats?.stddev}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
                    <div className="text-[10px] font-mono uppercase text-zinc-400">
                      Median (Q2) / IQR
                    </div>
                    <div className="text-xs font-mono font-extrabold text-zinc-900 dark:text-white">
                      {bqResult.stats?.median ?? 0} (IQR: {bqResult.stats?.iqr ?? 0})
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10">
                    <div className="text-[10px] font-mono uppercase text-amber-700 dark:text-amber-300">
                      Anomalies (|Z| ≥ {bqResult.zScoreThreshold})
                    </div>
                    <div className="text-sm font-mono font-extrabold text-amber-600 dark:text-amber-400">
                      {bqResult.stats?.anomalyCount} / {bqResult.stats?.rowsEvaluated}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
                    <div className="text-[10px] font-mono uppercase text-zinc-400">
                      BQ Job Latency
                    </div>
                    <div className="text-sm font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                      {bqResult.latencyMs} ms
                    </div>
                  </div>
                </div>

                {/* Executed SQL CTE + Cross-UI Workbench & Cloud Shell Bar */}
                <div className="p-3.5 rounded-xl bg-zinc-950 text-zinc-100 border border-zinc-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-zinc-400">
                    <span>
                      EXECUTED BIGQUERY STANDARD SQL CTE (JOB ID: {bqResult.jobId || 'live'} · {bqResult.location || 'US'})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {onOpenBigQuerySql && (
                        <button
                          type="button"
                          onClick={() => onOpenBigQuerySql(bqResult.executedSql)}
                          className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Database className="w-3 h-3" />
                          <span>Open in BigQuery SQL Workbench</span>
                        </button>
                      )}
                      {onRunInShell && bqResult.cliEquivalent && (
                        <button
                          type="button"
                          onClick={() => onRunInShell(bqResult.cliEquivalent)}
                          className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer flex items-center gap-1"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>Run bq query in Cloud Shell</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          copyText(bqResult.executedSql, 'Copied BigQuery Standard SQL CTE')
                        }
                        className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy SQL</span>
                      </button>
                    </div>
                  </div>
                  <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                    <code>{bqResult.executedSql}</code>
                  </pre>
                </div>

                {/* Live Gemini 4 Neon Anomaly Forensics Brief */}
                <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-500/5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-zinc-900 dark:text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                        <span>
                          Live Gemini 4 Neon Statistical Anomaly &amp; Vector Forensics Surgeon
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        Synthesizes an operational root-cause diagnosis and production <code>ML.DETECT_ANOMALIES</code> / <code>VECTOR_SEARCH</code> SQL from your live scored rows.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRunBqAiBrief}
                      disabled={runningBqAi}
                      className="px-3.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-mono font-extrabold cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {runningBqAi
                          ? 'Synthesizing Anomaly Brief...'
                          : 'Synthesize Gemini 4 Neon Anomaly Brief'}
                      </span>
                    </button>
                  </div>

                  <ZeroSniffingWebCryptoEnclaveBar
                    projectId={projectId}
                    onShowToast={notify}
                    compact
                  />

                  {bqAiBrief && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full font-extrabold border ${
                              bqAiBrief.isLiveLlm
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/40'
                            }`}
                          >
                            {bqAiBrief.isLiveLlm
                              ? `LIVE GEMINI LLM (${bqAiBrief.executionMode})`
                              : 'LIVE GEMINI LLM NOT REACHED'}
                          </span>
                          <span className="text-zinc-500">
                            {bqAiBrief.modelUsed} · {bqAiBrief.latencyMs}ms
                          </span>
                          {bqAiBrief.tokenUsage?.totalTokens > 0 && (
                            <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300">
                              Tokens: {bqAiBrief.tokenUsage.totalTokens}
                            </span>
                          )}
                        </div>
                        {bqAiBrief.analysisMarkdown && (
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                bqAiBrief.analysisMarkdown,
                                'Copied Anomaly Forensics Brief'
                              )
                            }
                            className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy Brief</span>
                          </button>
                        )}
                      </div>
                      {bqAiBrief.isLiveLlm && bqAiBrief.analysisMarkdown ? (
                        <FormattedMarkdown
                          text={bqAiBrief.analysisMarkdown}
                          onCopy={copyText}
                        />
                      ) : (
                        <div className="text-xs font-mono text-rose-600 dark:text-rose-300">
                          {(bqAiBrief.diagnostics || []).join(' · ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Scored Rows Table */}
                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-100 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono uppercase text-zinc-500">
                        <th className="py-2.5 px-3">Verdict</th>
                        <th className="py-2.5 px-3">Z-Score (σ)</th>
                        <th className="py-2.5 px-3">Cosine Similarity</th>
                        <th className="py-2.5 px-3">Metric ({bqResult.metricColumn})</th>
                        <th className="py-2.5 px-3">Corpus Text / Row Payload</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 font-mono text-[11px]">
                      {(bqResult.rows || []).map((r, idx) => {
                        const isAnomaly = r._anomaly_verdict === 'ANOMALY_DETECTED';
                        return (
                          <tr
                            key={idx}
                            className={
                              isAnomaly
                                ? 'bg-amber-500/5 hover:bg-amber-500/10'
                                : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                            }
                          >
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  isAnomaly
                                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                {r._anomaly_verdict}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-bold text-zinc-900 dark:text-white">
                              {r._z_score}σ
                            </td>
                            <td className="py-2 px-3 text-blue-600 dark:text-blue-400 font-bold">
                              {r._cosine_similarity}
                            </td>
                            <td className="py-2 px-3 text-zinc-700 dark:text-zinc-300">
                              {r._metric_val}
                            </td>
                            <td className="py-2 px-3 text-zinc-600 dark:text-zinc-400 max-w-md truncate">
                              {r.corpus_text}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODULE 02: LIVE TLS 1.3 X.509 CERTIFICATE & CIPHER SUITE INSPECTOR */}
      {activeTab === 'TLS_X509_INSPECTOR' && (
        <div className="space-y-5">
          <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-500" />
                  <span>
                    Live TLS 1.3 X.509 Certificate Chain, Cipher Suite &amp; Expiration Inspector (Node <code>tls.connect</code>)
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Performs real TCP + TLS 1.3 socket handshakes against your live Cloud Run <code>.run.app</code> services and Google Cloud regional APIs, extracting the full X.509 certificate chain (Leaf &rarr; Intermediate CA &rarr; Root CA), Subject Alternative Names (SANs), negotiated AEAD cipher suite, ALPN protocol, and days remaining until expiration.
                </p>
              </div>
              <button
                type="button"
                onClick={handleInspectTlsEndpoints}
                disabled={runningTls}
                className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-mono font-extrabold cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${runningTls ? 'animate-spin' : ''}`}
                />
                <span className="inline-flex items-center gap-1">
                  {runningTls ? (
                    'Executing Live TLS Handshakes...'
                  ) : (
                    <>
                      Probe Live TLS 1.3 &amp; X.509 Chains (<Zap className="w-3 h-3 shrink-0" /> Socket · No gcloud)
                    </>
                  )}
                </span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
                <span className="text-zinc-400 font-bold">Quick-Add Target Hosts:</span>
                {[
                  'aiplatform.googleapis.com, compute.googleapis.com',
                  'cloudbuild.googleapis.com, artifactregistry.googleapis.com',
                  'cloud.google.com, console.cloud.google.com',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCustomHost(preset)}
                    className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 hover:border-amber-500/50 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={customHost}
                  onChange={(e) => setCustomHost(e.target.value)}
                  placeholder="Optional additional hostname(s) to probe (e.g., cloud.google.com, vertexai.googleapis.com)"
                  className="flex-1 px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            {tlsData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {(tlsData.endpoints || []).map((ep) => (
                  <div
                    key={ep.host}
                    className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-blue-500 shrink-0" />
                        <span className="text-xs font-mono font-extrabold text-zinc-900 dark:text-white">
                          {ep.host}
                        </span>
                      </div>
                      {ep.ok ? (
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                            {ep.pfsGrade || 'A+ TLS 1.3'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            {ep.protocol} · {ep.alpnProtocol} · {ep.tlsHandshakeMs}ms
                          </span>
                        </div>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-500/15 text-red-700 dark:text-red-300">
                          {ep.error}
                        </span>
                      )}
                    </div>

                    {ep.ok && (
                      <div className="space-y-2 text-[11px] font-mono text-zinc-600 dark:text-zinc-300">
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400">AEAD Cipher Suite:</span>
                          <span className="font-bold text-blue-600 dark:text-blue-400">
                            {ep.cipherStandardName || ep.cipherName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400">TCP vs TLS Handshake Split:</span>
                          <span>
                            TCP {ep.tcpConnectMs}ms + TLS Crypto{' '}
                            {ep.tlsCryptoOverheadMs ?? Math.max(1, ep.tlsHandshakeMs - ep.tcpConnectMs)}ms ={' '}
                            <strong className="text-zinc-900 dark:text-white">
                              {ep.tlsHandshakeMs}ms
                            </strong>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400">Subject CN / Issuer:</span>
                          <span className="font-bold text-zinc-800 dark:text-zinc-200">
                            {ep.subjectCN} ({ep.issuerO} · {ep.issuerCN})
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400">Public Key / Validity:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {ep.pubkeyCurve || 'ECDSA'} ({ep.pubkeyBits || 256}b) ·{' '}
                            {ep.daysRemaining} Days Left (Until {ep.validTo})
                          </span>
                        </div>

                        {(ep.certChain || []).length > 0 && (
                          <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
                            <div className="text-[10px] font-bold uppercase text-zinc-400">
                              X.509 Certificate Chain ({ep.chainDepth} Certs · {ep.sanCount} SANs):
                            </div>
                            <div className="space-y-1">
                              {ep.certChain.map((c) => (
                                <div
                                  key={`${c.depth}-${c.fingerprint256}`}
                                  className="px-2 py-1 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-[10px]"
                                >
                                  <span className="truncate">
                                    <strong className="text-blue-600 dark:text-blue-400">
                                      [{c.role}]
                                    </strong>{' '}
                                    {c.subjectCN} &rarr; {c.issuerCN}
                                  </span>
                                  <span className="text-zinc-400 shrink-0">
                                    {c.fingerprint256?.slice(0, 14)}...
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(ep.sampleSans || []).length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 pt-0.5">
                            <span className="text-[10px] text-zinc-400">SANs:</span>
                            {ep.sampleSans.slice(0, 5).map((san) => (
                              <span
                                key={san}
                                className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-[10px] text-zinc-700 dark:text-zinc-300"
                              >
                                {san}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] text-zinc-500 truncate max-w-[260px]">
                            SHA-256: {ep.fingerprint256}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {onRunInShell && ep.opensslCli && (
                              <button
                                type="button"
                                onClick={() => onRunInShell(ep.opensslCli)}
                                className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                              >
                                <Terminal className="w-3 h-3" />
                                <span>Run openssl</span>
                              </button>
                            )}
                            {ep.opensslCli && (
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(ep.opensslCli, `Copied openssl command for ${ep.host}`)
                                }
                                className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Copy openssl</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
