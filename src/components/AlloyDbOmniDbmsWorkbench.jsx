import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  Eye,
  FileCode2,
  Gauge,
  History,
  KeyRound,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Settings2,
  Table2,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';

const LABEL_CLS =
  'block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1';
const INPUT_CLS =
  'w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500';

export const OMNI_SQL_TEMPLATES = [
  {
    id: 'UUIDV7_EXTENSIONS',
    label: '1. PG Version, UUID & Omni Extensions',
    sql: "SELECT gen_random_uuid() AS tx_uuid, current_setting('server_version') AS pg_version, (SELECT EXISTS(SELECT 1 FROM pg_proc WHERE proname = 'uuidv7')) AS has_pg18_uuidv7, (SELECT string_agg(extname || ':' || extversion, ', ' ORDER BY extname) FROM pg_extension) AS active_extensions, (SELECT string_agg(name || ':' || default_version, ', ' ORDER BY name) FROM pg_available_extensions WHERE name IN ('alloydb_scann', 'vector', 'google_columnar_engine', 'pg_stat_statements')) AS available_omni_extensions;",
  },
  {
    id: 'VECTOR_SEARCH',
    label: '2. Cosine Vector Similarity (Zero-Dep SQL)',
    sql: [
      'CREATE TABLE IF NOT EXISTS local_pg18_vectors (id uuid DEFAULT gen_random_uuid() PRIMARY KEY, doc text NOT NULL, emb float8[] NOT NULL);',
      'TRUNCATE local_pg18_vectors;',
      "INSERT INTO local_pg18_vectors (doc, emb) VALUES ('AlloyDB Express PG 18', ARRAY[0.92, 0.05, 0.03]), ('Spanner Graph GQL', ARRAY[0.10, 0.85, 0.05]), ('AlloyDB Omni SCaNN', ARRAY[0.89, 0.07, 0.04]), ('Bigtable Wide-Column', ARRAY[0.15, 0.12, 0.94]);",
      "WITH q AS (SELECT ARRAY[0.90, 0.06, 0.04]::float8[] AS qv) SELECT v.doc, ROUND(((v.emb[1]*q.qv[1] + v.emb[2]*q.qv[2] + v.emb[3]*q.qv[3]) / (sqrt(v.emb[1]^2 + v.emb[2]^2 + v.emb[3]^2) * sqrt(q.qv[1]^2 + q.qv[2]^2 + q.qv[3]^2)))::numeric, 4) AS cosine_similarity FROM local_pg18_vectors v CROSS JOIN q ORDER BY cosine_similarity DESC;",
    ].join('\n'),
  },
  {
    id: 'COLUMNAR_SETTINGS',
    label: '3. AlloyDB & Columnar Engine GUC Flags',
    sql: "SELECT name, setting, COALESCE(unit, '') AS unit FROM pg_settings WHERE name LIKE 'google_columnar%' OR name LIKE 'alloydb%' OR name LIKE 'scann%' OR name LIKE 'pg_stat_statements%' OR name IN ('server_version', 'shared_buffers', 'max_connections', 'work_mem') ORDER BY name;",
  },
  {
    id: 'EXPLAIN_BUFFERS',
    label: '4. EXPLAIN (ANALYZE, BUFFERS)',
    sql: 'EXPLAIN (ANALYZE, BUFFERS) SELECT gen_random_uuid() AS tx_uuid, gs AS seq FROM generate_series(1, 250) AS gs;',
  },
  {
    id: 'OMNI_SCANN_DDL',
    label: '5. Omni Container pgvector + alloydb_scann',
    sql: [
      'CREATE EXTENSION IF NOT EXISTS vector;',
      'CREATE EXTENSION IF NOT EXISTS alloydb_scann;',
      'DROP TABLE IF EXISTS omni_scann_items;',
      'CREATE TABLE omni_scann_items (id SERIAL PRIMARY KEY, title TEXT, embedding vector(3));',
      "INSERT INTO omni_scann_items (title, embedding) VALUES ('AlloyDB Omni SCaNN', '[0.91, 0.06, 0.03]'), ('Vertex Gemini 4', '[0.88, 0.09, 0.03]'), ('BigLake Iceberg', '[0.12, 0.85, 0.03]');",
      "SELECT id, title, ROUND((1 - (embedding <=> '[0.90, 0.07, 0.03]'))::numeric, 4) AS cosine_similarity FROM omni_scann_items ORDER BY embedding <=> '[0.90, 0.07, 0.03]';",
    ].join('\n'),
  },
];

const SCHEMA_TREE_SQL = `SELECT
  t.schemaname AS table_schema,
  t.tablename AS table_name,
  COALESCE(s.n_live_tup, 0) AS est_rows,
  c.column_name,
  c.data_type,
  c.is_nullable,
  c.ordinal_position,
  EXISTS (
    SELECT 1
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
     AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'PRIMARY KEY'
      AND tc.table_schema = t.schemaname
      AND tc.table_name = t.tablename
      AND kcu.column_name = c.column_name
  ) AS is_pk
FROM pg_tables t
LEFT JOIN pg_stat_user_tables s
  ON s.schemaname = t.schemaname AND s.relname = t.tablename
LEFT JOIN information_schema.columns c
  ON c.table_schema = t.schemaname AND c.table_name = t.tablename
WHERE t.schemaname NOT IN ('pg_catalog', 'information_schema')
  AND t.tablename NOT LIKE 'pgbench_%'
ORDER BY t.schemaname, t.tablename, c.ordinal_position`;

function Chip({ tone = 'neutral', children, className = '' }) {
  const styles =
    tone === 'green'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      : tone === 'amber'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
        : tone === 'red'
          ? 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30'
          : tone === 'blue'
            ? 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30'
            : 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${styles} ${className}`}
    >
      {children}
    </span>
  );
}

function quotePgIdent(ident) {
  return `"${String(ident || '').replace(/"/g, '""')}"`;
}

function rowsToCsv(columns, rows) {
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const raw = typeof val === 'object' ? JSON.stringify(val) : String(val);
    const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => escapeCsv(c.name)).join(',');
  const lines = rows.map((r) => columns.map((c) => escapeCsv(r[c.name])).join(','));
  return [header, ...lines].join('\n');
}

/**
 * Parse psql tabular or command output so DDL/DML statements produce rich
 * completion summaries and pipe-formatted psql output can also render as a grid.
 */
