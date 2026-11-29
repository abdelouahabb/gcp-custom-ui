import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Sparkles,
  Database,
  Puzzle,
  Activity,
  Users,
  Cloud,
  RefreshCw,
  Play,
  Plus,
  Trash2,
  GitBranch,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  Zap,
  StopCircle,
  Gauge,
  Copy,
  Check,
  ExternalLink,
  HardDrive,
} from "lucide-react";
import MermaidArchitectureDiagram from "./MermaidArchitectureDiagram";

const DBAAS_TABS = [
  { id: "NL2SQL", label: "Gemini 4 NL2SQL & Explain", icon: Sparkles },
  { id: "SCHEMA", label: "Databases & ERD", icon: Database },
  { id: "EXTENSIONS", label: "Extensions", icon: Puzzle },
  { id: "ACTIVITY", label: "Sessions & Perf", icon: Activity },
  { id: "USERS_PITR", label: "Users & Branching", icon: Users },
  { id: "CLOUD_RUN", label: "Cloud Run Wire", icon: Cloud },
];

const NL2SQL_PRESETS = [
  "Create a SaaS customers and orders schema with a foreign key and seed 5 realistic rows",
  "Create a 768-dim vector knowledge_base table with pgvector and insert 3 sample documents",
  "Show all user tables in public schema with estimated row counts and disk size",
  "Show the top 10 most recent rows from my latest table",
];

