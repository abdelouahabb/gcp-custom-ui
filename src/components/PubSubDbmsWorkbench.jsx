import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  Braces,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  History,
  Inbox,
  Layers,
  Loader2,
  MessageSquare,
  Plus,
  PlusCircle,
  Radio,
  RefreshCw,
  Search,
  Send,
  Tag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';

const LABEL_CLS =
  'block text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1';
const INPUT_CLS =
  'w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500';

export const PUBSUB_PAYLOAD_TEMPLATES = [
  {
    id: 'ORDER_CREATED',
    label: 'Order Created',
    payload: JSON.stringify(
      {
        event: 'order.created',
        orderId: 'ord-9042',
        amountUsd: 149.5,
        currency: 'USD',
        region: 'europe-west1',
      },
      null,
      2
    ),
    attributes: 'event_type=order.created\nsource=checkout-api\nschema_version=v2',
  },
  {
    id: 'PAYMENT_SETTLED',
    label: 'Payment Settled',
    payload: JSON.stringify(
      {
        event: 'payment.settled',
        txId: 'tx-77182',
        status: 'CAPTURED',
        settlementMs: 142,
      },
      null,
      2
    ),
    attributes: 'event_type=payment.settled\npriority=high',
  },
  {
    id: 'AUDIT_SIGNAL',
    label: 'Audit Signal',
    payload: JSON.stringify(
      {
        event: 'iam.policy.checked',
        severity: 'INFO',
        resource: 'pubsub/topic',
        compliant: true,
      },
      null,
      2
    ),
    attributes: 'origin=local-emulator\nenv=dev',
  },
  {
    id: 'PLAIN_TEXT',
    label: 'Plain Text',
    payload: 'heartbeat: local pubsub broker online',
    attributes: 'content_type=text/plain',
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

function parseAttributes(text) {
  const out = {};
  String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const idx = line.indexOf('=');
      if (idx > 0) {
        const key = line.slice(0, idx).trim();
        const val = line.slice(idx + 1).trim();
        if (key) out[key] = val;
      }
    });
  return out;
}

function formatAttributes(obj) {
  if (!obj || typeof obj !== 'object') return '';
  return Object.entries(obj)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
}

function tryParseJson(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return { valid: false, value: null };
  try {
    return { valid: true, value: JSON.parse(trimmed) };
  } catch {
    return { valid: false, value: null };
  }
}

