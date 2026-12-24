import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Database,
  Download,
  Eye,
  FileCode2,
  History,
  KeyRound,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Terminal,
  Trash2,
} from 'lucide-react';

const LABEL_CLS =
  'block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1';
const INPUT_CLS =
  'w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500';

export const SPANNER_SQL_TEMPLATES = [
  {
    id: 'GRAPH_DDL',
    label: '1. Graph Tables DDL',
    dialect: 'GOOGLE_STANDARD_SQL',
    sql: `CREATE TABLE IF NOT EXISTS FinAccount (
  id INT64 NOT NULL,
  owner STRING(128),
  risk_tier STRING(32)
) PRIMARY KEY (id);

CREATE TABLE IF NOT EXISTS FinTransfer (
  id INT64 NOT NULL,
  t_id INT64 NOT NULL,
  to_id INT64 NOT NULL,
  amount FLOAT64,
  FOREIGN KEY (to_id) REFERENCES FinAccount (id)
) PRIMARY KEY (id, t_id),
  INTERLEAVE IN PARENT FinAccount ON DELETE CASCADE`,
  },
  {
    id: 'SEED_DATA',
    label: '2. Insert Sample Rows',
    dialect: 'GOOGLE_STANDARD_SQL',
    sql: `INSERT OR UPDATE INTO FinAccount (id, owner, risk_tier) VALUES (1, 'Treasury Vault', 'LOW'), (2, 'Edge Gateway', 'HIGH')`,
  },
  {
    id: 'PROP_GRAPH',
    label: '3. CREATE PROPERTY GRAPH',
    dialect: 'GOOGLE_STANDARD_SQL',
    sql: `CREATE OR REPLACE PROPERTY GRAPH FinGraph
  NODE TABLES (FinAccount)
  EDGE TABLES (
    FinTransfer
      SOURCE KEY (id) REFERENCES FinAccount (id)
      DESTINATION KEY (to_id) REFERENCES FinAccount (id)
      LABEL Transfers
  )`,
  },
  {
    id: 'QUERY_ACCOUNTS',
    label: '4. Query Accounts',
    dialect: 'GOOGLE_STANDARD_SQL',
    sql: `SELECT id, owner, risk_tier FROM FinAccount ORDER BY id`,
  },
  {
    id: 'PG_DDL',
    label: 'PG: 1. Create Tables DDL',
    dialect: 'POSTGRESQL',
    sql: `CREATE TABLE IF NOT EXISTS fin_account (
  id bigint NOT NULL PRIMARY KEY,
  owner varchar(128),
  risk_tier varchar(32)
);

CREATE TABLE IF NOT EXISTS fin_transfer (
  id bigint NOT NULL,
  t_id bigint NOT NULL,
  to_id bigint NOT NULL,
  amount double precision,
  PRIMARY KEY (id, t_id),
  CONSTRAINT fk_fin_transfer_to FOREIGN KEY (to_id) REFERENCES fin_account (id)
) INTERLEAVE IN PARENT fin_account ON DELETE CASCADE`,
  },
  {
    id: 'PG_SEED',
    label: 'PG: 2. Insert & Query',
    dialect: 'POSTGRESQL',
    sql: `INSERT INTO fin_account (id, owner, risk_tier)
VALUES (1, 'Treasury Vault', 'LOW'), (2, 'Edge Gateway', 'HIGH')
ON CONFLICT (id) DO NOTHING;

SELECT id, owner, risk_tier FROM fin_account ORDER BY id`,
  },
  {
    id: 'PG_CATALOG',
    label: 'PG: 3. Inspect Tables',
    dialect: 'POSTGRESQL',
    sql: `SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema = 'public'`,
  },
];

function Chip({ tone = 'neutral', children }) {
  const styles =
    tone === 'green'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      : tone === 'amber'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
        : tone === 'red'
          ? 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30'
          : 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25';
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${styles}`}
    >
      {children}
    </span>
  );
}

function quoteIdent(name, dialect) {
  return dialect === 'POSTGRESQL' ? `"${name}"` : `\`${name}\``;
}

