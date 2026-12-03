import React, { useMemo, useState } from 'react';
import axios from 'axios';
import {
  GitBranch,
  Play,
  RefreshCw,
  Copy,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Code2,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';

const PIPE_TEMPLATES = [
  {
    id: 'BQ_DATASET_TO_TABLES',
    label: 'BigQuery: list_dataset_ids → list_table_ids',
    description: 'Discovers live BigQuery datasets, pipes datasets[0] into list_table_ids automatically.',
    buildSteps: (projectId) => [
      {
        serverId: 'bigquery',
        toolName: 'list_dataset_ids',
        arguments: { projectId },
        pipeFromPath: '',
        pipeToArg: '',
      },
      {
        serverId: 'bigquery',
        toolName: 'list_table_ids',
        arguments: { projectId },
        pipeFromPath: 'datasetIds[0]',
        pipeToArg: 'datasetId',
      },
    ],
  },
  {
    id: 'GCS_BUCKET_TO_OBJECTS',
    label: 'Cloud Storage: list_buckets → list_objects',
    description: 'Lists live GCS buckets, pipes buckets[0].name into list_objects automatically.',
    buildSteps: (projectId) => [
      {
        serverId: 'storage',
        toolName: 'list_buckets',
        arguments: { projectId },
        pipeFromPath: '',
        pipeToArg: '',
      },
      {
        serverId: 'storage',
        toolName: 'list_objects',
        arguments: { pageSize: 10 },
        pipeFromPath: 'buckets[0].name',
        pipeToArg: 'bucket',
      },
    ],
  },
  {
    id: 'LOGGING_NAMES_TO_ENTRIES',
    label: 'Cloud Logging: list_log_names → list_log_entries',
    description: 'Lists live project log streams and pulls the latest structured log entries.',
    buildSteps: (projectId) => [
      {
        serverId: 'logging',
        toolName: 'list_log_names',
        arguments: { parent: `projects/${projectId}`, pageSize: 5 },
        pipeFromPath: '',
        pipeToArg: '',
      },
      {
        serverId: 'logging',
        toolName: 'list_log_entries',
        arguments: { resourceNames: [`projects/${projectId}`], pageSize: 5 },
        pipeFromPath: '',
        pipeToArg: '',
      },
    ],
  },
];

function buildPipeExportCode(steps, projectId, format) {
  if (format === 'WORKFLOWS_YAML') {
    const yamlSteps = steps
      .map((s, idx) => {
        const stepName = `mcp_step_${idx + 1}_${s.toolName}`;
        return `  - ${stepName}:
      call: http.post
      args:
        url: https://${s.serverId}.googleapis.com/mcp
        auth:
          type: OAuth2
        headers:
          x-goog-user-project: ${projectId}
          Content-Type: application/json
        body:
          jsonrpc: "2.0"
          id: ${idx + 1}
          method: tools/call
          params:
            name: ${s.toolName}
            arguments: ${JSON.stringify(s.arguments || {})}
      result: step_${idx + 1}_out`;
      })
      .join('\n');
    return `# Auto-exported Cloud Workflows YAML from CloudPulse MCP Pipe Builder\nmain:\n  steps:\n${yamlSteps}\n  - return_result:\n      return: \${step_${steps.length}_out.body}\n`;
  }
  return `// Auto-exported TypeScript MCP Pipe Runner (Project: ${projectId})
async function runMcpPipe(accessToken: string) {
  const headers = {
    Authorization: \`Bearer \${accessToken}\`,
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'x-goog-user-project': '${projectId}',
  };
  const steps = ${JSON.stringify(steps, null, 2)};
  const results = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const resp = await fetch(\`https://\${s.serverId}.googleapis.com/mcp\`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', id: i + 1, method: 'tools/call', params: { name: s.toolName, arguments: s.arguments } }),
    });
    results.push(await resp.json());
  }
  return results;
}
`;
}

export default function McpVisualPipeBuilder({
  projectId,
  region = 'us-central1',
  onCopy,
  notify,
  onAfterRun,
}) {
  const [selectedTemplateId, setSelectedTemplateId] = useState(PIPE_TEMPLATES[0].id);
  const [steps, setSteps] = useState(() => PIPE_TEMPLATES[0].buildSteps(projectId));
  const [running, setRunning] = useState(false);
  const [pipeResult, setPipeResult] = useState(null);
  const [exportFormat, setExportFormat] = useState('NONE'); // 'NONE' | 'TS' | 'WORKFLOWS_YAML'

  const handleSelectTemplate = (tplId) => {
    const tpl = PIPE_TEMPLATES.find((t) => t.id === tplId) || PIPE_TEMPLATES[0];
    setSelectedTemplateId(tpl.id);
    setSteps(tpl.buildSteps(projectId));
    setPipeResult(null);
  };

  const handleRunPipe = async () => {
    if (!projectId || steps.length === 0) return;
    setRunning(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/run-pipe`,
        { steps, region }
      );
      setPipeResult(res.data);
      onAfterRun?.();
      notify?.(`MCP Tool-to-Tool Pipe completed (${res.data?.steps?.length || 0} hops in ${res.data?.totalWallTimeMs || 0}ms).`);
    } catch (err) {
      notify?.(`MCP Pipe failed: ${err.response?.data?.error || err.message}`);
    } finally {
      setRunning(false);
    }
  };

  const pipeMermaidCode = useMemo(() => {
    const srcSteps = pipeResult?.steps || steps;
    if (!srcSteps.length) return '';
    const safe = (v) => String(v || '').replace(/["\r\n[\]()]/g, ' ').trim();
    const lines = ['flowchart LR'];
    srcSteps.forEach((st, i) => {
      const nid = `P${i + 1}`;
      const statusTxt =
        st.ok === true ? 'OK' : st.ok === false ? `HTTP ${st.httpStatus || 500}` : 'READY';
      const timingTxt = st.latencyMs !== undefined ? `${st.latencyMs}ms ${statusTxt}` : statusTxt;
      lines.push(`  subgraph PipeStep_${i + 1}["${i + 1}. MCP Pipe Step ${i + 1} · ${safe(st.serverId)}"]`);
      lines.push(`    ${nid}["${safe(st.serverId)}: ${safe(st.toolName)} · ${timingTxt}"]`);
      lines.push('  end');
    });
    srcSteps.forEach((st, i) => {
      if (i > 0) {
        const valPreview = st.pipedBinding?.value
          ? ` = ${safe(String(st.pipedBinding.value).slice(0, 18))}`
          : '';
        const edgeLbl = st.pipedBinding?.toArg
          ? `pipe ${safe(st.pipedBinding.toArg)}${valPreview}`
          : st.pipeToArg
            ? `pipe ${safe(st.pipeToArg)}`
            : 'next hop';
        lines.push(`  P${i} -->|${edgeLbl}| P${i + 1}`);
      }
    });
    return lines.join('\n');
  }, [pipeResult, steps]);

  return (
    <div
      id="mcp-visual-pipe-builder"
      className="scroll-mt-24 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" />
            <span>LIVE MCP TOOL-TO-TOOL PIPELINE CHAINER</span>
          </div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
            Visual MCP Pipe Builder (Tool A Output &rarr; Tool B Input)
          </h3>
          <p className="text-xs text-zinc-500">
            Executes live sequential JSON-RPC 2.0 <code className="font-mono">tools/call</code> hops, automatically extracting JSON fields from Step N and piping them into Step N+1.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-action-toolbar="true">
          <select
            aria-label="Choose MCP Pipe Template"
            value={selectedTemplateId}
            onChange={(e) => handleSelectTemplate(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer"
          >
            {PIPE_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-feature-id="MCP_RUN_PIPE_BTN"
            disabled={running}
            onClick={handleRunPipe}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-55"
          >
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{running ? 'Executing Live Pipe…' : 'Run Live MCP Pipe'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExportFormat((f) => (f === 'WORKFLOWS_YAML' ? 'NONE' : 'WORKFLOWS_YAML'))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-mono font-bold cursor-pointer ${
              exportFormat === 'WORKFLOWS_YAML'
                ? 'border-amber-500 bg-amber-500 text-zinc-950'
                : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Cloud Workflows YAML</span>
          </button>

          <button
            type="button"
            onClick={() => setExportFormat((f) => (f === 'TS' ? 'NONE' : 'TS'))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-mono font-bold cursor-pointer ${
              exportFormat === 'TS'
                ? 'border-amber-500 bg-amber-500 text-zinc-950'
                : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>TypeScript</span>
          </button>
        </div>
      </div>

      {/* Visual Step Cards */}
      <div className="flex flex-col md:flex-row items-stretch gap-2.5">
        {steps.map((st, idx) => (
          <React.Fragment key={idx}>
            <div className="flex-1 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold">
                  STEP {idx + 1}
                </span>
                <span className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400">
                  {st.serverId} &rarr; {st.toolName}
                </span>
              </div>
              {idx > 0 && (
                <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                  <input
                    type="text"
                    value={st.pipeFromPath || ''}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, pipeFromPath: e.target.value } : x))
                      )
                    }
                    placeholder="Extract path (e.g. buckets[0].name)"
                    className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                  />
                  <input
                    type="text"
                    value={st.pipeToArg || ''}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, pipeToArg: e.target.value } : x))
                      )
                    }
                    placeholder="Target arg (e.g. bucket)"
                    className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              )}
              <pre className="p-2 rounded-lg bg-zinc-950 text-emerald-300 text-[10.5px] overflow-x-auto">
                {JSON.stringify(st.arguments || {}, null, 2)}
              </pre>
            </div>
            {idx < steps.length - 1 && (
              <div className="hidden md:flex items-center justify-center text-amber-500">
                <ArrowRight className="w-5 h-5" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      {pipeMermaidCode && (
        <MermaidArchitectureDiagram
          code={pipeMermaidCode}
          title={`MCP Pipe Topology (${steps.length} chained JSON-RPC steps)`}
          defaultExpanded={false}
        />
      )}

      {exportFormat !== 'NONE' && (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
          <div className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] font-mono">
            <span className="font-extrabold text-zinc-700 dark:text-zinc-300">
              Exported {exportFormat === 'WORKFLOWS_YAML' ? 'Google Cloud Workflows YAML' : 'TypeScript MCP Pipe'}
            </span>
            <button
              type="button"
              onClick={() =>
                onCopy?.(
                  buildPipeExportCode(steps, projectId, exportFormat),
                  `MCP Pipe (${exportFormat})`
                )
              }
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 font-bold cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>
          </div>
          <pre className="p-3 bg-zinc-950 text-sky-200 text-[11px] font-mono overflow-x-auto max-h-60 whitespace-pre-wrap">
            {buildPipeExportCode(steps, projectId, exportFormat)}
          </pre>
        </div>
      )}

      {/* Live Pipe Execution Output */}
      {pipeResult && (
        <div className="space-y-2.5">
          <div className="text-xs font-mono text-zinc-500 flex items-center justify-between">
            <span>
              Pipe Completed in <strong>{pipeResult.totalWallTimeMs}ms</strong>
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(pipeResult.steps || []).map((st) => (
              <div
                key={st.stepIndex}
                className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 space-y-2 font-mono text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                    {st.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    <span>
                      Step {st.stepIndex}: {st.serverId} &rarr; {st.toolName}
                    </span>
                  </div>
                  <span className="text-[10.5px] text-zinc-500">
                    HTTP {st.httpStatus} · {st.latencyMs}ms
                  </span>
                </div>
                {st.pipedBinding && (
                  <div className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/30 text-[10.5px] text-amber-800 dark:text-amber-300">
                    Piped <strong>{st.pipedBinding.fromPath}</strong> &rarr;{' '}
                    <strong>{st.pipedBinding.toArg}</strong> ={' '}
                    <code>{String(st.pipedBinding.value ?? st.pipedBinding.note ?? 'null')}</code>
                  </div>
                )}
                <pre className="p-2.5 rounded-lg bg-zinc-950 text-emerald-200 text-[10.5px] overflow-x-auto max-h-52 whitespace-pre-wrap">
                  {JSON.stringify(st.parsedContent || st.rawJsonRpc || st.error, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
