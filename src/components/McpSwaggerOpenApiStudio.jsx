import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  FileCode2,
  Play,
  Copy,
  Download,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Search,
  ShieldAlert,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

/**
 * Interactive Swagger / OpenAPI 3.1 Explorer & Postman v2.1 Exporter
 * - Compiles any live Google Cloud Remote MCP server's tools/list into OpenAPI 3.1.0 + Postman v2.1
 * - Also provides live "Try It Out" Swagger execution for both compiled MCP tools and CloudPulse MCP Bridge REST APIs.
 */
export default function McpSwaggerOpenApiStudio({
  projectId,
  region = 'us-central1',
  servers = [],
  activeServerId = 'bigquery',
  onCopy,
  notify,
  onAfterLiveCall,
}) {
  const [targetServerId, setTargetServerId] = useState(activeServerId || 'bigquery');
  const [viewTab, setViewTab] = useState('MCP_TOOLS'); // 'MCP_TOOLS' | 'BRIDGE_API' | 'RAW_SPEC'
  const [specData, setSpecData] = useState(null);
  const [loadingSpec, setLoadingSpec] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOpKey, setExpandedOpKey] = useState(null);
  const [bodyDrafts, setBodyDrafts] = useState({});
  const [tryResults, setTryResults] = useState({});
  const [runningOpKey, setRunningOpKey] = useState(null);

  useEffect(() => {
    if (activeServerId && activeServerId !== 'custom') {
      setTargetServerId(activeServerId);
    }
  }, [activeServerId]);

  const fetchOpenApiSpec = useCallback(
    async (srvId = targetServerId) => {
      if (!projectId) return;
      setLoadingSpec(true);
      try {
        const res = await axios.get(
          `/api/project/${encodeURIComponent(projectId)}/mcp/openapi.json`,
          { params: { serverId: srvId, scope: 'ALL', region } }
        );
        setSpecData(res.data);
      } catch (err) {
        notify?.(`Failed to compile OpenAPI 3.1 spec: ${err.response?.data?.error || err.message}`);
      } finally {
        setLoadingSpec(false);
      }
    },
    [projectId, targetServerId, region, notify]
  );

  useEffect(() => {
    fetchOpenApiSpec(targetServerId);
  }, [fetchOpenApiSpec, targetServerId]);

  const operations = useMemo(() => {
    if (!specData?.paths) return [];
    const list = [];
    for (const [pathKey, methodsObj] of Object.entries(specData.paths)) {
      for (const [httpMethod, op] of Object.entries(methodsObj || {})) {
        const isBridge = Boolean(op['x-bridge-rest']);
        const exampleBody = op.requestBody?.content?.['application/json']?.example ?? null;
        const schemaProps =
          op.requestBody?.content?.['application/json']?.schema?.properties?.params?.properties
            ?.arguments?.properties || {};
        const requiredProps = new Set(
          op.requestBody?.content?.['application/json']?.schema?.properties?.params?.properties
            ?.arguments?.required || []
        );
        list.push({
          opKey: `${httpMethod.toUpperCase()} ${pathKey}`,
          method: httpMethod.toUpperCase(),
          path: pathKey,
          summary: op.summary || pathKey,
          description: op.description || '',
          isBridge,
          mcpEndpoint: op['x-mcp-endpoint'] || '',
          mcpServerId: op['x-mcp-server-id'] || targetServerId,
          mcpToolName: op['x-mcp-tool-name'] || '',
          mcpJsonRpcMethod: op['x-mcp-jsonrpc-method'] || '',
          annotations: op['x-mcp-annotations'] || {},
          defaultArgs: op['x-mcp-default-arguments'] || {},
          readOnly: isBridge ? Boolean(op['x-read-only']) : Boolean(op['x-mcp-annotations']?.readOnlyHint),
          destructive: Boolean(op['x-mcp-annotations']?.destructiveHint),
          exampleBody,
          schemaProps,
          requiredProps,
        });
      }
    }
    return list;
  }, [specData, targetServerId]);

  const filteredOps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return operations.filter((op) => {
      if (viewTab === 'MCP_TOOLS' && op.isBridge) return false;
      if (viewTab === 'BRIDGE_API' && !op.isBridge) return false;
      if (!q) return true;
      return (
        op.path.toLowerCase().includes(q) ||
        op.summary.toLowerCase().includes(q) ||
        op.description.toLowerCase().includes(q)
      );
    });
  }, [operations, viewTab, searchQuery]);

  const handleToggleOp = (op) => {
    if (expandedOpKey === op.opKey) {
      setExpandedOpKey(null);
      return;
    }
    setExpandedOpKey(op.opKey);
    if (bodyDrafts[op.opKey] === undefined && op.exampleBody !== null) {
      setBodyDrafts((prev) => ({
        ...prev,
        [op.opKey]: JSON.stringify(op.exampleBody, null, 2),
      }));
    }
  };

  const handleTryItOut = async (op) => {
    if (!projectId) return;
    setRunningOpKey(op.opKey);
    const t0 = Date.now();
    try {
      let parsedBody = {};
      if (bodyDrafts[op.opKey]) {
        try {
          parsedBody = JSON.parse(bodyDrafts[op.opKey]);
        } catch (e) {
          notify?.(`Invalid JSON request body: ${e.message}`);
          setRunningOpKey(null);
          return;
        }
      }

      let resp;
      if (op.isBridge) {
        if (op.method === 'GET') {
          resp = await axios.get(op.path, { validateStatus: () => true });
        } else {
          resp = await axios.post(op.path, parsedBody, { validateStatus: () => true });
        }
      } else if (op.mcpJsonRpcMethod === 'tools/list' || op.mcpJsonRpcMethod === 'initialize') {
        resp = await axios.post(
          `/api/project/${encodeURIComponent(projectId)}/mcp/tools-list`,
          { serverId: targetServerId, region },
          { validateStatus: () => true }
        );
        const extracted =
          op.mcpJsonRpcMethod === 'initialize'
            ? resp.data?.initializeWire?.rawJsonRpc || resp.data?.initializeWire
            : resp.data?.rawJsonRpc || resp.data;
        resp = { status: resp.status, data: extracted };
      } else {
        const toolArgs = parsedBody?.params?.arguments || op.defaultArgs || {};
        resp = await axios.post(
          `/api/project/${encodeURIComponent(projectId)}/mcp/call-tool`,
          {
            serverId: op.mcpServerId || targetServerId,
            endpointUrl: op.mcpEndpoint,
            toolName: op.mcpToolName,
            arguments: toolArgs,
            confirmDestructive: false,
          },
          { validateStatus: () => true }
        );
      }

      const latencyMs = Date.now() - t0;
      setTryResults((prev) => ({
        ...prev,
        [op.opKey]: {
          status: resp.status,
          latencyMs,
          data: resp.data,
        },
      }));
      onAfterLiveCall?.();
    } catch (err) {
      setTryResults((prev) => ({
        ...prev,
        [op.opKey]: {
          status: err.response?.status || 500,
          latencyMs: Date.now() - t0,
          data: err.response?.data || { error: err.message },
        },
      }));
    } finally {
      setRunningOpKey(null);
    }
  };

  const handleDownloadJson = (dataObj, filename) => {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify?.(`Downloaded ${filename}`);
  };

  const handleDownloadPostman = async () => {
    if (!projectId) return;
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/mcp/postman.json`,
        { params: { serverId: targetServerId, region } }
      );
      handleDownloadJson(res.data, `cloudpulse-mcp-${targetServerId}-postman-v2.1.json`);
    } catch (err) {
      notify?.(`Postman export failed: ${err.response?.data?.error || err.message}`);
    }
  };

  const openApiUrl = `${window.location.origin}/api/project/${encodeURIComponent(
    projectId || ''
  )}/mcp/openapi.json?serverId=${encodeURIComponent(targetServerId)}`;

  const mcpOpsCount = operations.filter((o) => !o.isBridge).length;
  const bridgeOpsCount = operations.filter((o) => o.isBridge).length;

  return (
    <div
      id="mcp-swagger-openapi-studio"
      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] overflow-hidden"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="text-[10px] font-mono font-extrabold uppercase text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
            <FileCode2 className="w-3.5 h-3.5" />
            <span>LIVE OPENAPI 3.1.0 COMPILER · INTERACTIVE SWAGGER EXPLORER &amp; POSTMAN EXPORTER</span>
          </div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Swagger / OpenAPI 3.1 Studio for Google Cloud Remote MCP &amp; Bridge REST APIs
          </h3>
          <p className="text-xs text-zinc-500">
            Dynamically compiles live <code className="font-mono">tools/list</code> JSON schemas into standard OpenAPI 3.1.0 + Postman v2.1 collections with live <strong>Try It Out</strong> execution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" data-action-toolbar="true">
          <select
            aria-label="Select MCP server for OpenAPI 3.1 compilation"
            value={targetServerId}
            onChange={(e) => setTargetServerId(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer"
          >
            {(servers.length > 0 ? servers : [{ id: targetServerId, name: targetServerId }]).map((s) => (
              <option key={s.id} value={s.id}>
                MCP Server: {s.id} ({s.name})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fetchOpenApiSpec(targetServerId)}
            disabled={loadingSpec}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSpec ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {specData && (
            <button
              type="button"
              onClick={() =>
                handleDownloadJson(specData, `cloudpulse-mcp-${targetServerId}-openapi-3.1.json`)
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>openapi.json</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadPostman}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-mono font-extrabold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Postman v2.1</span>
          </button>

          <button
            type="button"
            onClick={() => onCopy?.(openApiUrl, 'Live OpenAPI 3.1 Spec URL')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
            title={openApiUrl}
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Copy Spec URL</span>
          </button>
        </div>
      </div>

      {/* Tabs + Filter */}
      <div className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-0.5 text-[11px] font-mono font-bold" data-action-toolbar="true">
            {[
              { id: 'MCP_TOOLS', label: `Compiled MCP Tools (${mcpOpsCount})` },
              { id: 'BRIDGE_API', label: `CloudPulse MCP Bridge REST (${bridgeOpsCount})` },
              { id: 'RAW_SPEC', label: 'Raw OpenAPI 3.1 JSON' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewTab(tab.id)}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  viewTab === tab.id
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {viewTab !== 'RAW_SPEC' && (
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter paths or operations..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              />
            </div>
          )}
        </div>

        {loadingSpec ? (
          <div className="py-10 text-center text-xs font-mono text-zinc-500 flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
            <span>Compiling live OpenAPI 3.1.0 specification for {targetServerId}...</span>
          </div>
        ) : viewTab === 'RAW_SPEC' ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
              <span>OpenAPI 3.1.0 JSON Document ({Object.keys(specData?.paths || {}).length} paths)</span>
              <button
                type="button"
                onClick={() => onCopy?.(JSON.stringify(specData || {}, null, 2), 'OpenAPI 3.1.0 JSON')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>Copy JSON</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-zinc-950 text-emerald-200 border border-zinc-800 text-[11px] font-mono overflow-x-auto max-h-[460px] whitespace-pre-wrap leading-relaxed">
              {JSON.stringify(specData || {}, null, 2)}
            </pre>
          </div>
        ) : (
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            {filteredOps.map((op) => {
              const isOpen = expandedOpKey === op.opKey;
              const tryRes = tryResults[op.opKey];
              const isRunning = runningOpKey === op.opKey;
              const methodBadge =
                op.method === 'GET'
                  ? 'bg-blue-600 text-white'
                  : op.destructive
                    ? 'bg-red-600 text-white'
                    : 'bg-emerald-600 text-white';

              return (
                <div
                  key={op.opKey}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 overflow-hidden"
                >
                  <div
                    onClick={() => handleToggleOp(op)}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-colors font-mono text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      )}
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${methodBadge}`}>
                        {op.method}
                      </span>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 break-all">
                        {op.path}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate max-w-md">
                        {op.summary !== op.path ? op.summary : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                      {op.destructive ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/35 font-extrabold">
                          <ShieldAlert className="w-3 h-3" />
                          <span>GATED</span>
                        </span>
                      ) : op.readOnly ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>READ-ONLY</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="p-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/90 space-y-3 font-mono text-xs">
                      {op.description && (
                        <p className="text-xs font-sans text-zinc-600 dark:text-zinc-400">
                          {op.description}
                        </p>
                      )}

                      {/* Schema Parameters Table */}
                      {Object.keys(op.schemaProps).length > 0 && (
                        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                          <div className="px-2.5 py-1.5 bg-zinc-100 dark:bg-zinc-900 text-[10px] font-extrabold text-zinc-600 dark:text-zinc-300 uppercase">
                            Advertised inputSchema Parameters
                          </div>
                          <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-[11px]">
                            {Object.entries(op.schemaProps).map(([pName, pDef]) => (
                              <div key={pName} className="px-2.5 py-1.5 flex flex-wrap items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-zinc-900 dark:text-zinc-100">{pName}</span>
                                  {op.requiredProps.has(pName) && (
                                    <span className="px-1 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold">
                                      required
                                    </span>
                                  )}
                                  <span className="text-[10px] text-zinc-500">
                                    ({Array.isArray(pDef?.type) ? pDef.type.join('|') : pDef?.type || 'any'})
                                  </span>
                                </div>
                                <span className="text-[10.5px] font-sans text-zinc-500 max-w-lg text-right">
                                  {pDef?.description || ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Editable Request Body */}
                      {op.exampleBody !== null && (
                        <div className="space-y-1">
                          <div className="text-[10.5px] font-bold text-zinc-500">
                            Request Body (application/json)
                          </div>
                          <textarea
                            rows={6}
                            value={bodyDrafts[op.opKey] ?? JSON.stringify(op.exampleBody, null, 2)}
                            onChange={(e) =>
                              setBodyDrafts((prev) => ({ ...prev, [op.opKey]: e.target.value }))
                            }
                            className="w-full p-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-emerald-300"
                          />
                        </div>
                      )}

                      {/* Try It Out + Copy cURL */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() => handleTryItOut(op)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-55"
                        >
                          {isRunning ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                          <span>{isRunning ? 'Executing Live…' : 'Try It Out (Execute Live)'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const url = op.isBridge
                              ? `${window.location.origin}${op.path}`
                              : op.mcpEndpoint;
                            const body = bodyDrafts[op.opKey] || (op.exampleBody ? JSON.stringify(op.exampleBody) : '');
                            const curlCmd =
                              op.method === 'GET'
                                ? `curl -s "${url}"`
                                : op.isBridge
                                  ? `curl -s -X POST "${url}" -H "Content-Type: application/json" -d '${body}'`
                                  : `curl -s -X POST "${url}" -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "Content-Type: application/json" -H "x-goog-user-project: ${projectId}" -d '${body}'`;
                            onCopy?.(curlCmd, `cURL for ${op.path}`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy cURL</span>
                        </button>
                      </div>

                      {/* Live Response */}
                      {tryRes && (
                        <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
                          <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between text-[10.5px]">
                            <span
                              className={`font-extrabold ${
                                tryRes.status >= 200 && tryRes.status < 300
                                  ? 'text-emerald-400'
                                  : tryRes.status === 409
                                    ? 'text-amber-400'
                                    : 'text-red-400'
                              }`}
                            >
                              LIVE RESPONSE · HTTP {tryRes.status}
                            </span>
                            <span className="text-zinc-400">{tryRes.latencyMs}ms</span>
                          </div>
                          <pre className="p-3 text-[11px] text-emerald-200 overflow-x-auto max-h-72 whitespace-pre-wrap leading-relaxed">
                            {JSON.stringify(tryRes.data, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
