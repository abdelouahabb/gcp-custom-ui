import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import {
  Cloud,
  Database,
  Zap,
  RefreshCw,
  Rocket,
  Activity,
  FileText,
  Unlink,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Code2,
  ArrowUpRight,
  ShieldCheck,
  Server,
  Terminal,
} from "lucide-react";

const CLOUD_RUN_REGIONS = [
  { id: "us-central1", label: "us-central1 (Iowa)" },
  { id: "us-east1", label: "us-east1 (South Carolina)" },
  { id: "us-east4", label: "us-east4 (N. Virginia)" },
  { id: "us-west1", label: "us-west1 (Oregon)" },
  { id: "us-west2", label: "us-west2 (Los Angeles)" },
  { id: "europe-west1", label: "europe-west1 (Belgium)" },
  { id: "europe-west4", label: "europe-west4 (Netherlands)" },
  { id: "europe-west9", label: "europe-west9 (Paris)" },
  { id: "europe-north1", label: "europe-north1 (Finland)" },
  { id: "asia-northeast1", label: "asia-northeast1 (Tokyo)" },
  { id: "asia-southeast1", label: "asia-southeast1 (Singapore)" },
  { id: "australia-southeast1", label: "australia-southeast1 (Sydney)" },
];

const RUNTIME_OPTIONS = [
  {
    id: "PYTHON_315_FASTAPI",
    title: "Python 3.15",
    stack: "FastAPI + SQLAlchemy",
    badge: "Latest",
    snippetKey: "PYTHON",
  },
  {
    id: "PYTHON_314_FASTAPI",
    title: "Python 3.14",
    stack: "FastAPI + SQLAlchemy",
    badge: "Stable",
    snippetKey: "PYTHON",
  },
  {
    id: "NODE_24",
    title: "Node.js 24 LTS",
    stack: "Express + pg",
    badge: "LTS",
    snippetKey: "NODE",
  },
  {
    id: "GO_125",
    title: "Go 1.25",
    stack: "alloydbconn + pgx/v5",
    badge: "Fast",
    snippetKey: "GO",
  },
];

