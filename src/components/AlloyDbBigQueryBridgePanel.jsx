import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Database,
  ArrowRightLeft,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Code2,
  ArrowUpRight,
  Layers,
  Sparkles,
  Play,
} from "lucide-react";

export default function AlloyDbBigQueryBridgePanel({
  projectId,
  mode = "ALLOYDB", // 'ALLOYDB' | 'BIGQUERY'
  cluster = null,
  connection = null, // { host, port, database, user, password, authMode }
  alloydbTables = [], // [{ schema, name }]
  sqlActionsUnlocked = false,
  onRunAlloySql,
  onLoadBigQuerySql,
  onNavigateStudioTab,
}) {
  const [activeTab, setActiveTab] = useState(
    mode === "BIGQUERY" ? "BQ_TO_ALLOYDB" : "ALLOYDB_TO_BQ"
  );
  const [loading, setLoading] = useState(false);
  const [datasets, setDatasets] = useState([]);
  const [bqConnections, setBqConnections] = useState([]);
  const [alloyClusters, setAlloyClusters] = useState([]);
  const [selectedClusterId, setSelectedClusterId] = useState(cluster?.clusterId || "");
  const [apiError, setApiError] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // Tab 1: AlloyDB -> BigQuery state
  const [sourceMode, setSourceMode] = useState("TABLE"); // 'TABLE' | 'SQL'
  const [sourceTable, setSourceTable] = useState("");
  const [customPgSql, setCustomPgSql] = useState(
    "SELECT now() AS synced_at, current_database() AS db, current_user AS usr, version() AS pg_version"
  );
  const [targetDataset, setTargetDataset] = useState("alloydb_analytics");
  const [targetBqTable, setTargetBqTable] = useState("");
  const [bqLocation, setBqLocation] = useState("US");
  const [writeDisposition, setWriteDisposition] = useState("WRITE_TRUNCATE");
  const [a2bBusy, setA2bBusy] = useState(false);
  const [a2bResult, setA2bResult] = useState(null);

  // Tab 2: BigQuery -> AlloyDB state
  const [selectedBqSource, setSelectedBqSource] = useState("");
  const [bqSql, setBqSql] = useState(
    "SELECT CURRENT_TIMESTAMP() AS synced_at, 'bigquery_olap' AS source_engine, 42 AS sample_metric"
  );
  const [targetPgSchema, setTargetPgSchema] = useState("public");
  const [targetPgTable, setTargetPgTable] = useState("bq_synced_metrics");
  const [truncateFirst, setTruncateFirst] = useState(true);
  const [b2aBusy, setB2aBusy] = useState(false);
  const [b2aResult, setB2aResult] = useState(null);

  // Optional direct connection override when opened from BigQuery Studio
  const [manualHost, setManualHost] = useState("127.0.0.1");
  const [manualPort, setManualPort] = useState("5434");
  const [manualDb, setManualDb] = useState("postgres");
  const [manualUser, setManualUser] = useState("");

  const effectiveConn = connection?.host
    ? connection
    : {
        host: manualHost.trim(),
        port: Number(manualPort) || 5434,
        database: manualDb.trim() || "postgres",
        user: manualUser.trim() || "postgres",
        password: "",
        authMode: "IAM_TOKEN",
      };

  const canRunAlloyDb = Boolean(
    (connection?.host && sqlActionsUnlocked) ||
      (!connection?.host && manualHost.trim() && manualUser.trim())
  );

  const activeCluster =
    cluster ||
    alloyClusters.find((c) => c.clusterId === selectedClusterId) ||
    alloyClusters[0] ||
    null;

  const copyText = (id, text) => {
    navigator.clipboard?.writeText(String(text || ""));
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1800);
  };

  const fetchInventory = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setApiError("");
    try {
      const reqs = [
        axios.get(
          `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/bigquery-bridge/inventory`
        ),
      ];
      if (!cluster) {
        reqs.push(axios.get(`/api/project/${encodeURIComponent(projectId)}/alloydb/overview`));
      }
      const [invRes, ovRes] = await Promise.all(reqs);
      const ds = invRes.data?.datasets || [];
      setDatasets(ds);
      setBqConnections(invRes.data?.connections || []);
      if (invRes.data?.apiError) setApiError(invRes.data.apiError);
      if (ds.length > 0 && targetDataset === "alloydb_analytics") {
        setTargetDataset(ds[0].datasetId);
        setBqLocation(ds[0].location || "US");
      }
      if (ovRes?.data?.clusters) {
        setAlloyClusters(ovRes.data.clusters);
        if (!selectedClusterId && ovRes.data.clusters[0]?.clusterId) {
          setSelectedClusterId(ovRes.data.clusters[0].clusterId);
        }
        if (!manualUser && ovRes.data.activeAccount) {
          setManualUser(ovRes.data.activeAccount);
        }
      }
    } catch (e) {
      setApiError(e?.response?.data?.error || e?.message || "Failed to inspect BigQuery inventory.");
    } finally {
      setLoading(false);
    }
  }, [projectId, cluster]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    if (alloydbTables.length > 0 && !sourceTable) {
      const first = alloydbTables[0];
      const fq = `${first.schema || "public"}.${first.name}`;
      setSourceTable(fq);
      if (!targetBqTable) setTargetBqTable(first.name.replace(/[^a-zA-Z0-9_]/g, "_"));
    } else if (alloydbTables.length === 0 && !targetBqTable) {
      setTargetBqTable("alloydb_snapshot");
    }
  }, [alloydbTables, sourceTable, targetBqTable]);

  const handleAlloyDbToBq = async () => {
    if (!projectId) return;
    setErrorMsg("");
    setA2bResult(null);
    setA2bBusy(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/bigquery-bridge/alloydb-to-bq`,
        {
          connection: effectiveConn,
          sourceTable: sourceMode === "TABLE" ? sourceTable : "",
          customSql: sourceMode === "SQL" ? customPgSql : "",
          targetDataset: targetDataset.trim(),
          targetTable: targetBqTable.trim(),
          location: bqLocation,
          writeDisposition,
          maxRows: 5000,
        }
      );
      setA2bResult(res.data);
      fetchInventory();
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "AlloyDB → BigQuery sync failed.");
    } finally {
      setA2bBusy(false);
    }
  };

  const handleBqToAlloyDb = async () => {
    if (!projectId) return;
    setErrorMsg("");
    setB2aResult(null);
    setB2aBusy(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/bigquery-bridge/bq-to-alloydb`,
        {
          connection: effectiveConn,
          bqSql,
          targetSchema: targetPgSchema.trim() || "public",
          targetTable: targetPgTable.trim(),
          truncateFirst,
          maxRows: 1000,
        }
      );
      setB2aResult(res.data);
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "BigQuery → AlloyDB sync failed.");
    } finally {
      setB2aBusy(false);
    }
  };

  const allBqTables = datasets.flatMap((d) =>
    (d.tables || []).map((t) => ({
      fq: `${projectId}.${d.datasetId}.${t.tableId}`,
      datasetId: d.datasetId,
      tableId: t.tableId,
      location: d.location,
    }))
  );

  const sampleConnRef =
    bqConnections[0]?.name ||
    `projects/${projectId}/locations/${activeCluster?.location || "us-west1"}/connections/alloydb_fed_conn`;
  const federatedSqlSnippet = `-- BigQuery Federated Query (EXTERNAL_QUERY) joining AlloyDB + BigQuery
SELECT
  pg_live.*
FROM
  EXTERNAL_QUERY(
    '${sampleConnRef}',
    '''
    SELECT current_database() AS db, current_user AS usr, now() AS db_time
    '''
  ) AS pg_live
LIMIT 100;`;

  return (
    <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-3.5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <ArrowRightLeft className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            BigQuery ↔ AlloyDB Express SQL Bridge
          </span>
          {activeCluster && (
            <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[10.5px] text-zinc-700 dark:text-zinc-300">
              {activeCluster.clusterId} · {activeCluster.location}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
            Live OLTP ↔ OLAP Sync
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === "ALLOYDB" && onNavigateStudioTab && (
            <button
              type="button"
              onClick={() => onNavigateStudioTab("BIGQUERY_STUDIO")}
              className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Database className="w-3 h-3 text-amber-500" />
              <span>BigQuery Studio</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
          {mode === "BIGQUERY" && onNavigateStudioTab && (
            <button
              type="button"
              onClick={() => onNavigateStudioTab("ALLOYDB_STUDIO")}
              className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Database className="w-3 h-3 text-amber-500" />
              <span>AlloyDB Studio</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={fetchInventory}
            className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* When opened from BigQuery Studio without an active AlloyDB session, show compact connection bar */}
      {mode === "BIGQUERY" && !connection?.host && (
        <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-zinc-700 dark:text-zinc-300">
              AlloyDB Express Connection (Auth Proxy on 127.0.0.1:5434 or Public DNS)
            </span>
            {alloyClusters.length > 0 && (
              <select
                value={activeCluster?.clusterId || ""}
                onChange={(e) => setSelectedClusterId(e.target.value)}
                className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-[11px]"
              >
                {alloyClusters.map((c) => (
                  <option key={c.clusterId} value={c.clusterId}>
                    {c.clusterId} ({c.location} · {c.databaseVersion})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <input
              type="text"
              value={manualHost}
              onChange={(e) => setManualHost(e.target.value)}
              placeholder="127.0.0.1"
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono"
            />
            <input
              type="text"
              value={manualPort}
              onChange={(e) => setManualPort(e.target.value)}
              placeholder="5434"
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono"
            />
            <input
              type="text"
              value={manualDb}
              onChange={(e) => setManualDb(e.target.value)}
              placeholder="postgres"
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono"
            />
            <input
              type="text"
              value={manualUser}
              onChange={(e) => setManualUser(e.target.value)}
              placeholder="IAM user email"
              className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono"
            />
          </div>
        </div>
      )}

      {/* Guided 3-Tab Switcher (Warm-Amber active) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveTab("ALLOYDB_TO_BQ")}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "ALLOYDB_TO_BQ"
                ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>AlloyDB → BigQuery</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("BQ_TO_ALLOYDB")}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "BQ_TO_ALLOYDB"
                ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>BigQuery → AlloyDB</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("FEDERATED")}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "FEDERATED"
                ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Federated SQL ({bqConnections.length})</span>
          </button>
        </div>

        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
          {activeTab === "ALLOYDB_TO_BQ"
            ? "Stream live PG 18 rows into a BigQuery table for analytics & Gemini 4 AI."
            : activeTab === "BQ_TO_ALLOYDB"
            ? "Push BigQuery analytics/AI outputs into AlloyDB Express for 55ms Cloud Run serving."
            : "Live BigQuery external connections & EXTERNAL_QUERY JOIN templates."}
        </span>
      </div>

      {apiError && (
        <div className="px-3 py-2 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-mono">
          {apiError}
        </div>
      )}
      {errorMsg && (
        <div className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[11px] font-mono flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="break-all">{errorMsg}</span>
        </div>
      )}

      {/* TAB 1: ALLOYDB -> BIGQUERY */}
      {activeTab === "ALLOYDB_TO_BQ" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-zinc-300 dark:border-zinc-700 p-0.5 text-[11px] bg-white dark:bg-zinc-950">
                <button
                  type="button"
                  onClick={() => setSourceMode("TABLE")}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    sourceMode === "TABLE"
                      ? "bg-amber-500/20 text-amber-900 dark:text-amber-200"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  AlloyDB Table
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode("SQL")}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    sourceMode === "SQL"
                      ? "bg-amber-500/20 text-amber-900 dark:text-amber-200"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  Custom PG 18 SELECT
                </button>
              </div>
              <span className="text-[10.5px] font-mono text-zinc-500">
                NDJSON Stream → BigQuery Load Job (autodetect)
              </span>
            </div>

            {sourceMode === "TABLE" ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                    1. Source AlloyDB Table
                  </label>
                  {alloydbTables.length > 0 ? (
                    <select
                      value={sourceTable}
                      onChange={(e) => {
                        setSourceTable(e.target.value);
                        const tblName = e.target.value.split(".").pop() || "alloydb_table";
                        setTargetBqTable(tblName.replace(/[^a-zA-Z0-9_]/g, "_"));
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                    >
                      {alloydbTables.map((t) => {
                        const fq = `${t.schema || "public"}.${t.name}`;
                        return (
                          <option key={fq} value={fq}>
                            {fq}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={sourceTable}
                      onChange={(e) => setSourceTable(e.target.value)}
                      placeholder="public.cloudpulse_events"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                    2. Target BigQuery Dataset
                  </label>
                  <input
                    type="text"
                    list="cp-bq-datasets-list"
                    value={targetDataset}
                    onChange={(e) => setTargetDataset(e.target.value)}
                    placeholder="alloydb_analytics"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                  />
                  <datalist id="cp-bq-datasets-list">
                    {datasets.map((d) => (
                      <option key={d.datasetId} value={d.datasetId} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                    3. Target BigQuery Table
                  </label>
                  <input
                    type="text"
                    value={targetBqTable}
                    onChange={(e) => setTargetBqTable(e.target.value)}
                    placeholder="alloydb_snapshot"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <textarea
                  rows={3}
                  value={customPgSql}
                  onChange={(e) => setCustomPgSql(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-emerald-300 font-mono text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                      Target BigQuery Dataset
                    </label>
                    <input
                      type="text"
                      list="cp-bq-datasets-list-sql"
                      value={targetDataset}
                      onChange={(e) => setTargetDataset(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                    />
                    <datalist id="cp-bq-datasets-list-sql">
                      {datasets.map((d) => (
                        <option key={d.datasetId} value={d.datasetId} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                      Target BigQuery Table
                    </label>
                    <input
                      type="text"
                      value={targetBqTable}
                      onChange={(e) => setTargetBqTable(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <select
                  value={writeDisposition}
                  onChange={(e) => setWriteDisposition(e.target.value)}
                  className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-[11px]"
                >
                  <option value="WRITE_TRUNCATE">Overwrite Table (WRITE_TRUNCATE)</option>
                  <option value="WRITE_APPEND">Append Rows (WRITE_APPEND)</option>
                </select>
                <select
                  value={bqLocation}
                  onChange={(e) => setBqLocation(e.target.value)}
                  className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-[11px]"
                >
                  <option value="US">BigQuery Location: US</option>
                  <option value="EU">BigQuery Location: EU</option>
                  <option value="us-west1">us-west1</option>
                  <option value="us-central1">us-central1</option>
                  <option value="europe-west1">europe-west1</option>
                </select>
              </div>
              <button
                type="button"
                disabled={a2bBusy || !canRunAlloyDb || !targetDataset.trim() || !targetBqTable.trim()}
                onClick={handleAlloyDbToBq}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm"
              >
                {a2bBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
                <span>{a2bBusy ? "Loading into BigQuery…" : "Sync AlloyDB → BigQuery"}</span>
              </button>
            </div>
          </div>

          {a2bResult && (
            <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{a2bResult.message}</span>
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  Job: {a2bResult.jobId} · Location: {a2bResult.location} · {a2bResult.durationMs} ms
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText("a2b-sql", a2bResult.previewSql)}
                  className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === "a2b-sql" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>Copy BQ SQL</span>
                </button>
                {onLoadBigQuerySql ? (
                  <button
                    type="button"
                    onClick={() => onLoadBigQuerySql(a2bResult.previewSql)}
                    className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Query in BigQuery Editor</span>
                  </button>
                ) : (
                  onNavigateStudioTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateStudioTab("BIGQUERY_STUDIO")}
                      className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Open BigQuery Studio →</span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BIGQUERY -> ALLOYDB */}
      {activeTab === "BQ_TO_ALLOYDB" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[10.5px] font-bold uppercase tracking-wide text-zinc-500">
                1. Pick BigQuery Table or Write GoogleSQL
              </label>
              {allBqTables.length > 0 && (
                <select
                  value={selectedBqSource}
                  onChange={(e) => {
                    setSelectedBqSource(e.target.value);
                    if (e.target.value) {
                      setBqSql(`SELECT * FROM \`${e.target.value}\` LIMIT 500`);
                      const tbl = e.target.value.split(".").pop() || "bq_synced";
                      setTargetPgTable(tbl.replace(/[^a-zA-Z0-9_]/g, "_").toLowerCase());
                    }
                  }}
                  className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-[11px] font-mono max-w-xs"
                >
                  <option value="">Quick-fill from live BigQuery table…</option>
                  {allBqTables.map((t) => (
                    <option key={t.fq} value={t.fq}>
                      {t.datasetId}.{t.tableId} ({t.location})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <textarea
              rows={3}
              value={bqSql}
              onChange={(e) => setBqSql(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-emerald-300 font-mono text-xs"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                  2. Target AlloyDB Schema
                </label>
                <input
                  type="text"
                  value={targetPgSchema}
                  onChange={(e) => setTargetPgSchema(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                  3. Target AlloyDB Table
                </label>
                <input
                  type="text"
                  value={targetPgTable}
                  onChange={(e) => setTargetPgTable(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={truncateFirst}
                    onChange={(e) => setTruncateFirst(e.target.checked)}
                  />
                  <span>Replace existing rows</span>
                </label>
                <button
                  type="button"
                  disabled={b2aBusy || !canRunAlloyDb || !bqSql.trim() || !targetPgTable.trim()}
                  onClick={handleBqToAlloyDb}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm shrink-0"
                >
                  {b2aBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowLeft className="w-3.5 h-3.5" />}
                  <span>{b2aBusy ? "Syncing…" : "Load into AlloyDB"}</span>
                </button>
              </div>
            </div>
          </div>

          {b2aResult && (
            <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{b2aResult.message}</span>
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  Auto-mapped {(b2aResult.columns || []).length} PG 18 columns · {b2aResult.durationMs} ms
                </div>
              </div>
              {onRunAlloySql && (
                <button
                  type="button"
                  onClick={() => onRunAlloySql(b2aResult.previewSql)}
                  className="px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Query in AlloyDB SQL Editor</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FEDERATED SQL (EXTERNAL_QUERY) */}
      {activeTab === "FEDERATED" && (
        <div className="space-y-3">
          <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 space-y-2 text-[11.5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-500" />
                <span>Live BigQuery External Connections ({bqConnections.length})</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyText("fed-sql", federatedSqlSnippet)}
                  className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedId === "fed-sql" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId === "fed-sql" ? "Copied" : "Copy SQL"}</span>
                </button>
                {onLoadBigQuerySql && (
                  <button
                    type="button"
                    onClick={() => onLoadBigQuerySql(federatedSqlSnippet)}
                    className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Load in BigQuery Editor</span>
                  </button>
                )}
              </div>
            </div>
            {bqConnections.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 font-mono text-[10.5px]">
                {bqConnections.map((c) => (
                  <span
                    key={c.name}
                    className="px-2 py-0.5 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
                  >
                    {c.location}.{c.connectionId} ({c.type})
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500">
                No external connections discovered in {projectId}. Note: For <strong>AlloyDB Express</strong> (no VPC peering), use the live <strong>AlloyDB → BigQuery</strong> and <strong>BigQuery → AlloyDB</strong> tabs above. For AlloyDB Enterprise with VPC, create an AlloyDB BigQuery connection and run <code className="font-mono">EXTERNAL_QUERY</code> below.
              </p>
            )}
            <pre className="p-3 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
              {federatedSqlSnippet}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
