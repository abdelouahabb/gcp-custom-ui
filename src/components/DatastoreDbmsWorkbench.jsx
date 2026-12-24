import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Braces,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  History,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  Trash2,
} from 'lucide-react';

const LABEL_CLS =
  'block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1';
const INPUT_CLS =
  'w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500';

const ENTITY_TEMPLATES = [
  {
    id: 'CUSTOMER',
    label: 'Customer',
    kind: 'Customer',
    keyPrefix: 'customer',
    data: {
      email: 'ops@example.com',
      tier: 'ENTERPRISE',
      active: true,
      region: 'us-central1',
    },
  },
  {
    id: 'ORDER',
    label: 'Order',
    kind: 'Order',
    keyPrefix: 'order',
    data: {
      customerId: 'customer-1001',
      status: 'PAID',
      amountUsd: 149.5,
      items: 3,
    },
  },
  {
    id: 'SESSION',
    label: 'Session',
    kind: 'Session',
    keyPrefix: 'session',
    data: {
      actor: 'service-worker',
      scope: 'read:write',
      revoked: false,
      ttlSeconds: 3600,
    },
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

function getEntityKeyLabel(entity) {
  if (!entity) return '';
  if (entity.keyName) return String(entity.keyName);
  if (entity.keyId !== null && entity.keyId !== undefined && entity.keyId !== '') {
    return String(entity.keyId);
  }
  return '';
}

function getEntityCompositeId(entity) {
  return `${entity?.kind || ''}/${getEntityKeyLabel(entity)}`;
}

function computeSmartNextKey(kindName, existingEntities = [], fallbackPrefix = '') {
  const cleanKind = String(kindName || '').trim();
  const baseSlug =
    fallbackPrefix ||
    cleanKind
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    'entity';

  const sameKind = existingEntities.filter(
    (e) => String(e.kind || '').toLowerCase() === cleanKind.toLowerCase()
  );
  const existingKeys = new Set(sameKind.map((e) => getEntityKeyLabel(e).toLowerCase()));

  let bestPrefix = `${baseSlug}-`;
  let maxNum = 0;
  let padWidth = 0;

  for (const entity of sameKind) {
    const key = getEntityKeyLabel(entity);
    const match = key.match(/^([a-zA-Z0-9_-]*?[-_])(\d+)$/);
    if (match) {
      const num = parseInt(match[2], 10);
      if (!Number.isNaN(num) && num >= maxNum) {
        maxNum = num;
        bestPrefix = match[1];
        padWidth = match[2].length;
      }
    }
  }

  let candidateNum = maxNum > 0 ? maxNum + 1 : 1001;
  let candidate =
    padWidth > 0
      ? `${bestPrefix}${String(candidateNum).padStart(padWidth, '0')}`
      : `${bestPrefix}${candidateNum}`;

  while (existingKeys.has(candidate.toLowerCase())) {
    candidateNum += 1;
    candidate =
      padWidth > 0
        ? `${bestPrefix}${String(candidateNum).padStart(padWidth, '0')}`
        : `${bestPrefix}${candidateNum}`;
  }
  return candidate;
}

function validateJsonObjectText(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    return { valid: false, empty: true, error: 'Enter a JSON object for entity properties.' };
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        valid: false,
        empty: false,
        error: 'Entity properties must be a JSON object (e.g. {"email": "dev@example.com"}).',
      };
    }
    return { valid: true, empty: false, value: parsed, keyCount: Object.keys(parsed).length };
  } catch (err) {
    return {
      valid: false,
      empty: false,
      error: `Invalid JSON: ${err.message}`,
    };
  }
}

function entitiesToCsv(columns, entities) {
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const raw = typeof val === 'object' ? JSON.stringify(val) : String(val);
    const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ['kind', 'key', ...columns].map(escapeCsv).join(',');
  const lines = entities.map((e) => {
    const rowVals = [
      e.kind || '',
      getEntityKeyLabel(e),
      ...columns.map((col) => (e.data && col in e.data ? e.data[col] : null)),
    ];
    return rowVals.map(escapeCsv).join(',');
  });
  return [header, ...lines].join('\n');
}