function buildSampleInsertSql(table, dialect) {
  const cols = table.columns || [];
  const nextId = Math.max(1, Number(table.rowCount || 0) + 1);
  if (cols.length === 0) {
    return `INSERT INTO ${quoteIdent(table.name, dialect)} VALUES ();`;
  }
  const colNames = cols.map((c) => quoteIdent(c.name, dialect)).join(', ');
  const values = cols
    .map((c) => {
      const t = String(c.type || '').toUpperCase();
      if (t.includes('INT') || t.includes('BIGINT') || t.includes('SERIAL')) return String(nextId);
      if (t.includes('FLOAT') || t.includes('DOUBLE') || t.includes('NUMERIC')) return '42.5';
      if (t.includes('BOOL')) return 'true';
      return `'sample_${c.name}_${nextId}'`;
    })
    .join(', ');
  const prefix =
    dialect === 'POSTGRESQL' ? 'INSERT INTO' : 'INSERT OR UPDATE INTO';
  const suffix = dialect === 'POSTGRESQL' ? '\nON CONFLICT DO NOTHING;' : ';';
  return `${prefix} ${quoteIdent(table.name, dialect)} (${colNames})\nVALUES (${values})${suffix}`;
}

function rowsToCsv(columns, rows) {
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const s = typeof val === 'object' ? JSON.stringify(val) : String(val);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => escapeCsv(c.name)).join(',');
  const lines = rows.map((r) => columns.map((c) => escapeCsv(r[c.name])).join(','));
  return [header, ...lines].join('\n');
}

