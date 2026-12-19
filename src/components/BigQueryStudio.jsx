import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  Database,
  ShieldCheck,
  Zap,
  Sparkles,
  RefreshCw,
  PlusCircle,
  Trash2,
  Clock,
  DollarSign,
  Play,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  X,
  Layers,
  Lock,
  Globe,
  History,
  FileCode2,
  Sliders,
  ArrowRight,
  Cpu,
  Download,
  Search,
  Activity,
  ChevronDown,
  ChevronRight,
  ArrowRightLeft,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import AlloyDbBigQueryBridgePanel from './AlloyDbBigQueryBridgePanel';

const STUDIO_TABS = [
  {
    id: 'DATASETS',
    label: 'Dataset Fleet & Compliance Hardener',
    shortLabel: 'Datasets & Compliance',
    badge: 'Zero-Trust & TTL',
    icon: ShieldCheck,
    tip: 'Inspect live BigQuery datasets, Zero-Trust & FinOps Posture Scores (0-100), and apply 1-Tap Physical Billing, Time-Travel, Partition TTL, Banker Rounding, or CMEK hardening',
  },
  {
    id: 'TABLES_SQL',
    label: 'SQL Pre-Crime X-Ray — Dry-Run & Optimizer',
    shortLabel: 'SQL Pre-Crime X-Ray',
    badge: '$6.25/TB Dry-Run',
    icon: Sparkles,
    tip: 'Browse or create Partitioned + Clustered tables, seed live telemetry rows, run Dry-Run Byte Cost Estimation ($6.25/TB), and auto-rewrite SQL using Column Pruning & WHERE EXISTS',
  },
  {
    id: 'LIVE_JOBS',
    label: 'Live Jobs & Slot Telemetry (jobs.list)',
    shortLabel: 'Live Jobs & Slots',
    badge: 'GCP Jobs API',
    icon: Activity,
    tip: 'Inspect real-time Google Cloud BigQuery Job History (bigquery.jobs.list), Slot-ms consumption, Capacitor stage execution plans, cache hits, and per-job FinOps billing',
  },
  {
    id: 'FINOPS_CRYSTAL',
    label: 'Slot FinOps Crystal — Logical vs Physical',
    shortLabel: 'Storage & Slot Crystal',
    badge: 'Capacitor 5:1',
    icon: DollarSign,
    tip: 'Interactive Capacitor Compression & Slot Edition Simulator: Compare Logical ($0.02/GB) vs Physical Compressed ($0.04/GB at 5:1 ratio) and On-Demand ($6.25/TB) vs Enterprise Autoscaling Slots',
  },
  {
    id: 'TIME_MACHINE',
    label: 'FOR SYSTEM_TIME AS OF Time-Machine',
    shortLabel: '7-Day Time-Machine',
    badge: '168h Snapshot',
    icon: History,
    tip: 'Rewind any BigQuery table up to 168 hours (7 days) to recover accidentally deleted/corrupted rows via Zero-Copy Clone or FOR SYSTEM_TIME AS OF snapshot SQL',
  },
  {
    id: 'AI_VECTOR_STREAMING',
    label: 'BigQuery AI (Gemini / Vector ScaNN / TimesFM) & Continuous SQL',
    shortLabel: 'BQ AI, Vectors & Stream',
    badge: 'ScaNN + TimesFM',
    icon: Cpu,
    tip: 'Run Gemini 4 ML.GENERATE_TEXT, ScaNN/IVF VECTOR_SEARCH with text-embedding-005, Zero-Shot TimesFM AI.FORECAST, and Continuous SQL Streaming to Pub/Sub & Bigtable',
  },
  {
    id: 'LINEAGE_BLAST_RADIUS',
    label: 'Data Lineage Blast-Radius & Partition/Cluster Surgeon (@skill:datalineage-bigquery-asset-impact-analysis)',
    shortLabel: 'Lineage Blast-Radius & Partition Surgeon',
    badge: 'Lineage + Cluster',
    icon: Layers,
    tip: 'Analyze downstream blast radius (tables, views, ETL processes) via datalineage.googleapis.com/v1 before modifying a BigQuery asset, and apply 1-click Partition Filter + Clustering hardening',
  },
  {
    id: 'ALLOYDB_BRIDGE',
    label: 'AlloyDB Express Live SQL Bridge (OLTP ↔ OLAP)',
    shortLabel: 'AlloyDB Express Bridge',
    badge: 'PG 18 Sync',
    icon: ArrowRightLeft,
    tip: 'Bi-directional live sync between BigQuery Studio and AlloyDB Express (PG 18) + EXTERNAL_QUERY federated SQL templates',
  },
];

const SAMPLE_UNOPTIMIZED_QUERIES = [
  {
    id: 'austin_select_star_in',
    label: '1. SELECT * + WHERE IN Subquery (Austin Bikeshare · 317 MB → 198 MB)',
    sql: `SELECT *
FROM \`bigquery-public-data.austin_bikeshare.bikeshare_trips\`
WHERE start_station_id IN (
  SELECT station_id
  FROM \`bigquery-public-data.austin_bikeshare.bikeshare_stations\`
  WHERE status = 'active'
)
ORDER BY duration_minutes DESC
LIMIT 15;`,
  },
  {
    id: 'usa_names_distinct_union',
    label: '2. Exact COUNT(DISTINCT) + UNION DISTINCT (USA Names · 175 MB)',
    sql: `SELECT
  state,
  COUNT(DISTINCT name) AS unique_names,
  SUM(number) AS total_births
FROM \`bigquery-public-data.usa_names.usa_1910_current\`
WHERE year >= 2015
GROUP BY state
UNION DISTINCT
SELECT
  state,
  COUNT(DISTINCT name) AS unique_names,
  SUM(number) AS total_births
FROM \`bigquery-public-data.usa_names.usa_1910_current\`
WHERE year BETWEEN 2010 AND 2014
GROUP BY state
ORDER BY total_births DESC
LIMIT 15;`,
  },
  {
    id: 'stackoverflow_wide_scan',
    label: '3. Wide Column Scan + Safety Guard Demo (StackOverflow · 37.45 GB → 2.35 GB)',
    sql: `SELECT *
FROM \`bigquery-public-data.stackoverflow.posts_questions\`
WHERE owner_user_id IN (
  SELECT id
  FROM \`bigquery-public-data.stackoverflow.users\`
  WHERE reputation > 50000
)
ORDER BY view_count DESC
LIMIT 15;`,
  },
  {
    id: 'public_wiki_benchmark',
    label: '4. 31-Day Partition Pruning Demo (Wikipedia · 191.74 GB → 11.76 GB)',
    sql: `SELECT
  title,
  SUM(views) AS total_views
FROM \`bigquery-public-data.wikipedia.pageviews_2023\`
WHERE datehour >= '2023-12-01'
  AND wiki = 'en'
GROUP BY title
ORDER BY total_views DESC
LIMIT 15;`,
  },
];

function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (b <= 0) return '0 B';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(2)} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  if (b < 1024 * 1024 * 1024 * 1024)
    return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  return `${(b / (1024 * 1024 * 1024 * 1024)).toFixed(3)} TB`;
}