export default function DatastoreDbmsWorkbench({
  run,
  busy,
  running,
  toast,
  liveWatchTick = 0,
}) {
  // Explorer & Query state
  const [queryKind, setQueryKind] = useState('');
  const [explorerFilter, setExplorerFilter] = useState('');
  const [collapsedKinds, setCollapsedKinds] = useState({});
  const [catalogEntities, setCatalogEntities] = useState([]);
  const [entitiesResult, setEntitiesResult] = useState(null);
  const [catalogLoading, setCatalogLoading] = useState(false);

  // Entity IDE state
  const [putKind, setPutKind] = useState('Customer');
  const [keyName, setKeyName] = useState('customer-1001');
  const [numericKeyId, setNumericKeyId] = useState(null);
  const [fieldsText, setFieldsText] = useState(
    JSON.stringify(ENTITY_TEMPLATES[0].data, null, 2)
  );
  const [selectedCompositeId, setSelectedCompositeId] = useState('');

  // Feedback & 3-Tab Console state
  const [opError, setOpError] = useState(null);
  const [commitBanner, setCommitBanner] = useState(null);
  const [consoleTab, setConsoleTab] = useState('GRID'); // GRID | JSON | HISTORY
  const [rowFilter, setRowFilter] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [history, setHistory] = useState([]);

  const jsonValidation = useMemo(() => validateJsonObjectText(fieldsText), [fieldsText]);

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

  const refreshCatalog = useCallback(
    async (silent = true) => {
      if (!running) return null;
      setCatalogLoading(true);
      try {
        const data = await run('LIST_ENTITIES', { kind: '', limit: 100 }, { silent });
        if (data?.ok) {
          setCatalogEntities(data.entities || []);
          return data;
        }
        return null;
      } finally {
        setCatalogLoading(false);
      }
    },
    [run, running]
  );

  const executeQuery = useCallback(
    async (kindOverride, { recordHistory = true, switchTab = false, silent = false } = {}) => {
      if (!running) return null;
      const targetKind = String(kindOverride !== undefined ? kindOverride : queryKind).trim();
      if (!silent) {
        setOpError(null);
        setRowFilter('');
      }
      const started = performance.now();

      const data = await run(
        'LIST_ENTITIES',
        { kind: targetKind, limit: 100 },
        {
          silent,
          onError: (errData) => {
            if (silent) return;
            const durationMs = Math.round(performance.now() - started);
            setOpError({
              title: 'Datastore Query Error',
              error: errData?.error || 'Failed to query local Datastore entities.',
              durationMs,
            });
            if (recordHistory) {
              appendHistory({
                action: 'QUERY',
                ok: false,
                kind: targetKind || '(all kinds)',
                error: errData?.error || 'Query failed',
                durationMs,
              });
            }
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - started);
        setEntitiesResult({ ...data, durationMs });
        if (!targetKind) {
          setCatalogEntities(data.entities || []);
        } else {
          // Keep full catalog synced in background when querying a single kind
          refreshCatalog(true);
        }
        if (switchTab) setConsoleTab('GRID');
        if (recordHistory) {
          appendHistory({
            action: 'QUERY',
            ok: true,
            kind: targetKind || '(all kinds)',
            rawKind: targetKind,
            count: data.count ?? (data.entities || []).length,
            durationMs,
          });
        }
      }
      return data;
    },
    [running, queryKind, run, appendHistory, refreshCatalog]
  );

  useEffect(() => {
    if (running) {
      executeQuery('', { recordHistory: false });
    }
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (liveWatchTick > 0 && running) {
      executeQuery(queryKind, { recordHistory: false, silent: true });
    }
  }, [liveWatchTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePut = useCallback(
    async (override) => {
      if (!running) return;
      const targetKind = String(override?.kind !== undefined ? override.kind : putKind).trim();
      const targetKey = String(
        override?.keyName !== undefined ? override.keyName : keyName
      ).trim();
      const rawText =
        override?.fieldsText !== undefined ? override.fieldsText : fieldsText;

      if (!targetKind) {
        setOpError({
          title: 'Validation Error',
          error: 'Entity Kind is required before committing to Datastore.',
        });
        return;
      }

      const check = validateJsonObjectText(rawText);
      if (!check.valid) {
        setOpError({
          title: 'Invalid Entity JSON',
          error: check.error,
        });
        return;
      }

      setOpError(null);

      // Determine honestly whether this key already exists in the local emulator
      const useKeyId =
        override?.keyId !== undefined
          ? String(override.keyId || '').trim()
          : numericKeyId && targetKey === numericKeyId
            ? numericKeyId
            : '';
      const knownPool = catalogEntities.length > 0 ? catalogEntities : entitiesResult?.entities || [];
      const existedBefore = Boolean(
        (targetKey || useKeyId) &&
          knownPool.some((e) => {
            if (String(e.kind || '').toLowerCase() !== targetKind.toLowerCase()) return false;
            if (useKeyId) {
              return e.keyName == null && String(e.keyId || '') === useKeyId;
            }
            return e.keyName != null && String(e.keyName).toLowerCase() === targetKey.toLowerCase();
          })
      );

      const started = performance.now();
      const data = await run(
        'PUT_ENTITY',
        {
          kind: targetKind,
          keyName: useKeyId ? undefined : targetKey || undefined,
          keyId: useKeyId || undefined,
          data: check.value,
        },
        {
          onError: (errData) => {
            const durationMs = Math.round(performance.now() - started);
            setCommitBanner(null);
            setOpError({
              title: 'Datastore Commit Error',
              error: errData?.error || 'Failed to put entity into local Datastore.',
              durationMs,
            });
            appendHistory({
              action: 'PUT',
              ok: false,
              kind: targetKind,
              keyName: targetKey || '(auto)',
              fieldsText: rawText,
              error: errData?.error || 'Put failed',
              durationMs,
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - started);
        const committedKey = data.keyName || data.keyId || targetKey;
        const compositeId = `${data.kind}/${committedKey}`;
        setSelectedCompositeId(compositeId);
        setCommitBanner({
          mode: existedBefore ? 'UPDATED' : 'INSERTED',
          kind: data.kind,
          key: committedKey,
          fieldCount: Object.keys(check.value).length,
          durationMs,
        });

        toast(
          existedBefore
            ? `Updated existing entity ${compositeId} in place (${durationMs}ms).`
            : `Inserted new entity ${compositeId} (${durationMs}ms).`
        );

        appendHistory({
          action: 'PUT',
          ok: true,
          mode: existedBefore ? 'UPDATED' : 'INSERTED',
          kind: data.kind,
          keyName: String(committedKey || ''),
          fieldsText: JSON.stringify(check.value, null, 2),
          fieldCount: Object.keys(check.value).length,
          durationMs,
        });

        setQueryKind(targetKind);
        await executeQuery(targetKind, { recordHistory: false });
      }
    },
    [
      running,
      putKind,
      keyName,
      numericKeyId,
      fieldsText,
      catalogEntities,
      entitiesResult,
      run,
      appendHistory,
      toast,
      executeQuery,
    ]
  );

  const handleDelete = useCallback(
    async (entity) => {
      if (!running || !entity?.kind) return;
      setOpError(null);
      const started = performance.now();
      const keyLabel = getEntityKeyLabel(entity);

      const data = await run(
        'DELETE_ENTITY',
        {
          kind: entity.kind,
          keyName: entity.keyName || undefined,
          keyId: entity.keyName ? undefined : entity.keyId || undefined,
        },
        {
          onError: (errData) => {
            const durationMs = Math.round(performance.now() - started);
            setOpError({
              title: 'Datastore Delete Error',
              error: errData?.error || `Failed to delete ${entity.kind}/${keyLabel}.`,
              durationMs,
            });
            appendHistory({
              action: 'DELETE',
              ok: false,
              kind: entity.kind,
              keyName: keyLabel,
              error: errData?.error || 'Delete failed',
              durationMs,
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - started);
        const compositeId = `${entity.kind}/${keyLabel}`;
        if (selectedCompositeId === compositeId) {
          setSelectedCompositeId('');
        }
        setCommitBanner(null);
        toast(`Deleted ${compositeId} (${durationMs}ms).`);
        appendHistory({
          action: 'DELETE',
          ok: true,
          kind: entity.kind,
          keyName: keyLabel,
          durationMs,
        });
        await executeQuery(queryKind, { recordHistory: false });
      }
    },
    [running, run, selectedCompositeId, toast, appendHistory, executeQuery, queryKind]
  );

  const handleLoadEntity = useCallback(
    (entity) => {
      const keyLabel = getEntityKeyLabel(entity);
      const isNumericOnly = entity.keyName == null && entity.keyId != null;
      setPutKind(entity.kind || '');
      setKeyName(keyLabel);
      setNumericKeyId(isNumericOnly ? String(entity.keyId) : null);
      setFieldsText(JSON.stringify(entity.data || {}, null, 2));
      setSelectedCompositeId(getEntityCompositeId(entity));
      setOpError(null);
      setCommitBanner(null);
      toast(`Loaded ${entity.kind}/${keyLabel} into Entity IDE.`);
    },
    [toast]
  );

  const handleStageNewEntity = useCallback(
    (targetKindOverride) => {
      const knownPool =
        catalogEntities.length > 0 ? catalogEntities : entitiesResult?.entities || [];
      const nextKind =
        String(targetKindOverride !== undefined ? targetKindOverride : putKind || queryKind).trim() ||
        'Customer';
      const nextKey = computeSmartNextKey(nextKind, knownPool);

      // If entities of this kind exist, preserve their property keys with empty/sample values; else keep current valid JSON or starter
      const sampleSameKind = knownPool.find(
        (e) => String(e.kind || '').toLowerCase() === nextKind.toLowerCase()
      );
      if (sampleSameKind && sampleSameKind.data && Object.keys(sampleSameKind.data).length > 0) {
        setFieldsText(JSON.stringify(sampleSameKind.data, null, 2));
      } else if (!jsonValidation.valid) {
        setFieldsText(JSON.stringify(ENTITY_TEMPLATES[0].data, null, 2));
      }

      setPutKind(nextKind);
      setKeyName(nextKey);
      setNumericKeyId(null);
      setSelectedCompositeId('');
      setOpError(null);
      setCommitBanner(null);
      toast(`Staged new key ${nextKind}/${nextKey}.`);
    },
    [catalogEntities, entitiesResult, putKind, queryKind, jsonValidation.valid, toast]
  );

  const handleApplyTemplate = useCallback(
    (tpl) => {
      const knownPool =
        catalogEntities.length > 0 ? catalogEntities : entitiesResult?.entities || [];
      const nextKey = computeSmartNextKey(tpl.kind, knownPool, tpl.keyPrefix);
      setPutKind(tpl.kind);
      setKeyName(nextKey);
      setNumericKeyId(null);
      setFieldsText(JSON.stringify(tpl.data, null, 2));
      setSelectedCompositeId('');
      setOpError(null);
      setCommitBanner(null);
    },
    [catalogEntities, entitiesResult]
  );

  const handleFormatJson = useCallback(() => {
    const check = validateJsonObjectText(fieldsText);
    if (!check.valid) {
      setOpError({ title: 'Invalid Entity JSON', error: check.error });
      return;
    }
    setFieldsText(JSON.stringify(check.value, null, 2));
    setOpError(null);
  }, [fieldsText]);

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

  // Group discovered catalog entities by Kind for the Left Explorer
  const kindGroups = useMemo(() => {
    const pool = catalogEntities.length > 0 ? catalogEntities : entitiesResult?.entities || [];
    const q = explorerFilter.trim().toLowerCase();
    const map = new Map();

    for (const entity of pool) {
      const k = entity.kind || '(unnamed)';
      if (q) {
        const keyStr = getEntityKeyLabel(entity).toLowerCase();
        const kindMatch = k.toLowerCase().includes(q);
        const keyMatch = keyStr.includes(q);
        const valMatch = Object.entries(entity.data || {}).some(
          ([prop, val]) =>
            prop.toLowerCase().includes(q) || String(val ?? '').toLowerCase().includes(q)
        );
        if (!kindMatch && !keyMatch && !valMatch) continue;
      }
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(entity);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([kindName, items]) => ({
        kind: kindName,
        entities: items,
      }));
  }, [catalogEntities, entitiesResult, explorerFilter]);

  // Inferred property columns for the active Entities Grid
  const activeEntities = useMemo(() => entitiesResult?.entities || [], [entitiesResult]);

  const propertyColumns = useMemo(() => {
    const colSet = new Set();
    for (const e of activeEntities) {
      for (const prop of Object.keys(e.data || {})) {
        colSet.add(prop);
      }
    }
    return Array.from(colSet).sort((a, b) => a.localeCompare(b));
  }, [activeEntities]);

  const displayedEntities = useMemo(() => {
    const q = rowFilter.trim().toLowerCase();
    let list = q
      ? activeEntities.filter((e) => {
          if (String(e.kind || '').toLowerCase().includes(q)) return true;
          if (getEntityKeyLabel(e).toLowerCase().includes(q)) return true;
          return Object.values(e.data || {}).some((v) =>
            String(v ?? '').toLowerCase().includes(q)
          );
        })
      : activeEntities;

    if (sortCol) {
      list = [...list].sort((a, b) => {
        const getVal = (entity) => {
          if (sortCol === '__kind__') return entity.kind || '';
          if (sortCol === '__key__') return getEntityKeyLabel(entity);
          return entity.data ? entity.data[sortCol] : undefined;
        };
        const av = getVal(a);
        const bv = getVal(b);
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        const an = Number(av);
        const bn = Number(bv);
        const cmp =
          typeof av !== 'boolean' &&
          typeof bv !== 'boolean' &&
          !Number.isNaN(an) &&
          !Number.isNaN(bn) &&
          String(av).trim() !== '' &&
          String(bv).trim() !== ''
            ? an - bn
            : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [activeEntities, rowFilter, sortCol, sortDir]);

  const toggleSort = (colKey) => {
    if (sortCol === colKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colKey);
      setSortDir('asc');
    }
  };

  const handleDownloadCsv = useCallback(() => {
    if (displayedEntities.length === 0) return;
    const csv = entitiesToCsv(propertyColumns, displayedEntities);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `datastore-${(queryKind.trim() || 'all-kinds').toLowerCase()}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported CSV.');
  }, [displayedEntities, propertyColumns, queryKind, toast]);

  const totalCatalogCount =
    catalogEntities.length > 0 ? catalogEntities.length : activeEntities.length;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
      {/* LEFT PANE: Live Kinds & Entities Explorer */}
      <div className="xl:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Database className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Kinds &amp; Entities Explorer</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStageNewEntity()}
              data-feature-id="EMU_DS_NEW_ENTITY"
              title="Stage a new entity with smart next key ID"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              New Entity
            </button>
            <button
              type="button"
              onClick={() => executeQuery(queryKind, { recordHistory: true })}
              disabled={!running || busy === 'LIST_ENTITIES'}
              data-feature-id="EMU_BTN_QUERY_ENTITIES"
              title="Refresh Kinds & Entities"
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${busy === 'LIST_ENTITIES' || catalogLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Kind Query Bar */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 p-2.5 space-y-2">
          <div>
            <label className={LABEL_CLS}>Query Kind (blank = all kinds)</label>
            <div className="flex items-center gap-1.5">
              <input
                className={INPUT_CLS}
                value={queryKind}
                onChange={(e) => setQueryKind(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    executeQuery(queryKind, { recordHistory: true, switchTab: true });
                  }
                }}
                placeholder="Customer"
              />
              <button
                type="button"
                onClick={() => executeQuery(queryKind, { recordHistory: true, switchTab: true })}
                disabled={!running || busy === 'LIST_ENTITIES'}
                data-feature-id="EMU_BTN_QUERY_ENTITIES"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:border-amber-500 hover:bg-amber-500/10 disabled:opacity-40 cursor-pointer shrink-0 transition-colors"
              >
                {busy === 'LIST_ENTITIES' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-amber-500" />
                )}
                Query
              </button>
            </div>
          </div>
        </div>

        {/* Discovered Kinds & Entities Tree */}
        <div className="space-y-2 pt-1 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Discovered Kinds ({kindGroups.length})
            </div>
            <Chip>{totalCatalogCount} entit{totalCatalogCount === 1 ? 'y' : 'ies'}</Chip>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
            <input
              value={explorerFilter}
              onChange={(e) => setExplorerFilter(e.target.value)}
              placeholder="Filter kinds, keys, or values..."
              className={`${INPUT_CLS} pl-7`}
            />
          </div>

          {!running ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
              Start the local Datastore emulator to browse live kinds and entities.
            </div>
          ) : kindGroups.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-3 text-[11px] text-zinc-500 space-y-1">
              <div>
                {explorerFilter.trim()
                  ? `No kinds or entities match "${explorerFilter.trim()}".`
                  : 'No entities stored in local Datastore yet.'}
              </div>
              {!explorerFilter.trim() && (
                <div>
                  Pick a template on the right and click <strong>Put Entity</strong> to create your first kind.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[430px] overflow-auto pr-0.5">
              {kindGroups.map((group) => {
                const isCollapsed = !!collapsedKinds[group.kind];
                const isActiveKind =
                  queryKind.trim().toLowerCase() === group.kind.toLowerCase();
                return (
                  <div
                    key={group.kind}
                    className={`rounded-lg border overflow-hidden ${
                      isActiveKind
                        ? 'border-amber-500/70 bg-amber-500/5'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCollapsedKinds((prev) => ({
                            ...prev,
                            [group.kind]: !prev[group.kind],
                          }))
                        }
                        data-feature-id="EMU_DS_SELECT_KIND"
                        className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                        )}
                        <Layers className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {group.kind}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
                          {group.entities.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setQueryKind(group.kind);
                            executeQuery(group.kind, { recordHistory: true, switchTab: true });
                          }}
                          disabled={!running || busy === 'LIST_ENTITIES'}
                          data-feature-id="EMU_DBMS_PREVIEW_TABLE"
                          title={`Query all ${group.kind} entities`}
                          className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStageNewEntity(group.kind)}
                          data-feature-id="EMU_DS_NEW_ENTITY"
                          title={`Stage new ${group.kind} entity`}
                          className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 divide-y divide-zinc-100 dark:divide-zinc-900">
                        {group.entities.map((entity, idx) => {
                          const keyLabel = getEntityKeyLabel(entity);
                          const compositeId = getEntityCompositeId(entity);
                          const isSelected = selectedCompositeId === compositeId;
                          const propCount = Object.keys(entity.data || {}).length;
                          return (
                            <div
                              key={`${compositeId}-${idx}`}
                              className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-[11px] transition-colors ${
                                isSelected
                                  ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                                  : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/60 text-zinc-800 dark:text-zinc-200'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleLoadEntity(entity)}
                                data-feature-id="EMU_DS_LOAD_ENTITY"
                                title={`Load ${compositeId} into Entity IDE`}
                                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <KeyRound className="w-3 h-3 text-amber-500 shrink-0" />
                                <span className="font-mono truncate">{keyLabel}</span>
                                <span className="text-[11px] text-zinc-400 shrink-0">
                                  ({propCount})
                                </span>
                              </button>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleLoadEntity(entity)}
                                  data-feature-id="EMU_DS_LOAD_ENTITY"
                                  title={`Edit ${compositeId}`}
                                  className="p-1 rounded hover:bg-amber-500/15 text-zinc-500 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(entity)}
                                  disabled={!running || busy === 'DELETE_ENTITY'}
                                  data-feature-id="EMU_BTN_DELETE_ENTITY"
                                  aria-label={`Delete Entity ${entity.kind} ${keyLabel}`}
                                  title={`Delete ${compositeId}`}
                                  className="p-1 rounded hover:bg-red-500/15 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANE: Entity IDE & 3-Tab Console */}
      <div className="xl:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        {/* IDE Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Braces className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Entity IDE</span>
            <Chip tone={putKind.trim() ? 'amber' : 'neutral'}>
              {putKind.trim() || 'No Kind'}
              {keyName.trim() ? `/${keyName.trim()}` : '/(auto-key)'}
            </Chip>
            {jsonValidation.valid ? (
              <Chip tone="green">{jsonValidation.keyCount} field{jsonValidation.keyCount === 1 ? '' : 's'}</Chip>
            ) : (
              <Chip tone="red">Invalid JSON</Chip>
            )}
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">Ctrl+Enter to commit</span>
        </div>

        {/* Quick Entity Templates */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mr-0.5">
            Templates:
          </span>
          {ENTITY_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleApplyTemplate(tpl)}
              data-feature-id="EMU_DS_TEMPLATE"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3 h-3 text-amber-500" />
              {tpl.label}
            </button>
          ))}
        </div>

        {/* Kind & Key Name Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className={LABEL_CLS}>Kind</label>
            <input
              className={INPUT_CLS}
              value={putKind}
              onChange={(e) => {
                setPutKind(e.target.value);
                setCommitBanner(null);
              }}
              placeholder="Customer"
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Key Name (blank = auto-generated)</label>
            <div className="flex items-center gap-1.5">
              <input
                className={INPUT_CLS}
                value={keyName}
                onChange={(e) => {
                  setKeyName(e.target.value);
                  setNumericKeyId(null);
                  setCommitBanner(null);
                }}
                placeholder="customer-1001"
              />
              <button
                type="button"
                onClick={() => handleStageNewEntity(putKind)}
                data-feature-id="EMU_DS_STAGE_NEXT_KEY"
                title="Generate next sequential key ID for this kind"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3" />
                Next ID
              </button>
            </div>
          </div>
        </div>

        {/* JSON Properties Editor */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <label className={`${LABEL_CLS} mb-0`}>Entity Properties (JSON Object)</label>
            {!jsonValidation.valid && !jsonValidation.empty && (
              <span className="text-[11px] text-red-600 dark:text-red-400 font-mono truncate">
                {jsonValidation.error}
              </span>
            )}
          </div>
          <textarea
            rows={6}
            className={`${INPUT_CLS} leading-relaxed ${
              !jsonValidation.valid && !jsonValidation.empty
                ? 'border-red-400 dark:border-red-700 focus:border-red-500 focus:ring-red-500/30'
                : ''
            }`}
            value={fieldsText}
            onChange={(e) => {
              setFieldsText(e.target.value);
              if (opError?.title === 'Invalid Entity JSON') setOpError(null);
            }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                handlePut();
              }
            }}
            placeholder='{"email": "dev@example.com", "active": true}'
          />
        </div>

        {/* Primary Action Toolbar */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePut()}
              disabled={
                !running ||
                !putKind.trim() ||
                !fieldsText.trim() ||
                !jsonValidation.valid ||
                busy === 'PUT_ENTITY'
              }
              data-feature-id="EMU_BTN_PUT_ENTITY"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'PUT_ENTITY' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <PlusCircle className="w-3.5 h-3.5" />
              )}
              Put Entity
            </button>
            <button
              type="button"
              onClick={handleFormatJson}
              disabled={!fieldsText.trim()}
              data-feature-id="EMU_PUBSUB_PRETTY_JSON"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              Format JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setFieldsText('{}');
                setOpError(null);
                setCommitBanner(null);
              }}
              disabled={!fieldsText.trim()}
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
              setQueryKind('');
              executeQuery('', { recordHistory: true, switchTab: true });
            }}
            disabled={!running || busy === 'LIST_ENTITIES'}
            data-feature-id="EMU_BTN_QUERY_ENTITIES"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-amber-500" />
            Show All Kinds ({totalCatalogCount})
          </button>
        </div>

        {/* Honest Insert vs Update Completion Card */}
        {commitBanner && (
          <div
            className={`rounded-lg border p-3 space-y-2 text-[11px] ${
              commitBanner.mode === 'UPDATED'
                ? 'border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30'
                : 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-2 font-semibold ${
                  commitBanner.mode === 'UPDATED'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {commitBanner.mode === 'UPDATED' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {commitBanner.mode === 'UPDATED'
                    ? `Updated existing entity ${commitBanner.kind}/${commitBanner.key}`
                    : `Inserted new entity ${commitBanner.kind}/${commitBanner.key}`}
                </span>
                <Chip tone={commitBanner.mode === 'UPDATED' ? 'amber' : 'green'}>
                  {commitBanner.fieldCount} field{commitBanner.fieldCount === 1 ? '' : 's'}
                </Chip>
              </div>
              <span className="font-mono text-zinc-600 dark:text-zinc-400">
                {commitBanner.durationMs}ms
              </span>
            </div>

            {commitBanner.mode === 'UPDATED' && (
              <div className="text-zinc-700 dark:text-zinc-300">
                Key <span className="font-mono">{commitBanner.kind}/{commitBanner.key}</span> already existed in Datastore, so <span className="font-mono">upsert</span> overwrote its properties in place (0 new entities added).
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => handleStageNewEntity(commitBanner.kind)}
                data-feature-id="EMU_DS_STAGE_NEXT_KEY"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border bg-white dark:bg-zinc-900 cursor-pointer ${
                  commitBanner.mode === 'UPDATED'
                    ? 'border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10'
                    : 'border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10'
                }`}
              >
                <Plus className="w-3 h-3" />
                Stage Next Key
              </button>
              <button
                type="button"
                onClick={() => setConsoleTab('GRID')}
                data-feature-id="EMU_DBMS_TAB_RESULTS"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
              >
                <Table2 className="w-3 h-3" />
                View in Entities Grid
              </button>
            </div>
          </div>
        )}

        {/* Inline Diagnostic Error Banner */}
        {opError && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50/90 dark:bg-red-950/35 p-3 space-y-1.5 text-[11px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-red-700 dark:text-red-300">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{opError.title || 'Datastore Error'}</span>
                {opError.durationMs !== undefined && <Chip tone="red">{opError.durationMs}ms</Chip>}
              </div>
              <button
                type="button"
                onClick={() => setOpError(null)}
                data-feature-id="EMU_DBMS_CLEAR_EDITOR"
                className="text-[11px] font-medium text-red-700 dark:text-red-300 hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-red-900 dark:text-red-200 bg-white/70 dark:bg-zinc-950/60 rounded p-2 border border-red-200 dark:border-red-900/60">
              {opError.error}
            </pre>
          </div>
        )}

        {/* 3-Tab Results Console */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {[
                {
                  id: 'GRID',
                  label: `Entities Grid (${activeEntities.length})`,
                  icon: Table2,
                  featureId: 'EMU_DBMS_TAB_RESULTS',
                },
                { id: 'JSON', label: 'JSON', icon: Code2, featureId: 'EMU_DBMS_TAB_JSON' },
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

            {consoleTab === 'GRID' && entitiesResult && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Chip tone="amber">{entitiesResult.kind || 'All Kinds'}</Chip>
                {entitiesResult.durationMs !== undefined && (
                  <Chip>
                    <Clock className="w-3 h-3" />
                    {entitiesResult.durationMs}ms
                  </Chip>
                )}
                {displayedEntities.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(JSON.stringify(displayedEntities, null, 2), 'Entities JSON')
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

          {/* TAB 1: ENTITIES GRID */}
          {consoleTab === 'GRID' && (
            <div className="space-y-2">
              {!entitiesResult ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  Query a kind or click <strong>Put Entity</strong> to inspect Datastore entities in a sortable grid.
                </div>
              ) : activeEntities.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500 space-y-1">
                  <div>
                    Query succeeded
                    {entitiesResult.durationMs !== undefined
                      ? ` in ${entitiesResult.durationMs}ms`
                      : ''}{' '}
                    — <strong>0 entities</strong> returned
                    {entitiesResult.kind ? (
                      <>
                        {' '}
                        for kind <span className="font-mono">{entitiesResult.kind}</span>
                      </>
                    ) : (
                      ''
                    )}
                    .
                  </div>
                  <div>
                    Use the Entity IDE above to insert a new entity or clear the Kind filter to view all kinds.
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>
                      Showing <strong>{displayedEntities.length}</strong> of{' '}
                      <strong>{activeEntities.length}</strong> entit
                      {activeEntities.length === 1 ? 'y' : 'ies'} ({propertyColumns.length} inferred
                      column{propertyColumns.length === 1 ? '' : 's'})
                    </span>
                    <div className="relative">
                      <Search className="w-3 h-3 text-zinc-400 absolute left-2 top-1.5" />
                      <input
                        value={rowFilter}
                        onChange={(e) => setRowFilter(e.target.value)}
                        placeholder="Filter rows..."
                        className="w-48 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-6 pr-2 py-0.5 text-[11px] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="overflow-auto max-h-80 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full text-[11px] border-collapse">
                      <thead className="sticky top-0 bg-zinc-100 dark:bg-zinc-900 z-10">
                        <tr>
                          <th className="w-8 text-right px-2 py-1.5 text-zinc-400 font-mono border-b border-zinc-200 dark:border-zinc-800">
                            #
                          </th>
                          <th
                            onClick={() => toggleSort('__kind__')}
                            className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-1">
                              <span>Kind</span>
                              {sortCol === '__kind__' &&
                                (sortDir === 'asc' ? (
                                  <ArrowUp className="w-3 h-3 text-amber-500" />
                                ) : (
                                  <ArrowDown className="w-3 h-3 text-amber-500" />
                                ))}
                            </span>
                          </th>
                          <th
                            onClick={() => toggleSort('__key__')}
                            className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-1">
                              <KeyRound className="w-3 h-3 text-amber-500" />
                              <span>Key</span>
                              {sortCol === '__key__' &&
                                (sortDir === 'asc' ? (
                                  <ArrowUp className="w-3 h-3 text-amber-500" />
                                ) : (
                                  <ArrowDown className="w-3 h-3 text-amber-500" />
                                ))}
                            </span>
                          </th>
                          {propertyColumns.map((col) => (
                            <th
                              key={col}
                              onClick={() => toggleSort(col)}
                              className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap font-mono"
                            >
                              <span className="inline-flex items-center gap-1">
                                <span>{col}</span>
                                {sortCol === col &&
                                  (sortDir === 'asc' ? (
                                    <ArrowUp className="w-3 h-3 text-amber-500" />
                                  ) : (
                                    <ArrowDown className="w-3 h-3 text-amber-500" />
                                  ))}
                              </span>
                            </th>
                          ))}
                          <th className="text-right px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 whitespace-nowrap">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayedEntities.length === 0 ? (
                          <tr>
                            <td
                              colSpan={propertyColumns.length + 4}
                              className="px-3 py-4 text-center text-zinc-500"
                            >
                              0 rows match filter &quot;{rowFilter.trim()}&quot;.
                            </td>
                          </tr>
                        ) : (
                          displayedEntities.map((entity, idx) => {
                            const keyLabel = getEntityKeyLabel(entity);
                            const compositeId = getEntityCompositeId(entity);
                            const isSelected = selectedCompositeId === compositeId;
                            return (
                              <tr
                                key={`${compositeId}-${idx}`}
                                className={`border-t border-zinc-200/80 dark:border-zinc-800/80 transition-colors ${
                                  isSelected
                                    ? 'bg-amber-500/10'
                                    : 'hover:bg-amber-500/5'
                                }`}
                              >
                                <td className="px-2 py-1.5 text-right font-mono text-zinc-400">
                                  {idx + 1}
                                </td>
                                <td
                                  onClick={() => handleCopy(entity.kind || '', 'Kind')}
                                  title="Click to copy Kind"
                                  className="px-2.5 py-1.5 font-mono text-zinc-700 dark:text-zinc-300 cursor-pointer whitespace-nowrap"
                                >
                                  {entity.kind}
                                </td>
                                <td
                                  onClick={() => handleCopy(keyLabel, 'Key')}
                                  title="Click to copy Key"
                                  className="px-2.5 py-1.5 font-mono font-semibold text-amber-700 dark:text-amber-300 cursor-pointer whitespace-nowrap"
                                >
                                  {keyLabel}
                                </td>
                                {propertyColumns.map((col) => {
                                  const hasProp = entity.data && col in entity.data;
                                  const val = hasProp ? entity.data[col] : undefined;
                                  const isNull = val === null || val === undefined;
                                  const textVal = isNull
                                    ? 'NULL'
                                    : typeof val === 'object'
                                      ? JSON.stringify(val)
                                      : String(val);
                                  return (
                                    <td
                                      key={col}
                                      onClick={() => handleCopy(textVal, col)}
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
                                <td className="px-2.5 py-1.5 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleLoadEntity(entity)}
                                      data-feature-id="EMU_DS_LOAD_ENTITY"
                                      className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                                    >
                                      Load
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDelete(entity)}
                                      disabled={!running || busy === 'DELETE_ENTITY'}
                                      data-feature-id="EMU_BTN_DELETE_ENTITY"
                                      aria-label={`Delete Entity ${entity.kind} ${keyLabel}`}
                                      className="px-2 py-0.5 rounded border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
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
                  disabled={!entitiesResult}
                  onClick={() =>
                    handleCopy(JSON.stringify(entitiesResult, null, 2), 'Raw JSON response')
                  }
                  data-feature-id="EMU_DBMS_COPY_JSON"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy JSON
                </button>
              </div>
              <pre className="max-h-80 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                {entitiesResult
                  ? JSON.stringify(entitiesResult, null, 2)
                  : '// Query or put an entity to inspect the raw Datastore JSON response'}
              </pre>
            </div>
          )}

          {/* TAB 3: HISTORY */}
          {consoleTab === 'HISTORY' && (
            <div className="space-y-1.5 max-h-80 overflow-auto">
              {history.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  No Datastore put or query actions recorded in this session yet.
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
                          {h.ok ? h.action : `${h.action} ERROR`}
                        </Chip>
                        {h.mode === 'INSERTED' && <Chip tone="green">Inserted</Chip>}
                        {h.mode === 'UPDATED' && <Chip tone="amber">Updated</Chip>}
                        {h.action === 'QUERY' && h.ok && (
                          <Chip>{h.count ?? 0} returned</Chip>
                        )}
                        <span className="font-mono text-zinc-800 dark:text-zinc-200">
                          {h.kind}
                          {h.keyName ? `/${h.keyName}` : ''}
                        </span>
                        <span className="text-zinc-400">{h.time}</span>
                        {h.durationMs !== undefined && h.durationMs !== null && (
                          <span className="font-mono text-zinc-500">{h.durationMs}ms</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {h.action === 'PUT' && h.fieldsText && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setPutKind(h.kind);
                                setKeyName(h.keyName === '(auto)' ? '' : h.keyName || '');
                                setFieldsText(h.fieldsText);
                                setOpError(null);
                                setCommitBanner(null);
                                setConsoleTab('GRID');
                              }}
                              data-feature-id="EMU_DBMS_HISTORY_LOAD"
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={!running || busy === 'PUT_ENTITY'}
                              onClick={() =>
                                handlePut({
                                  kind: h.kind,
                                  keyName: h.keyName === '(auto)' ? '' : h.keyName || '',
                                  fieldsText: h.fieldsText,
                                })
                              }
                              data-feature-id="EMU_DBMS_HISTORY_RERUN"
                              className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                            >
                              Re-run
                            </button>
                          </>
                        )}
                        {h.action === 'QUERY' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setQueryKind(h.rawKind || '');
                                setConsoleTab('GRID');
                              }}
                              data-feature-id="EMU_DBMS_HISTORY_LOAD"
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={!running || busy === 'LIST_ENTITIES'}
                              onClick={() => {
                                setQueryKind(h.rawKind || '');
                                executeQuery(h.rawKind || '', {
                                  recordHistory: true,
                                  switchTab: true,
                                });
                              }}
                              data-feature-id="EMU_DBMS_HISTORY_RERUN"
                              className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                            >
                              Re-run
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {h.fieldsText && (
                      <div
                        className="font-mono text-zinc-600 dark:text-zinc-400 truncate"
                        title={h.fieldsText}
                      >
                        {h.fieldsText.replace(/\s+/g, ' ')}
                      </div>
                    )}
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
