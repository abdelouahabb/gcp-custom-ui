import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Database,
  Download,
  Eye,
  FileCode2,
  History,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Table2,
  Terminal,
  Trash2,
  Wifi,
} from 'lucide-react';

const LABEL_CLS =
  'block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1';
const INPUT_CLS =
  'w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500';

const CELL_PRESETS = [
  {
    id: 'SENSOR',
    label: 'Sensor Telemetry',
    rowKey: 'sensor#eu-west1#001',
    qualifier: 'status',
    value: 'HEALTHY_99_99',
  },
  {
    id: 'LATENCY',
    label: 'Latency Metric',
    rowKey: 'sensor#eu-west1#001',
    qualifier: 'p99_ms',
    value: '4.2',
  },
  {
    id: 'EVENT',
    label: 'Order Event',
    rowKey: 'order#2026#00042',
    qualifier: 'state',
    value: 'SETTLED',
  },
];

function Chip({ tone = 'neutral', className = '', children }) {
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
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${styles} ${className}`}
    >
      {children}
    </span>
  );
}

function wideRowsToCsv(qualifiers, gridRows) {
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const raw = typeof val === 'object' ? JSON.stringify(val) : String(val);
    const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ['rowKey', ...qualifiers].map(escapeCsv).join(',');
  const lines = gridRows.map((row) =>
    [row.rowKey, ...qualifiers.map((q) => row.cellMap[q]?.value ?? '')].map(escapeCsv).join(',')
  );
  return [header, ...lines].join('\n');
}

function buildErrorHint(errMsg) {
  const msg = String(errMsg || '').toLowerCase();
  if (msg.includes('column family') || msg.includes('unknown family')) {
    return 'Create the column family first using "+ New Table" (it adds families idempotently to existing tables) or pick an existing family from the left Schema Explorer.';
  }
  if (msg.includes('table') && (msg.includes('not found') || msg.includes('does not exist'))) {
    return 'This table does not exist yet in the local Bigtable emulator. Click "+ New Table" on the left to create it.';
  }
  if (msg.includes('cbt') && msg.includes('not installed')) {
    return 'Click "Install cbt CLI Component" above or install google-cloud-cli-cbt via apt.';
  }
  return null;
}

export default function BigtableDbmsWorkbench({
  run,
  busy,
  running,
  em,
  cbtInstalled,
  onInstallCbt,
  installingCbt = false,
  projectId,
  toast,
  copy,
  copiedKey,
  liveWatchTick = 0,
}) {
  const [instanceName, setInstanceName] = useState('local-bt');
  const [tables, setTables] = useState([]);
  const [tableFilter, setTableFilter] = useState('');
  const [showCreateTable, setShowCreateTable] = useState(false);
  const [newTable, setNewTable] = useState('events');
  const [newFamily, setNewFamily] = useState('cf1');
  const [addingFamilyFor, setAddingFamilyFor] = useState(null);
  const [familyDraft, setFamilyDraft] = useState('cf1');
  const [probe, setProbe] = useState(null);

  const [writeTable, setWriteTable] = useState('events');
  const [writeFamily, setWriteFamily] = useState('cf1');
  const [rowKey, setRowKey] = useState('sensor#eu-west1#001');
  const [qualifier, setQualifier] = useState('status');
  const [cellValue, setCellValue] = useState('HEALTHY_99_99');

  const [readPrefix, setReadPrefix] = useState('');
  const [scanCount, setScanCount] = useState(25);

  const [scanData, setScanData] = useState(null);
  const [completion, setCompletion] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [stagedFlash, setStagedFlash] = useState(false);
  const rowKeyInputRef = useRef(null);
  const stagedFlashTimerRef = useRef(null);

  const [consoleTab, setConsoleTab] = useState('GRID'); // GRID | RAW | HISTORY
  const [rowFilter, setRowFilter] = useState('');
  const [rowSortDir, setRowSortDir] = useState('asc');
  const [history, setHistory] = useState([]);
  const [localCopiedKey, setLocalCopiedKey] = useState(null);

  const port = em?.port;
  const inst = instanceName.trim() || 'local-bt';
  const proj = projectId || 'your-gcp-project';

  const notify = useCallback(
    (msg) => {
      if (typeof toast === 'function') toast(msg);
    },
    [toast]
  );

  const handleCopy = useCallback(
    async (text, label, keyId) => {
      if (typeof copy === 'function' && keyId) {
        copy(keyId, text, `Copied ${label}.`);
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        if (keyId) {
          setLocalCopiedKey(keyId);
          setTimeout(() => setLocalCopiedKey((cur) => (cur === keyId ? null : cur)), 1500);
        }
        notify(`Copied ${label} to clipboard.`);
      } catch {
        notify(`Clipboard unavailable for ${label}.`);
      }
    },
    [copy, notify]
  );

  const isCopied = useCallback(
    (keyId) => (copiedKey ? copiedKey === keyId : localCopiedKey === keyId),
    [copiedKey, localCopiedKey]
  );

  const appendHistory = useCallback((entry) => {
    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: new Date().toLocaleTimeString(),
        ...entry,
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const initializedCreateTableRef = useRef(false);

  const refreshTables = useCallback(async () => {
    if (!running || !cbtInstalled) return;
    const data = await run(
      'LIST_TABLES',
      { instanceId: inst },
      {
        silent: true,
        onError: (errData) => setActionError(errData),
      }
    );
    if (data?.tables) {
      setTables(data.tables);
      if (data.tables.length === 0) {
        if (!initializedCreateTableRef.current) {
          initializedCreateTableRef.current = true;
          setShowCreateTable(true);
        }
      } else {
        initializedCreateTableRef.current = true;
        const match = data.tables.find((t) => t.tableName === writeTable);
        const first = match || data.tables[0];
        if (!match && first) {
          setWriteTable(first.tableName);
          if (first.columnFamilies?.[0]) {
            setWriteFamily(first.columnFamilies[0]);
          }
        }
      }
    }
  }, [run, running, cbtInstalled, inst, writeTable]);

  useEffect(() => {
    if (running && cbtInstalled) {
      refreshTables();
    }
  }, [running, cbtInstalled]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (liveWatchTick > 0 && running && cbtInstalled) {
      refreshTables();
    }
  }, [liveWatchTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleProbe = async () => {
    setActionError(null);
    const t0 = performance.now();
    const data = await run(
      'PROBE_PORT',
      {},
      { onError: (errData) => setActionError(errData) }
    );
    if (data) {
      setProbe(data);
      const ms = Math.round(performance.now() - t0);
      notify(
        data.portOpen
          ? `Bigtable gRPC socket 127.0.0.1:${port ?? '?'} is open (${data.tcpRttMs ?? ms} ms).`
          : `Bigtable gRPC socket 127.0.0.1:${port ?? '?'} is closed.`
      );
    }
  };

  const executeReadRows = useCallback(
    async (targetTable, prefixOverride, limitOverride) => {
      const tbl = String(targetTable ?? writeTable).trim();
      const pref = prefixOverride !== undefined ? String(prefixOverride).trim() : readPrefix.trim();
      const lim = Math.min(100, Math.max(1, Number(limitOverride ?? scanCount) || 25));
      if (!tbl || !running || !cbtInstalled) return null;

      setActionError(null);
      setRowFilter('');
      const t0 = performance.now();
      const data = await run(
        'READ_ROWS',
        {
          instanceId: inst,
          tableName: tbl,
          prefix: pref || undefined,
          limit: lim,
        },
        {
          onError: (errData) => {
            setActionError(errData);
            appendHistory({
              action: 'READ_ROWS',
              ok: false,
              tableName: tbl,
              summary: `cbt read ${tbl}${pref ? ` prefix=${pref}` : ''} count=${lim}`,
              params: { tableName: tbl, prefix: pref, limit: lim },
              error: errData?.error || 'Scan failed',
              durationMs: Math.round(performance.now() - t0),
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        const enriched = { ...data, prefix: pref, limit: lim, durationMs };
        setScanData(enriched);
        setConsoleTab('GRID');
        appendHistory({
          action: 'READ_ROWS',
          ok: true,
          tableName: tbl,
          summary: `cbt read ${tbl}${pref ? ` prefix=${pref}` : ''} count=${lim} -> ${data.count} row(s)`,
          params: { tableName: tbl, prefix: pref, limit: lim },
          rowCount: data.count,
          durationMs,
        });
        notify(`Scanned ${data.count} row(s) from "${tbl}" (${durationMs}ms).`);
        return enriched;
      }
      return null;
    },
    [run, running, cbtInstalled, inst, writeTable, readPrefix, scanCount, appendHistory, notify]
  );

  const executeCreateTable = useCallback(
    async (tblOverride) => {
      const tbl = String(tblOverride ?? newTable).trim();
      if (!tbl || !running || !cbtInstalled) return;

      setActionError(null);
      const t0 = performance.now();
      const data = await run(
        'CREATE_TABLE',
        {
          instanceId: inst,
          tableName: tbl,
        },
        {
          onError: (errData) => {
            setActionError(errData);
            appendHistory({
              action: 'CREATE_TABLE',
              ok: false,
              tableName: tbl,
              summary: `createtable ${tbl}`,
              params: { tableName: tbl },
              error: errData?.error || 'Create table failed',
              durationMs: Math.round(performance.now() - t0),
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        setWriteTable(data.tableName);
        setShowCreateTable(false);
        setAddingFamilyFor(data.tableName);
        setFamilyDraft('cf1');
        setCompletion({
          kind: 'CREATE_TABLE',
          headline: `Created wide-column table "${data.tableName}"`,
          detail: `Instance ${data.instanceId || inst} · Next step: add one or more Column Families (e.g. "cf1") inside "${data.tableName}" before writing cells.`,
          tableName: data.tableName,
          durationMs,
          raw: data,
        });
        appendHistory({
          action: 'CREATE_TABLE',
          ok: true,
          tableName: data.tableName,
          summary: `createtable ${data.tableName}`,
          params: { tableName: data.tableName },
          durationMs,
        });
        notify(`Created Bigtable table "${data.tableName}". Now add a Column Family.`);
        await refreshTables();
      }
    },
    [run, running, cbtInstalled, inst, newTable, appendHistory, notify, refreshTables]
  );

  const executeCreateFamily = useCallback(
    async (tblName, famName) => {
      const tbl = String(tblName || '').trim();
      const fam = String(famName || '').trim();
      if (!tbl || !fam || !running || !cbtInstalled) return;

      setActionError(null);
      const t0 = performance.now();
      const data = await run(
        'CREATE_FAMILY',
        {
          instanceId: inst,
          tableName: tbl,
          familyName: fam,
        },
        {
          onError: (errData) => {
            setActionError(errData);
            appendHistory({
              action: 'CREATE_FAMILY',
              ok: false,
              tableName: tbl,
              summary: `createfamily ${tbl} ${fam}`,
              params: { tableName: tbl, familyName: fam },
              error: errData?.error || 'Create column family failed',
              durationMs: Math.round(performance.now() - t0),
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        setWriteTable(data.tableName);
        setWriteFamily(data.familyName);
        setNewFamily(data.familyName);
        setAddingFamilyFor(null);
        setCompletion({
          kind: 'CREATE_FAMILY',
          headline: `Added column family "${data.familyName}" to table "${data.tableName}"`,
          detail: `Instance ${data.instanceId || inst} · You can now write cells under ${data.familyName}:<qualifier>.`,
          tableName: data.tableName,
          familyName: data.familyName,
          durationMs,
          raw: data,
        });
        appendHistory({
          action: 'CREATE_FAMILY',
          ok: true,
          tableName: data.tableName,
          summary: `createfamily ${data.tableName} ${data.familyName}`,
          params: { tableName: data.tableName, familyName: data.familyName },
          durationMs,
        });
        notify(`Added column family "${data.familyName}" to "${data.tableName}".`);
        await refreshTables();
      }
    },
    [run, running, cbtInstalled, inst, appendHistory, notify, refreshTables]
  );

  const executePutCell = useCallback(
    async (override) => {
      const tbl = String(override?.tableName ?? writeTable).trim();
      const fam = String(override?.familyName ?? writeFamily).trim() || 'cf1';
      const rk = String(override?.rowKey ?? rowKey).trim();
      const col = String(override?.column ?? qualifier).trim();
      const val = override?.value !== undefined ? String(override.value) : cellValue;

      if (!tbl || !rk || !col || !running || !cbtInstalled) return;

      setActionError(null);
      const t0 = performance.now();
      const data = await run(
        'PUT_CELL',
        {
          instanceId: inst,
          tableName: tbl,
          familyName: fam,
          rowKey: rk,
          column: col,
          value: val,
        },
        {
          onError: (errData) => {
            setActionError(errData);
            appendHistory({
              action: 'PUT_CELL',
              ok: false,
              tableName: tbl,
              summary: `set ${tbl} ${rk} ${fam}:${col}=${val}`,
              params: { tableName: tbl, familyName: fam, rowKey: rk, column: col, value: val },
              error: errData?.error || 'Cell write failed',
              durationMs: Math.round(performance.now() - t0),
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        setCompletion({
          kind: 'PUT_CELL',
          headline: `Wrote ${data.qualifier} to row "${data.rowKey}" in "${data.tableName}"`,
          detail: `Value: "${val}" · Committed to local Bigtable emulator (${durationMs}ms).`,
          tableName: data.tableName,
          familyName: fam,
          rowKey: data.rowKey,
          qualifier: data.qualifier,
          value: val,
          durationMs,
          raw: data,
        });
        appendHistory({
          action: 'PUT_CELL',
          ok: true,
          tableName: data.tableName,
          summary: `set ${data.tableName} ${data.rowKey} ${data.qualifier}=${val}`,
          params: { tableName: data.tableName, familyName: fam, rowKey: data.rowKey, column: col, value: val },
          durationMs,
        });
        notify(`Wrote ${data.qualifier} to row "${data.rowKey}" in "${data.tableName}".`);
        await executeReadRows(tbl, readPrefix, scanCount);
      }
    },
    [
      run,
      running,
      cbtInstalled,
      inst,
      writeTable,
      writeFamily,
      rowKey,
      qualifier,
      cellValue,
      readPrefix,
      scanCount,
      appendHistory,
      notify,
      executeReadRows,
    ]
  );

  const handleDeleteTable = useCallback(
    async (tblName) => {
      if (!tblName || !running || !cbtInstalled) return;
      setActionError(null);
      const t0 = performance.now();
      const data = await run(
        'DELETE_TABLE',
        { instanceId: inst, tableName: tblName },
        {
          onError: (errData) => {
            setActionError(errData);
            appendHistory({
              action: 'DELETE_TABLE',
              ok: false,
              tableName: tblName,
              summary: `deletetable ${tblName}`,
              params: { tableName: tblName },
              error: errData?.error || 'Delete table failed',
              durationMs: Math.round(performance.now() - t0),
            });
          },
        }
      );
      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        if (scanData?.tableName === tblName) setScanData(null);
        setCompletion({
          kind: 'DELETE_TABLE',
          headline: `Deleted table "${tblName}" from instance "${inst}"`,
          detail: `Removed table and all column families (${durationMs}ms).`,
          tableName: tblName,
          durationMs,
          raw: data,
        });
        appendHistory({
          action: 'DELETE_TABLE',
          ok: true,
          tableName: tblName,
          summary: `deletetable ${tblName}`,
          params: { tableName: tblName },
          durationMs,
        });
        notify(`Deleted local Bigtable table "${tblName}".`);
        await refreshTables();
      }
    },
    [run, running, cbtInstalled, inst, scanData, appendHistory, notify, refreshTables]
  );

  useEffect(() => {
    return () => {
      if (stagedFlashTimerRef.current) clearTimeout(stagedFlashTimerRef.current);
    };
  }, []);

  const handleStageWrite = useCallback(
    (tbl) => {
      const targetFamily = tbl.columnFamilies?.[0] || writeFamily || 'cf1';
      let nextKey = rowKey;
      if (tbl.tableName === writeTable) {
        const match = rowKey.match(/^(.*?)(\d+)$/);
        if (match) {
          const nextNum = String(Number(match[2]) + 1).padStart(match[2].length, '0');
          nextKey = `${match[1]}${nextNum}`;
        } else {
          nextKey = `${rowKey || 'row'}#002`;
        }
        setRowKey(nextKey);
      }
      setWriteTable(tbl.tableName);
      setWriteFamily(targetFamily);
      setActionError(null);
      setStagedFlash(true);
      if (stagedFlashTimerRef.current) clearTimeout(stagedFlashTimerRef.current);
      stagedFlashTimerRef.current = setTimeout(() => setStagedFlash(false), 1200);
      requestAnimationFrame(() => {
        if (rowKeyInputRef.current) {
          rowKeyInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          rowKeyInputRef.current.focus();
          rowKeyInputRef.current.select();
        }
      });
      notify(`Staged write -> ${tbl.tableName} (${targetFamily}) · rowKey="${nextKey}"`);
    },
    [writeTable, writeFamily, rowKey, notify]
  );

  const handleStageNextRowKey = useCallback(() => {
    const match = rowKey.match(/^(.*?)(\d+)$/);
    if (match) {
      const nextNum = String(Number(match[2]) + 1).padStart(match[2].length, '0');
      setRowKey(`${match[1]}${nextNum}`);
    } else {
      setRowKey(`${rowKey || 'row'}#002`);
    }
    setActionError(null);
  }, [rowKey]);

  const handleWriteKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      executePutCell();
    }
  };

  // Pivot scanned rows into Wide-Column Grid columns & row objects
  const { qualifiers, gridRows } = useMemo(() => {
    const rawRows = scanData?.rows || [];
    const qualSet = new Set();
    const pivoted = rawRows.map((r) => {
      const cellMap = {};
      (r.cells || []).forEach((c) => {
        if (!c?.qualifier) return;
        qualSet.add(c.qualifier);
        if (!cellMap[c.qualifier]) {
          cellMap[c.qualifier] = {
            value: c.value,
            timestamp: c.timestamp,
            versions: 1,
          };
        } else {
          cellMap[c.qualifier].versions += 1;
        }
      });
      return { rowKey: r.rowKey, cellMap, rawCells: r.cells || [] };
    });

    const sortedQuals = Array.from(qualSet).sort((a, b) => a.localeCompare(b));
    return { qualifiers: sortedQuals, gridRows: pivoted };
  }, [scanData]);

  const displayedGridRows = useMemo(() => {
    const q = rowFilter.trim().toLowerCase();
    let list = q
      ? gridRows.filter(
          (r) =>
            r.rowKey.toLowerCase().includes(q) ||
            r.rawCells.some(
              (c) =>
                String(c.qualifier || '').toLowerCase().includes(q) ||
                String(c.value ?? '').toLowerCase().includes(q)
            )
        )
      : gridRows;

    list = [...list].sort((a, b) => {
      const cmp = a.rowKey.localeCompare(b.rowKey);
      return rowSortDir === 'asc' ? cmp : -cmp;
    });
    return list;
  }, [gridRows, rowFilter, rowSortDir]);

  const filteredTables = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return tables;
    return tables.filter(
      (t) =>
        t.tableName.toLowerCase().includes(q) ||
        (t.columnFamilies || []).some((f) => f.toLowerCase().includes(q))
    );
  }, [tables, tableFilter]);

  const activeTableMeta = useMemo(
    () => tables.find((t) => t.tableName === writeTable) || null,
    [tables, writeTable]
  );

  const handleDownloadCsv = useCallback(() => {
    if (!displayedGridRows.length) return;
    const csv = wideRowsToCsv(qualifiers, displayedGridRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bigtable-${scanData?.tableName || writeTable}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported wide-column CSV.');
  }, [displayedGridRows, qualifiers, scanData, writeTable, notify]);

  const shQuote = (s) => `'${String(s).replace(/'/g, "'\\''")}'`;
  const cbtPrefix = `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port ?? '<port>'} cbt -project=${shQuote(proj)} -instance=${shQuote(inst)}`;
  const cbtCommands = [
    `${cbtPrefix} createtable ${shQuote(newTable || 'events')}`,
    `${cbtPrefix} createfamily ${shQuote(newTable || 'events')} ${shQuote(newFamily || 'cf1')}`,
    `${cbtPrefix} set ${shQuote(writeTable || 'events')} ${shQuote(rowKey || 'row1')} ${shQuote(`${writeFamily || 'cf1'}:${qualifier || 'status'}=${cellValue || 'HEALTHY'}`)}`,
    `${cbtPrefix} read ${shQuote(writeTable || 'events')} count=${Number(scanCount) || 25}${readPrefix.trim() ? ` prefix=${shQuote(readPrefix.trim())}` : ''}`,
    `${cbtPrefix} ls`,
  ];
  const gcloudInstallCmd = 'gcloud components install cbt --quiet';
  const aptFallbackCmd = 'sudo apt-get update && sudo apt-get install -y google-cloud-cli-cbt';

  const loadHistoryItem = (item) => {
    if (item.params?.tableName) setWriteTable(item.params.tableName);
    if (item.params?.familyName) setWriteFamily(item.params.familyName);
    if (item.params?.rowKey) setRowKey(item.params.rowKey);
    if (item.params?.column) setQualifier(item.params.column);
    if (item.params?.value !== undefined) setCellValue(item.params.value);
    if (item.params?.prefix !== undefined) setReadPrefix(item.params.prefix);
    if (item.params?.limit !== undefined) setScanCount(item.params.limit);
    setConsoleTab('GRID');
    notify(`Loaded ${item.action} parameters.`);
  };

  const rerunHistoryItem = (item) => {
    loadHistoryItem(item);
    if (item.action === 'READ_ROWS') {
      executeReadRows(item.params?.tableName, item.params?.prefix ?? '', item.params?.limit ?? 25);
    } else if (item.action === 'PUT_CELL') {
      executePutCell(item.params);
    } else if (item.action === 'CREATE_TABLE_WITH_FAMILY') {
      executeCreateTable(item.params?.tableName, item.params?.familyName);
    }
  };

  const errorHint = useMemo(
    () => actionError?.hint || buildErrorHint(actionError?.error),
    [actionError]
  );

  return (
    <div className="space-y-3">
      {/* cbt CLI Missing Recovery Banner */}
      {cbtInstalled === false && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Official Google Cloud &ldquo;cbt&rdquo; CLI Component Not Installed Yet</span>
              </div>
              <p className="text-[11px] text-zinc-700 dark:text-zinc-300">
                Install <Chip>cbt</Chip> in 1 click to unlock interactive table creation, column-family
                management, wide-column cell writes, and live row scans against{' '}
                <Chip>BIGTABLE_EMULATOR_HOST</Chip>.
              </p>
            </div>
            <button
              type="button"
              onClick={onInstallCbt}
              disabled={installingCbt}
              data-feature-id="EMU_BTN_INSTALL_CBT"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {installingCbt ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              Install cbt CLI Component
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-white/70 dark:bg-zinc-950/60 px-2.5 py-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="font-semibold text-zinc-700 dark:text-zinc-300">Google Cloud SDK CLI:</span>
                <code className="font-mono text-zinc-900 dark:text-zinc-100 break-all">
                  {gcloudInstallCmd}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(gcloudInstallCmd, 'gcloud install command', 'cbt-gcloud')}
                data-feature-id="EMU_BT_COPY_GCLOUD_CBT"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer shrink-0"
              >
                {isCopied('cbt-gcloud') ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                Copy
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/40 px-2.5 py-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="text-zinc-500 dark:text-zinc-400">Only if gcloud was installed via apt (Debian/Ubuntu):</span>
                <code className="font-mono text-zinc-700 dark:text-zinc-300 break-all">
                  {aptFallbackCmd}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(aptFallbackCmd, 'apt install command', 'cbt-apt')}
                data-feature-id="EMU_BT_COPY_APT_CBT"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer shrink-0"
              >
                {isCopied('cbt-apt') ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                Copy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2-Column DBMS Workbench Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        {/* LEFT PANE: Live Wide-Column Schema Explorer */}
        <div className="xl:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Database className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Wide-Column Schema Explorer</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCreateTable((v) => !v)}
                data-feature-id="EMU_BT_TOGGLE_CREATE_TABLE"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  showCreateTable
                    ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                }`}
              >
                <Plus className="w-3 h-3" />
                Create Table
              </button>
              <button
                type="button"
                onClick={handleProbe}
                disabled={(!running && !em) || busy === 'PROBE_PORT'}
                data-feature-id="EMU_BTN_PROBE_PORT"
                title="Probe Bigtable gRPC Port"
                className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
              >
                <Wifi className={`w-3.5 h-3.5 ${busy === 'PROBE_PORT' ? 'animate-pulse text-amber-500' : ''}`} />
              </button>
              <button
                type="button"
                onClick={refreshTables}
                disabled={!running || !cbtInstalled || busy === 'LIST_TABLES'}
                data-feature-id="EMU_BTN_BT_LIST_TABLES"
                title="Refresh local Bigtable tables"
                className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${busy === 'LIST_TABLES' ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Instance ID & gRPC Probe Status */}
          <div className="space-y-1.5">
            <label className={LABEL_CLS}>Bigtable Instance ID</label>
            <div className="flex items-center gap-2">
              <input
                className={INPUT_CLS}
                value={instanceName}
                onChange={(e) => setInstanceName(e.target.value)}
                placeholder="local-bt"
              />
              {port && <Chip className="shrink-0">:{port}</Chip>}
            </div>
            {probe && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Chip tone={probe.portOpen ? 'green' : 'red'}>
                  {probe.portOpen ? 'gRPC SOCKET OPEN' : 'gRPC CLOSED'}
                </Chip>
                {probe.tcpRttMs !== undefined && (
                  <span className="font-mono text-zinc-500">RTT {probe.tcpRttMs} ms</span>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Create Table Form (Bigtable Table only — Column Families are added per table) */}
          {showCreateTable && (
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 space-y-2">
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Wide-Column hierarchy: <strong>Instance → Table → Column Families → Rows</strong>. Create the table first, then add column families inside it.
              </div>
              <div>
                <label className={LABEL_CLS}>Table Name</label>
                <input
                  className={INPUT_CLS}
                  value={newTable}
                  onChange={(e) => setNewTable(e.target.value)}
                  placeholder="events"
                />
              </div>
              <button
                type="button"
                onClick={() => executeCreateTable()}
                disabled={!running || !cbtInstalled || !newTable.trim() || busy === 'CREATE_TABLE'}
                data-feature-id="EMU_BTN_BT_CREATE_TABLE"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
              >
                {busy === 'CREATE_TABLE' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Layers className="w-3.5 h-3.5" />
                )}
                Create Table
              </button>
            </div>
          )}

          {/* Tables Tree */}
          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Tables ({tables.length})
              </div>
              <span className="text-[11px] text-zinc-400 font-mono">{inst}</span>
            </div>

            {tables.length > 3 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
                <input
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  placeholder="Filter tables or families..."
                  className={`${INPUT_CLS} pl-7`}
                />
              </div>
            )}

            {!cbtInstalled ? (
              <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
                Install the <span className="font-mono">cbt</span> CLI component above to inspect and manage local Bigtable tables.
              </div>
            ) : filteredTables.length === 0 ? (
              <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500 space-y-1">
                <div>
                  No local Bigtable tables in <span className="font-mono">{inst}</span> yet.
                </div>
                <div>
                  Use <strong>+ Create Table</strong> above to provision a table and column family.
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[430px] overflow-auto pr-0.5">
                {filteredTables.map((t) => {
                  const isActive = t.tableName === writeTable;
                  return (
                    <div
                      key={t.tableName}
                      className={`rounded-lg border p-2.5 space-y-2 transition-colors ${
                        isActive
                          ? 'border-amber-500 bg-amber-500/5'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleStageWrite(t)}
                          data-feature-id="EMU_BT_STAGE_WRITE"
                          className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
                        >
                          <Table2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {t.tableName}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTable(t.tableName)}
                          disabled={!running || !cbtInstalled || busy === 'DELETE_TABLE'}
                          data-feature-id="EMU_BTN_BT_DELETE_TABLE"
                          aria-label={`Delete Table ${t.tableName}`}
                          title={`Delete Table ${t.tableName}`}
                          className="p-1 rounded text-zinc-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Column Families Section (distinct from Table) */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                            Column Families ({(t.columnFamilies || []).length})
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setAddingFamilyFor((cur) => (cur === t.tableName ? null : t.tableName));
                              setFamilyDraft(
                                (t.columnFamilies || []).length === 0
                                  ? 'cf1'
                                  : `cf${(t.columnFamilies || []).length + 1}`
                              );
                            }}
                            data-feature-id="EMU_BT_ADD_FAMILY_TOGGLE"
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Add Family
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          {(t.columnFamilies || []).length === 0 ? (
                            <span className="text-[11px] text-amber-600 dark:text-amber-400">
                              0 families — add a column family before writing cells.
                            </span>
                          ) : (
                            (t.columnFamilies || []).map((fam) => (
                              <button
                                key={fam}
                                type="button"
                                onClick={() => {
                                  setWriteTable(t.tableName);
                                  setWriteFamily(fam);
                                }}
                                data-feature-id="EMU_BT_SELECT_FAMILY"
                                title={`Select column family ${fam}`}
                                className="cursor-pointer"
                              >
                                <Chip
                                  tone={isActive && writeFamily === fam ? 'amber' : 'neutral'}
                                >
                                  {fam}
                                </Chip>
                              </button>
                            ))
                          )}
                        </div>

                        {addingFamilyFor === t.tableName && (
                          <div className="flex items-center gap-1.5 pt-1">
                            <input
                              className={INPUT_CLS}
                              value={familyDraft}
                              onChange={(e) => setFamilyDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  executeCreateFamily(t.tableName, familyDraft);
                                }
                              }}
                              placeholder="cf1, metrics, audit..."
                            />
                            <button
                              type="button"
                              onClick={() => executeCreateFamily(t.tableName, familyDraft)}
                              disabled={
                                !running ||
                                !cbtInstalled ||
                                !familyDraft.trim() ||
                                busy === 'CREATE_FAMILY'
                              }
                              data-feature-id="EMU_BT_ADD_FAMILY_SUBMIT"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer shrink-0"
                            >
                              {busy === 'CREATE_FAMILY' ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Plus className="w-3 h-3" />
                              )}
                              Add
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Per-Table Quick Actions */}
                      <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setWriteTable(t.tableName);
                            if (t.columnFamilies?.[0]) setWriteFamily(t.columnFamilies[0]);
                            executeReadRows(t.tableName);
                          }}
                          disabled={!running || !cbtInstalled || busy === 'READ_ROWS'}
                          data-feature-id="EMU_BTN_BT_SCAN_TABLE"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-amber-500" />
                          Scan Table
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStageWrite(t)}
                          data-feature-id="EMU_BT_STAGE_WRITE"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          Stage Write
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Wide-Column Cell IDE & 3-Tab Console */}
        <div className="xl:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
          {/* IDE Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <Terminal className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Wide-Column Cell IDE</span>
              <Chip>
                {inst}/{writeTable || 'events'}
              </Chip>
              {activeTableMeta && (
                <Chip tone="green">
                  {(activeTableMeta.columnFamilies || []).length} family
                  {(activeTableMeta.columnFamilies || []).length === 1 ? '' : 's'}
                </Chip>
              )}
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Ctrl+Enter to write cell</span>
          </div>

          {/* Quick Cell Presets */}
          <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
            {CELL_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setRowKey(preset.rowKey);
                  setQualifier(preset.qualifier);
                  setCellValue(preset.value);
                  setActionError(null);
                }}
                data-feature-id="EMU_BT_PRESET"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Cell Write Bar */}
          <div
            className={`rounded-lg border p-3 space-y-2.5 transition-all ${
              stagedFlash
                ? 'border-amber-500 ring-2 ring-amber-500/35 bg-amber-500/5'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40'
            }`}
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-3">
                <label className={LABEL_CLS}>Table</label>
                <input
                  className={INPUT_CLS}
                  value={writeTable}
                  onChange={(e) => setWriteTable(e.target.value)}
                  onKeyDown={handleWriteKeyDown}
                  placeholder="events"
                />
              </div>
              <div className="sm:col-span-4">
                <label className={LABEL_CLS}>Row Key</label>
                <input
                  ref={rowKeyInputRef}
                  className={INPUT_CLS}
                  value={rowKey}
                  onChange={(e) => setRowKey(e.target.value)}
                  onKeyDown={handleWriteKeyDown}
                  placeholder="sensor#eu-west1#001"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={LABEL_CLS}>Family</label>
                <input
                  className={INPUT_CLS}
                  value={writeFamily}
                  onChange={(e) => setWriteFamily(e.target.value)}
                  onKeyDown={handleWriteKeyDown}
                  placeholder="cf1"
                />
              </div>
              <div className="sm:col-span-3">
                <label className={LABEL_CLS}>Qualifier</label>
                <input
                  className={INPUT_CLS}
                  value={qualifier}
                  onChange={(e) => setQualifier(e.target.value)}
                  onKeyDown={handleWriteKeyDown}
                  placeholder="status"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-2">
              <div className="flex-1">
                <label className={LABEL_CLS}>Cell Value</label>
                <input
                  className={INPUT_CLS}
                  value={cellValue}
                  onChange={(e) => setCellValue(e.target.value)}
                  onKeyDown={handleWriteKeyDown}
                  placeholder="HEALTHY_99_99"
                />
              </div>
              <button
                type="button"
                onClick={() => executePutCell()}
                disabled={
                  !running ||
                  !cbtInstalled ||
                  !writeTable.trim() ||
                  !rowKey.trim() ||
                  !qualifier.trim() ||
                  busy === 'PUT_CELL'
                }
                data-feature-id="EMU_BTN_BT_PUT_CELL"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors shrink-0"
              >
                {busy === 'PUT_CELL' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Write Cell
              </button>
            </div>
          </div>

          {/* Scan Toolbar */}
          <div
            data-action-toolbar="true"
            className="flex flex-wrap items-end justify-between gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/50 p-2.5"
          >
            <div className="flex flex-wrap items-end gap-2 flex-1 min-w-[220px]">
              <div className="flex-1 min-w-[160px]">
                <label className={LABEL_CLS}>Row Prefix Filter (optional)</label>
                <input
                  className={INPUT_CLS}
                  value={readPrefix}
                  onChange={(e) => setReadPrefix(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      executeReadRows();
                    }
                  }}
                  placeholder="sensor#eu-west1#"
                />
              </div>
              <div className="w-24">
                <label className={LABEL_CLS}>Count</label>
                <select
                  className={INPUT_CLS}
                  value={scanCount}
                  onChange={(e) => setScanCount(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => executeReadRows()}
                disabled={!running || !cbtInstalled || !writeTable.trim() || busy === 'READ_ROWS'}
                data-feature-id="EMU_BTN_BT_READ_ROWS"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
              >
                {busy === 'READ_ROWS' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5 text-amber-500" />
                )}
                Read Rows
              </button>
            </div>
          </div>

          {/* Rich Completion Card on Write / Create / Delete */}
          {completion && (
            <div className="rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 p-3 space-y-2 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{completion.headline}</span>
                </div>
                <div className="flex items-center gap-2">
                  {completion.durationMs !== undefined && (
                    <span className="font-mono text-zinc-600 dark:text-zinc-400">
                      {completion.durationMs}ms
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setCompletion(null)}
                    data-feature-id="EMU_DBMS_CLEAR_EDITOR"
                    className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <div className="text-zinc-700 dark:text-zinc-300 font-mono">{completion.detail}</div>
              {completion.kind !== 'DELETE_TABLE' && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => executeReadRows(completion.tableName)}
                    disabled={!running || !cbtInstalled || busy === 'READ_ROWS'}
                    data-feature-id="EMU_BTN_BT_SCAN_TABLE"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    Scan {completion.tableName}
                  </button>
                  <button
                    type="button"
                    onClick={handleStageNextRowKey}
                    data-feature-id="EMU_BT_STAGE_WRITE"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Stage Next Row Key
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Inline Diagnostic Error Banner */}
          {actionError && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50/90 dark:bg-red-950/35 p-3 space-y-1.5 text-[11px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-red-700 dark:text-red-300">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Bigtable cbt Execution Error</span>
                  {actionError.httpStatus && <Chip tone="red">HTTP {actionError.httpStatus}</Chip>}
                </div>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  data-feature-id="EMU_DBMS_CLEAR_EDITOR"
                  className="text-red-600 dark:text-red-300 hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-red-900 dark:text-red-200 bg-white/70 dark:bg-zinc-950/60 rounded p-2 border border-red-200 dark:border-red-900/60">
                {actionError.error || 'Bigtable emulator command failed.'}
              </pre>
              {errorHint && (
                <div className="text-zinc-800 dark:text-zinc-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded px-2.5 py-1.5">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">Hint: </span>
                  {errorHint}
                </div>
              )}
            </div>
          )}

          {/* 3-Tab Results Console */}
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {[
                  { id: 'GRID', label: 'Wide-Column Grid', icon: Table2, featureId: 'EMU_DBMS_TAB_RESULTS' },
                  { id: 'RAW', label: 'Raw cbt / JSON', icon: Code2, featureId: 'EMU_DBMS_TAB_JSON' },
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

              {consoleTab === 'GRID' && scanData && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <Chip tone="green">{scanData.tableName}</Chip>
                  {scanData.durationMs !== undefined && (
                    <Chip>
                      <Clock className="w-3 h-3" />
                      {scanData.durationMs}ms
                    </Chip>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(JSON.stringify(scanData.rows || [], null, 2), 'JSON rows', 'bt-json')
                    }
                    data-feature-id="EMU_DBMS_COPY_JSON"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Copy JSON
                  </button>
                  <button
                    type="button"
                    disabled={displayedGridRows.length === 0}
                    onClick={handleDownloadCsv}
                    data-feature-id="EMU_DBMS_EXPORT_CSV"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Export CSV
                  </button>
                </div>
              )}
            </div>

            {/* TAB 1: WIDE-COLUMN GRID */}
            {consoleTab === 'GRID' && (
              <div className="space-y-2">
                {!scanData ? (
                  <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-5 text-center text-[11px] text-zinc-500 space-y-1">
                    <div>No row scan executed yet.</div>
                    <div>
                      Click <strong>Read Rows</strong> above or <strong>Scan Table</strong> on any
                      table in the left explorer to inspect wide-column cells.
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                      <span>
                        Showing <strong>{displayedGridRows.length}</strong> of{' '}
                        <strong>{scanData.count ?? gridRows.length}</strong> row(s) across{' '}
                        <strong>{qualifiers.length}</strong> qualifier column(s)
                        {scanData.prefix ? (
                          <>
                            {' '}
                            matching prefix <span className="font-mono">{scanData.prefix}</span>
                          </>
                        ) : null}
                      </span>
                      {gridRows.length > 0 && (
                        <input
                          value={rowFilter}
                          onChange={(e) => setRowFilter(e.target.value)}
                          placeholder="Filter rows or cells..."
                          className="w-48 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                        />
                      )}
                    </div>

                    {displayedGridRows.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-5 text-center text-[11px] text-zinc-500 space-y-2">
                        <div>
                          Scan of <span className="font-mono font-semibold">{scanData.tableName}</span>{' '}
                          succeeded
                          {scanData.durationMs !== undefined ? ` in ${scanData.durationMs}ms` : ''} —{' '}
                          <strong>0 rows matched</strong>
                          {scanData.prefix ? ` for prefix "${scanData.prefix}"` : ''}.
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {scanData.prefix && (
                            <button
                              type="button"
                              onClick={() => {
                                setReadPrefix('');
                                executeReadRows(scanData.tableName, '', scanCount);
                              }}
                              data-feature-id="EMU_BTN_BT_READ_ROWS"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                            >
                              Clear Prefix &amp; Rescan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => executePutCell()}
                            disabled={!running || !cbtInstalled || busy === 'PUT_CELL'}
                            data-feature-id="EMU_BTN_BT_PUT_CELL"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            Write Staged Cell
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="overflow-auto max-h-80 rounded-lg border border-zinc-200 dark:border-zinc-800">
                        <table className="w-full text-[11px] border-collapse">
                          <thead className="sticky top-0 bg-zinc-100 dark:bg-zinc-900 z-10">
                            <tr>
                              <th className="w-8 text-right px-2 py-1.5 text-zinc-400 font-mono border-b border-zinc-200 dark:border-zinc-800">
                                #
                              </th>
                              <th
                                onClick={() =>
                                  setRowSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
                                }
                                className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
                              >
                                <span className="inline-flex items-center gap-1">
                                  <span>Row Key</span>
                                  {rowSortDir === 'asc' ? (
                                    <ArrowUp className="w-3 h-3 text-amber-500" />
                                  ) : (
                                    <ArrowDown className="w-3 h-3 text-amber-500" />
                                  )}
                                </span>
                              </th>
                              {qualifiers.map((q) => (
                                <th
                                  key={q}
                                  className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 font-mono border-b border-zinc-200 dark:border-zinc-800 whitespace-nowrap"
                                >
                                  {q}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {displayedGridRows.map((row, idx) => (
                              <tr
                                key={row.rowKey}
                                className="border-t border-zinc-200/80 dark:border-zinc-800/80 hover:bg-amber-500/5"
                              >
                                <td className="px-2 py-1.5 text-right font-mono text-zinc-400">
                                  {idx + 1}
                                </td>
                                <td
                                  onClick={() => handleCopy(row.rowKey, 'row key')}
                                  title="Click to copy row key"
                                  className="px-2.5 py-1.5 font-mono font-semibold text-amber-800 dark:text-amber-300 cursor-pointer whitespace-nowrap"
                                >
                                  {row.rowKey}
                                </td>
                                {qualifiers.map((q) => {
                                  const cell = row.cellMap[q];
                                  if (!cell) {
                                    return (
                                      <td
                                        key={q}
                                        className="px-2.5 py-1.5 font-mono italic text-zinc-400"
                                      >
                                        —
                                      </td>
                                    );
                                  }
                                  return (
                                    <td
                                      key={q}
                                      onClick={() => handleCopy(String(cell.value), q)}
                                      title={`Click to copy · ${cell.timestamp || 'latest'}${
                                        cell.versions > 1 ? ` (${cell.versions} versions)` : ''
                                      }`}
                                      className="px-2.5 py-1.5 font-mono text-zinc-800 dark:text-zinc-200 cursor-pointer max-w-xs truncate"
                                    >
                                      <span>{String(cell.value)}</span>
                                      {cell.versions > 1 && (
                                        <span className="ml-1.5 px-1 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[11px] text-zinc-500">
                                          v{cell.versions}
                                        </span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 2: RAW CBT / JSON */}
            {consoleTab === 'RAW' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>Raw cbt stdout</span>
                    <button
                      type="button"
                      disabled={!scanData?.rawStdout}
                      onClick={() =>
                        handleCopy(scanData?.rawStdout || '', 'raw cbt stdout', 'bt-raw')
                      }
                      data-feature-id="EMU_DBMS_COPY_SNIPPET"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Copy stdout
                    </button>
                  </div>
                  <pre className="max-h-48 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                    {scanData?.rawStdout || '// Run a table scan to inspect raw cbt read stdout'}
                  </pre>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>Parsed JSON Payload</span>
                    <button
                      type="button"
                      disabled={!scanData && !completion}
                      onClick={() =>
                        handleCopy(
                          JSON.stringify(scanData || completion?.raw || {}, null, 2),
                          'JSON payload',
                          'bt-payload'
                        )
                      }
                      data-feature-id="EMU_DBMS_COPY_JSON"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Copy JSON
                    </button>
                  </div>
                  <pre className="max-h-48 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                    {scanData || completion
                      ? JSON.stringify(scanData || completion?.raw, null, 2)
                      : '// Execute a write or scan to inspect JSON response'}
                  </pre>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    <FileCode2 className="w-3.5 h-3.5 text-amber-500" />
                    <span>Equivalent cbt CLI Commands</span>
                  </div>
                  <div className="space-y-1.5">
                    {cbtCommands.map((cmd, idx) => (
                      <div key={cmd} className="flex items-start gap-2">
                        <code className="flex-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 break-all">
                          {cmd}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy(cmd, 'cbt command', `cbt-${idx}`)}
                          data-feature-id="EMU_BTN_COPY_CBT_COMMAND"
                          aria-label={`Copy cbt Command ${idx + 1}`}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer shrink-0"
                        >
                          {isCopied(`cbt-${idx}`) ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Copy
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: OPERATION HISTORY */}
            {consoleTab === 'HISTORY' && (
              <div className="space-y-1.5 max-h-72 overflow-auto">
                {history.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                    No Bigtable operations executed in this session yet.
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
                            {h.ok ? h.action : 'ERROR'}
                          </Chip>
                          {h.tableName && <Chip>{h.tableName}</Chip>}
                          <span className="text-zinc-400">{h.time}</span>
                          {h.durationMs !== undefined && h.durationMs !== null && (
                            <span className="font-mono text-zinc-500">{h.durationMs}ms</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {h.action !== 'DELETE_TABLE' && (
                            <>
                              <button
                                type="button"
                                onClick={() => loadHistoryItem(h)}
                                data-feature-id="EMU_DBMS_HISTORY_LOAD"
                                className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                              >
                                Load
                              </button>
                              <button
                                type="button"
                                onClick={() => rerunHistoryItem(h)}
                                disabled={!running || !cbtInstalled}
                                data-feature-id="EMU_DBMS_HISTORY_RERUN"
                                className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                              >
                                Re-run
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div
                        className="font-mono text-zinc-800 dark:text-zinc-200 truncate"
                        title={h.summary}
                      >
                        {h.summary}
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