export default function AlloyDbDbaasWorkbench({
  projectId,
  cluster,
  overview,
  connection, // { host, port, database, user, password, authMode }
  sqlActionsUnlocked,
  currentSql,
  onSetDatabase,
  onLoadSql,
  onRunSql,
  onRefreshOverview,
  onRunAlloyAction,
  busyKey,
}) {
  const [activeTab, setActiveTab] = useState("NL2SQL");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // Live PostgreSQL 18 introspected DBaaS state
  const [databases, setDatabases] = useState([]);
  const [schemaData, setSchemaData] = useState(null);
  const [extensionsData, setExtensionsData] = useState(null);
  const [activityData, setActivityData] = useState(null);
  const [newDbName, setNewDbName] = useState("");
  const [extFilter, setExtFilter] = useState("ALL");

  // NL2SQL & EXPLAIN state
  const [nlPrompt, setNlPrompt] = useState("");
  const [nlModel, setNlModel] = useState("gemini-4-neon");
  const [nlBusy, setNlBusy] = useState(false);
  const [nlResult, setNlResult] = useState(null);
  const [explainBusy, setExplainBusy] = useState(false);
  const [explainResult, setExplainResult] = useState(null);

  // Users & PITR Branching state
  const [newUserMode, setNewUserMode] = useState("ALLOYDB_IAM_USER");
  const [newUserId, setNewUserId] = useState("");
  const [newUserPass, setNewUserPass] = useState("");
  const [branchClusterId, setBranchClusterId] = useState("");
  const [branchTimestamp, setBranchTimestamp] = useState("");
  const [lifecycleBusy, setLifecycleBusy] = useState("");

  // Cloud Run Serverless Wiring state
  const [cloudRunLoading, setCloudRunLoading] = useState(false);
  const [cloudRunServices, setCloudRunServices] = useState([]);
  const [cloudRunApiError, setCloudRunApiError] = useState("");
  const [injectEnvVars, setInjectEnvVars] = useState(true);
  const [wireBusy, setWireBusy] = useState("");
  const [wireReceipt, setWireReceipt] = useState(null);

  const copyText = (id, text) => {
    navigator.clipboard?.writeText(String(text || ""));
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1800);
  };

  const introspect = useCallback(
    async (section = "ALL") => {
      if (!projectId || !sqlActionsUnlocked) return;
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await axios.post(
          `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/introspect`,
          {
            host: connection.host,
            port: Number(connection.port) || 5432,
            database: connection.database || "postgres",
            user: connection.user || "postgres",
            password: connection.password || "",
            authMode: connection.authMode || "PASSWORD",
            sslmode: "require",
            section,
          }
        );
        const d = res.data || {};
        if (d.databases) setDatabases(d.databases);
        if (d.schema) setSchemaData(d.schema);
        if (d.extensions) setExtensionsData(d.extensions);
        if (d.activity) setActivityData(d.activity);
      } catch (e) {
        setErrorMsg(e?.response?.data?.error || e?.message || "DBaaS introspection failed.");
      } finally {
        setLoading(false);
      }
    },
    [projectId, sqlActionsUnlocked, connection.host, connection.port, connection.database, connection.user, connection.password, connection.authMode]
  );

  const fetchCloudRunServices = useCallback(async () => {
    if (!projectId) return;
    setCloudRunLoading(true);
    setCloudRunApiError("");
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/cloudrun-services`
      );
      setCloudRunServices(res.data?.services || []);
      if (res.data?.apiError) setCloudRunApiError(res.data.apiError);
    } catch (e) {
      setCloudRunApiError(e?.response?.data?.error || e?.message || "Failed to list Cloud Run services.");
    } finally {
      setCloudRunLoading(false);
    }
  }, [projectId]);

  // Reset per-cluster DBaaS state whenever the user switches clusters or projects
  useEffect(() => {
    setDatabases([]);
    setSchemaData(null);
    setExtensionsData(null);
    setActivityData(null);
    setNlResult(null);
    setExplainResult(null);
    setWireReceipt(null);
    setErrorMsg("");
    setStatusMsg("");
  }, [cluster?.clusterId, projectId]);

  // Auto-load relevant data when switching tabs
  useEffect(() => {
    if (activeTab === "CLOUD_RUN") {
      fetchCloudRunServices();
    } else if (sqlActionsUnlocked && activeTab === "SCHEMA" && !schemaData) {
      introspect("ALL");
    } else if (sqlActionsUnlocked && activeTab === "EXTENSIONS" && !extensionsData) {
      introspect("EXTENSIONS");
    } else if (sqlActionsUnlocked && activeTab === "ACTIVITY" && !activityData) {
      introspect("ACTIVITY");
    }
  }, [activeTab, sqlActionsUnlocked, schemaData, extensionsData, activityData, introspect, fetchCloudRunServices]);

  const runNl2Sql = async (overridePrompt) => {
    const q = String(overridePrompt ?? nlPrompt).trim();
    if (!q || !projectId) return;
    if (overridePrompt) setNlPrompt(q);
    setNlBusy(true);
    setErrorMsg("");
    setNlResult(null);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/nl2sql`,
        {
          prompt: q,
          model: nlModel,
          schemaSnapshot: schemaData?.tables || null,
          ...(sqlActionsUnlocked
            ? {
                host: connection.host,
                port: Number(connection.port) || 5432,
                database: connection.database || "postgres",
                user: connection.user || "postgres",
                password: connection.password || "",
                authMode: connection.authMode || "PASSWORD",
              }
            : { database: connection.database || "postgres" }),
        }
      );
      setNlResult(res.data);
    } catch (e) {
      setErrorMsg(e?.response?.data?.error || e?.message || "Gemini 4 NL2SQL failed.");
    } finally {
      setNlBusy(false);
    }
  };

  const runExplain = async (analyze = true) => {
    if (!projectId || !sqlActionsUnlocked || !String(currentSql || "").trim()) return;
    setExplainBusy(true);
    setErrorMsg("");
    setExplainResult(null);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/explain`,
        {
          host: connection.host,
          port: Number(connection.port) || 5432,
          database: connection.database || "postgres",
          user: connection.user || "postgres",
          password: connection.password || "",
          authMode: connection.authMode || "PASSWORD",
          sql: currentSql,
          analyze,
        }
      );
      setExplainResult(res.data);
    } catch (e) {
      setErrorMsg(e?.response?.data?.error || e?.message || "EXPLAIN failed.");
    } finally {
      setExplainBusy(false);
    }
  };

  const runDbMutate = async (payload, refreshSection) => {
    if (!projectId || !sqlActionsUnlocked) return;
    setErrorMsg("");
    setStatusMsg("");
    setLifecycleBusy(payload.action + (payload.extensionName || payload.dbName || payload.pid || ""));
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/mutate`,
        {
          host: connection.host,
          port: Number(connection.port) || 5432,
          database: connection.database || "postgres",
          user: connection.user || "postgres",
          password: connection.password || "",
          authMode: connection.authMode || "PASSWORD",
          ...payload,
        }
      );
      setStatusMsg(res.data?.message || "Action completed.");
      if (payload.action === "CREATE_DATABASE") setNewDbName("");
      if (refreshSection) await introspect(refreshSection);
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "DBaaS action failed.");
    } finally {
      setLifecycleBusy("");
    }
  };

  const runLifecycle = async (payload, key) => {
    if (!projectId || !cluster) return;
    setErrorMsg("");
    setStatusMsg("");
    setLifecycleBusy(key);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/lifecycle`,
        {
          region: cluster.location,
          clusterId: cluster.clusterId,
          ...payload,
        }
      );
      setStatusMsg(res.data?.message || "Lifecycle operation dispatched.");
      if (onRefreshOverview) await onRefreshOverview();
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "AlloyDB lifecycle action failed.");
    } finally {
      setLifecycleBusy("");
    }
  };

  const wireCloudRunService = async (svc) => {
    if (!projectId || !cluster || !svc) return;
    setErrorMsg("");
    setStatusMsg("");
    setWireBusy(svc.serviceId);
    setWireReceipt(null);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/wire-cloudrun`,
        {
          serviceName: svc.name,
          clusterId: cluster.clusterId,
          region: cluster.location,
          instanceId: cluster.primaryInstance?.instanceId || `${cluster.clusterId}-primary`,
          publicDnsName: cluster.primaryInstance?.publicDnsName || "",
          database: connection.database || "postgres",
          injectEnvVars,
        }
      );
      setWireReceipt(res.data);
      setStatusMsg(res.data?.message || "Wired Cloud Run service to AlloyDB Express.");
      await Promise.all([fetchCloudRunServices(), onRefreshOverview ? onRefreshOverview() : Promise.resolve()]);
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "Failed to wire Cloud Run service.");
    } finally {
      setWireBusy("");
    }
  };

  const clusterUsers = cluster?.users || [];
  const clusterIamSet = new Set(
    clusterUsers
      .filter((u) => u.userType === "ALLOYDB_IAM_USER")
      .map((u) => String(u.userId || "").toLowerCase())
  );
  const clusterBackups = (overview?.backups || []).filter(
    (b) => !b.clusterName || b.clusterName.endsWith(`/clusters/${cluster?.clusterId}`)
  );

  return (
    <div className="mt-3 pt-3 border-t border-blue-500/25 space-y-3">
      {/* DBaaS Sub-Nav Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {DBAAS_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  setErrorMsg("");
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? "bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/45"
                    : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {(activeTab === "SCHEMA" || activeTab === "EXTENSIONS" || activeTab === "ACTIVITY") && (
          <button
            type="button"
            disabled={!sqlActionsUnlocked || loading}
            onClick={() =>
              introspect(
                activeTab === "SCHEMA" ? "ALL" : activeTab === "EXTENSIONS" ? "EXTENSIONS" : "ACTIVITY"
              )
            }
            className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin text-blue-500" : ""}`} />
            <span>{loading ? "Syncing Live PG 18…" : "Refresh Live"}</span>
          </button>
        )}
      </div>

      {/* Feedback banners */}
      {errorMsg && (
        <div className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[11px] font-mono flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="break-all">{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="px-3 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* TAB 1: GEMINI 4 NL2SQL & EXPLAIN ANALYZE */}
      {activeTab === "NL2SQL" && (
        <div className="space-y-2.5">
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Schema-Aware Gemini 4 NL2SQL Copilot
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
                  DB: {connection.database || "postgres"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={nlModel}
                  onChange={(e) => setNlModel(e.target.value)}
                  className="px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono text-zinc-800 dark:text-zinc-200"
                >
                  <option value="gemini-4-neon">gemini-4-neon (Fast)</option>
                  <option value="gemini-4-argon">gemini-4-argon (Balanced)</option>
                  <option value="gemini-4-carbon">gemini-4-carbon (Deep)</option>
                  <option value="gemini-4-hydrogen">gemini-4-hydrogen (Lite)</option>
                </select>
                <button
                  type="button"
                  disabled={!sqlActionsUnlocked || explainBusy || !String(currentSql || "").trim()}
                  onClick={() => runExplain(true)}
                  title="Safely runs EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) inside BEGIN ... ROLLBACK on the SQL currently in the editor"
                  className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                >
                  <Gauge className={`w-3 h-3 text-blue-500 ${explainBusy ? "animate-spin" : ""}`} />
                  <span>{explainBusy ? "Analyzing…" : "EXPLAIN ANALYZE Current SQL"}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={nlPrompt}
                onChange={(e) => setNlPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !nlBusy && nlPrompt.trim()) runNl2Sql();
                }}
                placeholder="Ask in plain English (e.g. 'Create an orders table with foreign key to customers and seed 5 rows')…"
                className="flex-1 min-w-[260px] px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-zinc-100"
              />
              <button
                type="button"
                disabled={nlBusy || !nlPrompt.trim()}
                onClick={() => runNl2Sql()}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
              >
                {nlBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{nlBusy ? "Generating…" : "Generate SQL"}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {NL2SQL_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={nlBusy}
                  onClick={() => runNl2Sql(p)}
                  className="px-2 py-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/60 text-[10.5px] text-zinc-700 dark:text-zinc-300 cursor-pointer text-left"
                >
                  {p}
                </button>
              ))}
            </div>

            {nlResult && (
              <div className="p-3 rounded-lg border border-emerald-500/35 bg-emerald-500/[0.04] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    {nlResult.explanation || `Generated by ${nlResult.model}`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadSql && onLoadSql(nlResult.sql)}
                      className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer hover:border-blue-500"
                    >
                      Load into Editor
                    </button>
                    <button
                      type="button"
                      disabled={!sqlActionsUnlocked}
                      onClick={() => {
                        if (onLoadSql) onLoadSql(nlResult.sql);
                        if (onRunSql) onRunSql(nlResult.sql);
                      }}
                      className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                    >
                      <Play className="w-3 h-3" />
                      <span>Load & Run Now</span>
                    </button>
                  </div>
                </div>
                <pre className="p-2.5 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                  {nlResult.sql}
                </pre>
              </div>
            )}

            {explainResult && (
              <div className="p-3 rounded-lg border border-blue-500/35 bg-blue-500/[0.04] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-bold text-blue-700 dark:text-blue-300">
                    EXPLAIN (ANALYZE, BUFFERS) — Safe Rolled-Back Execution
                  </span>
                  <span className="text-zinc-500">Top Node: {explainResult.topNodeType || "Plan"}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono">
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Planning</div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {explainResult.planningTimeMs != null ? `${Number(explainResult.planningTimeMs).toFixed(2)} ms` : "—"}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Execution</div>
                    <div className="font-bold text-emerald-600 dark:text-emerald-400">
                      {explainResult.executionTimeMs != null ? `${Number(explainResult.executionTimeMs).toFixed(2)} ms` : "—"}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Total Cost</div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {explainResult.totalCost != null ? Number(explainResult.totalCost).toFixed(2) : "—"}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Actual Rows</div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {explainResult.actualRows != null ? explainResult.actualRows : "—"}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Buffers Hit / Read</div>
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      {explainResult.sharedHitBlocks ?? 0} / {explainResult.sharedReadBlocks ?? 0}
                    </div>
                  </div>
                </div>
                <details className="text-[11px]">
                  <summary className="cursor-pointer font-mono text-blue-600 dark:text-blue-400">
                    Inspect Full Execution Plan JSON
                  </summary>
                  <pre className="mt-1.5 p-2.5 rounded-lg bg-zinc-950 text-zinc-200 font-mono text-[10.5px] max-h-60 overflow-auto">
                    {JSON.stringify(explainResult.rawJson, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-DATABASE SWITCHER, SCHEMA INSPECTOR & LIVE ERD */}
      {activeTab === "SCHEMA" && (
        <div className="space-y-3">
          {!sqlActionsUnlocked ? (
            <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/[0.06] text-xs text-zinc-700 dark:text-zinc-300">
              Complete Step 1 (Auth Proxy or /32 IP) and Step 2 (Password or Registered IAM User) above to browse live databases, tables, indexes, and ERDs.
            </div>
          ) : (
            <>
              {/* Databases Switcher + Creator */}
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Live Databases ({databases.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newDbName}
                      onChange={(e) => setNewDbName(e.target.value)}
                      placeholder="new_app_db"
                      className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-zinc-100 w-36"
                    />
                    <button
                      type="button"
                      disabled={!newDbName.trim() || Boolean(lifecycleBusy)}
                      onClick={() => runDbMutate({ action: "CREATE_DATABASE", dbName: newDbName.trim() }, "DATABASES")}
                      className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-45"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Create DB</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {databases.map((db) => {
                    const isCurrent = db.name === (connection.database || "postgres");
                    return (
                      <div
                        key={db.name}
                        className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                          isCurrent
                            ? "border-amber-500/50 bg-amber-500/[0.08]"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {db.name}
                          </div>
                          <div className="text-[10.5px] font-mono text-zinc-500">
                            {db.size} · {db.activeConnections} conn · {db.owner}
                          </div>
                        </div>
                        {isCurrent ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-200 text-[10px] font-bold shrink-0">
                            Active
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (onSetDatabase) onSetDatabase(db.name);
                              setSchemaData(null);
                              setExtensionsData(null);
                              setActivityData(null);
                            }}
                            className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 text-[10.5px] font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer shrink-0"
                          >
                            Switch
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Schema & Tables Inspector */}
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    User Tables & Columns ({schemaData?.tables?.length || 0})
                  </span>
                  <span className="text-[10.5px] font-mono text-zinc-500">
                    {schemaData?.foreignKeys?.length || 0} foreign key(s) detected
                  </span>
                </div>

                {!schemaData?.tables?.length ? (
                  <div className="text-xs text-zinc-500 py-2">
                    No user tables in <code className="font-mono">{connection.database || "postgres"}</code> yet. Use <strong>Gemini 4 NL2SQL</strong> or <strong>Create & Seed Demo Table</strong> to bootstrap a schema.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                    {schemaData.tables.map((t) => (
                      <div
                        key={`${t.schema}.${t.name}`}
                        className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">
                              {t.schema === "public" ? t.name : `${t.schema}.${t.name}`}
                            </span>
                            <span className="ml-2 text-[10px] font-mono text-zinc-500">
                              ~{t.estRows} rows · {t.totalSize}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onRunSql && onRunSql(`SELECT * FROM "${t.schema}"."${t.name}" LIMIT 50;`)
                            }
                            className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-bold cursor-pointer shrink-0"
                          >
                            Preview 50
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {t.columns.map((col) => (
                            <span
                              key={col.name}
                              className="px-1.5 py-0.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono text-[10px] text-zinc-700 dark:text-zinc-300"
                            >
                              {col.isPk && <strong className="text-amber-600 dark:text-amber-400 mr-1">PK</strong>}
                              {col.isFk && <strong className="text-blue-600 dark:text-blue-400 mr-1">FK</strong>}
                              {col.name}: <span className="text-zinc-500">{col.type}</span>
                            </span>
                          ))}
                        </div>
                        {t.indexes.length > 0 && (
                          <div className="text-[10px] font-mono text-zinc-500 truncate">
                            Indexes: {t.indexes.map((ix) => ix.name).join(", ")}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Collapsed-by-Default Live Mermaid ERD */}
                {schemaData?.erdMermaid && (
                  <MermaidArchitectureDiagram
                    title={`Live Entity-Relationship Diagram (${connection.database || "postgres"})`}
                    code={schemaData.erdMermaid}
                    defaultExpanded={false}
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: POSTGRESQL 18 EXTENSIONS MARKETPLACE */}
      {activeTab === "EXTENSIONS" && (
        <div className="space-y-2.5">
          {!sqlActionsUnlocked ? (
            <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/[0.06] text-xs text-zinc-700 dark:text-zinc-300">
              Complete Step 1 and Step 2 above to inspect and enable PostgreSQL 18 / AlloyDB extensions in 1 click.
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  PostgreSQL 18 Extensions Marketplace ({extensionsData?.installedAll?.length || 0} installed / {extensionsData?.totalAvailable || 0} available)
                </span>
                <div className="flex flex-wrap gap-1">
                  {["ALL", "AI & Vectors", "Observability", "Search", "Core", "Geospatial"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setExtFilter(cat)}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer ${
                        extFilter === cat
                          ? "bg-amber-500/20 text-amber-800 dark:text-amber-200"
                          : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {(extensionsData?.curated || [])
                  .filter((e) => extFilter === "ALL" || e.category === extFilter)
                  .map((ext) => (
                    <div
                      key={ext.name}
                      className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            {ext.name}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                            {ext.category}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug">
                          {ext.summary}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        {ext.installed ? (
                          <span className="text-[10.5px] font-mono font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Installed v{ext.installedVersion}</span>
                          </span>
                        ) : ext.available ? (
                          <span className="text-[10.5px] font-mono text-zinc-500">
                            Available v{ext.defaultVersion}
                          </span>
                        ) : (
                          <span className="text-[10.5px] font-mono text-zinc-400">Not in catalog</span>
                        )}
                        {!ext.installed && ext.available && (
                          <button
                            type="button"
                            disabled={Boolean(lifecycleBusy)}
                            onClick={() =>
                              runDbMutate({ action: "ENABLE_EXTENSION", extensionName: ext.name }, "EXTENSIONS")
                            }
                            className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-bold cursor-pointer disabled:opacity-45"
                          >
                            {lifecycleBusy === `ENABLE_EXTENSION${ext.name}` ? "Enabling…" : "Enable"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: LIVE SESSIONS & PERFORMANCE MONITOR */}
      {activeTab === "ACTIVITY" && (
        <div className="space-y-3">
          {!sqlActionsUnlocked ? (
            <div className="p-3 rounded-lg border border-amber-500/35 bg-amber-500/[0.06] text-xs text-zinc-700 dark:text-zinc-300">
              Complete Step 1 and Step 2 above to monitor live PostgreSQL 18 sessions (`pg_stat_activity`), cache hit ratio, and slow queries (`pg_stat_statements`).
            </div>
          ) : (
            <>
              {activityData?.metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <div className="text-[10px] text-zinc-500">Cache Hit Ratio</div>
                    <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      {activityData.metrics.cacheHitRatio}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <div className="text-[10px] text-zinc-500">Active Backends</div>
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {activityData.metrics.activeBackends}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <div className="text-[10px] text-zinc-500">Database Size</div>
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {activityData.metrics.dbSize}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <div className="text-[10px] text-zinc-500">Commits / Rollbacks</div>
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {activityData.metrics.commits} / {activityData.metrics.rollbacks}
                    </div>
                  </div>
                </div>
              )}

              {/* Active Sessions Table */}
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Live Sessions (`pg_stat_activity` · {activityData?.sessions?.length || 0})
                </span>
                {!activityData?.sessions?.length ? (
                  <div className="text-xs text-zinc-500">No other active client sessions right now.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                          <th className="py-1 pr-2">PID</th>
                          <th className="py-1 pr-2">User / DB</th>
                          <th className="py-1 pr-2">State</th>
                          <th className="py-1 pr-2">Duration</th>
                          <th className="py-1 pr-2">Query</th>
                          <th className="py-1 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activityData.sessions.map((s) => (
                          <tr key={s.pid} className="border-b border-zinc-100 dark:border-zinc-900">
                            <td className="py-1.5 pr-2 font-bold">{s.pid}</td>
                            <td className="py-1.5 pr-2">{s.user}@{s.database}</td>
                            <td className="py-1.5 pr-2">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] ${
                                  s.state === "active"
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                                }`}
                              >
                                {s.state}
                              </span>
                            </td>
                            <td className="py-1.5 pr-2">{s.durationMs} ms</td>
                            <td className="py-1.5 pr-2 max-w-[300px] truncate text-zinc-600 dark:text-zinc-400">
                              {s.query || "—"}
                            </td>
                            <td className="py-1.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => runDbMutate({ action: "CANCEL_BACKEND", pid: s.pid }, "ACTIVITY")}
                                className="px-2 py-0.5 rounded border border-amber-500/40 text-amber-700 dark:text-amber-300 text-[10px] font-bold mr-1 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => runDbMutate({ action: "TERMINATE_BACKEND", pid: s.pid }, "ACTIVITY")}
                                className="px-2 py-0.5 rounded border border-rose-500/40 text-rose-700 dark:text-rose-300 text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <StopCircle className="w-2.5 h-2.5" />
                                <span>Kill</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Top Slow Queries */}
              <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Top Queries (`pg_stat_statements`)
                  </span>
                  {activityData && !activityData.slowQueriesAvailable && (
                    <button
                      type="button"
                      onClick={() =>
                        runDbMutate({ action: "ENABLE_EXTENSION", extensionName: "pg_stat_statements" }, "ACTIVITY")
                      }
                      className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Enable pg_stat_statements
                    </button>
                  )}
                </div>
                {activityData?.slowQueries?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500">
                          <th className="py-1 pr-2">Calls</th>
                          <th className="py-1 pr-2">Mean ms</th>
                          <th className="py-1 pr-2">Total ms</th>
                          <th className="py-1 pr-2">Rows</th>
                          <th className="py-1">Query</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activityData.slowQueries.map((q, idx) => (
                          <tr key={idx} className="border-b border-zinc-100 dark:border-zinc-900">
                            <td className="py-1 pr-2">{q.calls}</td>
                            <td className="py-1 pr-2 font-bold text-amber-700 dark:text-amber-300">{q.meanMs}</td>
                            <td className="py-1 pr-2">{q.totalMs}</td>
                            <td className="py-1 pr-2">{q.rows}</td>
                            <td className="py-1 max-w-[380px] truncate text-zinc-600 dark:text-zinc-400">{q.query}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-xs text-zinc-500">
                    {activityData?.slowQueriesAvailable
                      ? "No statements recorded yet."
                      : "Enable pg_stat_statements above to track slow queries and execution latency."}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 5: USERS & ROLES LIFECYCLE + PITR BRANCHING & BACKUPS */}
      {activeTab === "USERS_PITR" && cluster && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Users Lifecycle */}
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Cluster Users & Roles ({clusterUsers.length})
              </span>
              <span className="text-[10px] font-mono text-zinc-500">{cluster.clusterId}</span>
            </div>

            <div className="space-y-1.5">
              {clusterUsers.map((u) => (
                <div
                  key={u.userId}
                  className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {u.userId}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500">
                      {u.userType === "ALLOYDB_IAM_USER" ? "Zero-Password IAM" : "Built-in Password"} ·{" "}
                      {(u.databaseRoles || []).join(", ") || "alloydbsuperuser"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {u.userType === "ALLOYDB_BUILT_IN" && onRunAlloyAction && (
                      <button
                        type="button"
                        disabled={busyKey === `RSTPW_${cluster.clusterId}`}
                        onClick={() =>
                          onRunAlloyAction(
                            {
                              action: "RESET_POSTGRES_PASSWORD",
                              region: cluster.location,
                              clusterId: cluster.clusterId,
                              userId: u.userId,
                            },
                            `RSTPW_${cluster.clusterId}`
                          )
                        }
                        className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[10.5px] font-semibold text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer hover:border-blue-500"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Reset PW</span>
                      </button>
                    )}
                    {u.userId.toLowerCase() !== "postgres" && (
                      <button
                        type="button"
                        disabled={lifecycleBusy === `DEL_${u.userId}`}
                        onClick={() =>
                          runLifecycle({ action: "DELETE_ALLOYDB_USER", userId: u.userId }, `DEL_${u.userId}`)
                        }
                        className="px-2 py-0.5 rounded border border-rose-500/40 text-rose-700 dark:text-rose-300 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Inline Create User Form */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setNewUserMode("ALLOYDB_IAM_USER")}
                  className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                    newUserMode === "ALLOYDB_IAM_USER"
                      ? "bg-amber-500/20 text-amber-800 dark:text-amber-200"
                      : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  + IAM Principal
                </button>
                <button
                  type="button"
                  onClick={() => setNewUserMode("ALLOYDB_BUILT_IN")}
                  className={`px-2 py-1 rounded font-semibold cursor-pointer ${
                    newUserMode === "ALLOYDB_BUILT_IN"
                      ? "bg-amber-500/20 text-amber-800 dark:text-amber-200"
                      : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  + Built-in User
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {newUserMode === "ALLOYDB_IAM_USER" ? (
                  <select
                    value={newUserId}
                    onChange={(e) => setNewUserId(e.target.value)}
                    className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="">Select Google Account or Service Account…</option>
                    {overview?.activeAccount && (
                      <option value={overview.activeAccount}>[Google Account] {overview.activeAccount}</option>
                    )}
                    {(overview?.serviceAccounts || []).map((sa) => (
                      <option key={sa.email} value={sa.email}>
                        [Service Account] {sa.displayName} ({sa.email})
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <input
                      type="text"
                      value={newUserId}
                      onChange={(e) => setNewUserId(e.target.value)}
                      placeholder="app_writer"
                      className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="password"
                      value={newUserPass}
                      onChange={(e) => setNewUserPass(e.target.value)}
                      placeholder="Initial password"
                      className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-zinc-100"
                    />
                  </>
                )}
                <button
                  type="button"
                  disabled={!newUserId.trim() || (newUserMode === "ALLOYDB_BUILT_IN" && !newUserPass.trim())}
                  onClick={() =>
                    onRunAlloyAction &&
                    onRunAlloyAction(
                      {
                        action: "CREATE_ALLOYDB_USER",
                        region: cluster.location,
                        clusterId: cluster.clusterId,
                        userId: newUserId.trim(),
                        userType: newUserMode,
                        ...(newUserMode === "ALLOYDB_BUILT_IN" ? { password: newUserPass.trim() } : {}),
                      },
                      `CREATE_U_${cluster.clusterId}`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-45"
                >
                  Create User
                </button>
              </div>
            </div>
          </div>

          {/* Instant PITR Branching & Backups */}
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-amber-500" />
                  <span>Instant PITR Database Branching / Clone</span>
                </span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {cluster.continuousBackupEnabled ? `PITR ${cluster.recoveryWindowDays || 14}d window` : "PITR"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={branchClusterId}
                  onChange={(e) => setBranchClusterId(e.target.value)}
                  placeholder={`${cluster.clusterId}-staging`}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-zinc-100"
                />
                <input
                  type="text"
                  value={branchTimestamp}
                  onChange={(e) => setBranchTimestamp(e.target.value)}
                  placeholder="ISO timestamp (blank = 2m ago)"
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-mono text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={lifecycleBusy === "CLONE_PITR"}
                  onClick={() =>
                    runLifecycle(
                      {
                        action: "CLONE_CLUSTER_PITR",
                        targetClusterId: branchClusterId.trim() || `${cluster.clusterId}-branch-${Date.now().toString().slice(-3)}`,
                        pointInTime: branchTimestamp.trim(),
                        network: cluster.network || "",
                      },
                      "CLONE_PITR"
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>{lifecycleBusy === "CLONE_PITR" ? "Branching…" : "Clone Cluster via PITR"}</span>
                </button>
                {onRunAlloyAction && (
                  <button
                    type="button"
                    disabled={busyKey === `BKP_${cluster.clusterId}`}
                    onClick={() =>
                      onRunAlloyAction(
                        {
                          action: "TRIGGER_ON_DEMAND_BACKUP",
                          region: cluster.location,
                          clusterId: cluster.clusterId,
                        },
                        `BKP_${cluster.clusterId}`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-blue-500 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <HardDrive className="w-3.5 h-3.5 text-blue-500" />
                    <span>Take On-Demand Backup</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Backups List */}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
              <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                Cluster Backups ({clusterBackups.length})
              </span>
              {clusterBackups.length === 0 ? (
                <div className="text-[11px] text-zinc-500">No snapshots recorded for this cluster yet.</div>
              ) : (
                clusterBackups.slice(0, 6).map((b) => (
                  <div
                    key={b.backupId}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">{b.backupId}</div>
                      <div className="text-[10px] text-zinc-500">
                        {b.type} · {b.state} · {b.createTime ? new Date(b.createTime).toLocaleString() : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={Boolean(lifecycleBusy)}
                        onClick={() =>
                          runLifecycle(
                            {
                              action: "RESTORE_BACKUP_CLUSTER",
                              backupName: b.name,
                              backupId: b.backupId,
                              targetClusterId: `${cluster.clusterId}-restored-${Date.now().toString().slice(-3)}`,
                            },
                            `RESTORE_${b.backupId}`
                          )
                        }
                        className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold cursor-pointer"
                      >
                        Restore
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(lifecycleBusy)}
                        onClick={() =>
                          runLifecycle(
                            { action: "DELETE_BACKUP", backupName: b.name, backupId: b.backupId },
                            `DELBKP_${b.backupId}`
                          )
                        }
                        className="px-2 py-0.5 rounded border border-rose-500/40 text-rose-700 dark:text-rose-300 text-[10px] font-bold cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CLOUD RUN SERVERLESS WIRING */}
      {activeTab === "CLOUD_RUN" && cluster && (
        <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Wire Serverless Cloud Run Services → AlloyDB Express ({cluster.clusterId})</span>
              </div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                1-Click zero-password IAM wiring: registers the Cloud Run runtime Service Account on this cluster, grants{" "}
                <code className="font-mono">roles/alloydb.client</code>, and injects <code className="font-mono">ALLOYDB_*</code> env vars.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-700 dark:text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={injectEnvVars}
                  onChange={(e) => setInjectEnvVars(e.target.checked)}
                />
                <span>Inject ALLOYDB_* env vars</span>
              </label>
              <button
                type="button"
                disabled={cloudRunLoading}
                onClick={fetchCloudRunServices}
                className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${cloudRunLoading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {cloudRunApiError && (
            <div className="text-[11px] font-mono text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
              {cloudRunApiError}
            </div>
          )}

          {cloudRunLoading ? (
            <div className="text-xs text-zinc-500 py-3">Discovering live Cloud Run v2 services in {projectId}…</div>
          ) : cloudRunServices.length === 0 ? (
            <div className="text-xs text-zinc-500 py-2">
              No Cloud Run services found in project <code className="font-mono">{projectId}</code> yet. Deploy a service to Cloud Run and refresh here to wire it in 1 click.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {cloudRunServices.map((svc) => {
                const saRegistered = clusterIamSet.has(String(svc.alloydbUsername || "").toLowerCase());
                const wiredHere =
                  svc.alloyEnv?.ALLOYDB_CLUSTER === cluster.clusterId ||
                  String(svc.alloyEnv?.ALLOYDB_INSTANCE_URI || "").includes(`/clusters/${cluster.clusterId}/`);
                return (
                  <div
                    key={svc.name}
                    className={`p-3 rounded-lg border space-y-2 ${
                      wiredHere
                        ? "border-emerald-500/40 bg-emerald-500/[0.04]"
                        : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {svc.serviceId}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                            {svc.region}
                          </span>
                        </div>
                        <div className="text-[10.5px] font-mono text-zinc-500 truncate mt-0.5">
                          SA: {svc.serviceAccount || "default"}
                        </div>
                      </div>
                      {svc.uri && (
                        <a
                          href={svc.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10.5px] text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                        >
                          <span>URL</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          saRegistered
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        }`}
                      >
                        {saRegistered ? "IAM User Registered" : "SA Not on Cluster"}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          wiredHere
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                        }`}
                      >
                        {wiredHere ? "Env Vars Wired" : "Env Not Wired"}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={wireBusy === svc.serviceId}
                      onClick={() => wireCloudRunService(svc)}
                      className="w-full px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      {wireBusy === svc.serviceId ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Zap className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {wireBusy === svc.serviceId
                          ? "Wiring Cloud Run → AlloyDB…"
                          : wiredHere
                          ? "Re-Sync IAM & Env Vars"
                          : "Wire to AlloyDB Express (1-Click)"}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {wireReceipt && (
            <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.05] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Serverless Wiring Receipt — {wireReceipt.serviceName?.split("/").pop()}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      "node-snippet",
                      `import { Connector, AuthTypes, IpAddressTypes } from '@google-cloud/alloydb-connector';\nimport pg from 'pg';\n\nconst connector = new Connector();\nconst clientOpts = await connector.getOptions({\n  instanceConnectionName: process.env.ALLOYDB_INSTANCE_URI,\n  ipType: IpAddressTypes.PUBLIC,\n  authType: AuthTypes.IAM,\n});\nexport const pool = new pg.Pool({\n  ...clientOpts,\n  user: process.env.ALLOYDB_IAM_USER,\n  database: process.env.ALLOYDB_DB || 'postgres',\n});`
                    )
                  }
                  className="px-2 py-0.5 rounded border border-emerald-500/40 text-[10.5px] font-mono text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === "node-snippet" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>Copy Node.js IAM Connector</span>
                </button>
              </div>
              <div className="space-y-1 text-[11px] font-mono">
                {(wireReceipt.steps || []).map((st, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        st.status === "OK"
                          ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/20 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {st.status}
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">{st.step}:</span>
                    <span className="text-zinc-600 dark:text-zinc-400 truncate">{st.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
