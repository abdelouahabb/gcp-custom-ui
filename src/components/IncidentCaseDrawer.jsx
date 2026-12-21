import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  X,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Clock,
  Copy,
  Check,
  Download,
  FileText,
  FileJson,
  Trash2,
  RefreshCw,
  Terminal,
  BookmarkPlus,
  AlertTriangle,
  CheckCircle2,
  FolderKanban,
  Save,
  Eye,
} from 'lucide-react';
import {
  StudioCard,
  SegmentedToggle,
  CollapsibleStrip,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';

const SEVERITY_OPTIONS = [
  { value: 'SEV-1', label: 'SEV-1' },
  { value: 'SEV-2', label: 'SEV-2' },
  { value: 'SEV-3', label: 'SEV-3' },
  { value: 'SEV-4', label: 'SEV-4' },
];

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'OPEN' },
  { value: 'MITIGATED', label: 'MITIGATED' },
  { value: 'RESOLVED', label: 'RESOLVED' },
];

const FILTER_STATUS_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'MITIGATED', label: 'Mitigated' },
  { value: 'RESOLVED', label: 'Resolved' },
];

const PRIVACY_MODE_OPTIONS = [
  { value: 'REDACTED', label: 'GDE Redacted', icon: ShieldCheck },
  { value: 'RAW', label: 'Raw Internal', icon: ShieldOff },
];

function getSeverityBadgeClass(severity) {
  switch (String(severity || '').toUpperCase()) {
    case 'SEV-1':
      return 'border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300';
    case 'SEV-2':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300';
    case 'SEV-3':
      return 'border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-blue-300';
    case 'SEV-4':
      return 'border-zinc-400/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300';
    default:
      return 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300';
  }
}

function getStatusBadgeClass(status) {
  switch (String(status || '').toUpperCase()) {
    case 'OPEN':
      return 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300';
    case 'MITIGATED':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300';
    case 'RESOLVED':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    default:
      return 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300';
  }
}

function formatTimestamp(iso) {
  if (!iso) return 'N/A';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
  } catch {
    return iso;
  }
}

function triggerFileDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Unified Incident Investigation Case & GDE-Redacted Snapshot Drawer.
 * Listens globally to:
 *  - `cloudpulse:open-incident-drawer`
 *  - `cloudpulse:pin-incident-evidence`
 */
