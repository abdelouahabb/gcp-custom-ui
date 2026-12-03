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
  Code2,
  FlaskConical,
  AlertTriangle,
} from 'lucide-react';

function toPascalCase(str) {
  return String(str || 'Mcp')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
}

function toCamelCase(str) {
  const p = toPascalCase(str);
  return p ? p.charAt(0).toLowerCase() + p.slice(1) : 'callTool';
}

function jsonTypeToTs(def) {
  const t = Array.isArray(def?.type) ? def.type[0] : def?.type;
  if (t === 'integer' || t === 'number') return 'number';
  if (t === 'boolean') return 'boolean';
  if (t === 'array') return 'unknown[]';
  if (t === 'object') return 'Record<string, unknown>';
  return 'string';
}

function jsonTypeToPy(def) {
  const t = Array.isArray(def?.type) ? def.type[0] : def?.type;
  if (t === 'integer') return 'int';
  if (t === 'number') return 'float';
  if (t === 'boolean') return 'bool';
  if (t === 'array') return 'list';
  if (t === 'object') return 'dict';
  return 'str';
}

function generateTypedMcpSdk({ lang, serverId, endpointUrl, projectId, mcpOps }) {
  const clsName = `${toPascalCase(serverId)}McpClient`;
  const toolOps = mcpOps.filter((o) => o.mcpJsonRpcMethod === 'tools/call');

  if (lang === 'TYPESCRIPT') {
    const methods = toolOps
      .map((op) => {
        const fnName = toCamelCase(op.mcpToolName);
        const propLines = Object.entries(op.schemaProps || {}).map(([k, v]) => {
          const opt = op.requiredProps?.has(k) ? '' : '?';
          return `    ${k}${opt}: ${jsonTypeToTs(v)};`;
        });
        const argType = propLines.length > 0 ? `{\n${propLines.join('\n')}\n  }` : 'Record<string, unknown>';
        const safetyNote = op.destructive ? ' [DESTRUCTIVE - REQUIRE HUMAN APPROVAL]' : op.readOnly ? ' [READ-ONLY]' : '';
        return `  /** ${op.summary}${safetyNote} */\n  async ${fnName}(args: ${argType} = ${JSON.stringify(op.defaultArgs || {})}) {\n    return this.rpc('tools/call', { name: '${op.mcpToolName}', arguments: args });\n  }`;
      })
      .join('\n\n');

    return `// Auto-compiled from live Google Cloud Remote MCP (${endpointUrl})
// Zero-dependency TypeScript Client (Node 20+ / Edge / Browser)
export class ${clsName} {
  constructor(
    private readonly accessToken: string,
    private readonly projectId: string = '${projectId || 'YOUR_PROJECT_ID'}',
    private readonly endpointUrl: string = '${endpointUrl}'
  ) {}

  private async rpc(method: string, params: Record<string, unknown> = {}) {
    const res = await fetch(this.endpointUrl, {
      method: 'POST',
      headers: {
        Authorization: \`Bearer \${this.accessToken}\`,
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'x-goog-user-project': this.projectId,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method, params }),
    });
    return res.json();
  }

  async initialize() {
    return this.rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: '${serverId}-ts-sdk', version: '1.0.0' } });
  }

  async listTools() {
    return this.rpc('tools/list', {});
  }

${methods}
}`;
  }

  if (lang === 'PYTHON') {
    const methods = toolOps
      .map((op) => {
        const fnName = String(op.mcpToolName || 'call_tool').replace(/[^a-zA-Z0-9_]/g, '_');
        const params = Object.entries(op.schemaProps || {})
          .map(([k, v]) => {
            const pyT = jsonTypeToPy(v);
            const defVal = op.defaultArgs && op.defaultArgs[k] !== undefined ? JSON.stringify(op.defaultArgs[k]) : 'None';
            return `${k}: ${pyT} | None = ${defVal}`;
          })
          .join(', ');
        const payloadBuild = Object.keys(op.schemaProps || {}).length > 0
          ? `args = {k: v for k, v in locals().items() if k != 'self' and v is not None}`
          : `args = {}`;
        const safetyNote = op.destructive ? ' [DESTRUCTIVE]' : op.readOnly ? ' [READ-ONLY]' : '';
        return `    def ${fnName}(self${params ? `, ${params}` : ''}) -> dict:\n        """${op.summary}${safetyNote}"""\n        ${payloadBuild}\n        return self._rpc("tools/call", {"name": "${op.mcpToolName}", "arguments": args})`;
      })
      .join('\n\n');

    return `# Auto-compiled from live Google Cloud Remote MCP (${endpointUrl})
# Requires: pip install requests google-auth
import time, requests
import google.auth
from google.auth.transport.requests import Request

class ${clsName}:
    def __init__(self, project_id: str = "${projectId || 'YOUR_PROJECT_ID'}", endpoint_url: str = "${endpointUrl}"):
        self.project_id = project_id
        self.endpoint_url = endpoint_url
        self.creds, _ = google.auth.default(scopes=["https://www.googleapis.com/auth/cloud-platform"])

    def _rpc(self, method: str, params: dict | None = None) -> dict:
        if not self.creds.valid:
            self.creds.refresh(Request())
        resp = requests.post(
            self.endpoint_url,
            headers={
                "Authorization": f"Bearer {self.creds.token}",
                "Content-Type": "application/json",
                "Accept": "application/json, text/event-stream",
                "x-goog-user-project": self.project_id,
            },
            json={"jsonrpc": "2.0", "id": int(time.time() * 1000), "method": method, "params": params or {}},
            timeout=15,
        )
        return resp.json()

    def initialize(self) -> dict:
        return self._rpc("initialize", {"protocolVersion": "2025-03-26", "capabilities": {}, "clientInfo": {"name": "${serverId}-py-sdk", "version": "1.0.0"}})

    def list_tools(self) -> dict:
        return self._rpc("tools/list", {})

${methods}
`;
  }

  // GO
  const goMethods = toolOps
    .map((op) => {
      const fnName = toPascalCase(op.mcpToolName);
      return `// ${fnName} invokes MCP tool "${op.mcpToolName}"${op.destructive ? ' [DESTRUCTIVE]' : ''}\nfunc (c *${clsName}) ${fnName}(args map[string]any) (map[string]any, error) {\n\treturn c.RPC("tools/call", map[string]any{"name": "${op.mcpToolName}", "arguments": args})\n}`;
    })
    .join('\n\n');

  return `// Auto-compiled from live Google Cloud Remote MCP (${endpointUrl})
package mcpclient

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

type ${clsName} struct {
	AccessToken string
	ProjectID   string
	EndpointURL string
}

func New${clsName}(token string) *${clsName} {
	return &${clsName}{
		AccessToken: token,
		ProjectID:   "${projectId || 'YOUR_PROJECT_ID'}",
		EndpointURL: "${endpointUrl}",
	}
}

func (c *${clsName}) RPC(method string, params map[string]any) (map[string]any, error) {
	body, _ := json.Marshal(map[string]any{"jsonrpc": "2.0", "id": time.Now().UnixMilli(), "method": method, "params": params})
	req, err := http.NewRequest("POST", c.EndpointURL, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", fmt.Sprintf("Bearer %s", c.AccessToken))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json, text/event-stream")
	req.Header.Set("x-goog-user-project", c.ProjectID)
	resp, err := (&http.Client{Timeout: 15 * time.Second}).Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	var out map[string]any
	return out, json.NewDecoder(resp.Body).Decode(&out)
}

${goMethods}
`;
}

