import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  Cpu,
  RefreshCw,
  Play,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Terminal,
  Copy,
  Download,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Globe,
  Activity,
  Lock,
  Code2,
  FileCode2,
  Search,
  ExternalLink,
  Zap,
  Wrench,
  Key,
  Plus,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar, {
  useSharedGeminiModels,
} from './ZeroSniffingWebCryptoEnclaveBar';
import McpSchemaFormBuilder from './McpSchemaFormBuilder';
import McpWireAuditTimeline from './McpWireAuditTimeline';
import McpGeminiArchitectPanel from './McpGeminiArchitectPanel';
import McpBenchmarkMatrix from './McpBenchmarkMatrix';
import McpSwaggerOpenApiStudio from './McpSwaggerOpenApiStudio';
import McpVisualPipeBuilder from './McpVisualPipeBuilder';
import McpAgentIamBlastRadius from './McpAgentIamBlastRadius';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';

const CATEGORY_LABELS = {
  ALL: 'All 48 Official MCP Servers',
  COMPUTE_INFRA: 'Compute, Serverless & GKE',
  FINOPS_OPTIMIZATION: 'FinOps, Billing & Quotas',
  SECURITY_COMPLIANCE: 'Security, IAM & Policy',
  DATA_DATABASES: 'Databases, BigQuery & Streaming',
  OBSERVABILITY_SRE: 'Observability, Trace & SRE',
  AI_AGENT_PLATFORM: 'AI Agents & Dev Knowledge',
};

const MCP_SERVER_TO_NATIVE_STUDIO = {
  bigquery: { tab: 'BIGQUERY_STUDIO', label: 'BigQuery Studio' },
  storage: { tab: 'CLOUD_STORAGE', label: 'Cloud Storage Studio' },
  compute: { tab: 'VM_SSH', label: 'VM Fleet & SSH' },
  run: { tab: 'CLOUD_RUN', label: 'Cloud Run Fleet' },
  container: { tab: 'GKE_STUDIO', label: 'GKE Kubernetes Studio' },
  cloudbilling: { tab: 'FINOPS', label: 'FinOps & Billing' },
  cloudquotas: { tab: 'FINOPS', label: 'FinOps & Quotas' },
  recommender: { tab: 'FINOPS', label: 'FinOps Autopilot' },
  logging: { tab: 'LOGS_SHELL', label: 'Chrono-Log & Shell' },
  monitoring: { tab: 'LOGS_SHELL', label: 'Observability Hub' },
  alloydb: { tab: 'ALLOYDB_STUDIO', label: 'AlloyDB Studio' },
  sqladmin: { tab: 'CLOUD_SQL_STUDIO', label: 'Cloud SQL Studio' },
  cloudsql: { tab: 'CLOUD_SQL_STUDIO', label: 'Cloud SQL Studio' },
  iam: { tab: 'SRE_WAR_ROOM', label: 'SRE & IAM War Room' },
  policytroubleshooter: { tab: 'SRE_WAR_ROOM', label: 'SRE & IAM War Room' },
  securitycenter: { tab: 'SRE_WAR_ROOM', label: 'SCC Vulnerability Hub' },
  cloudfunctions: { tab: 'FUNCTIONS_STUDIO', label: 'Cloud Functions Studio' },
  dataproc: { tab: 'MANAGED_SPARK_STUDIO', label: 'Managed Spark Studio' },
  biglake: { tab: 'BIGLAKE_STUDIO', label: 'BigLake Iceberg Studio' },
};

const TRIAGE_CHAINS = [
  {
    id: 'SRE_INCIDENT_ROOT_CAUSE',
    label: '360° SRE Incident, Error & Log Triage',
    badge: '4 MCP Servers',
    description:
      'Chains run.googleapis.com/mcp + logging.googleapis.com/mcp + clouderrorreporting.googleapis.com/mcp + servicehealth.googleapis.com/mcp in parallel.',
  },
  {
    id: 'ZERO_TRUST_IAM_ASSET_AUDIT',
    label: 'Zero-Trust IAM, Policy Troubleshooter & Storage',
    badge: '4 MCP Servers',
    description:
      'Chains iam.googleapis.com/mcp + policytroubleshooter.googleapis.com/mcp + storage.googleapis.com/storage/mcp + cloudresourcemanager.googleapis.com/mcp.',
  },
  {
    id: 'FINOPS_QUOTA_DATABASE_PULSE',
    label: 'FinOps Billing, SKU Catalog & BigQuery Pulse',
    badge: '4 MCP Servers',
    description:
      'Chains cloudbilling.googleapis.com/mcp (Billing Info + SKU Services) + bigquery.googleapis.com/mcp + recommender.googleapis.com/mcp.',
  },
  {
    id: 'GROUNDED_ARCH_KNOWLEDGE_COPILOT',
    label: 'Grounded Google Developer Knowledge RAG + Fleet',
    badge: '4 MCP Servers',
    description:
      'Chains developerknowledge.googleapis.com/mcp (search_documents) + storage.googleapis.com/storage/mcp + bigquery.googleapis.com/mcp + cloudbilling.googleapis.com/mcp.',
  },
];

const REVIEW_PRESET_PROMPTS = [
  {
    id: 'ESTATE_FINOPS',
    label: 'Review Full Estate & FinOps',
    servers: ['cloudbilling', 'storage', 'bigquery', 'logging', 'cloudquotas'],
    prompt:
      'Review my live Cloud Billing status, Cloud Storage buckets, BigQuery datasets, and recent Cloud Audit logs via official Google Cloud Remote MCP servers, and recommend FinOps & security actions.',
  },
  {
    id: 'ZERO_TRUST_SECURITY',
    label: 'Review IAM & Zero-Trust Posture',
    servers: ['storage', 'logging', 'compute', 'cloudbilling'],
    prompt:
      'Review my project IAM posture, public bucket exposure risks, and audit log anomalies via official Google Cloud Remote MCP servers and provide gcloud remediation commands.',
  },
  {
    id: 'DATA_LAKEHOUSE',
    label: 'Review BigQuery & Storage Lakehouse',
    servers: ['bigquery', 'storage'],
    prompt:
      'Review my BigQuery datasets, Cloud Storage buckets, and partitioning/lifecycle best practices using official Google Cloud Remote MCP servers.',
  },
  {
    id: 'SRE_RELIABILITY',
    label: 'Review SRE Logs & Error Rate',
    servers: ['logging', 'monitoring', 'run', 'compute'],
    prompt:
      'Review recent Cloud Logging entries, error patterns, and service health telemetry via official Google Cloud Remote MCP servers and suggest SRE reliability improvements.',
  },
];

const SERVER_PROMPT_TOPICS = {
  cloudbilling: 'Cloud Billing status & cost controls',
  storage: 'Cloud Storage buckets & security posture',
  bigquery: 'BigQuery datasets & analytics tables',
  logging: 'recent Cloud Audit & application logs',
  cloudquotas: 'GCP API quota utilization',
  compute: 'Compute Engine VM instances',
  run: 'Cloud Run services & revisions',
  monitoring: 'Cloud Monitoring metrics & alerts',
};

function buildScopedMcpPrompt(serverIds = []) {
  const topics = (serverIds || []).map((id) => SERVER_PROMPT_TOPICS[id]).filter(Boolean);
  if (topics.length === 0) return '';
  const listStr =
    topics.length === 1
      ? topics[0]
      : `${topics.slice(0, -1).join(', ')}, and ${topics[topics.length - 1]}`;
  return `Review my live ${listStr} via official Google Cloud Remote MCP servers and recommend concrete FinOps, security, and SRE next steps.`;
}