export default function IncidentCaseDrawer({
  projectId = '',
  isOpen: controlledOpen,
  onClose,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? Boolean(controlledOpen) : internalOpen;

  const [cases, setCases] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSeverity, setNewSeverity] = useState('SEV-2');
  const [newSummary, setNewSummary] = useState('');

  const [summaryDraft, setSummaryDraft] = useState('');
  const [rootCauseDraft, setRootCauseDraft] = useState('');

  const [manualSource, setManualSource] = useState('SRE_WAR_ROOM');
  const [manualTitle, setManualTitle] = useState('');
  const [manualResource, setManualResource] = useState('');
  const [manualSummary, setManualSummary] = useState('');
  const [manualCommand, setManualCommand] = useState('');

  const [privacyMode, setPrivacyMode] = useState('REDACTED');
  const [snapshotPreview, setSnapshotPreview] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [toast, setToast] = useState(null);

  const casesRef = useRef(cases);
  casesRef.current = cases;
  const selectedCaseIdRef = useRef(selectedCaseId);
  selectedCaseIdRef.current = selectedCaseId;
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, tone = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, tone });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const closeDrawer = useCallback(() => {
    if (!isControlled) setInternalOpen(false);
    if (typeof onClose === 'function') onClose();
  }, [isControlled, onClose]);

  const openDrawer = useCallback(() => {
    if (!isControlled) setInternalOpen(true);
  }, [isControlled]);

  const fetchCases = useCallback(
    async ({ preferredCaseId = '', filterProject = '' } = {}) => {
      setLoading(true);
      try {
        const params = {};
        const effectiveProject = filterProject || '';
        if (effectiveProject) params.projectId = effectiveProject;
        if (statusFilter && statusFilter !== 'ALL') params.status = statusFilter;
        const res = await axios.get('/api/incident-cases', { params });
        const list = Array.isArray(res.data?.cases) ? res.data.cases : [];
        setCases(list);
        const targetId =
          preferredCaseId ||
          (list.some((c) => c.id === selectedCaseIdRef.current)
            ? selectedCaseIdRef.current
            : list[0]?.id || '');
        setSelectedCaseId(targetId);
        return list;
      } catch (err) {
        showToast(err?.response?.data?.error || err?.message || 'Failed to load incident cases.', 'error');
        return [];
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, showToast]
  );

  const activeCase = useMemo(
    () => cases.find((c) => c.id === selectedCaseId) || null,
    [cases, selectedCaseId]
  );

  // Sync draft notes when selected case changes
  useEffect(() => {
    setSummaryDraft(activeCase?.summary || '');
    setRootCauseDraft(activeCase?.rootCause || '');
    setSnapshotPreview(null);
  }, [activeCase?.id, activeCase?.summary, activeCase?.rootCause]);

  // Fetch cases when opened or filter changes
  useEffect(() => {
    if (isOpen) {
      fetchCases();
    }
  }, [isOpen, statusFilter, fetchCases]);

  // Escape key closes drawer
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeDrawer]);

  // Global window event listeners: open drawer & auto-pin evidence
  useEffect(() => {
    const handleOpenEvent = (event) => {
      const detail = event?.detail || {};
      openDrawer();
      if (detail.caseId) {
        setSelectedCaseId(detail.caseId);
      }
      fetchCases({ preferredCaseId: detail.caseId || '' });
    };

    const handlePinEvent = async (event) => {
      const detail = event?.detail || {};
      openDrawer();

      const evProjectId = String(detail.projectId || projectId || '').trim();
      const evTitle = String(detail.title || 'Pinned Diagnostic Finding').trim();
      const evStudio = String(detail.sourceStudio || 'DIAGNOSTICS').trim();
      const evSeverity = String(detail.severity || 'SEV-2').toUpperCase();

      try {
        // Load freshest cases to find active OPEN case
        const listRes = await axios.get('/api/incident-cases');
        const allCases = Array.isArray(listRes.data?.cases) ? listRes.data.cases : [];

        let targetCase =
          allCases.find((c) => c.id === selectedCaseIdRef.current && c.status === 'OPEN') ||
          allCases.find((c) => c.status === 'OPEN' && (!evProjectId || c.projectId === evProjectId)) ||
          allCases.find((c) => c.status === 'OPEN') ||
          null;

        let createdNew = false;
        if (!targetCase) {
          const validSev = ['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'].includes(evSeverity)
            ? evSeverity
            : 'SEV-2';
          const createRes = await axios.post('/api/incident-cases', {
            title: `${evStudio}: ${evTitle}`.slice(0, 180),
            severity: validSev,
            projectId: evProjectId,
            summary: String(detail.summary || '').slice(0, 500),
          });
          targetCase = createRes.data?.incidentCase;
          createdNew = true;
        }

        if (!targetCase?.id) {
          throw new Error('Could not resolve or create an open incident case.');
        }

        const pinRes = await axios.post(
          `/api/incident-cases/${encodeURIComponent(targetCase.id)}/evidence`,
          {
            sourceStudio: evStudio,
            title: evTitle,
            severity: evSeverity,
            summary: detail.summary || '',
            resource: detail.resource || '',
            command: detail.command || '',
            meta: detail.meta || {},
          }
        );

        const updatedCase = pinRes.data?.incidentCase;
        await fetchCases({ preferredCaseId: updatedCase?.id || targetCase.id });
        showToast(
          createdNew
            ? `Created new OPEN case and pinned "${evTitle}" from ${evStudio}.`
            : `Pinned "${evTitle}" from ${evStudio} into "${targetCase.title}".`,
          'success'
        );
      } catch (err) {
        showToast(
          err?.response?.data?.error || err?.message || 'Failed to pin evidence into incident case.',
          'error'
        );
      }
    };

    window.addEventListener('cloudpulse:open-incident-drawer', handleOpenEvent);
    window.addEventListener('cloudpulse:pin-incident-evidence', handlePinEvent);
    return () => {
      window.removeEventListener('cloudpulse:open-incident-drawer', handleOpenEvent);
      window.removeEventListener('cloudpulse:pin-incident-evidence', handlePinEvent);
    };
  }, [openDrawer, fetchCases, projectId, showToast]);

  // Cleanup toast timer
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleCreateCase = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      const res = await axios.post('/api/incident-cases', {
        title: newTitle.trim(),
        severity: newSeverity,
        projectId: projectId || '',
        summary: newSummary.trim(),
      });
      const created = res.data?.incidentCase;
      setNewTitle('');
      setNewSummary('');
      setNewSeverity('SEV-2');
      setShowNewForm(false);
      await fetchCases({ preferredCaseId: created?.id || '' });
      showToast(`Incident case "${created?.title || 'New Case'}" created.`, 'success');
    } catch (err) {
      showToast(err?.response?.data?.error || err?.message || 'Failed to create incident case.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePatchCase = async (patch, successMsg) => {
    if (!activeCase?.id) return;
    setSaving(true);
    try {
      const res = await axios.request({
        method: 'PATCH',
        url: `/api/incident-cases/${encodeURIComponent(activeCase.id)}`,
        data: patch,
      });
      const updated = res.data?.incidentCase;
      if (updated) {
        setCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      }
      if (successMsg) showToast(successMsg, 'success');
    } catch (err) {
      showToast(err?.response?.data?.error || err?.message || 'Failed to update incident case.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCase = async () => {
    if (!activeCase?.id) return;
    setSaving(true);
    try {
      await axios.delete(`/api/incident-cases/${encodeURIComponent(activeCase.id)}`);
      const remaining = cases.filter((c) => c.id !== activeCase.id);
      setCases(remaining);
      setSelectedCaseId(remaining[0]?.id || '');
      setSnapshotPreview(null);
      showToast(`Deleted incident case "${activeCase.title}".`, 'success');
    } catch (err) {
      if (err?.__cancelledByUser || err?.cancelledByGatekeeper || err?.response?.status === 499) return;
      showToast(err?.response?.data?.error || err?.message || 'Failed to delete incident case.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePinManualEvidence = async (e) => {
    e.preventDefault();
    if (!activeCase?.id || (!manualTitle.trim() && !manualSummary.trim())) return;
    setSaving(true);
    try {
      const res = await axios.post(
        `/api/incident-cases/${encodeURIComponent(activeCase.id)}/evidence`,
        {
          sourceStudio: manualSource.trim() || 'SRE_WAR_ROOM',
          title: manualTitle.trim() || manualSummary.trim().slice(0, 80),
          severity: activeCase.severity,
          resource: manualResource.trim(),
          summary: manualSummary.trim(),
          command: manualCommand.trim(),
        }
      );
      const updated = res.data?.incidentCase;
      if (updated) {
        setCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      }
      setManualTitle('');
      setManualResource('');
      setManualSummary('');
      setManualCommand('');
      showToast('Manual finding pinned to chronological timeline.', 'success');
    } catch (err) {
      showToast(err?.response?.data?.error || err?.message || 'Failed to pin evidence.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async ({ format = 'markdown', action = 'copy' }) => {
    if (!activeCase?.id) return;
    const redact = privacyMode === 'REDACTED';
    setExporting(true);
    try {
      const res = await axios.post(
        `/api/incident-cases/${encodeURIComponent(activeCase.id)}/export`,
        { format, redact }
      );
      const { filename, content } = res.data || {};
      if (!content) throw new Error('Empty snapshot returned from server.');
      setSnapshotPreview({ format, redacted: redact, filename, content });

      if (action === 'copy') {
        await navigator.clipboard.writeText(content);
        setCopiedId('snapshot');
        setTimeout(() => setCopiedId(''), 2000);
        showToast(
          redact
            ? 'Copied GDE-redacted Markdown snapshot to clipboard.'
            : 'Copied raw internal Markdown snapshot to clipboard.',
          'success'
        );
      } else if (action === 'download') {
        const mime = format === 'json' ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8';
        triggerFileDownload(filename || `incident.${format === 'json' ? 'json' : 'md'}`, content, mime);
        showToast(`Downloaded ${filename}.`, 'success');
      }
    } catch (err) {
      showToast(err?.response?.data?.error || err?.message || 'Snapshot export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyCommand = async (id, commandText) => {
    try {
      await navigator.clipboard.writeText(commandText);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      showToast('Clipboard copy failed.', 'error');
    }
  };

  if (!isOpen) return null;

  const redactEnabled = privacyMode === 'REDACTED';
  const notesDirty =
    activeCase &&
    (summaryDraft !== (activeCase.summary || '') || rootCauseDraft !== (activeCase.rootCause || ''));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Unified Incident Investigation Case Timeline"
        className="relative flex flex-col w-full max-w-2xl h-full bg-[#f4f6f9] dark:bg-[#090b10] border-l border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden"
      >
        {/* Top Drawer Header */}
        <header className="flex items-center justify-between gap-3 px-5 py-4 bg-white dark:bg-[#10141d] border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 truncate">
                  Incident Investigation Timeline
                </h2>
                <span className="inline-flex items-center px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-[11px] font-semibold font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                  {cases.length} case{cases.length === 1 ? '' : 's'}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 truncate">
                Pin live findings across studios and export GDE-redacted postmortem snapshots.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SecondaryButton
              size="sm"
              icon={RefreshCw}
              loading={loading}
              onClick={() => fetchCases()}
              title="Refresh incident cases"
            >
              Refresh
            </SecondaryButton>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close Incident Investigation Drawer"
              className="p-2 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Inline Toast Notification */}
        {toast && (
          <div
            role="status"
            className={`mx-5 mt-3 px-3.5 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 shrink-0 ${
              toast.tone === 'error'
                ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {toast.tone === 'error' ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="text-current opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Workspace Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Case Selector & New Incident Controls */}
          <StudioCard
            title="Investigation Case Selector"
            icon={FolderKanban}
            padding="sm"
            actions={
              <SecondaryButton
                size="sm"
                icon={Plus}
                active={showNewForm}
                onClick={() => setShowNewForm((v) => !v)}
              >
                New Incident
              </SecondaryButton>
            }
          >
            <div className="space-y-3">
              <SegmentedToggle
                size="sm"
                ariaLabel="Filter cases by status"
                options={FILTER_STATUS_OPTIONS}
                value={statusFilter}
                onChange={setStatusFilter}
                hint={projectId ? `Active project: ${projectId}` : 'All projects'}
              />

              {cases.length > 0 ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="incident-case-selector"
                    className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                  >
                    Active Case
                  </label>
                  <select
                    id="incident-case-selector"
                    value={selectedCaseId}
                    onChange={(e) => setSelectedCaseId(e.target.value)}
                    className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                  >
                    {cases.map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.severity}] [{c.status}] {c.title} ({Array.isArray(c.evidence) ? c.evidence.length : 0} pinned)
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#151a25] p-4 text-center space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    No incident cases match this filter yet.
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Click &quot;New Incident&quot; above or pin any live finding from Diagnostics, X-Ray, or Cloud Logs.
                  </p>
                </div>
              )}

              {showNewForm && (
                <form
                  onSubmit={handleCreateCase}
                  className="rounded-md border border-amber-500/35 bg-amber-500/5 p-3.5 space-y-3"
                >
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Create New Incident Case
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="new-incident-title"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Incident Title
                    </label>
                    <input
                      id="new-incident-title"
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g., Cloud Run checkout-api 403 IAM permission outage"
                      className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Severity
                    </span>
                    <SegmentedToggle
                      size="sm"
                      ariaLabel="New incident severity"
                      options={SEVERITY_OPTIONS}
                      value={newSeverity}
                      onChange={setNewSeverity}
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="new-incident-summary"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Initial Summary (optional)
                    </label>
                    <textarea
                      id="new-incident-summary"
                      rows={2}
                      value={newSummary}
                      onChange={(e) => setNewSummary(e.target.value)}
                      placeholder="Brief scope, customer impact, or triggering alert..."
                      className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <SecondaryButton size="sm" onClick={() => setShowNewForm(false)}>
                      Cancel
                    </SecondaryButton>
                    <PrimaryButton
                      type="submit"
                      size="sm"
                      icon={Plus}
                      loading={saving}
                      disabled={!newTitle.trim()}
                    >
                      Create Case
                    </PrimaryButton>
                  </div>
                </form>
              )}
            </div>
          </StudioCard>

          {/* Active Case Workspace */}
          {activeCase && (
            <>
              {/* Case Metadata & Status Pills */}
              <StudioCard
                title={activeCase.title}
                subtitle={`Case ID: ${activeCase.id} · Updated ${formatTimestamp(activeCase.updatedAt)}`}
                padding="sm"
                actions={
                  <button
                    type="button"
                    onClick={handleDeleteCase}
                    disabled={saving}
                    title="Delete incident case"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/20 text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                }
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${getSeverityBadgeClass(
                      activeCase.severity
                    )}`}
                  >
                    {activeCase.severity}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${getStatusBadgeClass(
                      activeCase.status
                    )}`}
                  >
                    {activeCase.status}
                  </span>
                  {activeCase.projectId && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
                      {activeCase.projectId}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Incident Status
                  </span>
                  <SegmentedToggle
                    size="sm"
                    ariaLabel="Update incident status"
                    options={STATUS_OPTIONS}
                    value={activeCase.status}
                    onChange={(nextStatus) =>
                      handlePatchCase({ status: nextStatus }, `Status updated to ${nextStatus}.`)
                    }
                  />
                </div>

                {/* Root Cause & Summary Notes */}
                <div className="grid grid-cols-1 gap-3 pt-1">
                  <div className="space-y-1">
                    <label
                      htmlFor="incident-summary-input"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Executive Summary
                    </label>
                    <textarea
                      id="incident-summary-input"
                      rows={2}
                      value={summaryDraft}
                      onChange={(e) => setSummaryDraft(e.target.value)}
                      placeholder="Summarize blast radius, affected services, and mitigation status..."
                      className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="incident-rootcause-input"
                      className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                    >
                      Root Cause Notes
                    </label>
                    <textarea
                      id="incident-rootcause-input"
                      rows={2}
                      value={rootCauseDraft}
                      onChange={(e) => setRootCauseDraft(e.target.value)}
                      placeholder="Document confirmed root cause (e.g., missing roles/bigquery.jobUser on runtime SA)..."
                      className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="flex items-center justify-end">
                    <SecondaryButton
                      size="sm"
                      icon={Save}
                      loading={saving}
                      disabled={!notesDirty}
                      onClick={() =>
                        handlePatchCase(
                          { summary: summaryDraft, rootCause: rootCauseDraft },
                          'Saved executive summary and root cause notes.'
                        )
                      }
                    >
                      Save Notes
                    </SecondaryButton>
                  </div>
                </div>
              </StudioCard>

              {/* Chronological Evidence Timeline */}
              <StudioCard
                title="Chronological Evidence Timeline"
                icon={Clock}
                badge={`${Array.isArray(activeCase.evidence) ? activeCase.evidence.length : 0} pinned`}
                padding="sm"
              >
                {Array.isArray(activeCase.evidence) && activeCase.evidence.length > 0 ? (
                  <ol className="relative border-l border-zinc-200 dark:border-zinc-800 ml-2 pl-4 space-y-4">
                    {activeCase.evidence.map((ev) => (
                      <li key={ev.id} className="relative">
                        <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-4 ring-white dark:ring-[#10141d]" />
                        <div className="rounded-md border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] p-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                                {ev.sourceStudio || 'DIAGNOSTICS'}
                              </span>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${getSeverityBadgeClass(
                                  ev.severity
                                )}`}
                              >
                                {ev.severity || 'INFO'}
                              </span>
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                              {formatTimestamp(ev.timestamp)}
                            </span>
                          </div>

                          <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                            {ev.title}
                          </div>

                          {ev.resource && (
                            <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400 break-all">
                              Resource: {ev.resource}
                            </div>
                          )}

                          {ev.summary && (
                            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                              {ev.summary}
                            </p>
                          )}

                          {ev.command && (
                            <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#07090d] p-2.5 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                                  <Terminal className="w-3.5 h-3.5" />
                                  Remediation / Verification Command
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCommand(ev.id, ev.command)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50 cursor-pointer"
                                >
                                  {copiedId === ev.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <pre className="text-xs font-mono text-zinc-800 dark:text-zinc-200 overflow-x-auto whitespace-pre-wrap break-all">
                                {ev.command}
                              </pre>
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-[#151a25] p-4 text-xs text-zinc-600 dark:text-zinc-400">
                    No findings pinned to this case yet. Pin live diagnostics from any studio or add a manual note below.
                  </div>
                )}

                <CollapsibleStrip
                  label="Pin Manual Finding or Note"
                  icon={BookmarkPlus}
                  defaultOpen={false}
                  summary="Add custom timeline observation or CLI command"
                >
                  <form onSubmit={handlePinManualEvidence} className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="manual-ev-studio"
                          className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                        >
                          Source Studio
                        </label>
                        <input
                          id="manual-ev-studio"
                          type="text"
                          value={manualSource}
                          onChange={(e) => setManualSource(e.target.value)}
                          placeholder="IAM_DEBUGGER, CLOUD_LOGS, VPC_REACHABILITY..."
                          className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="manual-ev-resource"
                          className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                        >
                          Resource (optional)
                        </label>
                        <input
                          id="manual-ev-resource"
                          type="text"
                          value={manualResource}
                          onChange={(e) => setManualResource(e.target.value)}
                          placeholder="e.g., run.googleapis.com/services/checkout-api"
                          className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="manual-ev-title"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Finding Title
                      </label>
                      <input
                        id="manual-ev-title"
                        type="text"
                        required
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        placeholder="e.g., Confirmed 403 PERMISSION_DENIED on bigquery.jobs.create"
                        className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="manual-ev-summary"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        Details
                      </label>
                      <textarea
                        id="manual-ev-summary"
                        rows={2}
                        value={manualSummary}
                        onChange={(e) => setManualSummary(e.target.value)}
                        placeholder="Observed behavior, latency, error snippet..."
                        className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="manual-ev-cmd"
                        className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                      >
                        CLI Command (optional)
                      </label>
                      <input
                        id="manual-ev-cmd"
                        type="text"
                        value={manualCommand}
                        onChange={(e) => setManualCommand(e.target.value)}
                        placeholder="gcloud projects add-iam-policy-binding ..."
                        className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div className="flex justify-end">
                      <PrimaryButton
                        type="submit"
                        size="sm"
                        icon={BookmarkPlus}
                        loading={saving}
                        disabled={!manualTitle.trim() && !manualSummary.trim()}
                      >
                        Pin to Timeline
                      </PrimaryButton>
                    </div>
                  </form>
                </CollapsibleStrip>
              </StudioCard>

              {/* GDE-Redacted Export Panel */}
              <StudioCard
                title="Shareable Postmortem Snapshot"
                subtitle="Export for Slack, PagerDuty, or postmortem docs. GDE Privacy Shield masks project IDs, emails, external IPs, and tokens while keeping root causes and CLI fixes intact."
                icon={redactEnabled ? ShieldCheck : ShieldOff}
                padding="sm"
              >
                <SegmentedToggle
                  size="sm"
                  ariaLabel="Snapshot privacy mode"
                  options={PRIVACY_MODE_OPTIONS}
                  value={privacyMode}
                  onChange={(mode) => {
                    setPrivacyMode(mode);
                    setSnapshotPreview(null);
                  }}
                  hint={redactEnabled ? 'Safe for external sharing' : 'Includes project IDs & emails'}
                />

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <PrimaryButton
                    size="sm"
                    icon={copiedId === 'snapshot' ? Check : Copy}
                    loading={exporting}
                    onClick={() => handleExport({ format: 'markdown', action: 'copy' })}
                  >
                    {redactEnabled ? 'Copy Redacted Markdown' : 'Copy Raw Markdown'}
                  </PrimaryButton>
                  <SecondaryButton
                    size="sm"
                    icon={FileText}
                    loading={exporting}
                    onClick={() => handleExport({ format: 'markdown', action: 'download' })}
                  >
                    Download .md
                  </SecondaryButton>
                  <SecondaryButton
                    size="sm"
                    icon={FileJson}
                    loading={exporting}
                    onClick={() => handleExport({ format: 'json', action: 'download' })}
                  >
                    Download .json
                  </SecondaryButton>
                  <SecondaryButton
                    size="sm"
                    icon={Eye}
                    loading={exporting}
                    onClick={() => handleExport({ format: 'markdown', action: 'preview' })}
                  >
                    Preview
                  </SecondaryButton>
                </div>

                {snapshotPreview && (
                  <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#07090d] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-semibold text-zinc-600 dark:text-zinc-400">
                        {snapshotPreview.filename} ({snapshotPreview.redacted ? 'GDE Redacted' : 'Raw'})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          triggerFileDownload(
                            snapshotPreview.filename,
                            snapshotPreview.content,
                            snapshotPreview.format === 'json'
                              ? 'application/json;charset=utf-8'
                              : 'text/markdown;charset=utf-8'
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
                    </div>
                    <pre className="max-h-56 overflow-auto text-xs font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words">
                      {snapshotPreview.content}
                    </pre>
                  </div>
                )}
              </StudioCard>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