function generateGithubActionsYaml({ serverId, projectId, endpointUrl }) {
  return `# Auto-generated CI/CD MCP Contract & Drift Verification Workflow
name: Verify Google Cloud Remote MCP Contract (${serverId})
on: [push, pull_request, workflow_dispatch]
jobs:
  mcp-contract-check:
    runs-on: ubuntu-latest
    permissions:
      id-token: write
      contents: read
    steps:
      - uses: actions/checkout@v4
      - uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: \${{ secrets.GCP_WIF_PROVIDER }}
          service_account: \${{ secrets.GCP_MCP_READONLY_SA }}
      - name: Verify MCP initialize & tools/list Contract
        run: |
          TOKEN=$(gcloud auth print-access-token)
          curl -sf -X POST "${endpointUrl}" \\
            -H "Authorization: Bearer $TOKEN" \\
            -H "Content-Type: application/json" \\
            -H "x-goog-user-project: ${projectId || 'YOUR_PROJECT_ID'}" \\
            -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | jq -e '.result.tools | length > 0'
`;
}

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
  const [viewTab, setViewTab] = useState('MCP_TOOLS'); // 'MCP_TOOLS' | 'BRIDGE_API' | 'SDK_CODEGEN' | 'CI_CONTRACT' | 'RAW_SPEC'
  const [sdkLang, setSdkLang] = useState('TYPESCRIPT'); // 'TYPESCRIPT' | 'PYTHON' | 'GO'
  const [specData, setSpecData] = useState(null);
  const [loadingSpec, setLoadingSpec] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOpKey, setExpandedOpKey] = useState(null);
  const [bodyDrafts, setBodyDrafts] = useState({});
  const [tryResults, setTryResults] = useState({});
  const [runningOpKey, setRunningOpKey] = useState(null);
  const [runningCiSuite, setRunningCiSuite] = useState(false);
  const [ciSuiteReport, setCiSuiteReport] = useState(null);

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

  const handleRunCiContractSuite = async () => {
    if (!projectId) return;
    setRunningCiSuite(true);
    setViewTab('CI_CONTRACT');
    const t0 = Date.now();
    const checks = [];
    try {
      // 1. Live initialize + tools/list contract check
      const discRes = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/mcp/tools-list`,
        { serverId: targetServerId, region },
        { validateStatus: () => true }
      );
      const initOk = Boolean(discRes.data?.initializeWire?.ok);
      checks.push({
        id: 'initialize',
        name: 'MCP Protocol Handshake (initialize)',
        status: initOk ? 'PASS' : 'FAIL',
        httpStatus: discRes.data?.initializeWire?.httpStatus || discRes.status,
        latencyMs: discRes.data?.initializeWire?.latencyMs || 0,
        detail: initOk
          ? `protocolVersion=${discRes.data?.initializeWire?.protocolVersion} · capabilities=${Object.keys(discRes.data?.initializeWire?.capabilities || {}).join(',')}`
          : 'Handshake failed',
      });
      const listOk = Boolean(discRes.data?.ok && (discRes.data?.toolCount || 0) > 0);
      checks.push({
        id: 'tools_list',
        name: 'Schema Advertisement (tools/list)',
        status: listOk ? 'PASS' : 'FAIL',
        httpStatus: discRes.data?.httpStatus || discRes.status,
        latencyMs: discRes.data?.latencyMs || 0,
        detail: listOk
          ? `Advertised ${discRes.data.toolCount} tools with valid JSON inputSchema`
          : 'No tools advertised',
      });

      // 2. Execute up to 3 safe read-only tools live in parallel
      const mcpToolOps = operations.filter((o) => !o.isBridge && o.mcpJsonRpcMethod === 'tools/call');
      const safeSample = mcpToolOps.filter((o) => o.readOnly && !o.destructive).slice(0, 3);
      const destructiveOps = mcpToolOps.filter((o) => o.destructive);

      const safeResults = await Promise.all(
        safeSample.map(async (op) => {
          const callT0 = Date.now();
          const res = await axios.post(
            `/api/project/${encodeURIComponent(projectId)}/mcp/call-tool`,
            {
              serverId: op.mcpServerId || targetServerId,
              endpointUrl: op.mcpEndpoint,
              toolName: op.mcpToolName,
              arguments: op.defaultArgs || {},
              confirmDestructive: false,
            },
            { validateStatus: () => true }
          );
          const hasJsonRpc = res.data?.rawJsonRpc?.jsonrpc === '2.0';
          return {
            id: op.mcpToolName,
            name: `tools/call · ${op.mcpToolName} (Read-Only)`,
            status: res.data?.ok ? 'PASS' : hasJsonRpc ? 'WARN' : 'FAIL',
            httpStatus: res.data?.httpStatus || res.status,
            latencyMs: res.data?.latencyMs || Date.now() - callT0,
            detail: res.data?.ok
              ? 'Valid JSON-RPC 2.0 response returned'
              : res.data?.missingServiceApi
                ? `Service API disabled: ${res.data.missingServiceApi}`
                : 'JSON-RPC notice returned (check args/IAM)',
          };
        })
      );
      checks.push(...safeResults);

      // 3. Record destructive tools as explicitly skipped by CI safety policy
      destructiveOps.slice(0, 4).forEach((op) => {
        checks.push({
          id: `skip-${op.mcpToolName}`,
          name: `tools/call · ${op.mcpToolName} (Destructive)`,
          status: 'SKIPPED',
          httpStatus: 409,
          latencyMs: 0,
          detail: 'Skipped automatically by CI Safety Gate (annotations.destructiveHint=true)',
        });
      });

      const passed = checks.filter((c) => c.status === 'PASS').length;
      const warned = checks.filter((c) => c.status === 'WARN').length;
      const failed = checks.filter((c) => c.status === 'FAIL').length;
      const skipped = checks.filter((c) => c.status === 'SKIPPED').length;

      setCiSuiteReport({
        serverId: targetServerId,
        ranAt: new Date().toISOString(),
        wallTimeMs: Date.now() - t0,
        passed,
        warned,
        failed,
        skipped,
        checks,
      });
      onAfterLiveCall?.();
      notify?.(`CI Contract Suite (${targetServerId}): ${passed} passed, ${skipped} destructive skipped.`);
    } catch (err) {
      notify?.(`CI Contract Suite failed: ${err.message}`);
    } finally {
      setRunningCiSuite(false);
    }
  };

  const openApiUrl = `${window.location.origin}/api/project/${encodeURIComponent(
    projectId || ''
  )}/mcp/openapi.json?serverId=${encodeURIComponent(targetServerId)}`;

  const mcpOps = useMemo(() => operations.filter((o) => !o.isBridge), [operations]);
  const mcpOpsCount = mcpOps.length;
  const bridgeOpsCount = operations.filter((o) => o.isBridge).length;
  const primaryEndpointUrl =
    specData?.servers?.[0]?.url || `https://${targetServerId}.googleapis.com/mcp`;

  const generatedSdkCode = useMemo(
    () =>
      generateTypedMcpSdk({
        lang: sdkLang,
        serverId: targetServerId,
        endpointUrl: primaryEndpointUrl,
        projectId,
        mcpOps,
      }),
    [sdkLang, targetServerId, primaryEndpointUrl, projectId, mcpOps]
  );

  const generatedCiYaml = useMemo(
    () =>
      generateGithubActionsYaml({
        serverId: targetServerId,
        projectId,
        endpointUrl: primaryEndpointUrl,
      }),
    [targetServerId, projectId, primaryEndpointUrl]
  );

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
            MCP-to-OpenAPI 3.1 Contract, Typed SDK Codegen &amp; CI Test Studio
          </h3>
          <p className="text-xs text-zinc-500">
            The Workbench is for humans; this compiles live <code className="font-mono">tools/list</code> into an <strong>OpenAPI 3.1 contract</strong>, <strong>typed TypeScript / Python / Go SDKs</strong>, <strong>Postman v2.1</strong>, and an automated <strong>CI/CD Contract Test Suite</strong>.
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

          <button
            type="button"
            data-feature-id="MCP_SWAGGER_CI_SUITE_BTN"
            disabled={runningCiSuite}
            onClick={handleRunCiContractSuite}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-extrabold cursor-pointer disabled:opacity-55"
          >
            {runningCiSuite ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FlaskConical className="w-3.5 h-3.5" />
            )}
            <span>{runningCiSuite ? 'Running CI Tests…' : 'Run CI Contract Suite'}</span>
          </button>

          {specData && (
            <button
              type="button"
              data-feature-id="MCP_SWAGGER_OPENAPI_DOWNLOAD"
              onClick={() =>
                handleDownloadJson(specData, `cloudpulse-mcp-${targetServerId}-openapi-3.1.json`)
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-xs font-mono font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>openapi.json</span>
            </button>
          )}

          <button
            type="button"
            data-feature-id="MCP_SWAGGER_POSTMAN_DOWNLOAD"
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
              { id: 'MCP_TOOLS', label: `Swagger MCP Tools (${mcpOpsCount})` },
              { id: 'SDK_CODEGEN', label: 'Typed SDK Codegen (TS / Py / Go)' },
              { id: 'CI_CONTRACT', label: `CI Contract Suite${ciSuiteReport ? ` (${ciSuiteReport.passed} pass)` : ''}` },
              { id: 'BRIDGE_API', label: `Bridge REST (${bridgeOpsCount})` },
              { id: 'RAW_SPEC', label: 'Raw OpenAPI 3.1' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-feature-id={tab.id === 'SDK_CODEGEN' ? 'MCP_SWAGGER_SDK_TAB' : undefined}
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

          {(viewTab === 'MCP_TOOLS' || viewTab === 'BRIDGE_API') && (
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
        ) : viewTab === 'SDK_CODEGEN' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-0.5 text-[11px] font-mono font-bold">
                {[
                  { id: 'TYPESCRIPT', label: 'TypeScript (.ts)' },
                  { id: 'PYTHON', label: 'Python (.py)' },
                  { id: 'GO', label: 'Go (.go)' },
                ].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSdkLang(l.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded cursor-pointer transition-colors ${
                      sdkLang === l.id
                        ? 'bg-amber-500 text-zinc-950'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    <span>{l.label}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => onCopy?.(generatedSdkCode, `${sdkLang} MCP Client SDK (${targetServerId})`)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-bold cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy SDK</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ext = sdkLang === 'TYPESCRIPT' ? 'ts' : sdkLang === 'PYTHON' ? 'py' : 'go';
                    const blob = new Blob([generatedSdkCode], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${targetServerId}_mcp_client.${ext}`;
                    a.click();
                    URL.revokeObjectURL(url);
                    notify?.(`Downloaded ${targetServerId}_mcp_client.${ext}`);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-extrabold cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Download .{sdkLang === 'TYPESCRIPT' ? 'ts' : sdkLang === 'PYTHON' ? 'py' : 'go'}</span>
                </button>
              </div>
            </div>
            <pre className="p-3.5 rounded-xl bg-zinc-950 text-sky-200 border border-zinc-800 text-[11px] font-mono overflow-x-auto max-h-[480px] whitespace-pre-wrap leading-relaxed">
              {generatedSdkCode}
            </pre>
          </div>
        ) : viewTab === 'CI_CONTRACT' ? (
          <div className="space-y-3 font-mono text-xs">
            {!ciSuiteReport ? (
              <div className="p-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-center space-y-2.5">
                <p className="text-zinc-600 dark:text-zinc-400">
                  Run a live read-only CI/CD contract verification against <strong>{targetServerId}</strong> (<code className="font-mono">initialize</code> + <code className="font-mono">tools/list</code> + sample safe <code className="font-mono">tools/call</code> checks, auto-skipping destructive tools).
                </p>
                <button
                  type="button"
                  disabled={runningCiSuite}
                  onClick={handleRunCiContractSuite}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-extrabold cursor-pointer disabled:opacity-55"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>Run Live CI Contract Suite Now</span>
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { label: 'Passed', val: ciSuiteReport.passed, tone: 'text-emerald-600 dark:text-emerald-400' },
                    { label: 'Warnings', val: ciSuiteReport.warned, tone: 'text-amber-600 dark:text-amber-400' },
                    { label: 'Failed', val: ciSuiteReport.failed, tone: 'text-red-600 dark:text-red-400' },
                    { label: 'Destructive Skipped', val: ciSuiteReport.skipped, tone: 'text-zinc-500' },
                    { label: 'Total Wall Time', val: `${ciSuiteReport.wallTimeMs}ms`, tone: 'text-blue-600 dark:text-blue-400' },
                  ].map((k) => (
                    <div key={k.label} className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70">
                      <div className="text-[10px] text-zinc-500">{k.label}</div>
                      <div className={`text-sm font-extrabold mt-0.5 ${k.tone}`}>{k.val}</div>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  {ciSuiteReport.checks.map((ck) => (
                    <div
                      key={ck.id}
                      className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {ck.status === 'PASS' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : ck.status === 'SKIPPED' ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        )}
                        <span className="font-extrabold text-zinc-900 dark:text-zinc-100">{ck.name}</span>
                        <span className="text-zinc-500 truncate">{ck.detail}</span>
                      </div>
                      <span className="text-[10px] text-zinc-500 shrink-0">
                        {ck.status} · HTTP {ck.httpStatus} · {ck.latencyMs}ms
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              <div className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[10.5px]">
                <span className="font-extrabold text-zinc-700 dark:text-zinc-300">
                  GitHub Actions CI/CD MCP Contract Check (.github/workflows/mcp-contract.yml)
                </span>
                <button
                  type="button"
                  onClick={() => onCopy?.(generatedCiYaml, 'GitHub Actions MCP Contract YAML')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 font-bold cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy YAML</span>
                </button>
              </div>
              <pre className="p-3 bg-zinc-950 text-emerald-200 text-[10.5px] overflow-x-auto max-h-56 whitespace-pre-wrap leading-relaxed">
                {generatedCiYaml}
              </pre>
            </div>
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
                          data-feature-id="MCP_SWAGGER_TRY_IT_OUT"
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