export default function SpannerDbmsWorkbench({ run, busy, running, toast, liveWatchTick = 0 }) {
  const [instances, setInstances] = useState([]);
  const [databases, setDatabases] = useState([]);
  const [instanceId, setInstanceId] = useState('local-instance');
  const [databaseId, setDatabaseId] = useState('local-db');
  const [databaseDialect, setDatabaseDialect] = useState('GOOGLE_STANDARD_SQL');
  const [showCreateDb, setShowCreateDb] = useState(false);

  const [schema, setSchema] = useState(null);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [tableFilter, setTableFilter] = useState('');
  const [expandedTables, setExpandedTables] = useState({});

  const [sql, setSql] = useState('SELECT 1 AS local_spanner_ready');
  const [result, setResult] = useState(null);
  const [sqlError, setSqlError] = useState(null);
  const [consoleTab, setConsoleTab] = useState('RESULTS'); // RESULTS | JSON | DDL | HISTORY
  const [rowFilter, setRowFilter] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [history, setHistory] = useState([]);

  const activeDb = useMemo(
    () =>
      databases.find((d) => d.instanceId === instanceId && d.databaseId === databaseId) || null,
    [databases, instanceId, databaseId]
  );
  const effectiveDialect = activeDb?.databaseDialect || databaseDialect;

  const visibleTemplates = useMemo(
    () => SPANNER_SQL_TEMPLATES.filter((t) => t.dialect === effectiveDialect),
    [effectiveDialect]
  );

  const fetchSchema = useCallback(
    async (inst, db) => {
      if (!running || !inst || !db) return;
      setSchemaLoading(true);
      try {
        const data = await run(
          'INSPECT_SCHEMA',
          { instanceId: inst, databaseId: db },
          { silent: true }
        );
        if (data?.ok) {
          setSchema(data);
        }
      } finally {
        setSchemaLoading(false);
      }
    },
    [run, running]
  );

  const refresh = useCallback(async () => {
    const data = await run('LIST_INSTANCES');
    if (data) {
      const nextInstances = data.instances || [];
      const nextDatabases = data.databases || [];
      setInstances(nextInstances);
      setDatabases(nextDatabases);
      if (nextDatabases.length === 0) {
        setShowCreateDb(true);
        setSchema(null);
      } else {
        const match = nextDatabases.find(
          (d) => d.instanceId === instanceId && d.databaseId === databaseId
        );
        const target = match || nextDatabases[0];
        if (!match && target) {
          setInstanceId(target.instanceId);
          setDatabaseId(target.databaseId);
          setDatabaseDialect(target.databaseDialect || 'GOOGLE_STANDARD_SQL');
        }
        if (target) {
          await fetchSchema(target.instanceId, target.databaseId);
        }
      }
    }
  }, [run, instanceId, databaseId, fetchSchema]);

  useEffect(() => {
    if (running) refresh();
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (liveWatchTick > 0 && running) refresh();
  }, [liveWatchTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const selectDatabase = useCallback(
    async (d) => {
      setInstanceId(d.instanceId);
      setDatabaseId(d.databaseId);
      setDatabaseDialect(d.databaseDialect || 'GOOGLE_STANDARD_SQL');
      setSqlError(null);
      setResult(null);
      await fetchSchema(d.instanceId, d.databaseId);
    },
    [fetchSchema]
  );

  const handleBootstrap = async () => {
    setSqlError(null);
    const data = await run(
      'BOOTSTRAP_INSTANCE_DB',
      {
        instanceId: instanceId.trim() || undefined,
        databaseId: databaseId.trim() || undefined,
        databaseDialect,
      },
      { onError: (errData) => setSqlError(errData) }
    );
    if (data) {
      setInstanceId(data.instanceId);
      setDatabaseId(data.databaseId);
      setDatabaseDialect(data.databaseDialect || databaseDialect);
      setShowCreateDb(false);
      toast(`Local Spanner ${data.databaseName} (${data.databaseDialect}) is ready.`);
      await refresh();
      await fetchSchema(data.instanceId, data.databaseId);
    }
  };

  const executeSqlText = useCallback(
    async (sqlToRun) => {
      const trimmed = String(sqlToRun || '').trim();
      if (!trimmed || !running) return;
      setSqlError(null);
      setRowFilter('');
      setSortCol(null);
      setConsoleTab('RESULTS');
      const runTime = new Date().toLocaleTimeString();

      const data = await run(
        'EXECUTE_SQL',
        {
          instanceId: instanceId.trim() || undefined,
          databaseId: databaseId.trim() || undefined,
          sql: trimmed,
        },
        {
          onError: (errData) => {
            setResult(null);
            setSqlError(errData);
            setHistory((prev) => [
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                time: runTime,
                db: `${instanceId}/${databaseId}`,
                sql: trimmed,
                ok: false,
                error: errData?.error || 'Execution failed',
                durationMs: errData?.durationMs ?? null,
              },
              ...prev.slice(0, 14),
            ]);
          },
        }
      );

      if (data) {
        setResult(data);
        setHistory((prev) => [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            time: runTime,
            db: `${instanceId}/${databaseId}`,
            sql: trimmed,
            ok: true,
            statementType: data.statementType,
            rowCount: data.rowCount ?? data.rowCountExact ?? data.statementsExecuted ?? 0,
            tableRowDelta: data.tableRowDelta || null,
            durationMs: data.durationMs ?? null,
          },
          ...prev.slice(0, 14),
        ]);
        const delta = data.tableRowDelta;
        if (delta && delta.netChange === 0 && data.statementType === 'DML') {
          toast(
            `Updated ${data.rowCountExact ?? 0} existing row(s) in place on ${delta.table} (0 new rows, total ${delta.after}).`
          );
        } else if (delta && delta.netChange > 0) {
          toast(
            `Inserted +${delta.netChange} new row(s) into ${delta.table} (${delta.before} -> ${delta.after} rows).`
          );
        } else {
          toast(
            `Spanner ${data.statementType} succeeded${data.durationMs !== undefined ? ` (${data.durationMs}ms)` : ''}.`
          );
        }
        if (data.statementType !== 'QUERY') {
          await fetchSchema(instanceId.trim(), databaseId.trim());
        }
      }
    },
    [run, running, instanceId, databaseId, toast, fetchSchema]
  );

  const handlePreviewTable = useCallback(
    async (tableName) => {
      const previewSql = `SELECT * FROM ${quoteIdent(tableName, effectiveDialect)} LIMIT 50`;
      setSql(previewSql);
      await executeSqlText(previewSql);
    },
    [effectiveDialect, executeSqlText]
  );

  const handleCopy = useCallback(
    async (text, label) => {
      try {
        await navigator.clipboard.writeText(text);
        toast(`Copied ${label} to clipboard.`);
      } catch {
        toast(`Clipboard unavailable for ${label}.`);
      }
    },
    [toast]
  );

  const handleDownloadCsv = useCallback(() => {
    if (!result?.columns?.length) return;
    const csv = rowsToCsv(result.columns, result.rows || []);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spanner-${databaseId}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported CSV.');
  }, [result, databaseId, toast]);

  const filteredTables = useMemo(() => {
    const tables = schema?.tables || [];
    const q = tableFilter.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.columns || []).some((c) => c.name.toLowerCase().includes(q))
    );
  }, [schema, tableFilter]);

  const displayedRows = useMemo(() => {
    const raw = result?.rows || [];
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
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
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
  }, [result, rowFilter, sortCol, sortDir]);

  const toggleSort = (colName) => {
    if (sortCol === colName) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colName);
      setSortDir('asc');
    }
  };

  const fullDdlText = useMemo(
    () => (schema?.ddlStatements || []).map((s) => `${s};`).join('\n\n'),
    [schema]
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
      {/* LEFT PANE: Database & Live Schema Explorer */}
      <div className="xl:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Database className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Database &amp; Schema Explorer</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCreateDb((v) => !v)}
              data-feature-id="EMU_SPANNER_NEW_DB"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                showCreateDb
                  ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Plus className="w-3 h-3" />
              New DB
            </button>
            <button
              type="button"
              onClick={refresh}
              disabled={!running || busy === 'LIST_INSTANCES'}
              data-feature-id="EMU_BTN_LIST_SPANNER_INSTANCES"
              title="Refresh instances & schema"
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${busy === 'LIST_INSTANCES' || schemaLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Collapsible Bootstrap New Instance / DB Form */}
        {showCreateDb && (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={LABEL_CLS}>Instance ID</label>
                <input
                  className={INPUT_CLS}
                  value={instanceId}
                  onChange={(e) => setInstanceId(e.target.value)}
                  placeholder="local-instance"
                />
              </div>
              <div>
                <label className={LABEL_CLS}>Database ID</label>
                <input
                  className={INPUT_CLS}
                  value={databaseId}
                  onChange={(e) => setDatabaseId(e.target.value)}
                  placeholder="local-db"
                />
              </div>
            </div>
            <div data-feature-id="EMU_OPT_SPANNER_DIALECT">
              <label className={LABEL_CLS}>SQL Dialect</label>
              <select
                className={INPUT_CLS}
                value={databaseDialect}
                onChange={(e) => setDatabaseDialect(e.target.value)}
              >
                <option value="GOOGLE_STANDARD_SQL">GOOGLE_STANDARD_SQL</option>
                <option value="POSTGRESQL">POSTGRESQL (PG Interface)</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleBootstrap}
              disabled={!running || busy === 'BOOTSTRAP_INSTANCE_DB'}
              data-feature-id="EMU_BTN_BOOTSTRAP_SPANNER"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'BOOTSTRAP_INSTANCE_DB' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              Bootstrap Local Instance &amp; DB
            </button>
          </div>
        )}

        {/* Active Instances & Databases Switcher */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Instances &amp; Databases ({databases.length})
          </div>
          {instances.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
              No local Spanner databases yet. Click <strong>Bootstrap Local Instance &amp; DB</strong> above to create one.
            </div>
          ) : (
            <div className="space-y-1.5">
              {instances.map((inst) => (
                <div
                  key={inst.name}
                  className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2 space-y-1.5"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                    <Layers className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="font-mono">{inst.instanceId}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {databases
                      .filter((d) => d.instanceId === inst.instanceId)
                      .map((d) => {
                        const isSelected =
                          d.instanceId === instanceId && d.databaseId === databaseId;
                        return (
                          <button
                            key={d.name}
                            type="button"
                            onClick={() => selectDatabase(d)}
                            data-feature-id="EMU_SPANNER_SELECT_DB"
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] cursor-pointer transition-colors ${
                              isSelected
                                ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold'
                                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/60'
                            }`}
                          >
                            <Database className="w-3 h-3 shrink-0" />
                            <span>{d.databaseId}</span>
                            <span className="text-[11px] opacity-75">
                              ({d.databaseDialect === 'POSTGRESQL' ? 'PG' : 'GoogleSQL'})
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Tables & Columns Tree */}
        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Tables ({schema?.tables?.length ?? 0})
            </div>
            {schema?.durationMs !== undefined && (
              <span className="text-[11px] text-zinc-400 font-mono">{schema.durationMs}ms</span>
            )}
          </div>

          {(schema?.tables?.length || 0) > 3 && (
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

          {!activeDb ? (
            <div className="text-[11px] text-zinc-500">
              Select or bootstrap a database to inspect its live tables and columns.
            </div>
          ) : filteredTables.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500 space-y-1">
              <div>
                No tables in <span className="font-mono">{databaseId}</span> yet.
              </div>
              <div>
                Click{' '}
                <strong>
                  {effectiveDialect === 'POSTGRESQL'
                    ? 'PG: 1. Create Tables DDL'
                    : '1. Graph Tables DDL'}
                </strong>{' '}
                on the right and press <strong>Execute SQL</strong>.
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-auto pr-0.5">
              {filteredTables.map((t) => {
                const isOpen = !!expandedTables[t.name];
                return (
                  <div
                    key={t.name}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-1.5 px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTables((prev) => ({ ...prev, [t.name]: !prev[t.name] }))
                        }
                        data-feature-id="EMU_SPANNER_TOGGLE_TABLE"
                        className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        )}
                        <Table2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {t.name}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        {t.rowCount !== null && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
                            {t.rowCount}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePreviewTable(t.name)}
                          disabled={!running || busy === 'EXECUTE_SQL'}
                          data-feature-id="EMU_DBMS_PREVIEW_TABLE"
                          title={`Preview SELECT * FROM ${t.name} LIMIT 50`}
                          className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSql(buildSampleInsertSql(t, effectiveDialect));
                            setSqlError(null);
                          }}
                          data-feature-id="EMU_DBMS_STAGE_INSERT"
                          title={`Stage INSERT INTO ${t.name}`}
                          className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 px-2.5 py-1.5 space-y-1">
                        {t.parentTable && (
                          <div className="text-[11px] text-zinc-500">
                            Interleaved in <span className="font-mono">{t.parentTable}</span>
                          </div>
                        )}
                        {(t.columns || []).map((col) => (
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
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANE: SQL IDE & Tabbed Results Console */}
      <div className="xl:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        {/* IDE Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Terminal className="w-4 h-4 text-amber-500 shrink-0" />
            <span>SQL Workbench</span>
            <Chip>
              {instanceId}/{databaseId}
            </Chip>
            <Chip tone={effectiveDialect === 'POSTGRESQL' ? 'amber' : 'green'}>
              {effectiveDialect === 'POSTGRESQL' ? 'POSTGRESQL' : 'GOOGLE_STANDARD_SQL'}
            </Chip>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">Ctrl+Enter to execute</span>
        </div>

        {!activeDb && databases.length > 0 && (
          <div className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-300">
            Database <span className="font-mono">{instanceId}/{databaseId}</span> is not bootstrapped yet. Pick a database on the left or click <strong>+ New DB</strong>.
          </div>
        )}

        {/* Dialect-Matched Quick Templates */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
          {visibleTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setSql(tpl.sql);
                setSqlError(null);
              }}
              data-feature-id={`EMU_BTN_SPANNER_TPL_${tpl.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        {/* SQL Editor */}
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
            placeholder="Write GoogleSQL or PostgreSQL DDL, DML, or SELECT statements..."
          />
        </div>

        {/* Primary Action Toolbar */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executeSqlText(sql)}
              disabled={!running || !sql.trim() || busy === 'EXECUTE_SQL'}
              data-feature-id="EMU_BTN_EXECUTE_LOCAL_SQL"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'EXECUTE_SQL' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Execute SQL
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
          <button
            type="button"
            onClick={() => {
              setConsoleTab('DDL');
              fetchSchema(instanceId, databaseId);
            }}
            disabled={!running || !activeDb}
            data-feature-id="EMU_SPANNER_VIEW_DDL"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5 text-amber-500" />
            Live Schema DDL ({schema?.ddlStatements?.length ?? 0})
          </button>
        </div>

        {/* Inline Diagnostic Error Banner */}
        {sqlError && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50/90 dark:bg-red-950/35 p-3 space-y-1.5 text-[11px]"
          >
            <div className="flex flex-wrap items-center gap-2 font-semibold text-red-700 dark:text-red-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Spanner Execution Error</span>
              {sqlError.httpStatus && <Chip tone="red">HTTP {sqlError.httpStatus}</Chip>}
              {sqlError.grpcCode !== undefined && sqlError.grpcCode !== null && (
                <Chip tone="red">gRPC {sqlError.grpcCode}</Chip>
              )}
              {sqlError.databaseDialect && <Chip>{sqlError.databaseDialect}</Chip>}
              {sqlError.durationMs !== undefined && <Chip>{sqlError.durationMs}ms</Chip>}
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-red-900 dark:text-red-200 bg-white/70 dark:bg-zinc-950/60 rounded p-2 border border-red-200 dark:border-red-900/60">
              {sqlError.error || 'Spanner SQL execution failed.'}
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
                { id: 'JSON', label: 'JSON', icon: Code2, featureId: 'EMU_DBMS_TAB_JSON' },
                {
                  id: 'DDL',
                  label: `Live DDL (${schema?.ddlStatements?.length ?? 0})`,
                  icon: FileCode2,
                  featureId: 'EMU_DBMS_TAB_DDL',
                },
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

            {consoleTab === 'RESULTS' && result && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Chip tone="green">{result.statementType}</Chip>
                {result.durationMs !== undefined && (
                  <Chip>
                    <Clock className="w-3 h-3" />
                    {result.durationMs}ms
                  </Chip>
                )}
                {(result.columns || []).length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(JSON.stringify(result.rows || [], null, 2), 'JSON rows')
                      }
                      data-feature-id="EMU_DBMS_COPY_JSON"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCsv}
                      data-feature-id="EMU_DBMS_EXPORT_CSV"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      CSV
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* TAB 1: RESULTS */}
          {consoleTab === 'RESULTS' && (
            <div className="space-y-2.5">
              {!result ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  Run any DDL, DML, or SELECT statement to view live results, execution latency, and affected tables here.
                </div>
              ) : (
                <>
                  {/* Completion Banner for DDL / DML (distinguishes new inserts vs in-place upserts!) */}
                  {(result.columns || []).length === 0 && (() => {
                    const delta = result.tableRowDelta;
                    const isNoNewRowsUpsert =
                      result.statementType === 'DML' &&
                      delta &&
                      delta.netChange === 0 &&
                      (result.rowCountExact ?? 0) > 0;
                    const cardTone = isNoNewRowsUpsert
                      ? 'border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30'
                      : 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30';
                    const headTone = isNoNewRowsUpsert
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-emerald-800 dark:text-emerald-300';

                    let headline = '';
                    if (result.statementType === 'DDL') {
                      headline = `${result.statementsExecuted || 1} DDL statement(s) applied successfully`;
                    } else if (delta && delta.netChange > 0) {
                      headline = `Inserted +${delta.netChange} new row(s) into ${delta.table} (${delta.before} -> ${delta.after} total rows)`;
                    } else if (delta && delta.netChange < 0) {
                      headline = `Deleted ${Math.abs(delta.netChange)} row(s) from ${delta.table} (${delta.before} -> ${delta.after} total rows)`;
                    } else if (isNoNewRowsUpsert) {
                      headline = `0 new rows inserted — ${result.rowCountExact} existing row(s) updated in place on ${delta.table} (still ${delta.after} rows)`;
                    } else if (result.statementType === 'DML') {
                      headline = `DML committed — ${result.rowCountExact ?? 0} row(s) affected`;
                    } else {
                      headline = `${result.statementType} completed (${result.statementsExecuted || 0} DDL, ${result.rowCountExact ?? 0} row(s) affected)`;
                    }

                    const deltaTableObj = delta
                      ? (schema?.tables || []).find(
                          (t) => t.name.toLowerCase() === String(delta.table).toLowerCase()
                        )
                      : null;

                    return (
                      <div className={`rounded-lg border p-3 space-y-2 text-[11px] ${cardTone}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className={`flex items-center gap-2 font-semibold ${headTone}`}>
                            {isNoNewRowsUpsert ? (
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                            )}
                            <span>{headline}</span>
                          </div>
                          {result.durationMs !== undefined && (
                            <span className="font-mono text-zinc-600 dark:text-zinc-400">
                              {result.durationMs}ms
                            </span>
                          )}
                        </div>

                        {isNoNewRowsUpsert && (
                          <div className="text-zinc-700 dark:text-zinc-300">
                            Primary keys already existed in <span className="font-mono">{delta.table}</span>, so <span className="font-mono">INSERT OR UPDATE</span> overwrote them in place. Use a new primary key to add more rows.
                          </div>
                        )}

                        {Array.isArray(result.executedStatements) &&
                          result.executedStatements.length > 0 && (
                            <div className="space-y-1">
                              {result.executedStatements.map((stmt, idx) => (
                                <div
                                  key={idx}
                                  className="font-mono text-[11px] bg-white/80 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 rounded px-2 py-1 text-zinc-800 dark:text-zinc-200 truncate"
                                  title={stmt}
                                >
                                  {idx + 1}. {stmt.replace(/\s+/g, ' ')}
                                </div>
                              ))}
                            </div>
                          )}

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {(result.affectedTables || []).map((tName) => (
                            <button
                              key={tName}
                              type="button"
                              onClick={() => handlePreviewTable(tName)}
                              data-feature-id="EMU_DBMS_PREVIEW_TABLE"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              Preview {tName}
                              {delta && delta.table === tName ? ` (${delta.after})` : ''}
                            </button>
                          ))}
                          {isNoNewRowsUpsert && deltaTableObj && (
                            <button
                              type="button"
                              onClick={() => {
                                setSql(
                                  buildSampleInsertSql(
                                    { ...deltaTableObj, rowCount: delta.after },
                                    effectiveDialect
                                  )
                                );
                                setSqlError(null);
                              }}
                              data-feature-id="EMU_SPANNER_STAGE_NEXT_ROW"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-amber-400 dark:border-amber-700 bg-white dark:bg-zinc-900 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              Stage New Row (id = {delta.after + 1})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setConsoleTab('DDL')}
                            data-feature-id="EMU_SPANNER_VIEW_DDL"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                          >
                            <FileCode2 className="w-3 h-3" />
                            View Live Schema DDL
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Data Grid for SELECT / QUERY Results */}
                  {(result.columns || []).length > 0 && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                        <span>
                          Showing <strong>{displayedRows.length}</strong> of{' '}
                          <strong>{result.rowCount ?? (result.rows || []).length}</strong> row(s)
                          {result.statementsExecuted
                            ? ` (+ ${result.statementsExecuted} DDL applied)`
                            : ''}
                          {result.rowCountExact ? ` (+ ${result.rowCountExact} DML affected)` : ''}
                        </span>
                        {(result.rows || []).length > 5 && (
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
                              {result.columns.map((c) => (
                                <th
                                  key={c.name}
                                  onClick={() => toggleSort(c.name)}
                                  className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
                                >
                                  <span className="inline-flex items-center gap-1">
                                    <span>{c.name}</span>
                                    <span className="text-zinc-400 font-mono font-normal">
                                      {c.type}
                                    </span>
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
                                  colSpan={result.columns.length + 1}
                                  className="px-3 py-4 text-center text-zinc-500"
                                >
                                  Query succeeded
                                  {result.durationMs !== undefined ? ` in ${result.durationMs}ms` : ''}{' '}
                                  — 0 rows matched.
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
                                  {result.columns.map((c) => {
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
                                        onClick={() => handleCopy(textVal, c.name)}
                                        title="Click to copy cell value"
                                        className="px-2.5 py-1.5 font-mono text-zinc-800 dark:text-zinc-200 cursor-pointer max-w-xs truncate"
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
                </>
              )}
            </div>
          )}

          {/* TAB 2: RAW JSON */}
          {consoleTab === 'JSON' && (
            <div className="space-y-1.5">
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!result}
                  onClick={() => handleCopy(JSON.stringify(result, null, 2), 'JSON payload')}
                  data-feature-id="EMU_DBMS_COPY_JSON"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy JSON
                </button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                {result ? JSON.stringify(result, null, 2) : '// Execute a statement to inspect raw JSON output'}
              </pre>
            </div>
          )}

          {/* TAB 3: LIVE SCHEMA DDL */}
          {consoleTab === 'DDL' && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                <span>
                  Live DDL from <span className="font-mono">GET /v1/.../{databaseId}/ddl</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!fullDdlText}
                    onClick={() => {
                      setSql(fullDdlText);
                      toast('Loaded live DDL into SQL editor.');
                    }}
                    data-feature-id="EMU_SPANNER_LOAD_DDL"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                  >
                    <Terminal className="w-3 h-3" />
                    Load into Editor
                  </button>
                  <button
                    type="button"
                    disabled={!fullDdlText}
                    onClick={() => handleCopy(fullDdlText, 'Schema DDL')}
                    data-feature-id="EMU_SPANNER_COPY_DDL"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Copy DDL
                  </button>
                </div>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                {fullDdlText || '-- No DDL statements defined in this database yet.'}
              </pre>
            </div>
          )}

          {/* TAB 4: QUERY HISTORY */}
          {consoleTab === 'HISTORY' && (
            <div className="space-y-1.5 max-h-72 overflow-auto">
              {history.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  No queries executed in this session yet.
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
                        {h.tableRowDelta && (
                          <Chip tone={h.tableRowDelta.netChange === 0 ? 'amber' : 'green'}>
                            {h.tableRowDelta.netChange > 0
                              ? `+${h.tableRowDelta.netChange} new`
                              : h.tableRowDelta.netChange < 0
                                ? `${h.tableRowDelta.netChange} rows`
                                : '0 new (updated)'}
                          </Chip>
                        )}
                        <span className="font-mono text-zinc-500">{h.db}</span>
                        <span className="text-zinc-400">{h.time}</span>
                        {h.durationMs !== null && (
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
                          onClick={() => {
                            setSql(h.sql);
                            executeSqlText(h.sql);
                          }}
                          data-feature-id="EMU_DBMS_HISTORY_RERUN"
                          className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                        >
                          Re-run
                        </button>
                      </div>
                    </div>
                    <div className="font-mono text-zinc-800 dark:text-zinc-200 truncate" title={h.sql}>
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
  );
}
