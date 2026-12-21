import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  Inbox,
  Play,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Terminal,
  Copy,
  Download,
  Key,
  Activity,
  AlertTriangle,
  Clock,
  FileCode2,
  Search,
  Eye,
  Radio,
  Zap,
  Layers,
  RotateCcw,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';
import {
  StudioShell,
  StudioHeader,
  StudioCard,
  SegmentedToggle,
  CollapsibleStrip,
  KpiStrip,
  KpiTile,
  ActionFooter,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';

function downloadText(filename, text) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function formatAgeSeconds(sec) {
  const n = Number(sec || 0);
  if (!Number.isFinite(n) || n <= 0) return '0s';
  if (n < 60) return `${Math.round(n)}s`;
  const mins = Math.floor(n / 60);
  const remSec = Math.round(n % 60);
  if (mins < 60) return `${mins}m ${remSec}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export default function PubSubDlqWorkbenchStudio({
  projectId,
  onSelectTab,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [topics, setTopics] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [eventarcTriggers, setEventarcTriggers] = useState([]);
  const [pubsubNote, setPubsubNote] = useState(null);
  const [eventarcNote, setEventarcNote] = useState(null);
  const [loadingTopology, setLoadingTopology] = useState(false);

  const [subFilter, setSubFilter] = useState('ALL'); // ALL | DLQ | PUSH
  const [selectedSubName, setSelectedSubName] = useState('');
  const [manualSubName, setManualSubName] = useState('');

  const [analysisEngine, setAnalysisEngine] = useState('DETERMINISTIC'); // DETERMINISTIC | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [fixTab, setFixTab] = useState('GCLOUD'); // GCLOUD | SEEK | TERRAFORM
  const [logSearch, setLogSearch] = useState('');

  // Non-Destructive DLQ Message Peek state
  const [peekSubName, setPeekSubName] = useState('');
  const [peekBusy, setPeekBusy] = useState(false);
  const [peekResult, setPeekResult] = useState(null);

  const activeProjectRef = useRef(projectId);
  const topologyAbortRef = useRef(null);
  const diagnoseAbortRef = useRef(null);
  const peekAbortRef = useRef(null);

  const isAbortError = (err) =>
    axios.isCancel?.(err) || err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError' || err?.name === 'AbortError';

  const loadTopology = useCallback(async () => {
    if (!projectId) return;
    const reqProject = projectId;
    topologyAbortRef.current?.abort();
    const controller = new AbortController();
    topologyAbortRef.current = controller;

    setLoadingTopology(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(reqProject)}/pubsub-dlq/topology`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      const subList = Array.isArray(data?.subscriptions) ? data.subscriptions : [];
      const topicList = Array.isArray(data?.topics) ? data.topics : [];
      const triggerList = Array.isArray(data?.eventarcTriggers)
        ? data.eventarcTriggers
        : [];
      setTopics(topicList);
      setSubscriptions(subList);
      setEventarcTriggers(triggerList);
      setPubsubNote(data?.pubsubNote || null);
      setEventarcNote(data?.eventarcNote || null);

      if (subList.length > 0) {
        const preferred =
          subList.find((s) => s.hasDeadLetterPolicy) || subList[0];
        setSelectedSubName(preferred.shortName);
        const defaultPull =
          subList.find((s) => s.isDlqInspectorSub && s.deliveryType === 'PULL') ||
          subList.find((s) => s.deliveryType === 'PULL') ||
          subList[0];
        setPeekSubName(defaultPull.shortName);
      } else {
        setSelectedSubName('');
        setPeekSubName('');
      }
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || activeProjectRef.current !== reqProject) {
        return;
      }
      setTopics([]);
      setSubscriptions([]);
      setEventarcTriggers([]);
      setPubsubNote(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to fetch live Pub/Sub & Eventarc topology.'
      );
    } finally {
      if (activeProjectRef.current === reqProject && topologyAbortRef.current === controller) {
        setLoadingTopology(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    activeProjectRef.current = projectId;
    topologyAbortRef.current?.abort();
    diagnoseAbortRef.current?.abort();
    peekAbortRef.current?.abort();
    setResult(null);
    setPeekResult(null);
    setBusy(false);
    setPeekBusy(false);
    setSelectedSubName('');
    setManualSubName('');
    setPeekSubName('');
    loadTopology();
    return () => {
      topologyAbortRef.current?.abort();
      diagnoseAbortRef.current?.abort();
      peekAbortRef.current?.abort();
    };
  }, [projectId, loadTopology]);

  const dlqCount = useMemo(
    () => subscriptions.filter((s) => s.hasDeadLetterPolicy).length,
    [subscriptions]
  );

  const pushCount = useMemo(
    () => subscriptions.filter((s) => s.deliveryType === 'PUSH').length,
    [subscriptions]
  );

  const pullSubscriptions = useMemo(
    () => subscriptions.filter((s) => s.deliveryType === 'PULL'),
    [subscriptions]
  );

  const visibleSubscriptions = useMemo(() => {
    if (subFilter === 'DLQ') {
      return subscriptions.filter((s) => s.hasDeadLetterPolicy);
    }
    if (subFilter === 'PUSH') {
      return subscriptions.filter((s) => s.deliveryType === 'PUSH');
    }
    return subscriptions;
  }, [subscriptions, subFilter]);

  const effectiveSubName = manualSubName.trim() || selectedSubName;

  const selectedSubRecord = useMemo(
    () => subscriptions.find((s) => s.shortName === effectiveSubName) || null,
    [subscriptions, effectiveSubName]
  );

  const runDiagnosis = async () => {
    if (!projectId || !effectiveSubName) return;
    const reqProject = projectId;
    diagnoseAbortRef.current?.abort();
    const controller = new AbortController();
    diagnoseAbortRef.current = controller;

    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(reqProject)}/pubsub-dlq/diagnose`,
        {
          subscriptionName: effectiveSubName,
          subscriptionObj: selectedSubRecord?.rawSubscription || undefined,
          engine: analysisEngine,
          aiModel,
          preferredProvider,
        },
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      setResult(data);
      setFixTab('GCLOUD');

      // If this subscription has a DLQ topic and we have a Pull inspector sub on it, preselect it for peek
      const dlqTopicFull = data?.subscriptionSummary?.deadLetterTopic;
      if (dlqTopicFull) {
        const dlqInspector = subscriptions.find(
          (s) => s.topic === dlqTopicFull && s.deliveryType === 'PULL'
        );
        if (dlqInspector) {
          setPeekSubName(dlqInspector.shortName);
        }
      } else if (selectedSubRecord?.deliveryType === 'PULL') {
        setPeekSubName(selectedSubRecord.shortName);
      }

      if (typeof onShowToast === 'function') {
        onShowToast(
          `Pub/Sub DLQ Diagnosis complete: ${data?.rootCauseCode || 'DONE'} (${effectiveSubName})`
        );
      }
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || activeProjectRef.current !== reqProject) {
        return;
      }
      if (typeof onShowError === 'function') {
        onShowError(
          err?.response?.data?.error ||
            err?.message ||
            'Pub/Sub DLQ diagnosis failed.'
        );
      }
    } finally {
      if (activeProjectRef.current === reqProject && diagnoseAbortRef.current === controller) {
        setBusy(false);
      }
    }
  };

  const runNonDestructivePeek = async () => {
    const targetSub = peekSubName || effectiveSubName;
    if (!projectId || !targetSub) return;
    const reqProject = projectId;
    peekAbortRef.current?.abort();
    const controller = new AbortController();
    peekAbortRef.current = controller;

    setPeekBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(reqProject)}/pubsub-dlq/peek`,
        {
          subscriptionName: targetSub,
          maxMessages: 5,
        },
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      setPeekResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Non-destructive peek returned ${data?.messageCount || 0} message(s) from ${targetSub} (not acknowledged)`
        );
      }
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted || activeProjectRef.current !== reqProject) {
        return;
      }
      if (typeof onShowError === 'function') {
        onShowError(
          err?.response?.data?.error ||
            err?.message ||
            'Non-destructive DLQ peek failed.'
        );
      }
    } finally {
      if (activeProjectRef.current === reqProject && peekAbortRef.current === controller) {
        setPeekBusy(false);
      }
    }
  };

  const handleHandoff = (handoff) => {
    if (!handoff) return;
    if (handoff.studio === 'SOVEREIGN_STUDIO') {
      try {
        sessionStorage.setItem(
          'cloudpulse_iam_debugger_handoff',
          JSON.stringify({ id: `${Date.now()}-pubsub-dlq`, ...handoff })
        );
      } catch {
        // ignore storage restrictions
      }
      onSelectTab?.('SOVEREIGN_STUDIO', handoff.subTab || 'IAM_DEBUGGER', null, {
        skipConfirm: true,
      });
      return;
    }
    if (handoff.studio === 'CLOUD_RUN') {
      try {
        sessionStorage.setItem(
          'cloudpulse_cloudrun_autopsy_handoff',
          JSON.stringify({ id: `${Date.now()}-pubsub-dlq`, ...handoff })
        );
      } catch {
        // ignore storage restrictions
      }
      onSelectTab?.('CLOUD_RUN', handoff.subTab || 'CRASH_AUTOPSY', null, {
        skipConfirm: true,
      });
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') {
      onShowToast(`Copied ${label} to clipboard`);
    }
  };

  const exportDossier = () => {
    if (!result) return;
    const s = result.subscriptionSummary || {};
    const v = result.vitals || {};
    const lines = [
      '# CloudPulse Pub/Sub & Eventarc Live DLQ Diagnosis',
      '',
      `- **Project**: \`${projectId}\``,
      `- **Subscription**: \`${s.shortName}\` (${s.deliveryType})`,
      `- **Topic**: \`${s.shortTopic}\``,
      `- **Dead-Letter Topic**: \`${s.shortDeadLetterTopic || 'NONE'}\``,
      `- **Root Cause**: **${result.rootCauseCode}** (${result.severity})`,
      `- **Undelivered Backlog**: ${v.numUndeliveredMessages ?? 0}`,
      `- **Oldest Unacked Age**: ${v.oldestUnackedMessageAgeSec ?? 0}s`,
      `- **Dead-Letter Count**: ${v.deadLetterMessageCount ?? 0}`,
      `- **Ack Deadline**: ${v.ackDeadlineSeconds ?? 10}s`,
      '',
      '## Diagnosis',
      result.summary || '',
      '',
      '## Evidence',
      '```',
      result.evidenceSnippet || '',
      '```',
      '',
      '## Remediation CLI',
      '```bash',
      result.remediationCli || '',
      '```',
      '',
      '## Seek / Replay CLI',
      '```bash',
      result.seekReplayCli || '',
      '```',
      '',
      '## Terraform HCL',
      '```hcl',
      result.terraformHcl || '',
      '```',
    ];
    downloadText(`cloudpulse-pubsub-dlq-${s.shortName || projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') {
      onShowToast('Exported Pub/Sub DLQ Dossier (.md)');
    }
  };

  const filteredLogs = useMemo(() => {
    const list = Array.isArray(result?.errorLogs) ? result.errorLogs : [];
    const q = logSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (l) =>
        String(l.message || '').toLowerCase().includes(q) ||
        String(l.severity || '').toLowerCase().includes(q)
    );
  }, [result, logSearch]);

  const activeFixContent = useMemo(() => {
    if (!result) return '';
    if (fixTab === 'SEEK') return result.seekReplayCli || '';
    if (fixTab === 'TERRAFORM') return result.terraformHcl || '';
    return result.remediationCli || '';
  }, [result, fixTab]);

  return (
    <StudioShell>
      <StudioHeader
        icon={Inbox}
        title="Pub/Sub & Eventarc Live DLQ Workbench"
        badge="Live Diagnostic #8"
        subtitle="Diagnoses dead-letter IAM gaps, Push/Cloud Run 4xx-5xx storms, unacked backlog & ack expiry, and Eventarc trigger failures — with non-destructive DLQ payload peek."
        guideTitle="Live Pub/Sub & Eventarc messaging diagnostics without message loss."
        guide={
          <p>
            Queries live subscriptions from <code className="font-mono">pubsub.googleapis.com</code>,
            triggers from <code className="font-mono">eventarc.googleapis.com</code>, real-time backlog &amp;
            dead-letter metrics from <code className="font-mono">monitoring.googleapis.com</code>, and
            delivery errors from <code className="font-mono">logging.googleapis.com</code>. Non-Destructive
            DLQ Peek pulls up to 5 messages and <strong>never</strong> calls <code className="font-mono">acknowledge()</code>.
          </p>
        }
        actions={
          <>
            <SecondaryButton
              icon={RefreshCw}
              loading={loadingTopology}
              onClick={loadTopology}
            >
              Refresh Topology ({subscriptions.length})
            </SecondaryButton>
            {result && (
              <SecondaryButton icon={Download} onClick={exportDossier}>
                Dossier .md
              </SecondaryButton>
            )}
          </>
        }
      />

      {/* Engine Switcher */}
      <div className="space-y-2.5">
        <SegmentedToggle
          ariaLabel="Analysis Engine"
          value={analysisEngine}
          onChange={setAnalysisEngine}
          options={[
            { value: 'DETERMINISTIC', label: 'Deterministic ($0.00)', icon: Inbox },
            { value: 'GEMINI_4', label: 'Gemini 4 LLM', icon: Sparkles },
          ]}
          hint={
            analysisEngine === 'GEMINI_4'
              ? 'Deterministic Pub/Sub + Eventarc diagnosis + Gemini 4 SRE remediation plan'
              : 'Instant live Pub/Sub API + Monitoring v3 + Cloud Logging diagnosis ($0.00)'
          }
        />

        {analysisEngine === 'GEMINI_4' && (
          <ZeroSniffingWebCryptoEnclaveBar
            projectId={projectId}
            compact
            selectedModel={aiModel}
            onChangeModel={setAiModel}
            preferredProvider={preferredProvider}
            onChangePreferredProvider={setPreferredProvider}
            onShowToast={onShowToast}
          />
        )}
      </div>

      {/* Live Subscription & Eventarc Selector */}
      <StudioCard
        icon={Radio}
        title="Select Live Pub/Sub Subscription or Eventarc Trigger"
        subtitle={`Inspecting live messaging topology in ${projectId}`}
        actions={
          <SegmentedToggle
            size="sm"
            ariaLabel="Subscription filter"
            value={subFilter}
            onChange={(next) => {
              setSubFilter(next);
              const pool =
                next === 'DLQ'
                  ? subscriptions.filter((s) => s.hasDeadLetterPolicy)
                  : next === 'PUSH'
                    ? subscriptions.filter((s) => s.deliveryType === 'PUSH')
                    : subscriptions;
              if (pool.length > 0 && !pool.some((s) => s.shortName === selectedSubName)) {
                setSelectedSubName(pool[0].shortName);
              }
            }}
            options={[
              { value: 'ALL', label: 'All Subs', badge: subscriptions.length },
              { value: 'DLQ', label: 'With DLQ', badge: dlqCount },
              { value: 'PUSH', label: 'Push Only', badge: pushCount },
            ]}
          />
        }
      >
        {(pubsubNote || eventarcNote) && (
          <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
            {pubsubNote && (
              <div>
                <strong>Pub/Sub API:</strong> {pubsubNote}
              </div>
            )}
            {eventarcNote && (
              <div>
                <strong>Eventarc API:</strong> {eventarcNote}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-8 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Live Subscriptions ({visibleSubscriptions.length} matching)
            </label>
            <select
              value={selectedSubName}
              onChange={(e) => {
                setSelectedSubName(e.target.value);
                setManualSubName('');
              }}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            >
              {visibleSubscriptions.length === 0 && (
                <option value="">
                  No matching Pub/Sub subscriptions found in {projectId}
                </option>
              )}
              {visibleSubscriptions.map((s) => (
                <option key={s.name} value={s.shortName}>
                  [{s.deliveryType}] {s.shortName} · topic: {s.shortTopic} · ack:{' '}
                  {s.ackDeadlineSeconds}s
                  {s.hasDeadLetterPolicy
                    ? ` · DLQ: ${s.shortDeadLetterTopic}`
                    : ' · NO DLQ'}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Or Enter Subscription Name
            </label>
            <input
              value={manualSubName}
              onChange={(e) => setManualSubName(e.target.value)}
              placeholder="e.g. orders-events-sub"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>

        {/* Selected Subscription Quick Badges */}
        {selectedSubRecord && (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`px-2 py-0.5 rounded border font-semibold ${
                selectedSubRecord.deliveryType === 'PUSH'
                  ? 'border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {selectedSubRecord.deliveryType}
            </span>
            <span
              className={`px-2 py-0.5 rounded border font-semibold ${
                selectedSubRecord.hasDeadLetterPolicy
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300'
              }`}
            >
              {selectedSubRecord.hasDeadLetterPolicy
                ? `DLQ: ${selectedSubRecord.shortDeadLetterTopic} (max ${selectedSubRecord.maxDeliveryAttempts})`
                : 'No Dead-Letter Policy'}
            </span>
            <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-mono text-zinc-700 dark:text-zinc-300">
              Ack: {selectedSubRecord.ackDeadlineSeconds}s
            </span>
            {selectedSubRecord.pushEndpoint && (
              <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-mono text-zinc-600 dark:text-zinc-400 truncate max-w-md">
                {selectedSubRecord.pushEndpoint}
              </span>
            )}
          </div>
        )}

        {/* Collapsible Live Eventarc Triggers Strip */}
        <CollapsibleStrip
          icon={Zap}
          label="Live Eventarc Triggers & Pub/Sub Topics"
          count={eventarcTriggers.length}
          summary={
            eventarcTriggers.length > 0
              ? `${eventarcTriggers.length} trigger(s) · ${topics.length} topic(s)`
              : `${topics.length} topic(s) discovered`
          }
          defaultOpen={false}
        >
          {eventarcTriggers.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No Eventarc triggers found in {projectId}. ({topics.length} Pub/Sub topic(s) discovered.)
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {eventarcTriggers.map((tr) => (
                <div
                  key={tr.name}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#10141d] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono text-zinc-900 dark:text-zinc-100 truncate">
                      {tr.shortName}
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                      {tr.destinationType}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
                    {tr.location} → {tr.destinationTarget}
                  </div>
                  {tr.shortTransportSubscription && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSubName(tr.shortTransportSubscription);
                        setManualSubName('');
                      }}
                      className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      Select transport sub: {tr.shortTransportSubscription}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CollapsibleStrip>

        <ActionFooter
          hint={
            effectiveSubName ? (
              <span>
                Target Subscription:{' '}
                <code className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                  {effectiveSubName}
                </code>
                {selectedSubRecord?.deliveryType
                  ? ` · ${selectedSubRecord.deliveryType}`
                  : ''}
              </span>
            ) : (
              'Select a live subscription or enter a subscription name to diagnose'
            )
          }
          primaryAction={
            <PrimaryButton
              icon={analysisEngine === 'GEMINI_4' ? Sparkles : Play}
              loading={busy}
              disabled={!effectiveSubName}
              onClick={runDiagnosis}
            >
              {busy
                ? analysisEngine === 'GEMINI_4'
                  ? 'Diagnosing + Gemini 4...'
                  : 'Running DLQ Diagnosis...'
                : analysisEngine === 'GEMINI_4'
                  ? 'Diagnose Subscription + Gemini 4'
                  : 'Diagnose Subscription ($0.00)'}
            </PrimaryButton>
          }
        />
      </StudioCard>

      {/* Diagnosis Results */}
      {result && (
        <div className="space-y-5">
          {/* Vitals KPI Strip */}
          <KpiStrip columns={4}>
            <KpiTile
              label="Undelivered Backlog"
              value={Number(result.vitals?.numUndeliveredMessages ?? 0).toLocaleString()}
              sublabel="num_undelivered_messages"
              icon={Layers}
              tone={
                (result.vitals?.numUndeliveredMessages ?? 0) >= 500
                  ? 'danger'
                  : (result.vitals?.numUndeliveredMessages ?? 0) > 0
                    ? 'warning'
                    : 'success'
              }
            />
            <KpiTile
              label="Oldest Unacked Age"
              value={formatAgeSeconds(result.vitals?.oldestUnackedMessageAgeSec)}
              sublabel="oldest_unacked_message_age"
              icon={Clock}
              tone={
                (result.vitals?.oldestUnackedMessageAgeSec ?? 0) > 300
                  ? 'danger'
                  : (result.vitals?.oldestUnackedMessageAgeSec ?? 0) > 60
                    ? 'warning'
                    : 'success'
              }
            />
            <KpiTile
              label="Dead-Letter Count"
              value={Number(result.vitals?.deadLetterMessageCount ?? 0).toLocaleString()}
              sublabel={
                result.subscriptionSummary?.hasDeadLetterPolicy
                  ? `DLQ: ${result.subscriptionSummary.shortDeadLetterTopic}`
                  : 'No DLQ configured'
              }
              icon={Inbox}
              tone={
                !result.subscriptionSummary?.hasDeadLetterPolicy
                  ? 'warning'
                  : (result.vitals?.deadLetterMessageCount ?? 0) > 0
                    ? 'danger'
                    : 'success'
              }
            />
            <KpiTile
              label="Ack Deadline"
              value={`${result.vitals?.ackDeadlineSeconds ?? 10}s`}
              sublabel={`${result.subscriptionSummary?.deliveryType || 'PULL'} · ${result.rootCauseCode}`}
              icon={Activity}
              tone={
                (result.vitals?.ackDeadlineSeconds ?? 10) <= 15 &&
                (result.vitals?.oldestUnackedMessageAgeSec ?? 0) > 300
                  ? 'warning'
                  : 'neutral'
              }
            />
          </KpiStrip>

          {/* Optional Gemini 4 Synthesis */}
          {analysisEngine === 'GEMINI_4' && result.aiAnalysis && (
            <StudioCard
              variant="alert"
              icon={Sparkles}
              title="Gemini 4 Pub/Sub & Eventarc SRE Diagnosis"
              badge={result.aiAnalysis.ok ? result.aiAnalysis.modelUsed : 'Unavailable'}
            >
              {result.aiAnalysis.ok ? (
                <div className="space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                  <p className="leading-relaxed">{result.aiAnalysis.diagnosis}</p>
                  {Array.isArray(result.aiAnalysis.actionPlan) && (
                    <ul className="list-disc pl-5 space-y-1">
                      {result.aiAnalysis.actionPlan.map((step, idx) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  )}
                  {result.aiAnalysis.recommendedCli && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 px-3 py-2">
                      <code className="text-xs font-mono text-emerald-300 break-all">
                        {result.aiAnalysis.recommendedCli}
                      </code>
                      <SecondaryButton
                        size="sm"
                        icon={Copy}
                        onClick={() =>
                          copyText(result.aiAnalysis.recommendedCli, 'Gemini 4 CLI')
                        }
                      >
                        Copy CLI
                      </SecondaryButton>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  {result.aiAnalysis.reason}
                </p>
              )}
            </StudioCard>
          )}

          {/* Root-Cause Diagnosis Card */}
          <StudioCard
            icon={
              result.severity === 'CRITICAL'
                ? ShieldAlert
                : result.severity === 'INFO'
                  ? ShieldCheck
                  : AlertTriangle
            }
            title={result.title}
            badge={result.rootCauseCode}
            subtitle={`Topic: ${result.subscriptionSummary?.shortTopic || 'unknown'} · Delivery: ${result.subscriptionSummary?.deliveryType || 'PULL'}`}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                {result.handoff?.studio === 'SOVEREIGN_STUDIO' && (
                  <SecondaryButton
                    icon={Key}
                    active
                    onClick={() => handleHandoff(result.handoff)}
                  >
                    Debug 403 in IAM →
                  </SecondaryButton>
                )}
                {result.handoff?.studio === 'CLOUD_RUN' && (
                  <SecondaryButton
                    icon={Activity}
                    active
                    onClick={() => handleHandoff(result.handoff)}
                  >
                    Open Cloud Run Autopsy →
                  </SecondaryButton>
                )}
              </div>
            }
          >
            <p className="text-xs sm:text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300">
              {result.summary}
            </p>

            {result.evidenceSnippet && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Matched Failure Evidence
                </div>
                <pre className="rounded-md border border-red-500/30 bg-zinc-950 p-3 font-mono text-xs text-amber-200 overflow-x-auto whitespace-pre-wrap break-all">
                  {result.evidenceSnippet}
                </pre>
              </div>
            )}

            {/* Tabbed Remediation CLI / Seek Replay / Terraform HCL */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SegmentedToggle
                  size="sm"
                  ariaLabel="Remediation format"
                  value={fixTab}
                  onChange={setFixTab}
                  options={[
                    { value: 'GCLOUD', label: 'gcloud Fix', icon: Terminal },
                    { value: 'SEEK', label: 'Seek / Replay', icon: RotateCcw },
                    { value: 'TERRAFORM', label: 'Terraform HCL', icon: FileCode2 },
                  ]}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <SecondaryButton
                    size="sm"
                    icon={Copy}
                    onClick={() =>
                      copyText(
                        activeFixContent,
                        fixTab === 'TERRAFORM'
                          ? 'Terraform HCL'
                          : fixTab === 'SEEK'
                            ? 'Seek / Replay CLI'
                            : 'gcloud fix'
                      )
                    }
                  >
                    Copy
                  </SecondaryButton>
                  {typeof onRunInShell === 'function' &&
                    fixTab !== 'TERRAFORM' &&
                    activeFixContent && (
                      <SecondaryButton
                        size="sm"
                        icon={Terminal}
                        onClick={() => onRunInShell(activeFixContent)}
                      >
                        Run in Shell
                      </SecondaryButton>
                    )}
                </div>
              </div>

              <pre
                className={`rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs overflow-x-auto whitespace-pre-wrap break-all ${
                  fixTab === 'TERRAFORM' ? 'text-sky-300' : 'text-emerald-300'
                }`}
              >
                {activeFixContent}
              </pre>
            </div>

            {Array.isArray(result.recommendations) && result.recommendations.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Actionable Next Steps
                </div>
                <ul className="list-disc pl-5 space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                  {result.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </StudioCard>

          {/* Delivery Error & Diagnostic Log Stream */}
          <StudioCard
            icon={Terminal}
            title="Delivery Error & Eventarc Log Stream"
            badge={`${filteredLogs.length} / ${result.totalLogCount || 0} lines`}
            actions={
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Filter logs (e.g. 403, 503, ack)..."
                    className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 w-56"
                  />
                </div>
                {filteredLogs.length > 0 && (
                  <SecondaryButton
                    size="sm"
                    icon={Copy}
                    onClick={() =>
                      copyText(
                        filteredLogs.map((l) => l.message).join('\n'),
                        'delivery error logs'
                      )
                    }
                  >
                    Copy Logs
                  </SecondaryButton>
                )}
              </div>
            }
          >
            {filteredLogs.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No matching delivery error or warning log lines found for this subscription.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 space-y-1 font-mono text-xs">
                {filteredLogs.map((entry, idx) => (
                  <div key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                        entry.severity === 'ERROR' || entry.severity === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {entry.severity}
                    </span>
                    <span className="text-zinc-200 break-all">{entry.message}</span>
                  </div>
                ))}
              </div>
            )}
          </StudioCard>
        </div>
      )}

      {/* Non-Destructive DLQ Message Peek Panel */}
      <StudioCard
        icon={Eye}
        title="Non-Destructive DLQ Message Peek"
        badge="Read-Only · Never Acks"
        subtitle="Safely pulls up to 5 messages to inspect decoded JSON payloads, attributes, and CloudPubSubDeadLetterSourceDeliveryCount without acknowledging or removing messages."
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-end">
          <div className="md:col-span-8 space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Pull Subscription to Peek ({pullSubscriptions.length} pull sub(s) available)
            </label>
            <select
              value={peekSubName}
              onChange={(e) => setPeekSubName(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-900 dark:text-zinc-100"
            >
              {pullSubscriptions.length === 0 && (
                <option value="">No Pull subscriptions found in {projectId}</option>
              )}
              {pullSubscriptions.map((s) => (
                <option key={s.name} value={s.shortName}>
                  {s.isDlqInspectorSub ? '[DLQ INSPECTOR] ' : '[PULL] '}
                  {s.shortName} · topic: {s.shortTopic}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4 flex justify-end">
            <SecondaryButton
              icon={Eye}
              loading={peekBusy}
              disabled={!peekSubName}
              onClick={runNonDestructivePeek}
            >
              {peekBusy ? 'Peeking Messages...' : 'Peek Messages (Max 5)'}
            </SecondaryButton>
          </div>
        </div>

        {peekResult && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <span>
                Peeked <strong className="text-zinc-900 dark:text-zinc-100">{peekResult.messageCount}</strong>{' '}
                message(s) from <code className="font-mono">{peekResult.subscriptionName}</code> ·{' '}
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                  0 acknowledged (messages remain intact)
                </span>
              </span>
            </div>

            {peekResult.messages?.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No messages currently available to pull in {peekResult.subscriptionName}.
              </p>
            ) : (
              <div className="space-y-2.5">
                {peekResult.messages.map((msg, idx) => (
                  <div
                    key={msg.messageId || idx}
                    className="rounded-md border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#151a25] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                          ID: {msg.messageId || `msg-${idx + 1}`}
                        </span>
                        {msg.deadLetterSourceDeliveryCount && (
                          <span className="px-2 py-0.5 rounded border border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 font-semibold">
                            DLQ Delivery Attempts: {msg.deadLetterSourceDeliveryCount}
                          </span>
                        )}
                        {msg.deliveryAttempt !== null && (
                          <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold">
                            Attempt #{msg.deliveryAttempt}
                          </span>
                        )}
                        <span className="text-zinc-500 dark:text-zinc-400 font-mono">
                          {msg.byteLength} bytes
                        </span>
                      </div>
                      <SecondaryButton
                        size="sm"
                        icon={Copy}
                        onClick={() =>
                          copyText(
                            msg.parsedJson
                              ? JSON.stringify(msg.parsedJson, null, 2)
                              : msg.decodedData,
                            'message payload'
                          )
                        }
                      >
                        Copy Payload
                      </SecondaryButton>
                    </div>

                    {msg.attributes && Object.keys(msg.attributes).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(msg.attributes).map(([k, v]) => (
                          <span
                            key={k}
                            className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px] text-zinc-700 dark:text-zinc-300"
                          >
                            {k}={String(v)}
                          </span>
                        ))}
                      </div>
                    )}

                    <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 overflow-x-auto whitespace-pre-wrap break-all max-h-48">
                      {msg.parsedJson
                        ? JSON.stringify(msg.parsedJson, null, 2)
                        : msg.decodedData || '(empty payload)'}
                    </pre>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </StudioCard>
    </StudioShell>
  );
}