export default function PubSubDbmsWorkbench({
  run,
  busy,
  running,
  toast,
  liveWatchTick = 0,
}) {
  const [topics, setTopics] = useState([]);
  const [subs, setSubs] = useState([]);
  const [topicFilter, setTopicFilter] = useState('');

  // Explorer collapsible forms
  const [showCreateTopic, setShowCreateTopic] = useState(false);
  const [showCreateSub, setShowCreateSub] = useState(false);
  const [topicName, setTopicName] = useState('');
  const [subName, setSubName] = useState('');
  const [newSubTopic, setNewSubTopic] = useState('');
  const [newSubName, setNewSubName] = useState('');

  // Publish IDE state
  const [pubTopic, setPubTopic] = useState('');
  const [payload, setPayload] = useState(PUBSUB_PAYLOAD_TEMPLATES[0].payload);
  const [attrsText, setAttrsText] = useState(PUBSUB_PAYLOAD_TEMPLATES[0].attributes);
  const [attrKeyInput, setAttrKeyInput] = useState('');
  const [attrValInput, setAttrValInput] = useState('');
  const [prettyMode, setPrettyMode] = useState(true);
  const [burstProgress, setBurstProgress] = useState(null); // { current, total } | null

  // Pull & Ack state
  const [pullSub, setPullSub] = useState('');
  const [autoAck, setAutoAck] = useState(true);
  const [maxMessages, setMaxMessages] = useState(10);

  // Results console state
  const [consoleTab, setConsoleTab] = useState('MESSAGES'); // MESSAGES | JSON | HISTORY
  const [brokerError, setBrokerError] = useState(null);
  const [lastResponse, setLastResponse] = useState(null);
  const [lastCompletion, setLastCompletion] = useState(null);
  const [pulled, setPulled] = useState(null);
  const [history, setHistory] = useState([]);

  const parsedAttrs = useMemo(() => parseAttributes(attrsText), [attrsText]);
  const payloadJsonState = useMemo(() => tryParseJson(payload), [payload]);

  const subsByTopic = useMemo(() => {
    const map = new Map();
    for (const t of topics) map.set(t.shortName, []);
    for (const s of subs) {
      if (s.topicShortName && map.has(s.topicShortName)) {
        map.get(s.topicShortName).push(s);
      }
    }
    return map;
  }, [topics, subs]);

  const orphanSubs = useMemo(() => {
    const topicNames = new Set(topics.map((t) => t.shortName));
    return subs.filter((s) => !s.topicShortName || !topicNames.has(s.topicShortName));
  }, [topics, subs]);

  const filteredTopics = useMemo(() => {
    const q = topicFilter.trim().toLowerCase();
    if (!q) return topics;
    return topics.filter((t) => {
      if (t.shortName.toLowerCase().includes(q)) return true;
      const attached = subsByTopic.get(t.shortName) || [];
      return attached.some((s) => s.shortName.toLowerCase().includes(q));
    });
  }, [topics, subsByTopic, topicFilter]);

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

  const initializedCreateFormRef = useRef(false);

  const refresh = useCallback(
    async (silent = false) => {
      const isSilent = silent === true;
      const data = await run(
        'LIST_TOPICS',
        {},
        {
          silent: isSilent,
          onError: (err) => {
            if (!isSilent) setBrokerError(err);
          },
        }
      );
      if (data) {
        const nextTopics = data.topics || [];
        const nextSubs = data.subscriptions || [];
        setTopics(nextTopics);
        setSubs(nextSubs);
        if (!initializedCreateFormRef.current) {
          initializedCreateFormRef.current = true;
          if (nextTopics.length === 0) {
            setShowCreateTopic(true);
          }
        }
      }
    },
    [run]
  );

  useEffect(() => {
    if (running) refresh();
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (liveWatchTick > 0 && running) refresh(true);
  }, [liveWatchTick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (topics.length > 0) {
      if (!pubTopic || !topics.some((t) => t.shortName === pubTopic)) {
        setPubTopic(topics[0].shortName);
      }
      if (!newSubTopic || !topics.some((t) => t.shortName === newSubTopic)) {
        setNewSubTopic(topics[0].shortName);
      }
    } else {
      if (pubTopic) setPubTopic('');
      if (newSubTopic) setNewSubTopic('');
    }
  }, [topics, pubTopic, newSubTopic]);

  useEffect(() => {
    if (subs.length > 0) {
      if (!pullSub || !subs.some((s) => s.shortName === pullSub)) {
        setPullSub(subs[0].shortName);
      }
    } else if (pullSub) {
      setPullSub('');
    }
  }, [subs, pullSub]);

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

  const handleCreateTopic = async () => {
    const cleanTopic = topicName.trim();
    const cleanSub = subName.trim();
    if (!cleanTopic) return toast('Enter a topic name first.');
    setBrokerError(null);
    const data = await run(
      'CREATE_TOPIC',
      {
        topicName: cleanTopic,
        subName: cleanSub || undefined,
      },
      {
        onError: (err) => {
          setBrokerError(err);
          pushHistory({
            kind: 'CREATE_TOPIC',
            target: cleanTopic,
            ok: false,
            error: err?.error || 'Topic creation failed',
            params: { topicName: cleanTopic, subName: cleanSub },
          });
        },
      }
    );
    if (data) {
      const createdTopic = data.topic?.shortName || cleanTopic;
      const createdSub = data.subscription?.shortName || null;
      setLastResponse(data);
      setLastCompletion({
        kind: 'CREATE_TOPIC',
        headline: createdSub
          ? `Topic ${createdTopic} and subscription ${createdSub} are ready`
          : `Topic ${createdTopic} is ready`,
        detail: data.topic?.alreadyExisted
          ? 'Topic already existed on this emulator; verified active.'
          : 'Provisioned live on the local Pub/Sub emulator.',
        topicName: createdTopic,
        subName: createdSub,
      });
      setConsoleTab('MESSAGES');
      pushHistory({
        kind: 'CREATE_TOPIC',
        target: createdSub ? `${createdTopic} -> ${createdSub}` : createdTopic,
        ok: true,
        summary: createdSub ? 'Topic + subscription ready' : 'Topic ready',
        params: { topicName: createdTopic, subName: createdSub || '' },
      });
      toast(
        `Topic ${createdTopic}${createdSub ? ` and subscription ${createdSub}` : ''} ready on the local Pub/Sub emulator.`
      );
      setTopicName('');
      setSubName('');
      setPubTopic(createdTopic);
      if (createdSub) setPullSub(createdSub);
      setShowCreateTopic(false);
      await refresh();
    }
  };

  const handleCreateSub = async () => {
    const cleanTopic = (newSubTopic || pubTopic).trim();
    const cleanSub = newSubName.trim();
    if (!cleanTopic) return toast('Select a target topic first.');
    if (!cleanSub) return toast('Enter a subscription name first.');
    setBrokerError(null);
    const data = await run(
      'CREATE_TOPIC',
      {
        topicName: cleanTopic,
        subName: cleanSub,
      },
      {
        onError: (err) => {
          setBrokerError(err);
          pushHistory({
            kind: 'CREATE_SUB',
            target: `${cleanTopic} -> ${cleanSub}`,
            ok: false,
            error: err?.error || 'Subscription creation failed',
            params: { topicName: cleanTopic, subName: cleanSub },
          });
        },
      }
    );
    if (data) {
      const createdSub = data.subscription?.shortName || cleanSub;
      setLastResponse(data);
      setLastCompletion({
        kind: 'CREATE_SUB',
        headline: `Subscription ${createdSub} attached to ${cleanTopic}`,
        detail: 'Ack deadline configured to 30s on the local Pub/Sub emulator.',
        topicName: cleanTopic,
        subName: createdSub,
      });
      setConsoleTab('MESSAGES');
      pushHistory({
        kind: 'CREATE_SUB',
        target: `${cleanTopic} -> ${createdSub}`,
        ok: true,
        summary: 'Pull subscription attached',
        params: { topicName: cleanTopic, subName: createdSub },
      });
      toast(`Subscription ${createdSub} attached to ${cleanTopic}.`);
      setNewSubName('');
      setPullSub(createdSub);
      setShowCreateSub(false);
      await refresh();
    }
  };

  const handleDeleteTopic = async (name) => {
    setBrokerError(null);
    const data = await run(
      'DELETE_TOPIC',
      { topicName: name },
      {
        onError: (err) => {
          setBrokerError(err);
          pushHistory({
            kind: 'DELETE_TOPIC',
            target: name,
            ok: false,
            error: err?.error || 'Delete topic failed',
            params: { topicName: name },
          });
        },
      }
    );
    if (data) {
      setLastResponse(data);
      setLastCompletion({
        kind: 'DELETE_TOPIC',
        headline: `Deleted local topic ${name}`,
        detail: 'Removed from the local Pub/Sub emulator.',
        topicName: name,
      });
      setConsoleTab('MESSAGES');
      pushHistory({
        kind: 'DELETE_TOPIC',
        target: name,
        ok: true,
        summary: 'Topic deleted',
        params: { topicName: name },
      });
      toast(`Deleted local topic ${name}.`);
      await refresh();
    }
  };

  const publishOne = useCallback(
    async ({ topic = pubTopic, body = payload, attrs = attrsText } = {}) => {
      if (!topic) {
        toast('Select a topic to publish to.');
        return null;
      }
      setBrokerError(null);
      const attributesObj = typeof attrs === 'string' ? parseAttributes(attrs) : attrs;
      const data = await run(
        'PUBLISH_MESSAGE',
        {
          topicName: topic,
          payload: body,
          attributes: attributesObj,
        },
        {
          onError: (err) => {
            setBrokerError(err);
            pushHistory({
              kind: 'PUBLISH',
              target: topic,
              ok: false,
              error: err?.error || 'Publish failed',
              params: {
                topicName: topic,
                payload: body,
                attrsText: typeof attrs === 'string' ? attrs : formatAttributes(attrs),
              },
            });
          },
        }
      );
      if (data) {
        const msgId = data.messageIds?.[0] || '';
        setLastResponse(data);
        setLastCompletion({
          kind: 'PUBLISH',
          headline: `Published 1 message to ${topic}`,
          detail: `Message ID ${msgId || 'assigned'} committed at ${data.publishedAt || new Date().toISOString()}.`,
          topicName: topic,
          messageIds: data.messageIds || [],
          publishedAt: data.publishedAt,
        });
        setConsoleTab('MESSAGES');
        pushHistory({
          kind: 'PUBLISH',
          target: topic,
          ok: true,
          summary: `id ${msgId || 'ok'} (${String(body || '').length} bytes)`,
          params: {
            topicName: topic,
            payload: body,
            attrsText: typeof attrs === 'string' ? attrs : formatAttributes(attrs),
          },
        });
        toast(`Published message ${msgId} to ${topic}.`);
      }
      return data;
    },
    [pubTopic, payload, attrsText, run, toast, pushHistory]
  );

  const handleBurst5 = useCallback(async () => {
    if (!pubTopic) return toast('Select a topic to publish to.');
    if (!running || burstProgress) return;
    setBrokerError(null);
    const total = 5;
    const baseAttrs = parseAttributes(attrsText);
    const parsedBody = tryParseJson(payload);
    const collectedIds = [];
    let lastData = null;

    setBurstProgress({ current: 0, total });
    try {
      for (let i = 1; i <= total; i += 1) {
        setBurstProgress({ current: i, total });
        const seqBody =
          parsedBody.valid &&
          parsedBody.value &&
          typeof parsedBody.value === 'object' &&
          !Array.isArray(parsedBody.value)
            ? JSON.stringify({ ...parsedBody.value, burstSeq: i, burstTotal: total }, null, 2)
            : `${payload || 'event'} [${i}/${total}]`;
        const data = await run(
          'PUBLISH_MESSAGE',
          {
            topicName: pubTopic,
            payload: seqBody,
            attributes: {
              ...baseAttrs,
              burst_seq: String(i),
              burst_total: String(total),
            },
          },
          {
            onError: (err) => setBrokerError(err),
          }
        );
        if (!data) {
          pushHistory({
            kind: 'BURST',
            target: pubTopic,
            ok: false,
            error: `Burst halted at message ${i}/${total}`,
            params: { topicName: pubTopic, payload, attrsText },
          });
          return;
        }
        lastData = data;
        if (Array.isArray(data.messageIds)) collectedIds.push(...data.messageIds);
      }

      const summaryObj = {
        ok: true,
        action: 'PUBLISH_BURST_5X',
        topicName: pubTopic,
        count: collectedIds.length,
        messageIds: collectedIds,
        publishedAt: lastData?.publishedAt || new Date().toISOString(),
      };
      setLastResponse(summaryObj);
      setLastCompletion({
        kind: 'BURST',
        headline: `Published burst of ${collectedIds.length} messages to ${pubTopic}`,
        detail: `Sequential 5x publish completed with burst_seq attributes (1..${total}).`,
        topicName: pubTopic,
        messageIds: collectedIds,
        publishedAt: summaryObj.publishedAt,
      });
      setConsoleTab('MESSAGES');
      pushHistory({
        kind: 'BURST',
        target: pubTopic,
        ok: true,
        summary: `5 messages published (${collectedIds[0] || ''}..${collectedIds[collectedIds.length - 1] || ''})`,
        params: { topicName: pubTopic, payload, attrsText },
      });
      toast(`Published burst of ${collectedIds.length} messages to ${pubTopic}.`);
    } finally {
      setBurstProgress(null);
    }
  }, [pubTopic, running, burstProgress, attrsText, payload, run, toast, pushHistory]);

  const executePull = useCallback(
    async ({ sub = pullSub, ack = autoAck, limit = maxMessages, reason = 'PULL' } = {}) => {
      if (!sub) {
        toast('Select a subscription to pull from.');
        return null;
      }
      setBrokerError(null);
      setPullSub(sub);
      const data = await run(
        'PULL_MESSAGES',
        { subName: sub, autoAck: ack, maxMessages: limit },
        {
          onError: (err) => {
            setBrokerError(err);
            pushHistory({
              kind: reason,
              target: sub,
              ok: false,
              error: err?.error || 'Pull failed',
              params: { subName: sub, autoAck: ack, maxMessages: limit },
            });
          },
        }
      );
      if (data) {
        setPulled(data);
        setLastResponse(data);
        setLastCompletion({
          kind: reason === 'ACK' ? 'ACK' : 'PULL',
          headline:
            data.count === 0
              ? `No pending messages in ${sub}`
              : data.autoAcked
                ? `Pulled & acknowledged ${data.count} message(s) from ${sub}`
                : `Pulled ${data.count} unacknowledged message(s) from ${sub}`,
          detail:
            data.count === 0
              ? 'Subscription backlog is currently empty. Publish a message to its topic and pull again.'
              : data.autoAcked
                ? 'All received messages were acknowledged on the broker.'
                : 'Messages remain unacknowledged until acked or their ack deadline expires.',
          subName: sub,
          count: data.count,
          autoAcked: Boolean(data.autoAcked),
        });
        setConsoleTab('MESSAGES');
        pushHistory({
          kind: reason === 'ACK' ? 'ACK' : 'PULL',
          target: sub,
          ok: true,
          summary: `${data.count} msg(s)${data.autoAcked ? ' · acked' : ' · unacked'}`,
          params: { subName: sub, autoAck: ack, maxMessages: limit },
        });
        toast(
          data.autoAcked
            ? `Pulled and acknowledged ${data.count} message(s) from ${sub}.`
            : `Pulled ${data.count} message(s) from ${sub}.`
        );
      }
      return data;
    },
    [pullSub, autoAck, maxMessages, run, toast, pushHistory]
  );

  const handleTogglePrettyFormat = () => {
    const parsed = tryParseJson(payload);
    if (!parsed.valid) {
      toast('Payload is not valid JSON — cannot auto-format.');
      return;
    }
    const nextPretty = !prettyMode;
    setPrettyMode(nextPretty);
    setPayload(nextPretty ? JSON.stringify(parsed.value, null, 2) : JSON.stringify(parsed.value));
  };

  const handleAddAttrPair = () => {
    const k = attrKeyInput.trim();
    const v = attrValInput.trim();
    if (!k) return;
    const next = { ...parsedAttrs, [k]: v };
    setAttrsText(formatAttributes(next));
    setAttrKeyInput('');
    setAttrValInput('');
  };

  const handleRemoveAttr = (key) => {
    const next = { ...parsedAttrs };
    delete next[key];
    setAttrsText(formatAttributes(next));
  };

  const selectTopic = (t) => {
    setPubTopic(t.shortName);
    const attached = subsByTopic.get(t.shortName) || [];
    if (attached.length > 0 && !attached.some((s) => s.shortName === pullSub)) {
      setPullSub(attached[0].shortName);
    }
  };

  const attachedSubsForActiveTopic = useMemo(
    () => (pubTopic ? subsByTopic.get(pubTopic) || [] : []),
    [pubTopic, subsByTopic]
  );

  const isPublishing = busy === 'PUBLISH_MESSAGE' || Boolean(burstProgress);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
      {/* LEFT PANE: Live Topics & Subscriptions Explorer */}
      <div className="xl:col-span-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <Radio className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Topics &amp; Subscriptions</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setShowCreateTopic((v) => !v);
                setShowCreateSub(false);
              }}
              data-feature-id="EMU_PUBSUB_NEW_TOPIC"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                showCreateTopic
                  ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Plus className="w-3 h-3" />
              New Topic
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateSub((v) => !v);
                setShowCreateTopic(false);
              }}
              disabled={topics.length === 0}
              data-feature-id="EMU_PUBSUB_NEW_SUB"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                showCreateSub
                  ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Plus className="w-3 h-3" />
              New Sub
            </button>
            <button
              type="button"
              onClick={refresh}
              disabled={!running || busy === 'LIST_TOPICS'}
              data-feature-id="EMU_BTN_LIST_TOPICS"
              title="Refresh topics & subscriptions"
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${busy === 'LIST_TOPICS' ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Collapsible + New Topic Form */}
        {showCreateTopic && (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 space-y-2">
            <div>
              <label className={LABEL_CLS}>Topic Name</label>
              <input
                className={INPUT_CLS}
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && topicName.trim() && running) handleCreateTopic();
                }}
                placeholder="orders-events"
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Initial Pull Subscription (optional)</label>
              <input
                className={INPUT_CLS}
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && topicName.trim() && running) handleCreateTopic();
                }}
                placeholder="orders-events-sub"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateTopic}
              disabled={!running || !topicName.trim() || busy === 'CREATE_TOPIC'}
              data-feature-id="EMU_BTN_CREATE_TOPIC"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'CREATE_TOPIC' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <PlusCircle className="w-3.5 h-3.5" />
              )}
              Create Topic
            </button>
          </div>
        )}

        {/* Collapsible + New Sub Form */}
        {showCreateSub && (
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 p-2.5 space-y-2">
            <div>
              <label className={LABEL_CLS}>Attach To Topic</label>
              <select
                className={INPUT_CLS}
                value={newSubTopic}
                onChange={(e) => setNewSubTopic(e.target.value)}
              >
                {topics.map((t) => (
                  <option key={t.name} value={t.shortName}>
                    {t.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Subscription Name</label>
              <input
                className={INPUT_CLS}
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && newSubName.trim() && running) handleCreateSub();
                }}
                placeholder={`${newSubTopic || 'topic'}-worker-sub`}
              />
            </div>
            <button
              type="button"
              onClick={handleCreateSub}
              disabled={!running || !newSubTopic || !newSubName.trim() || busy === 'CREATE_TOPIC'}
              data-feature-id="EMU_PUBSUB_NEW_SUB"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'CREATE_TOPIC' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Inbox className="w-3.5 h-3.5" />
              )}
              Create Pull Subscription
            </button>
          </div>
        )}

        {/* Explorer Summary & Search Filter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            <span>
              Topics ({topics.length}) · Subs ({subs.length})
            </span>
          </div>

          {topics.length > 3 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-2" />
              <input
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                placeholder="Filter topics or subscriptions..."
                className={`${INPUT_CLS} pl-7`}
              />
            </div>
          )}

          {topics.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-3 text-[11px] text-zinc-500 space-y-1">
              <div>No topics exist on this local Pub/Sub emulator yet.</div>
              <div>
                Click <strong>+ New Topic</strong> above to create a topic and pull subscription.
              </div>
            </div>
          ) : filteredTopics.length === 0 ? (
            <div className="rounded-md border border-dashed border-zinc-300 dark:border-zinc-700 p-2.5 text-[11px] text-zinc-500">
              No topics match <span className="font-mono">&quot;{topicFilter}&quot;</span>.
            </div>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-auto pr-0.5">
              {filteredTopics.map((t) => {
                const isSelectedTopic = t.shortName === pubTopic;
                const attached = subsByTopic.get(t.shortName) || [];
                return (
                  <div
                    key={t.name}
                    className={`rounded-lg border overflow-hidden transition-colors ${
                      isSelectedTopic
                        ? 'border-amber-500 bg-amber-500/5 dark:bg-amber-500/10'
                        : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                      <button
                        type="button"
                        onClick={() => selectTopic(t)}
                        data-feature-id="EMU_PUBSUB_SELECT_TOPIC"
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <Layers
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSelectedTopic ? 'text-amber-500' : 'text-zinc-400'
                          }`}
                        />
                        <span
                          className={`font-mono text-xs truncate ${
                            isSelectedTopic
                              ? 'font-semibold text-amber-800 dark:text-amber-300'
                              : 'font-medium text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {t.shortName}
                        </span>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-mono text-zinc-700 dark:text-zinc-300">
                          {attached.length} sub
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(t.shortName)}
                          disabled={!running || busy === 'DELETE_TOPIC'}
                          data-feature-id="EMU_BTN_DELETE_TOPIC"
                          aria-label={`Delete Topic ${t.shortName}`}
                          title={`Delete topic ${t.shortName}`}
                          className="p-1 rounded hover:bg-red-500/15 text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Attached Subscriptions nested underneath */}
                    <div className="border-t border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/60 px-2 py-1.5 space-y-1">
                      {attached.length === 0 ? (
                        <div className="flex items-center justify-between gap-2 px-1 py-0.5 text-[11px] text-zinc-500">
                          <span>No subscriptions attached</span>
                          <button
                            type="button"
                            onClick={() => {
                              setNewSubTopic(t.shortName);
                              setNewSubName(`${t.shortName}-sub`);
                              setShowCreateSub(true);
                              setShowCreateTopic(false);
                            }}
                            data-feature-id="EMU_PUBSUB_NEW_SUB"
                            className="text-amber-700 dark:text-amber-400 hover:underline font-medium cursor-pointer"
                          >
                            + Attach
                          </button>
                        </div>
                      ) : (
                        attached.map((s) => {
                          const isSelectedSub = s.shortName === pullSub;
                          return (
                            <div
                              key={s.name}
                              className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[11px] transition-colors ${
                                isSelectedSub
                                  ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold'
                                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setPullSub(s.shortName);
                                  setPubTopic(t.shortName);
                                }}
                                data-feature-id="EMU_PUBSUB_SELECT_TOPIC"
                                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <Inbox className="w-3 h-3 shrink-0" />
                                <span className="font-mono truncate">{s.shortName}</span>
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                <span className="text-[11px] font-mono text-zinc-400">
                                  {s.ackDeadlineSeconds || 10}s
                                </span>
                                <button
                                  type="button"
                                  onClick={() => executePull({ sub: s.shortName })}
                                  disabled={!running || busy === 'PULL_MESSAGES'}
                                  data-feature-id="EMU_BTN_PULL_MESSAGES"
                                  title={`1-click pull from ${s.shortName}`}
                                  className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-300 disabled:opacity-40 cursor-pointer"
                                >
                                  Pull
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Orphaned subscriptions if topic was deleted */}
              {orphanSubs.length > 0 && (
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 p-2 space-y-1">
                  <div className="text-[11px] font-semibold text-zinc-500">
                    Detached Subscriptions ({orphanSubs.length})
                  </div>
                  {orphanSubs.map((s) => (
                    <div
                      key={s.name}
                      className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[11px] ${
                        s.shortName === pullSub
                          ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold'
                          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPullSub(s.shortName)}
                        data-feature-id="EMU_PUBSUB_SELECT_TOPIC"
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <Inbox className="w-3 h-3 shrink-0" />
                        <span className="font-mono truncate">{s.shortName}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => executePull({ sub: s.shortName })}
                        disabled={!running || busy === 'PULL_MESSAGES'}
                        data-feature-id="EMU_BTN_PULL_MESSAGES"
                        className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] hover:border-amber-500 cursor-pointer"
                      >
                        Pull
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANE: Message Broker IDE & 3-Tab Results Console */}
      <div className="xl:col-span-8 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 p-3.5 space-y-3">
        {/* IDE Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            <MessageSquare className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Message Broker IDE</span>
            {pubTopic && <Chip tone="amber">topic: {pubTopic}</Chip>}
            {pullSub && <Chip tone="green">sub: {pullSub}</Chip>}
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">Ctrl+Enter to publish</span>
        </div>

        {/* Quick Payload Templates */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {PUBSUB_PAYLOAD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setPayload(tpl.payload);
                  setAttrsText(tpl.attributes);
                  setBrokerError(null);
                }}
                data-feature-id="EMU_PUBSUB_TEMPLATE"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer transition-colors"
              >
                {tpl.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Chip tone={payloadJsonState.valid ? 'green' : 'neutral'}>
              {payloadJsonState.valid ? 'Valid JSON' : 'Plain Text'}
            </Chip>
            <button
              type="button"
              onClick={handleTogglePrettyFormat}
              disabled={!payloadJsonState.valid}
              data-feature-id="EMU_PUBSUB_PRETTY_JSON"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                prettyMode && payloadJsonState.valid
                  ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500'
              }`}
            >
              <Braces className="w-3 h-3" />
              {prettyMode ? 'Pretty JSON' : 'Minify JSON'}
            </button>
          </div>
        </div>

        {/* Publish Target & Payload Editor */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-7 space-y-2">
            <div>
              <label className={LABEL_CLS}>Target Topic</label>
              <select
                className={INPUT_CLS}
                value={pubTopic}
                onChange={(e) => setPubTopic(e.target.value)}
              >
                {topics.length === 0 && <option value="">No topics available — create one on the left</option>}
                {topics.map((t) => (
                  <option key={t.name} value={t.shortName}>
                    {t.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLS}>Message Payload (UTF-8 / JSON)</label>
              <textarea
                rows={5}
                className={`${INPUT_CLS} leading-relaxed`}
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    if (running && pubTopic && !isPublishing) publishOne();
                  }
                }}
                placeholder='{"event": "order.created"}'
              />
            </div>
          </div>

          {/* Attributes key=value Editor */}
          <div className="md:col-span-5 space-y-2">
            <div>
              <label className={LABEL_CLS}>
                Attributes ({Object.keys(parsedAttrs).length}) — key=value per line
              </label>
              <div className="flex items-center gap-1 mb-1.5">
                <input
                  className={`${INPUT_CLS} flex-1`}
                  value={attrKeyInput}
                  onChange={(e) => setAttrKeyInput(e.target.value)}
                  placeholder="key"
                />
                <input
                  className={`${INPUT_CLS} flex-1`}
                  value={attrValInput}
                  onChange={(e) => setAttrValInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddAttrPair();
                    }
                  }}
                  placeholder="value"
                />
                <button
                  type="button"
                  onClick={handleAddAttrPair}
                  disabled={!attrKeyInput.trim()}
                  data-feature-id="EMU_DBMS_STAGE_INSERT"
                  className="px-2 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:border-amber-500 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>
              <textarea
                rows={3}
                className={`${INPUT_CLS} leading-relaxed`}
                value={attrsText}
                onChange={(e) => setAttrsText(e.target.value)}
                placeholder={'origin=local-test\npriority=high'}
              />
            </div>
            {Object.keys(parsedAttrs).length > 0 && (
              <div className="flex flex-wrap gap-1 max-h-16 overflow-auto">
                {Object.entries(parsedAttrs).map(([k, v]) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800"
                  >
                    <Tag className="w-3 h-3 text-amber-500" />
                    <span>
                      {k}={v}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAttr(k)}
                      data-feature-id="EMU_DBMS_CLEAR_EDITOR"
                      aria-label={`Remove attribute ${k}`}
                      className="text-zinc-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Publish Action Toolbar */}
        <div data-action-toolbar="true" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => publishOne()}
              disabled={!running || !pubTopic || isPublishing}
              data-feature-id="EMU_BTN_PUBLISH_MESSAGE"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'PUBLISH_MESSAGE' && !burstProgress ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              Publish 1
            </button>
            <button
              type="button"
              onClick={handleBurst5}
              disabled={!running || !pubTopic || isPublishing}
              data-feature-id="EMU_PUBSUB_BURST_5X"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {burstProgress ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-amber-500" />
              )}
              {burstProgress ? `Bursting ${burstProgress.current}/${burstProgress.total}...` : 'Burst 5x'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPayload('');
                setAttrsText('');
                setBrokerError(null);
              }}
              disabled={!payload && !attrsText}
              data-feature-id="EMU_DBMS_CLEAR_EDITOR"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        {/* Pull & Ack Toolbar */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2.5 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
            <div className="sm:col-span-6">
              <label className={LABEL_CLS}>Pull Subscription</label>
              <select
                className={INPUT_CLS}
                value={pullSub}
                onChange={(e) => setPullSub(e.target.value)}
              >
                {subs.length === 0 && <option value="">No subscriptions available</option>}
                {subs.map((s) => (
                  <option key={s.name} value={s.shortName}>
                    {s.shortName} (topic: {s.topicShortName || 'detached'})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={LABEL_CLS}>Max Msgs</label>
              <select
                className={INPUT_CLS}
                value={maxMessages}
                onChange={(e) => setMaxMessages(Number(e.target.value))}
              >
                {[5, 10, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4 pb-1">
              <label
                data-feature-id="EMU_OPT_PUBSUB_AUTO_ACK"
                className="flex items-center gap-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={autoAck}
                  onChange={(e) => setAutoAck(e.target.checked)}
                  className="accent-amber-500"
                />
                Acknowledge after pull
              </label>
            </div>
          </div>

          <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executePull()}
              disabled={!running || !pullSub || busy === 'PULL_MESSAGES'}
              data-feature-id="EMU_BTN_PULL_MESSAGES"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-amber-500 hover:bg-amber-500/10 disabled:opacity-40 cursor-pointer transition-colors"
            >
              {busy === 'PULL_MESSAGES' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Inbox className="w-3.5 h-3.5 text-amber-500" />
              )}
              Pull Messages
            </button>
            {!autoAck && (
              <button
                type="button"
                onClick={() => executePull({ ack: true, reason: 'ACK' })}
                disabled={!running || !pullSub || busy === 'PULL_MESSAGES'}
                data-feature-id="EMU_PUBSUB_ACK_MSG"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-emerald-400 dark:border-emerald-700 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 cursor-pointer transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Pull &amp; Ack All
              </button>
            )}
          </div>
        </div>

        {/* Persistent Inline Diagnostic Error Banner */}
        {brokerError && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50/90 dark:bg-red-950/35 p-3 space-y-1.5 text-[11px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 font-semibold text-red-700 dark:text-red-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Pub/Sub Broker Error</span>
                {brokerError.httpStatus && <Chip tone="red">HTTP {brokerError.httpStatus}</Chip>}
              </div>
              <button
                type="button"
                onClick={() => setBrokerError(null)}
                data-feature-id="EMU_DBMS_CLEAR_EDITOR"
                aria-label="Dismiss error"
                className="p-0.5 rounded text-red-600 dark:text-red-400 hover:bg-red-500/15 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-[11px] text-red-900 dark:text-red-200 bg-white/70 dark:bg-zinc-950/60 rounded p-2 border border-red-200 dark:border-red-900/60">
              {brokerError.error || 'Pub/Sub emulator request failed.'}
            </pre>
          </div>
        )}

        {/* 3-Tab Results Console */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {[
                {
                  id: 'MESSAGES',
                  label: `Messages${pulled ? ` (${pulled.count})` : ''}`,
                  icon: Inbox,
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

            {consoleTab === 'MESSAGES' && pulled && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Chip tone={pulled.autoAcked ? 'green' : 'amber'}>
                  {pulled.autoAcked ? 'Auto-Acked' : 'Unacked Peek'}
                </Chip>
                <Chip>{pulled.subName}</Chip>
              </div>
            )}
          </div>

          {/* TAB 1: MESSAGES & COMPLETION CARD */}
          {consoleTab === 'MESSAGES' && (
            <div className="space-y-2.5">
              {/* Rich Green Completion Card for Publish / Create / Delete / Ack / Pull */}
              {lastCompletion && (
                <div className="rounded-lg border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 p-3 space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{lastCompletion.headline}</span>
                    </div>
                    {lastCompletion.publishedAt && (
                      <span className="inline-flex items-center gap-1 font-mono text-zinc-600 dark:text-zinc-400">
                        <Clock className="w-3 h-3" />
                        {new Date(lastCompletion.publishedAt).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                  <div className="text-zinc-700 dark:text-zinc-300">{lastCompletion.detail}</div>

                  {Array.isArray(lastCompletion.messageIds) &&
                    lastCompletion.messageIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {lastCompletion.messageIds.map((mid) => (
                          <Chip key={mid} tone="green">
                            id: {mid}
                          </Chip>
                        ))}
                      </div>
                    )}

                  {(lastCompletion.kind === 'PUBLISH' ||
                    lastCompletion.kind === 'BURST' ||
                    lastCompletion.kind === 'CREATE_TOPIC' ||
                    lastCompletion.kind === 'CREATE_SUB') && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {(lastCompletion.subName || attachedSubsForActiveTopic[0]?.shortName) && (
                        <button
                          type="button"
                          onClick={() =>
                            executePull({
                              sub:
                                lastCompletion.subName ||
                                attachedSubsForActiveTopic[0].shortName,
                            })
                          }
                          disabled={!running || busy === 'PULL_MESSAGES'}
                          data-feature-id="EMU_BTN_PULL_MESSAGES"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-zinc-900 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                        >
                          <Inbox className="w-3 h-3" />
                          Pull from{' '}
                          {lastCompletion.subName || attachedSubsForActiveTopic[0].shortName}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConsoleTab('JSON')}
                        data-feature-id="EMU_DBMS_TAB_JSON"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                      >
                        <Code2 className="w-3 h-3" />
                        Inspect Raw JSON
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Decoded Pulled Message Cards */}
              {pulled && (pulled.messages || []).length > 0 ? (
                <div className="space-y-2 max-h-80 overflow-auto pr-0.5">
                  {pulled.messages.map((m, idx) => {
                    const isJson = m.parsedJson !== null && m.parsedJson !== undefined;
                    const formattedPayload = isJson
                      ? JSON.stringify(m.parsedJson, null, 2)
                      : m.data || '';
                    const attrEntries = Object.entries(m.attributes || {});
                    return (
                      <div
                        key={m.messageId || idx}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-2.5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Chip tone={isJson ? 'green' : 'neutral'}>
                              {isJson ? 'JSON' : 'TEXT'}
                            </Chip>
                            <Chip tone={pulled.autoAcked ? 'green' : 'amber'}>
                              {pulled.autoAcked ? 'Acked' : 'Unacked'}
                            </Chip>
                            <span className="font-mono text-zinc-700 dark:text-zinc-300">
                              id: {m.messageId || 'n/a'}
                            </span>
                            {m.publishTime && (
                              <span className="font-mono text-zinc-500">
                                {m.publishTime}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(formattedPayload, `message ${m.messageId}`)}
                              data-feature-id="EMU_DBMS_COPY_SNIPPET"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              Copy
                            </button>
                            {!pulled.autoAcked && (
                              <button
                                type="button"
                                onClick={() =>
                                  executePull({
                                    sub: pulled.subName,
                                    ack: true,
                                    limit: Math.max(10, pulled.count || 10),
                                    reason: 'ACK',
                                  })
                                }
                                disabled={!running || busy === 'PULL_MESSAGES'}
                                data-feature-id="EMU_PUBSUB_ACK_MSG"
                                title="Acknowledge pending messages on this subscription"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-400 dark:border-emerald-700 bg-emerald-500/10 text-[11px] font-medium text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                Ack
                              </button>
                            )}
                          </div>
                        </div>

                        <pre className="max-h-48 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-words">
                          {formattedPayload || '(empty payload)'}
                        </pre>

                        {attrEntries.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {attrEntries.map(([k, v]) => (
                              <Chip key={k}>
                                {k}={v}
                              </Chip>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : !lastCompletion ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  Publish a message or pull from a subscription to inspect decoded payloads, attributes, and broker acknowledgements here.
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 2: RAW JSON */}
          {consoleTab === 'JSON' && (
            <div className="space-y-1.5">
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!lastResponse}
                  onClick={() =>
                    handleCopy(JSON.stringify(lastResponse, null, 2), 'broker JSON response')
                  }
                  data-feature-id="EMU_DBMS_COPY_JSON"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 hover:border-amber-500 disabled:opacity-40 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  Copy JSON
                </button>
              </div>
              <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                {lastResponse
                  ? JSON.stringify(lastResponse, null, 2)
                  : '// Run any publish, pull, ack, or topic action to inspect the raw broker response'}
              </pre>
            </div>
          )}

          {/* TAB 3: HISTORY */}
          {consoleTab === 'HISTORY' && (
            <div className="space-y-1.5 max-h-72 overflow-auto">
              {history.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-center text-[11px] text-zinc-500">
                  No Pub/Sub actions executed in this session yet.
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
                          {h.ok ? h.kind : `${h.kind} ERR`}
                        </Chip>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          {h.target}
                        </span>
                        <span className="text-zinc-400">{h.time}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(h.kind === 'PUBLISH' || h.kind === 'BURST') && h.params && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (h.params.topicName) setPubTopic(h.params.topicName);
                                if (h.params.payload !== undefined) setPayload(h.params.payload);
                                if (h.params.attrsText !== undefined)
                                  setAttrsText(h.params.attrsText);
                                setConsoleTab('MESSAGES');
                              }}
                              data-feature-id="EMU_DBMS_HISTORY_LOAD"
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={!running || isPublishing}
                              onClick={() =>
                                publishOne({
                                  topic: h.params.topicName,
                                  body: h.params.payload,
                                  attrs: h.params.attrsText,
                                })
                              }
                              data-feature-id="EMU_DBMS_HISTORY_RERUN"
                              className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                            >
                              Re-run
                            </button>
                          </>
                        )}
                        {(h.kind === 'PULL' || h.kind === 'ACK') && h.params && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (h.params.subName) setPullSub(h.params.subName);
                                if (h.params.autoAck !== undefined) setAutoAck(h.params.autoAck);
                                if (h.params.maxMessages) setMaxMessages(h.params.maxMessages);
                                setConsoleTab('MESSAGES');
                              }}
                              data-feature-id="EMU_DBMS_HISTORY_LOAD"
                              className="px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                            >
                              Load
                            </button>
                            <button
                              type="button"
                              disabled={!running || busy === 'PULL_MESSAGES'}
                              onClick={() =>
                                executePull({
                                  sub: h.params.subName,
                                  ack: h.params.autoAck,
                                  limit: h.params.maxMessages,
                                  reason: h.kind,
                                })
                              }
                              data-feature-id="EMU_DBMS_HISTORY_RERUN"
                              className="px-2 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                            >
                              Re-run
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    {h.summary && (
                      <div className="font-mono text-zinc-600 dark:text-zinc-400 truncate">
                        {h.summary}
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
