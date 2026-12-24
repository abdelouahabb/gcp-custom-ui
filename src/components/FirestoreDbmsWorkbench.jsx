import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  FileJson,
  FileText,
  FolderOpen,
  History,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
} from 'lucide-react';

const LABEL_CLS =
  'block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1';
const INPUT_CLS =
  'w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500';

export const FIRESTORE_RULES_TEMPLATES = [
  {
    id: 'DEV_OPEN',
    label: 'Local Dev Open',
    rules: `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      allow read, write: if true;\n    }\n  }\n}`,
  },
  {
    id: 'AUTH_REQUIRED',
    label: 'Authenticated Only',
    rules: `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /{document=**} {\n      allow read, write: if request.auth != null;\n    }\n  }\n}`,
  },
  {
    id: 'STRICT_OWNER',
    label: 'Strict Owner (/users/{uid})',
    rules: `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /users/{userId} {\n      allow read, write: if request.auth != null && request.auth.uid == userId;\n    }\n  }\n}`,
  },
];

const FIRESTORE_DOC_TEMPLATES = [
  {
    id: 'USER_PROFILE',
    label: 'User Profile',
    collection: 'users',
    docId: 'user-1001',
    data: {
      displayName: 'Dev User',
      tier: 'enterprise',
      active: true,
      role: 'engineer',
    },
  },
  {
    id: 'ORDER_RECORD',
    label: 'Order Record',
    collection: 'orders',
    docId: 'ord-2026-01',
    data: {
      customerId: 'user-1001',
      status: 'PAID',
      amountUsd: 149.5,
      itemsCount: 3,
    },
  },
  {
    id: 'FEATURE_FLAG',
    label: 'Feature Flag',
    collection: 'feature_flags',
    docId: 'zero-trust-jwt',
    data: {
      enabled: true,
      rolloutPct: 100,
      owner: 'platform-sec',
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

function parseJsonObject(text, label = 'Document fields') {
  const trimmed = String(text || '').trim();
  if (!trimmed) {
    throw new Error(`${label} cannot be empty. Provide a JSON object such as {"key": "value"}.`);
  }
  const parsed = JSON.parse(trimmed);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${label} must be a JSON object (e.g. {"displayName": "Dev User"}).`);
  }
  return parsed;
}

function docsToCsv(columns, documents) {
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const raw = typeof val === 'object' ? JSON.stringify(val) : String(val);
    const s = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ['documentId', ...columns].map(escapeCsv).join(',');
  const lines = documents.map((d) =>
    [d.documentId, ...columns.map((col) => d.data?.[col])].map(escapeCsv).join(',')
  );
  return [header, ...lines].join('\n');
}

export default function FirestoreDbmsWorkbench({
  run,
  busy,
  running,
  toast,
  onRefreshOverview,
  liveWatchTick = 0,
}) {
  // Collections & documents explorer state
  const [collections, setCollections] = useState(['users']);
  const [collectionCounts, setCollectionCounts] = useState({});
  const [collectionId, setCollectionId] = useState('users');
  const [docs, setDocs] = useState(null);
  const [docFilter, setDocFilter] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newCollectionInput, setNewCollectionInput] = useState('');
  const [newDocIdInput, setNewDocIdInput] = useState('');

  // Document IDE state
  const [upCollection, setUpCollection] = useState('users');
  const [documentId, setDocumentId] = useState('');
  const [fieldsText, setFieldsText] = useState(
    JSON.stringify({ displayName: 'Dev User', tier: 'enterprise', active: true }, null, 2)
  );
  const [selectedDocId, setSelectedDocId] = useState('');
  const [lastWriteBanner, setLastWriteBanner] = useState(null);
  const [lastRawResponse, setLastRawResponse] = useState(null);
  const [opError, setOpError] = useState(null);

  // Console tabs: GRID | JSON | RULES | HISTORY
  const [consoleTab, setConsoleTab] = useState('GRID');
  const [rowFilter, setRowFilter] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [history, setHistory] = useState([]);

  // Security Rules & 4-Actor Zero-Trust Matrix state
  const [rulesText, setRulesText] = useState('');
  const [rulesMeta, setRulesMeta] = useState(null);
  const [rulesProbePath, setRulesProbePath] = useState('users/alice_uid');
  const [ownerUid, setOwnerUid] = useState('alice_uid');
  const [attackerUid, setAttackerUid] = useState('mallory_uid');
  const [rulesMatrix, setRulesMatrix] = useState(null);

  const pushHistory = useCallback((entry) => {
    setHistory((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: new Date().toLocaleTimeString(),
        ...entry,
      },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const ensureCollectionListed = useCallback((col) => {
    const clean = String(col || '')
      .trim()
      .replace(/^\/+|\/+$/g, '');
    if (!clean) return;
    setCollections((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  }, []);

  // Load active firestore.rules once on mount (do not overwrite unsaved edits on overview/liveWatch ticks)
  const loadedRulesRef = useRef(false);
  useEffect(() => {
    if (loadedRulesRef.current) return;
    let alive = true;
    run('GET_ACTIVE_RULES', {}, { silent: true }).then((data) => {
      if (alive && data) {
        loadedRulesRef.current = true;
        setRulesText(data.rulesText || '');
        setRulesMeta(data);
      }
    });
    return () => {
      alive = false;
    };
  }, [run]);

  const listDocuments = useCallback(
    async (col, opts = {}) => {
      const target = String(col ?? collectionId)
        .trim()
        .replace(/^\/+|\/+$/g, '');
      if (!target) {
        if (!opts.silent) toast('Enter a collection ID to list documents.');
        return null;
      }
      if (!opts.silent) setOpError(null);
      const t0 = performance.now();
      const data = await run(
        'LIST_DOCUMENTS',
        { collectionId: target },
        {
          silent: Boolean(opts.silent),
          onError: (errData) => {
            if (!opts.silent) {
              setOpError(errData);
              pushHistory({
                action: 'LIST_DOCUMENTS',
                target,
                ok: false,
                error: errData?.error || 'Failed to list documents',
                durationMs: Math.round(performance.now() - t0),
              });
            }
          },
        }
      );
      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        setDocs(data);
        setCollectionId(target);
        ensureCollectionListed(target);
        setCollectionCounts((prev) => ({ ...prev, [target]: data.count ?? 0 }));
        if (!opts.preserveRaw) {
          setLastRawResponse(data);
        }
        if (!opts.silent && !opts.skipHistory) {
          pushHistory({
            action: 'LIST_DOCUMENTS',
            target,
            ok: true,
            summary: `Listed ${data.count ?? 0} document(s)`,
            durationMs,
            replay: { type: 'LIST', collectionId: target },
          });
        }
      }
      return data;
    },
    [run, collectionId, toast, ensureCollectionListed, pushHistory]
  );

  // Auto-load active collection when emulator starts
  useEffect(() => {
    if (running && collectionId.trim()) {
      listDocuments(collectionId, { silent: true });
    }
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-refresh on live watch tick
  useEffect(() => {
    if (liveWatchTick > 0 && running && collectionId.trim()) {
      listDocuments(collectionId, { silent: true, preserveRaw: true });
    }
  }, [liveWatchTick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live JSON validation state
  const jsonValidation = useMemo(() => {
    try {
      const parsed = parseJsonObject(fieldsText, 'Document fields');
      return { valid: true, fieldCount: Object.keys(parsed).length, error: null };
    } catch (err) {
      return { valid: false, fieldCount: 0, error: err.message };
    }
  }, [fieldsText]);

  const executeUpsert = useCallback(
    async (colOverride, docIdOverride, fieldsTextOverride) => {
      const targetCol = String(colOverride ?? upCollection)
        .trim()
        .replace(/^\/+|\/+$/g, '');
      const targetDocId = String(docIdOverride ?? documentId).trim();
      const rawText = fieldsTextOverride ?? fieldsText;

      if (!targetCol) {
        setOpError({ error: 'Collection ID is required to upsert a document.' });
        return;
      }

      let obj;
      try {
        obj = parseJsonObject(rawText, 'Document fields');
      } catch (e) {
        setOpError({
          error: e.message,
          hint: 'Ensure valid JSON syntax with double-quoted keys and no trailing commas.',
        });
        toast(e.message);
        return;
      }

      setOpError(null);
      const existedBefore =
        Boolean(targetDocId) &&
        docs?.collectionId === targetCol &&
        (docs?.documents || []).some((d) => d.documentId === targetDocId);

      const t0 = performance.now();
      const data = await run(
        'UPSERT_DOCUMENT',
        {
          collectionId: targetCol,
          documentId: targetDocId || undefined,
          data: obj,
        },
        {
          onError: (errData) => {
            setLastWriteBanner(null);
            setOpError(errData);
            pushHistory({
              action: 'UPSERT_DOCUMENT',
              target: `${targetCol}/${targetDocId || '<auto>'}`,
              ok: false,
              error: errData?.error || 'Upsert failed',
              durationMs: Math.round(performance.now() - t0),
              replay: {
                type: 'UPSERT',
                collectionId: targetCol,
                documentId: targetDocId,
                fieldsText: rawText,
              },
            });
          },
        }
      );

      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        const doc = data.document || {};
        const isUpdated =
          existedBefore ||
          Boolean(doc.createTime && doc.updateTime && doc.createTime !== doc.updateTime);

        setLastRawResponse(data);
        setSelectedDocId(data.documentId);
        setDocumentId(data.documentId);
        setUpCollection(targetCol);
        setCollectionId(targetCol);
        ensureCollectionListed(targetCol);

        const refreshed = await listDocuments(targetCol, {
          silent: true,
          preserveRaw: true,
        });
        const totalInCollection = refreshed?.count ?? collectionCounts[targetCol] ?? null;

        setLastWriteBanner({
          kind: isUpdated ? 'UPDATED' : 'CREATED',
          collectionId: targetCol,
          documentId: data.documentId,
          fieldCount: Object.keys(obj).length,
          totalInCollection,
          durationMs,
        });

        pushHistory({
          action: 'UPSERT_DOCUMENT',
          target: `${targetCol}/${data.documentId}`,
          ok: true,
          writeKind: isUpdated ? 'UPDATED' : 'CREATED',
          summary: isUpdated
            ? `Updated existing doc (${Object.keys(obj).length} fields)`
            : `Created new doc (${Object.keys(obj).length} fields)`,
          durationMs,
          replay: {
            type: 'UPSERT',
            collectionId: targetCol,
            documentId: data.documentId,
            fieldsText: JSON.stringify(obj, null, 2),
          },
        });

        toast(
          isUpdated
            ? `Updated existing document ${targetCol}/${data.documentId} in place (${durationMs}ms).`
            : `Created new document ${targetCol}/${data.documentId} (${durationMs}ms).`
        );
      }
    },
    [
      upCollection,
      documentId,
      fieldsText,
      docs,
      run,
      toast,
      ensureCollectionListed,
      listDocuments,
      collectionCounts,
      pushHistory,
    ]
  );

  const handleDeleteDocument = useCallback(
    async (targetCol, targetDocId) => {
      setOpError(null);
      const t0 = performance.now();
      const data = await run(
        'DELETE_DOCUMENT',
        {
          collectionId: targetCol,
          documentId: targetDocId,
        },
        {
          onError: (errData) => {
            setOpError(errData);
            pushHistory({
              action: 'DELETE_DOCUMENT',
              target: `${targetCol}/${targetDocId}`,
              ok: false,
              error: errData?.error || 'Delete failed',
              durationMs: Math.round(performance.now() - t0),
            });
          },
        }
      );
      if (data) {
        const durationMs = Math.round(performance.now() - t0);
        setLastRawResponse(data);
        if (selectedDocId === targetDocId && upCollection === targetCol) {
          setSelectedDocId('');
        }
        toast(`Deleted ${targetCol}/${targetDocId}.`);
        pushHistory({
          action: 'DELETE_DOCUMENT',
          target: `${targetCol}/${targetDocId}`,
          ok: true,
          summary: 'Deleted document',
          durationMs,
        });
        await listDocuments(targetCol, { silent: true, preserveRaw: true });
      }
    },
    [run, selectedDocId, upCollection, toast, pushHistory, listDocuments]
  );

  const handleLoadDocIntoEditor = useCallback((doc, colName) => {
    const col = colName || docs?.collectionId || collectionId;
    setUpCollection(col);
    setDocumentId(doc.documentId || '');
    setSelectedDocId(doc.documentId || '');
    setFieldsText(JSON.stringify(doc.data || {}, null, 2));
    setOpError(null);
    setLastRawResponse(doc);
  }, [docs, collectionId]);

  const handleStageNewDoc = useCallback(() => {
    const targetCol =
      newCollectionInput.trim().replace(/^\/+|\/+$/g, '') || collectionId.trim() || 'users';
    const targetDocId = newDocIdInput.trim();
    ensureCollectionListed(targetCol);
    setCollectionId(targetCol);
    setUpCollection(targetCol);
    setDocumentId(targetDocId);
    setSelectedDocId('');
    setFieldsText(JSON.stringify({ name: 'New Document', active: true }, null, 2));
    setOpError(null);
    setLastWriteBanner(null);
    setShowNewForm(false);
    setNewCollectionInput('');
    setNewDocIdInput('');
    if (running) {
      listDocuments(targetCol, { silent: true, preserveRaw: true });
    }
  }, [newCollectionInput, newDocIdInput, collectionId, ensureCollectionListed, running, listDocuments]);

  const handleSaveRules = async (restartIfRunning) => {
    setOpError(null);
    const t0 = performance.now();
    const data = await run(
      'SAVE_RULES_FILE',
      {
        rulesText,
        restartIfRunning,
      },
      {
        onError: (errData) => {
          setOpError(errData);
          pushHistory({
            action: 'SAVE_RULES_FILE',
            target: 'firestore.rules',
            ok: false,
            error: errData?.error || 'Failed to save rules',
            durationMs: Math.round(performance.now() - t0),
          });
        },
      }
    );
    if (data) {
      const durationMs = Math.round(performance.now() - t0);
      setRulesMeta(data);
      setLastRawResponse(data);
      toast(data.message || 'Saved local firestore.rules.');
      pushHistory({
        action: 'SAVE_RULES_FILE',
        target: 'firestore.rules',
        ok: true,
        summary: data.restarted ? 'Saved & hot-restarted emulator' : 'Staged firestore.rules',
        durationMs,
      });
      if (data.restarted && onRefreshOverview) onRefreshOverview();
    }
  };

  const handleClearRules = async () => {
    setOpError(null);
    const t0 = performance.now();
    const data = await run(
      'SAVE_RULES_FILE',
      { rulesText: '', restartIfRunning: running },
      { onError: (errData) => setOpError(errData) }
    );
    if (data) {
      setRulesText('');
      setRulesMeta(data);
      setLastRawResponse(data);
      toast(data.message || 'Cleared custom rules.');
      pushHistory({
        action: 'SAVE_RULES_FILE',
        target: 'firestore.rules',
        ok: true,
        summary: 'Cleared custom rules (open default)',
        durationMs: Math.round(performance.now() - t0),
      });
      if (data.restarted && onRefreshOverview) onRefreshOverview();
    }
  };

  const handleVerifyRules = async () => {
    setOpError(null);
    const t0 = performance.now();
    const data = await run(
      'VERIFY_FIRESTORE_RULES',
      {
        testPath: rulesProbePath,
        ownerUid,
        attackerUid,
      },
      {
        onError: (errData) => {
          setOpError(errData);
          pushHistory({
            action: 'VERIFY_FIRESTORE_RULES',
            target: rulesProbePath,
            ok: false,
            error: errData?.error || 'Rules verification failed',
            durationMs: Math.round(performance.now() - t0),
          });
        },
      }
    );
    if (data?.ok) {
      const durationMs = Math.round(performance.now() - t0);
      setRulesMatrix(data);
      setLastRawResponse(data);
      toast(`Zero-Trust rules evaluation complete: ${data.verdict}`);
      pushHistory({
        action: 'VERIFY_FIRESTORE_RULES',
        target: data.testPath || rulesProbePath,
        ok: true,
        summary: `4-Actor Matrix: ${data.verdict}`,
        durationMs,
        replay: { type: 'RULES_MATRIX' },
      });
    }
  };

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

  // Derived document list & inferred Data Grid columns
  const activeDocuments = useMemo(() => docs?.documents || [], [docs]);

  const filteredTreeDocs = useMemo(() => {
    const q = docFilter.trim().toLowerCase();
    if (!q) return activeDocuments;
    return activeDocuments.filter(
      (d) =>
        String(d.documentId || '').toLowerCase().includes(q) ||
        JSON.stringify(d.data || {}).toLowerCase().includes(q)
    );
  }, [activeDocuments, docFilter]);

  const inferredColumns = useMemo(() => {
    const colSet = new Set();
    for (const d of activeDocuments) {
      for (const key of Object.keys(d.data || {})) {
        colSet.add(key);
      }
    }
    return Array.from(colSet);
  }, [activeDocuments]);

  const displayedGridDocs = useMemo(() => {
    const q = rowFilter.trim().toLowerCase();
    let list = q
      ? activeDocuments.filter(
          (d) =>
            String(d.documentId || '').toLowerCase().includes(q) ||
            Object.values(d.data || {}).some((v) =>
              String(v ?? '').toLowerCase().includes(q)
            )
        )
      : activeDocuments;

    if (sortCol) {
      list = [...list].sort((a, b) => {
        const av = sortCol === '__documentId__' ? a.documentId : a.data?.[sortCol];
        const bv = sortCol === '__documentId__' ? b.documentId : b.data?.[sortCol];
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        const an = Number(av);
        const bn = Number(bv);
        const cmp =
          !Number.isNaN(an) && !Number.isNaN(bn) && typeof av !== 'boolean' && typeof bv !== 'boolean'
            ? an - bn
            : String(av).localeCompare(String(bv));
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [activeDocuments, rowFilter, sortCol, sortDir]);

  const toggleSort = (colKey) => {
    if (sortCol === colKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colKey);
      setSortDir('asc');
    }
  };

  const handleDownloadCsv = useCallback(() => {
    if (!activeDocuments.length) return;
    const csv = docsToCsv(inferredColumns, displayedGridDocs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `firestore-${(docs?.collectionId || collectionId).replace(/\//g, '_')}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Exported CSV.');
  }, [activeDocuments.length, inferredColumns, displayedGridDocs, docs, collectionId, toast]);

  const rawJsonPayload = lastRawResponse || docs;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
      {/* LEFT PANE: Live Collections & Documents Tree */}
      <div className="xl:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Database className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Collections &amp; Documents</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowNewForm((v) => !v)}
              data-feature-id="EMU_FS_NEW_DOC"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                showNewForm
                  ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Plus className="w-3 h-3" />
              New
            </button>
            <button
              type="button"
              onClick={() => listDocuments(collectionId)}
              disabled={!running || !collectionId.trim() || busy === 'LIST_DOCUMENTS'}
              data-feature-id="EMU_BTN_LIST_DOCUMENTS"
              title="List documents in active collection"
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${busy === 'LIST_DOCUMENTS' ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Collapsible + New Collection / Document Form */}
        {showNewForm && (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 space-y-2">
            <div>
              <label className={LABEL_CLS}>Collection Path</label>
              <input
                className={INPUT_CLS}
                value={newCollectionInput}
                onChange={(e) => setNewCollectionInput(e.target.value)}
                placeholder={collectionId || 'users'}
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Document ID (blank = auto)</label>
              <input
                className={INPUT_CLS}
                value={newDocIdInput}
                onChange={(e) => setNewDocIdInput(e.target.value)}
                placeholder="doc-1001"
              />
            </div>
            <button
              type="button"
              onClick={handleStageNewDoc}
              data-feature-id="EMU_FS_NEW_DOC"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Stage Collection &amp; New Doc in Editor
            </button>
          </div>
        )}

        {/* Active Collection Switcher */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Active Collection
          </div>
          <div className="flex items-center gap-1.5">
            <input
              className={INPUT_CLS}
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && running && collectionId.trim()) {
                  e.preventDefault();
                  listDocuments(collectionId);
                }
              }}
              placeholder="users (or users/uid/subcol)"
            />
            <button
              type="button"
              onClick={() => listDocuments(collectionId)}
              disabled={!running || !collectionId.trim() || busy === 'LIST_DOCUMENTS'}
              data-feature-id="EMU_BTN_LIST_DOCUMENTS"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
              List
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {collections.map((col) => {
              const isSelected = col === collectionId;
              const count = collectionCounts[col];
              return (
                <button
                  key={col}
                  type="button"
                  onClick={() => {
                    setCollectionId(col);
                    setUpCollection(col);
                    if (running) listDocuments(col);
                  }}
                  data-feature-id="EMU_FS_SELECT_COLLECTION"
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/60'
                  }`}
                >
                  <FolderOpen className="w-3 h-3 shrink-0" />
                  <span className="font-mono">{col}</span>
                  {count !== undefined && (
                    <span className="px-1.5 py-0.2 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Documents Tree */}
        <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Documents ({docs ? docs.count ?? activeDocuments.length : 0})
            </div>
            {docs?.collectionId && (
              <span className="text-[11px] font-mono text-zinc-400 truncate max-w-[140px]">
                /{docs.collectionId}
              </span>
            )}
          </div>

          {activeDocuments.length > 0 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
              <input
                value={docFilter}
                onChange={(e) => setDocFilter(e.target.value)}
                placeholder="Filter documents by ID or field..."
                className={`${INPUT_CLS} pl-7`}
              />
            </div>
          )}

          {!running ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
              Start the Firestore emulator to browse collections and documents live.
            </div>
          ) : !docs ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
              Click <strong>List</strong> above to load documents in{' '}
              <span className="font-mono">{collectionId}</span>.
            </div>
          ) : filteredTreeDocs.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500 space-y-1">
              <div>
                {activeDocuments.length === 0
                  ? `No documents in "${docs.collectionId}" yet.`
                  : 'No documents match your filter.'}
              </div>
              {activeDocuments.length === 0 && (
                <div>
                  Use the <strong>Document IDE</strong> on the right and click{' '}
                  <strong>Upsert Document</strong> to create one.
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[420px] overflow-auto pr-0.5">
              {filteredTreeDocs.map((d) => {
                const isSelected =
                  selectedDocId === d.documentId && upCollection === docs.collectionId;
                const fieldKeys = Object.keys(d.data || {});
                return (
                  <div
                    key={d.name || d.documentId}
                    className={`rounded-lg border overflow-hidden transition-colors ${
                      isSelected
                        ? 'border-amber-500 bg-amber-500/10'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => handleLoadDocIntoEditor(d, docs.collectionId)}
                        data-feature-id="EMU_FS_LOAD_DOC"
                        className="flex items-center gap-1.5 text-left min-w-0 flex-1 cursor-pointer"
                        title={`Load ${d.documentId} into JSON Document Editor`}
                      >
                        <FileText className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {d.documentId}
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                            {fieldKeys.length} field{fieldKeys.length === 1 ? '' : 's'}
                            {fieldKeys.length > 0 ? ` · ${fieldKeys.slice(0, 3).join(', ')}` : ''}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadDocIntoEditor(d, docs.collectionId)}
                          data-feature-id="EMU_FS_LOAD_DOC"
                          title={`Edit ${d.documentId}`}
                          className="p-1 rounded hover:bg-amber-500/15 text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(docs.collectionId, d.documentId)}
                          disabled={!running || busy === 'DELETE_DOCUMENT'}
                          data-feature-id="EMU_BTN_DELETE_DOCUMENT"
                          aria-label={`Delete Document ${d.documentId}`}
                          title={`Delete ${docs.collectionId}/${d.documentId}`}
                          className="p-1 rounded hover:bg-red-500/15 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANE: Document IDE & 4-Tab Console */}
      <div className="xl:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        {/* IDE Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <FileJson className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Document IDE</span>
            <Chip>
              {upCollection.trim() || 'users'}/{documentId.trim() || '<auto-id>'}
            </Chip>
            <Chip tone={jsonValidation.valid ? 'green' : 'red'}>
              {jsonValidation.valid
                ? `Valid JSON (${jsonValidation.fieldCount} fields)`
                : 'Invalid JSON'}
            </Chip>
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">Ctrl+Enter to upsert</span>
        </div>

        {/* Quick Document Templates */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
          {FIRESTORE_DOC_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                setUpCollection(tpl.collection);
                setDocumentId(tpl.docId);
                setFieldsText(JSON.stringify(tpl.data, null, 2));
                setOpError(null);
              }}
              data-feature-id="EMU_FS_TEMPLATE"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        {/* Target Collection & Document ID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className={LABEL_CLS}>Collection</label>
            <input
              className={INPUT_CLS}
              value={upCollection}
              onChange={(e) => setUpCollection(e.target.value)}
              placeholder="users"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className={LABEL_CLS}>Document ID (blank = auto)</label>
              {documentId && (
                <button
                  type="button"
                  onClick={() => {
                    setDocumentId('');
                    setSelectedDocId('');
                  }}
                  data-feature-id="EMU_FS_STAGE_NEXT_ID"
                  className="text-[11px] text-amber-600 dark:text-amber-400 hover:underline cursor-pointer mb-1"
                >
                  Clear ID (New Doc)
                </button>
              )}
            </div>
            <input
              className={INPUT_CLS}
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              placeholder="user-1001"
            />
          </div>
        </div>

        {/* JSON Document Editor */}
        <div>
          <label className={LABEL_CLS}>Document Fields (JSON object)</label>
          <textarea
            rows={6}
            className={`${INPUT_CLS} leading-relaxed`}
            value={fieldsText}
            onChange={(e) => setFieldsText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                if (running && upCollection.trim() && fieldsText.trim()) {
                  executeUpsert();
                }
              }
            }}
            placeholder='{"displayName": "Dev User", "tier": "enterprise", "active": true}'
          />
          {!jsonValidation.valid && (
            <div className="mt-1 text-[11px] text-red-600 dark:text-red-400 font-mono">
              {jsonValidation.error}
            </div>
          )}
        </div>

        {/* Primary Action Toolbar */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executeUpsert()}
              disabled={
                !running ||
                !upCollection.trim() ||
                !fieldsText.trim() ||
                !jsonValidation.valid ||
                busy === 'UPSERT_DOCUMENT'
              }
              data-feature-id="EMU_BTN_UPSERT_DOCUMENT"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'UPSERT_DOCUMENT' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Upsert Document
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  const obj = parseJsonObject(fieldsText, 'Document fields');
                  setFieldsText(JSON.stringify(obj, null, 2));
                  setOpError(null);
                } catch (e) {
                  setOpError({ error: e.message });
                }
              }}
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
                setFieldsText('{\n  \n}');
                setDocumentId('');
                setSelectedDocId('');
                setOpError(null);
              }}
              data-feature-id="EMU_DBMS_CLEAR_EDITOR"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>

          <button
            type="button"
            onClick={() => setConsoleTab('RULES')}
            data-feature-id="EMU_FS_TAB_RULES"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
            <span>{rulesMeta?.rulesPath ? 'Rules Staged' : 'Open Default Rules'}</span>
          </button>
        </div>

        {/* Honest Green (Created) vs Amber (Updated) Completion Banner */}
        {lastWriteBanner && (
          <div
            className={`rounded-lg border p-3 space-y-2 text-[11px] ${
              lastWriteBanner.kind === 'UPDATED'
                ? 'border-amber-300 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30'
                : 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-2 font-semibold ${
                  lastWriteBanner.kind === 'UPDATED'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {lastWriteBanner.kind === 'UPDATED' ? (
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {lastWriteBanner.kind === 'UPDATED'
                    ? `Updated existing doc ${lastWriteBanner.collectionId}/${lastWriteBanner.documentId} in place (${lastWriteBanner.fieldCount} fields)`
                    : `Created new doc ${lastWriteBanner.collectionId}/${lastWriteBanner.documentId} (${lastWriteBanner.fieldCount} fields)`}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-zinc-600 dark:text-zinc-400">
                {lastWriteBanner.totalInCollection !== null && (
                  <span>{lastWriteBanner.totalInCollection} total in collection</span>
                )}
                <span>{lastWriteBanner.durationMs}ms</span>
              </div>
            </div>
            {lastWriteBanner.kind === 'UPDATED' && (
              <div className="text-zinc-700 dark:text-zinc-300">
                Document ID <span className="font-mono">{lastWriteBanner.documentId}</span> already
                existed in <span className="font-mono">{lastWriteBanner.collectionId}</span>, so
                fields were overwritten in place (0 new documents added).
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setConsoleTab('GRID')}
                data-feature-id="EMU_FS_TAB_GRID"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Inspect Data Grid
              </button>
              <button
                type="button"
                onClick={() => {
                  setDocumentId('');
                  setSelectedDocId('');
                  setLastWriteBanner(null);
                }}
                data-feature-id="EMU_FS_STAGE_NEXT_ID"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                Stage New Document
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
            <div className="flex flex-wrap items-center gap-2 font-semibold text-red-700 dark:text-red-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Firestore Operation Error</span>
              {opError.httpStatus && <Chip tone="red">HTTP {opError.httpStatus}</Chip>}
              {opError.durationMs !== undefined && <Chip>{opError.durationMs}ms</Chip>}
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-red-900 dark:text-red-200 bg-white/70 dark:bg-zinc-950/60 rounded p-2 border border-red-200 dark:border-red-900/60">
              {opError.error || 'Firestore emulator request failed.'}
            </pre>
            {opError.hint && (
              <div className="text-zinc-800 dark:text-zinc-200 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded px-2.5 py-1.5">
                <span className="font-semibold text-amber-800 dark:text-amber-300">Hint: </span>
                {opError.hint}
              </div>
            )}
          </div>
        )}

        {/* 4-Tab Results & Governance Console */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {[
                {
                  id: 'GRID',
                  label: `Data Grid (${activeDocuments.length})`,
                  icon: Table2,
                  featureId: 'EMU_FS_TAB_GRID',
                },
                { id: 'JSON', label: 'JSON', icon: Code2, featureId: 'EMU_DBMS_TAB_JSON' },
                { id: 'RULES', label: 'Security Rules', icon: ShieldCheck, featureId: 'EMU_FS_TAB_RULES' },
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

            {consoleTab === 'GRID' && activeDocuments.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Chip tone="green">{docs?.collectionId || collectionId}</Chip>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(JSON.stringify(activeDocuments, null, 2), 'collection JSON')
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
              </div>
            )}
          </div>

          {/* TAB 1: DATA GRID */}
          {consoleTab === 'GRID' && (
            <div className="space-y-2">
              {activeDocuments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500 space-y-1">
                  <div>
                    0 documents in <span className="font-mono">{docs?.collectionId || collectionId}</span>.
                  </div>
                  <div>
                    Upsert a document in the editor above or switch collections on the left to inspect rows here.
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                    <span>
                      Showing <strong>{displayedGridDocs.length}</strong> of{' '}
                      <strong>{activeDocuments.length}</strong> document(s) ·{' '}
                      <strong>{inferredColumns.length}</strong> inferred column(s)
                    </span>
                    <input
                      value={rowFilter}
                      onChange={(e) => setRowFilter(e.target.value)}
                      placeholder="Filter rows..."
                      className="w-44 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2 py-0.5 text-[11px] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="overflow-auto max-h-72 rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full text-[11px] border-collapse">
                      <thead className="sticky top-0 bg-zinc-100 dark:bg-zinc-900 z-10">
                        <tr>
                          <th className="w-8 text-right px-2 py-1.5 text-zinc-400 font-mono border-b border-zinc-200 dark:border-zinc-800">
                            #
                          </th>
                          <th
                            onClick={() => toggleSort('__documentId__')}
                            className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
                          >
                            <span className="inline-flex items-center gap-1">
                              <span>documentId</span>
                              {sortCol === '__documentId__' &&
                                (sortDir === 'asc' ? (
                                  <ArrowUp className="w-3 h-3 text-amber-500" />
                                ) : (
                                  <ArrowDown className="w-3 h-3 text-amber-500" />
                                ))}
                            </span>
                          </th>
                          {inferredColumns.map((col) => (
                            <th
                              key={col}
                              onClick={() => toggleSort(col)}
                              className="text-left px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-200/70 dark:hover:bg-zinc-800/70 select-none whitespace-nowrap"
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
                          <th className="text-right px-2.5 py-1.5 text-zinc-500 border-b border-zinc-200 dark:border-zinc-800 whitespace-nowrap">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayedGridDocs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={inferredColumns.length + 3}
                              className="px-3 py-4 text-center text-zinc-500"
                            >
                              0 documents match filter &ldquo;{rowFilter}&rdquo;.
                            </td>
                          </tr>
                        ) : (
                          displayedGridDocs.map((d, idx) => (
                            <tr
                              key={d.name || d.documentId}
                              className="border-t border-zinc-200/80 dark:border-zinc-800/80 hover:bg-amber-500/5"
                            >
                              <td className="px-2 py-1.5 text-right font-mono text-zinc-400">
                                {idx + 1}
                              </td>
                              <td
                                onClick={() => handleCopy(d.documentId, 'documentId')}
                                title="Click to copy documentId"
                                className="px-2.5 py-1.5 font-mono font-semibold text-amber-700 dark:text-amber-300 cursor-pointer whitespace-nowrap"
                              >
                                {d.documentId}
                              </td>
                              {inferredColumns.map((col) => {
                                const val = d.data?.[col];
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
                                    onClick={() => handleLoadDocIntoEditor(d, docs?.collectionId)}
                                    data-feature-id="EMU_FS_LOAD_DOC"
                                    title="Load into Editor"
                                    className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteDocument(docs?.collectionId || collectionId, d.documentId)
                                    }
                                    disabled={!running || busy === 'DELETE_DOCUMENT'}
                                    data-feature-id="EMU_BTN_DELETE_DOCUMENT"
                                    title={`Delete ${d.documentId}`}
                                    className="p-1 rounded hover:bg-red-500/15 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
                <span>Raw emulator response / document JSON</span>
                <button
                  type="button"
                  disabled={!rawJsonPayload}
                  onClick={() =>
                    handleCopy(JSON.stringify(rawJsonPayload, null, 2), 'JSON payload')
                  }
                  data-feature-id="EMU_DBMS_COPY_JSON"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy JSON
                </button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                {rawJsonPayload
                  ? JSON.stringify(rawJsonPayload, null, 2)
                  : '// List or upsert a document to inspect raw JSON output'}
              </pre>
            </div>
          )}

          {/* TAB 3: SECURITY RULES & 4-ACTOR ZERO-TRUST JWT MATRIX */}
          {consoleTab === 'RULES' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Local Firestore Security Rules Binder (--rules=firestore.rules)</span>
                </div>
                {rulesMeta?.rulesPath ? (
                  <Chip tone="green">RULES STAGED</Chip>
                ) : (
                  <Chip>DEFAULT OPEN EMULATOR RULES</Chip>
                )}
              </div>

              <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] uppercase font-semibold text-zinc-500 mr-1">
                  Templates:
                </span>
                {FIRESTORE_RULES_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setRulesText(tpl.rules)}
                    data-feature-id={`EMU_BTN_FS_RULES_TPL_${tpl.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={6}
                className={`${INPUT_CLS} leading-relaxed`}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                placeholder="Paste firestore.rules here to enforce local security rules via --rules=..."
              />

              <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveRules(running)}
                  disabled={busy === 'SAVE_RULES_FILE'}
                  data-feature-id="EMU_BTN_SAVE_FS_RULES"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  {busy === 'SAVE_RULES_FILE' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  {running
                    ? 'Save & Hot-Restart Firestore with --rules'
                    : 'Stage firestore.rules for Next Start'}
                </button>
                {rulesText && (
                  <button
                    type="button"
                    onClick={handleClearRules}
                    disabled={busy === 'SAVE_RULES_FILE'}
                    data-feature-id="EMU_BTN_CLEAR_FS_RULES"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear Custom Rules
                  </button>
                )}
                {rulesMeta?.rulesPath && <Chip>{rulesMeta.rulesPath}</Chip>}
              </div>

              {/* 4-Actor Zero-Trust JWT Attacker Simulator */}
              <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>Zero-Trust JWT Attacker Simulator (Live Emulator Rules Evaluation)</span>
                  </div>
                  {rulesMatrix?.verdict && (
                    <Chip
                      tone={
                        rulesMatrix.verdict === 'ZERO_TRUST_TENANT_ISOLATED' ||
                        rulesMatrix.verdict === 'ZERO_TRUST_LOCKED_ALL_DENIED'
                          ? 'green'
                          : 'amber'
                      }
                    >
                      {rulesMatrix.verdict}
                    </Chip>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className={LABEL_CLS}>Probe Document Path</label>
                    <input
                      className={INPUT_CLS}
                      value={rulesProbePath}
                      onChange={(e) => setRulesProbePath(e.target.value)}
                      placeholder="users/alice_uid"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Authorized Owner UID (JWT)</label>
                    <input
                      className={INPUT_CLS}
                      value={ownerUid}
                      onChange={(e) => setOwnerUid(e.target.value)}
                      placeholder="alice_uid"
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLS}>Cross-Tenant Attacker UID (JWT)</label>
                    <input
                      className={INPUT_CLS}
                      value={attackerUid}
                      onChange={(e) => setAttackerUid(e.target.value)}
                      placeholder="mallory_uid"
                    />
                  </div>
                </div>

                <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleVerifyRules}
                    disabled={!running || busy === 'VERIFY_FIRESTORE_RULES'}
                    data-feature-id="EMU_BTN_VERIFY_FS_RULES"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer transition-colors"
                  >
                    {busy === 'VERIFY_FIRESTORE_RULES' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    Run 4-Actor Zero-Trust Rules Matrix
                  </button>
                  <span className="text-[11px] text-zinc-500">
                    Evaluates forged local Firebase Auth JWTs against live 127.0.0.1 Firestore rules engine
                  </span>
                </div>

                {rulesMatrix && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {(rulesMatrix.matrix || []).map((m) => {
                      const isAttacker = m.actor === 'anonymous' || m.label.includes('Attacker');
                      const goodOutcome = isAttacker ? m.denied : m.allowed;
                      return (
                        <div
                          key={m.label}
                          className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] space-y-1.5"
                        >
                          <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {m.label}
                          </div>
                          <div className="flex items-center justify-between gap-1.5">
                            <Chip tone={goodOutcome ? 'green' : 'amber'}>
                              HTTP {m.httpStatus} {m.allowed ? 'ALLOWED' : 'DENIED'}
                            </Chip>
                            <span className="text-[11px] font-mono text-zinc-500">
                              {m.latencyMs}ms
                            </span>
                          </div>
                          <div className="text-[11px] text-zinc-500 font-mono truncate">
                            {m.method} as {m.actor}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: ACTION HISTORY */}
          {consoleTab === 'HISTORY' && (
            <div className="space-y-1.5 max-h-72 overflow-auto">
              {history.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  No Firestore actions executed in this session yet.
                </div>
              ) : (
                history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2 space-y-1 text-[11px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Chip
                          tone={
                            !h.ok
                              ? 'red'
                              : h.writeKind === 'UPDATED'
                                ? 'amber'
                                : 'green'
                          }
                        >
                          {h.ok ? h.action : 'ERROR'}
                        </Chip>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          {h.target}
                        </span>
                        <span className="text-zinc-400">{h.time}</span>
                        {h.durationMs !== undefined && h.durationMs !== null && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-zinc-500">
                            <Clock className="w-3 h-3" />
                            {h.durationMs}ms
                          </span>
                        )}
                      </div>
                      {h.replay && (
                        <div className="flex items-center gap-1.5">
                          {h.replay.type === 'UPSERT' && (
                            <button
                              type="button"
                              onClick={() => {
                                setUpCollection(h.replay.collectionId);
                                setDocumentId(h.replay.documentId || '');
                                setFieldsText(h.replay.fieldsText);
                                setConsoleTab('GRID');
                              }}
                              data-feature-id="EMU_DBMS_HISTORY_LOAD"
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                            >
                              Load
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!running}
                            onClick={() => {
                              if (h.replay.type === 'UPSERT') {
                                setUpCollection(h.replay.collectionId);
                                setDocumentId(h.replay.documentId || '');
                                setFieldsText(h.replay.fieldsText);
                                executeUpsert(
                                  h.replay.collectionId,
                                  h.replay.documentId,
                                  h.replay.fieldsText
                                );
                              } else if (h.replay.type === 'LIST') {
                                listDocuments(h.replay.collectionId);
                                setConsoleTab('GRID');
                              } else if (h.replay.type === 'RULES_MATRIX') {
                                setConsoleTab('RULES');
                                handleVerifyRules();
                              }
                            }}
                            data-feature-id="EMU_DBMS_HISTORY_RERUN"
                            className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                          >
                            Re-run
                          </button>
                        </div>
                      )}
                    </div>
                    {h.summary && (
                      <div className="text-zinc-700 dark:text-zinc-300 truncate">{h.summary}</div>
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