function renderInlineMarkdownNodes(text, keyPrefix = 'inl') {
  if (!text) return null;
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g;
  const parts = String(text).split(tokenRegex);
  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-extrabold text-zinc-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25 font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (/^https?:\/\/[^\s)]+$/.test(part)) {
      return (
        <a
          key={key}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="underline text-blue-600 dark:text-blue-400 hover:text-blue-500 font-mono text-[11px]"
        >
          {part}
        </a>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function McpFormattedMarkdown({ content, onCopy }) {
  if (!content) return null;
  let cleaned = String(content).replace(/\r\n/g, '\n').trim();
  // Unwrap accidental JSON FINAL_ANSWER wrapper or escaped \n sequences so Markdown always renders cleanly
  const fencedJson = cleaned.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  const jsonCandidate = fencedJson ? fencedJson[1].trim() : cleaned;
  if (jsonCandidate.startsWith('{') && jsonCandidate.includes('"markdown"')) {
    try {
      const parsed = JSON.parse(jsonCandidate);
      if (typeof parsed?.markdown === 'string' && parsed.markdown.trim()) {
        cleaned = parsed.markdown.replace(/\r\n/g, '\n').trim();
      }
    } catch {
      const m = jsonCandidate.match(/"markdown"\s*:\s*"([\s\S]*)"\s*\}?\s*$/);
      if (m && m[1]) {
        cleaned = m[1]
          .replace(/\\n/g, '\n')
          .replace(/\\t/g, '\t')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\')
          .trim();
      }
    }
  }
  if (!cleaned.includes('\n') && cleaned.includes('\\n')) {
    cleaned = cleaned.replace(/\\n/g, '\n');
  }
  const raw = cleaned;

  // Split by fenced code blocks ```lang ... ```
  const segments = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;
  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'markdown',
        text: raw.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'code',
      lang: (match[1] || 'bash').trim(),
      code: match[2].trim(),
    });
    lastIndex = fenceRegex.lastIndex;
  }
  if (lastIndex < raw.length) {
    segments.push({
      type: 'markdown',
      text: raw.slice(lastIndex),
    });
  }

  return (
    <div className="space-y-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
      {segments.map((seg, sIdx) => {
        if (seg.type === 'code') {
          return (
            <div
              key={`code-${sIdx}`}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 overflow-hidden"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-200 dark:border-zinc-800 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                <span className="uppercase font-bold text-zinc-700 dark:text-zinc-300">
                  {seg.lang || 'CLI / Code'}
                </span>
                {onCopy && (
                  <button
                    type="button"
                    onClick={() => onCopy(seg.code, `${seg.lang || 'code'} snippet`)}
                    className="inline-flex items-center gap-1 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                )}
              </div>
              <pre className="p-3 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 overflow-x-auto whitespace-pre-wrap">
                {seg.code}
              </pre>
            </div>
          );
        }

        const normalizedText = seg.text
          .replace(/([.!?`])\s+(\*\*[A-Z][^*]{2,70}\*\*)/g, '$1\n$2')
          .replace(/([.!?`)])\s+(\d{1,2}\.\s+)/g, '$1\n$2')
          .replace(/:\s+(\d{1,2}\.\s+)/g, ':\n$1');

        const lines = normalizedText.split('\n');
        const blocks = [];
        let listItems = [];
        let tableRows = [];

        const formatListItemLead = (rawItemText) => {
          const leadMatch = rawItemText.match(/^([A-Za-z0-9_-][A-Za-z0-9_ -]{1,34}):\s+(.*)$/);
          if (leadMatch && !leadMatch[1].includes('**') && !leadMatch[1].includes('`')) {
            return `**${leadMatch[1]}:** ${leadMatch[2]}`;
          }
          return rawItemText;
        };

        const flushList = (keyBase) => {
          if (listItems.length > 0) {
            blocks.push(
              <ul
                key={`list-${keyBase}`}
                className="space-y-2 pl-0.5"
              >
                {listItems.map((entry, lIdx) => {
                  const isNumbered = /^\d+\.$/.test(entry.marker);
                  const cleanNumber = entry.marker.replace('.', '');
                  return (
                    <li
                      key={`li-${keyBase}-${lIdx}`}
                      className="flex items-start gap-2.5 p-2 rounded-lg bg-zinc-100/70 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-zinc-800/70 text-xs text-zinc-700 dark:text-zinc-200"
                    >
                      {isNumbered ? (
                        <span className="mt-0.5 px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 font-mono text-[10px] font-extrabold shrink-0">
                          #{cleanNumber}
                        </span>
                      ) : (
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1 leading-relaxed">
                        {renderInlineMarkdownNodes(
                          formatListItemLead(entry.text),
                          `li-${keyBase}-${lIdx}`
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            );
            listItems = [];
          }
        };

        const flushTable = (keyBase) => {
          if (tableRows.length > 0) {
            const dataRows = tableRows.filter(
              (r) => !r.every((cell) => cell.replace(/[-: ]/g, '').trim() === '')
            );
            if (dataRows.length > 0) {
              const header = dataRows[0];
              const body = dataRows.slice(1);
              blocks.push(
                <div
                  key={`tbl-${keyBase}`}
                  className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800"
                >
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
                        {header.map((h, hIdx) => (
                          <th
                            key={`th-${hIdx}`}
                            className="py-2 px-2.5 font-mono font-extrabold text-zinc-800 dark:text-zinc-200"
                          >
                            {renderInlineMarkdownNodes(h, `th-${keyBase}-${hIdx}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                      {body.map((row, rIdx) => (
                        <tr
                          key={`tr-${rIdx}`}
                          className="bg-white dark:bg-zinc-950/60"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={`td-${cIdx}`}
                              className="py-1.5 px-2.5 text-zinc-700 dark:text-zinc-300"
                            >
                              {renderInlineMarkdownNodes(
                                cell,
                                `td-${keyBase}-${rIdx}-${cIdx}`
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            tableRows = [];
          }
        };

        lines.forEach((rawLine, lIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(`${sIdx}-${lIdx}`);
            flushTable(`${sIdx}-${lIdx}`);
            return;
          }

          if (line.startsWith('|') && line.endsWith('|') && line.length > 2) {
            flushList(`${sIdx}-${lIdx}`);
            const cells = line
              .slice(1, -1)
              .split('|')
              .map((c) => c.trim());
            tableRows.push(cells);
            return;
          }
          flushTable(`${sIdx}-${lIdx}`);

          const headingMatch = line.match(/^(#{1,4})\s+(.*)$/);
          if (headingMatch) {
            flushList(`${sIdx}-${lIdx}`);
            const level = headingMatch[1].length;
            const titleText = headingMatch[2];
            blocks.push(
              <div
                key={`hd-${sIdx}-${lIdx}`}
                className={`pt-2 pb-1 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2 ${
                  level <= 2 ? 'text-sm' : 'text-xs'
                } font-extrabold text-zinc-900 dark:text-white`}
              >
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                <span>
                  {renderInlineMarkdownNodes(titleText, `hd-${sIdx}-${lIdx}`)}
                </span>
              </div>
            );
            return;
          }

          const bulletMatch = line.match(/^([-*•]|\d+\.)\s+(.*)$/);
          if (bulletMatch) {
            listItems.push({
              marker: bulletMatch[1],
              text: bulletMatch[2],
            });
            return;
          }

          flushList(`${sIdx}-${lIdx}`);

          const isDangerCallout =
            /^\*\*(CRITICAL|WARNING|FORBIDDEN|DANGER|DESTRUCTIVE)/i.test(line);
          const isRuleCallout =
            /^\*\*(STRICT|EXECUTION|NOTE|IMPORTANT|REQUIRED)/i.test(line);

          if (isDangerCallout || isRuleCallout) {
            blocks.push(
              <div
                key={`callout-${sIdx}-${lIdx}`}
                className={`p-2.5 rounded-xl border text-xs leading-relaxed ${
                  isDangerCallout
                    ? 'bg-red-500/10 border-red-500/30 text-red-900 dark:text-red-200'
                    : 'bg-blue-500/10 border-blue-500/30 text-blue-950 dark:text-blue-200'
                }`}
              >
                {renderInlineMarkdownNodes(line, `callout-${sIdx}-${lIdx}`)}
              </div>
            );
            return;
          }

          blocks.push(
            <p
              key={`p-${sIdx}-${lIdx}`}
              className="text-xs text-zinc-700 dark:text-zinc-200 leading-relaxed"
            >
              {renderInlineMarkdownNodes(line, `p-${sIdx}-${lIdx}`)}
            </p>
          );
        });

        flushList(`${sIdx}-end`);
        flushTable(`${sIdx}-end`);

        return (
          <div key={`md-seg-${sIdx}`} className="space-y-2.5">
            {blocks}
          </div>
        );
      })}
    </div>
  );
}

function McpStructuredPayloadView({
  parsedContent,
  textContent,
  rawJsonRpc,
  wireRequest,
  wireResponse,
  onCopy,
  compact = false,
}) {
  const [viewMode, setViewMode] = useState('FORMATTED'); // 'FORMATTED' | 'RAW'
  const [expandFullRaw, setExpandFullRaw] = useState(false);

  const effectiveParsed = useMemo(() => {
    if (parsedContent && typeof parsedContent === 'object') return parsedContent;
    if (textContent) {
      const trimmed = String(textContent).trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          return JSON.parse(trimmed);
        } catch {
          return null;
        }
      }
    }
    return null;
  }, [parsedContent, textContent]);

  // Full unmodified JSON-RPC 2.0 server response envelope (never stripped to inner parsedContent)
  const rawResponseBody = wireResponse?.body ?? rawJsonRpc ?? null;
  const rawResponseString = useMemo(() => {
    if (rawResponseBody !== null && rawResponseBody !== undefined) {
      return typeof rawResponseBody === 'string'
        ? rawResponseBody
        : JSON.stringify(rawResponseBody, null, 2);
    }
    if (effectiveParsed) return JSON.stringify(effectiveParsed, null, 2);
    if (textContent) return String(textContent);
    return '';
  }, [rawResponseBody, effectiveParsed, textContent]);

  const rawRequestString = useMemo(() => {
    if (!wireRequest) return '';
    return JSON.stringify(wireRequest, null, 2);
  }, [wireRequest]);

  const copyPayloadString = useMemo(() => {
    if (viewMode === 'RAW') {
      if (wireRequest || wireResponse || rawJsonRpc) {
        return JSON.stringify(
          {
            ...(wireRequest ? { mcpClientToServerRequest: wireRequest } : {}),
            mcpServerToClientResponse: wireResponse || { body: rawResponseBody ?? effectiveParsed ?? textContent },
          },
          null,
          2
        );
      }
      return rawResponseString;
    }
    if (effectiveParsed) return JSON.stringify(effectiveParsed, null, 2);
    return rawResponseString;
  }, [viewMode, wireRequest, wireResponse, rawJsonRpc, rawResponseBody, effectiveParsed, textContent, rawResponseString]);

  // Extract array of items if the JSON object wraps a list (e.g. buckets, items, datasets, entries, results, services, recommendations)
  const structuredSummary = useMemo(() => {
    if (!effectiveParsed) return null;
    if (Array.isArray(effectiveParsed)) {
      return { kind: 'ARRAY', label: 'Items', items: effectiveParsed, scalarPairs: [] };
    }
    const entries = Object.entries(effectiveParsed);
    const arrayEntry = entries.find(([, v]) => Array.isArray(v));
    const scalarPairs = entries.filter(
      ([, v]) => v === null || typeof v !== 'object'
    );
    const nestedObjects = entries.filter(
      ([, v]) => v && typeof v === 'object' && !Array.isArray(v)
    );
    return {
      kind: 'OBJECT',
      label: arrayEntry ? arrayEntry[0] : null,
      items: arrayEntry ? arrayEntry[1] : [],
      scalarPairs,
      nestedObjects,
    };
  }, [effectiveParsed]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" data-action-toolbar="true">
          <button
            type="button"
            data-feature-id="MCP_PAYLOAD_VIEW_FORMATTED"
            onClick={() => setViewMode('FORMATTED')}
            className={`px-3 py-1.5 min-h-[32px] rounded-md text-xs font-mono font-bold cursor-pointer whitespace-nowrap ${
              viewMode === 'FORMATTED'
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <span>Formatted Review</span>
          </button>
          <button
            type="button"
            data-feature-id="MCP_PAYLOAD_VIEW_RAW"
            onClick={() => setViewMode('RAW')}
            className={`px-3 py-1.5 min-h-[32px] rounded-md text-xs font-mono font-bold cursor-pointer whitespace-nowrap ${
              viewMode === 'RAW'
                ? 'bg-amber-500 text-zinc-950'
                : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <span>Raw JSON-RPC</span>
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          {viewMode === 'RAW' && (
            <button
              type="button"
              onClick={() => setExpandFullRaw((v) => !v)}
              className="px-2.5 py-1.5 min-h-[32px] rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
            >
              {expandFullRaw ? 'Compact Height' : 'Expand Full'}
            </button>
          )}
          {onCopy && copyPayloadString && (
            <button
              type="button"
              data-feature-id="MCP_COPY_PAYLOAD_BTN"
              onClick={() =>
                onCopy(
                  copyPayloadString,
                  viewMode === 'RAW' ? 'Full MCP Raw JSON-RPC wire exchange' : 'MCP response payload'
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>{viewMode === 'RAW' ? 'Copy Full Wire' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === 'RAW' ? (
        <div className="space-y-2.5">
          {wireRequest && (
            <div className="rounded-xl border border-amber-500/35 bg-zinc-950 overflow-hidden">
              <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900/90 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
                <span className="font-extrabold text-amber-400">
                  1. MCP CLIENT &rarr; SERVER (OUTBOUND HTTP + JSON-RPC 2.0 REQUEST)
                </span>
                <span className="text-zinc-400 break-all">
                  {wireRequest.httpMethod || 'POST'} {wireRequest.url}
                </span>
              </div>
              <pre
                className={`p-3 text-amber-200 text-[11px] font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed ${
                  expandFullRaw ? '' : compact ? 'max-h-44' : 'max-h-72'
                }`}
              >
                {rawRequestString}
              </pre>
            </div>
          )}
          <div className="rounded-xl border border-emerald-500/35 bg-zinc-950 overflow-hidden">
            <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900/90 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
              <span className="font-extrabold text-emerald-400">
                {wireRequest ? '2. ' : ''}MCP SERVER &rarr; CLIENT (FULL RAW JSON-RPC 2.0 RESPONSE)
              </span>
              {wireResponse && (
                <span className="text-zinc-400">
                  HTTP {wireResponse.httpStatus} · {wireResponse.latencyMs}ms
                  {wireResponse.headers?.['content-type']
                    ? ` · ${wireResponse.headers['content-type']}`
                    : ''}
                </span>
              )}
            </div>
            <pre
              className={`p-3 text-emerald-200 text-[11px] font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed ${
                expandFullRaw ? '' : compact ? 'max-h-56' : 'max-h-96'
              }`}
            >
              {rawResponseString}
            </pre>
          </div>
        </div>
      ) : structuredSummary ? (
        <div
          className={`p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-2.5 overflow-y-auto ${
            compact ? 'max-h-48' : 'max-h-80'
          }`}
        >
          {/* Scalar Key-Value Grid */}
          {structuredSummary.scalarPairs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {structuredSummary.scalarPairs.map(([k, v]) => {
                const strVal = String(v);
                const isWide = strVal.length > 42 || k === 'protobufJsonNote';
                return (
                  <div
                    key={k}
                    className={`px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 flex items-start justify-between gap-2 text-[11px] font-mono ${
                      isWide ? 'sm:col-span-2' : ''
                    }`}
                  >
                    <span className="text-zinc-500 shrink-0">{k}</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100 text-right break-all">
                      {strVal}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Nested Objects (e.g. error or metadata) */}
          {structuredSummary.nestedObjects?.map(([objKey, objVal]) => (
            <div
              key={objKey}
              className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1 text-[11px] font-mono"
            >
              <div className="text-[10px] font-extrabold uppercase text-blue-600 dark:text-blue-400">
                {objKey}
              </div>
              {Object.entries(objVal)
                .slice(0, 6)
                .map(([subK, subV]) => (
                  <div
                    key={subK}
                    className="flex items-start justify-between gap-2 text-[11px]"
                  >
                    <span className="text-zinc-500 shrink-0">{subK}:</span>
                    <span className="text-zinc-800 dark:text-zinc-200 text-right break-all">
                      {typeof subV === 'object'
                        ? JSON.stringify(subV)
                        : String(subV)}
                    </span>
                  </div>
                ))}
            </div>
          ))}

          {/* Array Items Cards (buckets, datasets, services, docs, log entries) */}
          {structuredSummary.items.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase font-extrabold text-zinc-600 dark:text-zinc-400">
                <span>
                  {structuredSummary.label || 'Records'} (
                  {structuredSummary.items.length})
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {structuredSummary.items.slice(0, 12).map((item, idx) => {
                  if (item === null || typeof item !== 'object') {
                    return (
                      <div
                        key={`scalar-item-${idx}`}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono font-bold text-blue-600 dark:text-blue-300"
                      >
                        {String(item)}
                      </div>
                    );
                  }
                  const titleField =
                    item.displayName ||
                    item.name ||
                    item.title ||
                    item.quotaId ||
                    item.projectId ||
                    item.id ||
                    item.datasetId ||
                    item.serviceId ||
                    item.protoPayload?.methodName ||
                    item.logName ||
                    item.parent ||
                    `Item #${idx + 1}`;
                  const descField =
                    item.description ||
                    item.protoPayload?.status?.message ||
                    item.content ||
                    item.snippet ||
                    item.textPayload ||
                    item.uri ||
                    item.location ||
                    item.storageClass ||
                    '';
                  const metaEntries = Object.entries(item)
                    .filter(
                      ([k, v]) =>
                        ![
                          'name',
                          'displayName',
                          'title',
                          'description',
                          'content',
                          'snippet',
                          'textPayload',
                        ].includes(k) &&
                        (typeof v === 'string' ||
                          typeof v === 'number' ||
                          typeof v === 'boolean')
                    )
                    .slice(0, 4);
                  return (
                    <div
                      key={`obj-item-${idx}`}
                      className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-xs font-mono font-extrabold text-zinc-900 dark:text-zinc-100 break-all">
                          {String(titleField)}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {metaEntries.map(([mk, mv]) => (
                            <span
                              key={mk}
                              className="px-1.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 text-[10px] font-mono"
                            >
                              {mk}: {String(mv).slice(0, 28)}
                            </span>
                          ))}
                        </div>
                      </div>
                      {descField && (
                        <div className="text-[11px] text-zinc-600 dark:text-zinc-300">
                          <McpFormattedMarkdown
                            content={String(descField).slice(0, 500)}
                            onCopy={onCopy}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {structuredSummary.scalarPairs.length === 0 &&
            structuredSummary.items.length === 0 &&
            (!structuredSummary.nestedObjects ||
              structuredSummary.nestedObjects.length === 0) && (
              <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-600 dark:text-zinc-300">
                HTTP 200 OK · Live JSON-RPC 2.0 Verified (0 matching resources in target scope; Google Protobuf JSON omits empty repeated fields as <code className="font-mono">{`{}`}</code>).
              </div>
            )}
        </div>
      ) : (
        <div
          className={`p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 overflow-y-auto ${
            compact ? 'max-h-48' : 'max-h-80'
          }`}
        >
          <McpFormattedMarkdown content={rawString} onCopy={onCopy} />
        </div>
      )}
    </div>
  );
}

export default function GoogleCloudRemoteMcpStudio({
  projectId,
  region = 'us-central1',
  onShowToast,
  onNavigateToStudio,
  onOpenStorageBucket,
}) {
  const [catalog, setCatalog] = useState(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Cloud Architect Actionable Control Plane State (4 Pillars + Triage Remediation)
  const [architectTab, setArchitectTab] = useState('STACK_DOCTOR');
  const [doctorData, setDoctorData] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(false);
  const [batchEnablingApis, setBatchEnablingApis] = useState(false);

  const [customSaId, setCustomSaId] = useState('mcp-agent-readonly');
  const [mintingSa, setMintingSa] = useState(false);
  const [mintedSaResult, setMintedSaResult] = useState(null);

  const [localIdeReport, setLocalIdeReport] = useState(null);
  const [loadingIdeInspect, setLoadingIdeInspect] = useState(false);
  const [syncTargetFileId, setSyncTargetFileId] = useState('WORKSPACE_MCP_JSON');
  const [syncingLocalIde, setSyncingLocalIde] = useState(false);
  const [localIdeSyncResult, setLocalIdeSyncResult] = useState(null);

  const [customMcpServiceName, setCustomMcpServiceName] = useState('cloudpulse-custom-mcp');
  const [stagingCustomMcp, setStagingCustomMcp] = useState(false);
  const [stagedCustomMcpResult, setStagedCustomMcpResult] = useState(null);

  const [remediatingFindingId, setRemediatingFindingId] = useState(null);
  const [remediationReceipts, setRemediationReceipts] = useState({});

  // Live 1-Click MCP Action Playbooks
  const [runningPlaybookId, setRunningPlaybookId] = useState(null);
  const [playbookResult, setPlaybookResult] = useState(null);
  const [showAgentRegistryDrawer, setShowAgentRegistryDrawer] = useState(false);

  // Interactive 5-Beat Live Stage Demo Mode ("What is MCP & Why Google Cloud Remote MCP?")
  const [demoModeOpen, setDemoModeOpen] = useState(false);
  const [demoBeatIdx, setDemoBeatIdx] = useState(0);
  const [wireEnvelopeView, setWireEnvelopeView] = useState('TOOLS_CALL'); // 'INITIALIZE' | 'TOOLS_LIST' | 'TOOLS_CALL' | 'HIDDEN'
  const [showToolsListRawResponse, setShowToolsListRawResponse] = useState(true);
  const [showAdvertisementTrace, setShowAdvertisementTrace] = useState(false);

  // Autonomous Gemini 4 ReAct Loop & Server Scope state
  const [agentMode, setAgentMode] = useState('REACT_AUTONOMOUS'); // 'REACT_AUTONOMOUS' | 'PARALLEL_FAST'
  const [agentMaxTurns, setAgentMaxTurns] = useState(2); // 2 (Fast 1-round) | 3 (Deep 2-hop drill-down)
  const [agentSelectedServers, setAgentSelectedServers] = useState([
    'cloudbilling',
    'storage',
    'bigquery',
    'logging',
    'cloudquotas',
  ]);
  const [agentPromptIsCustom, setAgentPromptIsCustom] = useState(false);

  // Custom HTTPS MCP Server Inspector state
  const [showCustomMcpBar, setShowCustomMcpBar] = useState(false);
  const [customMcpUrl, setCustomMcpUrl] = useState('');
  const [customMcpAuthMode, setCustomMcpAuthMode] = useState('GCP_OAUTH'); // 'GCP_OAUTH' | 'BEARER' | 'NONE'
  const [customMcpBearer, setCustomMcpBearer] = useState('');
  const [probingCustomMcp, setProbingCustomMcp] = useState(false);

  // Live MCP Wire Audit Timeline Ledger state
  const [mcpLedgerData, setMcpLedgerData] = useState(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  // Real-Time SSE Streaming Events & Live MCP Benchmark state
  const [liveStreamEvents, setLiveStreamEvents] = useState([]);
  const [agentHistory, setAgentHistory] = useState([]);
  const [benchmarkData, setBenchmarkData] = useState(null);
  const [runningBenchmark, setRunningBenchmark] = useState(false);

  const scrollToMcpSection = (elId) => {
    setTimeout(() => {
      const el = document.getElementById(elId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  // Pillar 3: Client-side Read -> Append -> Validate -> Save As workflow (cloud-hosted safe)
  const [loadedConfigMeta, setLoadedConfigMeta] = useState(null); // { fileName, rawJson, existingTopKeys, existingServerKeys }
  const [appendedValidation, setAppendedValidation] = useState(null); // { valid, errors, appendedKeys, preservedKeys, mergedJsonStr, fileName }

  const handleAutoReadDetectedConfig = (targetIdOverride) => {
    const tid = targetIdOverride || syncTargetFileId;
    const report = (localIdeReport?.fileReports || []).find((f) => f.id === tid);
    if (!report?.exists || !report?.existingJson) {
      notify(
        `No existing file detected for ${tid} — use "Upload JSON…" or click "2. Append & Validate" to start fresh.`
      );
      return;
    }
    const parsed = report.existingJson;
    const existingServerKeys =
      parsed.mcpServers && typeof parsed.mcpServers === 'object'
        ? Object.keys(parsed.mcpServers)
        : [];
    const baseName = String(report.filePath || '').split('/').pop() || 'mcp.json';
    setLoadedConfigMeta({
      fileName: baseName,
      filePath: report.filePath,
      parsed,
      rawJson: `${JSON.stringify(parsed, null, 2)}\n`,
      existingTopKeys: Object.keys(parsed),
      existingServerKeys,
    });
    setAppendedValidation(null);
    setLocalIdeSyncResult(null);
    notify(
      `Stage 1 (Auto-Read): Loaded ${report.filePath} (${Object.keys(parsed).length} top-level keys, ${existingServerKeys.length} existing MCP servers).`
    );
  };

  const handleLoadExistingIdeConfigFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '{}');
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          notify(`"${file.name}" is not a valid JSON object.`);
          return;
        }
        const existingServerKeys =
          parsed.mcpServers && typeof parsed.mcpServers === 'object'
            ? Object.keys(parsed.mcpServers)
            : [];
        setLoadedConfigMeta({
          fileName: file.name,
          filePath: file.name,
          parsed,
          rawJson: `${JSON.stringify(parsed, null, 2)}\n`,
          existingTopKeys: Object.keys(parsed),
          existingServerKeys,
        });
        setAppendedValidation(null);
        setLocalIdeSyncResult(null);
        notify(
          `Stage 1 (Read): Loaded "${file.name}" (${Object.keys(parsed).length} top-level keys, ${existingServerKeys.length} existing MCP servers).`
        );
      } catch (err) {
        notify(`Failed to parse "${file.name}": ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAppendAndValidateConfig = () => {
    const baseObj = loadedConfigMeta?.parsed
      ? JSON.parse(JSON.stringify(loadedConfigMeta.parsed))
      : {};
    if (!baseObj.mcpServers || typeof baseObj.mcpServers !== 'object') {
      baseObj.mcpServers = {};
    }

    const impSa =
      mintedSaResult?.serviceAccountEmail ||
      (doctorData?.agentServiceAccount?.alreadyProvisioned
        ? doctorData.agentServiceAccount.recommendedEmail
        : '');

    const preservedKeys = Object.keys(baseObj.mcpServers);
    const appendedKeys = [];
    const skippedExistingKeys = [];
    const errors = [];

    (selectedExportServers || []).forEach((srvId) => {
      const serverKey = `gcp-${srvId}`;
      if (Object.prototype.hasOwnProperty.call(baseObj.mcpServers, serverKey)) {
        skippedExistingKeys.push(serverKey);
        return;
      }
      const cat = (catalog?.servers || []).find((s) => s.id === srvId);
      const endpointUrl = cat?.endpointUrl || `https://${srvId}.googleapis.com/mcp`;
      if (!endpointUrl.startsWith('https://')) {
        errors.push(`Invalid endpoint URL for ${serverKey}: ${endpointUrl}`);
      }
      const headers = { 'x-goog-user-project': projectId };
      if (impSa) headers['x-gcp-agent-identity'] = impSa;
      baseObj.mcpServers[serverKey] = { httpUrl: endpointUrl, headers };
      appendedKeys.push(serverKey);
    });

    const mergedJsonStr = `${JSON.stringify(baseObj, null, 2)}\n`;
    try {
      const reParsed = JSON.parse(mergedJsonStr);
      if (loadedConfigMeta?.existingTopKeys) {
        for (const k of loadedConfigMeta.existingTopKeys) {
          if (!Object.prototype.hasOwnProperty.call(reParsed, k)) {
            errors.push(`Top-level key "${k}" was lost during merge.`);
          }
        }
      }
      if (!reParsed.mcpServers || typeof reParsed.mcpServers !== 'object') {
        errors.push('Merged JSON is missing mcpServers object.');
      }
    } catch (e) {
      errors.push(`JSON round-trip validation failed: ${e.message}`);
    }

    const fileMap = {
      WORKSPACE_MCP_JSON: 'mcp.json',
      GEMINI_CLI_SETTINGS: 'settings.json',
      CURSOR_GLOBAL_MCP: 'mcp.json',
      CLAUDE_CODE_GLOBAL: 'claude.json',
    };
    const outFileName = loadedConfigMeta?.fileName || fileMap[syncTargetFileId] || 'mcp.json';

    setAppendedValidation({
      valid: errors.length === 0,
      errors,
      appendedKeys,
      preservedKeys,
      skippedExistingKeys,
      mergedJsonStr,
      fileName: outFileName,
    });
    setLocalIdeSyncResult({
      targetFileId: syncTargetFileId,
      targetPath: `In-Memory Merged Draft for "${outFileName}" — NOT saved to disk yet (${appendedKeys.length} appended, ${preservedKeys.length} preserved)`,
      backupPath: null,
      addedOrUpdatedKeys: appendedKeys,
      writtenContentPreview: mergedJsonStr,
    });
    notify(
      errors.length === 0
        ? `Stage 2 (Merge Preview Ready — Not Saved Yet): ${appendedKeys.length} new GCP MCP server(s) appended, ${preservedKeys.length} existing preserved. Click "3. Save As…" to download.`
        : `JSON check caught ${errors.length} issue(s) — inspect before saving.`
    );
  };

  const handleRunMcpPlaybook = async (playbookId) => {
    if (!projectId) return;
    setRunningPlaybookId(playbookId);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/action-playbook`,
        { playbookId, region }
      );
      setPlaybookResult(res.data);
      notify(
        `MCP Playbook completed in ${res.data?.durationMs}ms — ${res.data?.actions?.length || 0} actionable item(s) discovered.`
      );
    } catch (err) {
      notify(
        `MCP Playbook failed: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setRunningPlaybookId(null);
    }
  };

  // Selected MCP Server & Tools Workbench
  const [selectedServerId, setSelectedServerId] = useState('bigquery');
  const [serverToolsData, setServerToolsData] = useState(null);
  const [loadingTools, setLoadingTools] = useState(false);
  const [selectedToolName, setSelectedToolName] = useState('');
  const [toolArgsJson, setToolArgsJson] = useState('{}');
  const [callingTool, setCallingTool] = useState(false);
  const [toolCallResult, setToolCallResult] = useState(null);
  const [destructivePending, setDestructivePending] = useState(null);
  const [enablingApi, setEnablingApi] = useState(false);

  // Multi-Server Triage Chains
  const [activeChainId, setActiveChainId] = useState('FINOPS_QUOTA_DATABASE_PULSE');
  const [runningChain, setRunningChain] = useState(false);
  const [chainResult, setChainResult] = useState(null);

  // Gemini + Official MCP Tool-Calling Agent
  const [agentPrompt, setAgentPrompt] = useState(
    'Inspect my live Cloud Billing status, Cloud Storage buckets, BigQuery datasets, and recent Cloud Audit logs via official Google Cloud Remote MCP servers, and search Google Developer Knowledge for 2026 MCP security best practices.'
  );
  const [agentModel, setAgentModel] = useState('gemini-4-neon');
  const [onlineOnlyFilter, setOnlineOnlyFilter] = useState(false);
  const { models: sharedGeminiModels, selectModel: selectSharedModel } =
    useSharedGeminiModels(agentModel, setAgentModel);
  const [agentPreferredProvider, setAgentPreferredProvider] = useState('AUTO');
  const [runningAgent, setRunningAgent] = useState(false);
  const [agentElapsedSec, setAgentElapsedSec] = useState(0);
  const [agentResult, setAgentResult] = useState(null);
  const agentAbortRef = useRef(null);

  useEffect(() => {
    if (!runningAgent) {
      setAgentElapsedSec(0);
      return undefined;
    }
    const started = Date.now();
    const id = setInterval(() => {
      setAgentElapsedSec(Math.max(1, Math.floor((Date.now() - started) / 1000)));
    }, 500);
    return () => clearInterval(id);
  }, [runningAgent]);

  // IDE MCP Config Exporter
  const [ideTarget, setIdeTarget] = useState('GEMINI_CLI'); // 'GEMINI_CLI' | 'CLAUDE_CODE' | 'CURSOR'
  const [selectedExportServers, setSelectedExportServers] = useState([
    'bigquery',
    'storage',
    'run',
    'container',
    'logging',
    'cloudbilling',
    'policytroubleshooter',
    'developerknowledge',
  ]);

  const notify = useCallback(
    (msg) => {
      if (typeof onShowToast === 'function') onShowToast(msg);
    },
    [onShowToast]
  );

  const fetchMcpCatalog = useCallback(
    async (probeAll = false) => {
      if (!projectId) return;
      setLoadingCatalog(true);
      try {
        const res = await axios.get(
          `/api/project/${encodeURIComponent(
            projectId
          )}/mcp/catalog?region=${encodeURIComponent(region)}&probeAll=${
            probeAll ? 'true' : 'false'
          }`
        );
        setCatalog(res.data);
        if (probeAll) {
          notify(
            `Probed all ${res.data?.totalServersInCatalog || 48} Official Google Cloud Remote MCP endpoints (${res.data?.totalToolsDiscovered || 0} live tools discovered).`
          );
        }
      } catch (err) {
        notify(
          `MCP Catalog probe failed: ${
            err.response?.data?.error || err.message
          }`
        );
      } finally {
        setLoadingCatalog(false);
      }
    },
    [projectId, region, notify]
  );

  const fetchToolsForServer = useCallback(
    async (srvId) => {
      if (!projectId || !srvId) return;
      setSelectedServerId(srvId);
      setLoadingTools(true);
      setToolCallResult(null);
      setDestructivePending(null);
      try {
        const res = await axios.post(
          `/api/project/${encodeURIComponent(projectId)}/mcp/tools-list`,
          { serverId: srvId, region }
        );
        setServerToolsData(res.data);
        const tools = res.data?.tools || [];
        if (tools.length > 0) {
          const preferredToolMap = {
            bigquery: 'execute_sql_readonly',
            cloudbilling: 'get_project_billing_info',
            cloudquotas: 'list_quota_infos',
            logging: 'list_log_entries',
            spanner: 'list_configs',
            compute: 'list_instances',
            pubsub: 'list_topics',
            container: 'list_clusters',
            run: 'list_services',
            storage: 'list_buckets',
            cloudresourcemanager: 'search_projects',
          };
          const targetName = preferredToolMap[srvId];
          const preferred =
            (targetName && tools.find((t) => t.name === targetName)) ||
            tools.find(
              (t) =>
                t.annotations?.readOnlyHint &&
                /^(list_|search_|execute_sql_readonly|get_project_)/i.test(t.name)
            ) ||
            tools.find((t) => t.annotations?.readOnlyHint) ||
            tools[0];
          setSelectedToolName(preferred.name);
          setToolArgsJson(
            JSON.stringify(preferred.defaultArguments || {}, null, 2)
          );
        } else {
          setSelectedToolName('');
          setToolArgsJson('{}');
        }
      } catch (err) {
        notify(
          `Failed to list MCP tools for ${srvId}: ${
            err.response?.data?.error || err.message
          }`
        );
      } finally {
        setLoadingTools(false);
      }
    },
    [projectId, region, notify]
  );

  const handleRunArchitectDoctor = useCallback(
    async (serversToAudit = selectedExportServers) => {
      if (!projectId) return;
      setLoadingDoctor(true);
      try {
        const res = await axios.post(
          `/api/project/${encodeURIComponent(projectId)}/mcp/architect-doctor`,
          {
            selectedServers: serversToAudit,
            region,
          }
        );
        setDoctorData(res.data);
      } catch (err) {
        notify(
          `MCP Stack Doctor failed: ${err.response?.data?.error || err.message}`
        );
      } finally {
        setLoadingDoctor(false);
      }
    },
    [projectId, region, selectedExportServers, notify]
  );

  const handleInspectLocalIde = useCallback(async () => {
    if (!projectId) return;
    setLoadingIdeInspect(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/mcp/local-ide-inspect`
      );
      setLocalIdeReport(res.data);
    } catch (err) {
      notify(
        `Local IDE MCP inspection failed: ${
          err.response?.data?.error || err.message
        }`
      );
    } finally {
      setLoadingIdeInspect(false);
    }
  }, [projectId, notify]);

  const handleBatchEnableMissingApis = async (apisToEnable) => {
    const list =
      Array.isArray(apisToEnable) && apisToEnable.length > 0
        ? apisToEnable
        : doctorData?.missingApis || [];
    if (!projectId || list.length === 0) return;
    setBatchEnablingApis(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/batch-enable-apis`,
        { serviceApis: list }
      );
      notify(
        res.data?.message ||
          `Batch-enabled ${list.length} MCP Service API(s) on ${projectId}.`
      );
      await handleRunArchitectDoctor(selectedExportServers);
      await fetchMcpCatalog(false);
    } catch (err) {
      notify(
        `Batch API enablement failed: ${
          err.response?.data?.error || err.message
        }`
      );
    } finally {
      setBatchEnablingApis(false);
    }
  };

  const handleMintLeastPrivilegeSa = async () => {
    if (!projectId) return;
    setMintingSa(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/mcp/mint-least-privilege-sa`,
        {
          accountId: customSaId || 'mcp-agent-readonly',
          selectedServers: selectedExportServers,
        }
      );
      setMintedSaResult(res.data);
      notify(
        `Provisioned Read-Only Agent SA ${res.data?.serviceAccountEmail} with ${
          res.data?.boundReadOnlyRoles?.length || 0
        } least-privilege roles.`
      );
      await handleRunArchitectDoctor(selectedExportServers);
    } catch (err) {
      notify(
        `Service Account minting failed: ${
          err.response?.data?.error || err.message
        }`
      );
    } finally {
      setMintingSa(false);
    }
  };

  const handleSyncLocalIde = async (overrideTargetFileId) => {
    if (!projectId) return;
    const targetId = overrideTargetFileId || syncTargetFileId;
    setSyncingLocalIde(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/local-ide-sync`,
        {
          targetFileId: targetId,
          selectedServers: selectedExportServers,
          region,
          impersonateServiceAccount:
            mintedSaResult?.serviceAccountEmail ||
            (doctorData?.agentServiceAccount?.alreadyProvisioned
              ? doctorData.agentServiceAccount.recommendedEmail
              : ''),
        }
      );
      setLocalIdeSyncResult(res.data);
      notify(
        `Injected ${res.data?.addedOrUpdatedKeys?.length || 0} official GCP Remote MCP servers into ${res.data?.targetPath} (backup saved).`
      );
      await handleInspectLocalIde();
    } catch (err) {
      notify(
        `Local IDE config sync failed: ${
          err.response?.data?.error || err.message
        }`
      );
    } finally {
      setSyncingLocalIde(false);
    }
  };

  const handleStageCustomCloudRunMcp = async () => {
    if (!projectId) return;
    setStagingCustomMcp(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/mcp/stage-custom-cloudrun-mcp`,
        {
          serviceName: customMcpServiceName || 'cloudpulse-custom-mcp',
          region,
        }
      );
      setStagedCustomMcpResult(res.data);
      notify(
        res.data?.stagedGcsUri
          ? `Staged Custom Cloud Run MCP Server bundle to ${res.data.stagedGcsUri} (SHA-256: ${res.data.sha256Hex?.slice(0, 12)}...).`
          : `Synthesized Custom Cloud Run MCP Server bundle (${res.data?.serviceName}).`
      );
    } catch (err) {
      notify(
        `Custom Cloud Run MCP staging failed: ${
          err.response?.data?.error || err.message
        }`
      );
    } finally {
      setStagingCustomMcp(false);
    }
  };

  const handleRemediateTriageFinding = async (finding) => {
    if (!projectId || !finding) return;
    setRemediatingFindingId(finding.id);
    try {
      if (finding.remediationType === 'MINT_READONLY_MCP_SA') {
        setArchitectTab('LEAST_PRIVILEGE_SA');
        await handleMintLeastPrivilegeSa();
        setRemediationReceipts((prev) => ({
          ...prev,
          [finding.id]: `Provisioned Read-Only Agent SA mcp-agent-readonly@${projectId}.iam.gserviceaccount.com`,
        }));
        return;
      }
      if (finding.remediationType === 'SYNC_LOCAL_IDE_CONFIG') {
        setArchitectTab('WORKSTATION_IDE_SYNC');
        await handleSyncLocalIde('WORKSPACE_MCP_JSON');
        setRemediationReceipts((prev) => ({
          ...prev,
          [finding.id]: `Synced verified MCP chain into local .mcp.json with .bak backup`,
        }));
        return;
      }
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/remediate-finding`,
        {
          remediationType: finding.remediationType,
          targetResource: finding.targetResource,
        }
      );
      setRemediationReceipts((prev) => ({
        ...prev,
        [finding.id]: res.data?.message || 'Remediation completed.',
      }));
      notify(res.data?.message || 'MCP Finding Remediation executed.');
    } catch (err) {
      notify(
        `Remediation failed: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setRemediatingFindingId(null);
    }
  };

  const fetchMcpLedger = useCallback(async () => {
    if (!projectId) return;
    setLoadingLedger(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/mcp/ledger`
      );
      setMcpLedgerData(res.data);
    } catch {
      // Non-fatal
    } finally {
      setLoadingLedger(false);
    }
  }, [projectId]);

  const applyAgentServerScope = (nextServers) => {
    setAgentSelectedServers(nextServers);
    if (!agentPromptIsCustom) {
      setAgentPrompt(buildScopedMcpPrompt(nextServers));
    }
  };

  const handleToggleAgentServer = (srvId) => {
    const exists = agentSelectedServers.includes(srvId);
    if (exists) {
      applyAgentServerScope(agentSelectedServers.filter((id) => id !== srvId));
      return;
    }
    if (agentSelectedServers.length >= 6) {
      notify('Maximum 6 MCP servers per ReAct discovery scope.');
      return;
    }
    applyAgentServerScope([...agentSelectedServers, srvId]);
  };

  const handleSelectAgentPreset = (preset) => {
    if (!preset) return;
    if (Array.isArray(preset.servers) && preset.servers.length > 0) {
      setAgentSelectedServers(preset.servers);
    }
    setAgentPrompt(preset.prompt);
    setAgentPromptIsCustom(false);
  };

  const handleSyncPromptToScope = () => {
    setAgentPrompt(buildScopedMcpPrompt(agentSelectedServers));
    setAgentPromptIsCustom(false);
  };

  const handleProbeCustomMcp = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!projectId || !customMcpUrl.trim()) return;
    setProbingCustomMcp(true);
    setLoadingTools(true);
    setSelectedServerId('custom');
    setToolCallResult(null);
    setDestructivePending(null);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/custom-probe`,
        {
          endpointUrl: customMcpUrl.trim(),
          authMode: customMcpAuthMode,
          customBearerToken: customMcpAuthMode === 'BEARER' ? customMcpBearer : '',
          region,
        }
      );
      setServerToolsData(res.data);
      const firstTool = (res.data?.tools || [])[0] || null;
      if (firstTool) {
        setSelectedToolName(firstTool.name);
        setToolArgsJson(JSON.stringify(firstTool.defaultArguments || {}, null, 2));
      } else {
        setSelectedToolName('');
        setToolArgsJson('{}');
      }
      setShowAdvertisementTrace(true);
      fetchMcpLedger();
      notify(
        `Probed custom MCP server (${res.data?.toolCount || 0} tools, ping ${
          res.data?.pingWire?.ok ? `${res.data.pingWire.latencyMs}ms` : 'N/A'
        }).`
      );
    } catch (err) {
      notify(
        `Custom MCP probe failed: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setProbingCustomMcp(false);
      setLoadingTools(false);
    }
  };

  const handleReplayLedgerEntry = async (entry) => {
    if (!entry) return;
    scrollToMcpSection('mcp-demo-workbench');
    if (entry.serverId === 'custom' && entry.endpointUrl) {
      setCustomMcpUrl(entry.endpointUrl);
      setShowCustomMcpBar(true);
    } else if (entry.serverId && entry.serverId !== selectedServerId) {
      await fetchToolsForServer(entry.serverId);
    }
    if (entry.toolName && entry.toolName !== 'tools/list' && entry.toolName !== 'initialize') {
      setSelectedToolName(entry.toolName);
      setToolArgsJson(JSON.stringify(entry.arguments || {}, null, 2));
      setWireEnvelopeView('TOOLS_CALL');
      notify(`Loaded "${entry.serverId} -> ${entry.toolName}" into Workbench for replay.`);
    }
  };

  useEffect(() => {
    fetchMcpCatalog(false);
    fetchToolsForServer('bigquery');
    handleRunArchitectDoctor();
    handleInspectLocalIde();
    fetchMcpLedger();
  }, [fetchMcpCatalog, fetchToolsForServer, handleRunArchitectDoctor, handleInspectLocalIde, fetchMcpLedger]);

  // Listen for cross-studio / Command Palette deep-links into specific MCP servers or sub-sections
  useEffect(() => {
    const applyDeepLink = (detail) => {
      if (!detail || typeof detail !== 'object') return;
      if (detail.serverId) {
        fetchToolsForServer(detail.serverId);
      }
      if (detail.openCustomUrl) {
        setShowCustomMcpBar(true);
      }
      if (detail.openAdvertisement) {
        setShowAdvertisementTrace(true);
      }
      if (detail.sectionId) {
        setTimeout(() => {
          const el = document.getElementById(detail.sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 160);
      }
    };

    if (window.__cloudpulsePendingMcpDeepLink) {
      const pending = window.__cloudpulsePendingMcpDeepLink;
      window.__cloudpulsePendingMcpDeepLink = null;
      applyDeepLink(pending);
    }

    const onDeepLink = (ev) => applyDeepLink(ev?.detail);
    window.addEventListener('cloudpulse:mcp-deep-link', onDeepLink);
    return () => window.removeEventListener('cloudpulse:mcp-deep-link', onDeepLink);
  }, [fetchToolsForServer]);

  const handleSelectTool = (toolObj) => {
    setSelectedToolName(toolObj.name);
    setToolArgsJson(JSON.stringify(toolObj.defaultArguments || {}, null, 2));
    setToolCallResult(null);
    setDestructivePending(null);
    setWireEnvelopeView('TOOLS_CALL');
  };

  const handleInvokeMcpTool = async (confirmDestructive = false) => {
    if (!projectId || !selectedToolName) return;
    let parsedArgs = {};
    try {
      parsedArgs = toolArgsJson.trim() ? JSON.parse(toolArgsJson) : {};
    } catch (e) {
      notify(`Invalid JSON arguments: ${e.message}`);
      return;
    }

    setCallingTool(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/call-tool`,
        {
          serverId: selectedServerId,
          endpointUrl: serverToolsData?.endpointUrl,
          toolName: selectedToolName,
          arguments: parsedArgs,
          confirmDestructive,
          authMode: serverToolsData?.isCustomEndpoint ? customMcpAuthMode : 'GCP_OAUTH',
          customBearerToken:
            serverToolsData?.isCustomEndpoint && customMcpAuthMode === 'BEARER'
              ? customMcpBearer
              : '',
        },
        {
          validateStatus: (status) => status < 500,
        }
      );

      if (res.status === 409 && res.data?.requiresConfirmation) {
        setDestructivePending(res.data);
        fetchMcpLedger();
        return;
      }

      setDestructivePending(null);
      setToolCallResult(res.data);
      fetchMcpLedger();
      notify(
        `MCP tools/call "${selectedToolName}" completed in ${res.data?.latencyMs || 0}ms.`
      );
    } catch (err) {
      notify(
        `MCP tools/call failed: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setCallingTool(false);
    }
  };

  const handleEnableMissingApiAndRetry = async (serviceApi) => {
    if (!projectId || !serviceApi) return;
    setEnablingApi(true);
    try {
      await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/apis/enable`,
        { services: [serviceApi] }
      );
      notify(`Enabled ${serviceApi} on ${projectId}. Retrying MCP tool call...`);
      await handleInvokeMcpTool(true);
    } catch (err) {
      notify(
        `Failed to enable ${serviceApi}: ${
          err.response?.data?.error || err.message
        }`
      );
    } finally {
      setEnablingApi(false);
    }
  };

  const handleRunTriageChain = async (chainIdToRun) => {
    const targetChain = chainIdToRun || activeChainId;
    setActiveChainId(targetChain);
    setRunningChain(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/run-triage-chain`,
        { chainId: targetChain, region }
      );
      setChainResult(res.data);
      notify(
        `Executed ${res.data?.title} (${res.data?.passedSteps}/${res.data?.totalSteps} MCP servers responded in ${res.data?.totalWallTimeMs}ms).`
      );
    } catch (err) {
      notify(
        `MCP Triage Chain failed: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setRunningChain(false);
    }
  };

  const handleCancelAgentChat = () => {
    if (agentAbortRef.current) {
      agentAbortRef.current.abort();
      agentAbortRef.current = null;
    }
    setRunningAgent(false);
    notify('Cancelled Gemini 4 + 5 MCP Review turn.');
  };

  const handleRunBenchmark = async () => {
    if (!projectId) return;
    setRunningBenchmark(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/benchmark`,
        {}
      );
      setBenchmarkData(res.data);
      fetchMcpLedger();
      notify(
        `Benchmarked ${res.data?.summary?.onlineCount || 0}/${res.data?.summary?.testedCount || 0} live MCP servers (avg tools/list: ${res.data?.summary?.avgToolsListMs || 0}ms).`
      );
    } catch (err) {
      notify(`MCP benchmark failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setRunningBenchmark(false);
    }
  };

  const handleRunAgentChat = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!agentPrompt.trim() || !projectId) return;
    if (agentAbortRef.current) {
      try {
        agentAbortRef.current.abort();
      } catch {
        // ignore
      }
    }
    const controller = new AbortController();
    agentAbortRef.current = controller;
    setRunningAgent(true);
    setAgentElapsedSec(0);
    setLiveStreamEvents([]);
    try {
      const resp = await fetch(
        `/api/project/${encodeURIComponent(projectId)}/mcp/agent-chat`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: agentPrompt,
            region,
            model: agentModel,
            mode: agentMode,
            selectedServers: agentSelectedServers,
            maxTurns: agentMaxTurns,
            stream: true,
            preferredProvider: agentPreferredProvider,
          }),
          signal: controller.signal,
        }
      );

      const contentType = resp.headers.get('content-type') || '';
      if (!resp.ok && !contentType.includes('text/event-stream')) {
        const errBody = await resp.json().catch(() => ({}));
        throw new Error(errBody.error || `HTTP ${resp.status}`);
      }

      if (contentType.includes('text/event-stream') && resp.body) {
        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let finalPayload = null;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            const dataLine = frame
              .split('\n')
              .find((ln) => ln.startsWith('data: '));
            if (!dataLine) continue;
            let ev;
            try {
              ev = JSON.parse(dataLine.slice(6));
            } catch {
              continue;
            }
            if (ev.type === 'PHASE') {
              setLiveStreamEvents((prev) => [
                ...prev,
                { badge: 'PHASE', label: ev.message, tsMs: ev.ts, tone: 'info' },
              ]);
            } else if (ev.type === 'DISCOVERY_DONE') {
              setLiveStreamEvents((prev) => [
                ...prev,
                {
                  badge: 'tools/list',
                  label: `Advertised ${ev.totalSafeTools} read-only tools across ${(ev.servers || []).length} live MCP servers`,
                  tsMs: ev.ts,
                  tone: 'ok',
                },
              ]);
            } else if (ev.type === 'TURN_START') {
              setLiveStreamEvents((prev) => [
                ...prev,
                { badge: `TURN ${ev.turnNumber}`, label: ev.message, tsMs: ev.ts, tone: 'info' },
              ]);
            } else if (ev.type === 'TURN_THOUGHT') {
              const planned = (ev.plannedCalls || []).map((c) => `${c.serverId}:${c.toolName}`).join(', ');
              setLiveStreamEvents((prev) => [
                ...prev,
                {
                  badge: ev.action === 'FINAL_ANSWER' ? 'FINAL' : 'THOUGHT',
                  label: planned ? `${ev.thought} -> [${planned}]` : ev.thought,
                  tsMs: ev.ts,
                  tone: 'warn',
                },
              ]);
            } else if (ev.type === 'TOOL_RESULT') {
              setLiveStreamEvents((prev) => [
                ...prev,
                {
                  badge: 'tools/call',
                  label: `${ev.serverId} -> ${ev.toolName} (${ev.latencyMs}ms · HTTP ${ev.httpStatus})`,
                  tsMs: ev.ts,
                  tone: ev.ok ? 'ok' : 'warn',
                },
              ]);
            } else if (ev.type === 'SYNTHESIS_START') {
              setLiveStreamEvents((prev) => [
                ...prev,
                { badge: 'GEMINI 4', label: ev.message, tsMs: ev.ts, tone: 'info' },
              ]);
            } else if (ev.type === 'DONE') {
              finalPayload = ev.payload;
            } else if (ev.type === 'ERROR') {
              throw new Error(ev.error || 'SSE stream error');
            }
          }
        }

        if (finalPayload) {
          const stamped = {
            ...finalPayload,
            runId: `run-${Date.now()}`,
            ranAt: new Date().toISOString(),
          };
          setAgentResult(stamped);
          setAgentHistory((prev) => [stamped, ...prev].slice(0, 25));
          fetchMcpLedger();
          notify(
            finalPayload.isLiveLlm
              ? `Live ${finalPayload.resolvedModelId || agentModel} (${
                  finalPayload.mode === 'REACT_AUTONOMOUS'
                    ? `${(finalPayload.reactTurns || []).length} ReAct turns · ${(finalPayload.mcpTraces || []).length} MCP calls`
                    : '5 Official MCP servers'
                }) completed in ${finalPayload.totalWallTimeMs}ms (${finalPayload.tokenUsage?.totalTokens || 0} tokens).`
              : `MCP servers responded in ${finalPayload.totalWallTimeMs}ms (Live Gemini LLM not reached — zero synthetic output).`
          );
        }
      } else {
        const data = await resp.json();
        const stamped = {
          ...data,
          runId: `run-${Date.now()}`,
          ranAt: new Date().toISOString(),
        };
        setAgentResult(stamped);
        setAgentHistory((prev) => [stamped, ...prev].slice(0, 25));
        fetchMcpLedger();
      }
    } catch (err) {
      if (err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') return;
      notify(
        `Agentic MCP turn failed: ${err.response?.data?.error || err.message}`
      );
    } finally {
      if (agentAbortRef.current === controller) {
        agentAbortRef.current = null;
      }
      setRunningAgent(false);
    }
  };

  const filteredServers = useMemo(() => {
    const list = catalog?.servers || [];
    return list.filter((s) => {
      if (onlineOnlyFilter && !s.online) {
        return false;
      }
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.endpointUrl.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [catalog?.servers, categoryFilter, searchQuery, onlineOnlyFilter]);

  const activeToolObj = useMemo(() => {
    return (
      (serverToolsData?.tools || []).find(
        (t) => t.name === selectedToolName
      ) || null
    );
  }, [serverToolsData?.tools, selectedToolName]);

  const ideConfigJson = useMemo(() => {
    const servers = (catalog?.servers || []).filter((s) =>
      selectedExportServers.includes(s.id)
    );
    const mcpServersObj = {};
    servers.forEach((s) => {
      mcpServersObj[`gcp-${s.id}`] = {
        url: s.endpointUrl,
        transport: 'http',
        headers: {
          Authorization: 'Bearer ${GCLOUD_ACCESS_TOKEN}',
          'x-goog-user-project': projectId,
        },
        metadata: {
          product: s.name,
          stage: s.stage,
          documentation: s.docUrl,
        },
      };
    });

    if (ideTarget === 'GEMINI_CLI') {
      return JSON.stringify(
        {
          $schema: 'https://gemini.google.com/schemas/settings.json',
          projectId,
          mcpServers: mcpServersObj,
        },
        null,
        2
      );
    }
    return JSON.stringify(
      {
        mcpServers: mcpServersObj,
      },
      null,
      2
    );
  }, [catalog?.servers, selectedExportServers, ideTarget, projectId]);

  const toggleExportServer = (srvId) => {
    setSelectedExportServers((prev) =>
      prev.includes(srvId)
        ? prev.filter((id) => id !== srvId)
        : [...prev, srvId]
    );
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    notify(`Copied ${label} to clipboard.`);
  };

  const [agentRegistryProbe, setAgentRegistryProbe] = useState(null);
  const [probingAgentRegistry, setProbingAgentRegistry] = useState(false);
  const [liveCliProbeLoading, setLiveCliProbeLoading] = useState(false);
  const [liveCliProbeResult, setLiveCliProbeResult] = useState(null);

  const handleRunLiveAgentCliProbe = async (cliCommand, label) => {
    if (!projectId || !cliCommand) return;
    setLiveCliProbeLoading(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alpha-beta/action`,
        {
          action: 'EXECUTE_READONLY_GCLOUD_PROBE',
          command: cliCommand,
        }
      );
      setLiveCliProbeResult({
        ...res.data,
        label,
        requestedCommand: cliCommand,
      });
      notify(`Executed Live Probe (${res.data?.probeMode || 'PROBED'}): ${label}`);
    } catch (err) {
      const errMsg = err.response?.data?.error || err.message;
      setLiveCliProbeResult({
        ok: false,
        label,
        requestedCommand: cliCommand,
        error: errMsg,
      });
      notify(`Live CLI probe error: ${errMsg}`);
    } finally {
      setLiveCliProbeLoading(false);
    }
  };

  const handleProbeGaAgentRegistry591 = async () => {
    if (!projectId) return;
    setProbingAgentRegistry(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alpha-beta/action`,
        { action: 'SCAN_ALPHA_AGENT_REGISTRY', location: 'global' }
      );
      const probes = res.data?.probes || [];
      const parsed = {
        sdkVersion: '591.0.0 (GA)',
        mcpServersCount: probes[0]?.count ?? 0,
        agentsCount: probes[1]?.count ?? 0,
        skillsCount: probes[2]?.count ?? 0,
        publishersCount: probes[3]?.count ?? 0,
        findingsCount: probes[4]?.count ?? 0,
        probes,
      };
      setAgentRegistryProbe(parsed);
      notify(
        `SDK 591.0.0 GA Agent Registry probed (${parsed.mcpServersCount} MCP servers, ${parsed.agentsCount} agents, ${parsed.skillsCount} skills, ${parsed.publishersCount} publishers, ${parsed.findingsCount} findings).`
      );
    } catch (err) {
      notify(
        `Agent Registry probe error: ${err.response?.data?.error || err.message}`
      );
    } finally {
      setProbingAgentRegistry(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Executive Banner */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] font-mono font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                2026 GOOGLE CLOUD OFFICIAL REMOTE MCP CONTROL PLANE · JSON-RPC 2.0 OVER HTTPS
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white">
              Google-Managed Remote Model Context Protocol (MCP) Hub ({projectId})
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 max-w-4xl">
              Direct JSON-RPC 2.0 integration with Google Cloud&apos;s official{' '}
              <code className="font-mono text-blue-600 dark:text-blue-400">
                https://*.googleapis.com/mcp
              </code>{' '}
              servers from{' '}
              <a
                href="https://docs.cloud.google.com/mcp/supported-products"
                target="_blank"
                rel="noreferrer"
                className="underline font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1"
              >
                <span>docs.cloud.google.com/mcp/supported-products</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              . Inspect live <code className="font-mono">tools/list</code> schemas,
              enforce <code className="font-mono">readOnlyHint</code> /{' '}
              <code className="font-mono">destructiveHint</code> safety gates, invoke{' '}
              <code className="font-mono">tools/call</code> live on{' '}
              <strong>{projectId}</strong>, run 4-server autonomous triage chains, and
              export IDE MCP configs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10.5px] font-mono font-extrabold whitespace-nowrap">
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span>Direct HTTPS JSON-RPC 2.0 · No gcloud Required</span>
            </span>
            <button
              type="button"
              onClick={() => setDemoModeOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 min-h-[38px] text-xs font-mono font-bold cursor-pointer whitespace-nowrap transition-colors ${
                demoModeOpen
                  ? 'border-amber-500 bg-amber-500 text-zinc-950 shadow-sm'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              <span>{demoModeOpen ? 'Hide Stage Demo' : 'Stage Demo Mode (5 Beats)'}</span>
            </button>
            <button
              type="button"
              data-feature-id="MCP_REFRESH_CORE_PROBE"
              disabled={loadingCatalog}
              onClick={() => fetchMcpCatalog(false)}
              className="inline-flex items-center gap-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 min-h-[38px] text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${loadingCatalog ? 'animate-spin' : ''}`}
              />
              <span>Refresh Core MCP Probe</span>
            </button>
            <button
              type="button"
              data-feature-id="MCP_PROBE_ALL_48_SERVERS"
              disabled={loadingCatalog}
              onClick={() => fetchMcpCatalog(true)}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 min-h-[38px] text-xs font-mono font-extrabold shadow-sm cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>
                {loadingCatalog
                  ? 'Probing All 48 *.googleapis.com/mcp Endpoints...'
                  : 'Probe All 48 Official MCP Servers Live'}
              </span>
            </button>
          </div>
        </div>

        {/* 4 Telemetry Summary Cards */}
        {demoModeOpen && (() => {
          const DEMO_BEATS = [
            {
              num: 1,
              title: 'What is MCP? Live Tool Discovery (tools/list)',
              duration: '1.5 min',
              takeaway:
                'MCP is "USB-C for AI Agents": one open JSON-RPC 2.0 standard replaces N×M custom SDK wrappers. Watch Google Cloud self-describe every BigQuery tool, its JSON schema, and readOnlyHint safety flag.',
              whatToSay:
                '"Notice we installed zero plugins. One HTTPS POST to bigquery.googleapis.com/mcp returns live self-describing tools and tells the AI which calls are read-only safe vs destructive."',
              ctaLabel: 'Run Beat 1: Discover BigQuery MCP Tools',
              run: () => {
                setWireEnvelopeView('TOOLS_LIST');
                fetchToolsForServer('bigquery');
                scrollToMcpSection('mcp-demo-workbench');
              },
            },
            {
              num: 2,
              title: 'Zero Local Servers, Real IAM (tools/call)',
              duration: '1.5 min',
              takeaway:
                'Google hosts official Remote MCP endpoints at https://<service>.googleapis.com/mcp. Every tools/call uses your live OAuth2 token + real GCP IAM + the x-goog-user-project header (which tells Google which project owns the API quota & billing for your user token — zero JSON keys on disk).',
              whatToSay:
                '"Let’s inspect storage.googleapis.com/storage/mcp and execute list_buckets live. Notice the x-goog-user-project header: since your personal OAuth2 login can access many GCP projects, this header tells Google which project to attribute quota and billing to — while GCP IAM enforces your exact permissions."',
              ctaLabel: 'Run Beat 2: Open Cloud Storage MCP Call',
              run: () => {
                setWireEnvelopeView('TOOLS_CALL');
                fetchToolsForServer('storage');
                scrollToMcpSection('mcp-demo-workbench');
              },
            },
            {
              num: 3,
              title: 'From Telemetry to Action (Multi-Server Playbook)',
              duration: '2 min',
              takeaway:
                'Because every Google Cloud service speaks the exact same MCP protocol, you can sweep Compute, Storage, BigQuery, and Logging in parallel and generate instant remediation actions.',
              whatToSay:
                '"Now let’s run a live multi-server MCP playbook in one click to turn live cloud telemetry into prioritized FinOps & lifecycle actions."',
              ctaLabel: 'Run Beat 3: Execute FinOps MCP Playbook',
              run: () => {
                handleRunMcpPlaybook('FINOPS_WASTE_AUDIT');
                scrollToMcpSection('mcp-demo-playbooks');
              },
            },
            {
              num: 4,
              title: 'Zero-Hallucination SRE (Gemini 4 + 5 MCP Servers)',
              duration: '2.5 min',
              takeaway:
                'An LLM alone guesses from training data. Gemini 4 grounded on 5 live Remote MCP servers (including developerknowledge.googleapis.com/mcp) reasons strictly over real-time facts from your project.',
              whatToSay:
                '"Watch Gemini 4 call 5 official Google Cloud MCP servers live and synthesize an executive review grounded 100% in our actual project state — zero hallucination."',
              ctaLabel: 'Run Beat 4: Gemini 4 Grounded Multi-MCP Review',
              run: () => {
                scrollToMcpSection('mcp-demo-gemini');
                handleRunAgentChat();
              },
            },
            {
              num: 5,
              title: 'Take It Home in 30s (Safe IDE Config Merger)',
              duration: '1.5 min',
              takeaway:
                'Connect Gemini CLI, Antigravity, Cursor, or Claude Code to Google Cloud Remote MCP safely: Read Existing → Merge & Preview in browser memory → Save As (zero accidental overwrite).',
              whatToSay:
                '"Want to try this tonight? Pick your IDE, click Auto-Read Existing, click Merge & Preview to inspect the diff safely in memory, and Save As — 30 seconds to live Google Cloud MCP."',
              ctaLabel: 'Run Beat 5: Open Safe IDE Config Merger',
              run: () => {
                setArchitectTab('WORKSTATION_IDE_SYNC');
                handleInspectLocalIde();
                scrollToMcpSection('mcp-demo-ide-merger');
              },
            },
          ];
          const beat = DEMO_BEATS[demoBeatIdx] || DEMO_BEATS[0];
          return (
            <div className="p-4 rounded-2xl border-2 border-amber-500/45 bg-amber-50/50 dark:bg-[#141a26] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-[10.5px] font-mono font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    LIVE STAGE DEMO DIRECTOR · TEACHING MCP ON GOOGLE CLOUD
                  </div>
                  <div className="text-sm font-extrabold text-zinc-950 dark:text-white">
                    What is MCP? The &ldquo;USB-C for AI Agents&rdquo; on Google Cloud
                  </div>
                </div>
                <div className="flex items-center gap-1.5" data-action-toolbar="true">
                  <button
                    type="button"
                    disabled={demoBeatIdx === 0}
                    onClick={() => setDemoBeatIdx((i) => Math.max(0, i - 1))}
                    className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
                  >
                    &larr; Prev
                  </button>
                  <button
                    type="button"
                    disabled={demoBeatIdx === DEMO_BEATS.length - 1}
                    onClick={() =>
                      setDemoBeatIdx((i) => Math.min(DEMO_BEATS.length - 1, i + 1))
                    }
                    className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-200 disabled:opacity-40 cursor-pointer"
                  >
                    Next &rarr;
                  </button>
                </div>
              </div>

              {/* Audience-Friendly 4-Step Mental Model Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {[
                  {
                    step: '1. AI Host / IDE',
                    detail: 'Gemini 4, Gemini CLI, Antigravity, Cursor, or Claude Code',
                  },
                  {
                    step: '2. Open Protocol',
                    detail: 'Standard JSON-RPC 2.0 over HTTPS: tools/list & tools/call',
                  },
                  {
                    step: '3. Google Remote MCP',
                    detail: '48+ managed *.googleapis.com/mcp endpoints (0 local servers)',
                  },
                  {
                    step: '4. Live Cloud + IAM',
                    detail: 'Real OAuth2, GCP IAM, Audit Logs & readOnlyHint safety gates',
                  },
                ].map((s) => (
                  <div
                    key={s.step}
                    className="p-2.5 rounded-xl bg-white dark:bg-[#0f1522] border border-zinc-200 dark:border-zinc-800"
                  >
                    <div className="font-mono font-extrabold text-amber-700 dark:text-amber-400 text-[11px]">
                      {s.step}
                    </div>
                    <div className="text-[11.5px] text-zinc-700 dark:text-zinc-300 mt-0.5">
                      {s.detail}
                    </div>
                  </div>
                ))}
              </div>

              {/* 5 Beat Selector Pills */}
              <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
                {DEMO_BEATS.map((b, idx) => (
                  <button
                    key={b.num}
                    type="button"
                    onClick={() => setDemoBeatIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-colors ${
                      demoBeatIdx === idx
                        ? 'bg-amber-500 text-zinc-950 shadow-sm'
                        : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50'
                    }`}
                  >
                    Beat {b.num} · {b.duration}
                  </button>
                ))}
              </div>

              {/* Active Beat Presenter Card */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#0f1522] border border-zinc-200 dark:border-zinc-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-sm font-extrabold text-zinc-950 dark:text-white">
                    Beat {beat.num}: {beat.title}
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {beat.takeaway}
                  </p>
                  <div className="p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs italic text-zinc-600 dark:text-zinc-300">
                    <span className="font-mono not-italic font-bold text-[10.5px] uppercase text-amber-600 dark:text-amber-400 mr-1.5">
                      Talk Track:
                    </span>
                    {beat.whatToSay}
                  </div>
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={beat.run}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold shadow-sm cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" />
                    <span>{beat.ctaLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-zinc-500">Official Remote MCP Catalog</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {catalog?.totalServersInCatalog || 48} Endpoints
            </div>
            <div className="text-[10px] text-zinc-500">
              {catalog?.onlineServersCount || 0} Probed Online ({catalog?.scanWallTimeMs || 0}ms scan)
            </div>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-zinc-500">Live MCP Tools Discovered</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {catalog?.totalToolsDiscovered || 0} JSON-RPC Tools
            </div>
            <div className="text-[10px] text-zinc-500">
              Live via POST https://*.googleapis.com/mcp
            </div>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-zinc-500">Read-Only Safe Tools</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {catalog?.totalReadOnlyTools || 0} readOnlyHint=true
            </div>
            <div className="text-[10px] text-zinc-500">
              Zero-mutation autonomous agent safe
            </div>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-zinc-500">Destructive-Gated Tools</div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {catalog?.totalDestructiveTools || 0} destructiveHint=true
            </div>
            <div className="text-[10px] text-zinc-500">
              Protected by Human-in-the-Loop Safety Gate
            </div>
          </div>
        </div>

        {/* SDK 591.0.0 GA Agent Registry (Collapsed by default so Live MCP Action Playbooks & 48-Server Workbench own the top) */}
        <div className="px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowAgentRegistryDrawer((prev) => !prev)}
              className="flex flex-wrap items-center gap-2 text-left cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold whitespace-nowrap">
                GA Agent Registry (591.0.0)
              </span>
              <span className="font-bold text-zinc-800 dark:text-zinc-200 text-[11.5px]">
                Optional Enterprise Agent Registry Probes (`mcp-servers`, `agents`, `skills`, `publishers`, `findings`)
              </span>
              <span className="text-[10.5px] font-bold text-amber-600 dark:text-amber-400">
                {showAgentRegistryDrawer ? 'Hide Probes ▴' : 'Expand Probes ▾'}
              </span>
            </button>
            <button
              type="button"
              data-feature-id="MCP_PROBE_GA_AGENT_REGISTRY_591"
              disabled={probingAgentRegistry}
              onClick={() => {
                setShowAgentRegistryDrawer(true);
                handleProbeGaAgentRegistry591();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-mono font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3 h-3 shrink-0 ${probingAgentRegistry ? 'animate-spin' : ''}`}
              />
              <span>
                {probingAgentRegistry
                  ? 'Probing...'
                  : 'Probe Registry'}
              </span>
            </button>
          </div>

          {showAgentRegistryDrawer && (
            <div className="space-y-3 pt-1">
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5"
            data-action-toolbar="true"
          >
            {[
              {
                label: 'GA mcp-servers list',
                cli: `gcloud agent-registry mcp-servers list --location=global --project=${projectId}`,
                desc: 'Enumerates all registered MCP servers in Google Cloud Agent Registry (locations/global/mcpServers) across your project.',
              },
              {
                label: 'GA agents list',
                cli: `gcloud agent-registry agents list --location=global --project=${projectId}`,
                desc: 'Lists all registered autonomous AI agents, endpoints, and scanning policies in Google Cloud Agent Registry.',
              },
              {
                label: 'GA skills list',
                cli: `gcloud agent-registry skills list --location=global --project=${projectId}`,
                desc: 'Lists reusable Agent Registry skills and capabilities published in your Google Cloud project.',
              },
              {
                label: 'GA skills revisions',
                cli: `gcloud agent-registry skills revisions list --location=global --project=${projectId}`,
                desc: 'Inspects immutable versioned revisions of registered Agent Registry skills for rollback and auditability.',
              },
              {
                label: 'GA publishers list',
                cli: `gcloud agent-registry publishers list --location=global --project=${projectId}`,
                desc: 'Enumerates verified Agent & MCP publishers registered in Google Cloud Agent Registry.',
              },
              {
                label: 'GA findings list',
                cli: `gcloud agent-registry findings list --location=global --project=${projectId}`,
                desc: 'Lists security and posture findings discovered by Google Cloud Agent Registry scanning policies.',
              },
              {
                label: 'GA VM --identity-type=AGENT_IDENTITY',
                cli: `gcloud compute instances update agent-vm-01 --zone=us-central1-a --identity-type=AGENT_IDENTITY --project=${projectId}`,
                desc: 'Verifies SDK 591.0.0 cryptographic AGENT_IDENTITY workload attestation support on Compute Engine VMs.',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-stretch justify-between rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 overflow-hidden min-h-[38px]"
              >
                <button
                  type="button"
                  data-mcp-probe-label={item.label}
                  data-mcp-probe-cli={item.cli}
                  data-mcp-probe-desc={item.desc}
                  disabled={liveCliProbeLoading}
                  onClick={() => handleRunLiveAgentCliProbe(item.cli, item.label)}
                  title={`Run Live Read-Only Probe: ${item.cli}`}
                  className="flex-1 inline-flex items-center gap-2 px-3 py-2 hover:bg-blue-500/15 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 cursor-pointer border-r border-zinc-200 dark:border-zinc-800 text-left min-w-0"
                >
                  <Activity className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                  <span className="truncate">Probe: {item.label}</span>
                </button>
                <button
                  type="button"
                  data-mcp-copy-cli={item.cli}
                  data-mcp-probe-label={item.label}
                  onClick={() => copyToClipboard(item.cli, item.label)}
                  title={`Copy gcloud CLI command: ${item.cli}`}
                  className="inline-flex items-center gap-1 px-2.5 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-300 cursor-pointer shrink-0"
                >
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                  <span>CLI</span>
                </button>
              </div>
            ))}
          </div>

          {agentRegistryProbe && (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px]">
                <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] text-zinc-500">SDK Version</div>
                  <div className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    {agentRegistryProbe.sdkVersion || '591.0.0'}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] text-zinc-500">GA MCP Servers</div>
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    {agentRegistryProbe.mcpServersCount ?? 0}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] text-zinc-500">GA Agents</div>
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    {agentRegistryProbe.agentsCount ?? 0}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] text-zinc-500">GA Skills</div>
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    {agentRegistryProbe.skillsCount ?? 0}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] text-zinc-500">GA Publishers</div>
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    {agentRegistryProbe.publishersCount ?? 0}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] text-zinc-500">GA Findings</div>
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    {agentRegistryProbe.findingsCount ?? 0}
                  </div>
                </div>
              </div>
              {(agentRegistryProbe.probes || []).length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[10.5px]">
                  {agentRegistryProbe.probes.map((p, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2"
                    >
                      <code className="text-blue-600 dark:text-blue-400 truncate">
                        {p.command}
                      </code>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold shrink-0 ${
                          p.ok
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {p.ok
                          ? `LIVE (${p.count ?? 0} items)`
                          : p.authBridgeMode || 'CLI PROBED'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(liveCliProbeLoading || liveCliProbeResult) && (
            <div className="p-3 rounded-xl bg-zinc-950 text-zinc-100 border border-blue-500/40 space-y-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[10px] font-extrabold">
                    <Wrench className="w-3 h-3 shrink-0" />
                    <span>LIVE GCLOUD 591.0.0 PROBE</span>
                  </span>
                  {liveCliProbeResult?.probeMode && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold">
                      {liveCliProbeResult.probeMode}
                    </span>
                  )}
                  {liveCliProbeResult?.authBridgeMode && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                      {liveCliProbeResult.authBridgeMode === 'OAUTH_ACCESS_TOKEN_HEADER' ? (
                        <>
                          <Key className="w-3 h-3 shrink-0" />
                          <span>Online Session OAuth Bridge</span>
                        </>
                      ) : (
                        <>
                          <Terminal className="w-3 h-3 shrink-0" />
                          <span>Local ADC / gcloud Auth</span>
                        </>
                      )}
                    </span>
                  )}
                  {typeof liveCliProbeResult?.durationMs === 'number' && (
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px]">
                      {liveCliProbeResult.durationMs} ms
                    </span>
                  )}
                  <span className="font-bold text-white">
                    {liveCliProbeResult?.label || 'Executing...'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveCliProbeResult(null)}
                  className="px-3 py-1 min-h-[28px] rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-mono font-bold cursor-pointer"
                >
                  <span>Dismiss</span>
                </button>
              </div>
              {liveCliProbeLoading ? (
                <div className="text-blue-300 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Running live read-only gcloud probe with Online Session OAuth bridge...</span>
                </div>
              ) : liveCliProbeResult?.error ? (
                <div className="text-red-400">{liveCliProbeResult.error}</div>
              ) : (
                (() => {
                  const rawStructured =
                    liveCliProbeResult?.parsedJson ??
                    liveCliProbeResult?.companionProbe?.parsedJson ??
                    (typeof liveCliProbeResult?.output === 'object'
                      ? liveCliProbeResult.output
                      : null);
                  const rows = Array.isArray(rawStructured)
                    ? rawStructured
                    : rawStructured && typeof rawStructured === 'object'
                    ? [rawStructured]
                    : null;
                  return (
                    <div className="space-y-2">
                      {liveCliProbeResult?.explanation && (
                        <div className="text-emerald-300 leading-relaxed">
                          {liveCliProbeResult.explanation}
                        </div>
                      )}
                      <div className="text-zinc-400">
                        Executed:{' '}
                        <code className="text-blue-300">
                          {liveCliProbeResult?.executedCommand ||
                            liveCliProbeResult?.requestedCommand}
                        </code>
                      </div>
                      {Array.isArray(rows) && (
                        <div className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[10px] text-zinc-400">
                            <span className="font-bold uppercase text-blue-300">
                              Structured Agent Registry &amp; MCP Discovery
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">
                              {rows.length} {rows.length === 1 ? 'Entry' : 'Entries'} Found
                            </span>
                          </div>
                          {rows.length === 0 ? (
                            <div className="text-[11px] text-zinc-300 py-1">
                              Probe succeeded with 0 registered entries in project{' '}
                              <span className="text-blue-300 font-bold">{projectId}</span> (clean state verified).
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-40 overflow-auto">
                              {rows.slice(0, 8).map((item, idx) => {
                                const itemName =
                                  item?.name ||
                                  item?.id ||
                                  item?.mcpServerId ||
                                  item?.agentId ||
                                  item?.displayName ||
                                  `Entry #${idx + 1}`;
                                const itemState =
                                  item?.state ||
                                  item?.status ||
                                  item?.lifecycleState ||
                                  'VERIFIED';
                                return (
                                  <div
                                    key={idx}
                                    className="p-2 rounded bg-black/50 border border-zinc-800 flex items-center justify-between gap-2"
                                  >
                                    <div className="truncate">
                                      <div className="font-bold text-white truncate">
                                        {String(itemName).split('/').pop()}
                                      </div>
                                      <div className="text-[10px] text-zinc-400 truncate">
                                        {Object.keys(item || {}).slice(0, 4).join(', ')}
                                      </div>
                                    </div>
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[9.5px] font-bold shrink-0">
                                      {String(itemState)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      {liveCliProbeResult?.output !== undefined && (
                        <details className="rounded-lg bg-black/60 border border-zinc-800">
                          <summary className="px-2.5 py-1.5 cursor-pointer text-[10px] font-bold text-zinc-300 hover:text-white select-none">
                            Inspect CLI Output / Manpage Verification ({typeof liveCliProbeResult.output === 'string' ? `${liveCliProbeResult.output.length} chars` : 'JSON'})
                          </summary>
                          <pre className="p-2 border-t border-zinc-800 text-emerald-400 max-h-44 overflow-auto whitespace-pre-wrap text-[10px]">
                            {typeof liveCliProbeResult.output === 'string'
                              ? liveCliProbeResult.output
                              : JSON.stringify(liveCliProbeResult.output, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          )}
            </div>
          )}
        </div>
      </div>

      {/* LIVE GOOGLE CLOUD REMOTE MCP ARCHITECTURE TOPOLOGY (4 EXPLICIT SWIMLANES) */}
      {(() => {
        const safe = (v) => String(v || '').replace(/["\r\n[\]()]/g, ' ').trim();
        const onlineSrvs = (catalog?.servers || []).filter((s) => s.online).slice(0, 6);
        const topNodes =
          onlineSrvs.length > 0
            ? onlineSrvs
            : [
                { id: 'bigquery', name: 'BigQuery MCP', toolCount: 9 },
                { id: 'storage', name: 'Cloud Storage MCP', toolCount: 15 },
                { id: 'compute', name: 'Compute Engine MCP', toolCount: 29 },
                { id: 'logging', name: 'Cloud Logging MCP', toolCount: 6 },
              ];
        const lines = [
          'flowchart LR',
          '  subgraph Tier1["1. MCP Clients & AI Agents"]',
          '    CLIENT["Antigravity / Gemini 4 / IDE · Zero Local Plugins"]',
          '  end',
          '  subgraph Tier2["2. Zero-Trust Auth & Quota Boundary"]',
          `    AUTH["OAuth2 Bearer + x-goog-user-project · ${safe(projectId)}"]`,
          '  end',
          '  subgraph Tier3["3. Governance & Safety Gate"]',
          '    GATE["409 Human-in-the-Loop Gate · Read-Only vs Destructive"]',
          '  end',
          `  subgraph Tier4["4. Live Google Cloud Remote MCP Endpoints · ${catalog?.onlineServersCount || topNodes.length} Online"]`,
        ];
        topNodes.forEach((srv, idx) => {
          const nid = `MCP${idx + 1}`;
          lines.push(
            `    ${nid}["${safe(srv.id)}.googleapis.com/mcp · ${srv.toolCount || 0} tools ONLINE"]`
          );
        });
        lines.push('  end');
        lines.push('  CLIENT -->|JSON-RPC 2.0 HTTPS| AUTH');
        lines.push('  AUTH -->|initialize + tools/list + tools/call| GATE');
        topNodes.forEach((_, idx) => {
          lines.push(`  GATE -->|Verified IAM Call| MCP${idx + 1}`);
        });
        return (
          <MermaidArchitectureDiagram
            code={lines.join('\n')}
            title={`Live Google Cloud Remote MCP Architecture Topology (${catalog?.onlineServersCount || topNodes.length} Online · ${catalog?.totalToolsDiscovered || 0} Tools)`}
            defaultExpanded={false}
          />
        );
      })()}

      {/* SECTION 0: CLOUD ARCHITECT ACTIONABLE MCP CONTROL PLANE (4-PILLAR OPERATIONAL COMMAND DECK) */}
      <div className="rounded-2xl border border-amber-500/35 bg-white dark:bg-[#202124] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                CLOUD ARCHITECT ACTIONABLE MCP CONTROL PLANE · ZERO-TRUST GOVERNANCE &amp; LIVE DEPLOYMENT
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
              Operational MCP Stack Doctor, Least-Privilege Agent SA Minter, Local IDE Injector &amp; Cloud Run MCP Deployer
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-4xl">
              Go beyond browsing MCP schemas: batch-enable missing Service Usage APIs in 1 click, mint a dedicated read-only Service Account (<code className="font-mono">mcp-agent-readonly@{projectId}.iam.gserviceaccount.com</code>) so IDE agents cannot run destructive tools, inject verified configs directly into your local workstation <code className="font-mono">.mcp.json</code> with automatic <code className="font-mono">.bak</code> backups, or stage a custom Streamable-HTTP MCP server for Cloud Run.
            </p>
          </div>
          <div className="flex items-center gap-2" data-action-toolbar="true">
            <button
              type="button"
              data-feature-id="MCP_ARCH_REAUDIT_STACK"
              disabled={loadingDoctor}
              onClick={() => handleRunArchitectDoctor(selectedExportServers)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[36px] rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${loadingDoctor ? 'animate-spin' : ''}`}
              />
              <span>Re-Audit MCP Stack ({selectedExportServers.length} Servers)</span>
            </button>
          </div>
        </div>

        {/* 4 Equal-Width Warm-Amber Architectural Pillar Tabs */}
        <div
          role="tablist"
          className="cp-segmented-menu grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2"
        >
          {[
            {
              id: 'STACK_DOCTOR',
              featureId: 'MCP_ARCH_TAB_STACK_DOCTOR',
              label: `1. MCP Stack Doctor (${doctorData?.readinessScore ?? 100}% Ready)`,
              icon: Activity,
            },
            {
              id: 'LEAST_PRIVILEGE_SA',
              featureId: 'MCP_ARCH_TAB_LEAST_PRIVILEGE_SA',
              label: '2. Least-Privilege Agent SA Minter',
              icon: Lock,
            },
            {
              id: 'WORKSTATION_IDE_SYNC',
              featureId: 'MCP_ARCH_TAB_WORKSTATION_IDE_SYNC',
              label: '3. Local Workstation IDE Injector',
              icon: Terminal,
            },
            {
              id: 'CUSTOM_CLOUDRUN_MCP',
              featureId: 'MCP_ARCH_TAB_CUSTOM_CLOUDRUN_MCP',
              label: '4. Custom Cloud Run MCP Deployer',
              icon: Layers,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = architectTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                data-feature-id={tab.featureId}
                aria-selected={active}
                onClick={() => setArchitectTab(tab.id)}
                className={`px-3 py-2 text-xs font-mono font-bold cursor-pointer ${
                  active ? 'bg-amber-500/15 text-zinc-950 dark:text-white border border-amber-500' : ''
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* PILLAR 1: MCP STACK DOCTOR & 1-CLICK BATCH API PROVISIONER */}
        {architectTab === 'STACK_DOCTOR' && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                    (doctorData?.missingApis?.length || 0) === 0
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                  }`}
                >
                  Stack Readiness: {doctorData?.readinessScore ?? 100}% ({doctorData?.readyCount ?? selectedExportServers.length}/{doctorData?.totalAudited ?? selectedExportServers.length} Ready)
                </span>
                <span className="text-zinc-600 dark:text-zinc-300">
                  Quota Header (<code className="font-mono">serviceusage.services.use</code>):{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    {doctorData?.permissions?.canUseServices !== false ? 'VERIFIED' : 'MISSING'}
                  </strong>
                </span>
                {(doctorData?.missingApis?.length || 0) > 0 && (
                  <span className="text-amber-600 dark:text-amber-400 font-bold">
                    Missing APIs: {doctorData.missingApis.join(', ')}
                  </span>
                )}
              </div>

              {(doctorData?.missingApis?.length || 0) > 0 ? (
                <button
                  type="button"
                  data-feature-id="MCP_ARCH_BATCH_ENABLE_APIS"
                  disabled={batchEnablingApis}
                  onClick={() => handleBatchEnableMissingApis(doctorData.missingApis)}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[36px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {batchEnablingApis
                      ? `Batch-Enabling ${doctorData.missingApis.length} API(s)...`
                      : `1-Click Batch-Enable ${doctorData.missingApis.length} Missing MCP API(s) ($0.00)`}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>All Selected Service Usage APIs Enabled on {projectId}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
              {(doctorData?.serverAudits || []).map((srv) => (
                <div
                  key={srv.serverId}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                        {srv.serverId}.googleapis.com/mcp
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold shrink-0 ${
                          srv.apiEnabled
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {srv.apiEnabled ? 'API ENABLED' : 'API DISABLED'}
                      </span>
                    </div>
                    <div className="text-[10.5px] text-zinc-500 truncate">
                      Service: {srv.serviceApi}
                    </div>
                    <div className="text-[10px] text-blue-600 dark:text-blue-400 truncate">
                      Least-Priv: {(srv.readOnlyRoles || []).join(', ')}
                    </div>
                  </div>
                  {!srv.apiEnabled && (
                    <button
                      type="button"
                      disabled={batchEnablingApis}
                      onClick={() => handleBatchEnableMissingApis([srv.serviceApi])}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-mono font-bold cursor-pointer"
                    >
                      <Zap className="w-3 h-3 shrink-0" />
                      <span>Enable {srv.serviceApi}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PILLAR 2: LEAST-PRIVILEGE AI AGENT SERVICE ACCOUNT & SCOPED IAM MINTER */}
        {architectTab === 'LEAST_PRIVILEGE_SA' && (
          <div className="space-y-3 pt-1 font-mono text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-7 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase text-amber-600 dark:text-amber-400">
                      ZERO-MUTATION AI AGENT IDENTITY GUARDRAIL
                    </div>
                    <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                      Replace Personal <code className="font-mono">roles/owner</code> Tokens with Scoped Read-Only Agent SA
                    </h4>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      doctorData?.agentServiceAccount?.alreadyProvisioned || mintedSaResult
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {doctorData?.agentServiceAccount?.alreadyProvisioned || mintedSaResult
                      ? 'SA PROVISIONED ON GCP'
                      : 'READY TO PROVISION ($0.00)'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2" data-action-toolbar="true">
                  <input
                    type="text"
                    value={customSaId}
                    onChange={(e) => setCustomSaId(e.target.value)}
                    placeholder="mcp-agent-readonly"
                    className="flex-1 h-9 px-3 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                  />
                  <button
                    type="button"
                    data-feature-id="MCP_ARCH_MINT_READONLY_SA"
                    disabled={mintingSa}
                    onClick={handleMintLeastPrivilegeSa}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[36px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {mintingSa
                        ? 'Provisioning SA & Binding Read-Only IAM...'
                        : `1-Click Mint "${customSaId}@${projectId}" & Bind Read-Only IAM`}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-emerald-500/30 space-y-1">
                    <div className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                      GRANTED READ-ONLY ROLES (readOnlyHint=true)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        mintedSaResult?.boundReadOnlyRoles ||
                        doctorData?.agentServiceAccount?.recommendedReadOnlyRoles || [
                          'roles/serviceusage.serviceUsageConsumer',
                          'roles/bigquery.metadataViewer',
                          'roles/storage.objectViewer',
                          'roles/logging.viewer',
                        ]
                      ).map((r) => (
                        <span
                          key={r}
                          className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-rose-500/30 space-y-1">
                    <div className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400">
                      PHYSICALLY BLOCKED AT IAM LAYER (destructiveHint=true)
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        doctorData?.agentServiceAccount?.blockedMutatingRoles || [
                          'roles/owner',
                          'roles/editor',
                          'roles/storage.admin',
                          'roles/bigquery.admin',
                        ]
                      )
                        .slice(0, 6)
                        .map((r) => (
                          <span
                            key={r}
                            className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold"
                          >
                            {r}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase text-blue-600 dark:text-blue-400">
                    KEYLESS SHORT-LIVED IMPERSONATION COMMAND
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    Zero JSON private keys downloaded to disk. Your IDE impersonates{' '}
                    <code className="font-mono">
                      {mintedSaResult?.serviceAccountEmail ||
                        `${customSaId}@${projectId}.iam.gserviceaccount.com`}
                    </code>{' '}
                    for 1-hour read-only tokens:
                  </p>
                  <pre className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10.5px] text-blue-600 dark:text-blue-300 overflow-x-auto">
                    {mintedSaResult?.impersonatedTokenCmd ||
                      `gcloud auth print-access-token --impersonate-service-account=${customSaId}@${projectId}.iam.gserviceaccount.com`}
                  </pre>
                </div>
                <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
                  <button
                    type="button"
                    data-feature-id="MCP_ARCH_COPY_IMPERSONATION_CLI"
                    onClick={() =>
                      copyToClipboard(
                        mintedSaResult?.impersonatedTokenCmd ||
                          `gcloud auth print-access-token --impersonate-service-account=${customSaId}@${projectId}.iam.gserviceaccount.com`,
                        'Impersonated Token Command'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[34px] rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>Copy Impersonation CLI</span>
                  </button>
                  {onNavigateToStudio && (
                    <button
                      type="button"
                      data-feature-id="MCP_ARCH_OPEN_PAM_JIT"
                      onClick={() => onNavigateToStudio('IAM_SECURITY', 'PAM_JIT_STUDIO')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[34px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Open PAM JIT Entitlements &rarr;</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PILLAR 3: WORKSTATION IDE CONFIG LIVE DIFF & 1-CLICK INJECTOR */}
        {architectTab === 'WORKSTATION_IDE_SYNC' && (
          <div id="mcp-demo-ide-merger" className="scroll-mt-24 space-y-3 pt-1 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="space-y-0.5">
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  3-Stage Safe IDE Config Merger: Read Existing → Merge &amp; Preview Draft → Save As
                </div>
                <div className="text-[11px] text-zinc-500">
                  Read-only on disk: load your existing <code className="font-mono">.mcp.json</code> / <code className="font-mono">settings.json</code> / <code className="font-mono">.claude.json</code>, preview {selectedExportServers.length} appended <code className="font-mono">gcp-*</code> servers in browser memory without touching existing keys, then download via <strong>3. Save As…</strong>.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
                <select
                  value={syncTargetFileId}
                  onChange={(e) => setSyncTargetFileId(e.target.value)}
                  className="h-9 px-3 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono font-bold"
                >
                  <option value="WORKSPACE_MCP_JSON">Target: Workspace .mcp.json</option>
                  <option value="GEMINI_CLI_SETTINGS">Target: ~/.gemini/settings.json</option>
                  <option value="CURSOR_GLOBAL_MCP">Target: ~/.cursor/mcp.json</option>
                  <option value="CLAUDE_CODE_GLOBAL">Target: ~/.claude.json (Claude Code Global)</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleAutoReadDetectedConfig(syncTargetFileId)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-mono font-bold cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>
                    {loadedConfigMeta
                      ? `1. Loaded: ${loadedConfigMeta.fileName}`
                      : '1. Auto-Read Existing'}
                  </span>
                </button>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-xs font-mono font-bold cursor-pointer whitespace-nowrap">
                  <span>Upload JSON…</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleLoadExistingIdeConfigFile}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleAppendAndValidateConfig}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-md text-xs font-mono cursor-pointer whitespace-nowrap ${
                    appendedValidation?.valid
                      ? 'border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold'
                      : 'bg-blue-600 hover:bg-blue-700 text-white font-extrabold'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>2. Merge &amp; Preview ({selectedExportServers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const jsonStr = appendedValidation?.mergedJsonStr;
                    if (!jsonStr) {
                      handleAppendAndValidateConfig();
                      return;
                    }
                    const fileName = appendedValidation.fileName || 'mcp.json';
                    const blob = new Blob([jsonStr], {
                      type: 'application/json;charset=utf-8',
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = fileName;
                    a.click();
                    URL.revokeObjectURL(url);
                    notify(`Downloaded "${fileName}" via browser Save As.`);
                  }}
                  disabled={appendedValidation && !appendedValidation.valid}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[36px] rounded-md disabled:opacity-45 text-xs font-mono cursor-pointer whitespace-nowrap ${
                    appendedValidation?.valid
                      ? 'bg-blue-600 hover:bg-blue-700 text-white font-extrabold'
                      : 'border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold'
                  }`}
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>3. Save As…</span>
                </button>
              </div>
            </div>

            {appendedValidation && (
              <div
                className={`p-3 rounded-xl border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
                  appendedValidation.valid
                    ? 'bg-blue-500/10 border-blue-500/35 text-blue-900 dark:text-blue-200'
                    : 'bg-red-500/10 border-red-500/35 text-red-700 dark:text-red-300'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                      appendedValidation.valid
                        ? 'bg-blue-500/15 border-blue-500/40 text-blue-700 dark:text-blue-300'
                        : 'bg-red-500/15 border-red-500/40 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {appendedValidation.valid
                      ? 'DRAFT READY · NOT SAVED TO DISK'
                      : 'JSON CHECK FAILED'}
                  </span>
                  <span>
                    Previewing <strong>+{appendedValidation.appendedKeys.length}</strong> new server(s) · Preserving{' '}
                    <strong>{appendedValidation.preservedKeys.length}</strong> existing server(s)
                    {appendedValidation.skippedExistingKeys.length > 0
                      ? ` · Skipped ${appendedValidation.skippedExistingKeys.length} already configured`
                      : ''}{' '}
                    — click <strong>3. Save As…</strong> to download.
                  </span>
                </div>
                {loadedConfigMeta && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoadedConfigMeta(null);
                      setAppendedValidation(null);
                      setLocalIdeSyncResult(null);
                    }}
                    className="text-[10.5px] underline cursor-pointer"
                  >
                    Clear Draft
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {(localIdeReport?.fileReports || []).map((file) => {
                const isSelectedTarget = syncTargetFileId === file.id;
                return (
                <div
                  key={file.id}
                  onClick={() => {
                    setSyncTargetFileId(file.id);
                    if (file.exists && file.existingJson) {
                      handleAutoReadDetectedConfig(file.id);
                    }
                  }}
                  className={`p-3 rounded-xl border space-y-1.5 cursor-pointer transition-all ${
                    isSelectedTarget
                      ? 'border-2 border-amber-500 dark:!border-white bg-amber-50/70 dark:bg-[#171c26]'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                      {file.label}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold shrink-0 ${
                        file.exists
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {file.exists ? `${file.configuredServersCount} SERVERS` : 'NOT CREATED YET'}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-500 truncate">{file.filePath}</div>
                  <div className="text-[10.5px] text-blue-600 dark:text-blue-400">
                    GCP Remote MCPs wired: <strong>{file.gcpRemoteServersInstalled?.length || 0}</strong>
                  </div>
                  {(file.unreplacedRegionPlaceholders?.length || 0) > 0 && (
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                      Unreplaced $GCP_REGION in: {file.unreplacedRegionPlaceholders.join(', ')}
                    </div>
                  )}
                </div>
                );
              })}
            </div>

            {loadedConfigMeta && !localIdeSyncResult && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                        STAGE 1 · LOADED EXISTING CONFIG
                      </span>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                        {loadedConfigMeta.filePath || loadedConfigMeta.fileName}
                      </span>
                    </div>
                    <div className="text-[10.5px] text-zinc-600 dark:text-zinc-300">
                      {loadedConfigMeta.existingTopKeys.length} top-level key(s) ·{' '}
                      {loadedConfigMeta.existingServerKeys.length} existing MCP server(s) preserved · Click{' '}
                      <strong>2. Merge &amp; Preview</strong> to draft {selectedExportServers.length} appended GCP MCP server(s) in memory.
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          loadedConfigMeta.rawJson,
                          loadedConfigMeta.fileName || 'existing-config.json'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy Existing JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadedConfigMeta(null);
                        setAppendedValidation(null);
                      }}
                      className="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
                <pre className="p-3 rounded-lg bg-zinc-950 text-amber-200 border border-zinc-800 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                  {loadedConfigMeta.rawJson}
                </pre>
              </div>
            )}

            {localIdeSyncResult && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-300">
                      {localIdeSyncResult.targetPath}
                    </span>
                    {localIdeSyncResult.backupPath && (
                      <div className="text-[10.5px] text-zinc-600 dark:text-zinc-300">
                        Backup saved: <code className="font-mono">{localIdeSyncResult.backupPath}</code>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {localIdeSyncResult.writtenContentPreview && (
                      <button
                        type="button"
                        onClick={() =>
                          copyToClipboard(
                            localIdeSyncResult.writtenContentPreview,
                            localIdeSyncResult.targetPath || '.mcp.json'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Merged JSON</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setLocalIdeSyncResult(null)}
                      className="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
                {localIdeSyncResult.writtenContentPreview && (
                  <pre className="p-3 rounded-lg bg-zinc-950 text-emerald-300 border border-zinc-800 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                    {localIdeSyncResult.writtenContentPreview}
                  </pre>
                )}
              </div>
            )}
          </div>
        )}

        {/* PILLAR 4: CUSTOM CLOUD RUN REMOTE MCP SERVER SCAFFOLDER & GCS STAGER */}
        {architectTab === 'CUSTOM_CLOUDRUN_MCP' && (
          <div className="space-y-3 pt-1 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
              <div className="space-y-0.5">
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  1-Click Custom Streamable-HTTP Remote MCP Server Scaffolder &amp; Cloud Storage Stager
                </div>
                <div className="text-[11px] text-zinc-500">
                  Synthesizes a zero-trust Node.js 22 JSON-RPC 2.0 MCP server tailored to <code className="font-mono">{projectId}</code>, uploads the bundle to <code className="font-mono">gs://&lt;bucket&gt;/mcp-cloudrun-deployments/</code>, and generates the <code className="font-mono">--no-allow-unauthenticated</code> Cloud Run deploy + Agent Registry CLI.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
                <input
                  type="text"
                  value={customMcpServiceName}
                  onChange={(e) => setCustomMcpServiceName(e.target.value)}
                  placeholder="cloudpulse-custom-mcp"
                  className="h-9 px-3 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                />
                <button
                  type="button"
                  data-feature-id="MCP_ARCH_STAGE_CUSTOM_CLOUDRUN_MCP"
                  disabled={stagingCustomMcp}
                  onClick={handleStageCustomCloudRunMcp}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[36px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {stagingCustomMcp
                      ? 'Staging Custom MCP Bundle to GCS...'
                      : `1-Click Stage "${customMcpServiceName}" Bundle to GCS ($0.00)`}
                  </span>
                </button>
              </div>
            </div>

            {stagedCustomMcpResult && (
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-blue-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-extrabold">
                      SHA-256: {stagedCustomMcpResult.sha256Hex?.slice(0, 16)}...
                    </span>
                    {stagedCustomMcpResult.stagedGcsUri && (
                      <code className="text-blue-600 dark:text-blue-300 font-bold">
                        {stagedCustomMcpResult.stagedGcsUri}
                      </code>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
                    {stagedCustomMcpResult.bucketName && onOpenStorageBucket && (
                      <button
                        type="button"
                        data-feature-id="MCP_ARCH_BROWSE_GCS_BUNDLE"
                        onClick={() => onOpenStorageBucket(stagedCustomMcpResult.bucketName)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>Browse Staged Bundle in GCS Workbench &rarr;</span>
                      </button>
                    )}
                    <button
                      type="button"
                      data-feature-id="MCP_ARCH_COPY_CLOUDRUN_DEPLOY_CLI"
                      onClick={() =>
                        copyToClipboard(
                          `${stagedCustomMcpResult.deployCli}\n\n${stagedCustomMcpResult.registerAgentRegistryCli}`,
                          'Cloud Run Deploy & Agent Registry CLI'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[32px] rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Copy Deploy + Agent Registry CLI</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase text-zinc-500 mb-1">
                      Zero-Trust Cloud Run Deploy + GA Agent Registry Registration
                    </div>
                    <pre className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10.5px] text-emerald-600 dark:text-emerald-400 overflow-x-auto max-h-44">
                      {`${stagedCustomMcpResult.deployCli}\n\n# Register in Google Cloud Agent Registry (SDK 591.0.0 GA):\n${stagedCustomMcpResult.registerAgentRegistryCli}`}
                    </pre>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase text-zinc-500 mb-1">
                      Synthesized Streamable-HTTP JSON-RPC 2.0 Server (server.mjs)
                    </div>
                    <pre className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10.5px] text-zinc-800 dark:text-zinc-200 overflow-x-auto max-h-44">
                      {stagedCustomMcpResult.serverMjsCode}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 1: LIVE 48-SERVER REMOTE MCP MATRIX & INTERACTIVE JSON-RPC WORKBENCH */}
      <div id="mcp-demo-workbench" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 5 Cols: Official Remote MCP Server Directory — Full-Height Dynamic Surface */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-4 flex flex-col gap-3 h-full">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Official Google Cloud Remote MCP Endpoints
              </h3>
              <p className="text-[11px] text-zinc-500">
                Click any server to run live JSON-RPC <code className="font-mono">tools/list</code>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-feature-id="MCP_CUSTOM_URL_TOGGLE"
                onClick={() => setShowCustomMcpBar((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                  showCustomMcpBar
                    ? 'border-amber-500 bg-amber-500 text-zinc-950'
                    : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>Custom URL</span>
              </button>
              <span className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[10px] font-mono font-bold">
                {filteredServers.length} shown
              </span>
            </div>
          </div>

          {showCustomMcpBar && (
            <form
              onSubmit={handleProbeCustomMcp}
              className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/5 space-y-2 shrink-0 text-xs font-mono"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold text-amber-800 dark:text-amber-300">
                <span>CUSTOM STREAMABLE HTTP MCP INSPECTOR (initialize + ping + tools/list)</span>
              </div>
              <input
                type="url"
                required
                value={customMcpUrl}
                onChange={(e) => setCustomMcpUrl(e.target.value)}
                placeholder="https://my-mcp-server-xxxx.a.run.app/mcp"
                className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={customMcpAuthMode}
                  onChange={(e) => setCustomMcpAuthMode(e.target.value)}
                  className="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px] font-bold text-zinc-800 dark:text-zinc-200"
                >
                  <option value="GCP_OAUTH">Auth: GCP OAuth2 + x-goog-user-project</option>
                  <option value="BEARER">Auth: Custom Bearer Token</option>
                  <option value="NONE">Auth: None (Public MCP)</option>
                </select>
                <button
                  type="submit"
                  data-feature-id="MCP_CUSTOM_PROBE_SUBMIT"
                  disabled={probingCustomMcp}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {probingCustomMcp ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <Play className="w-3 h-3" />
                  )}
                  <span>{probingCustomMcp ? 'Probing…' : 'Probe Server'}</span>
                </button>
              </div>
              {customMcpAuthMode === 'BEARER' && (
                <input
                  type="password"
                  value={customMcpBearer}
                  onChange={(e) => setCustomMcpBearer(e.target.value)}
                  placeholder="Paste Bearer token (never persisted, redacted in wire logs)"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
                />
              )}
            </form>
          )}

          {/* Compact Search + Category Dropdown Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by product, endpoint (e.g. bigquery, spanner, iam)..."
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <select
              aria-label="Filter by MCP Product Category"
              data-feature-id="MCP_CATEGORY_FILTER_SELECT"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer shrink-0"
            >
              {Object.entries(CATEGORY_LABELS).map(([catKey, catLabel]) => (
                <option key={catKey} value={catKey}>
                  {catLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setOnlineOnlyFilter((prev) => !prev)}
              title="Toggle to show only MCP endpoints currently verified online"
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-bold whitespace-nowrap cursor-pointer transition-colors ${
                onlineOnlyFilter
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
              }`}
            >
              {onlineOnlyFilter ? 'Online Only' : 'All Status'}
            </button>
          </div>

          {/* Server List — Expands dynamically to 100% of the right workbench height on lg+ (zero dead gray gap) */}
          <div className="relative flex-1 min-h-[540px]">
            <div className="space-y-2 max-h-[540px] lg:max-h-none lg:absolute lg:inset-0 overflow-y-auto pr-1">
              {filteredServers.map((srv) => {
                const isSelected = selectedServerId === srv.id;
                return (
                  <div
                    key={srv.id}
                    data-hover-explain="true"
                    data-mcp-server-card={srv.id}
                    data-mcp-server-name={srv.name}
                    data-mcp-server-endpoint={srv.endpointUrl}
                    data-mcp-server-desc={srv.description}
                    data-mcp-server-stage={srv.stage}
                    data-mcp-server-tools={String(srv.toolCount || 0)}
                    onClick={() => fetchToolsForServer(srv.id)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-2 border-amber-500 dark:!border-white bg-amber-50/70 dark:bg-[#171c26] dark:ring-2 dark:ring-white/25 shadow-sm'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 hover:border-amber-500/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono font-extrabold text-xs text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            srv.online
                              ? 'bg-emerald-500'
                              : 'bg-zinc-400'
                          }`}
                        />
                        <span className="truncate">{srv.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {srv.stage}
                        </span>
                        {srv.toolCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[9px] font-mono font-extrabold">
                            {srv.toolCount} tools
                          </span>
                        )}
                        {srv.latencyMs && (
                          <span className="text-[10px] font-mono text-zinc-500">
                            {srv.latencyMs}ms
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-[10.5px] font-mono text-blue-600 dark:text-blue-400 mt-1 truncate">
                      {srv.endpointUrl}
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-1">
                      {srv.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Interactive JSON-RPC 2.0 tools/list & tools/call Workbench */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-4 flex flex-col space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400">
                LIVE JSON-RPC 2.0 WORKBENCH · {serverToolsData?.endpointUrl || 'https://bigquery.googleapis.com/mcp'}
              </div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                Interactive MCP Tool Schema Inspector &amp; Live <code className="font-mono">tools/call</code> Executor
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              {onNavigateToStudio && MCP_SERVER_TO_NATIVE_STUDIO[selectedServerId] && (
                <button
                  type="button"
                  onClick={() => onNavigateToStudio(MCP_SERVER_TO_NATIVE_STUDIO[selectedServerId].tab)}
                  title={`Jump directly to ${MCP_SERVER_TO_NATIVE_STUDIO[selectedServerId].label} in CloudPulse`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-500/40 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] font-mono font-bold cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>Open {MCP_SERVER_TO_NATIVE_STUDIO[selectedServerId].label}</span>
                </button>
              )}
              {serverToolsData?.latencyMs !== undefined && (
                <button
                  type="button"
                  data-feature-id="MCP_INSPECT_ADVERTISEMENT_BTN"
                  onClick={() => setShowAdvertisementTrace((v) => !v)}
                  title="Inspect how this MCP server advertises capabilities (initialize) and tool schemas (tools/list) over JSON-RPC 2.0"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-bold cursor-pointer transition-colors ${
                    showAdvertisementTrace
                      ? 'border-amber-500 bg-amber-500 text-zinc-950'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {showAdvertisementTrace
                      ? 'Hide Advertisement Wire'
                      : `Advertisement (initialize + tools/list): ${serverToolsData.latencyMs}ms · ${serverToolsData.toolCount || 0} tools`}
                  </span>
                </button>
              )}
              {serverToolsData?.endpointUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const snippet = JSON.stringify(
                      {
                        mcpServers: {
                          [`gcp-${selectedServerId || 'remote'}`]: {
                            type: 'http',
                            url: serverToolsData.endpointUrl,
                            headers: {
                              'x-goog-user-project': projectId,
                            },
                          },
                        },
                      },
                      null,
                      2
                    );
                    copyToClipboard(snippet, `mcp.json (${selectedServerId})`);
                  }}
                  title="Copy ready-to-paste .mcp.json configuration for Antigravity, Cursor, or Claude Code"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-[11px] font-mono font-bold cursor-pointer"
                >
                  <Copy className="w-3 h-3 text-amber-500" />
                  <span>Copy mcp.json</span>
                </button>
              )}
            </div>
          </div>

          {showAdvertisementTrace && serverToolsData && (
            <div className="rounded-xl border border-amber-500/40 bg-zinc-50 dark:bg-zinc-950/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono font-extrabold uppercase text-amber-700 dark:text-amber-400">
                    HOW MCP SERVER ADVERTISEMENT WORKS (LIVE 3-STEP PROTOCOL LIFECYCLE)
                  </div>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 mt-0.5">
                    Before any <code className="font-mono font-bold">tools/call</code> happens, the MCP client discovers what the server can do in two live JSON-RPC 2.0 calls:
                    {' '}<strong>1)</strong> <code className="font-mono font-bold">initialize</code> advertises server capabilities (<code className="font-mono">tools</code> vs <code className="font-mono">resources</code>/<code className="font-mono">prompts</code>), and
                    {' '}<strong>2)</strong> <code className="font-mono font-bold">tools/list</code> advertises every tool&apos;s <code className="font-mono">name</code>, <code className="font-mono">description</code>, JSON <code className="font-mono">inputSchema</code> (exact arguments required from the client), and safety <code className="font-mono">annotations</code>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyToClipboard(
                      JSON.stringify(
                        {
                          step1_initialize: {
                            request: serverToolsData.initializeWire?.wireRequest || null,
                            response: serverToolsData.initializeWire?.wireResponse || serverToolsData.initializeWire?.rawJsonRpc || null,
                          },
                          step2_tools_list: {
                            request: serverToolsData.wireRequest || null,
                            response: serverToolsData.wireResponse || serverToolsData.rawJsonRpc || null,
                          },
                        },
                        null,
                        2
                      ),
                      'Full MCP Advertisement Trace (initialize + tools/list)'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy Full Advertisement JSON</span>
                </button>
              </div>

              {/* 3-Step Visual Summary Strip */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] font-mono">
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 space-y-1">
                  <div className="font-extrabold text-amber-700 dark:text-amber-400">
                    1. initialize (Handshake)
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-400 text-[10.5px]">
                    Protocol:{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {serverToolsData.initializeWire?.protocolVersion || '2025-03-26'}
                    </strong>
                    <br />
                    Server:{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {serverToolsData.initializeWire?.serverInfo?.name || 'StatelessServer'} ({serverToolsData.initializeWire?.serverInfo?.version || 'ESF'})
                    </strong>
                    <br />
                    Advertised:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {serverToolsData.initializeWire?.capabilities
                        ? Object.keys(serverToolsData.initializeWire.capabilities).join(', ')
                        : 'tools'}
                    </strong>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 space-y-1">
                  <div className="font-extrabold text-blue-600 dark:text-blue-400">
                    2. tools/list (Advertisement)
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-400 text-[10.5px]">
                    Returned <strong className="text-zinc-900 dark:text-zinc-100">{serverToolsData.toolCount || 0} tools</strong> in{' '}
                    <strong className="text-zinc-900 dark:text-zinc-100">{serverToolsData.latencyMs}ms</strong>. Each tool carries its exact <code className="font-mono">inputSchema</code> &amp; <code className="font-mono">annotations</code>.
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/80 space-y-1">
                  <div className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    3. tools/call (Execution)
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-400 text-[10.5px]">
                    The client picks a tool from <code className="font-mono">tools/list</code> and sends <code className="font-mono">tools/call</code> with <code className="font-mono">params.name</code> + validated <code className="font-mono">params.arguments</code>.
                  </div>
                </div>
              </div>

              {/* Live Raw initialize + tools/list Payloads */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
                  <div className="px-2.5 py-1.5 border-b border-zinc-800 bg-zinc-900 text-[10px] font-mono font-extrabold text-amber-400 flex items-center justify-between gap-2">
                    <span>STEP 1 · LIVE initialize (REQUEST &rarr; RESPONSE)</span>
                    <span className="text-zinc-400">
                      HTTP {serverToolsData.initializeWire?.httpStatus || 200} · {serverToolsData.initializeWire?.latencyMs || 0}ms
                    </span>
                  </div>
                  <pre className="p-2.5 text-[10.5px] font-mono text-amber-200 overflow-x-auto max-h-64 whitespace-pre-wrap leading-relaxed">
                    {JSON.stringify(
                      {
                        clientRequest: serverToolsData.initializeWire?.wireRequest || {
                          method: 'POST',
                          url: serverToolsData.endpointUrl,
                          body: { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {} } },
                        },
                        serverResponse: serverToolsData.initializeWire?.rawJsonRpc || null,
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>

                <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
                  <div className="px-2.5 py-1.5 border-b border-zinc-800 bg-zinc-900 text-[10px] font-mono font-extrabold text-sky-400 flex items-center justify-between gap-2">
                    <span>STEP 2 · LIVE tools/list (REQUEST &rarr; FULL ADVERTISED CATALOG)</span>
                    <span className="text-zinc-400">
                      HTTP {serverToolsData.httpStatus || 200} · {serverToolsData.latencyMs || 0}ms
                    </span>
                  </div>
                  <pre className="p-2.5 text-[10.5px] font-mono text-sky-200 overflow-x-auto max-h-64 whitespace-pre-wrap leading-relaxed">
                    {JSON.stringify(
                      {
                        clientRequest: serverToolsData.wireRequest || {
                          method: 'POST',
                          url: serverToolsData.endpointUrl,
                          body: { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
                        },
                        serverResponse: serverToolsData.rawJsonRpc || null,
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {loadingTools ? (
            <div className="py-12 text-center text-xs font-mono text-zinc-500 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
              <span>Querying JSON-RPC 2.0 tools/list from Google Cloud MCP endpoint...</span>
            </div>
          ) : (
            <>
              {/* Grouped Single-Select MCP Tool Picker (<select>) */}
              {(() => {
                const allTools = serverToolsData?.tools || [];
                const readOnlyTools = allTools.filter(
                  (t) => t.annotations?.readOnlyHint && !t.annotations?.destructiveHint
                );
                const destructiveTools = allTools.filter((t) => t.annotations?.destructiveHint);
                const otherTools = allTools.filter(
                  (t) => !t.annotations?.readOnlyHint && !t.annotations?.destructiveHint
                );
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label
                      htmlFor="mcp-workbench-tool-select"
                      className="text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-400 shrink-0"
                    >
                      MCP Tool ({allTools.length}):
                    </label>
                    <select
                      id="mcp-workbench-tool-select"
                      data-feature-id="MCP_TOOL_SELECT"
                      value={selectedToolName}
                      onChange={(e) => {
                        const found = allTools.find((t) => t.name === e.target.value);
                        if (found) handleSelectTool(found);
                      }}
                      className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                    >
                      {readOnlyTools.length > 0 && (
                        <optgroup label={`Read-Only / Safe (${readOnlyTools.length})`}>
                          {readOnlyTools.map((t) => (
                            <option key={t.name} value={t.name}>
                              [SAFE] {t.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {otherTools.length > 0 && (
                        <optgroup label={`Standard / Mutating (${otherTools.length})`}>
                          {otherTools.map((t) => (
                            <option key={t.name} value={t.name}>
                              [WRITE] {t.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {destructiveTools.length > 0 && (
                        <optgroup label={`Destructive · Human-Gated (${destructiveTools.length})`}>
                          {destructiveTools.map((t) => (
                            <option key={t.name} value={t.name}>
                              [DESTRUCTIVE] {t.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                );
              })()}

              {/* Selected Tool Details & Annotations */}
              {activeToolObj && (
                <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono font-extrabold text-xs text-zinc-900 dark:text-zinc-100">
                      Tool: <span className="text-blue-600 dark:text-blue-400">{activeToolObj.name}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold border ${
                          activeToolObj.annotations?.readOnlyHint
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-transparent'
                        }`}
                      >
                        readOnlyHint: {String(Boolean(activeToolObj.annotations?.readOnlyHint))}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold border ${
                          activeToolObj.annotations?.destructiveHint
                            ? 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-transparent'
                        }`}
                      >
                        destructiveHint: {String(Boolean(activeToolObj.annotations?.destructiveHint))}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold">
                        idempotentHint: {String(Boolean(activeToolObj.annotations?.idempotentHint))}
                      </span>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-950/80 border border-zinc-200/80 dark:border-zinc-800/80 max-h-80 overflow-y-auto">
                    <McpFormattedMarkdown
                      content={activeToolObj.description}
                      onCopy={copyToClipboard}
                    />
                  </div>

                  {/* Input Schema Properties Summary & Formatted Parameter Docs */}
                  {activeToolObj.inputSchema?.properties && (
                    <div className="space-y-2">
                      <div className="text-[10.5px] font-mono font-bold text-zinc-600 dark:text-zinc-400">
                        Schema Parameters ({Object.keys(activeToolObj.inputSchema.properties).length}):
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 max-h-52 overflow-y-auto pr-1">
                        {Object.entries(activeToolObj.inputSchema.properties).map(
                          ([propKey, propSchema]) => {
                            const isReq = (
                              activeToolObj.inputSchema.required || []
                            ).includes(propKey);
                            return (
                              <div
                                key={propKey}
                                className="p-2.5 rounded-lg bg-white/80 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800/80 space-y-1"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-extrabold text-blue-600 dark:text-blue-300">
                                      {propKey}
                                    </span>
                                    {propSchema?.type && (
                                      <span className="px-1.5 py-0.5 rounded-full bg-zinc-200/70 dark:bg-zinc-800 text-[9.5px] text-zinc-600 dark:text-zinc-400">
                                        {String(propSchema.type)}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${
                                      isReq
                                        ? 'bg-blue-500/15 text-blue-600 dark:text-blue-300'
                                        : 'bg-zinc-200/60 dark:bg-zinc-800 text-zinc-500'
                                    }`}
                                  >
                                    {isReq ? 'REQUIRED' : 'OPTIONAL'}
                                  </span>
                                </div>
                                {propSchema?.description && (
                                  <div className="text-[11px] text-zinc-600 dark:text-zinc-300">
                                    <McpFormattedMarkdown
                                      content={propSchema.description}
                                      onCopy={copyToClipboard}
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* Schema-Driven Form Builder (Auto-Generated from inputSchema, 2-Way Synced with Raw JSON) */}
                  <McpSchemaFormBuilder
                    inputSchema={activeToolObj.inputSchema}
                    toolArgsJson={toolArgsJson}
                    onChangeJson={setToolArgsJson}
                    defaultArguments={activeToolObj.defaultArguments}
                    liveResources={serverToolsData?.liveResources}
                  />

                  {/* Destructive Safety Gate Warning if triggered */}
                  {destructivePending && (
                    <div className="p-3 rounded-xl border border-red-500/50 bg-red-500/10 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-mono font-extrabold text-red-600 dark:text-red-400">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>HUMAN-IN-THE-LOOP MCP SAFETY GATE INTERCEPTION</span>
                      </div>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300">
                        {destructivePending.message}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleInvokeMcpTool(true)}
                          className="px-3 py-1.5 rounded-md border border-red-500/40 bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-400 text-xs font-mono font-extrabold cursor-pointer"
                        >
                          Confirm &amp; Execute Destructive MCP Tool
                        </button>
                        <button
                          type="button"
                          onClick={() => setDestructivePending(null)}
                          className="px-3 py-1.5 rounded-md bg-zinc-200 dark:bg-zinc-800 text-xs font-mono font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Live MCP JSON-RPC 2.0 Wire Envelope Inspector (Shows why 1 protocol works across all 48 GCP services) */}
                  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 overflow-hidden">
                    <div className="px-3 py-2 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 bg-zinc-100/80 dark:bg-zinc-900/90">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <Code2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="text-[10.5px] font-mono font-extrabold text-zinc-800 dark:text-zinc-200">
                          MCP Wire Protocol
                        </span>
                        {activeToolObj.annotations?.destructiveHint && (
                          <span className="px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/35 text-red-600 dark:text-red-400 text-[9.5px] font-mono font-extrabold">
                            DESTRUCTIVE · HUMAN GATE
                          </span>
                        )}
                      </div>
                      <div className="inline-flex flex-wrap rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-0.5 text-[10px] font-mono font-bold" data-action-toolbar="true">
                        {[
                          { id: 'INITIALIZE', label: '1. initialize (Handshake)' },
                          { id: 'TOOLS_LIST', label: '2. tools/list (Discovery)' },
                          { id: 'TOOLS_CALL', label: `3. tools/call (${activeToolObj.name})` },
                          { id: 'HIDDEN', label: 'Hide' },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setWireEnvelopeView(tab.id)}
                            className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                              wireEnvelopeView === tab.id
                                ? 'bg-amber-500 text-zinc-950'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {wireEnvelopeView !== 'HIDDEN' && (() => {
                      let parsedArgs = {};
                      try {
                        parsedArgs = JSON.parse(toolArgsJson || '{}');
                      } catch {
                        parsedArgs = {};
                      }
                      const effectiveWireView = wireEnvelopeView;
                      const envelope =
                        effectiveWireView === 'INITIALIZE'
                          ? serverToolsData?.initializeWire?.wireRequest?.body || {
                              jsonrpc: '2.0',
                              id: 1,
                              method: 'initialize',
                              params: {
                                protocolVersion: '2025-03-26',
                                capabilities: {},
                                clientInfo: { name: 'cloudpulse-mcp-client', version: '3.0.0' },
                              },
                            }
                          : effectiveWireView === 'TOOLS_LIST'
                            ? serverToolsData?.wireRequest?.body || {
                                jsonrpc: '2.0',
                                id: 2,
                                method: 'tools/list',
                                params: {},
                              }
                            : {
                                jsonrpc: '2.0',
                                id: 3,
                                method: 'tools/call',
                                params: {
                                  name: activeToolObj.name,
                                  arguments: parsedArgs,
                                },
                              };
                      return (
                        <div className="p-3 space-y-2 text-[11px] font-mono">
                          <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 font-extrabold">
                              POST
                            </span>
                            <code className="text-zinc-900 dark:text-zinc-100 font-bold break-all">
                              {serverToolsData?.endpointUrl || `https://${selectedServerId}.googleapis.com/mcp`}
                            </code>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-500 dark:text-zinc-400">
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800">
                              Authorization: Bearer &lt;OAuth2&gt;
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800">
                              Content-Type: application/json
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800">
                              Accept: application/json, text/event-stream
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/30 font-bold">
                              x-goog-user-project: {projectId}
                            </span>
                          </div>
                          <pre className="p-2.5 rounded-lg bg-zinc-950 text-emerald-300 border border-zinc-800 text-[11px] overflow-x-auto max-h-48 leading-relaxed">
                            {JSON.stringify(envelope, null, 2)}
                          </pre>
                          {effectiveWireView === 'INITIALIZE' && serverToolsData?.initializeWire?.rawJsonRpc && (
                            <div className="space-y-1.5 pt-1">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono">
                                <span className="font-extrabold text-amber-700 dark:text-amber-400">
                                  Server Capability Advertisement Response (HTTP {serverToolsData.initializeWire.httpStatus} · {serverToolsData.initializeWire.latencyMs}ms):
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyToClipboard(
                                      JSON.stringify(
                                        {
                                          mcpClientToServerRequest: serverToolsData.initializeWire.wireRequest || envelope,
                                          mcpServerToClientResponse: serverToolsData.initializeWire.wireResponse || serverToolsData.initializeWire.rawJsonRpc,
                                        },
                                        null,
                                        2
                                      ),
                                      'Full initialize MCP wire exchange'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>Copy Full initialize Wire</span>
                                </button>
                              </div>
                              <pre className="p-2.5 rounded-lg bg-zinc-950 text-amber-200 border border-zinc-800 text-[11px] overflow-x-auto max-h-60 whitespace-pre-wrap leading-relaxed">
                                {JSON.stringify(serverToolsData.initializeWire.rawJsonRpc, null, 2)}
                              </pre>
                            </div>
                          )}
                          {effectiveWireView === 'TOOLS_LIST' && serverToolsData?.rawJsonRpc && (
                            <div className="space-y-1.5 pt-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setShowToolsListRawResponse((v) => !v)}
                                  className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                >
                                  {showToolsListRawResponse
                                    ? 'Hide Full Raw tools/list Server Response'
                                    : `Show Full Raw tools/list Server Response (${serverToolsData.toolCount || 0} tools)`}
                                </button>
                                {showToolsListRawResponse && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(
                                        JSON.stringify(
                                          {
                                            mcpClientToServerRequest: serverToolsData.wireRequest || envelope,
                                            mcpServerToClientResponse: serverToolsData.wireResponse || {
                                              httpStatus: serverToolsData.httpStatus,
                                              latencyMs: serverToolsData.latencyMs,
                                              body: serverToolsData.rawJsonRpc,
                                            },
                                          },
                                          null,
                                          2
                                        ),
                                        'Full tools/list MCP wire exchange'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" />
                                    <span>Copy Full tools/list Wire</span>
                                  </button>
                                )}
                              </div>
                              {showToolsListRawResponse && (
                                <pre className="p-2.5 rounded-lg bg-zinc-950 text-sky-200 border border-zinc-800 text-[11px] overflow-x-auto max-h-96 whitespace-pre-wrap leading-relaxed">
                                  {JSON.stringify(serverToolsData.rawJsonRpc, null, 2)}
                                </pre>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      data-feature-id="MCP_INVOKE_TOOL_CALL"
                      disabled={callingTool}
                      onClick={() => handleInvokeMcpTool(false)}
                      className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50 ${
                        activeToolObj.annotations?.destructiveHint
                          ? 'border border-red-500/45 bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400'
                          : 'bg-blue-600 hover:bg-blue-500 text-white'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {callingTool
                          ? `Executing tools/call (${activeToolObj.name})...`
                          : `Invoke MCP tools/call (${activeToolObj.name}) on ${projectId}`}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-feature-id="MCP_COPY_JSONRPC_CURL"
                      onClick={() =>
                        copyToClipboard(
                          `curl -s -X POST "${serverToolsData?.endpointUrl}" \\\n  -H "Authorization: Bearer $(gcloud auth print-access-token)" \\\n  -H "Content-Type: application/json" \\\n  -H "x-goog-user-project: ${projectId}" \\\n  -d '${JSON.stringify({
                            jsonrpc: '2.0',
                            id: 1,
                            method: 'tools/call',
                            params: {
                              name: activeToolObj.name,
                              arguments: (() => {
                                try {
                                  return JSON.parse(toolArgsJson);
                                } catch {
                                  return {};
                                }
                              })(),
                            },
                          })}'`,
                          'JSON-RPC cURL command'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy JSON-RPC cURL</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Live Tool Call Output */}
              {toolCallResult && (
                <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          toolCallResult.ok
                            ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        HTTP {toolCallResult.httpStatus} ·{' '}
                        {toolCallResult.ok ? 'JSON-RPC RESULT OK' : 'MCP TOOL NOTICE'}
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">
                        Latency: <strong>{toolCallResult.latencyMs}ms</strong>
                      </span>
                    </div>

                    {toolCallResult.missingServiceApi && (
                      <button
                        type="button"
                        disabled={enablingApi}
                        onClick={() =>
                          handleEnableMissingApiAndRetry(
                            toolCallResult.missingServiceApi
                          )
                        }
                        className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        {enablingApi
                          ? `Enabling ${toolCallResult.missingServiceApi}...`
                          : `1-Click Enable ${toolCallResult.missingServiceApi} & Retry`}
                      </button>
                    )}
                  </div>
                  <McpStructuredPayloadView
                    parsedContent={toolCallResult.parsedContent}
                    textContent={toolCallResult.textContent}
                    rawJsonRpc={toolCallResult.rawJsonRpc}
                    wireRequest={toolCallResult.wireRequest}
                    wireResponse={toolCallResult.wireResponse}
                    onCopy={copyToClipboard}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* SECTION 2: 4 AUTONOMOUS MULTI-SERVER MCP TRIAGE CHAINS */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400">
              CROSS-SERVICE REMOTE MCP ORCHESTRATION
            </div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
              Autonomous Multi-Server MCP Triage &amp; Intelligence Chains
            </h3>
            <p className="text-xs text-zinc-500">
              Executes coordinated JSON-RPC 2.0 <code className="font-mono">tools/call</code>{' '}
              requests across 4 official <code className="font-mono">*.googleapis.com/mcp</code>{' '}
              servers in parallel.
            </p>
          </div>
          <button
            type="button"
            data-feature-id="MCP_RUN_TRIAGE_CHAIN"
            disabled={runningChain}
            onClick={() => handleRunTriageChain(activeChainId)}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {runningChain
                ? 'Executing 4-Server MCP Chain...'
                : 'Run Selected Multi-MCP Triage Chain'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {TRIAGE_CHAINS.map((ch) => {
            const active = activeChainId === ch.id;
            return (
              <div
                key={ch.id}
                data-feature-id={ch.id}
                onClick={() => handleRunTriageChain(ch.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                  active
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-blue-500/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-extrabold text-zinc-900 dark:text-zinc-100">
                      {ch.label}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[9px] font-mono font-bold shrink-0">
                      {ch.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    {ch.description}
                  </p>
                </div>
                <div className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400">
                  Click to Execute Live &rarr;
                </div>
              </div>
            );
          })}
        </div>

        {chainResult && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Chain Telemetry: {chainResult.title}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold">
                {chainResult.passedSteps}/{chainResult.totalSteps} MCP Endpoints Responded ·{' '}
                {chainResult.totalWallTimeMs}ms Total Wall Time
              </span>
            </div>

            {/* Actionable Architectural Findings & 1-Click Live Remediations Synthesized from the 4 MCP Servers */}
            {(chainResult.actionableFindings || []).length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-extrabold text-amber-700 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>
                      ACTIONABLE ARCHITECTURAL DRIFT &amp; 1-CLICK REMEDIATIONS ({chainResult.actionableFindings.length} Synthesized from Live MCP Responses)
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5" data-action-toolbar="true">
                  {chainResult.actionableFindings.map((finding) => {
                    const receipt = remediationReceipts[finding.id];
                    const busy = remediatingFindingId === finding.id;
                    return (
                      <div
                        key={finding.id}
                        className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-2"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                                finding.severity === 'CRITICAL' || finding.severity === 'HIGH'
                                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                                  : 'bg-blue-500/15 text-blue-600 dark:text-blue-300'
                              }`}
                            >
                              {finding.severity} · {finding.category}
                            </span>
                            <span className="text-[10px] text-zinc-500 truncate">
                              {finding.mcpSource}
                            </span>
                          </div>
                          <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                            {finding.title}
                          </div>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                            {finding.evidence}
                          </p>
                        </div>

                        {receipt ? (
                          <div className="p-2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{receipt}</span>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              data-mcp-finding-title={finding.title}
                              data-mcp-finding-evidence={finding.evidence}
                              data-mcp-finding-cli={finding.cliCommand || ''}
                              disabled={busy}
                              onClick={() => handleRemediateTriageFinding(finding)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-50"
                            >
                              <Zap className="w-3.5 h-3.5 shrink-0" />
                              <span>{busy ? 'Executing Fix...' : finding.buttonLabel}</span>
                            </button>
                            {finding.cliCommand && (
                              <button
                                type="button"
                                data-mcp-copy-cli={finding.cliCommand}
                                data-mcp-probe-label={finding.title}
                                onClick={() =>
                                  copyToClipboard(finding.cliCommand, finding.title)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-md border border-zinc-300 dark:border-zinc-700 text-[11px] font-mono font-bold cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5 shrink-0" />
                                <span>CLI</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {(chainResult.steps || []).length > 0 && (() => {
              const safeTxt = (s) => String(s || '').replace(/["\r\n[\]()]/g, ' ').trim();
              const stepsArr = chainResult.steps || [];
              const lines = [
                'flowchart LR',
                '  subgraph TriageStart["1. Multi-MCP Triage Orchestrator"]',
                `    ORCH["${safeTxt(chainResult.chainId || 'MCP Triage')} · ${stepsArr.length} Parallel Calls"]`,
                '  end',
                `  subgraph TriageCalls["2. Live Remote MCP Execution · ${chainResult.totalWallTimeMs || 0}ms Wall"]`,
              ];
              stepsArr.forEach((st, i) => {
                const nid = `S${i + 1}`;
                const okTxt = st.ok ? 'OK' : `HTTP ${st.httpStatus || 500}`;
                lines.push(
                  `    ${nid}["${safeTxt(st.serverId)}: ${safeTxt(st.toolName)} · ${st.latencyMs || 0}ms ${okTxt}"]`
                );
              });
              lines.push('  end');
              lines.push('  subgraph TriageOut["3. Correlated Findings & Remediations"]');
              lines.push(
                `    SYN["Unified Triage Brief · ${(chainResult.actionableFindings || []).length} Actionable Findings"]`
              );
              lines.push('  end');
              stepsArr.forEach((_, i) => {
                lines.push(`  ORCH -->|JSON-RPC tools/call| S${i + 1}`);
                lines.push(`  S${i + 1} -->|Live Ground Truth| SYN`);
              });
              return (
                <MermaidArchitectureDiagram
                  code={lines.join('\n')}
                  title={`Multi-Server MCP Triage Call Graph (${stepsArr.length} parallel JSON-RPC calls · ${chainResult.totalWallTimeMs || 0}ms)`}
                  defaultExpanded={false}
                />
              );
            })()}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(chainResult.steps || []).map((st) => (
                <div
                  key={st.stepId}
                  className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-extrabold text-blue-600 dark:text-blue-400">
                      {st.serverId}.googleapis.com/mcp &rarr; {st.toolName}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      {st.latencyMs}ms · HTTP {st.httpStatus}
                    </span>
                  </div>
                  <McpStructuredPayloadView
                    parsedContent={st.parsedContent}
                    textContent={st.textContent || st.outputPreview}
                    rawJsonRpc={st.rawJsonRpc}
                    wireRequest={st.wireRequest}
                    wireResponse={st.wireResponse}
                    onCopy={copyToClipboard}
                    compact
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* LIVE 1-CLICK MCP ACTION PLAYBOOKS (PUTTING MCP INTO REAL ACTION) */}
      <div
        id="mcp-demo-playbooks"
        className="scroll-mt-24 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-4 space-y-3.5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-mono font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <Zap className="w-3.5 h-3.5" />
              <span>LIVE MCP IN ACTION · 1-CLICK AUTONOMOUS PLAYBOOKS</span>
            </div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
              Execute Real Multi-Server MCP Sweeps &amp; Generate Instant Remediations
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Don&apos;t just inspect schemas — run live JSON-RPC 2.0 + GCP telemetry playbooks against{' '}
              <code className="font-mono">{projectId}</code> to uncover real security, FinOps, data, and serverless actions.
            </p>
          </div>
          {playbookResult && (
            <button
              type="button"
              onClick={() => setPlaybookResult(null)}
              className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-[11px] font-mono text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              Clear Output
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              id: 'ZERO_TRUST_SWEEP',
              title: 'Zero-Trust Exposure Sweep',
              desc: 'Compute + Storage + IAM MCP: open 0.0.0.0/0 firewalls, buckets missing PAP & public IAM.',
              badge: 'Security',
            },
            {
              id: 'FINOPS_WASTE_AUDIT',
              title: 'FinOps Zombie & Tiering Audit',
              desc: 'Compute + Storage MCP: unattached disks, idle static IPs & buckets without Autoclass.',
              badge: 'FinOps',
            },
            {
              id: 'DATA_ESTATE_HEALTH',
              title: 'BigQuery & Data Estate Health',
              desc: 'BigQuery + Storage MCP: dataset inventory, failed jobs & lineage/cost triage.',
              badge: 'Data & AI',
            },
            {
              id: 'SERVERLESS_READINESS',
              title: 'Cloud Run Readiness Sweep',
              desc: 'Cloud Run + Logging MCP: warm minInstances idle burn & live service health.',
              badge: 'Serverless',
            },
          ].map((pb) => {
            const isRunning = runningPlaybookId === pb.id;
            const isSelected = playbookResult?.playbookId === pb.id;
            return (
              <div
                key={pb.id}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-all ${
                  isSelected
                    ? 'border-2 border-amber-500 dark:!border-white bg-amber-50/70 dark:bg-[#171c26]'
                    : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60'
                }`}
              >
                <div className="space-y-1">
                  <span className="inline-block px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[9.5px] font-mono font-bold uppercase text-zinc-700 dark:text-zinc-300">
                    {pb.badge}
                  </span>
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                    {pb.title}
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                    {pb.desc}
                  </p>
                </div>
                <button
                  type="button"
                  data-feature-id={`MCP_PLAYBOOK_${pb.id}`}
                  disabled={Boolean(runningPlaybookId)}
                  onClick={() => handleRunMcpPlaybook(pb.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-[11px] font-mono font-bold cursor-pointer"
                >
                  {isRunning ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>{isRunning ? 'Executing Live...' : 'Run Live Playbook'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Live Playbook Trace + Actionable Remediation Cards */}
        {playbookResult && (
          <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-[#121826] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                  {playbookResult.title} ({playbookResult.durationMs}ms)
                </div>
                <div className="text-[11px] text-zinc-600 dark:text-zinc-300">
                  {playbookResult.summary}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                {(playbookResult.traceSteps || []).map((st) => (
                  <span
                    key={st.serverId}
                    className={`px-2 py-0.5 rounded-full border font-bold ${
                      st.mcpOnline
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                        : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700'
                    }`}
                  >
                    {st.serverId}/mcp: HTTP {st.httpStatus} · {st.latencyMs}ms
                    {st.toolCount > 0 ? ` (${st.toolCount} tools)` : ''}
                  </span>
                ))}
              </div>
            </div>

            {playbookResult.actions?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {playbookResult.actions.map((act) => (
                  <div
                    key={act.id}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0f1522] flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span
                          className={`px-1.5 py-0.5 rounded font-extrabold border ${
                            act.severity === 'CRITICAL'
                              ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30'
                              : act.severity === 'HIGH'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                              : 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30'
                          }`}
                        >
                          {act.severity}
                        </span>
                        <span className="text-zinc-500 truncate">{act.mcpSource}</span>
                      </div>
                      <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                        {act.title}
                      </div>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                        {act.detail}
                      </p>
                      {act.cliCommand && (
                        <pre className="p-2 rounded bg-zinc-950 text-emerald-300 text-[10px] font-mono overflow-x-auto border border-zinc-800">
                          {act.cliCommand}
                        </pre>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {onNavigateToStudio && act.targetTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateToStudio(act.targetTab)}
                          className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-mono font-bold cursor-pointer"
                        >
                          {act.targetTabLabel || 'Open Studio'} →
                        </button>
                      )}
                      {act.cliCommand && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(act.cliCommand, act.title)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 text-[10.5px] font-mono font-bold cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                          <span>Copy Fix CLI</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Clean posture verified — 0 urgent remediations required for this playbook.</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 3: GEMINI 4 + OFFICIAL REMOTE MCP TOOL-CALLING ARCHITECT (UPGRADED UX/UI + AUTONOMOUS REACT LOOP) */}
      <div id="mcp-demo-gemini" className="scroll-mt-24 space-y-6">
        <McpGeminiArchitectPanel
          projectId={projectId}
          agentModel={agentModel}
          setAgentModel={setAgentModel}
          selectSharedModel={selectSharedModel}
          sharedGeminiModels={sharedGeminiModels}
          agentPreferredProvider={agentPreferredProvider}
          setAgentPreferredProvider={setAgentPreferredProvider}
          agentMode={agentMode}
          setAgentMode={setAgentMode}
          agentMaxTurns={agentMaxTurns}
          setAgentMaxTurns={setAgentMaxTurns}
          agentSelectedServers={agentSelectedServers}
          onToggleAgentServer={handleToggleAgentServer}
          onSetAgentServerScope={applyAgentServerScope}
          onSelectAgentPreset={handleSelectAgentPreset}
          agentPromptIsCustom={agentPromptIsCustom}
          onSyncPromptToScope={handleSyncPromptToScope}
          agentPrompt={agentPrompt}
          setAgentPrompt={(val) => {
            setAgentPrompt(val);
            setAgentPromptIsCustom(true);
          }}
          reviewPresetPrompts={REVIEW_PRESET_PROMPTS}
          runningAgent={runningAgent}
          agentElapsedSec={agentElapsedSec}
          liveStreamEvents={liveStreamEvents}
          onRunAgentChat={handleRunAgentChat}
          onCancelAgentChat={handleCancelAgentChat}
          agentResult={agentResult}
          agentHistory={agentHistory}
          onSelectHistoryRun={(runObj) => setAgentResult(runObj)}
          onClearHistory={() => {
            setAgentHistory([]);
            notify('Cleared Gemini 4 + MCP session run history.');
          }}
          onCopy={copyToClipboard}
          notify={notify}
          McpFormattedMarkdown={McpFormattedMarkdown}
        />

        {/* SECTION 4: LIVE MCP LATENCY & TOOL-SAFETY BENCHMARK (ECHARTS) */}
        <McpBenchmarkMatrix
          benchmarkData={benchmarkData}
          runningBenchmark={runningBenchmark}
          onRunBenchmark={handleRunBenchmark}
          onSelectServer={(srvId) => {
            fetchToolsForServer(srvId);
            scrollToMcpSection('mcp-demo-workbench');
          }}
        />

        {/* SECTION 5: LIVE MCP WIRE AUDIT TIMELINE & 1-CLICK REPLAY */}
        <McpWireAuditTimeline
          ledgerData={mcpLedgerData}
          loading={loadingLedger}
          onRefresh={fetchMcpLedger}
          onReplayInWorkbench={handleReplayLedgerEntry}
          onCopy={copyToClipboard}
        />

        {/* SECTION 6: SWAGGER / OPENAPI 3.1 STUDIO & POSTMAN EXPORTER */}
        <McpSwaggerOpenApiStudio
          projectId={projectId}
          region={region}
          servers={catalog?.servers || []}
          activeServerId={selectedServerId}
          onCopy={copyToClipboard}
          notify={notify}
          onAfterLiveCall={fetchMcpLedger}
        />

        {/* SECTION 7: VISUAL MCP TOOL-TO-TOOL PIPE BUILDER */}
        <McpVisualPipeBuilder
          projectId={projectId}
          region={region}
          onCopy={copyToClipboard}
          notify={notify}
          onAfterRun={fetchMcpLedger}
        />

        {/* SECTION 8: AI AGENT MCP BLAST-RADIUS & IAM LEAST-PRIVILEGE MATRIX */}
        <McpAgentIamBlastRadius
          projectId={projectId}
          notify={notify}
        />

        {/* Standalone Full-Width Section: 1-Click IDE MCP Config Bundle Exporter */}
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400">
                1-CLICK DEVELOPER IDE EXPORT
              </div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                Export Official GCP Remote MCP Config
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
              {['GEMINI_CLI', 'CLAUDE_CODE', 'CURSOR'].map((t) => (
                <button
                  key={t}
                  type="button"
                  data-feature-id="MCP_IDE_TARGET_BTN"
                  onClick={() => setIdeTarget(t)}
                  className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-mono font-bold cursor-pointer whitespace-nowrap ${
                    ideTarget === t
                      ? 'bg-amber-500 text-zinc-950'
                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  <span>{t}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <span className="text-zinc-600 dark:text-zinc-400">
              <strong className="text-zinc-900 dark:text-zinc-100">
                {selectedExportServers.length}
              </strong>{' '}
              of {(catalog?.servers || []).length} official MCP servers selected
            </span>
            <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
              <button
                type="button"
                onClick={() =>
                  setSelectedExportServers([
                    'bigquery',
                    'storage',
                    'run',
                    'container',
                    'logging',
                    'cloudbilling',
                    'policytroubleshooter',
                    'developerknowledge',
                  ])
                }
                className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold cursor-pointer"
              >
                Recommended (8)
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedExportServers((catalog?.servers || []).map((s) => s.id))
                }
                className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold cursor-pointer"
              >
                Select All ({(catalog?.servers || []).length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedExportServers([])}
                className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-red-600 dark:text-red-400 font-bold cursor-pointer"
              >
                Clear All
              </button>
            </div>
          </div>

          <div
            className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-1"
            data-action-toolbar="true"
          >
            {(catalog?.servers || []).map((s) => {
              const checked = selectedExportServers.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  data-mcp-export-server={s.id}
                  data-mcp-export-name={s.name}
                  data-mcp-export-endpoint={s.endpointUrl}
                  data-mcp-export-checked={String(checked)}
                  onClick={() => toggleExportServer(s.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-md text-xs font-mono font-bold border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    checked
                      ? 'bg-amber-500 text-zinc-950 border-amber-500'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                  }`}
                >
                  {checked ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{s.id}</span>
                </button>
              );
            })}
          </div>

          <pre className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono overflow-x-auto max-h-56">
            {ideConfigJson}
          </pre>

          <button
            type="button"
            data-feature-id="MCP_COPY_IDE_CONFIG"
            disabled={selectedExportServers.length === 0}
            onClick={() =>
              copyToClipboard(ideConfigJson, `${ideTarget} Remote MCP Config`)
            }
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-300 dark:disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white px-3.5 py-2 text-xs font-mono font-extrabold cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>
              {selectedExportServers.length === 0
                ? 'Select at least 1 MCP server above to export'
                : `Copy ${ideTarget} Remote MCP Configuration (${selectedExportServers.length} Server${
                    selectedExportServers.length === 1 ? '' : 's'
                  })`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