function parsePsqlResult(res, executedSql = '') {
  if (!res) return null;

  // 1. Standard tabular result already parsed by backend (--csv)
  if (Array.isArray(res.columns) && res.columns.length > 0) {
    return {
      mode: 'TABLE',
      statementType: res.statementType || 'QUERY',
      columns: res.columns,
      rows: Array.isArray(res.rows) ? res.rows : [],
      rowCount: res.rowCount ?? (Array.isArray(res.rows) ? res.rows.length : 0),
      rawText: res.rawStdout || res.commandOutput || '',
    };
  }

  // 2. Check if rawStdout / commandOutput contains ASCII pipe-formatted table
  const raw = String(res.commandOutput || res.rawStdout || '').trim();
  const rawLines = raw
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);

  if (
    rawLines.length >= 3 &&
    rawLines[0].includes('|') &&
    /^[\s\-+]+$/.test(rawLines[1])
  ) {
    const colNames = rawLines[0].split('|').map((c) => c.trim());
    const dataLines = rawLines
      .slice(2)
      .filter((l) => l.includes('|') && !/^\(\d+\s+rows?\)$/i.test(l.trim()));
    if (colNames.length > 0 && colNames.every(Boolean)) {
      const columns = colNames.map((name) => ({ name }));
      const rows = dataLines.map((line) => {
        const parts = line.split('|').map((p) => p.trim());
        const obj = {};
        colNames.forEach((name, i) => {
          obj[name] = parts[i] ?? '';
        });
        return obj;
      });
      return {
        mode: 'TABLE',
        statementType: res.statementType || 'QUERY',
        columns,
        rows,
        rowCount: rows.length,
        rawText: raw,
      };
    }
  }

  // 3. Command / DDL / DML completion summary
  const commandTags = rawLines.filter(
    (l) => !/^NOTICE:/i.test(l) && !/^DETAIL:/i.test(l) && !/^HINT:/i.test(l)
  );
  const notices = rawLines.filter((l) => /^(NOTICE|DETAIL|HINT):/i.test(l));

  // Extract affected table names from the executed SQL for 1-click Preview / EXPLAIN
  const tableMatches = new Set();
  const tableRegex =
    /\b(?:CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?|INSERT\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?|ALTER\s+TABLE|ANALYZE)\s+([a-zA-Z_][\w."]*)/gi;
  let m;
  while ((m = tableRegex.exec(executedSql)) !== null) {
    const cleaned = m[1].replace(/"/g, '').trim();
    if (cleaned && !/^(ONLY|IF|EXISTS)$/i.test(cleaned)) {
      tableMatches.add(cleaned);
    }
  }

  // Compute human-friendly headline from psql command tags
  let headline = 'PostgreSQL statement completed successfully';
  if (commandTags.length === 1) {
    const tag = commandTags[0];
    const insertMatch = tag.match(/^INSERT\s+\d+\s+(\d+)$/i);
    const updateMatch = tag.match(/^UPDATE\s+(\d+)$/i);
    const deleteMatch = tag.match(/^DELETE\s+(\d+)$/i);
    if (insertMatch) {
      headline = `Inserted ${insertMatch[1]} row(s) successfully`;
    } else if (updateMatch) {
      headline = `Updated ${updateMatch[1]} row(s) successfully`;
    } else if (deleteMatch) {
      headline = `Deleted ${deleteMatch[1]} row(s) successfully`;
    } else if (/^CREATE TABLE$/i.test(tag)) {
      headline = 'Table created successfully (CREATE TABLE)';
    } else if (/^DROP TABLE$/i.test(tag)) {
      headline = 'Table dropped successfully (DROP TABLE)';
    } else if (/^TRUNCATE TABLE$/i.test(tag)) {
      headline = 'Table truncated successfully (TRUNCATE TABLE)';
    } else if (/^ANALYZE$/i.test(tag)) {
      headline = 'Table statistics updated (ANALYZE)';
    } else if (/^CREATE EXTENSION$/i.test(tag)) {
      headline = 'Extension enabled successfully (CREATE EXTENSION)';
    } else {
      headline = `${tag} completed successfully`;
    }
  } else if (commandTags.length > 1) {
    headline = `${commandTags.length} PostgreSQL commands executed successfully`;
  }

  return {
    mode: 'COMMAND',
    statementType: res.statementType || 'COMMAND',
    headline,
    commandTags: commandTags.length > 0 ? commandTags : ['OK'],
    notices,
    affectedTables: Array.from(tableMatches),
    rawText: raw || 'OK',
  };
}

function buildSchemaTree(rows) {
  const map = new Map();
  (rows || []).forEach((r) => {
    const schema = r.table_schema || 'public';
    const name = r.table_name;
    if (!name) return;
    const key = `${schema}.${name}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        schema,
        name,
        estRows: Number(r.est_rows ?? 0),
        columns: [],
      });
    }
    if (r.column_name) {
      map.get(key).columns.push({
        name: r.column_name,
        type: r.data_type || 'text',
        nullable: String(r.is_nullable).toUpperCase() !== 'NO',
        isPrimaryKey: r.is_pk === true || r.is_pk === 't' || r.is_pk === 'true',
      });
    }
  });
  return Array.from(map.values());
}

function detectPgErrorHint(errMsg, activeRuntime) {
  const s = String(errMsg || '');
  if (
    activeRuntime === 'NATIVE_PG18' &&
    /(alloydb_scann|google_columnar_engine|extension\s+"vector"\s+is\s+not\s+available)/i.test(s)
  ) {
    return 'This extension requires the official AlloyDB Omni container runtime (google/alloydbomni). Switch Runtime to DOCKER in Fleet Control to test pgvector + alloydb_scann.';
  }
  if (/relation\s+"[^"]+"\s+does\s+not\s+exist/i.test(s)) {
    return 'Table does not exist yet in this database. Run one of the DDL templates above or check the Schema Explorer on the left.';
  }
  if (/password authentication failed|connection refused/i.test(s)) {
    return 'Verify the Database, Role/User, and Password in Connection Settings, and ensure the local engine is running.';
  }
  return null;
}

export default function AlloyDbOmniDbmsWorkbench({
  run,
  busy,
  running,
  em,
  psqlInstalled,
  psqlVersion,
  pgbenchAvailable,
  pgDumpAvailable,
  toast,
  copy,
  copiedKey,
  navigateStudio,
  liveWatchTick = 0,
}) {
  const [dbName, setDbName] = useState('postgres');
  const [dbUser, setDbUser] = useState('postgres');
  const [dbPassword, setDbPassword] = useState('localdevpass');
  const [showConnSettings, setShowConnSettings] = useState(false);

  const [introspection, setIntrospection] = useState(null);
  const [schemaTables, setSchemaTables] = useState([]);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [schemaDurationMs, setSchemaDurationMs] = useState(null);
  const [tableFilter, setTableFilter] = useState('');
  const [expandedTables, setExpandedTables] = useState({});

  const [sql, setSql] = useState(OMNI_SQL_TEMPLATES[0].sql);
  const [sqlResult, setSqlResult] = useState(null);
  const [lastExecutedSql, setLastExecutedSql] = useState('');
  const [sqlDurationMs, setSqlDurationMs] = useState(null);
  const [sqlError, setSqlError] = useState(null);

  const [consoleTab, setConsoleTab] = useState('RESULTS'); // RESULTS | RAW_PSQL | BENCH_DUMP | HISTORY
  const [rowFilter, setRowFilter] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [history, setHistory] = useState([]);

  const [benchClients, setBenchClients] = useState('8');
  const [benchMode, setBenchMode] = useState('READ_ONLY');
  const [benchResult, setBenchResult] = useState(null);
  const [pgDumpText, setPgDumpText] = useState('');

  const port = em?.port || 5433;
  const activeRuntime = em?.runtimeMode || 'NATIVE_PG18';
  const livePgVer = introspection?.serverInfo?.server_version || null;
  const shQuote = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
  const cliConnCmd = `PGPASSWORD=${shQuote(dbPassword)} psql -h 127.0.0.1 -p ${port} -U ${shQuote(dbUser)} -d ${shQuote(dbName)}`;

  const copyText = useCallback(
    async (key, text, label) => {
      if (typeof copy === 'function') {
        copy(key, text, label);
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        if (toast) toast(label || 'Copied to clipboard.');
      } catch {
        if (toast) toast('Clipboard unavailable.');
      }
    },
    [copy, toast]
  );

  const fetchSchemaTree = useCallback(async () => {
    if (!running || !psqlInstalled) return;
    setSchemaLoading(true);
    const t0 = performance.now();
    try {
      const data = await run(
        'EXECUTE_PSQL',
        { dbName, dbUser, dbPassword, sql: SCHEMA_TREE_SQL },
        { silent: true }
      );
      if (data?.ok) {
        setSchemaTables(buildSchemaTree(data.rows));
        setSchemaDurationMs(Math.round(performance.now() - t0));
      }
    } finally {
      setSchemaLoading(false);
    }
  }, [run, running, psqlInstalled, dbName, dbUser, dbPassword]);

  const handleIntrospect = useCallback(
    async (silent = false) => {
      if (!running || !psqlInstalled) return;
      const data = await run(
        'INTROSPECT_OMNI',
        { dbName, dbUser, dbPassword },
        silent ? { silent: true } : {}
      );
      if (data?.ok) {
        setIntrospection(data);
        if (!silent && toast) {
          toast(
            `Connected to ${data.serverInfo?.database || dbName} (PG ${
              data.serverInfo?.server_version || '18'
            }).`
          );
        }
      }
      await fetchSchemaTree();
    },
    [run, running, psqlInstalled, dbName, dbUser, dbPassword, toast, fetchSchemaTree]
  );

  useEffect(() => {
    if (running && psqlInstalled) {
      handleIntrospect(true);
    }
  }, [running, psqlInstalled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (liveWatchTick > 0 && running && psqlInstalled) {
      fetchSchemaTree();
    }
  }, [liveWatchTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const executeSqlText = useCallback(
    async (sqlToRun) => {
      const trimmed = String(sqlToRun || '').trim();
      if (!trimmed || !running || !psqlInstalled) return;
      setSqlError(null);
      setRowFilter('');
      setSortCol(null);
      setConsoleTab('RESULTS');
      setLastExecutedSql(trimmed);

      const runTime = new Date().toLocaleTimeString();
      const t0 = performance.now();

      const data = await run(
        'EXECUTE_PSQL',
        { dbName, dbUser, dbPassword, sql: trimmed },
        {
          onError: (errData) => {
            const durationMs = Math.round(performance.now() - t0);
            const errText = errData?.error || 'PostgreSQL execution failed.';
            setSqlResult(null);
            setSqlDurationMs(durationMs);
            setSqlError({
              error: errText,
              durationMs,
              hint: detectPgErrorHint(errText, activeRuntime),
            });
            setHistory((prev) => [
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                time: runTime,
                db: dbName,
                sql: trimmed,
                ok: false,
                error: errText,
                durationMs,
              },
              ...prev.slice(0, 14),
            ]);
          },
        }
      );

      if (data?.ok) {
        const durationMs = Math.round(performance.now() - t0);
        setSqlResult(data);
        setSqlDurationMs(durationMs);
        const parsed = parsePsqlResult(data, trimmed);

        setHistory((prev) => [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            time: runTime,
            db: dbName,
            sql: trimmed,
            ok: true,
            statementType: parsed?.statementType || data.statementType || 'OK',
            rowCount: parsed?.mode === 'TABLE' ? parsed.rowCount : null,
            summaryTag:
              parsed?.mode === 'COMMAND' ? parsed.commandTags[0] : `${parsed?.rowCount ?? 0} rows`,
            durationMs,
          },
          ...prev.slice(0, 14),
        ]);

        if (toast) {
          toast(
            parsed?.mode === 'TABLE'
              ? `psql returned ${parsed.rowCount} row(s) in ${durationMs}ms.`
              : `${parsed?.headline || 'PostgreSQL statement executed'} (${durationMs}ms).`
          );
        }

        if (
          /\b(CREATE|DROP|ALTER|INSERT|UPDATE|DELETE|TRUNCATE|ANALYZE)\b/i.test(trimmed)
        ) {
          await fetchSchemaTree();
          if (/\bCREATE\s+EXTENSION|DROP\s+EXTENSION\b/i.test(trimmed)) {
            await handleIntrospect(true);
          }
        }
      }
    },
    [
      run,
      running,
      psqlInstalled,
      dbName,
      dbUser,
      dbPassword,
      activeRuntime,
      toast,
      fetchSchemaTree,
      handleIntrospect,
    ]
  );

  const handlePreviewTable = useCallback(
    async (schemaName, tableName) => {
      const qual = schemaName
        ? `${quotePgIdent(schemaName)}.${quotePgIdent(tableName)}`
        : quotePgIdent(tableName);
      const previewSql = `SELECT * FROM ${qual} LIMIT 50;`;
      setSql(previewSql);
      await executeSqlText(previewSql);
    },
    [executeSqlText]
  );

  const handleExplainTable = useCallback(
    async (schemaName, tableName) => {
      const qual = schemaName
        ? `${quotePgIdent(schemaName)}.${quotePgIdent(tableName)}`
        : quotePgIdent(tableName);
      const explainSql = `EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM ${qual} LIMIT 50;`;
      setSql(explainSql);
      await executeSqlText(explainSql);
    },
    [executeSqlText]
  );

  const handleTopQueries = async () => {
    setSqlError(null);
    setRowFilter('');
    setSortCol(null);
    setConsoleTab('RESULTS');
    const t0 = performance.now();
    const data = await run(
      'TOP_QUERIES_OMNI',
      { dbName, dbUser, dbPassword },
      {
        onError: (errData) => {
          setSqlError({
            error: errData?.error || 'pg_stat_statements query failed.',
            durationMs: Math.round(performance.now() - t0),
          });
        },
      }
    );
    if (data?.ok) {
      setSqlResult({ ...data, statementType: 'PG_STAT' });
      setSqlDurationMs(Math.round(performance.now() - t0));
      setLastExecutedSql('SELECT * FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 12;');
      if (toast) toast(`Loaded ${data.rowCount ?? 0} hot query stats from pg_stat_statements.`);
    }
  };

  const handleRunPgbench = async () => {
    setSqlError(null);
    setConsoleTab('BENCH_DUMP');
    const data = await run(
      'RUN_PGBENCH',
      {
        dbName,
        dbUser,
        dbPassword,
        clients: Number(benchClients) || 8,
        durationSec: 2,
        benchMode,
      },
      {
        onError: (errData) => {
          setSqlError({ error: errData?.error || 'pgbench execution failed.' });
        },
      }
    );
    if (data?.ok) {
      setBenchResult(data);
      if (toast) {
        toast(
          `pgbench (${data.benchMode}): ${data.tps ?? 'n/a'} TPS @ ${
            data.latencyAvgMs ?? 'n/a'
          } ms avg latency.`
        );
      }
    }
  };

  const handleExportPgDump = async () => {
    setSqlError(null);
    setConsoleTab('BENCH_DUMP');
    const data = await run(
      'EXPORT_PG_DUMP',
      { dbName, dbUser, dbPassword },
      {
        onError: (errData) => {
          setSqlError({ error: errData?.error || 'pg_dump export failed.' });
        },
      }
    );
    if (data?.ok) {
      setPgDumpText(data.ddl || '-- Empty schema');
      if (toast) {
        toast(
          `Exported live PostgreSQL ${livePgVer || ''} DDL via pg_dump (${dbName}).`
        );
      }
    }
  };

  const parsedResult = useMemo(
    () => parsePsqlResult(sqlResult, lastExecutedSql),
    [sqlResult, lastExecutedSql]
  );

  const handleDownloadCsv = useCallback(() => {
    if (!parsedResult || parsedResult.mode !== 'TABLE' || !parsedResult.columns.length) return;
    const csv = rowsToCsv(parsedResult.columns, parsedResult.rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alloydb-omni-${dbName}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    if (toast) toast('Exported CSV.');
  }, [parsedResult, dbName, toast]);

  const handleDownloadDump = useCallback(() => {
    if (!pgDumpText) return;
    const blob = new Blob([pgDumpText], { type: 'text/sql;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pg_dump-${dbName}-${Date.now()}.sql`;
    a.click();
    URL.revokeObjectURL(url);
    if (toast) toast('Downloaded pg_dump SQL snapshot.');
  }, [pgDumpText, dbName, toast]);

  const filteredTables = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return schemaTables;
    return schemaTables.filter(
      (t) =>
        t.key.toLowerCase().includes(q) ||
        t.columns.some((c) => c.name.toLowerCase().includes(q))
    );
  }, [schemaTables, tableFilter]);

  const displayedRows = useMemo(() => {
    if (!parsedResult || parsedResult.mode !== 'TABLE') return [];
    const raw = parsedResult.rows || [];
    const q = rowFilter.trim().toLowerCase();
    let list = q
      ? raw.filter((row) =>
          Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q))
        )
      : raw;
    if (sortCol) {
      list = [...list].sort((a, b) => {
        const av = a[sortCol];
        const bv = b[sortCol];
        if (av === bv) return 0;
        if (av === null || av === undefined || av === '') return 1;
        if (bv === null || bv === undefined || bv === '') return -1;
        const an = Number(av);
        const bn = Number(bv);
        const cmp =
          !Number.isNaN(an) && !Number.isNaN(bn)
            ? an - bn
            : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [parsedResult, rowFilter, sortCol, sortDir]);

  const toggleSort = (colName) => {
    if (sortCol === colName) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colName);
      setSortDir('asc');
    }
  };

  const rawPsqlOutput = useMemo(() => {
    if (sqlError) return sqlError.error;
    if (!sqlResult) return '';
    return String(
      sqlResult.rawStdout ||
        sqlResult.commandOutput ||
        (parsedResult?.mode === 'TABLE'
          ? rowsToCsv(parsedResult.columns, parsedResult.rows)
          : JSON.stringify(sqlResult, null, 2))
    ).trim();
  }, [sqlError, sqlResult, parsedResult]);

  return (
    <div className="space-y-3">
      {/* Top Runtime & Capabilities Strip */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="space-y-1">
          <div className="font-semibold text-zinc-900 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            <Layers className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {activeRuntime === 'NATIVE_PG18'
                ? `Zero-Daemon Native PostgreSQL ${livePgVer || '18'} Engine — Local AlloyDB Express Twin`
                : `AlloyDB Omni Container (google/alloydbomni:${
                    em?.omniImageTag || 'latest'
                  }${livePgVer ? ` · PG ${livePgVer}` : ''})`}
            </span>
            <Chip tone={activeRuntime === 'DOCKER' ? 'blue' : 'amber'}>
              {activeRuntime}
            </Chip>
            <Chip tone={psqlInstalled ? 'green' : 'amber'}>
              {psqlInstalled ? `psql ${psqlVersion || 'Ready'}` : 'psql Client Required'}
            </Chip>
            {pgbenchAvailable && <Chip tone="blue">pgbench Ready</Chip>}
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Live wire-protocol SQL over{' '}
            <code className="font-mono text-zinc-800 dark:text-zinc-200">127.0.0.1:{port}</code>{' '}
            with{' '}
            {activeRuntime === 'DOCKER' ? 'alloydb_scann + pgvector, ' : 'uuidv7(), '}
            pg_stat_statements, pgbench TPS profiling, and pg_dump snapshots.
          </div>
        </div>
        {navigateStudio && (
          <button
            type="button"
            onClick={() => navigateStudio('ALLOYDB_STUDIO', 'LIVE_SQL_AND_OMNI')}
            data-feature-id="EMU_BTN_OPEN_ALLOYDB_STUDIO_WB"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 cursor-pointer transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5 text-amber-500" />
            Open AlloyDB Mastery Studio
          </button>
        )}
      </div>

      {/* Main 2-Column DBMS Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* LEFT PANE: Live PostgreSQL Schema Explorer & Quick Tools */}
        <div className="xl:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Database className="w-4 h-4 text-amber-500 shrink-0" />
              <span>PostgreSQL Schema Explorer</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowConnSettings((v) => !v)}
                data-feature-id="EMU_OMNI_TOGGLE_CONN"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  showConnSettings
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                }`}
              >
                <Settings2 className="w-3 h-3" />
                Conn
              </button>
              <button
                type="button"
                onClick={() => handleIntrospect(false)}
                disabled={!running || !psqlInstalled || busy === 'INTROSPECT_OMNI'}
                data-feature-id="EMU_BTN_OMNI_INTROSPECT"
                title="Introspect catalog & refresh tables"
                className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    busy === 'INTROSPECT_OMNI' || schemaLoading ? 'animate-spin' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Connection Summary & Collapsible Credentials */}
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2.5 space-y-2 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                {dbUser}@127.0.0.1:{port}/{dbName}
              </span>
              <Chip tone={running ? 'green' : 'neutral'}>
                {livePgVer ? `PG ${livePgVer}` : activeRuntime}
              </Chip>
            </div>

            {showConnSettings && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <div>
                  <label className={LABEL_CLS}>Database</label>
                  <input
                    className={INPUT_CLS}
                    value={dbName}
                    onChange={(e) => setDbName(e.target.value)}
                    placeholder="postgres"
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Role / User</label>
                  <input
                    className={INPUT_CLS}
                    value={dbUser}
                    onChange={(e) => setDbUser(e.target.value)}
                    placeholder="postgres"
                  />
                </div>
                <div>
                  <label className={LABEL_CLS}>Password</label>
                  <input
                    type="password"
                    className={INPUT_CLS}
                    value={dbPassword}
                    onChange={(e) => setDbPassword(e.target.value)}
                    placeholder="localdevpass"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <code className="flex-1 truncate px-2 py-1 rounded bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                {cliConnCmd}
              </code>
              <button
                type="button"
                onClick={() =>
                  copyText('omni-psql-cli', cliConnCmd, 'Copied psql connection command.')
                }
                data-feature-id="EMU_BTN_COPY_OMNI_PSQL"
                className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:border-amber-500 cursor-pointer"
              >
                {copiedKey === 'omni-psql-cli' ? (
                  <Check className="w-3 h-3 text-emerald-500" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                Copy
              </button>
            </div>
          </div>

          {/* Live Tables & Columns Tree */}
          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                User Tables ({schemaTables.length})
              </div>
              {schemaDurationMs !== null && (
                <span className="text-[11px] text-zinc-400 font-mono">{schemaDurationMs}ms</span>
              )}
            </div>

            {schemaTables.length > 3 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
                <input
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  placeholder="Filter tables or columns..."
                  className={`${INPUT_CLS} pl-7`}
                />
              </div>
            )}

            {!running ? (
              <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
                Start the local PG 18 / AlloyDB Omni engine to browse live tables, columns, and extensions.
              </div>
            ) : filteredTables.length === 0 ? (
              <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500 space-y-1">
                <div>
                  No user tables in <span className="font-mono">{dbName}</span> yet.
                </div>
                <div>
                  Click <strong>2. Cosine Vector Similarity</strong> on the right and press{' '}
                  <strong>Execute via /usr/bin/psql</strong> to create a sample table.
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[340px] overflow-auto pr-0.5">
                {filteredTables.map((t) => {
                  const isOpen = !!expandedTables[t.key];
                  return (
                    <div
                      key={t.key}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-1.5 px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTables((prev) => ({ ...prev, [t.key]: !prev[t.key] }))
                          }
                          data-feature-id="EMU_DBMS_PREVIEW_TABLE"
                          className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          {isOpen ? (
                            <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          )}
                          <Table2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span
                            className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate"
                            title={t.key}
                          >
                            {t.schema === 'public' ? t.name : t.key}
                          </span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300"
                            title="Estimated live rows (pg_stat_user_tables)"
                          >
                            ~{t.estRows}
                          </span>
                          <button
                            type="button"
                            onClick={() => handlePreviewTable(t.schema, t.name)}
                            disabled={!running || !psqlInstalled || busy === 'EXECUTE_PSQL'}
                            data-feature-id="EMU_DBMS_PREVIEW_TABLE"
                            title={`Preview SELECT * FROM ${t.key} LIMIT 50`}
                            className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExplainTable(t.schema, t.name)}
                            disabled={!running || !psqlInstalled || busy === 'EXECUTE_PSQL'}
                            data-feature-id="EMU_OMNI_EXPLAIN_TABLE"
                            title={`EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM ${t.key} LIMIT 50`}
                            className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 px-2.5 py-1.5 space-y-1">
                          {t.columns.length === 0 ? (
                            <div className="text-[11px] text-zinc-500">No columns returned.</div>
                          ) : (
                            t.columns.map((col) => (
                              <div
                                key={col.name}
                                className="flex items-center justify-between gap-2 text-[11px] font-mono"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {col.isPrimaryKey ? (
                                    <KeyRound className="w-3 h-3 text-amber-500 shrink-0" />
                                  ) : (
                                    <span className="w-3 inline-block shrink-0" />
                                  )}
                                  <span className="text-zinc-800 dark:text-zinc-200 truncate">
                                    {col.name}
                                  </span>
                                </div>
                                <span className="text-zinc-500 dark:text-zinc-400 shrink-0">
                                  {col.type}
                                  {!col.nullable ? ' · NN' : ''}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active & Available Extensions */}
          {introspection && (
            <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800 text-[11px]">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1">
                  Active Extensions ({(introspection.extensions || []).length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {(introspection.extensions || []).map((ext) => (
                    <Chip key={ext.extname}>
                      {ext.extname} v{ext.extversion}
                    </Chip>
                  ))}
                  {(introspection.extensions || []).length === 0 && (
                    <span className="text-zinc-500">No extensions installed.</span>
                  )}
                </div>
              </div>

              {(introspection.availableExtensions || []).length > 0 && (
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1">
                    1-Click Enable Extensions
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {introspection.availableExtensions.map((ae) => (
                      <button
                        key={ae.name}
                        type="button"
                        data-feature-id="EMU_BTN_OMNI_ENABLE_EXT"
                        data-omni-ext={ae.name}
                        onClick={() => {
                          setSql(
                            `CREATE EXTENSION IF NOT EXISTS "${ae.name}";\nSELECT extname, extversion FROM pg_extension ORDER BY extname;`
                          );
                          setSqlError(null);
                        }}
                        className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 bg-white dark:bg-zinc-900 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 cursor-pointer transition-colors"
                      >
                        + {ae.name} ({ae.installed_version || ae.default_version})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick Actions: pgbench & pg_dump */}
          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Benchmark &amp; Schema Snapshot
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div data-feature-id="EMU_OPT_PGBENCH_CLIENTS">
                <label className={LABEL_CLS}>Clients (-c)</label>
                <select
                  className={INPUT_CLS}
                  value={benchClients}
                  onChange={(e) => setBenchClients(e.target.value)}
                >
                  <option value="4">4 Clients</option>
                  <option value="8">8 Clients</option>
                  <option value="16">16 Clients</option>
                </select>
              </div>
              <div data-feature-id="EMU_OPT_PGBENCH_PROFILE">
                <label className={LABEL_CLS}>Profile</label>
                <select
                  className={INPUT_CLS}
                  value={benchMode}
                  onChange={(e) => setBenchMode(e.target.value)}
                >
                  <option value="READ_ONLY">SELECT (-S)</option>
                  <option value="TPC_B">TPC-B ACID</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleRunPgbench}
                disabled={!running || !pgbenchAvailable || busy === 'RUN_PGBENCH'}
                data-feature-id="EMU_BTN_OMNI_PGBENCH"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
              >
                {busy === 'RUN_PGBENCH' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Gauge className="w-3.5 h-3.5" />
                )}
                Run 2s pgbench
              </button>
              {pgDumpAvailable && (
                <button
                  type="button"
                  onClick={handleExportPgDump}
                  disabled={!running || busy === 'EXPORT_PG_DUMP'}
                  data-feature-id="EMU_BTN_OMNI_PG_DUMP"
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  {busy === 'EXPORT_PG_DUMP' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileCode2 className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  pg_dump
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT PANE: PG 18 SQL IDE & 4-Tab Results Console */}
        <div className="xl:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
          {/* IDE Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Terminal className="w-4 h-4 text-amber-500 shrink-0" />
              <span>PostgreSQL 18 SQL IDE</span>
              <Chip>{dbName}</Chip>
              <Chip tone={activeRuntime === 'DOCKER' ? 'blue' : 'amber'}>
                {livePgVer ? `PG ${livePgVer}` : activeRuntime}
              </Chip>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Ctrl+Enter to execute</span>
          </div>

          {/* Starter SQL Templates */}
          <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
            {OMNI_SQL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSql(tpl.sql);
                  setSqlError(null);
                }}
                data-feature-id={`EMU_BTN_OMNI_TPL_${tpl.id}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {/* Monospace SQL Editor */}
          <div>
            <textarea
              rows={6}
              className={`${INPUT_CLS} leading-relaxed`}
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  executeSqlText(sql);
                }
              }}
              placeholder="Write PostgreSQL 18 SQL, DDL, EXPLAIN (ANALYZE, BUFFERS), or alloydb_scann queries..."
            />
          </div>

          {/* Primary Action Toolbar */}
          <div data-action-toolbar="true" className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => executeSqlText(sql)}
                disabled={!running || !psqlInstalled || !sql.trim() || busy === 'EXECUTE_PSQL'}
                data-feature-id="EMU_BTN_OMNI_EXEC_PSQL"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
              >
                {busy === 'EXECUTE_PSQL' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                Execute via /usr/bin/psql
              </button>
              <button
                type="button"
                onClick={handleTopQueries}
                disabled={!running || !psqlInstalled || busy === 'TOP_QUERIES_OMNI'}
                data-feature-id="EMU_BTN_OMNI_TOP_QUERIES"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer transition-colors"
              >
                {busy === 'TOP_QUERIES_OMNI' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Activity className="w-3.5 h-3.5 text-amber-500" />
                )}
                pg_stat_statements Hot Queries
              </button>
              <button
                type="button"
                onClick={() => {
                  setSql('');
                  setSqlError(null);
                }}
                disabled={!sql}
                data-feature-id="EMU_DBMS_CLEAR_EDITOR"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
            {benchResult?.tps && (
              <Chip tone="green">
                <Gauge className="w-3 h-3" />
                {benchResult.tps.toLocaleString()} TPS
              </Chip>
            )}
          </div>

          {/* Inline Diagnostic Error Banner */}
          {sqlError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50/90 dark:bg-red-950/35 p-3 space-y-1.5 text-[11px]"
            >
              <div className="flex flex-wrap items-center gap-2 font-semibold text-red-700 dark:text-red-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>PostgreSQL Execution Error</span>
                <Chip>{activeRuntime}</Chip>
                {sqlError.durationMs !== undefined && <Chip>{sqlError.durationMs}ms</Chip>}
              </div>
              <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-red-900 dark:text-red-200 bg-white/70 dark:bg-zinc-950/60 rounded p-2 border border-red-200 dark:border-red-900/60">
                {sqlError.error || 'PostgreSQL statement failed.'}
              </pre>
              {sqlError.hint && (
                <div className="text-zinc-800 dark:text-zinc-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded px-2.5 py-1.5">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">Hint: </span>
                  {sqlError.hint}
                </div>
              )}
            </div>
          )}

          {/* 4-Tab Results Console */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { id: 'RESULTS', label: 'Results', icon: Table2, featureId: 'EMU_DBMS_TAB_RESULTS' },
                  { id: 'RAW_PSQL', label: 'Raw psql', icon: Terminal, featureId: 'EMU_OMNI_TAB_RAW_PSQL' },
                  { id: 'BENCH_DUMP', label: 'pgbench / Dump', icon: Gauge, featureId: 'EMU_OMNI_TAB_PGBENCH' },
                  { id: 'HISTORY', label: `History (${history.length})`, icon: History, featureId: 'EMU_DBMS_TAB_HISTORY' },
                ].map((t) => {
                  const TabIcon = t.icon;
                  const active = consoleTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setConsoleTab(t.id)}
                      data-feature-id={t.featureId}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                        active
                          ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold'
                          : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <TabIcon className="w-3.5 h-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {consoleTab === 'RESULTS' && parsedResult && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <Chip tone="green">{parsedResult.statementType}</Chip>
                  {sqlDurationMs !== null && (
                    <Chip>
                      <Clock className="w-3 h-3" />
                      {sqlDurationMs}ms
                    </Chip>
                  )}
                  {parsedResult.mode === 'TABLE' && parsedResult.columns.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'omni-json-rows',
                            JSON.stringify(parsedResult.rows, null, 2),
                            'Copied JSON rows to clipboard.'
                          )
                        }
                        data-feature-id="EMU_DBMS_COPY_JSON"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        Copy JSON
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadCsv}
                        data-feature-id="EMU_DBMS_EXPORT_CSV"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        Export CSV
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* TAB 1: RESULTS */}
            {consoleTab === 'RESULTS' && (
              <div className="space-y-2.5">
                {!parsedResult ? (
                  <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                    Run any PostgreSQL 18 DDL, DML, EXPLAIN, or SELECT query to inspect live rows, execution plans, and completion status here.
                  </div>
                ) : parsedResult.mode === 'COMMAND' ? (
                  /* Rich Green Completion Card for DDL / DML */
                  <div className="rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 p-3 space-y-2 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{parsedResult.headline}</span>
                      </div>
                      {sqlDurationMs !== null && (
                        <span className="font-mono text-zinc-600 dark:text-zinc-400">
                          {sqlDurationMs}ms
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {parsedResult.commandTags.map((tag, idx) => (
                        <Chip key={`${tag}-${idx}`} tone="green">
                          {tag}
                        </Chip>
                      ))}
                    </div>

                    {parsedResult.notices.length > 0 && (
                      <div className="rounded bg-white/80 dark:bg-zinc-950/60 border border-emerald-200 dark:border-emerald-900/60 px-2.5 py-1.5 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 space-y-0.5">
                        {parsedResult.notices.map((n, idx) => (
                          <div key={idx}>{n}</div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {parsedResult.affectedTables.map((tbl) => {
                        const parts = tbl.split('.');
                        const sName = parts.length > 1 ? parts[0] : '';
                        const tName = parts.length > 1 ? parts[1] : parts[0];
                        return (
                          <React.Fragment key={tbl}>
                            <button
                              type="button"
                              onClick={() => handlePreviewTable(sName, tName)}
                              data-feature-id="EMU_DBMS_PREVIEW_TABLE"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Preview {tbl}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExplainTable(sName, tName)}
                              data-feature-id="EMU_OMNI_EXPLAIN_TABLE"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                            >
                              <Zap className="w-3 h-3 text-amber-500" />
                              EXPLAIN ANALYZE
                            </button>
                          </React.Fragment>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setConsoleTab('RAW_PSQL')}
                        data-feature-id="EMU_OMNI_TAB_RAW_PSQL"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        View Raw psql
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Sortable Data Grid */
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                      <span>
                        Showing <strong>{displayedRows.length}</strong> of{' '}
                        <strong>{parsedResult.rowCount}</strong> row(s)
                      </span>
                      {parsedResult.rows.length > 5 && (
                        <input
                          value={rowFilter}
                          onChange={(e) => setRowFilter(e.target.value)}
                          placeholder="Filter rows..."
                          className="w-44 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                        />
                      )}
                    </div>

                    <div className="overflow-auto max-h-72 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <table className="w-full text-[11px] border-collapse">
                        <thead className="sticky top-0 bg-zinc-100 dark:bg-zinc-900 z-10">
                          <tr>
                            <th className="w-8 text-right px-2 py-1.5 text-zinc-400 font-mono border-b border-zinc-200 dark:border-zinc-800">
                              #
                            </th>
                            {parsedResult.columns.map((c) => (
                              <th
                                key={c.name}
                                onClick={() => toggleSort(c.name)}
                                className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
                              >
                                <span className="inline-flex items-center gap-1">
                                  <span>{c.name}</span>
                                  {sortCol === c.name &&
                                    (sortDir === 'asc' ? (
                                      <ArrowUp className="w-3 h-3 text-amber-500" />
                                    ) : (
                                      <ArrowDown className="w-3 h-3 text-amber-500" />
                                    ))}
                                </span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {displayedRows.length === 0 ? (
                            <tr>
                              <td
                                colSpan={parsedResult.columns.length + 1}
                                className="px-3 py-4 text-center text-zinc-500"
                              >
                                Query succeeded
                                {sqlDurationMs !== null ? ` in ${sqlDurationMs}ms` : ''} — 0 rows
                                matched.
                              </td>
                            </tr>
                          ) : (
                            displayedRows.map((r, idx) => (
                              <tr
                                key={idx}
                                className="border-t border-zinc-200/80 dark:border-zinc-800/80 hover:bg-amber-500/5"
                              >
                                <td className="px-2 py-1.5 text-right font-mono text-zinc-400">
                                  {idx + 1}
                                </td>
                                {parsedResult.columns.map((c) => {
                                  const val = r[c.name];
                                  const isNull = val === null || val === undefined;
                                  const textVal = isNull
                                    ? 'NULL'
                                    : typeof val === 'object'
                                      ? JSON.stringify(val)
                                      : String(val);
                                  return (
                                    <td
                                      key={c.name}
                                      onClick={() =>
                                        copyText(`cell-${idx}-${c.name}`, textVal, `Copied ${c.name}.`)
                                      }
                                      title="Click to copy cell value"
                                      className="px-2.5 py-1.5 font-mono text-zinc-800 dark:text-zinc-200 cursor-pointer max-w-md truncate"
                                    >
                                      {isNull ? (
                                        <span className="italic text-zinc-400">NULL</span>
                                      ) : (
                                        textVal
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: RAW PSQL */}
            {consoleTab === 'RAW_PSQL' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                  <span>Exact stdout / stderr from /usr/bin/psql</span>
                  <button
                    type="button"
                    disabled={!rawPsqlOutput}
                    onClick={() =>
                      copyText('omni-raw-psql', rawPsqlOutput, 'Copied raw psql output.')
                    }
                    data-feature-id="EMU_DBMS_COPY_SNIPPET"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                  >
                    {copiedKey === 'omni-raw-psql' ? (
                      <Check className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Copy Output
                  </button>
                </div>
                <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words">
                  {rawPsqlOutput || '-- Execute a PostgreSQL statement to inspect raw psql output'}
                </pre>
              </div>
            )}

            {/* TAB 3: PGBENCH / DUMP */}
            {consoleTab === 'BENCH_DUMP' && (
              <div className="space-y-3">
                {/* pgbench KPIs & Raw Output */}
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      <Gauge className="w-3.5 h-3.5 text-amber-500" />
                      <span>Live pgbench Micro-Benchmark</span>
                      {benchResult?.benchMode && <Chip>{benchResult.benchMode}</Chip>}
                    </div>
                    {benchResult?.rawOutput && (
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'omni-pgbench-raw',
                            benchResult.rawOutput,
                            'Copied pgbench report.'
                          )
                        }
                        data-feature-id="EMU_DBMS_COPY_SNIPPET"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        Copy Report
                      </button>
                    )}
                  </div>

                  {benchResult ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2">
                          <div className="text-[11px] uppercase text-zinc-500">Throughput</div>
                          <div className="font-bold text-emerald-700 dark:text-emerald-300 font-mono">
                            {benchResult.tps?.toLocaleString() ?? 'n/a'} TPS
                          </div>
                        </div>
                        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2">
                          <div className="text-[11px] uppercase text-zinc-500">Avg Latency</div>
                          <div className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                            {benchResult.latencyAvgMs ?? 'n/a'} ms
                          </div>
                        </div>
                        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2">
                          <div className="text-[11px] uppercase text-zinc-500">Transactions</div>
                          <div className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                            {benchResult.transactionsProcessed?.toLocaleString() ?? 'n/a'}
                          </div>
                        </div>
                        <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2">
                          <div className="text-[11px] uppercase text-zinc-500">Conn Setup</div>
                          <div className="font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                            {benchResult.initialConnMs ?? 'n/a'} ms
                          </div>
                        </div>
                      </div>
                      {benchResult.rawOutput && (
                        <pre className="max-h-36 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
                          {benchResult.rawOutput}
                        </pre>
                      )}
                    </>
                  ) : (
                    <div className="text-[11px] text-zinc-500">
                      Click <strong>Run 2s pgbench</strong> on the left to measure live TPS and latency against 127.0.0.1:{port} (auto-initializes scale=1 on first run).
                    </div>
                  )}
                </div>

                {/* pg_dump Schema Snapshot */}
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                      <FileCode2 className="w-3.5 h-3.5 text-amber-500" />
                      <span>Portable Schema Snapshot (pg_dump --schema-only)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!pgDumpText}
                        onClick={() => {
                          setSql(pgDumpText);
                          if (toast) toast('Loaded pg_dump DDL into SQL editor.');
                        }}
                        data-feature-id="EMU_DBMS_HISTORY_LOAD"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        Load in Editor
                      </button>
                      <button
                        type="button"
                        disabled={!pgDumpText}
                        onClick={() =>
                          copyText('omni-pgdump', pgDumpText, 'Copied pg_dump DDL snapshot.')
                        }
                        data-feature-id="EMU_BTN_COPY_PGDUMP"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                      >
                        {copiedKey === 'omni-pgdump' ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        Copy DDL
                      </button>
                      <button
                        type="button"
                        disabled={!pgDumpText}
                        onClick={handleDownloadDump}
                        data-feature-id="EMU_OMNI_DOWNLOAD_DUMP"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        Download .sql
                      </button>
                    </div>
                  </div>
                  <pre className="max-h-48 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
                    {pgDumpText ||
                      '-- Click "pg_dump" on the left to extract clean, owner-free PostgreSQL 18 DDL ready for Cloud AlloyDB Express.'}
                  </pre>
                </div>
              </div>
            )}

            {/* TAB 4: HISTORY */}
            {consoleTab === 'HISTORY' && (
              <div className="space-y-1.5 max-h-72 overflow-auto">
                {history.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                    No SQL statements executed in this session yet.
                  </div>
                ) : (
                  history.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2 space-y-1 text-[11px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Chip tone={h.ok ? 'green' : 'red'}>
                            {h.ok ? h.statementType || 'OK' : 'ERROR'}
                          </Chip>
                          {h.ok && h.summaryTag && <Chip>{h.summaryTag}</Chip>}
                          <span className="font-mono text-zinc-500">{h.db}</span>
                          <span className="text-zinc-400">{h.time}</span>
                          {h.durationMs !== null && h.durationMs !== undefined && (
                            <span className="font-mono text-zinc-500">{h.durationMs}ms</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSql(h.sql);
                              setConsoleTab('RESULTS');
                            }}
                            data-feature-id="EMU_DBMS_HISTORY_LOAD"
                            className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            disabled={!running || !psqlInstalled || busy === 'EXECUTE_PSQL'}
                            onClick={() => {
                              setSql(h.sql);
                              executeSqlText(h.sql);
                            }}
                            data-feature-id="EMU_DBMS_HISTORY_RERUN"
                            className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                          >
                            Re-run
                          </button>
                        </div>
                      </div>
                      <div
                        className="font-mono text-zinc-800 dark:text-zinc-200 truncate"
                        title={h.sql}
                      >
                        {h.sql.replace(/\s+/g, ' ')}
                      </div>
                      {!h.ok && h.error && (
                        <div className="text-red-600 dark:text-red-400 truncate">{h.error}</div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