export default function AlloyDbCloudRunBridgePanel({
  projectId,
  mode = "ALLOYDB", // 'ALLOYDB' | 'CLOUD_RUN'
  cluster: propCluster = null,
  overview: propOverview = null,
  database = "postgres",
  onRefreshOverview,
  onNavigateStudioTab,
}) {
  const [localOverview, setLocalOverview] = useState(null);
  const [selectedClusterId, setSelectedClusterId] = useState(propCluster?.clusterId || "");
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Guided 3-tab workspace: 'DEPLOY' | 'SERVICES' | 'CODE'
  const [activeTab, setActiveTab] = useState("DEPLOY");
  const hasAutoPickedTabRef = useRef(false);

  // Wiring & Starter Deploy controls
  const [injectEnvVars, setInjectEnvVars] = useState(true);
  const [wireBusy, setWireBusy] = useState("");
  const [unwireBusy, setUnwireBusy] = useState("");
  const [wireReceipt, setWireReceipt] = useState(null);

  const [deployServiceId, setDeployServiceId] = useState("");
  const [deployRegion, setDeployRegion] = useState(propCluster?.location || "");
  const [deployRuntime, setDeployRuntime] = useState("PYTHON_315_FASTAPI");
  const [deployAllowUnauth, setDeployAllowUnauth] = useState(true);
  const [deployBusy, setDeployBusy] = useState(false);
  const [deployJob, setDeployJob] = useState(null);
  const [deployClockMs, setDeployClockMs] = useState(Date.now());
  const [showDeployLogs, setShowDeployLogs] = useState(true);

  // On-demand HTTP GET Test & Logs state
  const [probeBusy, setProbeBusy] = useState("");
  const [probePath, setProbePath] = useState("/health");
  const [probeResultBySvc, setProbeResultBySvc] = useState({});
  const [logsSvcId, setLogsSvcId] = useState("");
  const [logsBusy, setLogsBusy] = useState(false);
  const [logsEntries, setLogsEntries] = useState([]);

  // Connector Code Snippets
  const [starterLang, setStarterLang] = useState("PYTHON"); // 'PYTHON' | 'NODE' | 'GO'
  const [copiedId, setCopiedId] = useState("");

  const effectiveOverview = propOverview || localOverview;
  const clusters = effectiveOverview?.clusters || [];
  const activeCluster =
    propCluster ||
    clusters.find((c) => c.clusterId === selectedClusterId) ||
    clusters[0] ||
    null;

  useEffect(() => {
    if (propCluster?.clusterId) {
      setSelectedClusterId(propCluster.clusterId);
    } else if (!selectedClusterId && clusters.length > 0) {
      setSelectedClusterId(clusters[0].clusterId);
    }
  }, [propCluster?.clusterId, clusters.length, selectedClusterId]);

  useEffect(() => {
    if (activeCluster?.clusterId && !deployServiceId) {
      setDeployServiceId(`${activeCluster.clusterId}-api`.slice(0, 44));
    }
    if (activeCluster?.location && !deployRegion) {
      setDeployRegion(activeCluster.location);
    }
  }, [activeCluster?.clusterId, activeCluster?.location, deployServiceId, deployRegion]);

  const copyText = (id, text) => {
    navigator.clipboard?.writeText(String(text || ""));
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1800);
  };

  const fetchAll = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setApiError("");
    try {
      const reqs = [
        axios.get(`/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/cloudrun-services`),
      ];
      if (!propOverview) {
        reqs.push(axios.get(`/api/project/${encodeURIComponent(projectId)}/alloydb/overview`));
      }
      const [runRes, ovRes] = await Promise.all(reqs);
      const svcs = runRes.data?.services || [];
      setServices(svcs);
      if (!hasAutoPickedTabRef.current) {
        hasAutoPickedTabRef.current = true;
        setActiveTab(svcs.length > 0 ? "SERVICES" : "DEPLOY");
      }
      if (runRes.data?.apiError) setApiError(runRes.data.apiError);
      if (ovRes?.data) setLocalOverview(ovRes.data);
    } catch (e) {
      setApiError(e?.response?.data?.error || e?.message || "Failed to load Cloud Run ↔ AlloyDB topology.");
    } finally {
      setLoading(false);
    }
  }, [projectId, propOverview]);

  useEffect(() => {
    hasAutoPickedTabRef.current = false;
    fetchAll();
  }, [fetchAll]);

  const handleWire = async (svc) => {
    if (!projectId || !activeCluster || !svc) return;
    setErrorMsg("");
    setStatusMsg("");
    setWireBusy(svc.serviceId);
    setWireReceipt(null);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/wire-cloudrun`,
        {
          serviceName: svc.name,
          clusterId: activeCluster.clusterId,
          region: activeCluster.location,
          instanceId: activeCluster.primaryInstance?.instanceId || `${activeCluster.clusterId}-primary`,
          publicDnsName: activeCluster.primaryInstance?.publicDnsName || "",
          database: database || "postgres",
          injectEnvVars,
        }
      );
      setWireReceipt(res.data);
      setStatusMsg(res.data?.message || "Wired Cloud Run service to AlloyDB Express.");
      await Promise.all([fetchAll(), onRefreshOverview ? onRefreshOverview() : Promise.resolve()]);
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "Failed to wire Cloud Run service.");
    } finally {
      setWireBusy("");
    }
  };

  const handleUnwire = async (svc) => {
    if (!projectId || !svc) return;
    setErrorMsg("");
    setStatusMsg("");
    setUnwireBusy(svc.serviceId);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/unwire-cloudrun`,
        { serviceName: svc.name }
      );
      setStatusMsg(res.data?.message || `Unwired ${svc.serviceId}.`);
      await fetchAll();
    } catch (e) {
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "Failed to unwire Cloud Run service.");
    } finally {
      setUnwireBusy("");
    }
  };

  const handleDeployStarter = async () => {
    if (!projectId || !activeCluster) return;
    setErrorMsg("");
    setStatusMsg("");
    setDeployBusy(true);
    setDeployJob(null);
    setShowDeployLogs(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/deploy-starter-cloudrun`,
        {
          serviceId: deployServiceId.trim() || `${activeCluster.clusterId}-api`,
          region: deployRegion || activeCluster.location,
          cloudRunRegion: deployRegion || activeCluster.location,
          clusterRegion: activeCluster.location,
          clusterId: activeCluster.clusterId,
          instanceId: activeCluster.primaryInstance?.instanceId || `${activeCluster.clusterId}-primary`,
          publicDnsName: activeCluster.primaryInstance?.publicDnsName || "",
          database: database || "postgres",
          allowUnauthenticated: deployAllowUnauth,
          runtime: deployRuntime,
        }
      );
      setDeployJob({
        ...res.data,
        startedLocalAt: Date.now(),
        elapsedMs: 0,
        logLines: [],
      });
    } catch (e) {
      setDeployBusy(false);
      if (e?.__destructiveCancelled) return;
      setErrorMsg(e?.response?.data?.error || e?.message || "Cloud Run starter deployment failed.");
    }
  };

  // Live 1s elapsed timer + 1.5s backend poll while a Cloud Run starter deploy job is RUNNING
  useEffect(() => {
    if (!deployJob?.jobId || deployJob.status !== "RUNNING") return undefined;
    const tick = setInterval(() => setDeployClockMs(Date.now()), 1000);
    let cancelled = false;
    const poll = async () => {
      try {
        const r = await axios.get(
          `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/deploy-jobs/${encodeURIComponent(deployJob.jobId)}`
        );
        if (cancelled) return;
        const j = r.data || {};
        setDeployJob((prev) => ({ ...(prev || {}), ...j }));
        if (j.status === "SUCCEEDED" || j.status === "FAILED") {
          setDeployBusy(false);
          if (j.status === "SUCCEEDED") {
            setStatusMsg(`Deployed live Cloud Run API "${j.serviceId}" (${j.region}) wired to AlloyDB Express!`);
            await Promise.all([fetchAll(), onRefreshOverview ? onRefreshOverview() : Promise.resolve()]);
          } else if (j.error) {
            setErrorMsg(j.error);
          }
        }
      } catch {
        // retry on next tick
      }
    };
    poll();
    const timer = setInterval(poll, 1500);
    return () => {
      cancelled = true;
      clearInterval(tick);
      clearInterval(timer);
    };
  }, [deployJob?.jobId, deployJob?.status, projectId, fetchAll, onRefreshOverview]);

  const handleProbe = async (svc, overridePath) => {
    if (!projectId || !svc?.uri) return;
    const p = overridePath || probePath || "/health";
    setProbeBusy(svc.serviceId);
    setErrorMsg("");
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/probe-cloudrun`,
        { uri: svc.uri, probePath: p }
      );
      setProbeResultBySvc((prev) => ({ ...prev, [svc.serviceId]: res.data }));
    } catch (e) {
      setErrorMsg(e?.response?.data?.error || e?.message || "HTTP GET test failed.");
    } finally {
      setProbeBusy("");
    }
  };

  const handleFetchLogs = async (svc) => {
    if (!projectId || !svc) return;
    if (logsSvcId === svc.serviceId && logsEntries.length > 0) {
      setLogsSvcId("");
      return;
    }
    setLogsSvcId(svc.serviceId);
    setLogsBusy(true);
    setLogsEntries([]);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alloydb/dbaas/cloudrun-logs`,
        { serviceId: svc.serviceId, region: svc.region, limit: 25 }
      );
      setLogsEntries(res.data?.entries || []);
    } catch (e) {
      setErrorMsg(e?.response?.data?.error || e?.message || "Failed to load Cloud Run logs.");
    } finally {
      setLogsBusy(false);
    }
  };

  const clusterIamSet = new Set(
    (activeCluster?.users || [])
      .filter((u) => u.userType === "ALLOYDB_IAM_USER")
      .map((u) => String(u.userId || "").toLowerCase())
  );

  const instanceUriPreview = activeCluster
    ? `projects/${projectId}/locations/${activeCluster.location}/clusters/${activeCluster.clusterId}/instances/${activeCluster.primaryInstance?.instanceId || `${activeCluster.clusterId}-primary`}`
    : `projects/${projectId}/locations/us-west1/clusters/<cluster>/instances/<primary>`;

  const pythonStarterSnippet = `import os
from fastapi import FastAPI
from google.cloud.alloydb.connector import Connector, IPTypes
import sqlalchemy

connector = Connector()
def getconn():
    return connector.connect(
        os.environ["ALLOYDB_INSTANCE_URI"],  # ${instanceUriPreview}
        "pg8000",
        user=os.environ["ALLOYDB_IAM_USER"],
        db=os.environ.get("ALLOYDB_DB", "${database || "postgres"}"),
        enable_iam_auth=True,
        ip_type=IPTypes.PUBLIC,
    )

engine = sqlalchemy.create_engine("postgresql+pg8000://", creator=getconn)
app = FastAPI()

@app.get("/health")
def health():
    with engine.connect() as conn:
        row = conn.execute(sqlalchemy.text("SELECT now(), current_user, version()")).fetchone()
        return {"ok": True, "db_time": str(row[0]), "user": row[1], "version": row[2]}`;

  const nodeStarterSnippet = `import express from 'express';
import pg from 'pg';
import { Connector, AuthTypes, IpAddressTypes } from '@google-cloud/alloydb-connector';

const connector = new Connector();
const clientOpts = await connector.getOptions({
  instanceConnectionName: process.env.ALLOYDB_INSTANCE_URI, // ${instanceUriPreview}
  ipType: IpAddressTypes.PUBLIC,
  authType: AuthTypes.IAM,
});
const pool = new pg.Pool({
  ...clientOpts,
  user: process.env.ALLOYDB_IAM_USER,
  database: process.env.ALLOYDB_DB || '${database || "postgres"}',
});

const app = express();
app.get('/health', async (req, res) => {
  const { rows } = await pool.query('SELECT now(), current_user, version();');
  res.json({ ok: true, ...rows[0] });
});
app.listen(process.env.PORT || 8080);`;

  const goStarterSnippet = `package main

import (
    "context"
    "net"
    "os"
    "cloud.google.com/go/alloydbconn"
    "github.com/jackc/pgx/v5/pgxpool"
)

func connectPool(ctx context.Context) (*pgxpool.Pool, error) {
    dialer, err := alloydbconn.NewDialer(ctx, alloydbconn.WithIAMAuthN())
    if err != nil { return nil, err }
    cfg, err := pgxpool.ParseConfig("user=" + os.Getenv("ALLOYDB_IAM_USER") + " dbname=${database || "postgres"}")
    if err != nil { return nil, err }
    cfg.ConnConfig.DialFunc = func(ctx context.Context, _, _ string) (net.Conn, error) {
        return dialer.Dial(ctx, os.Getenv("ALLOYDB_INSTANCE_URI"), alloydbconn.WithPublicIP())
    }
    return pgxpool.NewWithConfig(ctx, cfg)
}`;

  const activeSnippet =
    starterLang === "NODE"
      ? nodeStarterSnippet
      : starterLang === "GO"
      ? goStarterSnippet
      : pythonStarterSnippet;

  const selectedRuntimeMeta =
    RUNTIME_OPTIONS.find((r) => r.id === deployRuntime) || RUNTIME_OPTIONS[0];

  const wiredCount = services.filter(
    (svc) =>
      activeCluster &&
      (svc.alloyEnv?.ALLOYDB_CLUSTER === activeCluster.clusterId ||
        String(svc.alloyEnv?.ALLOYDB_INSTANCE_URI || "").includes(`/clusters/${activeCluster.clusterId}/`))
  ).length;

  return (
    <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-3.5">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Zap className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            Cloud Run ↔ AlloyDB Express
          </span>
          {activeCluster && (
            <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-mono text-[10.5px] text-zinc-700 dark:text-zinc-300">
              {activeCluster.clusterId} · {activeCluster.location}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">
            Zero-Password IAM
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === "CLOUD_RUN" && onNavigateStudioTab && (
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
          {mode === "ALLOYDB" && onNavigateStudioTab && (
            <button
              type="button"
              onClick={() => onNavigateStudioTab("CLOUD_RUN")}
              className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
            >
              <Cloud className="w-3 h-3 text-blue-500" />
              <span>Cloud Run Studio</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={fetchAll}
            className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Target Cluster Picker (only when opened from Cloud Run Studio) */}
      {mode === "CLOUD_RUN" && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
              Target AlloyDB Cluster:
            </span>
            {clusters.length > 0 ? (
              <select
                value={activeCluster?.clusterId || ""}
                onChange={(e) => setSelectedClusterId(e.target.value)}
                className="px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-zinc-100"
              >
                {clusters.map((c) => (
                  <option key={c.clusterId} value={c.clusterId}>
                    {c.clusterId} ({c.location} · {c.isExpress ? "Express" : "Enterprise"} · {c.databaseVersion})
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-mono text-amber-700 dark:text-amber-300">
                No AlloyDB clusters found in {projectId} — create one in AlloyDB Studio first.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Guided 3-Tab Workspace Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveTab("DEPLOY")}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "DEPLOY"
                ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40 shadow-sm"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Deploy New API</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("SERVICES")}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "SERVICES"
                ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40 shadow-sm"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>Live Services</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              {services.length}
            </span>
            {wiredCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                {wiredCount} wired
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("CODE")}
            className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === "CODE"
                ? "bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40 shadow-sm"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent"
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Connector Code</span>
          </button>
        </div>

        <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
          {activeTab === "DEPLOY"
            ? "Pick a runtime and deploy a ready-to-use API in 1 click."
            : activeTab === "SERVICES"
            ? "Wire existing Cloud Run services, test HTTP endpoints, or inspect logs."
            : "Copy pre-configured Zero-Password IAM connector code into your own app."}
        </span>
      </div>

      {/* Alerts & Receipts */}
      {apiError && (
        <div className="text-[11px] font-mono text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
          {apiError}
        </div>
      )}
      {errorMsg && (
        <div className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-[11px] font-mono flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span className="break-all">{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="px-3 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{statusMsg}</span>
          </span>
          {activeTab !== "SERVICES" && services.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("SERVICES")}
              className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10.5px] font-bold cursor-pointer shrink-0"
            >
              View Live Services →
            </button>
          )}
        </div>
      )}

      {/* Pinned Live 5-Stage Cloud Run Deployment Pipeline Stepper */}
      {deployJob && (() => {
        const liveSec = Math.max(
          0,
          Math.floor(
            (deployJob.status === "RUNNING"
              ? Math.max(deployJob.elapsedMs || 0, deployClockMs - (deployJob.startedLocalAt || deployClockMs))
              : deployJob.elapsedMs || 0) / 1000
          )
        );
        const mm = String(Math.floor(liveSec / 60)).padStart(2, "0");
        const ss = String(liveSec % 60).padStart(2, "0");
        const doneCount = (deployJob.stages || []).filter((s) => s.status === "done" || s.status === "warn").length;
        const totalStages = (deployJob.stages || []).length || 5;
        const pct = deployJob.status === "SUCCEEDED" ? 100 : Math.min(95, Math.round(((doneCount + 0.35) / totalStages) * 100));

        return (
          <div
            className={`p-3.5 rounded-xl border space-y-3 ${
              deployJob.status === "FAILED"
                ? "border-rose-500/45 bg-rose-500/[0.04]"
                : deployJob.status === "SUCCEEDED"
                ? "border-emerald-500/45 bg-emerald-500/[0.04]"
                : "border-blue-500/45 bg-blue-500/[0.04]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {deployJob.status === "RUNNING" ? (
                  <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />
                ) : deployJob.status === "SUCCEEDED" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                )}
                <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  Deploy Pipeline — <code className="font-mono">{deployJob.serviceId}</code> ({deployJob.region})
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    deployJob.status === "RUNNING"
                      ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                      : deployJob.status === "SUCCEEDED"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  }`}
                >
                  {deployJob.status} · {mm}:{ss}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                {deployJob.buildLogUrl && (
                  <a
                    href={deployJob.buildLogUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Cloud Build Logs</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowDeployLogs((v) => !v)}
                  className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[10.5px] cursor-pointer"
                >
                  {showDeployLogs ? "Hide Console" : "Show Console"}
                </button>
                {deployJob.status !== "RUNNING" && (
                  <button
                    type="button"
                    onClick={() => setDeployJob(null)}
                    className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 font-mono text-[10.5px] cursor-pointer"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            </div>

            <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  deployJob.status === "FAILED"
                    ? "bg-rose-500"
                    : deployJob.status === "SUCCEEDED"
                    ? "bg-emerald-500"
                    : "bg-blue-600"
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              {(deployJob.stages || []).map((st, idx) => (
                <div
                  key={st.id}
                  className={`p-2 rounded-lg border text-[11px] space-y-1 ${
                    st.status === "in_progress"
                      ? "border-blue-500/50 bg-blue-500/10"
                      : st.status === "done"
                      ? "border-emerald-500/40 bg-emerald-500/[0.07]"
                      : st.status === "warn"
                      ? "border-amber-500/45 bg-amber-500/10"
                      : st.status === "failed"
                      ? "border-rose-500/50 bg-rose-500/10"
                      : "border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/50 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-bold">
                    <span className="truncate">
                      {idx + 1}. {st.label}
                    </span>
                    {st.status === "in_progress" && <RefreshCw className="w-3 h-3 text-blue-500 animate-spin shrink-0" />}
                    {st.status === "done" && <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />}
                    {st.status === "warn" && <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />}
                    {st.status === "failed" && <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 break-words line-clamp-2">
                    {st.detail}
                  </div>
                </div>
              ))}
            </div>

            {deployJob.url && (
              <div className="p-2.5 rounded-lg border border-emerald-500/40 bg-white dark:bg-zinc-950 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                    LIVE ENDPOINT
                  </span>
                  <a
                    href={deployJob.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 dark:text-blue-400 hover:underline truncate font-bold"
                  >
                    {deployJob.url}
                  </a>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {["/health", "/api/tables", "/api/items"].map((ep) => (
                    <a
                      key={ep}
                      href={`${deployJob.url}${ep}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-blue-500 text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1"
                    >
                      <span>{ep}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                  <button
                    type="button"
                    onClick={() => copyText("deploy-url", deployJob.url)}
                    className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === "deploy-url" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            )}

            {showDeployLogs && (deployJob.logLines || []).length > 0 && (
              <pre className="p-2.5 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10.5px] max-h-40 overflow-y-auto whitespace-pre-wrap">
                {(deployJob.logLines || []).join("\n")}
              </pre>
            )}
          </div>
        );
      })()}

      {/* TAB 1: DEPLOY NEW API (2-Column Guided Layout, 1-Click Launch) */}
      {activeTab === "DEPLOY" && (
        activeCluster ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Left: Configure & Launch */}
            <div className="lg:col-span-7 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 space-y-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-500 mb-1.5">
                  1. Choose Runtime Stack
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {RUNTIME_OPTIONS.map((rt) => {
                    const selected = deployRuntime === rt.id;
                    return (
                      <button
                        key={rt.id}
                        type="button"
                        onClick={() => {
                          setDeployRuntime(rt.id);
                          setStarterLang(rt.snippetKey);
                        }}
                        className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                          selected
                            ? "border-amber-500/60 bg-amber-500/15 text-zinc-950 dark:text-zinc-50"
                            : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-zinc-400 dark:hover:border-zinc-600"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold">{rt.title}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold ${
                              selected
                                ? "bg-amber-500/25 text-amber-900 dark:text-amber-200"
                                : "bg-zinc-100 dark:bg-zinc-900 text-zinc-500"
                            }`}
                          >
                            {rt.badge}
                          </span>
                        </div>
                        <div className="text-[10.5px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {rt.stack}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                    2. Service Name
                  </label>
                  <input
                    type="text"
                    value={deployServiceId}
                    onChange={(e) => setDeployServiceId(e.target.value)}
                    placeholder={`${activeCluster.clusterId}-api`}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wide text-zinc-500 mb-1">
                    3. Cloud Run Region
                  </label>
                  <select
                    value={deployRegion || activeCluster.location}
                    onChange={(e) => setDeployRegion(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                  >
                    {!CLOUD_RUN_REGIONS.some((r) => r.id === activeCluster.location) && (
                      <option value={activeCluster.location}>
                        {activeCluster.location} (Co-located with AlloyDB)
                      </option>
                    )}
                    {CLOUD_RUN_REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                        {r.id === activeCluster.location ? " · Co-located" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-600 dark:text-zinc-400">
                  <label className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deployAllowUnauth}
                      onChange={(e) => setDeployAllowUnauth(e.target.checked)}
                    />
                    <span>Public HTTPS</span>
                  </label>
                  <span className="font-mono text-zinc-500">
                    {(deployRegion || activeCluster.location) === activeCluster.location
                      ? "Co-located · lowest latency"
                      : `Cross-region → AlloyDB in ${activeCluster.location}`}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={deployBusy || !deployServiceId.trim()}
                  onClick={handleDeployStarter}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm"
                >
                  {deployBusy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
                  <span>{deployBusy ? "Deploying to Cloud Run…" : "Deploy Live API to Cloud Run"}</span>
                </button>
              </div>
            </div>

            {/* Right: Clear 3-Step Automation Preview */}
            <div className="lg:col-span-5 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-zinc-500 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Automated on Deploy</span>
              </div>
              <ol className="space-y-2 text-[11.5px] text-zinc-700 dark:text-zinc-300">
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 font-mono text-[10px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>
                    <strong>Zero-Password IAM</strong> — Resolves or provisions a dedicated Service Account, grants{" "}
                    <code className="font-mono text-[10.5px]">roles/alloydb.client</code>, and registers it on{" "}
                    <code className="font-mono text-[10.5px]">{activeCluster.clusterId}</code>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 font-mono text-[10px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    <strong>Container Build & Deploy</strong> — Builds{" "}
                    <code className="font-mono text-[10.5px]">{selectedRuntimeMeta.title}</code> + official AlloyDB
                    Connector via Cloud Build and deploys to Cloud Run in{" "}
                    <code className="font-mono text-[10.5px]">{deployRegion || activeCluster.location}</code>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-200 font-mono text-[10px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>
                    <strong>Live PostgreSQL 18 Endpoints</strong> — Exposes{" "}
                    <code className="font-mono text-[10.5px]">/health</code>,{" "}
                    <code className="font-mono text-[10.5px]">/api/tables</code>, and{" "}
                    <code className="font-mono text-[10.5px]">/api/items</code> and verifies DB latency immediately.
                  </span>
                </li>
              </ol>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-center space-y-2">
            <Database className="w-6 h-6 mx-auto text-amber-500" />
            <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              Select or create an AlloyDB Express cluster first
            </div>
            <p className="text-[11px] text-zinc-500 max-w-md mx-auto">
              Once a cluster is active, you can deploy a pre-wired Python, Node.js, or Go API to Cloud Run in one click.
            </p>
          </div>
        )
      )}

      {/* TAB 2: LIVE CLOUD RUN SERVICES */}
      {activeTab === "SERVICES" && (
        <div className="space-y-3">
          {wireReceipt && (
            <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-500/[0.05] space-y-2">
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                Wiring Receipt: {wireReceipt.serviceName?.split("/").pop()}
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
              {(wireReceipt.steps || []).some((st) => /Grant AlloyDB IAM Roles/i.test(st.step || "")) && (
                <div className="px-2.5 py-1.5 rounded-md border border-amber-500/35 bg-amber-500/10 text-[11px] text-amber-900 dark:text-amber-200">
                  <strong>Heads up:</strong> GCP IAM policy updates (<code className="font-mono">roles/alloydb.databaseUser</code>) take ~30–60s to propagate to AlloyDB. If an immediate <code className="font-mono">GET /health</code> returns IAM auth failed, wait ~30s and retry.
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className="text-xs text-zinc-500 py-4 text-center">
              Discovering live Cloud Run v2 services in {projectId}…
            </div>
          ) : services.length === 0 ? (
            <div className="p-5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-center space-y-2.5">
              <Cloud className="w-7 h-7 mx-auto text-zinc-400" />
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                No Cloud Run services in {projectId} yet
              </div>
              <p className="text-[11px] text-zinc-500 max-w-md mx-auto">
                Deploy a pre-wired Python, Node.js, or Go API in one click — it will appear right here with live health tests and logs.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("DEPLOY")}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Deploy Your First API →</span>
              </button>
            </div>
          ) : (
            <>
              {/* Toolbar shown ONLY when services exist */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 text-[11px]">
                <div
                  className="flex flex-wrap items-center gap-2"
                  title="On-demand HTTP GET path used when you click the GET button on any service card below"
                >
                  <span className="font-mono text-zinc-500">Test Endpoint (GET):</span>
                  <input
                    type="text"
                    value={probePath}
                    onChange={(e) => setProbePath(e.target.value)}
                    placeholder="/health"
                    aria-label="HTTP GET test endpoint path"
                    className="w-28 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-[11px] text-zinc-900 dark:text-zinc-100"
                  />
                  {["/health", "/api/tables", "/api/items"].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setProbePath(p)}
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] cursor-pointer ${
                        probePath === p
                          ? "bg-amber-500/20 text-amber-800 dark:text-amber-200 font-bold"
                          : "bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-700 dark:text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={injectEnvVars}
                    onChange={(e) => setInjectEnvVars(e.target.checked)}
                  />
                  <span>Inject ALLOYDB_* env vars on wire</span>
                </label>
              </div>

              <div className={`grid grid-cols-1 ${services.length > 1 ? "lg:grid-cols-2" : ""} gap-2.5`}>
                {services.map((svc) => {
                  const saRegistered = clusterIamSet.has(String(svc.alloydbUsername || "").toLowerCase());
                  const wiredHere =
                    activeCluster &&
                    (svc.alloyEnv?.ALLOYDB_CLUSTER === activeCluster.clusterId ||
                      String(svc.alloyEnv?.ALLOYDB_INSTANCE_URI || "").includes(`/clusters/${activeCluster.clusterId}/`));
                  const probeRes = probeResultBySvc[svc.serviceId] || null;
                  const displayPath = String(probePath || "/health").startsWith("/")
                    ? String(probePath || "/health")
                    : `/${probePath}`;
                  return (
                    <div
                      key={svc.name}
                      className={`p-3 rounded-xl border space-y-2 ${
                        wiredHere
                          ? "border-emerald-500/40 bg-emerald-500/[0.04]"
                          : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 truncate">
                              {svc.serviceId}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                              {svc.region}
                            </span>
                          </div>
                          <div className="text-[10.5px] font-mono text-zinc-500 truncate mt-0.5">
                            SA: {svc.serviceAccount || "default"} · {svc.vpcMode}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-[10.5px]">
                          {svc.uri && (
                            <a
                              href={svc.uri}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {svc.consoleUrl && (
                            <a
                              href={svc.consoleUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 inline-flex items-center gap-0.5"
                            >
                              <span>Console</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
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
                              : svc.wiredToAlloyDb
                              ? "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                              : "bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                          }`}
                        >
                          {wiredHere
                            ? `Wired -> ${activeCluster.clusterId}`
                            : svc.wiredToAlloyDb
                            ? `Wired -> ${svc.alloyEnv?.ALLOYDB_CLUSTER || "other cluster"}`
                            : "Not Wired"}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-200/60 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400">
                          Scale {svc.minInstanceCount}..{svc.maxInstanceCount || "auto"}
                        </span>
                      </div>

                      {/* Action Row */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          disabled={!activeCluster || wireBusy === svc.serviceId}
                          onClick={() => handleWire(svc)}
                          className="flex-1 min-w-[125px] px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
                        >
                          {wireBusy === svc.serviceId ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Zap className="w-3 h-3" />
                          )}
                          <span>
                            {wireBusy === svc.serviceId
                              ? "Rolling Out Revision…"
                              : wiredHere
                              ? "Re-Sync IAM & Env"
                              : "Wire to AlloyDB"}
                          </span>
                        </button>
                        {svc.uri && (
                          <button
                            type="button"
                            disabled={probeBusy === svc.serviceId}
                            onClick={() => handleProbe(svc)}
                            title={`Send live HTTP GET to ${svc.uri}${displayPath}`}
                            className="px-2.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-emerald-500 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1 cursor-pointer max-w-[170px]"
                          >
                            <Activity className={`w-3 h-3 shrink-0 text-emerald-500 ${probeBusy === svc.serviceId ? "animate-spin" : ""}`} />
                            <span className="font-mono truncate">GET {displayPath}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleFetchLogs(svc)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            logsSvcId === svc.serviceId
                              ? "border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-200"
                              : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200"
                          }`}
                        >
                          <FileText className="w-3 h-3" />
                          <span>Logs</span>
                        </button>
                        {svc.wiredToAlloyDb && (
                          <button
                            type="button"
                            disabled={unwireBusy === svc.serviceId}
                            onClick={() => handleUnwire(svc)}
                            title="Remove ALLOYDB_* environment variables from this Cloud Run service"
                            className="px-2 py-1.5 rounded-lg border border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Unlink className="w-3 h-3" />
                            <span>{unwireBusy === svc.serviceId ? "…" : "Unwire"}</span>
                          </button>
                        )}
                      </div>

                      {probeRes && (() => {
                        const rawErrText =
                          typeof probeRes.body === "object"
                            ? String(probeRes.body?.error || "")
                            : String(probeRes.body || probeRes.error || "");
                        const isIamPropagationErr =
                          !probeRes.ok &&
                          /(AlloyDB IAM user authentication failed|alloydb\.users\.login|28000)/i.test(rawErrText);
                        const isMissingEnvErr =
                          !probeRes.ok &&
                          /ALLOYDB_INSTANCE_URI|ALLOYDB_IAM_USER/i.test(rawErrText);
                        return (
                          <div
                            className={`p-2 rounded-lg border text-[10.5px] font-mono space-y-1.5 ${
                              probeRes.ok
                                ? "border-emerald-500/35 bg-emerald-500/[0.06] text-emerald-800 dark:text-emerald-300"
                                : "border-rose-500/35 bg-rose-500/[0.06] text-rose-700 dark:text-rose-300"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold">
                                GET {displayPath} → HTTP {probeRes.status || "ERR"} ({probeRes.rttMs} ms)
                              </span>
                              {probeRes.body?.dbLatencyMs != null && (
                                <span>DB RTT: {probeRes.body.dbLatencyMs} ms</span>
                              )}
                            </div>
                            {isMissingEnvErr && (
                              <div className="p-2 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-sans text-[11px] flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  <strong>Missing AlloyDB Env Vars:</strong> This Cloud Run revision does not have <code className="font-mono text-[10.5px]">ALLOYDB_INSTANCE_URI</code> (service is unwired or a new revision is still shifting traffic). Click <strong>Wire to AlloyDB</strong> or wait a few seconds and retry.
                                </span>
                                <button
                                  type="button"
                                  disabled={probeBusy === svc.serviceId}
                                  onClick={() => handleProbe(svc)}
                                  className="px-2 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/50 text-amber-950 dark:text-amber-100 text-[10.5px] font-bold cursor-pointer shrink-0"
                                >
                                  Retry Now
                                </button>
                              </div>
                            )}
                            {isIamPropagationErr && (
                              <div className="p-2 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 font-sans text-[11px] flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  <strong>GCP IAM Propagating (~30–60s):</strong> Cloud Run reached AlloyDB over mTLS, and AlloyDB is waiting for <code className="font-mono text-[10.5px]">roles/alloydb.databaseUser</code> to finish propagating. Wait a few seconds and retry (or click <strong>Re-Sync IAM &amp; Env</strong> if not yet wired).
                                </span>
                                <button
                                  type="button"
                                  disabled={probeBusy === svc.serviceId}
                                  onClick={() => handleProbe(svc)}
                                  className="px-2 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/35 border border-amber-500/50 text-amber-950 dark:text-amber-100 text-[10.5px] font-bold cursor-pointer shrink-0"
                                >
                                  Retry Now
                                </button>
                              </div>
                            )}
                            <pre className="text-[10px] bg-zinc-950 text-zinc-200 p-2 rounded overflow-x-auto max-h-36">
                              {typeof probeRes.body === "object"
                                ? JSON.stringify(probeRes.body, null, 2)
                                : probeRes.body || probeRes.error}
                            </pre>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>

              {logsSvcId && (
                <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-amber-300 inline-flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Cloud Run Logs — {logsSvcId} ({logsEntries.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setLogsSvcId("")}
                      className="text-[11px] font-mono text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  {logsBusy ? (
                    <div className="text-xs font-mono text-zinc-400">Streaming recent entries from Cloud Logging…</div>
                  ) : logsEntries.length === 0 ? (
                    <div className="text-xs font-mono text-zinc-500">No recent log entries found for {logsSvcId}.</div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto space-y-1 font-mono text-[10.5px]">
                      {logsEntries.map((e, i) => (
                        <div key={i} className="flex items-start gap-2 border-b border-zinc-800/80 pb-1">
                          <span className="text-zinc-500 shrink-0">
                            {e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : ""}
                          </span>
                          <span
                            className={`px-1 rounded text-[9.5px] font-bold shrink-0 ${
                              e.severity === "ERROR" || e.severity === "CRITICAL"
                                ? "bg-rose-500/25 text-rose-300"
                                : e.severity === "WARNING"
                                ? "bg-amber-500/25 text-amber-300"
                                : "bg-zinc-800 text-zinc-300"
                            }`}
                          >
                            {e.severity}
                          </span>
                          <span className="break-all text-zinc-200">{e.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: CONNECTOR CODE SNIPPETS */}
      {activeTab === "CODE" && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-zinc-300 dark:border-zinc-700 p-0.5 text-[11px]">
              {[
                { id: "PYTHON", label: "Python 3.14/3.15 (FastAPI)" },
                { id: "NODE", label: "Node.js 24 LTS (Express)" },
                { id: "GO", label: "Go 1.25 (pgx/v5)" },
              ].map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setStarterLang(lang.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    starterLang === lang.id
                      ? "bg-amber-500/20 text-amber-900 dark:text-amber-200"
                      : "text-zinc-600 dark:text-zinc-400"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => copyText("starter-kit", activeSnippet)}
              className="px-2.5 py-1 rounded-lg border border-zinc-300 dark:border-zinc-700 text-[11px] font-mono inline-flex items-center gap-1 cursor-pointer hover:border-amber-500"
            >
              {copiedId === "starter-kit" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copiedId === "starter-kit" ? "Copied" : "Copy Snippet"}</span>
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-zinc-950 text-emerald-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
            {activeSnippet}
          </pre>
        </div>
      )}
    </div>
  );
}
