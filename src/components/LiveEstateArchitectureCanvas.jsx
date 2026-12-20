import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import EChartWrapper from './ui/EChartWrapper';
import {
  Copy,
  Download,
  HelpCircle,
  Network,
  RefreshCw,
  Search,
  ShieldAlert,
  Terminal,
} from 'lucide-react';

const CATEGORY_META = [
  { id: 0, name: 'Project Root', color: '#f59e0b' },
  { id: 1, name: 'Identity (IAM)', color: '#ef4444' },
  { id: 2, name: 'Compute & Network', color: '#3b82f6' },
  { id: 3, name: 'Data & Storage', color: '#10b981' },
  { id: 4, name: 'Enabled APIs', color: '#a855f7' },
];

function downloadText(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function LiveEstateArchitectureCanvas({
  projectId,
  onRunInShell,
  onNavigateTab,
  onShowToast,
  onShowError,
}) {
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [showGuide, setShowGuide] = useState(false);

  const loadCanvas = useCallback(async () => {
    if (!projectId) return;
    setBusy(true);
    try {
      const { data: resp } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/innovation/estate-canvas`
      );
      setData(resp);
      setSelectedNode(resp?.nodes?.[0] || null);
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'Failed to load live estate canvas.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  }, [projectId, onShowError]);

  useEffect(() => {
    setSelectedNode(null);
    setSearch('');
    setCategoryFilter('ALL');
    loadCanvas();
  }, [loadCanvas]);

  const filteredGraph = useMemo(() => {
    if (!data?.nodes) return { nodes: [], links: [] };
    const q = search.trim().toLowerCase();
    const visibleNodes = data.nodes.filter((n) => {
      if (n.category === 0) return true;
      if (categoryFilter !== 'ALL' && String(n.category) !== String(categoryFilter)) return false;
      if (q) {
        return (
          String(n.name || '').toLowerCase().includes(q) ||
          String(n.fullName || '').toLowerCase().includes(q) ||
          String(n.type || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
    const idSet = new Set(visibleNodes.map((n) => n.id));
    const visibleLinks = (data.links || []).filter((l) => idSet.has(l.source) && idSet.has(l.target));
    return { nodes: visibleNodes, links: visibleLinks };
  }, [data, categoryFilter, search]);

  const chartOption = useMemo(() => {
    if (!filteredGraph.nodes.length) return null;
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        formatter: (p) => {
          if (p.dataType === 'node') {
            return `<strong>${p.data.type}</strong><br/>${p.data.fullName || p.data.name}<br/><em>Click to inspect live config & Terraform</em>`;
          }
          return '';
        },
      },
      legend: {
        data: CATEGORY_META.map((c) => c.name),
        textStyle: { color: '#94a3b8', fontSize: 10 },
        top: 0,
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          label: { show: true, position: 'bottom', color: '#64748b', fontSize: 10 },
          force: { repulsion: 260, edgeLength: 100 },
          categories: CATEGORY_META.map((c) => ({ name: c.name, itemStyle: { color: c.color } })),
          data: filteredGraph.nodes,
          links: filteredGraph.links,
          lineStyle: { color: 'source', curveness: 0.16, width: 1.8, opacity: 0.7 },
        },
      ],
    };
  }, [filteredGraph]);

  const onChartEvents = useMemo(
    () => ({
      click: (params) => {
        if (params?.dataType === 'node' && params?.data) {
          setSelectedNode(params.data);
        }
      },
    }),
    []
  );

  const selectedNeighbors = useMemo(() => {
    if (!selectedNode || !data?.nodes || !data?.links) return [];
    const nodeById = new Map(data.nodes.map((n) => [n.id, n]));
    const neighbors = [];
    for (const l of data.links) {
      if (l.source === selectedNode.id && nodeById.has(l.target)) {
        neighbors.push({ dir: '→', node: nodeById.get(l.target) });
      } else if (l.target === selectedNode.id && nodeById.has(l.source)) {
        neighbors.push({ dir: '←', node: nodeById.get(l.source) });
      }
    }
    return neighbors.slice(0, 8);
  }, [selectedNode, data]);

  const exportAllTerraform = () => {
    const blocks = filteredGraph.nodes
      .map((n) => n.terraformHcl)
      .filter(Boolean);
    if (!blocks.length) return;
    const header = [
      `# CloudPulse Live Estate Architecture Blueprint (main.tf)`,
      `# Project: ${projectId} | Exported Nodes: ${blocks.length} | Post-HCSEC-2026-64 Exact-Pinned`,
      `terraform {`,
      `  required_version = "= 1.10.5"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "= 6.14.0"`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `provider "google" {`,
      `  project = "${projectId}"`,
      `}`,
      ``,
    ].join('\n');
    downloadText(`${projectId}-estate-canvas.tf`, `${header}${blocks.join('\n\n')}\n`, 'text/plain');
    if (typeof onShowToast === 'function') {
      onShowToast(`Exported ${blocks.length} live resources to ${projectId}-estate-canvas.tf`);
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Network className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Interactive Live Estate Topology &amp; Click-to-Inspect Architecture Canvas
          </h3>
          <button
            type="button"
            data-feature-id="INNOV_CANVAS_TOGGLE_GUIDE"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {filteredGraph.nodes.length > 0 && (
            <button
              type="button"
              onClick={exportAllTerraform}
              data-feature-id="INNOV_CANVAS_EXPORT_ALL_TF"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-500" />
              <span>Export All .tf ({filteredGraph.nodes.length})</span>
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={loadCanvas}
            data-feature-id="INNOV_CANVAS_REFRESH_BTN"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>{busy ? 'Mapping Estate...' : 'Refresh Live Canvas'}</span>
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            What is the Live Estate Canvas? A clickable, interactive map of your entire live GCP project.
          </div>
          <p className="leading-relaxed">
            Built deterministically from 9 live Google Cloud REST APIs (IAM, VMs, Cloud Run, Firewalls, GCS, BigQuery, Cloud SQL, Service Accounts, and Enabled APIs). Drag, zoom, filter by domain, and click <strong>any node</strong> to inspect its real live configuration, export its Terraform HCL block, run a live <code className="font-mono">gcloud</code> inspect in Shell, or jump directly to Blast-Radius simulation.
          </p>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
              categoryFilter === 'ALL'
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            All ({data?.nodeCount || 0})
          </button>
          {CATEGORY_META.slice(1).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryFilter(String(c.id))}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold cursor-pointer ${
                categoryFilter === String(c.id)
                  ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find node on canvas..."
            className="pl-8 pr-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-xs w-48"
          />
        </div>
      </div>

      {/* Main Canvas + Click-to-Inspect Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <span className="font-bold text-zinc-700 dark:text-zinc-300">
              Live Project Estate ({filteredGraph.nodes.length} nodes · {filteredGraph.links.length} links)
            </span>
            <span className="px-2 py-0.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold">
              Source: 9 Live GCP Control-Plane APIs · Click Any Node to Inspect
            </span>
          </div>
          {chartOption ? (
            <EChartWrapper option={chartOption} onEvents={onChartEvents} style={{ height: 390 }} />
          ) : (
            <div className="h-[390px] flex items-center justify-center text-xs text-zinc-500">
              {busy ? 'Mapping live GCP estate...' : 'Click Refresh Live Canvas to map project resources.'}
            </div>
          )}
          {filteredGraph.nodes.length > 0 && (
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="text-[10px] font-bold text-zinc-500">
                Quick-Pick Live Node ({filteredGraph.nodes.length})
              </div>
              <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                {filteredGraph.nodes.map((n) => {
                  const active = selectedNode?.id === n.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSelectedNode(n)}
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
                          : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-amber-500/40'
                      }`}
                    >
                      {n.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Live Node Inspector Drawer */}
        <div className="lg:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-3.5 space-y-3 text-xs flex flex-col justify-between">
          {selectedNode ? (
            <>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                    {selectedNode.type}
                  </span>
                  {typeof onNavigateTab === 'function' && (
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          sessionStorage.setItem(
                            'cloudpulse_blast_handoff_target',
                            String(selectedNode.fullName || selectedNode.name || '')
                          );
                        } catch {
                          // ignore storage errors
                        }
                        onNavigateTab('SRE_WAR_ROOM', 'WHAT_IF_BLAST_RADIUS', null, {
                          skipConfirm: true,
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      <ShieldAlert className="w-3 h-3" />
                      <span>Blast-Radius →</span>
                    </button>
                  )}
                </div>

                <div>
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 break-all">
                    {selectedNode.fullName || selectedNode.name}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold text-zinc-500 mb-1">Live Metadata</div>
                  <pre className="p-2 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10px] overflow-x-auto max-h-32">
                    {JSON.stringify(selectedNode.metadata || {}, null, 2)}
                  </pre>
                </div>

                {selectedNeighbors.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold text-zinc-500 mb-1">
                      Connected Dependencies ({selectedNeighbors.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedNeighbors.map((nb, idx) => (
                        <button
                          key={`${nb.node.id}-${idx}`}
                          type="button"
                          onClick={() => setSelectedNode(nb.node)}
                          className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:border-amber-500/50 text-[10px] font-semibold cursor-pointer"
                        >
                          {nb.dir} {nb.node.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedNode.terraformHcl && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold text-zinc-500">Synthesized Terraform HCL</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => copyText(selectedNode.terraformHcl, 'Terraform HCL')}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[9.5px] font-bold cursor-pointer"
                        >
                          <Copy className="w-2.5 h-2.5" />
                          <span>Copy</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadText(
                              `${selectedNode.name || 'resource'}.tf`,
                              selectedNode.terraformHcl,
                              'text/plain'
                            )
                          }
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[9.5px] font-bold cursor-pointer"
                        >
                          <Download className="w-2.5 h-2.5" />
                          <span>.tf</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-2 rounded-lg bg-zinc-950 text-amber-200 font-mono text-[10px] overflow-x-auto max-h-32">
                      {selectedNode.terraformHcl}
                    </pre>
                  </div>
                )}
              </div>

              {selectedNode.inspectCli && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                  <div className="text-[10px] font-bold text-zinc-500">Live Read-Only Inspect CLI</div>
                  <code className="font-mono text-[10px] text-zinc-800 dark:text-zinc-200 break-all block">
                    {selectedNode.inspectCli}
                  </code>
                  <div className="flex items-center gap-1.5">
                    {typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(selectedNode.inspectCli)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        <span>Inspect Live in Shell</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyText(selectedNode.inspectCli, 'inspect CLI')}
                      className="px-2.5 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-zinc-500">Click any node on the canvas to inspect it.</div>
          )}
        </div>
      </div>
    </div>
  );
}