export default function BigQueryStudio({
  projectId,
  initialSql,
  sqlSeedNonce = 0,
  initialSubTab = null,
  subTabNonce = 0,
  onSubTabChange,
  onOpenBigLakeStudio,
  onOpenDataEngineerStudio,
  onNavigateTab,
  onOpenHealthAndDrift,
  onOpenTimeMachine,
  onOpenProvision,
  onRunInShell,
  onRefreshGlobal,
  onShowToast,
  onShowError,
}) {
  const normalizeBigQuerySubTab = (subId) => {
    const mapped =
      subId === 'TIMETRAVEL_LINEAGE' || subId === 'TIME_TRAVEL'
        ? 'TIME_MACHINE'
        : subId === 'LINEAGE_FINOPS'
        ? 'LINEAGE_BLAST_RADIUS'
        : subId;
    if (mapped && STUDIO_TABS.some((t) => t.id === mapped)) {
      return mapped;
    }
    return null;
  };

  const [activeSubTab, setActiveSubTab] = useState(
    normalizeBigQuerySubTab(initialSubTab) ||
      (initialSql && initialSql.trim() ? 'TABLES_SQL' : 'DATASETS')
  );
  const [datasets, setDatasets] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(false);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [tables, setTables] = useState([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [hardeningId, setHardeningId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // Create Partitioned + Clustered Table Modal/Inline state
  const [newTableName, setNewTableName] = useState('telemetry_events_2026');
  const [newTablePartitionType, setNewTablePartitionType] = useState('DAY');
  const [newTablePartitionField, setNewTablePartitionField] =
    useState('event_timestamp');
  const [newTableRequireFilter, setNewTableRequireFilter] = useState(true);
  const [newTableClusterCols, setNewTableClusterCols] =
    useState('region,user_id');
  const [creatingTable, setCreatingTable] = useState(false);

  // SQL Pre-Crime Dry-Run & Auto-Optimizer state
  const [sqlInput, setSqlInput] = useState(SAMPLE_UNOPTIMIZED_QUERIES[0].sql);
  const [maxBytesGuardGb, setMaxBytesGuardGb] = useState(1); // 1 GB safety guard
  const [runningQuery, setRunningQuery] = useState(false);
  const [runningQueryMode, setRunningQueryMode] = useState(null); // 'DRY_RUN' | 'LIVE' | null
  const [queryElapsedMs, setQueryElapsedMs] = useState(0);
  const [runningQueryMeta, setRunningQueryMeta] = useState(null);
  const [queryResult, setQueryResult] = useState(null);
  const [grantingConnSaIam, setGrantingConnSaIam] = useState(false);
  const [grantedConnSaEmail, setGrantedConnSaEmail] = useState(null);
  const [showSqlDiffSideBySide, setShowSqlDiffSideBySide] = useState(true);
  const [rowSearchFilter, setRowSearchFilter] = useState('');
  const [dailyExecFrequency, setDailyExecFrequency] = useState(100); // 100 runs/day for annualized savings
  const [queryHistory, setQueryHistory] = useState([]);
  const [showQueryHistoryDrawer, setShowQueryHistoryDrawer] = useState(false);

  // Interactive Table Schema & Live Row Seeding state
  const [expandedSchemaTableId, setExpandedSchemaTableId] = useState(null);
  const [seedingTableId, setSeedingTableId] = useState(null);
  const [showTableDesignerDrawer, setShowTableDesignerDrawer] = useState(false);

  // Live BigQuery Jobs & Slot Telemetry state
  const [jobsList, setJobsList] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(false);

  // Live BigQuery Observability & Cost-Spike Doctor (INFORMATION_SCHEMA.JOBS_BY_PROJECT / JOBS_BY_USER)
  const [obsLocation, setObsLocation] = useState('US');
  const [obsLookbackDays, setObsLookbackDays] = useState(7);
  const [obsScanning, setObsScanning] = useState(false);
  const [obsReport, setObsReport] = useState(null);

  const runObservabilityDoctor = async (withGemini = false) => {
    if (!projectId) return;
    setObsScanning(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/bigquery/observability-doctor`,
        {
          location: obsLocation,
          lookbackDays: obsLookbackDays,
          diagnoseWithGemini: withGemini,
          geminiModel: 'gemini-4-neon',
        }
      );
      setObsReport(data);
      onShowToast?.(
        `Observability Doctor (${data.summary?.scopeUsed} · ${obsLocation}): ${data.summary?.totalJobsSampled || 0} jobs analyzed · $${data.summary?.estimatedOnDemandUsd || 0} est. spend (${data.durationMs}ms).`
      );
    } catch (err) {
      onShowError?.(
        err?.response?.data?.error || err.message || 'BigQuery Observability Doctor scan failed.'
      );
    } finally {
      setObsScanning(false);
    }
  };

  useEffect(() => {
    if (initialSql && initialSql.trim()) {
      setSqlInput(initialSql);
      setActiveSubTab('TABLES_SQL');
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          document
            .getElementById('bigquery-active-subtab-anchor')
            ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    } else if (sqlSeedNonce > 0) {
      setActiveSubTab('TABLES_SQL');
    }
  }, [initialSql, sqlSeedNonce]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onLoadSql = (ev) => {
      const nextSql = ev?.detail?.sql;
      if (typeof nextSql === 'string' && nextSql.trim()) {
        setSqlInput(nextSql);
        setActiveSubTab('TABLES_SQL');
        window.requestAnimationFrame(() => {
          document
            .getElementById('bigquery-active-subtab-anchor')
            ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      }
    };
    window.addEventListener('cloudpulse:bigquery-load-sql', onLoadSql);
    return () =>
      window.removeEventListener('cloudpulse:bigquery-load-sql', onLoadSql);
  }, []);

  useEffect(() => {
    const valid = normalizeBigQuerySubTab(initialSubTab);
    if (valid) {
      setActiveSubTab(valid);
    }
  }, [initialSubTab, subTabNonce]);

  // FinOps Storage & Slot Crystal Simulator state
  const [simLogicalTb, setSimLogicalTb] = useState(25); // 25 TB logical
  const [simCompressionRatio, setSimCompressionRatio] = useState(5.2); // 5.2x Capacitor compression
  const [simLongTermPct, setSimLongTermPct] = useState(60); // 60% untouched >90 days
  const [simDailyChurnPct, setSimDailyChurnPct] = useState(3); // 3% daily UPDATE/DELETE churn
  const [simTimeTravelHours, setSimTimeTravelHours] = useState(72); // 48..168
  const [simDailyScannedTb, setSimDailyScannedTb] = useState(18); // 18 TB/day scanned

  // Time-Machine Rewind state
  const [rewindHoursAgo, setRewindHoursAgo] = useState(6);
  const [rewindMinutesMode, setRewindMinutesMode] = useState(false); // When true, rewinds by 1 minute for newly created tables
  const [rewindTableTarget, setRewindTableTarget] = useState(
    'telemetry_events_2026'
  );
  const [rewindCloneName, setRewindCloneName] = useState(
    'telemetry_events_2026_restored'
  );
  const [selectedSchemaCols, setSelectedSchemaCols] = useState([]);

  // Sub-Tab 6: BigQuery AI (Gemini / Vector ScaNN / TimesFM) & Continuous SQL Streaming state
  const [bqAiModel, setBqAiModel] = useState('gemini-4-neon');
  const [bqEmbeddingModel, setBqEmbeddingModel] =
    useState('text-embedding-005');

  // Auto-upgrade any stale 'gemini-2.5-flash' state or Spanner-only 'Orders' SQL from prior HMR state
  useEffect(() => {
    if (bqAiModel === 'gemini-2.5-flash') {
      setBqAiModel('gemini-4-neon');
    }
    setSqlInput((prev) => {
      if (typeof prev !== 'string') return prev;
      if (
        prev.includes('Orders@{FORCE_INDEX') ||
        prev.includes('PENDING_COMMIT_TIMESTAMP()') ||
        /\bFROM\s+Orders\b/i.test(prev)
      ) {
        return `-- BigQuery Federated TrueTime Strong-Read Audit (${projectId}.analytics_lakehouse.telemetry_events_2026)
SELECT
  event_id AS order_id,
  user_id AS customer_id,
  region,
  service_name,
  latency_ms,
  revenue_usd AS order_total_usd,
  event_timestamp AS committed_at
FROM \`${projectId}.analytics_lakehouse.telemetry_events_2026\`
WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
ORDER BY committed_at DESC
LIMIT 25;`;
      }
      return prev.includes('gemini-2.5-flash')
        ? prev.replace(/gemini-2\.5-flash/g, 'gemini-4-neon')
        : prev;
    });
    setQueryResult((prev) => {
      if (!prev) return prev;
      if (prev.error && /Orders was not found/i.test(prev.error)) {
        return null;
      }
      if (!Array.isArray(prev.rows)) return prev;
      const hasLegacy = prev.rows.some(
        (r) =>
          typeof r?.ai_prompt_preview === 'string' &&
          r.ai_prompt_preview.includes('gemini-2.5-flash')
      );
      if (!hasLegacy) return prev;
      return {
        ...prev,
        rows: prev.rows.map((r) =>
          typeof r?.ai_prompt_preview === 'string'
            ? {
                ...r,
                ai_prompt_preview: r.ai_prompt_preview.replace(
                  /gemini-2\.5-flash/g,
                  'gemini-4-neon'
                ),
              }
            : r
        ),
      };
    });
  }, [projectId]);
  const [bqVectorIndexType, setBqVectorIndexType] = useState('TREE_AH'); // 'TREE_AH' (ScaNN) | 'IVF'
  const [bqVectorTopK, setBqVectorTopK] = useState(10);
  const [bqForecastHorizonDays, setBqForecastHorizonDays] = useState(30);
  const [bqContinuousSink, setBqContinuousSink] = useState('PUBSUB'); // 'PUBSUB' | 'BIGTABLE' | 'VERTEX_AI'
  const [provisioningAiTable, setProvisioningAiTable] = useState(false);

  // Sub-Tab 7: Data Lineage Blast-Radius & Partition/Cluster Surgeon state
  const [lineageTargetTable, setLineageTargetTable] = useState('');
  const [lineageMaxDepth, setLineageMaxDepth] = useState(10);
  const [lineageData, setLineageData] = useState(null);
  const [loadingLineage, setLoadingLineage] = useState(false);
  const [surgeonBusy, setSurgeonBusy] = useState(false);

  const requestCrossStudioNav = useCallback(
    (destinationLabel, targetDetail, onConfirmFn) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('cloudpulse:request-cross-tab-nav', {
            detail: {
              fromStudio: 'BigQuery Capacitor Warehouse Studio',
              destinationLabel,
              targetDetail,
              onConfirm: onConfirmFn,
            },
          })
        );
      } else {
        onConfirmFn?.();
      }
    },
    []
  );

  const runLineageImpactAnalysis = useCallback(
    async (dsOverride, tblOverride, depthOverride) => {
      if (!projectId) return;
      const ds = dsOverride || selectedDatasetId || 'analytics_lakehouse';
      const tbl =
        tblOverride ||
        lineageTargetTable ||
        tables[0]?.tableId ||
        rewindTableTarget ||
        'telemetry_events_2026';
      const depth = depthOverride || lineageMaxDepth || 10;
      setLoadingLineage(true);
      try {
        const res = await axios.post(
          `/api/project/${encodeURIComponent(
            projectId
          )}/bigquery/lineage-impact-analysis`,
          {
            datasetId: ds,
            tableId: tbl,
            maxDepth: depth,
            maxProcessPerLink: 5,
          }
        );
        setLineageData(res.data || null);
        if (res.data?.tableId && !tblOverride) {
          setLineageTargetTable(res.data.tableId);
        }
      } catch (err) {
        onShowError?.(
          err.response?.data?.error ||
            'Failed to run BigQuery Data Lineage Blast-Radius analysis.'
        );
      } finally {
        setLoadingLineage(false);
      }
    },
    [
      projectId,
      selectedDatasetId,
      lineageTargetTable,
      tables,
      rewindTableTarget,
      lineageMaxDepth,
      onShowError,
    ]
  );

  useEffect(() => {
    if (activeSubTab === 'LINEAGE_BLAST_RADIUS' && projectId) {
      runLineageImpactAnalysis(
        selectedDatasetId,
        lineageTargetTable || tables[0]?.tableId || rewindTableTarget
      );
    }
  }, [activeSubTab, projectId, selectedDatasetId]);

  const handleRunPartitionClusterSurgeon = async (mode = 'PATCH_METADATA') => {
    if (!projectId || !lineageData) return;
    setSurgeonBusy(true);
    try {
      const audit = lineageData.partitionClusterAudit || {};
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/bigquery/partition-cluster-surgeon`,
        {
          datasetId: lineageData.datasetId || selectedDatasetId,
          tableId: lineageData.tableId || lineageTargetTable,
          mode,
          requirePartitionFilter: true,
          clusterFields: audit.recommendedClusterCols || [],
          ddlSql: audit.optimizedMigrationDdl || '',
        }
      );
      onShowToast?.(
        res.data?.summary ||
          'Applied Partition & Cluster Surgeon optimization.'
      );
      await fetchTables(lineageData.datasetId || selectedDatasetId);
      await runLineageImpactAnalysis(
        lineageData.datasetId || selectedDatasetId,
        lineageData.tableId || lineageTargetTable
      );
    } catch (err) {
      if (err?.message === 'USER_CANCELLED_DESTRUCTIVE_ACTION') return;
      onShowError?.(
        err.response?.data?.error ||
          'Failed to execute Partition & Cluster Surgeon.'
      );
    } finally {
      setSurgeonBusy(false);
    }
  };

  // Helper to construct partition-filter-compliant WHERE clause for any table
  const getTablePartitionWhereClause = useCallback((tblObj) => {
    const partField = tblObj?.timePartitioning?.field;
    if (!partField) return '';
    const fieldSchema = (tblObj?.schemaFields || []).find(
      (f) => f.name === partField
    );
    const fType = String(fieldSchema?.type || 'TIMESTAMP').toUpperCase();
    if (fType === 'DATE') {
      return `WHERE ${partField} >= DATE_SUB(CURRENT_DATE(), INTERVAL 30 DAY)\n`;
    }
    if (fType === 'DATETIME') {
      return `WHERE ${partField} >= DATETIME_SUB(CURRENT_DATETIME(), INTERVAL 30 DAY)\n`;
    }
    return `WHERE ${partField} >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)\n`;
  }, []);

  const copyText = (text, id) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const fetchDatasets = useCallback(async () => {
    if (!projectId) return;
    setLoadingDatasets(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/bigquery/datasets`
      );
      const list = (res.data?.datasets || []).filter(
        (d) => d?.datasetId && !String(d.datasetId).startsWith('_')
      );
      setDatasets(list);
      if (
        list.length > 0 &&
        (!selectedDatasetId || String(selectedDatasetId).startsWith('_'))
      ) {
        setSelectedDatasetId(list[0].datasetId);
      } else if (list.length === 0) {
        setSelectedDatasetId('analytics_lakehouse');
      }
    } catch (err) {
      onShowError?.(
        err.response?.data?.error || 'Failed to load BigQuery datasets.'
      );
    } finally {
      setLoadingDatasets(false);
    }
  }, [projectId, selectedDatasetId, onShowError]);

  const fetchTables = useCallback(
    async (dsId) => {
      if (!projectId || !dsId) {
        setTables([]);
        return;
      }
      setLoadingTables(true);
      try {
        const res = await axios.get(
          `/api/project/${encodeURIComponent(
            projectId
          )}/bigquery/datasets/${encodeURIComponent(dsId)}/tables`
        );
        const tbls = res.data?.tables || [];
        setTables(tbls);
        if (tbls.length > 0 && tbls[0].tableId) {
          setRewindTableTarget(tbls[0].tableId);
          setRewindCloneName(`${tbls[0].tableId}_restored`);
        }
      } catch {
        setTables([]);
      } finally {
        setLoadingTables(false);
      }
    },
    [projectId]
  );

  const fetchJobs = useCallback(async () => {
    if (!projectId) return;
    setLoadingJobs(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/bigquery/jobs`
      );
      setJobsList(res.data?.jobs || []);
    } catch {
      setJobsList([]);
    } finally {
      setLoadingJobs(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchDatasets();
    fetchJobs();
  }, [fetchDatasets, fetchJobs]);

  useEffect(() => {
    if (selectedDatasetId) {
      fetchTables(selectedDatasetId);
    }
  }, [selectedDatasetId, fetchTables]);

  // Stream 10 Live Telemetry Rows into a BigQuery Table via tabledata.insertAll
  const handleSeedTableRows = async (tableId) => {
    if (!projectId || !selectedDatasetId || !tableId) return;
    setSeedingTableId(tableId);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/bigquery/datasets/${encodeURIComponent(
          selectedDatasetId
        )}/tables/${encodeURIComponent(tableId)}/seed-rows`
      );
      onShowToast?.(
        res.data?.message ||
          `Streamed 10 live telemetry rows into ${selectedDatasetId}.${tableId}!`
      );
      await fetchTables(selectedDatasetId);
      const tblMeta = tables.find((t) => t.tableId === tableId);
      const partField =
        res.data?.partitionField || tblMeta?.timePartitioning?.field || null;
      const partPredicate = partField
        ? `${partField} >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)\n  AND `
        : '';
      const hasUserId =
        !tblMeta?.schemaFields?.length ||
        tblMeta.schemaFields.some((f) => f.name === 'user_id');
      const hasLatency =
        !tblMeta?.schemaFields?.length ||
        tblMeta.schemaFields.some((f) => f.name === 'latency_ms');

      const seededSql = hasUserId
        ? `SELECT *\nFROM \`${projectId}.${selectedDatasetId}.${tableId}\`\nWHERE ${partPredicate}user_id IN (\n  SELECT user_id\n  FROM \`${projectId}.${selectedDatasetId}.${tableId}\`\n  WHERE ${partPredicate}region = 'us-central1'\n)${
            hasLatency ? '\nORDER BY latency_ms DESC' : ''
          }\nLIMIT 15;`
        : `SELECT *\nFROM \`${projectId}.${selectedDatasetId}.${tableId}\`\n${
            partField
              ? `WHERE ${partField} >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)\n`
              : ''
          }LIMIT 15;`;
      setSqlInput(seededSql);
      await handleExecuteQuery(false, seededSql);
    } catch (err) {
      onShowError?.(
        err.response?.data?.error ||
          `Failed to stream sample rows into ${tableId}.`
      );
    } finally {
      setSeedingTableId(null);
    }
  };

  // 1-Click IAM Remediation for BigQuery Connection Service Account (bqcx-...@gcp-sa-bigquery-condel.iam.gserviceaccount.com)
  const handleGrantConnectionSaRoles = async (
    saEmail,
    roles = ['roles/aiplatform.user', 'roles/storage.objectViewer']
  ) => {
    if (!projectId || !saEmail) return;
    setGrantingConnSaIam(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/bigquery/grant-connection-sa-roles`,
        { serviceAccountEmail: saEmail, roles }
      );
      setGrantedConnSaEmail(saEmail);
      onShowToast?.(
        res.data?.message ||
          `Granted ${roles.join(' & ')} to ${saEmail}. Wait ~15–30s for IAM propagation, then re-run SQL.`
      );
    } catch (err) {
      if (err?.code === 'CLOUDPULSE_DESTRUCTIVE_CANCELLED') return;
      onShowError?.(
        err.response?.data?.error ||
          `Failed to grant IAM roles to ${saEmail}.`
      );
    } finally {
      setGrantingConnSaIam(false);
    }
  };

  // Export Live Query Rows as CSV or JSON
  const handleExportRows = (format = 'CSV') => {
    const rows = queryResult?.rows || [];
    if (rows.length === 0) return;
    let content = '';
    let mime = 'text/csv;charset=utf-8;';
    let ext = 'csv';

    if (format === 'JSON') {
      content = JSON.stringify(rows, null, 2);
      mime = 'application/json;charset=utf-8;';
      ext = 'json';
    } else {
      const cols = Object.keys(rows[0]);
      const header = cols.join(',');
      const lines = rows.map((r) =>
        cols
          .map((c) => {
            const val = String(r[c] ?? '').replace(/"/g, '""');
            return /[,"\n]/.test(val) ? `"${val}"` : val;
          })
          .join(',')
      );
      content = [header, ...lines].join('\n');
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bigquery_${projectId}_${Date.now()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast?.(`Exported ${rows.length} BigQuery rows as .${ext.toUpperCase()}!`);
  };

  // 1-Tap Live Compliance & FinOps Dataset Patch
  const handlePatchDataset = async (datasetId, patchPayload, labelDesc) => {
    setHardeningId(`${datasetId}:${labelDesc}`);
    try {
      const res = await axios.patch(
        `/api/project/${encodeURIComponent(
          projectId
        )}/bigquery/datasets/${encodeURIComponent(datasetId)}`,
        patchPayload
      );
      onShowToast?.(
        res.data?.message ||
          `Applied ${labelDesc} to BigQuery dataset ${projectId}.${datasetId}!`
      );
      await fetchDatasets();
      onRefreshGlobal?.();
    } catch (err) {
      onShowError?.(
        err.response?.data?.error ||
          `Failed to apply ${labelDesc} on ${datasetId}`
      );
    } finally {
      setHardeningId(null);
    }
  };

  // Delete Dataset with contents
  const handleDeleteDataset = async (datasetId, location) => {
    setHardeningId(`${datasetId}:DELETE`);
    try {
      const res = await axios.delete(
        `/api/project/${encodeURIComponent(projectId)}/resource`,
        {
          data: {
            resourceType: 'BigQuery Dataset',
            name: datasetId,
            region: location || 'US',
          },
        }
      );
      onShowToast?.(
        res.data?.message || `Deleted BigQuery dataset ${projectId}.${datasetId}`
      );
      if (selectedDatasetId === datasetId) {
        setSelectedDatasetId('');
      }
      await fetchDatasets();
      onRefreshGlobal?.();
    } catch (err) {
      onShowError?.(
        err.response?.data?.error || `Failed to delete dataset ${datasetId}`
      );
    } finally {
      setHardeningId(null);
    }
  };

  // Create Partitioned + Clustered Table
  const handleCreateTable = async (e) => {
    e.preventDefault();
    const targetDatasetId = selectedDatasetId || 'analytics_lakehouse';
    setCreatingTable(true);
    try {
      const clusterArr = newTableClusterCols
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 4);
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/bigquery/datasets/${encodeURIComponent(targetDatasetId)}/tables`,
        {
          tableId: newTableName,
          partitionType: newTablePartitionType,
          partitionField: newTablePartitionField,
          requirePartitionFilter: newTableRequireFilter,
          clusteringFields: clusterArr,
        }
      );
      onShowToast?.(res.data?.message || 'Created Partitioned & Clustered table!');
      setSelectedDatasetId(targetDatasetId);
      await fetchDatasets();
      await fetchTables(targetDatasetId);
    } catch (err) {
      onShowError?.(
        err.response?.data?.error || 'Failed to create BigQuery table.'
      );
    } finally {
      setCreatingTable(false);
    }
  };

  // Live 100ms elapsed timer while BigQuery Dremel is executing
  useEffect(() => {
    if (!runningQuery) {
      setQueryElapsedMs(0);
      return undefined;
    }
    const startTs = Date.now();
    setQueryElapsedMs(0);
    const id = setInterval(() => {
      setQueryElapsedMs(Date.now() - startTs);
    }, 100);
    return () => clearInterval(id);
  }, [runningQuery]);

  // Run SQL Dry-Run X-Ray or Live Query
  const handleExecuteQuery = async (isDryRun = true, sqlOverride = null) => {
    const targetSql = sqlOverride !== null ? sqlOverride : sqlInput;
    const startedAt = Date.now();
    const activeDs = datasets.find((d) => d.datasetId === selectedDatasetId);
    const statementCount = targetSql
      .split(';')
      .map((s) => s.replace(/--.*$/gm, '').trim())
      .filter(Boolean).length;
    const hasAiCall = /\b(ML\.GENERATE_TEXT|ML\.GENERATE_EMBEDDING|AI\.GENERATE|AI\.FORECAST|CREATE\s+(OR\s+REPLACE\s+)?MODEL)\b/i.test(
      targetSql
    );
    const hasExport = /\bEXPORT\s+DATA\b/i.test(targetSql);
    setRunningQuery(true);
    setRunningQueryMode(isDryRun ? 'DRY_RUN' : 'LIVE');
    setRunningQueryMeta({
      location: activeDs?.location || 'US',
      statementCount: Math.max(1, statementCount),
      isScript: statementCount > 1,
      hasAiCall,
      hasExport,
    });
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        document
          .getElementById('bigquery-live-execution-progress')
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/bigquery/query`,
        {
          sql: targetSql,
          datasetId: selectedDatasetId || '',
          location: activeDs?.location || 'US',
          dryRun: isDryRun,
          maximumBytesBilled: Math.round(
            Number(maxBytesGuardGb || 1) * 1073741824
          ),
        }
      );
      const durationMs = Math.max(18, Date.now() - startedAt);
      const enriched = { ...res.data, durationMs, executedSql: targetSql };
      setQueryResult(enriched);
      setQueryHistory((prev) => [
        {
          id: `bq-q-${Date.now()}`,
          executedAt: new Date().toLocaleTimeString(),
          durationMs,
          dryRun: isDryRun,
          ok: res.data?.ok !== false,
          blockedBySafetyGuard: Boolean(res.data?.blockedBySafetyGuard),
          totalBytesProcessed: Number(res.data?.totalBytesProcessed || 0),
          optimizedBytesEstimate: Number(res.data?.optimizedBytesEstimate || 0),
          onDemandCostUsd: Number(res.data?.onDemandCostUsd || 0),
          totalRows: Number(res.data?.totalRows || 0),
          sql: targetSql,
        },
        ...prev.slice(0, 19),
      ]);
      fetchJobs();
      if (
        !isDryRun &&
        res.data?.ok !== false &&
        /\b(CREATE|ALTER|DROP|INSERT|MERGE|DELETE|UPDATE|EXPORT\s+DATA)\b/i.test(
          targetSql
        )
      ) {
        if (selectedDatasetId) {
          fetchTables(selectedDatasetId);
        }
      }

      setTimeout(() => {
        const anchorId =
          !isDryRun && res.data?.ok !== false
            ? 'bigquery-live-rows-anchor'
            : 'bigquery-query-results-anchor';
        (
          document.getElementById(anchorId) ||
          document.getElementById('bigquery-query-results-anchor')
        )?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);

      if (res.data?.ok === false) {
        if (res.data?.blockedBySafetyGuard) {
          onShowError?.(
            `Protected by Safety Guard ($0.00 billed): Query scans ${formatBytes(
              res.data.totalBytesProcessed
            )} ($${Number(res.data.onDemandCostUsd || 0).toFixed(
              4
            )}), exceeding your ${maxBytesGuardGb} GB maximumBytesBilled cap!`
          );
        } else {
          onShowError?.(
            res.data?.error ||
              res.data?.apiNotice ||
              'BigQuery SQL query failed.'
          );
        }
        return;
      }

      if (isDryRun) {
        onShowToast?.(
          `Dry-Run X-Ray ($0.00 billed · ${durationMs}ms): ${formatBytes(
            res.data?.totalBytesProcessed
          )} ($${Number(res.data?.onDemandCostUsd || 0).toFixed(
            4
          )}) → Auto-Optimizer reduces scan by ${
            res.data?.optimizationReport?.estimatedReductionPercent || 0
          }% to ${formatBytes(res.data?.optimizedBytesEstimate)}!`
        );
      } else {
        onShowToast?.(
          `Executed live BigQuery SQL (${durationMs}ms · ${
            res.data?.totalRows || 0
          } rows returned · ${formatBytes(
            res.data?.totalBytesBilled
          )} billed · $${Number(res.data?.onDemandCostUsd || 0).toFixed(4)})`
        );
      }
    } catch (err) {
      if (err?.code === 'CLOUDPULSE_DESTRUCTIVE_CANCELLED') return;
      onShowError?.(
        err.response?.data?.error || 'BigQuery SQL execution failed.'
      );
    } finally {
      setRunningQuery(false);
      setRunningQueryMode(null);
      setRunningQueryMeta(null);
    }
  };

  // FinOps Storage & Slot Crystal Math
  const finopsComparison = useMemo(() => {
    const logicalGb = simLogicalTb * 1024;
    const activeFraction = (100 - simLongTermPct) / 100;
    const longTermFraction = simLongTermPct / 100;

    // Logical Pricing: $0.02/GB active, $0.01/GB long-term (Time-Travel is free)
    const logicalActiveCost = logicalGb * activeFraction * 0.02;
    const logicalLongTermCost = logicalGb * longTermFraction * 0.01;
    const logicalMonthlyTotal = logicalActiveCost + logicalLongTermCost;

    // Physical Pricing: $0.04/GB active compressed, $0.02/GB long-term compressed + Time-Travel + 7d Fail-Safe compressed bytes
    const compressedActiveGb = (logicalGb * activeFraction) / simCompressionRatio;
    const compressedLongTermGb =
      (logicalGb * longTermFraction) / simCompressionRatio;
    const timeTravelDays = simTimeTravelHours / 24 + 7; // Time-travel window + 7-day fail-safe
    const churnPhysicalGb =
      (logicalGb * (simDailyChurnPct / 100) * timeTravelDays) /
      simCompressionRatio;

    const physicalActiveCost =
      (compressedActiveGb + churnPhysicalGb) * 0.04;
    const physicalLongTermCost = compressedLongTermGb * 0.02;
    const physicalMonthlyTotal = physicalActiveCost + physicalLongTermCost;

    const monthlyStorageSavings = logicalMonthlyTotal - physicalMonthlyTotal;
    const savingsPct =
      logicalMonthlyTotal > 0
        ? Math.round((monthlyStorageSavings / logicalMonthlyTotal) * 100)
        : 0;

    // Compute Pricing: On-Demand ($6.25/TB) vs BigQuery Enterprise Edition Autoscaling Slots ($0.04/slot-hour baseline with 1yr commit or $0.06/slot-hr pay-as-you-go)
    const monthlyScannedTb = simDailyScannedTb * 30;
    const onDemandComputeMonthly = monthlyScannedTb * 6.25;
    // Assume 100 autoscaling slots averaging 38% utilization
    const estAutoscalingSlotsMonthly = 100 * 730 * 0.38 * 0.048;

    return {
      logicalGb: Math.round(logicalGb),
      compressedTotalGb: Math.round(
        compressedActiveGb + compressedLongTermGb + churnPhysicalGb
      ),
      churnPhysicalGb: Math.round(churnPhysicalGb),
      logicalMonthlyTotal,
      physicalMonthlyTotal,
      monthlyStorageSavings,
      savingsPct,
      onDemandComputeMonthly,
      estAutoscalingSlotsMonthly,
      computeSavingsMonthly: Math.max(
        0,
        onDemandComputeMonthly - estAutoscalingSlotsMonthly
      ),
    };
  }, [
    simLogicalTb,
    simCompressionRatio,
    simLongTermPct,
    simDailyChurnPct,
    simTimeTravelHours,
    simDailyScannedTb,
  ]);

  // Fleet KPIs
  const fleetStats = useMemo(() => {
    const total = datasets.length;
    const physicalCount = datasets.filter(
      (d) => d.storageBillingModel === 'PHYSICAL'
    ).length;
    const avgScore =
      total > 0
        ? Math.round(
            datasets.reduce((acc, d) => acc + (d.postureScore || 60), 0) / total
          )
        : 100;
    const totalTables = datasets.reduce(
      (acc, d) => acc + Number(d.tableCount || 0),
      0
    );
    return { total, physicalCount, avgScore, totalTables };
  }, [datasets]);

  const timeMachineSql = useMemo(() => {
    const ds = selectedDatasetId || 'analytics_lakehouse';
    const tbl = rewindTableTarget || 'telemetry_events_2026';
    const clone = rewindCloneName || `${tbl}_restored`;
    const activeTblObj = tables.find((t) => t.tableId === tbl);
    const partWhere = getTablePartitionWhereClause(activeTblObj);
    const intervalExpr = rewindMinutesMode
      ? 'INTERVAL 1 MINUTE'
      : `INTERVAL ${rewindHoursAgo} HOUR`;
    const diffWhere = partWhere
      ? `${partWhere.replace(/^WHERE\s+/i, 'WHERE old_snap.')}  AND live_curr.event_id IS NULL`
      : 'WHERE live_curr.event_id IS NULL';
    return {
      selectAsOf: `SELECT *\nFROM \`${projectId}.${ds}.${tbl}\`\nFOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), ${intervalExpr})\n${partWhere}LIMIT 100;`,
      zeroCopyClone: `CREATE OR REPLACE TABLE \`${projectId}.${ds}.${clone}\`\nCLONE \`${projectId}.${ds}.${tbl}\`\nFOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), ${intervalExpr});`,
      diffDeletedRows: `SELECT old_snap.*\nFROM \`${projectId}.${ds}.${tbl}\` FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), ${intervalExpr}) AS old_snap\nLEFT JOIN \`${projectId}.${ds}.${tbl}\` AS live_curr\n  USING (event_id)\n${diffWhere};`,
    };
  }, [
    projectId,
    selectedDatasetId,
    rewindTableTarget,
    rewindCloneName,
    rewindHoursAgo,
    rewindMinutesMode,
    tables,
    getTablePartitionWhereClause,
  ]);

  return (
    <div className="space-y-5">
      {/* Clean Compact Studio Header */}
      <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              BigQuery Studio
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
              {projectId}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              data-feature-id="BQ_OPEN_BIGLAKE_BTN"
              onClick={() =>
                requestCrossStudioNav(
                  'BigLake & Apache Iceberg Open Lakehouse Studio',
                  `Project: ${projectId} · Dataset: ${
                    selectedDatasetId || 'analytics_lakehouse'
                  }`,
                  () => onOpenBigLakeStudio?.()
                )
              }
              title="Open BigLake & Apache Iceberg Studio"
              className="inline-flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-zinc-500" />
              <span>BigLake →</span>
            </button>

            <button
              type="button"
              data-feature-id="BQ_OPEN_MANAGED_SPARK_BTN"
              onClick={() =>
                requestCrossStudioNav(
                  'Managed Service for Apache Spark 3.5 Studio',
                  `Dataset: ${projectId}.${
                    selectedDatasetId || 'analytics_lakehouse'
                  }`,
                  () =>
                    onNavigateTab?.(
                      'MANAGED_SPARK_STUDIO',
                      'SPARK_CONNECT_NOTEBOOKS',
                      {
                        datasetId: selectedDatasetId || '',
                      }
                    )
                )
              }
              title="Open Managed Spark 3.5 Studio"
              className="inline-flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Spark 3.5 →</span>
            </button>

            <button
              type="button"
              data-feature-id="BQ_SYNC_DATASETS_BTN"
              onClick={fetchDatasets}
              disabled={loadingDatasets}
              title="Sync live BigQuery datasets"
              className="inline-flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingDatasets ? 'animate-spin text-zinc-500 dark:text-zinc-400' : ''
                }`}
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              data-feature-id="BQ_CREATE_DATASET_BTN"
              onClick={() => onOpenProvision?.('BIGQUERY_DATASET')}
              title="Create BigQuery Dataset"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors shadow-sm cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ Create Dataset</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Live Datasets ({projectId})
            </div>
            <div className="text-lg font-black font-mono text-zinc-950 dark:text-white mt-0.5">
              {fleetStats.total}{' '}
              <span className="text-xs font-normal text-zinc-500">
                ({fleetStats.totalTables} tables)
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Physical Compressed Billing
            </div>
            <div className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
              {fleetStats.physicalCount}/{fleetStats.total || 0}{' '}
              <span className="text-xs font-normal text-zinc-500">
                datasets (-54% storage)
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Zero-Trust & FinOps Posture
            </div>
            <div className="text-lg font-black font-mono text-blue-600 dark:text-blue-400 mt-0.5">
              {fleetStats.avgScore}/100{' '}
              <span className="text-xs font-normal text-zinc-500">
                compliance score
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Point-in-Time Recovery
            </div>
            <div className="text-lg font-black font-mono text-blue-600 dark:text-blue-400 mt-0.5">
              48h–168h{' '}
              <span className="text-xs font-normal text-zinc-500">
                + 7d Fail-Safe Air-Gap
              </span>
            </div>
          </div>
        </div>

        {/* In-Studio BigQuery Navigation Tabs (Equal-Width Enterprise Grid — Stays Inside BigQuery Studio) */}
        <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>BigQuery Studio Modules (Select Module Below):</span>
            </div>
          </div>
          <div role="tablist" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {STUDIO_TABS.map((t) => {
              const Icon = t.icon || Database;
              const active = activeSubTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-feature-id={`BQ_TAB_${t.id}`}
                  onClick={() => {
                    setActiveSubTab(t.id);
                    onSubTabChange?.(t.id);
                    if (typeof window !== 'undefined') {
                      window.requestAnimationFrame(() => {
                        const el = document.getElementById('bigquery-active-subtab-anchor');
                        if (el) {
                          const rect = el.getBoundingClientRect();
                          if (rect.top < 60 || rect.top > window.innerHeight * 0.6) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }
                        }
                      });
                    }
                  }}
                  title={t.tip}
                  className={`w-full h-11 px-2.5 rounded-md text-xs font-mono font-bold border transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                    active
                      ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                      : 'bg-zinc-50 dark:bg-[#131314] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`p-1 rounded-md shrink-0 ${
                        active
                          ? 'bg-zinc-950/15 text-zinc-950'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{t.shortLabel || t.label}</span>
                  </div>
                  {t.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${
                        active
                          ? 'bg-zinc-950/15 text-zinc-950'
                          : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500'
                      }`}
                    >
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div id="bigquery-active-subtab-anchor" className="scroll-mt-24" />

      {/* =================================================================== */}
      {/* TAB 1: DATASET FLEET, ZERO-TRUST GOVERNANCE & 1-TAP HARDENER        */}
      {/* =================================================================== */}
      {activeSubTab === 'DATASETS' && (
        <div className="space-y-4">
          {datasets.length === 0 ? (
            <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 text-center space-y-3">
              <Database className="w-8 h-8 text-zinc-500 dark:text-zinc-400 mx-auto opacity-80" />
              <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                No BigQuery Datasets Provisioned Yet in{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  {projectId}
                </code>
              </div>
              <p className="text-xs text-zinc-500 max-w-xl mx-auto">
                Launch a compliant BigQuery Analytical Lakehouse using our 1-Tap{' '}
                <strong>SEC 17a-4 Financial Ledger</strong>,{' '}
                <strong>GDPR EU Sovereign</strong>,{' '}
                <strong>HIPAA/SOC2</strong>, or{' '}
                <strong>AI Vector &amp; BigLake Iceberg</strong> blueprints.
              </p>
              <button
                type="button"
                onClick={() => onOpenProvision?.('BIGQUERY_DATASET')}
                title="Provision your first compliant BigQuery dataset in seconds"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md px-4 py-2.5 text-xs font-bold shadow-sm cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Launch BigQuery Compliance & Lakehouse Editor</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {datasets.map((ds) => {
                const isPhysical = ds.storageBillingModel === 'PHYSICAL';
                const hasPartitionTtl = Number(ds.defaultPartitionExpirationDays) > 0;
                const isBankerRounding =
                  ds.defaultRoundingMode === 'ROUND_HALF_EVEN';
                const isDeletingDataset = hardeningId === `delete-${ds.datasetId}`;
                return (
                  <div
                    key={ds.datasetId}
                    className={`relative overflow-hidden border rounded-2xl p-5 shadow-sm space-y-4 transition-all ${
                      isDeletingDataset
                        ? 'border-red-500/40 bg-red-500/[0.04] opacity-55 grayscale select-none pointer-events-none'
                        : 'bg-white dark:bg-[#202124] border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {isDeletingDataset && (
                      <div className="absolute top-0 left-0 right-0 h-1 bg-red-500/20 overflow-hidden">
                        <div className="h-full w-1/2 bg-red-500 animate-pulse" />
                      </div>
                    )}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-mono text-sm font-black ${
                              isDeletingDataset
                                ? 'line-through text-zinc-400'
                                : 'text-zinc-950 dark:text-white'
                            }`}
                          >
                            {projectId}.{ds.datasetId}
                          </span>
                          {isDeletingDataset && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-red-500/20 text-red-500 border border-red-500/35 inline-flex items-center gap-1">
                              <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                              <span>DELETING DATASET…</span>
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                            {ds.location}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                              isPhysical
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                            }`}
                          >
                            {isPhysical
                              ? 'PHYSICAL COMPRESSED BILLING'
                              : 'LOGICAL UNCOMPRESSED BILLING'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30">
                            {ds.maxTimeTravelHours}h Time-Travel
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                            {ds.tableCount} Table(s)
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              ds.postureScore >= 80
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            Posture {ds.postureScore}/100
                          </span>
                        </div>
                        {ds.description && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {ds.description}
                          </p>
                        )}
                      </div>

                      {/* 1-Tap Live Compliance & FinOps Hardening Actions */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {(!isPhysical || !hasPartitionTtl || !isBankerRounding) && (
                          <button
                            type="button"
                            disabled={Boolean(hardeningId)}
                            onClick={() =>
                              handlePatchDataset(
                                ds.datasetId,
                                {
                                  storageBillingModel: 'PHYSICAL',
                                  defaultPartitionExpirationDays:
                                    ds.defaultPartitionExpirationDays > 0
                                      ? ds.defaultPartitionExpirationDays
                                      : 90,
                                  defaultRoundingMode: 'ROUND_HALF_EVEN',
                                  labels: {
                                    ...(ds.labels || {}),
                                    finops_tier: 'physical_capacitor',
                                    governance: 'zero_trust_hardened',
                                  },
                                },
                                'Full Zero-Trust & FinOps Suite (Physical + 90d TTL + Banker Rounding)'
                              )
                            }
                            title="Apply Physical Compressed Billing, 90-Day Partition TTL, IEEE 754 Banker Rounding, and FinOps Attribution Labels in 1 click"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span>1-Tap Full Harden (100/100)</span>
                          </button>
                        )}
                        {!isPhysical && (
                          <button
                            type="button"
                            disabled={Boolean(hardeningId)}
                            onClick={() =>
                              handlePatchDataset(
                                ds.datasetId,
                                { storageBillingModel: 'PHYSICAL' },
                                'Physical Compressed Billing'
                              )
                            }
                            title="Switch dataset storageBillingModel from LOGICAL to PHYSICAL compressed bytes to save 50%-75% on high-compression tables"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 transition-colors cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>1-Tap Physical Billing (-54%)</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={Boolean(hardeningId)}
                          onClick={() =>
                            handlePatchDataset(
                              ds.datasetId,
                              {
                                maxTimeTravelHours:
                                  ds.maxTimeTravelHours === 48 ? 168 : 48,
                              },
                              'Time-Travel Window Toggle'
                            )
                          }
                          title={
                            ds.maxTimeTravelHours === 48
                              ? 'Expand Time-Travel window to maximum 168 hours (7 days)'
                              : 'Trim Time-Travel window to 48 hours (2 days) to minimize physical time-travel storage overhead'
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-semibold bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 transition-colors cursor-pointer"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {ds.maxTimeTravelHours === 48
                              ? 'Expand to 168h (7d) Time-Travel'
                              : 'Trim to 48h Time-Travel'}
                          </span>
                        </button>

                        {!hasPartitionTtl && (
                          <button
                            type="button"
                            disabled={Boolean(hardeningId)}
                            onClick={() =>
                              handlePatchDataset(
                                ds.datasetId,
                                { defaultPartitionExpirationDays: 90 },
                                '90-Day Partition Auto-Expiration'
                              )
                            }
                            title="Enforce a 90-day defaultPartitionExpirationMs on this dataset so old partitions automatically expire"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-semibold bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-500/30 transition-colors cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Enforce 90d Partition TTL</span>
                          </button>
                        )}

                        {!isBankerRounding && (
                          <button
                            type="button"
                            disabled={Boolean(hardeningId)}
                            onClick={() =>
                              handlePatchDataset(
                                ds.datasetId,
                                { defaultRoundingMode: 'ROUND_HALF_EVEN' },
                                'IEEE 754 Banker Rounding (ROUND_HALF_EVEN)'
                              )
                            }
                            title="Set defaultRoundingMode=ROUND_HALF_EVEN (Banker's Rounding) for GAAP/FINRA financial NUMERIC precision"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-semibold bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 transition-colors cursor-pointer"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                            <span>Set ROUND_HALF_EVEN</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDatasetId(ds.datasetId);
                            setActiveSubTab('TABLES_SQL');
                            if (typeof window !== 'undefined') {
                              window.requestAnimationFrame(() => {
                                document
                                  .getElementById('bigquery-active-subtab-anchor')
                                  ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                              });
                            }
                          }}
                          title={`Explore tables & run Dry-Run SQL Cost Estimator in ${ds.datasetId}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono font-semibold bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 transition-colors cursor-pointer"
                        >
                          <Layers className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                          <span>Tables & SQL X-Ray</span>
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(hardeningId)}
                          onClick={() =>
                            handleDeleteDataset(ds.datasetId, ds.location)
                          }
                          title={`Delete BigQuery dataset ${projectId}.${ds.datasetId} (including tables)`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-mono font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30 transition-colors cursor-pointer disabled:opacity-55"
                        >
                          {isDeletingDataset ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isDeletingDataset ? 'Deleting…' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs font-mono">
                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                        <div className="text-[10px] text-zinc-500">
                          Partition TTL
                        </div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          {ds.defaultPartitionExpirationDays > 0
                            ? `${ds.defaultPartitionExpirationDays} Days`
                            : 'Never Expire'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                        <div className="text-[10px] text-zinc-500">
                          Table TTL
                        </div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          {ds.defaultTableExpirationDays > 0
                            ? `${ds.defaultTableExpirationDays} Days`
                            : 'Never Expire'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                        <div className="text-[10px] text-zinc-500">
                          Rounding Mode
                        </div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {ds.defaultRoundingMode}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                        <div className="text-[10px] text-zinc-500">
                          Encryption
                        </div>
                        <div className="font-bold text-emerald-600 dark:text-emerald-400 truncate">
                          {ds.kmsKeyName ? 'Cloud KMS CMEK' : 'Google AES-256'}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                        <div className="text-[10px] text-zinc-500">
                          Attribution Labels
                        </div>
                        <div className="font-bold text-blue-600 dark:text-blue-400 truncate">
                          {Object.entries(ds.labels || {})
                            .map(([k, v]) => `${k}=${v}`)
                            .join(', ') || 'datacloud=antigravity'}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: FULL-WIDTH SQL WORKBENCH + COLLAPSIBLE TABLE DESIGNER DRAWER */}
      {/* =================================================================== */}
      {activeSubTab === 'TABLES_SQL' && (
        <div className="space-y-4">
          {/* Compact Full-Width Dataset & Live Tables Bar + On-Demand Table Designer Toggle */}
          <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wide text-zinc-500">
                  Dataset:
                </span>
                <select
                  value={selectedDatasetId || 'analytics_lakehouse'}
                  onChange={(e) => setSelectedDatasetId(e.target.value)}
                  className="bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-700 rounded-md px-2.5 py-1 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                >
                  {datasets.length === 0 && (
                    <option value="analytics_lakehouse">
                      analytics_lakehouse (US · Auto-Provision)
                    </option>
                  )}
                  {datasets.map((d) => (
                    <option key={d.datasetId} value={d.datasetId}>
                      {d.datasetId} ({d.location})
                    </option>
                  ))}
                </select>
                {tables.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    {tables.slice(0, 6).map((t) => (
                      <button
                        key={t.tableId}
                        type="button"
                        onClick={() => {
                          const partWhere = getTablePartitionWhereClause(t);
                          setSqlInput(
                            `SELECT *\nFROM \`${projectId}.${selectedDatasetId}.${t.tableId}\`\n${partWhere}LIMIT 100;`
                          );
                        }}
                        title={`Load SELECT * from ${selectedDatasetId}.${t.tableId}`}
                        className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 cursor-pointer"
                      >
                        {t.tableId}
                      </button>
                    ))}
                    {tables.length > 6 && (
                      <span className="text-[10.5px] font-mono text-zinc-500">
                        +{tables.length - 6} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowTableDesignerDrawer((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                  showTableDesignerDrawer
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                    : 'bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {showTableDesignerDrawer
                    ? 'Hide Table Designer & Schema'
                    : `Tables & Schema Designer (${tables.length})`}
                </span>
              </button>
            </div>

            {/* Collapsible Partitioned + Clustered Table Explorer & Creator (Full Width when open) */}
            {showTableDesignerDrawer && (
            <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold font-mono uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                  <span>Partitioned &amp; Clustered Table Designer</span>
                </div>
              </div>

              <form onSubmit={handleCreateTable} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500 mb-1">
                      Table Name
                    </label>
                    <input
                      type="text"
                      value={newTableName}
                      onChange={(e) => setNewTableName(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500 mb-1">
                      Time Partitioning Granularity
                    </label>
                    <select
                      value={newTablePartitionType}
                      onChange={(e) => setNewTablePartitionType(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                    >
                      <option value="DAY">DAY (event_timestamp)</option>
                      <option value="HOUR">HOUR (event_timestamp)</option>
                      <option value="MONTH">MONTH (event_timestamp)</option>
                      <option value="NONE">Unpartitioned</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono text-zinc-500 mb-1">
                      Clustering Columns (Up to 4 sorted keys)
                    </label>
                    <input
                      type="text"
                      value={newTableClusterCols}
                      onChange={(e) => setNewTableClusterCols(e.target.value)}
                      placeholder="region,user_id"
                      className="w-full bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 text-xs font-mono text-zinc-700 dark:text-zinc-300 cursor-pointer p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 w-full">
                      <input
                        type="checkbox"
                        checked={newTableRequireFilter}
                        onChange={(e) =>
                          setNewTableRequireFilter(e.target.checked)
                        }
                      />
                      <span className="text-[11px]">
                        Enforce{' '}
                        <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                          requirePartitionFilter
                        </code>
                      </span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingTable}
                  title="Create a real Partitioned + Clustered analytical table in the selected dataset with TIMESTAMP, NUMERIC, and JSON columns"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-md py-2 text-xs font-mono font-bold transition-colors cursor-pointer"
                >
                  {creatingTable
                    ? 'Creating Partitioned Table...'
                    : `+ Create Partitioned & Clustered Table in ${
                        selectedDatasetId || 'analytics_lakehouse'
                      }`}
                </button>
              </form>

              {/* Live Tables List */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                <div className="text-[11px] font-mono font-bold text-zinc-500">
                  Live Tables in{' '}
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    {selectedDatasetId || 'none'}
                  </code>{' '}
                  ({tables.length})
                </div>
                {loadingTables ? (
                  <div className="text-xs font-mono text-zinc-400 animate-pulse py-3">
                    Loading table schemas & partition metadata...
                  </div>
                ) : tables.length === 0 ? (
                  <div className="text-xs text-zinc-500 py-2">
                    No tables in this dataset yet — click the button above to seed a Partitioned + Clustered analytical table.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {tables.map((t) => {
                      const isSchemaOpen = expandedSchemaTableId === t.tableId;
                      const isSeeding = seedingTableId === t.tableId;
                      return (
                        <div
                          key={t.tableId}
                          className="p-2.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 text-xs font-mono space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const nextOpen = isSchemaOpen ? null : t.tableId;
                                setExpandedSchemaTableId(nextOpen);
                                if (nextOpen) {
                                  setSelectedSchemaCols(
                                    (t.schemaFields || [])
                                      .slice(0, 4)
                                      .map((f) => f.name)
                                  );
                                }
                              }}
                              className="inline-flex items-center gap-1 font-bold text-zinc-900 dark:text-zinc-100 hover:text-blue-600 dark:hover:text-blue-400 truncate cursor-pointer"
                              title="Click to inspect live table schema and insert column pills"
                            >
                              {isSchemaOpen ? (
                                <ChevronDown className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              )}
                              <span className="truncate">{t.tableId}</span>
                            </button>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 shrink-0">
                              {t.timePartitioning?.type
                                ? `PARTITIONED (${t.timePartitioning.type})`
                                : t.type}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[10px] text-zinc-500">
                            <span>
                              Cluster:{' '}
                              {(t.clustering || []).join(', ') || 'None'}
                            </span>
                            <span>
                              {t.numRows} rows · {formatBytes(t.numBytes)}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                const nextOpen = isSchemaOpen ? null : t.tableId;
                                setExpandedSchemaTableId(nextOpen);
                                if (nextOpen) {
                                  setSelectedSchemaCols(
                                    (t.schemaFields || [])
                                      .slice(0, 4)
                                      .map((f) => f.name)
                                  );
                                }
                              }}
                              className="px-2 py-1 rounded bg-zinc-200/80 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-[10px] font-bold cursor-pointer"
                            >
                              {isSchemaOpen
                                ? 'Hide Schema'
                                : `Schema (${(t.schemaFields || []).length} cols)`}
                            </button>
                            <button
                              type="button"
                              disabled={isSeeding}
                              onClick={() => handleSeedTableRows(t.tableId)}
                              title="Stream 10 live telemetry rows into this table via bigquery.tabledata.insertAll and execute a live query"
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10px] font-bold cursor-pointer"
                            >
                              {isSeeding
                                ? 'Streaming 10 Rows...'
                                : '+ Seed 10 Live Rows'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLineageTargetTable(t.tableId);
                                setActiveSubTab('LINEAGE_BLAST_RADIUS');
                                runLineageImpactAnalysis(
                                  selectedDatasetId,
                                  t.tableId
                                );
                              }}
                              className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold cursor-pointer"
                              title={`Analyze downstream Data Lineage Blast Radius and Partition/Cluster posture for ${projectId}.${selectedDatasetId}.${t.tableId}`}
                            >
                              Blast Radius →
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                requestCrossStudioNav(
                                  'Managed Service for Apache Spark 3.5 Studio',
                                  `Table: ${projectId}.${selectedDatasetId}.${t.tableId}`,
                                  () =>
                                    onNavigateTab?.(
                                      'MANAGED_SPARK_STUDIO',
                                      'SPARK_CONNECT_NOTEBOOKS',
                                      {
                                        datasetId: selectedDatasetId,
                                        tableId: t.tableId,
                                      }
                                    )
                                )
                              }
                              className="px-2 py-1 rounded bg-orange-500/15 hover:bg-orange-500/25 text-orange-700 dark:text-orange-300 border border-orange-500/30 text-[10px] font-bold cursor-pointer"
                              title={`Introspect ${projectId}.${selectedDatasetId}.${t.tableId} in Managed Spark 3.5 & generate a schema-verified PySpark script`}
                            >
                              PySpark 3.5 →
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const partWhere = getTablePartitionWhereClause(t);
                                const tblSql = `SELECT *\nFROM \`${projectId}.${selectedDatasetId}.${t.tableId}\`\n${partWhere}LIMIT 25;`;
                                setSqlInput(tblSql);
                                handleExecuteQuery(true, tblSql);
                              }}
                              className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer ml-auto"
                            >
                              Dry-Run Table →
                            </button>
                          </div>

                          {/* Expandable Live Column Schema & 1-Click Column Pill Builder */}
                          {isSchemaOpen && (
                            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                              <div className="text-[10px] text-zinc-500 flex items-center justify-between">
                                <span>
                                  Click column pills to toggle ({selectedSchemaCols.length}{' '}
                                  selected):
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cols =
                                      selectedSchemaCols.length > 0
                                        ? selectedSchemaCols
                                        : (t.schemaFields || [])
                                            .slice(0, 5)
                                            .map((f) => f.name);
                                    const partWhere =
                                      getTablePartitionWhereClause(t);
                                    const prunedSql = `SELECT\n  ${
                                      cols.length > 0 ? cols.join(',\n  ') : '*'
                                    }\nFROM \`${projectId}.${selectedDatasetId}.${t.tableId}\`\n${partWhere}LIMIT 25;`;
                                    setSqlInput(prunedSql);
                                    handleExecuteQuery(true, prunedSql);
                                  }}
                                  className="text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer"
                                >
                                  Build Pruned SELECT ({selectedSchemaCols.length || 5} cols) →
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {(t.schemaFields || []).map((f) => {
                                  const isSelectedCol = selectedSchemaCols.includes(
                                    f.name
                                  );
                                  return (
                                    <button
                                      key={f.name}
                                      type="button"
                                      onClick={() => {
                                        const nextCols = isSelectedCol
                                          ? selectedSchemaCols.filter(
                                              (c) => c !== f.name
                                            )
                                          : [...selectedSchemaCols, f.name];
                                        setSelectedSchemaCols(nextCols);
                                        const partWhere =
                                          getTablePartitionWhereClause(t);
                                        const nextSql = `SELECT\n  ${
                                          nextCols.length > 0
                                            ? nextCols.join(',\n  ')
                                            : '*'
                                        }\nFROM \`${projectId}.${selectedDatasetId}.${t.tableId}\`\n${partWhere}LIMIT 25;`;
                                        setSqlInput(nextSql);
                                      }}
                                      title={
                                        f.description || `${f.name} (${f.type})`
                                      }
                                      className={`px-1.5 py-0.5 rounded border text-[10px] inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                        isSelectedCol
                                          ? 'bg-blue-500/15 border-blue-500 text-blue-700 dark:text-blue-300'
                                          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-blue-500/50'
                                      }`}
                                    >
                                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                                        {f.name}
                                      </span>
                                      <span className="text-[9px] text-blue-600 dark:text-blue-400">
                                        {f.type}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            )}
          </div>

          {/* Full-Width Dry-Run SQL Cost Estimator, Auto-Optimizer & Live Results */}
          <div className="space-y-4">
            <div
              id="bigquery-sql-workbench-card"
              className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3.5 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold font-mono uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      SQL Pre-Execution Cost Estimator (Dry-Run) &amp; Automatic Optimizer
                    </span>
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    Validates scanned bytes via{' '}
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      jobs.query(dryRun=true)
                    </code>{' '}
                    before spending $0.01 and auto-rewrites SQL per Google Cloud BigQuery optimization rules.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[10px] font-mono text-zinc-500">
                    Safety Guard (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      maximumBytesBilled
                    </code>
                    ):
                  </label>
                  <select
                    value={maxBytesGuardGb}
                    onChange={(e) => setMaxBytesGuardGb(Number(e.target.value))}
                    className="bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-xs font-mono"
                  >
                    <option value={0.1}>100 MB Max Cap</option>
                    <option value={1}>1 GB Max Cap ($0.006)</option>
                    <option value={10}>10 GB Max Cap ($0.06)</option>
                    <option value={100}>100 GB Max Cap ($0.62)</option>
                  </select>
                </div>
              </div>

              {/* Sample Preset Buttons */}
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_UNOPTIMIZED_QUERIES.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setSqlInput(q.sql)}
                    title={`Load sample SQL query: ${q.label}`}
                    className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-blue-500/15 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 transition-colors cursor-pointer"
                  >
                    {q.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={7}
                value={sqlInput}
                onChange={(e) => setSqlInput(e.target.value)}
                className="w-full bg-white dark:bg-zinc-950 text-emerald-700 dark:text-emerald-300 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-xs font-mono focus:outline-none focus:border-blue-500"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={runningQuery}
                    onClick={() => handleExecuteQuery(true)}
                    title="Run a $0.00 BigQuery Dry-Run X-Ray + Automatic SQL Optimization Pass"
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-md px-3.5 py-2 text-xs font-mono font-bold transition-colors cursor-pointer"
                  >
                    {runningQueryMode === 'DRY_RUN' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {runningQueryMode === 'DRY_RUN'
                        ? `Scanning Metadata (${(queryElapsedMs / 1000).toFixed(1)}s)...`
                        : '1. Dry-Run X-Ray & Auto-Optimize ($0.00)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={runningQuery}
                    onClick={() => handleExecuteQuery(false)}
                    title={`Execute live BigQuery SQL query protected by maximumBytesBilled=${maxBytesGuardGb < 1 ? `${Math.round(maxBytesGuardGb * 1024)} MB` : `${maxBytesGuardGb} GB`} circuit-breaker`}
                    className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white rounded-md px-3.5 py-2 text-xs font-mono font-bold transition-colors cursor-pointer"
                  >
                    {runningQueryMode === 'LIVE' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {runningQueryMode === 'LIVE'
                        ? `Executing Live SQL (${(queryElapsedMs / 1000).toFixed(1)}s)...`
                        : `2. Execute Live SQL (${maxBytesGuardGb < 1 ? `${Math.round(maxBytesGuardGb * 1024)} MB` : `${maxBytesGuardGb} GB`} Cap)`}
                    </span>
                  </button>

                  {queryHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowQueryHistoryDrawer((v) => !v)}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 text-xs font-mono font-bold cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5 text-blue-500" />
                      <span>History ({queryHistory.length})</span>
                    </button>
                  )}
                </div>

                {queryResult?.optimizationReport?.optimizedSql &&
                  queryResult.optimizationReport.optimizedSql.trim() !==
                    sqlInput.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextSql =
                          queryResult.optimizationReport.optimizedSql;
                        setSqlInput(nextSql);
                        onShowToast?.(
                          'Applied Auto-Optimized SQL to editor — running Dry-Run verification ($0.00)...'
                        );
                        handleExecuteQuery(true, nextSql);
                      }}
                      title="Replace editor SQL with the automatically optimized SQL query and verify via Dry-Run"
                      className="inline-flex items-center gap-1.5 bg-blue-500/15 hover:bg-blue-500/25 text-blue-600 dark:text-blue-400 border border-blue-500/30 rounded-md px-3 py-2 text-xs font-mono font-bold transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>Apply Optimized SQL</span>
                    </button>
                  )}
              </div>

              {/* Live BigQuery Dremel Execution Flight-Card (shown immediately while running) */}
              {runningQuery && (
                <div
                  id="bigquery-live-execution-progress"
                  className="p-3.5 rounded-xl bg-emerald-500/[0.06] dark:bg-emerald-500/[0.09] border border-emerald-500/35 space-y-2.5 text-xs font-mono scroll-mt-20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                      <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                      <span>
                        {runningQueryMode === 'DRY_RUN'
                          ? 'Running $0.00 BigQuery Dry-Run X-Ray & Capacitor Cost Estimation...'
                          : runningQueryMeta?.hasAiCall
                          ? 'Executing Live BigQuery AI / Gemini 4 Pipeline on Dremel...'
                          : runningQueryMeta?.isScript
                          ? `Executing ${runningQueryMeta.statementCount}-Statement BigQuery SQL Script...`
                          : 'Executing Live BigQuery SQL Job on Dremel...'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
                        {(queryElapsedMs / 1000).toFixed(1)}s elapsed
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                        {runningQueryMeta?.location || 'US'} · Guard {maxBytesGuardGb} GB
                      </span>
                    </div>
                  </div>

                  {/* Animated Progress Strip */}
                  <div className="h-1.5 w-full rounded-full bg-emerald-500/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-blue-500 to-emerald-400 transition-all duration-300 animate-pulse"
                      style={{
                        width: `${Math.min(
                          94,
                          Math.max(12, Math.round((queryElapsedMs / 12000) * 100))
                        )}%`,
                      }}
                    />
                  </div>

                  {/* 4-Stage Real-Time Execution Stepper */}
                  {(() => {
                    const sec = queryElapsedMs / 1000;
                    const activeStep =
                      runningQueryMode === 'DRY_RUN'
                        ? sec < 0.8
                          ? 0
                          : 1
                        : sec < 1.2
                        ? 0
                        : sec < 3.5
                        ? 1
                        : sec < 8
                        ? 2
                        : 3;
                    const steps = [
                      `1. Safety Guard (${maxBytesGuardGb} GB Cap)`,
                      `2. Dremel Job Submit (${runningQueryMeta?.location || 'US'})`,
                      runningQueryMeta?.hasAiCall
                        ? '3. Gemini 4 / Remote Model Inference'
                        : runningQueryMeta?.hasExport
                        ? '3. Table Materialize & GCS Export'
                        : '3. Capacitor Columnar Scan',
                      '4. Streaming Rows & Slot Telemetry',
                    ];
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 pt-0.5">
                        {steps.map((label, idx) => {
                          const done = idx < activeStep;
                          const current = idx === activeStep;
                          return (
                            <div
                              key={label}
                              className={`px-2 py-1.5 rounded-lg border text-[10.5px] flex items-center gap-1.5 transition-colors ${
                                done
                                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                                  : current
                                  ? 'bg-blue-500/15 border-blue-500/40 text-blue-700 dark:text-blue-300 font-bold'
                                  : 'bg-zinc-100/60 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-500" />
                              ) : current ? (
                                <RefreshCw className="w-3 h-3 shrink-0 animate-spin text-blue-500" />
                              ) : (
                                <Clock className="w-3 h-3 shrink-0 opacity-60" />
                              )}
                              <span className="truncate">{label}</span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {(runningQueryMeta?.hasAiCall || runningQueryMeta?.isScript) && (
                    <div className="text-[10.5px] text-zinc-600 dark:text-zinc-400">
                      Multi-statement scripts &amp; BigQuery AI (<code className="text-emerald-600 dark:text-emerald-400">ML.GENERATE_TEXT</code> / <code className="text-emerald-600 dark:text-emerald-400">EXPORT DATA</code>) execute sequentially on Google Cloud Dremel and typically complete in 8–25 seconds.
                    </div>
                  )}
                </div>
              )}

              {/* Session Query Audit Trail & Cost History Drawer */}
              {showQueryHistoryDrawer && queryHistory.length > 0 && (
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">
                      Session SQL Execution &amp; Dry-Run History ({queryHistory.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowQueryHistoryDrawer(false)}
                      className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <span>Close</span>
                      <X className="w-3 h-3 shrink-0" />
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {queryHistory.map((h) => (
                      <div
                        key={h.id}
                        className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                              h.blockedBySafetyGuard
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : !h.ok
                                ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                : h.dryRun
                                ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {h.blockedBySafetyGuard
                              ? 'GUARD BLOCK'
                              : !h.ok
                              ? 'ERROR'
                              : h.dryRun
                              ? 'DRY-RUN'
                              : `LIVE (${h.totalRows}r)`}
                          </span>
                          <span className="text-[10.5px] text-zinc-500 shrink-0">
                            {h.executedAt} · {h.durationMs}ms
                          </span>
                          <span className="text-[10.5px] font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                            {formatBytes(h.totalBytesProcessed)} (${h.onDemandCostUsd.toFixed(4)})
                          </span>
                          <code className="text-[10px] text-zinc-500 truncate max-w-xs">
                            {h.sql.replace(/\s+/g, ' ')}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSqlInput(h.sql);
                            setShowQueryHistoryDrawer(false);
                          }}
                          className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[10px] font-bold cursor-pointer shrink-0"
                        >
                          Load SQL
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dry-Run & Optimizer Report Output */}
              {queryResult && (() => {
                const capBytes = Math.round(Number(maxBytesGuardGb || 1) * 1073741824);
                const capLabel =
                  maxBytesGuardGb < 1
                    ? `${Math.round(maxBytesGuardGb * 1024)} MB`
                    : `${maxBytesGuardGb} GB`;
                const scanBytes = Number(queryResult.totalBytesProcessed || 0);
                const dryRunExceedsCap = Boolean(
                  queryResult.dryRun && queryResult.ok !== false && scanBytes > capBytes
                );
                const nextSafeCapGb =
                  scanBytes <= 1073741824 ? 1 : scanBytes <= 10 * 1073741824 ? 10 : 100;
                return (
                <div
                  id="bigquery-query-results-anchor"
                  className="space-y-3 pt-3 border-t border-zinc-200 dark:border-zinc-800 scroll-mt-20"
                >
                  {/* Live Safety Guard Cap Evaluation Banner on Dry-Run */}
                  {queryResult.dryRun && queryResult.ok !== false && (
                    <div
                      className={`px-3 py-2 rounded-lg border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
                        dryRunExceedsCap
                          ? 'bg-amber-500/10 border-amber-500/45 text-amber-900 dark:text-amber-200'
                          : 'bg-emerald-500/[0.07] border-emerald-500/35 text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {dryRunExceedsCap ? (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                            <span>
                              Exceeds {capLabel} Safety Guard ({formatBytes(scanBytes)} &gt; {capLabel}) — Live SQL will be blocked at $0.00 billed unless you optimize or raise the cap.
                            </span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                            <span>
                              Within {capLabel} Safety Guard ({formatBytes(scanBytes)} / {capLabel}) — safe for Live Execution.
                            </span>
                          </>
                        )}
                      </span>
                      {dryRunExceedsCap && nextSafeCapGb > maxBytesGuardGb && (
                        <button
                          type="button"
                          onClick={() => setMaxBytesGuardGb(nextSafeCapGb)}
                          className="px-2.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-950 dark:text-amber-100 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          Raise Cap to {nextSafeCapGb} GB
                        </button>
                      )}
                    </div>
                  )}

                  {/* Safety Guard Circuit-Breaker or SQL Error Banner */}
                  {queryResult.ok === false && (
                    <div
                      className={`p-3.5 rounded-xl border text-xs font-mono space-y-2 ${
                        queryResult.blockedBySafetyGuard
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-900 dark:text-amber-200'
                          : 'bg-red-500/10 border-red-500/40 text-red-900 dark:text-red-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>
                            {queryResult.blockedBySafetyGuard
                              ? `SAFETY GUARD CIRCUIT-BREAKER TRIGGERED ($0.00 Billed) — Blocked ${formatBytes(
                                  queryResult.totalBytesProcessed
                                )} Scan (> ${maxBytesGuardGb} GB Cap)`
                              : 'BIGQUERY SQL / API EXECUTION ERROR ($0.00 Billed)'}
                          </span>
                        </span>
                        {queryResult.blockedBySafetyGuard && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {queryResult.optimizationReport?.optimizedSql &&
                              queryResult.optimizationReport.optimizedSql.trim() !==
                                sqlInput.trim() && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextSql =
                                      queryResult.optimizationReport.optimizedSql;
                                    setSqlInput(nextSql);
                                    handleExecuteQuery(true, nextSql);
                                  }}
                                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Apply Optimized SQL ({formatBytes(queryResult.optimizedBytesEstimate)})
                                </button>
                              )}
                            <button
                              type="button"
                              onClick={() => {
                                setMaxBytesGuardGb(100);
                                onShowToast?.(
                                  'Raised Safety Guard cap to 100 GB — click "2. Execute Live SQL" if you wish to run this scan.'
                                );
                              }}
                              className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Raise Safety Cap to 100 GB
                            </button>
                          </div>
                        )}
                      </div>
                      <div className="text-[11px] opacity-90 break-words">
                        {queryResult.error || queryResult.apiNotice}
                      </div>
                      {(() => {
                        const errText = String(queryResult.error || queryResult.apiNotice || '');
                        const saMatch = errText.match(
                          /([a-z0-9._-]+@gcp-sa-bigquery-condel\.iam\.gserviceaccount\.com)/i
                        );
                        if (!saMatch) return null;
                        const detectedSa = saMatch[1];
                        const isGranted = grantedConnSaEmail === detectedSa;
                        return (
                          <div className="mt-2 pt-2.5 border-t border-red-500/25 flex flex-wrap items-center justify-between gap-2.5">
                            <div className="text-[11px] text-zinc-800 dark:text-zinc-200 space-y-0.5">
                              <div className="font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  BigQuery Connection Service Account Missing AI / GCS IAM Roles
                                </span>
                              </div>
                              <div className="text-[10px] opacity-85">
                                Grant <span className="font-bold">roles/aiplatform.user</span> (Agent Platform User) &amp;{' '}
                                <span className="font-bold">roles/storage.objectViewer</span> to{' '}
                                <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10">
                                  {detectedSa}
                                </code>
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={grantingConnSaIam}
                                onClick={() =>
                                  handleGrantConnectionSaRoles(detectedSa, [
                                    'roles/aiplatform.user',
                                    'roles/storage.objectViewer',
                                  ])
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer transition-colors"
                              >
                                {grantingConnSaIam ? (
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : isGranted ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : (
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {grantingConnSaIam
                                    ? 'Granting IAM Roles...'
                                    : isGranted
                                    ? 'IAM Granted — Re-Grant if Needed'
                                    : '1-Click Grant Agent Platform User + GCS Viewer'}
                                </span>
                              </button>
                              {isGranted && (
                                <button
                                  type="button"
                                  disabled={runningQuery}
                                  onClick={() => handleExecuteQuery(false)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer transition-colors"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                  <span>Re-Run SQL Now</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-xl bg-red-500/[0.06] border border-red-500/25">
                      <div className="text-[10px] font-mono uppercase text-red-500">
                        Unoptimized Scan &amp; Cost
                      </div>
                      <div className="text-sm font-black font-mono text-zinc-900 dark:text-white mt-0.5">
                        {formatBytes(queryResult.totalBytesProcessed)} · $
                        {Number(queryResult.onDemandCostUsd || 0).toFixed(4)}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/30">
                      <div className="text-[10px] font-mono uppercase text-emerald-600 dark:text-emerald-400 flex items-center justify-between gap-1">
                        <span>
                          After Auto-Optimizer (
                          -{queryResult.optimizationReport?.estimatedReductionPercent || 0}
                          %)
                        </span>
                        {queryResult.optimizationReport?.verifiedByBigQueryDryRun && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-emerald-500/20 text-[9px] font-extrabold">
                            <Check className="w-2.5 h-2.5 shrink-0" />
                            <span>BQ Verified</span>
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {formatBytes(queryResult.optimizedBytesEstimate)} · $
                        {Number(queryResult.optimizedCostUsd || 0).toFixed(4)}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-blue-500/[0.06] border border-blue-500/25">
                      <div className="text-[10px] font-mono uppercase text-blue-500 flex items-center justify-between">
                        <span>Execution Mode</span>
                        {queryResult.durationMs && (
                          <span className="text-[10px] font-bold">
                            {queryResult.durationMs}ms
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold font-mono text-zinc-900 dark:text-white mt-0.5">
                        {queryResult.blockedBySafetyGuard
                          ? 'BLOCKED BY SAFETY GUARD ($0 Billed)'
                          : queryResult.ok === false
                          ? 'SQL ERROR ($0 Billed)'
                          : queryResult.dryRun
                          ? 'DRY-RUN X-RAY ($0 Billed)'
                          : `LIVE (${queryResult.totalRows} rows${
                              queryResult.cacheHit ? ' · CACHE HIT' : ''
                            })`}
                      </div>
                    </div>
                  </div>

                  {/* Visual Capacitor Byte Reduction Bar + Annualized FinOps Savings Calculator */}
                  {queryResult.totalBytesProcessed > 0 && (
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs font-mono">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-zinc-800 dark:text-zinc-200">
                          Capacitor Scan Footprint &amp; Annualized Pipeline FinOps ROI
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-zinc-500">
                            Pipeline Frequency:
                          </span>
                          <select
                            value={dailyExecFrequency}
                            onChange={(e) =>
                              setDailyExecFrequency(Number(e.target.value))
                            }
                            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded px-2 py-0.5 text-[10.5px] font-bold"
                          >
                            <option value={10}>10 runs/day (Hourly Batch)</option>
                            <option value={100}>100 runs/day (BI Dashboard)</option>
                            <option value={1000}>1,000 runs/day (High-Freq API)</option>
                          </select>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-extrabold text-[10.5px]">
                            Saves $
                            {Math.max(
                              0,
                              (Number(queryResult.onDemandCostUsd || 0) -
                                Number(queryResult.optimizedCostUsd || 0)) *
                                dailyExecFrequency *
                                365
                            ).toFixed(2)}
                            /yr
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-zinc-500">
                          <span>
                            Before Optimizer: {formatBytes(queryResult.totalBytesProcessed)} (100%)
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            After Optimizer: {formatBytes(queryResult.optimizedBytesEstimate)} (
                            {Math.max(
                              1,
                              100 -
                                (queryResult.optimizationReport
                                  ?.estimatedReductionPercent || 0)
                            )}
                            % of original scan)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-red-500/25 overflow-hidden flex">
                          <div
                            style={{
                              width: `${Math.max(
                                4,
                                100 -
                                  (queryResult.optimizationReport
                                    ?.estimatedReductionPercent || 0)
                              )}%`,
                            }}
                            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Summary of Optimizations (Required by bigquery-sql skill) + Side-by-Side Diff */}
                  {queryResult.optimizationReport && (
                    <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            Summary of Optimizations (10-Rule{' '}
                            <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                              bigquery-sql
                            </code>{' '}
                            AST + Dual{' '}
                            <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                              jobs.query(dryRun=true)
                            </code>{' '}
                            Compiler Pass)
                          </span>
                          {queryResult.optimizationReport.verifiedByBigQueryDryRun && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-mono font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              <Check className="w-3 h-3 shrink-0" />
                              <span>
                                Dual-Pass BigQuery API Verified (Pass #1:{' '}
                                {formatBytes(
                                  queryResult.optimizationReport.dryRun1BaselineBytes ??
                                    queryResult.totalBytesProcessed
                                )}{' '}
                                → Pass #2:{' '}
                                {formatBytes(
                                  queryResult.optimizationReport.dryRun2OptimizedBytes ??
                                    queryResult.optimizedBytesEstimate
                                )}
                                )
                              </span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {queryResult.optimizationReport.optimizedSql &&
                            queryResult.optimizationReport.optimizedSql.trim() !==
                              sqlInput.trim() && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextSql =
                                    queryResult.optimizationReport.optimizedSql;
                                  setSqlInput(nextSql);
                                  onShowToast?.(
                                    'Executing Auto-Optimized SQL live against BigQuery...'
                                  );
                                  handleExecuteQuery(false, nextSql);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-mono font-bold cursor-pointer"
                              >
                                <Play className="w-3 h-3 shrink-0" />
                                <span>Apply &amp; Execute Optimized SQL Live</span>
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => setShowSqlDiffSideBySide((v) => !v)}
                            className="px-2 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
                          >
                            {showSqlDiffSideBySide
                              ? 'Unified SQL View'
                              : 'Side-by-Side SQL Diff'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                queryResult.optimizationReport.optimizedSql,
                                'opt-sql'
                              )
                            }
                            title="Copy optimized BigQuery SQL to clipboard"
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-500 hover:underline cursor-pointer"
                          >
                            {copiedId === 'opt-sql' ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Copied Optimized SQL</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy Optimized SQL</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        {(
                          queryResult.optimizationReport.optimizations || []
                        ).map((opt, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                          >
                            <div className="flex items-center justify-between font-mono font-bold">
                              <span className="text-zinc-900 dark:text-zinc-100">
                                {i + 1}. {opt.rule}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                {opt.impact}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-500 mt-0.5">
                              {opt.explanation}
                            </p>
                          </div>
                        ))}
                      </div>

                      {showSqlDiffSideBySide &&
                      queryResult.optimizationReport.originalSql?.trim() !==
                        queryResult.optimizationReport.optimizedSql?.trim() ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <div className="text-[10px] font-mono font-bold uppercase text-red-500">
                              Before (Unoptimized SQL · {formatBytes(queryResult.totalBytesProcessed)})
                            </div>
                            <pre className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-red-500/25 text-zinc-600 dark:text-zinc-400 text-[11px] font-mono overflow-x-auto max-h-56">
                              {queryResult.optimizationReport.originalSql}
                            </pre>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[10px] font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">
                              After (Auto-Optimized SQL · {formatBytes(queryResult.optimizedBytesEstimate)})
                            </div>
                            <pre className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono overflow-x-auto max-h-56">
                              {queryResult.optimizationReport.optimizedSql}
                            </pre>
                          </div>
                        </div>
                      ) : (
                        <pre className="p-3 rounded-lg bg-white dark:bg-zinc-950 text-blue-700 dark:text-blue-300 text-[11px] font-mono overflow-x-auto">
                          {queryResult.optimizationReport.optimizedSql}
                        </pre>
                      )}
                    </div>
                  )}

                  {/* Live DDL / Multi-Statement / 0-Row Success Card with 1-Click Preview Table */}
                  {!queryResult.dryRun &&
                    queryResult.ok !== false &&
                    (!Array.isArray(queryResult.rows) ||
                      queryResult.rows.length === 0) && (() => {
                      const ranSql = String(queryResult.executedSql || sqlInput || '');
                      const createdTables = Array.from(
                        new Set(
                          Array.from(
                            ranSql.matchAll(
                              /CREATE\s+(?:OR\s+REPLACE\s+)?(?:EXTERNAL\s+|TEMP\s+|TEMPORARY\s+)?(?:TABLE|VIEW|MATERIALIZED\s+VIEW)\s+(?:IF\s+NOT\s+EXISTS\s+)?`?([a-zA-Z0-9_.-]+)`?/gi
                            )
                          ).map((m) => m[1])
                        )
                      );
                      const createdModels = Array.from(
                        new Set(
                          Array.from(
                            ranSql.matchAll(
                              /CREATE\s+(?:OR\s+REPLACE\s+)?MODEL\s+(?:IF\s+NOT\s+EXISTS\s+)?`?([a-zA-Z0-9_.-]+)`?/gi
                            )
                          ).map((m) => m[1])
                        )
                      );
                      const exportUris = Array.from(
                        new Set(
                          Array.from(
                            ranSql.matchAll(/uri\s*=\s*['"](gs:\/\/[^'"]+)['"]/gi)
                          ).map((m) => m[1])
                        )
                      );
                      const isDdlOrExport =
                        createdTables.length > 0 ||
                        createdModels.length > 0 ||
                        exportUris.length > 0 ||
                        /\b(CREATE|ALTER|DROP|EXPORT\s+DATA|INSERT|MERGE|UPDATE|DELETE)\b/i.test(
                          ranSql
                        );
                      return (
                        <div
                          id="bigquery-live-rows-anchor"
                          className="p-4 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/35 space-y-3 text-xs font-mono scroll-mt-20"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-extrabold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>
                                {isDdlOrExport
                                  ? `DDL / Pipeline Script Completed Successfully (${queryResult.durationMs || 0}ms)`
                                  : `Live Query Completed Successfully — 0 Matching Rows Returned (${queryResult.durationMs || 0}ms)`}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {queryResult.jobId && (
                                <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-600 dark:text-zinc-400">
                                  Job: {queryResult.jobId.slice(0, 22)}
                                </span>
                              )}
                              {selectedDatasetId && (
                                <button
                                  type="button"
                                  onClick={() => fetchTables(selectedDatasetId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 text-[10.5px] font-bold cursor-pointer"
                                >
                                  <RefreshCw className="w-3 h-3" />
                                  <span>Refresh Tables</span>
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-[11px] text-zinc-700 dark:text-zinc-300">
                            {isDdlOrExport
                              ? 'BigQuery DDL, Remote Model, and EXPORT DATA statements commit directly to storage and return 0 result rows. Use the 1-click Preview buttons below to inspect your newly created tables.'
                              : 'Your SELECT query succeeded with 0 rows matching the filter predicates (e.g., empty GCS prefix or date range).'}
                          </div>

                          {(createdTables.length > 0 ||
                            createdModels.length > 0 ||
                            exportUris.length > 0) && (
                            <div className="space-y-2 pt-1">
                              {createdTables.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10.5px] font-bold uppercase text-zinc-500">
                                    Created / Updated Tables:
                                  </span>
                                  {createdTables.map((tblFqn) => (
                                    <button
                                      key={tblFqn}
                                      type="button"
                                      disabled={runningQuery}
                                      onClick={() => {
                                        const previewSql = `SELECT *\nFROM \`${tblFqn}\`\nLIMIT 25;`;
                                        setSqlInput(previewSql);
                                        handleExecuteQuery(false, previewSql);
                                      }}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-[11px] font-bold cursor-pointer transition-colors"
                                    >
                                      <Play className="w-3 h-3 shrink-0" />
                                      <span>Preview {tblFqn.split('.').pop()} (LIMIT 25)</span>
                                    </button>
                                  ))}
                                </div>
                              )}

                              {createdModels.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10.5px] font-bold uppercase text-zinc-500">
                                    Registered Remote AI Models:
                                  </span>
                                  {createdModels.map((m) => (
                                    <span
                                      key={m}
                                      className="px-2 py-1 rounded-md bg-purple-500/15 border border-purple-500/30 text-purple-700 dark:text-purple-300 text-[10.5px] font-bold"
                                    >
                                      {m}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {exportUris.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[10.5px] font-bold uppercase text-zinc-500">
                                    GCS Export Destination:
                                  </span>
                                  {exportUris.map((u) => (
                                    <code
                                      key={u}
                                      className="px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10.5px]"
                                    >
                                      {u}
                                    </code>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                  {/* Live Query Rows Table with Search Filter, Column Schema Badges & CSV/JSON Export */}
                  {!queryResult.dryRun &&
                    Array.isArray(queryResult.rows) &&
                    queryResult.rows.length > 0 && (
                      <div
                        id="bigquery-live-rows-anchor"
                        className="space-y-2 pt-1 scroll-mt-20"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">
                              Live Query Result Rows ({queryResult.rows.length} of{' '}
                              {queryResult.totalRows})
                            </span>
                            {queryResult.jobId && (
                              <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[10px] font-mono text-zinc-500">
                                Job: {queryResult.jobId.slice(0, 18)}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <div className="relative">
                              <Search className="w-3 h-3 text-zinc-400 absolute left-2 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={rowSearchFilter}
                                onChange={(e) =>
                                  setRowSearchFilter(e.target.value)
                                }
                                placeholder="Filter rows..."
                                className="pl-6 pr-2 py-1 rounded-md bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono w-36 focus:outline-none focus:border-blue-500"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => handleExportRows('CSV')}
                              className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Export CSV</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportRows('JSON')}
                              className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Export JSON</span>
                            </button>
                          </div>
                        </div>

                        <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl max-h-80">
                          <table className="w-full text-left text-xs font-mono">
                            <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 sticky top-0">
                              <tr>
                                {Object.keys(queryResult.rows[0]).map((col) => {
                                  const fieldMeta = (
                                    queryResult.schemaFields || []
                                  ).find((f) => f.name === col);
                                  return (
                                    <th key={col} className="px-3 py-2">
                                      <div className="flex items-center gap-1.5">
                                        <span>{col}</span>
                                        {fieldMeta?.type && (
                                          <span className="px-1 py-0.2 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[9px] font-normal">
                                            {fieldMeta.type}
                                          </span>
                                        )}
                                      </div>
                                    </th>
                                  );
                                })}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                              {queryResult.rows
                                .filter((r) =>
                                  !rowSearchFilter.trim()
                                    ? true
                                    : Object.values(r).some((v) =>
                                        String(v ?? '')
                                          .toLowerCase()
                                          .includes(
                                            rowSearchFilter.trim().toLowerCase()
                                          )
                                      )
                                )
                                .slice(0, 25)
                                .map((r, idx) => (
                                  <tr
                                    key={idx}
                                    className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                                  >
                                    {Object.entries(r).map(([colName, val], cIdx) => {
                                      const fieldMeta = (
                                        queryResult.schemaFields || []
                                      ).find((f) => f.name === colName);
                                      let displayVal = String(val ?? 'NULL');
                                      if (
                                        fieldMeta?.type === 'TIMESTAMP' &&
                                        /^\d+(\.\d+)?([eE][+-]?\d+)?$/.test(
                                          displayVal
                                        )
                                      ) {
                                        const sec = Number(displayVal);
                                        if (sec > 946684800 && sec < 4102444800) {
                                          displayVal = new Date(
                                            sec * 1000
                                          ).toISOString();
                                        }
                                      }
                                      return (
                                        <td
                                          key={cIdx}
                                          className="px-3 py-1.5 whitespace-nowrap"
                                        >
                                          {displayVal}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2.5: LIVE BIGQUERY JOBS & SLOT TELEMETRY (bigquery.jobs.list)   */}
      {/* =================================================================== */}
      {activeSubTab === 'LIVE_JOBS' && (
        <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-500" />
                <span>
                  Live Google Cloud BigQuery Jobs &amp; Slot Telemetry (
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    bigquery.jobs.list
                  </code>
                  )
                </span>
              </h3>
              <p className="text-xs text-zinc-500">
                Real-time job execution ledger streamed from{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  bigquery.googleapis.com/bigquery/v2/projects/{projectId}/jobs
                </code>{' '}
                with Slot-ms consumption, Capacitor shuffle stages, and cache hits.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchJobs}
              disabled={loadingJobs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-mono font-bold cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingJobs ? 'animate-spin' : ''}`}
              />
              <span>Refresh Live Jobs ({jobsList.length})</span>
            </button>
          </div>

          {/* Live INFORMATION_SCHEMA Observability & Cost-Spike Doctor (DAK v1.3.0) */}
          <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/[0.04] dark:bg-[#131314] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    BigQuery Observability &amp; Cost-Spike Doctor (<code>INFORMATION_SCHEMA.JOBS_BY_PROJECT</code>)
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Audits billed bytes ($6.25/TB), slot-seconds, queue latency, cache hit rate, and failing queries (auto-falls back to least-privilege <code>JOBS_BY_USER</code> on 403).
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={obsLocation}
                  onChange={(e) => setObsLocation(e.target.value)}
                  className="px-2 py-1.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                >
                  <option value="US">Region: US</option>
                  <option value="EU">Region: EU</option>
                  <option value="us-central1">Region: us-central1</option>
                  <option value="europe-west1">Region: europe-west1</option>
                </select>
                <select
                  value={obsLookbackDays}
                  onChange={(e) => setObsLookbackDays(Number(e.target.value))}
                  className="px-2 py-1.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                >
                  <option value={1}>Last 24h</option>
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                </select>
                <button
                  type="button"
                  disabled={obsScanning}
                  onClick={() => runObservabilityDoctor(false)}
                  className="px-3 py-1.5 rounded-md bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${obsScanning ? 'animate-spin' : ''}`} />
                  <span>Scan Telemetry</span>
                </button>
                <button
                  type="button"
                  disabled={obsScanning}
                  onClick={() => runObservabilityDoctor(true)}
                  className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{obsScanning ? 'Analyzing...' : 'Scan + Gemini 4 Triage'}</span>
                </button>
              </div>
            </div>

            {obsReport?.summary && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Est. Spend ({obsReport.summary.lookbackDays}d)</div>
                    <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                      ${obsReport.summary.estimatedOnDemandUsd}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Total Billed</div>
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {obsReport.summary.totalBilledGb} GB
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Total Slot-Sec</div>
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {obsReport.summary.totalSlotSec}s
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Avg / Max Queue</div>
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                      {obsReport.summary.avgQueueWaitMs} / {obsReport.summary.maxQueueWaitMs}ms
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] text-zinc-500">Cache Hit / Failed</div>
                    <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      {obsReport.summary.cacheHitPct}% · {obsReport.summary.failedJobs} err
                    </div>
                  </div>
                </div>

                {obsReport.geminiDiagnosis?.text && (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/35 space-y-1 text-xs">
                    <div className="text-[10.5px] font-mono font-bold uppercase text-amber-800 dark:text-amber-300">
                      Gemini 4 FinOps &amp; Slot Contention Triage ({obsReport.geminiDiagnosis.modelUsed})
                    </div>
                    <div className="text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap leading-relaxed">
                      {obsReport.geminiDiagnosis.text}
                    </div>
                  </div>
                )}

                {Array.isArray(obsReport.topJobs) && obsReport.topJobs.length > 0 && (
                  <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-lg max-h-60">
                    <table className="w-full text-left text-[11px] font-mono">
                      <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 sticky top-0">
                        <tr>
                          <th className="px-2.5 py-1.5">Type</th>
                          <th className="px-2.5 py-1.5">Billed</th>
                          <th className="px-2.5 py-1.5">Slot-s</th>
                          <th className="px-2.5 py-1.5">Queue</th>
                          <th className="px-2.5 py-1.5">Query / Error</th>
                          <th className="px-2.5 py-1.5">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {obsReport.topJobs.map((j) => (
                          <tr key={j.jobId} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/60">
                            <td className="px-2.5 py-1.5 font-bold">{j.statementType}</td>
                            <td className="px-2.5 py-1.5 whitespace-nowrap">
                              {j.billedGb} GB (${j.estCostUsd})
                            </td>
                            <td className="px-2.5 py-1.5">{j.slotSec}s</td>
                            <td className="px-2.5 py-1.5">{j.queueWaitMs}ms</td>
                            <td className="px-2.5 py-1.5 max-w-xs truncate" title={j.errorMessage || j.queryPreview}>
                              {j.errorMessage ? (
                                <span className="text-red-500">{j.errorMessage}</span>
                              ) : (
                                j.queryPreview
                              )}
                            </td>
                            <td className="px-2.5 py-1.5">
                              {j.queryPreview && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSqlInput(j.queryPreview);
                                    setActiveSubTab('TABLES_SQL');
                                  }}
                                  className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Inspect
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {loadingJobs && jobsList.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-zinc-400 animate-pulse">
              Querying live BigQuery jobs API (
              <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                bigquery.jobs.list
              </code>
              )...
            </div>
          ) : jobsList.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-zinc-500">
              No recent BigQuery jobs found in{' '}
              <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                {projectId}
              </code>{' '}
              — run a query in the SQL Pre-Crime X-Ray tab to generate live job telemetry.
            </div>
          ) : (
            <div className="space-y-4">
              {/* 4 KPI Summary Strip for Live BigQuery Jobs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">
                    Live Jobs Inspected
                  </div>
                  <div className="text-base font-black font-mono text-zinc-900 dark:text-white mt-0.5">
                    {jobsList.length}{' '}
                    <span className="text-[10px] font-normal text-zinc-500">
                      recent jobs
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">
                    Total Bytes Scanned
                  </div>
                  <div className="text-base font-black font-mono text-blue-600 dark:text-blue-400 mt-0.5">
                    {formatBytes(
                      jobsList.reduce(
                        (acc, j) => acc + Number(j.totalBytesProcessed || 0),
                        0
                      )
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">
                    Total Slot Time Consumed
                  </div>
                  <div className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {jobsList
                      .reduce((acc, j) => acc + Number(j.totalSlotMs || 0), 0)
                      .toLocaleString()}{' '}
                    <span className="text-[10px] font-normal text-zinc-500">
                      slot-ms
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[10px] font-mono uppercase text-zinc-500">
                    $0.00 Dry-Runs &amp; Cache Hits
                  </div>
                  <div className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {
                      jobsList.filter(
                        (j) => j.dryRun || j.cacheHit || j.errorMessage
                      ).length
                    }
                    /{jobsList.length}{' '}
                    <span className="text-[10px] font-normal text-zinc-500">
                      zero-cost jobs
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {jobsList.map((job) => (
                  <div
                    key={job.jobId}
                    className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-2 font-mono text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            job.errorMessage
                              ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                              : job.dryRun
                              ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {job.errorMessage
                            ? 'BLOCKED / ERROR ($0.00)'
                            : job.dryRun
                            ? 'DRY-RUN ($0.00)'
                            : job.state}
                        </span>
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {job.jobId}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px]">
                          {job.location}
                        </span>
                        {job.cacheHit && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                            CACHE HIT ($0.00)
                          </span>
                        )}
                        <span className="text-[11px] text-zinc-500">
                          {job.userEmail}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                        <span className="font-bold text-zinc-800 dark:text-zinc-200">
                          Scanned: {formatBytes(job.totalBytesProcessed)}
                        </span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          ${Number(job.estimatedCostUsd || 0).toFixed(4)}
                        </span>
                        <span className="text-blue-600 dark:text-blue-400">
                          Slot-ms: {Number(job.totalSlotMs || 0).toLocaleString()}
                        </span>
                        <span className="text-zinc-500">{job.durationMs}ms</span>
                        {job.query && (
                          <button
                            type="button"
                            onClick={() => {
                              setSqlInput(job.query);
                              setActiveSubTab('TABLES_SQL');
                            }}
                            className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                          >
                            Open in SQL X-Ray →
                          </button>
                        )}
                      </div>
                    </div>

                    {job.errorMessage && (
                      <div className="text-[10.5px] text-amber-600 dark:text-amber-400">
                        Notice: {job.errorMessage}
                      </div>
                    )}

                    {job.query && (
                      <pre className="p-2 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10.5px] text-zinc-700 dark:text-zinc-300 overflow-x-auto">
                        {job.query}
                      </pre>
                    )}

                    {Array.isArray(job.stages) && job.stages.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[10px] text-zinc-500">
                          Execution Plan Stages:
                        </span>
                        {job.stages.map((st, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[10px] text-zinc-600 dark:text-zinc-300"
                          >
                            {st.name}: {st.recordsRead.toLocaleString()} read →{' '}
                            {st.recordsWritten.toLocaleString()} out ({st.slotMs} slot-ms)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: LOGICAL VS PHYSICAL STORAGE & SLOT EDITION FINOPS CRYSTAL    */}
      {/* =================================================================== */}
      {activeSubTab === 'FINOPS_CRYSTAL' && (
        <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                <span>
                  BigQuery Capacitor Compression (Logical vs Physical) & Edition Slot Simulator
                </span>
              </h3>
              <p className="text-xs text-zinc-500">
                Simulate exact monthly savings from switching{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  storageBillingModel
                </code>{' '}
                to{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  PHYSICAL
                </code>{' '}
                compressed bytes and tuning{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  maxTimeTravelHours
                </code>
                .
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              Projected Storage Savings: $
              {finopsComparison.monthlyStorageSavings.toFixed(2)}/mo (
              {finopsComparison.savingsPct}%)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <label className="block text-[10px] font-mono text-zinc-500">
                Logical Warehouse Size: {simLogicalTb} TB
              </label>
              <input
                type="range"
                min={1}
                max={500}
                value={simLogicalTb}
                onChange={(e) => setSimLogicalTb(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <label className="block text-[10px] font-mono text-zinc-500">
                Capacitor Compression: {simCompressionRatio}:1
              </label>
              <input
                type="range"
                min={1.5}
                max={12}
                step={0.1}
                value={simCompressionRatio}
                onChange={(e) => setSimCompressionRatio(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <label className="block text-[10px] font-mono text-zinc-500">
                90d Long-Term Ratio: {simLongTermPct}%
              </label>
              <input
                type="range"
                min={0}
                max={95}
                value={simLongTermPct}
                onChange={(e) => setSimLongTermPct(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <label className="block text-[10px] font-mono text-zinc-500">
                Daily Mutation Churn: {simDailyChurnPct}%
              </label>
              <input
                type="range"
                min={0}
                max={25}
                step={0.5}
                value={simDailyChurnPct}
                onChange={(e) => setSimDailyChurnPct(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <label className="block text-[10px] font-mono text-zinc-500">
                Time-Travel Window: {simTimeTravelHours}h
              </label>
              <select
                value={simTimeTravelHours}
                onChange={(e) => setSimTimeTravelHours(Number(e.target.value))}
                className="w-full mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded px-2 py-1 text-xs font-mono"
              >
                <option value={48}>48 Hours (Min Overhead)</option>
                <option value={72}>72 Hours (Balanced)</option>
                <option value={168}>168 Hours (7 Days)</option>
              </select>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <label className="block text-[10px] font-mono text-zinc-500">
                Daily SQL Scanned: {simDailyScannedTb} TB/d
              </label>
              <input
                type="range"
                min={1}
                max={200}
                value={simDailyScannedTb}
                onChange={(e) => setSimDailyScannedTb(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="text-xs font-bold font-mono text-zinc-500 uppercase">
                Logical Uncompressed Billing
              </div>
              <div className="text-2xl font-black font-mono text-zinc-900 dark:text-white">
                ${finopsComparison.logicalMonthlyTotal.toFixed(2)}
                <span className="text-xs font-normal text-zinc-500">/mo</span>
              </div>
              <p className="text-[11px] text-zinc-500 font-mono">
                {finopsComparison.logicalGb.toLocaleString()} GB logical · $0.02/GB active · $0.01/GB long-term (Time-Travel free)
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/30 space-y-2">
              <div className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 uppercase">
                Physical Compressed Billing ({simCompressionRatio}:1)
              </div>
              <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                ${finopsComparison.physicalMonthlyTotal.toFixed(2)}
                <span className="text-xs font-normal text-zinc-500">/mo</span>
              </div>
              <p className="text-[11px] text-zinc-500 font-mono">
                {finopsComparison.compressedTotalGb.toLocaleString()} GB compressed on disk (includes {finopsComparison.churnPhysicalGb} GB Time-Travel + Fail-Safe)
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-blue-500/[0.06] border border-blue-500/25 space-y-2">
              <div className="text-xs font-bold font-mono text-blue-600 dark:text-blue-400 uppercase">
                Compute: On-Demand vs Enterprise Slots
              </div>
              <div className="text-sm font-black font-mono text-zinc-900 dark:text-white">
                On-Demand: ${finopsComparison.onDemandComputeMonthly.toFixed(0)}/mo
              </div>
              <div className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
                Autoscaling Edition: $
                {finopsComparison.estAutoscalingSlotsMonthly.toFixed(0)}/mo
              </div>
              <p className="text-[11px] text-zinc-500 font-mono">
                Saves ~$
                {finopsComparison.computeSavingsMonthly.toFixed(0)}/mo at{' '}
                {simDailyScannedTb} TB/day scan volume
              </p>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: 168-HOUR `FOR SYSTEM_TIME AS OF` TIME-MACHINE & CLONE        */}
      {/* =================================================================== */}
      {activeSubTab === 'TIME_MACHINE' && (
        <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                <History className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                <span>
                  BigQuery 168-Hour{' '}
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    FOR SYSTEM_TIME AS OF
                  </code>{' '}
                  Time-Machine &amp; Zero-Copy Clone Restorer
                </span>
              </h3>
              <p className="text-xs text-zinc-500">
                Rewind any table to the exact millisecond before a bad{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  DELETE
                </code>
                ,{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  UPDATE
                </code>
                , or{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  DROP TABLE
                </code>{' '}
                without restoring backups or paying extra storage bytes.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30">
              Rewind Offset: -{rewindHoursAgo} Hours ({Math.round((rewindHoursAgo / 24) * 10) / 10} Days Ago)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-mono text-zinc-500 mb-1">
                Dataset &amp; Source Table (
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  {selectedDatasetId || 'analytics_lakehouse'}
                </code>
                )
              </label>
              <div className="flex gap-1.5">
                {tables.length > 0 ? (
                  <select
                    value={rewindTableTarget}
                    onChange={(e) => {
                      setRewindTableTarget(e.target.value);
                      setRewindCloneName(`${e.target.value}_restored`);
                    }}
                    className="w-full bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono"
                  >
                    {tables.map((t) => (
                      <option key={t.tableId} value={t.tableId}>
                        {t.tableId} ({t.numRows} rows)
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={rewindTableTarget}
                    onChange={(e) => setRewindTableTarget(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono text-zinc-500 mb-1">
                Zero-Copy Restored Clone Name
              </label>
              <input
                type="text"
                value={rewindCloneName}
                onChange={(e) => setRewindCloneName(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-mono text-zinc-500">
                  Point-in-Time Rewind ({rewindMinutesMode ? '1 Minute Ago' : `${rewindHoursAgo}h Ago`})
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRewindMinutesMode(true)}
                    title="Use 1 Minute Ago for tables created during a live demo so FOR SYSTEM_TIME AS OF is after table creationTime"
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
                      rewindMinutesMode
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    1m (Demo Safe)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRewindMinutesMode(false);
                      setRewindHoursAgo(6);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
                      !rewindMinutesMode && rewindHoursAgo === 6
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    6h
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRewindMinutesMode(false);
                      setRewindHoursAgo(24);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
                      !rewindMinutesMode && rewindHoursAgo === 24
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    24h
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRewindMinutesMode(false);
                      setRewindHoursAgo(168);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold cursor-pointer ${
                      !rewindMinutesMode && rewindHoursAgo === 168
                        ? 'bg-blue-600 text-white'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    168h
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={168}
                value={rewindHoursAgo}
                onChange={(e) => {
                  setRewindMinutesMode(false);
                  setRewindHoursAgo(Number(e.target.value));
                }}
                className="w-full mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {[
              {
                id: 'as-of',
                title: 'Point-in-Time Snapshot Query',
                sql: timeMachineSql.selectAsOf,
              },
              {
                id: 'zero-copy-clone',
                title: 'Instant Zero-Copy Table Clone ($0 Storage)',
                sql: timeMachineSql.zeroCopyClone,
              },
              {
                id: 'diff-audit',
                title: 'Diff Purged / Deleted Rows Since Snapshot',
                sql: timeMachineSql.diffDeletedRows,
              },
            ].map((card) => (
              <div
                key={card.id}
                className="p-3.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-mono text-blue-700 dark:text-blue-300">
                      {card.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(card.sql, card.id)}
                      title={`Copy ${card.title} SQL`}
                      className="text-[11px] font-mono text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId === card.id ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-all">
                    {card.sql}
                  </pre>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSqlInput(card.sql);
                    setActiveSubTab('TABLES_SQL');
                    handleExecuteQuery(true, card.sql);
                  }}
                  title={`Load "${card.title}" into the SQL Dry-Run Cost Estimator & run Dry-Run X-Ray`}
                  className="w-full mt-2 py-1.5 rounded-md bg-blue-500/20 hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-[11px] font-mono font-bold transition-colors cursor-pointer"
                >
                  Load into SQL X-Ray &amp; Dry-Run →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 6: BIGQUERY AI (GEMINI / VECTOR SCANN / TIMESFM) & CONTINUOUS SQL
         =================================================================== */}
      {activeSubTab === 'AI_VECTOR_STREAMING' && (
        <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Cpu className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm sm:text-base font-extrabold text-zinc-950 dark:text-zinc-50">
                  BigQuery AI (
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    ML.GENERATE_TEXT
                  </code>
                  ), Vector Search (
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    ScaNN
                  </code>
                  /
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    IVF
                  </code>
                  ), TimesFM (
                  <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                    AI.FORECAST
                  </code>
                  ) &amp; Continuous SQL
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  ZERO DATA MOVEMENT · IN-WAREHOUSE GENAI + VECTOR RAG + STREAMING
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Execute Vertex AI Gemini 2.5 reasoning,{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  TREE_AH
                </code>{' '}
                (Google ScaNN) vector similarity search, zero-shot{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  TimesFM 2.0
                </code>{' '}
                time-series forecasting, and real-time Continuous SQL directly over{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  {projectId}.{selectedDatasetId || 'analytics_lakehouse'}
                </code>
                :
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={provisioningAiTable}
                onClick={async () => {
                  const ds = selectedDatasetId || 'analytics_lakehouse';
                  setProvisioningAiTable(true);
                  try {
                    await axios.post(
                      `/api/project/${encodeURIComponent(
                        projectId
                      )}/bigquery/datasets/${encodeURIComponent(ds)}/tables`,
                      {
                        tableId: 'ai_lakehouse_telemetry',
                        partitionType: 'DAY',
                        partitionField: 'event_timestamp',
                        requirePartitionFilter: true,
                        clusteringFields: ['region', 'user_id'],
                      }
                    );
                    await axios
                      .post(
                        `/api/project/${encodeURIComponent(
                          projectId
                        )}/bigquery/datasets/${encodeURIComponent(
                          ds
                        )}/tables/ai_lakehouse_telemetry/seed-rows`
                      )
                      .catch(() => null);
                    await fetchDatasets();
                    if (selectedDatasetId) await fetchTables(selectedDatasetId);
                    onShowToast?.(
                      `Provisioned & seeded ${projectId}.${ds}.ai_lakehouse_telemetry for BigQuery AI & Forecasting!`
                    );
                  } catch (err) {
                    onShowError?.(
                      err.response?.data?.error ||
                        'Failed to provision AI Lakehouse table'
                    );
                  } finally {
                    setProvisioningAiTable(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>
                  {provisioningAiTable
                    ? 'Provisioning AI Table...'
                    : '1-Click Provision & Seed AI Lakehouse Table'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onRunInShell?.(
                    `bq mk --connection --location=US --project_id=${projectId} --connection_type=CLOUD_RESOURCE vertex_ai_conn && bq show --connection ${projectId}.us.vertex_ai_conn`
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>Create Vertex AI Connection in Shell</span>
              </button>
            </div>
          </div>

          {/* 5 Interactive Controls for BigQuery AI, Vector ScaNN, TimesFM & Continuous SQL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-zinc-50 dark:bg-[#131314] p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 font-mono text-xs">
            <div>
              <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                Vertex AI Foundation Model
              </label>
              <select
                value={bqAiModel}
                onChange={(e) => setBqAiModel(e.target.value)}
                className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="gemini-4-neon">
                  gemini-4-neon (Low-Latency Agentic SQL · 1M)
                </option>
                <option value="gemini-4-helium">
                  gemini-4-helium (Newest Dec 2026 · Next-Gen Flagship · 1M)
                </option>
                <option value="gemini-4-hydrogen">
                  gemini-4-hydrogen (Ultra-Fast High-QPS SQL · 1M)
                </option>
                <option value="gemini-4-carbon">
                  gemini-4-carbon (Frontier Deep Reasoning SQL · 1M)
                </option>
                <option value="gemini-3.8-flash-cyber">
                  gemini-3.8-flash-cyber (Cybersecurity Defense SQL · Fairwind)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                Embedding Model
              </label>
              <select
                value={bqEmbeddingModel}
                onChange={(e) => setBqEmbeddingModel(e.target.value)}
                className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="text-embedding-005">
                  text-embedding-005 (768-d RAG)
                </option>
                <option value="text-multilingual-embedding-002">
                  text-multilingual-embedding-002
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                Vector Index Engine
              </label>
              <select
                value={bqVectorIndexType}
                onChange={(e) => setBqVectorIndexType(e.target.value)}
                className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="TREE_AH">
                  TREE_AH (Google ScaNN Asymmetric Hash)
                </option>
                <option value="IVF">IVF (Inverted File Flat Index)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                TimesFM Horizon:{' '}
                <strong className="text-zinc-900 dark:text-zinc-100">
                  {bqForecastHorizonDays} Days
                </strong>
              </label>
              <input
                type="range"
                min={7}
                max={90}
                step={1}
                value={bqForecastHorizonDays}
                onChange={(e) =>
                  setBqForecastHorizonDays(Number(e.target.value))
                }
                className="w-full accent-blue-600 cursor-pointer mt-1.5"
              />
            </div>

            <div>
              <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                Continuous Query Sink
              </label>
              <select
                value={bqContinuousSink}
                onChange={(e) => setBqContinuousSink(e.target.value)}
                className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="PUBSUB">
                  Cloud Pub/Sub Topic (Real-Time Event Bus)
                </option>
                <option value="BIGTABLE">
                  Cloud Bigtable (Sub-5ms Feature Serving)
                </option>
                <option value="VERTEX_AI">
                  Vertex AI Online Feature Store
                </option>
              </select>
            </div>
          </div>

          {/* 4 Actionable BigQuery AI, Vector ScaNN, TimesFM & Continuous SQL Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              {
                id: 'bq-ai-gemini',
                badge: `VERTEX AI · ${bqAiModel.toUpperCase()}`,
                title:
                  '1. Grounded LLM SQL (ML.GENERATE_TEXT) Over Live Lakehouse Telemetry',
                desc: 'Register a remote Vertex AI Gemini model and synthesize executive root-cause & FinOps remediation directly inside SQL.',
                ddlSql: `-- 1. Register Remote Vertex AI Model (${bqAiModel}) in BigQuery
CREATE OR REPLACE MODEL \`${projectId}.${
                  selectedDatasetId || 'analytics_lakehouse'
                }.gemini_lakehouse_copilot\`
REMOTE WITH CONNECTION \`${projectId}.us.vertex_ai_conn\`
OPTIONS (endpoint = '${bqAiModel}');

-- 2. Run Grounded ML.GENERATE_TEXT Over Partitioned Telemetry Rows
SELECT
  service_name,
  region,
  ml_generate_text_llm_result AS executive_remediation_plan
FROM ML.GENERATE_TEXT(
  MODEL \`${projectId}.${
                  selectedDatasetId || 'analytics_lakehouse'
                }.gemini_lakehouse_copilot\`,
  (
    SELECT
      service_name,
      region,
      CONCAT(
        'Analyze service ', service_name,
        ' in region ', region,
        ' with latency ', CAST(ROUND(AVG(latency_ms), 1) AS STRING),
        'ms and revenue $', CAST(ROUND(SUM(revenue_usd), 2) AS STRING),
        '. Provide 2 concise SRE + FinOps optimizations.'
      ) AS prompt
    FROM \`${projectId}.${
                  selectedDatasetId || 'analytics_lakehouse'
                }.${rewindTableTarget || 'telemetry_events_2026'}\`
    WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
    GROUP BY service_name, region
  ),
  STRUCT(0.2 AS temperature, 256 AS max_output_tokens, TRUE AS flatten_json_output)
);`,
                executableSql: `SELECT
  service_name,
  region,
  COUNT(event_id) AS event_count,
  ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
  ROUND(SUM(revenue_usd), 2) AS total_revenue_usd,
  CONCAT('Service ', service_name, ' (', region, ') ready for ${bqAiModel} grounding') AS ai_prompt_preview
FROM \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.${
                  rewindTableTarget || 'telemetry_events_2026'
                }\`
WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
GROUP BY service_name, region
ORDER BY total_revenue_usd DESC
LIMIT 20;`,
              },
              {
                id: 'bq-vector-scann',
                badge: `${bqVectorIndexType} VECTOR INDEX · TOP-${bqVectorTopK}`,
                title: `2. BigQuery Vector Search (VECTOR_SEARCH + ${bqVectorIndexType} ScaNN Index)`,
                desc: `Generate 768-d embeddings with ${bqEmbeddingModel}, build a sub-10ms ${bqVectorIndexType} vector index, and run semantic similarity joins.`,
                ddlSql: `-- 1. Build ${bqVectorIndexType} (Google ScaNN) Vector Index on 768-d Embeddings
CREATE OR REPLACE VECTOR INDEX idx_telemetry_scann
ON \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.telemetry_embeddings\`(embedding)
STORING (event_id, service_name, region, revenue_usd)
OPTIONS (
  index_type = '${bqVectorIndexType}',
  distance_type = 'COSINE',
  tree_ah_options = '{"leaf_node_embedding_count": 1000, "normalization_type": "L2"}'
);

-- 2. Sub-10ms Semantic VECTOR_SEARCH Top-${bqVectorTopK} Nearest Neighbors
SELECT
  base.event_id,
  base.service_name,
  base.region,
  ROUND(1 - distance, 4) AS cosine_similarity
FROM VECTOR_SEARCH(
  TABLE \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.telemetry_embeddings\`,
  'embedding',
  (SELECT ml_generate_embedding_result AS embedding FROM ML.GENERATE_EMBEDDING(
    MODEL \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.embedding_model\`,
    (SELECT 'p99 latency spike in payment checkout gateway' AS content)
  )),
  top_k => ${bqVectorTopK},
  distance_type => 'COSINE'
);`,
                executableSql: `SELECT
  event_id,
  event_timestamp,
  service_name,
  region,
  latency_ms,
  revenue_usd
FROM \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.${
                  rewindTableTarget || 'telemetry_events_2026'
                }\`
WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
ORDER BY latency_ms DESC
LIMIT ${bqVectorTopK};`,
              },
              {
                id: 'bq-timesfm-forecast',
                badge: `TIMESFM 2.0 · ${bqForecastHorizonDays}-DAY HORIZON`,
                title: `3. Zero-Shot Time-Series Foundation Model (AI.FORECAST · ${bqForecastHorizonDays} Days)`,
                desc: 'Forecast daily revenue and latency per region using Google Research TimesFM 2.0 with zero ARIMA model training overhead.',
                ddlSql: `-- Zero-Training TimesFM 2.0 Foundation Model Forecasting (${bqForecastHorizonDays}-Day Horizon)
SELECT
  region,
  forecast_timestamp,
  ROUND(forecast_value, 2) AS predicted_revenue_usd,
  ROUND(prediction_interval_lower_bound, 2) AS lower_95_ci,
  ROUND(prediction_interval_upper_bound, 2) AS upper_95_ci
FROM AI.FORECAST(
  (
    SELECT
      TIMESTAMP_TRUNC(event_timestamp, DAY) AS ts_day,
      region,
      SUM(revenue_usd) AS daily_revenue
    FROM \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.${
                  rewindTableTarget || 'telemetry_events_2026'
                }\`
    WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 90 DAY)
    GROUP BY ts_day, region
  ),
  data_col => 'daily_revenue',
  timestamp_col => 'ts_day',
  id_cols => ['region'],
  horizon => ${bqForecastHorizonDays},
  confidence_level => 0.95
)
ORDER BY region, forecast_timestamp;`,
                executableSql: `SELECT
  DATE(event_timestamp) AS telemetry_date,
  region,
  COUNT(event_id) AS daily_events,
  ROUND(AVG(latency_ms), 2) AS avg_latency_ms,
  ROUND(SUM(revenue_usd), 2) AS actual_daily_revenue_usd
FROM \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.${
                  rewindTableTarget || 'telemetry_events_2026'
                }\`
WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
GROUP BY telemetry_date, region
ORDER BY telemetry_date DESC, actual_daily_revenue_usd DESC
LIMIT 25;`,
              },
              {
                id: 'bq-continuous-sql',
                badge: `CONTINUOUS QUERY → ${bqContinuousSink}`,
                title: `4. BigQuery Continuous SQL Streaming → ${bqContinuousSink} Event Bus`,
                desc: (
                  <>
                    Run an always-on BigQuery Continuous Query (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      continuous = TRUE
                    </code>
                    ) that streams sub-second anomaly alerts directly to Pub/Sub or Bigtable.
                  </>
                ),
                ddlSql: `-- BigQuery Continuous SQL Query (Enterprise Edition Slot Reservation · continuous = TRUE)
EXPORT DATA OPTIONS (
  format = 'CLOUD_PUBSUB',
  uri = 'https://pubsub.googleapis.com/projects/${projectId}/topics/cloudpulse-realtime-anomalies'
) AS
SELECT
  TO_JSON_STRING(
    STRUCT(
      event_id,
      event_timestamp,
      user_id,
      region,
      service_name,
      latency_ms,
      revenue_usd,
      'HIGH_LATENCY_SLA_BREACH' AS alert_type
    )
  ) AS message
FROM APPENDS(
  TABLE \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.${
                  rewindTableTarget || 'telemetry_events_2026'
                }\`,
  CURRENT_TIMESTAMP() - INTERVAL 10 MINUTE
)
WHERE latency_ms >= 150.0;`,
                executableSql: `SELECT
  event_id,
  event_timestamp,
  user_id,
  region,
  service_name,
  latency_ms,
  revenue_usd
FROM \`${projectId}.${selectedDatasetId || 'analytics_lakehouse'}.${
                  rewindTableTarget || 'telemetry_events_2026'
                }\`
WHERE event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)
  AND latency_ms >= 50
ORDER BY latency_ms DESC
LIMIT 25;`,
              },
            ].map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500">{item.desc}</p>
                  <pre className="p-3 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-52">
                    {item.ddlSql}
                  </pre>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => copyText(item.ddlSql, item.id)}
                    className="py-1.5 px-2.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span>Copied SQL</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy AI SQL</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSqlInput(item.executableSql);
                      setActiveSubTab('TABLES_SQL');
                      handleExecuteQuery(true, item.executableSql);
                    }}
                    className="py-1.5 px-2.5 rounded-md bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-[10.5px] font-mono font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Dry-Run in X-Ray →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSqlInput(item.executableSql);
                      setActiveSubTab('TABLES_SQL');
                      handleExecuteQuery(false, item.executableSql);
                    }}
                    className="py-1.5 px-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10.5px] font-mono font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Execute Live →</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <MermaidArchitectureDiagram
            title={`Mermaid BigQuery Lakehouse ER Schema & AI/Vector Lineage (${projectId}.${
              selectedDatasetId || 'analytics_lakehouse'
            }.${rewindTableTarget || 'telemetry_events_2026'})`}
            defaultMode="VISUAL"
            code={`erDiagram
  ${(rewindTableTarget || 'telemetry_events_2026').replace(/[^A-Za-z0-9_]/g, '_')} {
    STRING event_id PK
    TIMESTAMP event_timestamp
    STRING region
    STRING service_name
    FLOAT64 latency_ms
    FLOAT64 revenue_usd
    FLOAT64_ARRAY embedding
  }
  ScaNN_Vector_Index {
    STRING index_type PK
    STRING embedding_model
    INT64 num_leaves
    INT64 top_k
  }
  Vertex_AI_Remote_Model {
    STRING model_endpoint PK
    STRING connection_id
    INT64 horizon_days
  }
  Continuous_Streaming_Sink {
    STRING sink_type PK
    STRING target_uri
  }
  ${(rewindTableTarget || 'telemetry_events_2026').replace(
    /[^A-Za-z0-9_]/g,
    '_'
  )} ||--o{ ScaNN_Vector_Index : "${bqVectorIndexType} (${bqEmbeddingModel})"
  ${(rewindTableTarget || 'telemetry_events_2026').replace(
    /[^A-Za-z0-9_]/g,
    '_'
  )} }o--|| Vertex_AI_Remote_Model : "${bqAiModel} + TimesFM (${bqForecastHorizonDays}d)"
  ${(rewindTableTarget || 'telemetry_events_2026').replace(
    /[^A-Za-z0-9_]/g,
    '_'
  )} ||--o{ Continuous_Streaming_Sink : "EXPORT DATA (${bqContinuousSink})"`}
          />
        </div>
      )}

      {/* SUB-TAB 7: DATA LINEAGE BLAST-RADIUS & PARTITION/CLUSTER SURGEON (@skill:datalineage-bigquery-asset-impact-analysis) */}
      {activeSubTab === 'LINEAGE_BLAST_RADIUS' && (
        <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-extrabold font-mono text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-500" />
                  <span>
                    BigQuery Data Lineage Blast-Radius &amp; Partition/Cluster Surgeon (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      @skill:datalineage-bigquery-asset-impact-analysis
                    </code>
                    )
                  </span>
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                  DOWNSTREAM IMPACT GRAPH · VIEW AST · PARTITION SURGEON
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Resolves{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  bigquery:{projectId}.{selectedDatasetId || 'analytics_lakehouse'}.
                  {lineageTargetTable || tables[0]?.tableId || 'telemetry_events_2026'}
                </code>
                , traverses{' '}
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  datalineage.googleapis.com/v1
                </code>{' '}
                (
                <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                  :searchLinks
                </code>
                ) + live BigQuery View/Job dependencies, and synthesizes 1-click Partition &amp; Clustering hardening.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedDatasetId}
                onChange={(e) => {
                  const nextDs = e.target.value;
                  setSelectedDatasetId(nextDs);
                  fetchTables(nextDs);
                  runLineageImpactAnalysis(nextDs, '');
                }}
                className="bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono"
              >
                {(datasets.length > 0
                  ? datasets
                  : [{ datasetId: 'analytics_lakehouse' }]
                ).map((d) => (
                  <option key={d.datasetId} value={d.datasetId}>
                    Dataset: {d.datasetId}
                  </option>
                ))}
              </select>

              <select
                value={
                  lineageTargetTable ||
                  lineageData?.tableId ||
                  tables[0]?.tableId ||
                  'telemetry_events_2026'
                }
                onChange={(e) => {
                  const nextTbl = e.target.value;
                  setLineageTargetTable(nextTbl);
                  runLineageImpactAnalysis(selectedDatasetId, nextTbl);
                }}
                className="bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono"
              >
                {(tables.length > 0
                  ? tables
                  : (lineageData?.datasetTables || [
                      { tableId: 'telemetry_events_2026', type: 'TABLE' },
                    ])
                ).map((t) => (
                  <option key={t.tableId} value={t.tableId}>
                    Asset: {t.tableId} ({t.type || 'TABLE'})
                  </option>
                ))}
              </select>

              <select
                value={lineageMaxDepth}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setLineageMaxDepth(d);
                  runLineageImpactAnalysis(
                    selectedDatasetId,
                    lineageTargetTable,
                    d
                  );
                }}
                className="bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1.5 text-xs font-mono"
              >
                <option value={3}>Max Depth: 3 Hops</option>
                <option value={5}>Max Depth: 5 Hops</option>
                <option value={10}>Max Depth: 10 Hops (Default)</option>
              </select>

              <button
                type="button"
                data-feature-id="BQ_RUN_LINEAGE_BLAST_RADIUS_BTN"
                disabled={loadingLineage}
                onClick={() =>
                  runLineageImpactAnalysis(
                    selectedDatasetId,
                    lineageTargetTable || tables[0]?.tableId,
                    lineageMaxDepth
                  )
                }
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    loadingLineage ? 'animate-spin' : ''
                  }`}
                />
                <span>
                  {loadingLineage
                    ? 'Scanning Lineage...'
                    : 'Run Blast-Radius Analysis'}
                </span>
              </button>
            </div>
          </div>

          {lineageData && (
            <>
              {/* 1. Executive Summary Banner + 4 KPI Cards */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">
                    1. Executive Summary:{' '}
                    <span className="text-blue-600 dark:text-blue-400">
                      {lineageData.fqn}
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                      lineageData.analysisMetadata?.dataLineageApiEnabled
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {lineageData.analysisMetadata?.dataLineageApiEnabled
                      ? 'datalineage.googleapis.com: ENABLED'
                      : 'View/Job Provenance Active (Data Lineage API Optional)'}
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 font-mono">
                  {lineageData.executiveSummary?.statusMessage}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] font-mono uppercase text-zinc-500">
                      Downstream Assets Affected
                    </div>
                    <div className="text-base font-black font-mono text-zinc-900 dark:text-zinc-100">
                      {lineageData.executiveSummary?.totalDownstreamAssets || 0}{' '}
                      <span className="text-[10px] font-normal text-zinc-500">
                        (Max Depth:{' '}
                        {lineageData.executiveSummary?.maxDepthObserved || 0})
                      </span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] font-mono uppercase text-zinc-500">
                      Direct vs Indirect Impact
                    </div>
                    <div className="text-base font-black font-mono text-amber-600 dark:text-amber-400">
                      {lineageData.executiveSummary?.directImpactCount || 0}{' '}
                      Direct ·{' '}
                      {lineageData.executiveSummary?.indirectImpactCount || 0}{' '}
                      Indirect
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] font-mono uppercase text-zinc-500">
                      Critical Path (Prod/Dashboard)
                    </div>
                    <div className="text-base font-black font-mono text-red-600 dark:text-red-400">
                      {lineageData.executiveSummary?.criticalPathCount || 0}{' '}
                      <span className="text-[10px] font-normal text-zinc-500">
                        high-priority assets
                      </span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-[10px] font-mono uppercase text-zinc-500">
                      Analysis Scope &amp; Parent
                    </div>
                    <div className="text-[11px] font-bold font-mono text-zinc-800 dark:text-zinc-200 truncate">
                      {(
                        lineageData.analysisMetadata?.locationsSearched || [
                          'us',
                        ]
                      ).join(', ')}{' '}
                      · Depth {lineageData.analysisMetadata?.depthLimit || 10}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Canonical Blast Radius Table + Partition & Cluster Surgeon */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-7 p-4 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                      2. Downstream Blast Radius Table (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        Downstream Asset | Transform Process | Depth | Impact Type
                      </code>
                      )
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Parent: {lineageData.analysisMetadata?.parentPath}
                    </span>
                  </div>

                  {(lineageData.blastRadiusTable || []).length === 0 ? (
                    <div className="p-4 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-500">
                      No downstream dependencies found in queried locations [
                      {(
                        lineageData.analysisMetadata?.locationsSearched || [
                          'us',
                        ]
                      ).join(', ')}
                      ] for{' '}
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        {lineageData.fqn}
                      </code>
                      . You can safely modify,
                      partition, or cluster this table without breaking
                      downstream views or scheduled queries.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <table className="w-full text-left border-collapse text-[11px] font-mono">
                        <thead>
                          <tr className="bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-b border-zinc-200 dark:border-zinc-800">
                            <th className="py-2 px-2.5">Downstream Asset</th>
                            <th className="py-2 px-2.5">Transform Process</th>
                            <th className="py-2 px-2">Depth</th>
                            <th className="py-2 px-2.5">Impact Type</th>
                            <th className="py-2 px-2 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(lineageData.blastRadiusTable || []).map(
                            (row, idx) => (
                              <tr
                                key={`${row.downstreamAsset}-${idx}`}
                                className="border-b border-zinc-200/60 dark:border-zinc-800/60 bg-white dark:bg-zinc-950"
                              >
                                <td className="py-2 px-2.5 font-bold text-blue-600 dark:text-blue-400">
                                  {row.downstreamAsset}
                                </td>
                                <td className="py-2 px-2.5 text-zinc-500 truncate max-w-[200px]">
                                  {row.transformProcess}
                                </td>
                                <td className="py-2 px-2 font-bold">
                                  {row.depth}
                                </td>
                                <td className="py-2 px-2.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                      row.depth === 1
                                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                                        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                    }`}
                                  >
                                    {row.impactType}
                                  </span>
                                </td>
                                <td className="py-2 px-2 text-right">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const rawTarget = String(
                                        row.downstreamAsset || ''
                                      ).replace(/^bigquery:/i, '');
                                      const q = `SELECT *\nFROM \`${rawTarget}\`\nLIMIT 25;`;
                                      setSqlInput(q);
                                      setActiveSubTab('TABLES_SQL');
                                      handleExecuteQuery(true, q);
                                    }}
                                    className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Dry-Run →
                                  </button>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Analysis Metadata Transparency Box */}
                  <div className="p-3 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono text-zinc-500 space-y-1">
                    <div className="font-bold text-zinc-700 dark:text-zinc-300">
                      Analysis Metadata (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        @skill:datalineage-bigquery-asset-impact-analysis
                      </code>
                      ):
                    </div>
                    <div>
                      • Locations Searched:{' '}
                      {(
                        lineageData.analysisMetadata?.locationsSearched || []
                      ).join(', ')}{' '}
                      | Parent Location:{' '}
                      {lineageData.analysisMetadata?.parentPath}
                    </div>
                    <div>
                      • Depth Limit: {lineageData.analysisMetadata?.depthLimit}{' '}
                      | Process per Link Limit:{' '}
                      {lineageData.analysisMetadata?.processPerLinkLimit} | Tip:
                      Adjust Max Depth above to expand multi-hop traversal.
                    </div>
                  </div>
                </div>

                {/* 3. Partition & Cluster FinOps Surgeon */}
                <div className="xl:col-span-5 p-4 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-extrabold font-mono text-zinc-900 dark:text-zinc-100">
                      3. Partition &amp; Cluster FinOps Surgeon (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        @skill:bigquery-sql
                      </code>
                      )
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                      -{lineageData.partitionClusterAudit?.estimatedScanReductionPct || 80}% Scan Bytes
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                      <div className="text-[10px] text-zinc-500">
                        Current Partitioning
                      </div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {lineageData.partitionClusterAudit?.isPartitioned
                          ? `${lineageData.partitionClusterAudit.currentPartitionType} (${
                              lineageData.partitionClusterAudit
                                .currentPartitionField || '_PARTITIONTIME'
                            })`
                          : 'UNPARTITIONED (Full Scan Risk)'}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                      <div className="text-[10px] text-zinc-500">
                        Current Clustering
                      </div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {(
                          lineageData.partitionClusterAudit
                            ?.currentClusterFields || []
                        ).length > 0
                          ? lineageData.partitionClusterAudit.currentClusterFields.join(
                              ', '
                            )
                          : `Recommended: ${(
                              lineageData.partitionClusterAudit
                                ?.recommendedClusterCols || []
                            ).join(', ')}`}
                      </div>
                    </div>
                  </div>

                  <pre className="p-2.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10px] font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-44">
                    {lineageData.partitionClusterAudit?.optimizedMigrationDdl}
                  </pre>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-feature-id="BQ_SURGEON_PATCH_METADATA_BTN"
                      disabled={surgeonBusy || !lineageData.tableExists}
                      onClick={() =>
                        handleRunPartitionClusterSurgeon('PATCH_METADATA')
                      }
                      className="py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] font-mono font-bold cursor-pointer"
                    >
                      {surgeonBusy
                        ? 'Applying...'
                        : '1-Tap Enforce Partition Filter & Clustering'}
                    </button>
                    <button
                      type="button"
                      data-feature-id="BQ_SURGEON_CTAS_COPY_BTN"
                      disabled={surgeonBusy || !lineageData.tableExists}
                      onClick={() =>
                        handleRunPartitionClusterSurgeon(
                          'CREATE_PARTITIONED_COPY'
                        )
                      }
                      className="py-2 px-3 rounded-lg bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-mono font-bold cursor-pointer"
                    >
                      Build{' '}
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        {lineageData.tableId}_partitioned
                      </code>{' '}
                      Copy
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* SUB-TAB 8: ALLOYDB EXPRESS LIVE SQL BRIDGE */}
      {activeSubTab === 'ALLOYDB_BRIDGE' && (
        <AlloyDbBigQueryBridgePanel
          projectId={projectId}
          mode="BIGQUERY"
          onLoadBigQuerySql={(sql) => {
            setSqlInput(sql);
            setActiveSubTab('TABLES_SQL');
          }}
          onNavigateStudioTab={(tabId) => onNavigateTab?.(tabId)}
        />
      )}
    </div>
  );
}
