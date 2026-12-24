import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import axios from 'axios';
import {
  Radio,
  FileText,
  Database,
  Network,
  Table2,
  Server,
  Cpu,
  Container,
  Play,
  Square,
  RotateCcw,
  Download,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  Terminal,
  Wrench,
  Trash2,
  Send,
  Inbox,
  PlusCircle,
  Cloud,
  DollarSign,
  ArrowRight,
  Layers,
  Loader2,
  GitCompareArrows,
  FileCode2,
  Wifi,
  ShieldCheck,
  Zap,
  HardDrive,
  CheckCircle2,
  Activity,
  Gauge,
  Lock,
  Package,
  BookOpen,
  Code2,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import EmulatorConnectCodePanel from './EmulatorConnectCodePanel';
import { CollapsibleStrip } from './ui/StudioPrimitives';
import { getEmulatorConnectKit } from '../utils/emulatorPerEngineSnippets';

/* ============================================================================
 * Static UI metadata only (labels / icons / ordering).
 * Ports, PIDs, status, assets, logs and every number come from live backend calls.
 * ============================================================================ */

const EMULATOR_ORDER = [
  'PUBSUB',
  'FIRESTORE',
  'DATASTORE',
  'SPANNER',
  'BIGTABLE',
  'ALLOYDB_OMNI',
];
const WORKBENCH_ORDER = [
  'PUBSUB',
  'DATASTORE',
  'FIRESTORE',
  'SPANNER',
  'BIGTABLE',
  'ALLOYDB_OMNI',
];

const EMULATOR_META = {
  PUBSUB: { short: 'Pub/Sub', icon: Radio },
  FIRESTORE: { short: 'Firestore', icon: FileText },
  DATASTORE: { short: 'Datastore', icon: Database },
  SPANNER: { short: 'Spanner', icon: Network },
  BIGTABLE: { short: 'Bigtable', icon: Table2 },
  ALLOYDB_OMNI: { short: 'AlloyDB Omni', icon: Layers },
};

const OMNI_IMAGE_TAGS = [
  { id: '18.4.0', label: '18.4.0 (PG 18 — AlloyDB Express Parity)' },
  { id: '17.10.0', label: '17.10.0 (PG 17 LTS)' },
  { id: '16.14.0', label: '16.14.0 (PG 16 LTS)' },
  { id: 'latest', label: 'latest (Official AlloyDB Omni + SCaNN)' },
];

const OMNI_RUNTIME_MODES = [
  {
    id: 'DOCKER',
    label: 'DOCKER / PODMAN (google/alloydbomni Official Container)',
  },
  {
    id: 'NATIVE_PG18',
    label: 'NATIVE_PG18 (Zero-Daemon Host PostgreSQL 18 Engine)',
  },
];

const HARNESS_FORMATS = [
  { id: 'nodeTestEsm', label: 'Node.js (node --test ESM)', filename: 'gcp-local-emulators.test.mjs' },
  { id: 'pytestSuite', label: 'Python (pytest + psycopg)', filename: 'test_gcp_local_emulators.py' },
  { id: 'githubActionsYaml', label: 'GitHub Actions (.yml)', filename: 'gcp-local-emulators.yml' },
];

const SUB_TABS = [
  {
    id: 'FLEET_CONTROL',
    label: 'Emulator Fleet & Host Readiness',
    shortDesc:
      'Start, stop, reset and probe all 6 Google Cloud local emulators & AlloyDB Omni / PG 18',
    icon: Server,
  },
  {
    id: 'LIVE_WORKBENCH',
    label: 'Interactive Local REST & SQL Workbench',
    shortDesc:
      'Publish, query, upsert, connect your code, test Zero-Trust rules, and run pgbench / psql',
    icon: Wrench,
  },
  {
    id: 'PIPELINE_AND_CHAOS',
    label: '6-Engine Pipeline & CI Harness',
    shortDesc:
      'Execute end-to-end multi-emulator GCP transactions and export ready-to-run CI test suites',
    icon: Activity,
  },
  {
    id: 'CLOUD_SCHEMA_SYNC',
    label: 'Cloud-to-Local $0.00 Twin Sync',
    shortDesc:
      'Mirror live Cloud schema into local emulators and compare FinOps burn',
    icon: GitCompareArrows,
  },
  {
    id: 'ENV_AND_LOGS',
    label: '*_EMULATOR_HOST Exporter & Live Process Logs',
    shortDesc:
      'Copy emulator environment bundles and tail live emulator stdout/stderr',
    icon: Terminal,
  },
];

const ENV_FORMATS = [
  { id: 'bash', label: 'Bash export' },
  { id: 'dotenv', label: '.env File' },
  { id: 'dockerCompose', label: 'docker-compose.yml' },
  { id: 'sdk', label: 'Node.js / Python / Go SDK' },
];

const RUNTIME_MODES = [
  { id: 'GCLOUD_CLI', label: 'GCLOUD_CLI (gcloud beta emulators)' },
  { id: 'DOCKER', label: 'DOCKER (container image)' },
];

const SDK_BINARY_MATRIX_KEYS = [
  { id: 'cloud-spanner-emulator', label: 'Spanner Emulator', group: 'Emulator' },
  { id: 'cloud-firestore-emulator', label: 'Firestore Emulator', group: 'Emulator' },
  { id: 'pubsub-emulator', label: 'Pub/Sub Emulator', group: 'Emulator' },
  { id: 'cloud-datastore-emulator', label: 'Datastore Emulator', group: 'Emulator' },
  { id: 'gke-gcloud-auth-plugin', label: 'GKE Auth Plugin', group: 'Auth / K8s' },
  { id: 'gcloud-crc32c', label: 'CRC32C Native', group: 'Storage' },
  { id: 'bq', label: 'BigQuery CLI (bq)', group: 'Data CLI' },
  { id: 'kubectl', label: 'kubectl CLI', group: 'Auth / K8s' },
  { id: 'bundled-python3-unix', label: 'Bundled Python 3', group: 'Runtime' },
];

const LOCAL_TOOLING_RELEASE_PATTERN =
  /\b(emulator|cloud-spanner-emulator|cloud-firestore-emulator|pubsub-emulator|cloud-datastore-emulator|cbtemulator|cbt|cloud-sql-proxy|alloydb|bigtable|spanner|firestore|pubsub|datastore|kubectl|gke-gcloud-auth-plugin|crc32c|bq|python)\b/i;

const SDK_COMPONENTS_UPDATE_CMD = 'gcloud components update';

const INPUT_CLS =
  'w-full px-2 py-1.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-amber-500';

const LABEL_CLS =
  'block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1';

const TAB_ACTIVE =
  'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300';
const TAB_INACTIVE =
  'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/45 hover:text-zinc-900 dark:hover:text-zinc-100';

/* ----------------------------------------------------------------------------
 * Small helpers
 * ---------------------------------------------------------------------------- */

function isCancelled(err) {
  return Boolean(err?.__cancelledByUser || err?.response?.status === 499);
}

function errorText(err, fallback) {
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

function fmtNum(v, suffix = '') {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return 'n/a';
  return `${v}${suffix}`;
}

function fmtUptime(sec) {
  if (sec === null || sec === undefined) return 'n/a';
  const s = Number(sec);
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
}

function fmtUsd(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return 'n/a';
  return `$${Number(v).toFixed(2)}`;
}

function Chip({ children, className = '' }) {
  return (
    <code
      className={`px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-mono text-[11px] text-zinc-800 dark:text-zinc-200 ${className}`}
    >
      {children}
    </code>
  );
}

function StatusPill({ tone, children }) {
  const tones = {
    emerald:
      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    zinc: 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700',
    amber:
      'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
    rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
    blue: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${
        tones[tone] || tones.zinc
      }`}
    >
      {children}
    </span>
  );
}

function Btn({
  variant = 'secondary',
  icon: Icon,
  children,
  disabled = false,
  busy = false,
  onClick,
  featureId,
  ariaLabel,
  title,
  className = '',
}) {
  const base =
    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition';
  const isOff = disabled || busy;
  let tone;
  if (isOff) {
    tone =
      'bg-zinc-100 dark:bg-zinc-900 text-zinc-400 dark:text-zinc-600 border-zinc-200 dark:border-zinc-800 cursor-not-allowed';
  } else if (variant === 'primary') {
    tone =
      'bg-blue-600 hover:bg-blue-500 text-white border-blue-700 cursor-pointer';
  } else if (variant === 'danger') {
    tone =
      'bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40 cursor-pointer';
  } else {
    tone =
      'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700 cursor-pointer';
  }
  return (
    <button
      type="button"
      onClick={isOff ? undefined : onClick}
      disabled={isOff}
      aria-label={ariaLabel}
      title={title}
      data-feature-id={featureId}
      className={`${base} ${tone} ${className}`}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : Icon ? (
        <Icon className="w-3.5 h-3.5" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}

function Panel({ title, icon: Icon, right, children, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 space-y-3 ${className}`}
    >
      {(title || right) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
            {Icon && <Icon className="w-4 h-4 text-amber-500" />}
            <span>{title}</span>
          </div>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

function JsonBlock({ value }) {
  return (
    <pre className="max-h-64 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap break-all">
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </pre>
  );
}

function parseJsonObject(text, label = 'Fields') {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error(`${label} JSON is required.`);
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (e) {
    throw new Error(`${label} must be valid JSON: ${e.message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${label} must be a JSON object of key-value fields.`);
  }
  return parsed;
}

function parseAttributes(text) {
  const out = {};
  String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((line) => {
      const idx = line.indexOf('=');
      if (idx > 0) out[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    });
  return out;
}

/* ============================================================================
 * Workbench panels (each calls run(action, extra) -> data | null)
 * ============================================================================ */

function PubSubPanel({ run, busy, running, toast, liveWatchTick = 0 }) {
  const [topics, setTopics] = useState([]);
  const [subs, setSubs] = useState([]);
  const [topicName, setTopicName] = useState('');
  const [subName, setSubName] = useState('');
  const [pubTopic, setPubTopic] = useState('');
  const [payload, setPayload] = useState('');
  const [attrsText, setAttrsText] = useState('');
  const [pullSub, setPullSub] = useState('');
  const [autoAck, setAutoAck] = useState(true);
  const [pulled, setPulled] = useState(null);

  const refresh = useCallback(async () => {
    const data = await run('LIST_TOPICS');
    if (data) {
      setTopics(data.topics || []);
      setSubs(data.subscriptions || []);
    }
  }, [run]);

  useEffect(() => {
    if (running) refresh();
  }, [running, refresh]);

  useEffect(() => {
    if (liveWatchTick > 0 && running) refresh();
  }, [liveWatchTick, running, refresh]);

  useEffect(() => {
    if (!pubTopic && topics[0]) setPubTopic(topics[0].shortName);
    if (!pullSub && subs[0]) setPullSub(subs[0].shortName);
  }, [topics, subs, pubTopic, pullSub]);

  const handleCreate = async () => {
    if (!topicName.trim()) return toast('Enter a topic name first.');
    const data = await run('CREATE_TOPIC', {
      topicName: topicName.trim(),
      subName: subName.trim() || undefined,
    });
    if (data) {
      toast(
        `Topic ${data.topic?.shortName}${
          data.subscription ? ` and subscription ${data.subscription.shortName}` : ''
        } ready on the local Pub/Sub emulator.`
      );
      setTopicName('');
      setSubName('');
      await refresh();
    }
  };

  const handlePublish = async () => {
    if (!pubTopic) return toast('Select a topic to publish to.');
    const data = await run('PUBLISH_MESSAGE', {
      topicName: pubTopic,
      payload,
      attributes: parseAttributes(attrsText),
    });
    if (data) toast(`Published message ${data.messageIds?.[0] || ''} to ${pubTopic}.`);
  };

  const handlePull = async () => {
    if (!pullSub) return toast('Select a subscription to pull from.');
    const data = await run('PULL_MESSAGES', { subName: pullSub, autoAck });
    if (data) {
      setPulled(data);
      toast(`Pulled ${data.count} message(s) from ${pullSub}.`);
    }
  };

  const handleDelete = async (name) => {
    const data = await run('DELETE_TOPIC', { topicName: name });
    if (data) {
      toast(`Deleted local topic ${name}.`);
      await refresh();
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      <Panel title="Create Topic + Subscription" icon={PlusCircle}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className={LABEL_CLS}>Topic Name</label>
            <input
              className={INPUT_CLS}
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
              placeholder="orders-events"
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Pull Subscription (optional)</label>
            <input
              className={INPUT_CLS}
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="orders-events-sub"
            />
          </div>
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={PlusCircle}
            onClick={handleCreate}
            disabled={!running || !topicName.trim()}
            busy={busy === 'CREATE_TOPIC'}
            featureId="EMU_BTN_CREATE_TOPIC"
          >
            Create Topic
          </Btn>
          <Btn
            icon={RefreshCw}
            onClick={refresh}
            disabled={!running}
            busy={busy === 'LIST_TOPICS'}
            featureId="EMU_BTN_LIST_TOPICS"
          >
            List Topics & Subscriptions
          </Btn>
        </div>
        <div className="space-y-1.5">
          {topics.length === 0 && (
            <div className="text-[11px] text-zinc-500">
              No topics exist on this local emulator yet.
            </div>
          )}
          {topics.map((t) => (
            <div
              key={t.name}
              className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5"
            >
              <div className="min-w-0">
                <Chip>{t.shortName}</Chip>
                <span className="ml-2 text-[10px] text-zinc-500">
                  {subs.filter((s) => s.topicShortName === t.shortName).length}{' '}
                  subscription(s)
                </span>
              </div>
              <Btn
                variant="danger"
                icon={Trash2}
                onClick={() => handleDelete(t.shortName)}
                disabled={!running}
                featureId="EMU_BTN_DELETE_TOPIC"
                ariaLabel={`Delete Topic ${t.shortName}`}
              >
                Delete Topic
              </Btn>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Publish Message (UTF-8 / JSON)" icon={Send}>
        <div>
          <label className={LABEL_CLS}>Target Topic</label>
          <select
            className={INPUT_CLS}
            value={pubTopic}
            onChange={(e) => setPubTopic(e.target.value)}
          >
            {topics.length === 0 && <option value="">No topics available</option>}
            {topics.map((t) => (
              <option key={t.name} value={t.shortName}>
                {t.shortName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Payload</label>
          <textarea
            rows={3}
            className={INPUT_CLS}
            value={payload}
            onChange={(e) => setPayload(e.target.value)}
            placeholder='{"event": "order.created"}'
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Attributes (one key=value per line)</label>
          <textarea
            rows={2}
            className={INPUT_CLS}
            value={attrsText}
            onChange={(e) => setAttrsText(e.target.value)}
            placeholder="origin=local-test"
          />
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={Send}
            onClick={handlePublish}
            disabled={!running || !pubTopic}
            busy={busy === 'PUBLISH_MESSAGE'}
            featureId="EMU_BTN_PUBLISH_MESSAGE"
          >
            Publish Message
          </Btn>
        </div>
      </Panel>

      <Panel
        title="Pull & Inspect Messages"
        icon={Inbox}
        className="xl:col-span-2"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
          <div className="sm:col-span-2">
            <label className={LABEL_CLS}>Subscription</label>
            <select
              className={INPUT_CLS}
              value={pullSub}
              onChange={(e) => setPullSub(e.target.value)}
            >
              {subs.length === 0 && <option value="">No subscriptions available</option>}
              {subs.map((s) => (
                <option key={s.name} value={s.shortName}>
                  {s.shortName} (topic {s.topicShortName})
                </option>
              ))}
            </select>
          </div>
          <label
            data-feature-id="EMU_OPT_PUBSUB_AUTO_ACK"
            className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-400 pb-1.5 cursor-pointer"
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
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            icon={Inbox}
            onClick={handlePull}
            disabled={!running || !pullSub}
            busy={busy === 'PULL_MESSAGES'}
            featureId="EMU_BTN_PULL_MESSAGES"
          >
            Pull Messages
          </Btn>
        </div>
        {pulled && (
          <div className="space-y-2">
            <div className="text-[11px] text-zinc-500">
              {pulled.count} message(s) received
              {pulled.autoAcked ? ' and acknowledged' : ''}.
            </div>
            {(pulled.messages || []).map((m, idx) => (
              <div
                key={m.messageId || idx}
                className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2 space-y-1"
              >
                <div className="flex flex-wrap gap-2 text-[10px] text-zinc-500">
                  <span>id {m.messageId}</span>
                  <span>{m.publishTime}</span>
                </div>
                <JsonBlock value={m.parsedJson ?? m.data} />
                {Object.keys(m.attributes || {}).length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(m.attributes).map(([k, v]) => (
                      <Chip key={k}>
                        {k}={v}
                      </Chip>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

function DatastorePanel({ run, busy, running, toast, liveWatchTick = 0 }) {
  const [kind, setKind] = useState('');
  const [entities, setEntities] = useState(null);
  const [putKind, setPutKind] = useState('');
  const [keyName, setKeyName] = useState('');
  const [fieldsText, setFieldsText] = useState('');

  const query = useCallback(
    async (k) => {
      const data = await run('LIST_ENTITIES', { kind: (k ?? kind).trim() });
      if (data) setEntities(data);
    },
    [run, kind]
  );

  useEffect(() => {
    if (liveWatchTick > 0 && running && kind.trim()) {
      query(kind);
    }
  }, [liveWatchTick, running, kind, query]);

  const handlePut = async () => {
    let obj;
    try {
      obj = parseJsonObject(fieldsText, 'Entity fields');
    } catch (e) {
      return toast(e.message);
    }
    if (!putKind.trim()) return toast('Enter an entity Kind first.');
    const data = await run('PUT_ENTITY', {
      kind: putKind.trim(),
      keyName: keyName.trim() || undefined,
      data: obj,
    });
    if (data) {
      toast(`Stored ${data.kind}/${data.keyName || data.keyId} in the local Datastore emulator.`);
      setKind(putKind.trim());
      await query(putKind.trim());
    }
  };

  const handleDelete = async (e) => {
    const data = await run('DELETE_ENTITY', {
      kind: e.kind,
      keyName: e.keyName || undefined,
      keyId: e.keyName ? undefined : e.keyId || undefined,
    });
    if (data) {
      toast(`Deleted ${e.kind}/${e.keyName || e.keyId}.`);
      await query(kind);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      <Panel title="Put Entity" icon={PlusCircle}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className={LABEL_CLS}>Kind</label>
            <input
              className={INPUT_CLS}
              value={putKind}
              onChange={(e) => setPutKind(e.target.value)}
              placeholder="Customer"
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Key Name (blank = auto)</label>
            <input
              className={INPUT_CLS}
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="customer-1001"
            />
          </div>
        </div>
        <div>
          <label className={LABEL_CLS}>Entity Fields (JSON object)</label>
          <textarea
            rows={4}
            className={INPUT_CLS}
            value={fieldsText}
            onChange={(e) => setFieldsText(e.target.value)}
            placeholder='{"email": "dev@example.com", "active": true}'
          />
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={PlusCircle}
            onClick={handlePut}
            disabled={!running || !putKind.trim() || !fieldsText.trim()}
            busy={busy === 'PUT_ENTITY'}
            featureId="EMU_BTN_PUT_ENTITY"
          >
            Put Entity
          </Btn>
        </div>
      </Panel>

      <Panel title="Query Entities by Kind" icon={Database}>
        <div>
          <label className={LABEL_CLS}>Kind (blank = all kinds)</label>
          <input
            className={INPUT_CLS}
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            placeholder="Customer"
          />
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            icon={Database}
            onClick={() => query()}
            disabled={!running}
            busy={busy === 'LIST_ENTITIES'}
            featureId="EMU_BTN_QUERY_ENTITIES"
          >
            Query Entities
          </Btn>
        </div>
        {entities && (
          <div className="space-y-1.5">
            <div className="text-[11px] text-zinc-500">
              {entities.count} entit{entities.count === 1 ? 'y' : 'ies'} returned.
            </div>
            {(entities.entities || []).map((e, idx) => (
              <div
                key={`${e.kind}-${e.keyName || e.keyId}-${idx}`}
                className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <Chip>
                    {e.kind}/{e.keyName || e.keyId}
                  </Chip>
                  <Btn
                    variant="danger"
                    icon={Trash2}
                    onClick={() => handleDelete(e)}
                    featureId="EMU_BTN_DELETE_ENTITY"
                    ariaLabel={`Delete Entity ${e.kind} ${e.keyName || e.keyId}`}
                  >
                    Delete Entity
                  </Btn>
                </div>
                <JsonBlock value={e.data} />
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

const FIRESTORE_RULES_TEMPLATES = [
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

function FirestorePanel({ run, busy, running, toast, onRefreshOverview, liveWatchTick = 0 }) {
  const [collectionId, setCollectionId] = useState('users');
  const [docs, setDocs] = useState(null);
  const [upCollection, setUpCollection] = useState('users');
  const [documentId, setDocumentId] = useState('');
  const [fieldsText, setFieldsText] = useState('{"displayName": "Dev User", "tier": "enterprise", "active": true}');
  const [rulesText, setRulesText] = useState('');
  const [rulesMeta, setRulesMeta] = useState(null);

  useEffect(() => {
    let alive = true;
    run('GET_ACTIVE_RULES').then((data) => {
      if (alive && data) {
        setRulesText(data.rulesText || '');
        setRulesMeta(data);
      }
    });
    return () => {
      alive = false;
    };
  }, [run]);

  const list = useCallback(
    async (col) => {
      const target = (col ?? collectionId).trim();
      if (!target) return toast('Enter a collection ID to list documents.');
      const data = await run('LIST_DOCUMENTS', { collectionId: target });
      if (data) setDocs(data);
    },
    [run, collectionId, toast]
  );

  useEffect(() => {
    if (liveWatchTick > 0 && running && collectionId.trim()) {
      list(collectionId);
    }
  }, [liveWatchTick, running, collectionId, list]);

  const handleUpsert = async () => {
    let obj;
    try {
      obj = parseJsonObject(fieldsText, 'Document fields');
    } catch (e) {
      return toast(e.message);
    }
    const data = await run('UPSERT_DOCUMENT', {
      collectionId: upCollection.trim(),
      documentId: documentId.trim() || undefined,
      data: obj,
    });
    if (data) {
      toast(`Upserted ${data.collectionId}/${data.documentId} in the local Firestore emulator.`);
      setCollectionId(upCollection.trim());
      await list(upCollection.trim());
    }
  };

  const handleDelete = async (d) => {
    const data = await run('DELETE_DOCUMENT', {
      collectionId: docs.collectionId,
      documentId: d.documentId,
    });
    if (data) {
      toast(`Deleted ${docs.collectionId}/${d.documentId}.`);
      await list(docs.collectionId);
    }
  };

  const handleSaveRules = async (restartIfRunning) => {
    const data = await run('SAVE_RULES_FILE', {
      rulesText,
      restartIfRunning,
    });
    if (data) {
      setRulesMeta(data);
      toast(data.message || 'Saved local firestore.rules.');
      if (data.restarted && onRefreshOverview) onRefreshOverview();
    }
  };

  const [rulesProbePath, setRulesProbePath] = useState('users/alice_uid');
  const [ownerUid, setOwnerUid] = useState('alice_uid');
  const [attackerUid, setAttackerUid] = useState('mallory_uid');
  const [rulesMatrix, setRulesMatrix] = useState(null);

  const handleVerifyRules = async () => {
    const data = await run('VERIFY_FIRESTORE_RULES', {
      testPath: rulesProbePath,
      ownerUid,
      attackerUid,
    });
    if (data?.ok) {
      setRulesMatrix(data);
      toast(`Zero-Trust rules evaluation complete: ${data.verdict}`);
    }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <Panel title="Upsert Document" icon={PlusCircle}>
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
              <label className={LABEL_CLS}>Document ID (blank = auto)</label>
              <input
                className={INPUT_CLS}
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                placeholder="user-1001"
              />
            </div>
          </div>
          <div>
            <label className={LABEL_CLS}>Document Fields (JSON object)</label>
            <textarea
              rows={4}
              className={INPUT_CLS}
              value={fieldsText}
              onChange={(e) => setFieldsText(e.target.value)}
              placeholder='{"displayName": "Dev User", "age": 30}'
            />
          </div>
          <div data-action-toolbar="true" className="flex flex-wrap gap-2">
            <Btn
              variant="primary"
              icon={PlusCircle}
              onClick={handleUpsert}
              disabled={!running || !upCollection.trim() || !fieldsText.trim()}
              busy={busy === 'UPSERT_DOCUMENT'}
              featureId="EMU_BTN_UPSERT_DOCUMENT"
            >
              Upsert Document
            </Btn>
          </div>
        </Panel>

        <Panel title="List Documents in Collection" icon={FileText}>
          <div>
            <label className={LABEL_CLS}>Collection</label>
            <input
              className={INPUT_CLS}
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              placeholder="users"
            />
          </div>
          <div data-action-toolbar="true" className="flex flex-wrap gap-2">
            <Btn
              icon={FileText}
              onClick={() => list()}
              disabled={!running || !collectionId.trim()}
              busy={busy === 'LIST_DOCUMENTS'}
              featureId="EMU_BTN_LIST_DOCUMENTS"
            >
              List Documents
            </Btn>
          </div>
          {docs && (
            <div className="space-y-1.5">
              <div className="text-[11px] text-zinc-500">
                {docs.count} document(s) in <Chip>{docs.collectionId}</Chip>.
              </div>
              {(docs.documents || []).map((d) => (
                <div
                  key={d.name}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Chip>{d.documentId}</Chip>
                    <Btn
                      variant="danger"
                      icon={Trash2}
                      onClick={() => handleDelete(d)}
                      featureId="EMU_BTN_DELETE_DOCUMENT"
                      ariaLabel={`Delete Document ${d.documentId}`}
                    >
                      Delete Document
                    </Btn>
                  </div>
                  <JsonBlock value={d.data} />
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Local Firestore Security Rules Binder (--rules=firestore.rules)"
        icon={ShieldCheck}
        right={
          rulesMeta?.rulesPath ? (
            <StatusPill tone="emerald">RULES STAGED</StatusPill>
          ) : (
            <StatusPill tone="zinc">DEFAULT OPEN EMULATOR RULES</StatusPill>
          )
        }
      >
        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] uppercase text-zinc-500 mr-1">
            Templates:
          </span>
          {FIRESTORE_RULES_TEMPLATES.map((tpl) => (
            <Btn
              key={tpl.id}
              onClick={() => setRulesText(tpl.rules)}
              featureId={`EMU_BTN_FS_RULES_TPL_${tpl.id}`}
            >
              {tpl.label}
            </Btn>
          ))}
        </div>
        <textarea
          rows={6}
          className={INPUT_CLS}
          value={rulesText}
          onChange={(e) => setRulesText(e.target.value)}
          placeholder="Paste firestore.rules here to enforce local security rules via --rules=..."
        />
        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
          <Btn
            variant="primary"
            icon={ShieldCheck}
            busy={busy === 'SAVE_RULES_FILE'}
            onClick={() => handleSaveRules(running)}
            featureId="EMU_BTN_SAVE_FS_RULES"
          >
            {running ? 'Save & Hot-Restart Firestore with --rules' : 'Stage firestore.rules for Next Start'}
          </Btn>
          {rulesText && (
            <Btn
              icon={RotateCcw}
              busy={busy === 'SAVE_RULES_FILE'}
              onClick={() => {
                setRulesText('');
                run('SAVE_RULES_FILE', { rulesText: '', restartIfRunning: running }).then((d) => {
                  if (d) {
                    setRulesMeta(d);
                    toast(d.message || 'Cleared custom rules.');
                  }
                });
              }}
              featureId="EMU_BTN_CLEAR_FS_RULES"
            >
              Clear Custom Rules
            </Btn>
          )}
          {rulesMeta?.rulesPath && (
            <Chip>{rulesMeta.rulesPath}</Chip>
          )}
        </div>

        <div className="mt-2 pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              <span>Zero-Trust JWT Attacker Simulator (Live Emulator Rules Evaluation)</span>
            </div>
            {rulesMatrix?.verdict && (
              <StatusPill
                tone={
                  rulesMatrix.verdict === 'ZERO_TRUST_TENANT_ISOLATED' ||
                  rulesMatrix.verdict === 'ZERO_TRUST_LOCKED_ALL_DENIED'
                    ? 'emerald'
                    : 'amber'
                }
              >
                {rulesMatrix.verdict}
              </StatusPill>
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
            <Btn
              icon={Lock}
              onClick={handleVerifyRules}
              disabled={!running}
              busy={busy === 'VERIFY_FIRESTORE_RULES'}
              featureId="EMU_BTN_VERIFY_FS_RULES"
            >
              Run 4-Actor Zero-Trust Rules Matrix
            </Btn>
            <span className="text-[10px] text-zinc-500">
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
                    className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2 text-[11px] space-y-1"
                  >
                    <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {m.label}
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <StatusPill tone={goodOutcome ? 'emerald' : 'amber'}>
                        HTTP {m.httpStatus} {m.allowed ? 'ALLOWED' : 'DENIED'}
                      </StatusPill>
                      <span className="text-[10px] text-zinc-500">{m.latencyMs} ms</span>
                    </div>
                    <div className="text-[10px] text-zinc-500 truncate">
                      {m.method} as {m.actor}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

const SPANNER_SQL_TEMPLATES = [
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
    sql: `INSERT INTO FinAccount (id, owner, risk_tier) VALUES (1, 'Treasury Vault', 'LOW'), (2, 'Edge Gateway', 'HIGH')`,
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

function SpannerPanel({ run, busy, running, toast, liveWatchTick = 0 }) {
  const [instances, setInstances] = useState([]);
  const [databases, setDatabases] = useState([]);
  const [instanceId, setInstanceId] = useState('local-instance');
  const [databaseId, setDatabaseId] = useState('local-db');
  const [databaseDialect, setDatabaseDialect] = useState('GOOGLE_STANDARD_SQL');
  const [sql, setSql] = useState('SELECT 1 AS local_spanner_ready');
  const [result, setResult] = useState(null);
  const [sqlError, setSqlError] = useState(null);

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

  const refresh = useCallback(async () => {
    const data = await run('LIST_INSTANCES');
    if (data) {
      setInstances(data.instances || []);
      setDatabases(data.databases || []);
      if (data.databases?.[0]) {
        setInstanceId((cur) => cur || data.databases[0].instanceId);
        setDatabaseId((cur) => cur || data.databases[0].databaseId);
      }
    }
  }, [run]);

  useEffect(() => {
    if (running) refresh();
  }, [running, refresh]);

  useEffect(() => {
    if (liveWatchTick > 0 && running) refresh();
  }, [liveWatchTick, running, refresh]);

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
      toast(`Local Spanner ${data.databaseName} (${data.databaseDialect}) is ready.`);
      await refresh();
    }
  };

  const handleExecute = async () => {
    setSqlError(null);
    const data = await run(
      'EXECUTE_SQL',
      {
        instanceId: instanceId.trim() || undefined,
        databaseId: databaseId.trim() || undefined,
        sql,
      },
      {
        onError: (errData) => {
          setResult(null);
          setSqlError(errData);
        },
      }
    );
    if (data) {
      setResult(data);
      toast(`Local Spanner ${data.statementType} executed.`);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
      <Panel title="Bootstrap Local Instance & Database (GoogleSQL or PostgreSQL)" icon={Layers}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
          <div data-feature-id="EMU_OPT_SPANNER_DIALECT">
            <label className={LABEL_CLS}>SQL Dialect (SDK 595)</label>
            <select
              className={INPUT_CLS}
              value={databaseDialect}
              onChange={(e) => setDatabaseDialect(e.target.value)}
            >
              <option value="GOOGLE_STANDARD_SQL">GOOGLE_STANDARD_SQL</option>
              <option value="POSTGRESQL">POSTGRESQL (PG Interface)</option>
            </select>
          </div>
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={Layers}
            onClick={handleBootstrap}
            disabled={!running}
            busy={busy === 'BOOTSTRAP_INSTANCE_DB'}
            featureId="EMU_BTN_BOOTSTRAP_SPANNER"
          >
            Bootstrap Local Instance &amp; DB
          </Btn>
          <Btn
            icon={RefreshCw}
            onClick={refresh}
            disabled={!running}
            busy={busy === 'LIST_INSTANCES'}
            featureId="EMU_BTN_LIST_SPANNER_INSTANCES"
          >
            List Local Instances
          </Btn>
        </div>
        <div className="space-y-1">
          {instances.length === 0 && (
            <div className="text-[11px] text-zinc-500">
              No local Spanner instances yet.
            </div>
          )}
          {instances.map((i) => (
            <div
              key={i.name}
              className="text-[11px] text-zinc-700 dark:text-zinc-300 flex flex-wrap items-center gap-1.5"
            >
              <Chip>{i.instanceId}</Chip>
              <span className="text-zinc-500">databases:</span>
              {databases
                .filter((d) => d.instanceId === i.instanceId)
                .map((d) => (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => {
                      setInstanceId(d.instanceId);
                      setDatabaseId(d.databaseId);
                      setDatabaseDialect(d.databaseDialect || 'GOOGLE_STANDARD_SQL');
                      setSqlError(null);
                    }}
                    className={`px-1.5 py-0.5 rounded border text-[11px] cursor-pointer transition-colors ${
                      d.instanceId === instanceId && d.databaseId === databaseId
                        ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold'
                        : 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-900 hover:border-amber-500'
                    }`}
                  >
                    {d.databaseId} ({d.databaseDialect === 'POSTGRESQL' ? 'PG' : 'GoogleSQL'})
                  </button>
                ))}
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Execute Local SQL (Query, DDL, DML & Spanner Graph)" icon={Terminal}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-zinc-500">Target DB:</span>
            <Chip>
              {instanceId}/{databaseId}
            </Chip>
            <Chip tone={effectiveDialect === 'POSTGRESQL' ? 'amber' : 'green'}>
              {effectiveDialect === 'POSTGRESQL' ? 'POSTGRESQL' : 'GOOGLE_STANDARD_SQL'}
            </Chip>
          </div>
          {!activeDb && databases.length > 0 && (
            <span className="text-amber-600 dark:text-amber-400">
              Not bootstrapped yet — click a DB chip on the left or Bootstrap first
            </span>
          )}
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-1.5">
          {visibleTemplates.map((tpl) => (
            <Btn
              key={tpl.id}
              onClick={() => {
                setSql(tpl.sql);
                setSqlError(null);
              }}
              featureId={`EMU_BTN_SPANNER_TPL_${tpl.id}`}
            >
              {tpl.label}
            </Btn>
          ))}
        </div>
        <div>
          <label className={LABEL_CLS}>SQL / DDL Statement</label>
          <textarea
            rows={5}
            className={INPUT_CLS}
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            placeholder="SELECT 1"
          />
        </div>
        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={Play}
            onClick={handleExecute}
            disabled={!running || !sql.trim()}
            busy={busy === 'EXECUTE_SQL'}
            featureId="EMU_BTN_EXECUTE_LOCAL_SQL"
          >
            Execute Local SQL
          </Btn>
        </div>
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
        {result && (
          <div className="space-y-1.5">
            <div className="text-[11px] text-zinc-500">
              <Chip>{result.statementType}</Chip>
              {result.rowCount !== undefined && ` ${result.rowCount} row(s)`}
              {result.rowCountExact !== undefined &&
                ` ${result.rowCountExact} row(s) affected`}
              {result.statementsExecuted !== undefined &&
                ` ${result.statementsExecuted} DDL statement(s) applied`}
            </div>
            {(result.columns || []).length > 0 && (
              <div className="overflow-auto max-h-64 rounded-md border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-[11px]">
                  <thead className="bg-zinc-100 dark:bg-zinc-900">
                    <tr>
                      {result.columns.map((c) => (
                        <th
                          key={c.name}
                          className="text-left px-2 py-1 text-zinc-600 dark:text-zinc-400"
                        >
                          {c.name}
                          <span className="ml-1 text-zinc-400">{c.type}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(result.rows || []).map((r, idx) => (
                      <tr
                        key={idx}
                        className="border-t border-zinc-200 dark:border-zinc-800"
                      >
                        {result.columns.map((c) => (
                          <td
                            key={c.name}
                            className="px-2 py-1 text-zinc-800 dark:text-zinc-200"
                          >
                            {String(r[c.name])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Panel>
    </div>
  );
}

function BigtablePanel({
  run,
  busy,
  running,
  em,
  cbtInstalled,
  onInstallCbt,
  installingCbt,
  projectId,
  toast,
  copy,
  copiedKey,
  liveWatchTick = 0,
}) {
  const [probe, setProbe] = useState(null);
  const [instanceName, setInstanceName] = useState('local-bt');
  const [tables, setTables] = useState([]);
  const [newTable, setNewTable] = useState('events');
  const [newFamily, setNewFamily] = useState('cf1');
  const [writeTable, setWriteTable] = useState('events');
  const [writeFamily, setWriteFamily] = useState('cf1');
  const [rowKey, setRowKey] = useState('sensor#eu-west1#001');
  const [columnName, setColumnName] = useState('status');
  const [cellValue, setCellValue] = useState('HEALTHY_99_99');
  const [readPrefix, setReadPrefix] = useState('');
  const [scanData, setScanData] = useState(null);

  const port = em?.port;
  const inst = instanceName.trim() || 'local-bt';
  const proj = projectId || 'your-gcp-project';
  const cbtPrefix = `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port ?? '<port>'} cbt -project=${proj} -instance=${inst}`;
  const commands = [
    `${cbtPrefix} createtable ${newTable || 'events'}`,
    `${cbtPrefix} createfamily ${newTable || 'events'} ${newFamily || 'cf1'}`,
    `${cbtPrefix} set ${writeTable || 'events'} ${rowKey || 'row1'} ${writeFamily || 'cf1'}:${columnName || 'message'}=${cellValue || 'hello'}`,
    `${cbtPrefix} read ${writeTable || 'events'}`,
    `${cbtPrefix} ls`,
  ];

  const refreshTables = useCallback(async () => {
    if (!running || !cbtInstalled) return;
    const data = await run('LIST_TABLES', { instanceId: inst });
    if (data?.tables) {
      setTables(data.tables);
      if (data.tables[0]) {
        setWriteTable((cur) => cur || data.tables[0].tableName);
        if (data.tables[0].columnFamilies?.[0]) {
          setWriteFamily((cur) => cur || data.tables[0].columnFamilies[0]);
        }
      }
    }
  }, [run, running, cbtInstalled, inst]);

  useEffect(() => {
    if (running && cbtInstalled) {
      refreshTables();
    }
  }, [running, cbtInstalled, refreshTables]);

  useEffect(() => {
    if (liveWatchTick > 0 && running && cbtInstalled) {
      refreshTables();
    }
  }, [liveWatchTick, running, cbtInstalled, refreshTables]);

  const handleProbe = async () => {
    const data = await run('PROBE_PORT');
    if (data) {
      setProbe(data);
      toast(
        data.portOpen
          ? `Bigtable socket 127.0.0.1:${port} is open (${data.tcpRttMs} ms).`
          : `Bigtable socket 127.0.0.1:${port} is closed.`
      );
    }
  };

  const handleCreateTable = async () => {
    const data = await run('CREATE_TABLE_WITH_FAMILY', {
      instanceId: inst,
      tableName: newTable.trim(),
      familyName: newFamily.trim() || 'cf1',
    });
    if (data) {
      toast(`Created local Bigtable table "${data.tableName}" (family "${data.familyName}").`);
      setWriteTable(data.tableName);
      setWriteFamily(data.familyName);
      await refreshTables();
    }
  };

  const handlePutCell = async () => {
    const data = await run('PUT_CELL', {
      instanceId: inst,
      tableName: writeTable.trim(),
      familyName: writeFamily.trim(),
      rowKey: rowKey.trim(),
      column: columnName.trim(),
      value: cellValue,
    });
    if (data) {
      toast(`Wrote ${data.qualifier} to row "${data.rowKey}" in "${data.tableName}".`);
      const scan = await run('READ_ROWS', {
        instanceId: inst,
        tableName: writeTable.trim(),
        prefix: readPrefix.trim() || undefined,
      });
      if (scan) setScanData(scan);
    }
  };

  const handleReadRows = async (targetTbl) => {
    const tbl = (targetTbl || writeTable).trim();
    if (!tbl) return;
    const data = await run('READ_ROWS', {
      instanceId: inst,
      tableName: tbl,
      prefix: readPrefix.trim() || undefined,
    });
    if (data) {
      setScanData(data);
      toast(`Scanned ${data.count} row(s) from local Bigtable table "${tbl}".`);
    }
  };

  const handleDeleteTable = async (tblName) => {
    const data = await run('DELETE_TABLE', {
      instanceId: inst,
      tableName: tblName,
    });
    if (data) {
      toast(`Deleted local Bigtable table "${tblName}".`);
      if (scanData?.tableName === tblName) setScanData(null);
      await refreshTables();
    }
  };

  return (
    <div className="space-y-3">
      {!cbtInstalled && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 max-w-2xl">
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Official Google Cloud &ldquo;cbt&rdquo; CLI Component Not Installed Yet</span>
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
              Install <Chip>cbt</Chip> in 1 click to unlock interactive table creation, column-family management, cell writes, and live row scans against <Chip>BIGTABLE_EMULATOR_HOST</Chip>.
            </p>
          </div>
          <Btn
            variant="primary"
            icon={Download}
            busy={installingCbt}
            onClick={onInstallCbt}
            featureId="EMU_BTN_INSTALL_CBT"
          >
            Install cbt CLI Component
          </Btn>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <Panel title="Create Bigtable Table & Column Family (Live cbt)" icon={Table2}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className={LABEL_CLS}>Instance ID</label>
              <input
                className={INPUT_CLS}
                value={instanceName}
                onChange={(e) => setInstanceName(e.target.value)}
                placeholder="local-bt"
              />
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
            <div>
              <label className={LABEL_CLS}>Column Family</label>
              <input
                className={INPUT_CLS}
                value={newFamily}
                onChange={(e) => setNewFamily(e.target.value)}
                placeholder="cf1"
              />
            </div>
          </div>
          <div data-action-toolbar="true" className="flex flex-wrap gap-2">
            <Btn
              variant="primary"
              icon={PlusCircle}
              onClick={handleCreateTable}
              disabled={!running || !cbtInstalled || !newTable.trim()}
              busy={busy === 'CREATE_TABLE_WITH_FAMILY'}
              featureId="EMU_BTN_BT_CREATE_TABLE"
            >
              Create Table &amp; Family
            </Btn>
            <Btn
              icon={RefreshCw}
              onClick={refreshTables}
              disabled={!running || !cbtInstalled}
              busy={busy === 'LIST_TABLES'}
              featureId="EMU_BTN_BT_LIST_TABLES"
            >
              List Local Tables
            </Btn>
            <Btn
              icon={Wifi}
              onClick={handleProbe}
              busy={busy === 'PROBE_PORT'}
              featureId="EMU_BTN_PROBE_PORT"
              disabled={!running && !em}
            >
              Probe gRPC Port
            </Btn>
          </div>

          {probe && (
            <div className="text-[11px] text-zinc-700 dark:text-zinc-300 flex flex-wrap items-center gap-2">
              <StatusPill tone={probe.portOpen ? 'emerald' : 'zinc'}>
                {probe.portOpen ? 'gRPC SOCKET OPEN' : 'CLOSED'}
              </StatusPill>
              <span>RTT {fmtNum(probe.tcpRttMs, ' ms')}</span>
            </div>
          )}

          <div className="space-y-1.5">
            {tables.length === 0 && (
              <div className="text-[11px] text-zinc-500">
                {cbtInstalled
                  ? 'No local Bigtable tables yet.'
                  : 'Install cbt above to inspect local Bigtable tables.'}
              </div>
            )}
            {tables.map((t) => (
              <div
                key={t.tableName}
                className="rounded-md border border-zinc-200 dark:border-zinc-800 p-2 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <Chip>{t.tableName}</Chip>
                  <span className="text-zinc-500">
                    families: {(t.columnFamilies || []).join(', ') || 'none'}
                  </span>
                </div>
                <div data-action-toolbar="true" className="flex items-center gap-1.5">
                  <Btn
                    onClick={() => {
                      setWriteTable(t.tableName);
                      if (t.columnFamilies?.[0]) setWriteFamily(t.columnFamilies[0]);
                      handleReadRows(t.tableName);
                    }}
                    featureId="EMU_BTN_BT_SCAN_TABLE"
                  >
                    Scan Rows
                  </Btn>
                  <Btn
                    variant="danger"
                    icon={Trash2}
                    onClick={() => handleDeleteTable(t.tableName)}
                    busy={busy === 'DELETE_TABLE'}
                    featureId="EMU_BTN_BT_DELETE_TABLE"
                    ariaLabel={`Delete Table ${t.tableName}`}
                  >
                    Delete
                  </Btn>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Write Cell & Scan Wide-Column Rows" icon={Terminal}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className={LABEL_CLS}>Table</label>
              <input
                className={INPUT_CLS}
                value={writeTable}
                onChange={(e) => setWriteTable(e.target.value)}
                placeholder="events"
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Family</label>
              <input
                className={INPUT_CLS}
                value={writeFamily}
                onChange={(e) => setWriteFamily(e.target.value)}
                placeholder="cf1"
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Column</label>
              <input
                className={INPUT_CLS}
                value={columnName}
                onChange={(e) => setColumnName(e.target.value)}
                placeholder="status"
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Row Key</label>
              <input
                className={INPUT_CLS}
                value={rowKey}
                onChange={(e) => setRowKey(e.target.value)}
                placeholder="sensor#001"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className={LABEL_CLS}>Cell Value</label>
              <input
                className={INPUT_CLS}
                value={cellValue}
                onChange={(e) => setCellValue(e.target.value)}
                placeholder="HEALTHY"
              />
            </div>
            <div>
              <label className={LABEL_CLS}>Row Prefix Filter (optional)</label>
              <input
                className={INPUT_CLS}
                value={readPrefix}
                onChange={(e) => setReadPrefix(e.target.value)}
                placeholder="sensor#"
              />
            </div>
          </div>
          <div data-action-toolbar="true" className="flex flex-wrap gap-2">
            <Btn
              variant="primary"
              icon={Send}
              onClick={handlePutCell}
              disabled={!running || !cbtInstalled || !writeTable.trim() || !rowKey.trim()}
              busy={busy === 'PUT_CELL'}
              featureId="EMU_BTN_BT_PUT_CELL"
            >
              Write Cell
            </Btn>
            <Btn
              icon={Inbox}
              onClick={() => handleReadRows()}
              disabled={!running || !cbtInstalled || !writeTable.trim()}
              busy={busy === 'READ_ROWS'}
              featureId="EMU_BTN_BT_READ_ROWS"
            >
              Read Rows
            </Btn>
          </div>

          {scanData && (
            <div className="space-y-1.5">
              <div className="text-[11px] text-zinc-500">
                {scanData.count} row(s) scanned from <Chip>{scanData.tableName}</Chip>.
              </div>
              <div className="max-h-56 overflow-auto space-y-1.5">
                {(scanData.rows || []).map((r) => (
                  <div
                    key={r.rowKey}
                    className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2 text-[11px] space-y-1"
                  >
                    <div className="font-bold text-amber-700 dark:text-amber-300">
                      Row: {r.rowKey}
                    </div>
                    {(r.cells || []).map((c, idx) => (
                      <div
                        key={`${c.qualifier}-${idx}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-zinc-800 dark:text-zinc-200"
                      >
                        <span>
                          <Chip>{c.qualifier}</Chip> = {c.value}
                        </span>
                        <span className="text-[10px] text-zinc-500">{c.timestamp}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Equivalent cbt CLI Commands" icon={FileCode2}>
        <div className="space-y-1.5">
          {commands.map((cmd, idx) => (
            <div key={cmd} className="flex items-start gap-2">
              <Chip className="flex-1 break-all">{cmd}</Chip>
              <Btn
                icon={copiedKey === `cbt-${idx}` ? Check : Copy}
                onClick={() => copy(`cbt-${idx}`, cmd, 'Copied cbt command.')}
                featureId="EMU_BTN_COPY_CBT_COMMAND"
                ariaLabel={`Copy cbt Command ${idx + 1}`}
              >
                Copy
              </Btn>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * 6. AlloyDB Omni (PostgreSQL 18 — Local AlloyDB Express Twin via /usr/bin/psql)
 * ---------------------------------------------------------------------------- */

const OMNI_SQL_TEMPLATES = [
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

function AlloyDbOmniPanel({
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
}) {
  const [dbName, setDbName] = useState('postgres');
  const [dbUser, setDbUser] = useState('postgres');
  const [dbPassword, setDbPassword] = useState('localdevpass');
  const [introspection, setIntrospection] = useState(null);
  const [sql, setSql] = useState(OMNI_SQL_TEMPLATES[0].sql);
  const [sqlResult, setSqlResult] = useState(null);
  const [benchClients, setBenchClients] = useState('8');
  const [benchMode, setBenchMode] = useState('READ_ONLY');
  const [benchResult, setBenchResult] = useState(null);
  const [pgDumpText, setPgDumpText] = useState('');

  const port = em?.port || 5433;
  const activeRuntime = em?.runtimeMode || 'NATIVE_PG18';

  const handleIntrospect = useCallback(async () => {
    const data = await run('INTROSPECT_OMNI', { dbName, dbUser, dbPassword });
    if (data?.ok) {
      setIntrospection(data);
      toast(
        `Connected to ${data.serverInfo?.database || dbName} (PG ${
          data.serverInfo?.server_version || '18'
        }).`
      );
    }
  }, [run, dbName, dbUser, dbPassword, toast]);

  useEffect(() => {
    if (running && psqlInstalled) {
      handleIntrospect();
    }
  }, [running, psqlInstalled, handleIntrospect]);

  const handleExecutePsql = async () => {
    if (!sql.trim()) return;
    const data = await run('EXECUTE_PSQL', {
      dbName,
      dbUser,
      dbPassword,
      sql,
    });
    if (data?.ok) {
      setSqlResult(data);
      toast(
        data.columns && data.columns.length > 0
          ? `psql returned ${data.rowCount ?? (data.rows || []).length} row(s).`
          : 'PostgreSQL statement executed via /usr/bin/psql.'
      );
    }
  };

  const handleRunPgbench = async () => {
    const data = await run('RUN_PGBENCH', {
      dbName,
      dbUser,
      dbPassword,
      clients: Number(benchClients) || 8,
      durationSec: 2,
      benchMode,
    });
    if (data?.ok) {
      setBenchResult(data);
      toast(
        `pgbench (${data.benchMode}): ${data.tps ?? 'n/a'} TPS @ ${
          data.latencyAvgMs ?? 'n/a'
        } ms avg latency.`
      );
    }
  };

  const handleTopQueries = async () => {
    const data = await run('TOP_QUERIES_OMNI', { dbName, dbUser, dbPassword });
    if (data?.ok) {
      setSqlResult(data);
      toast(`Loaded ${data.rowCount ?? 0} hot query stats from pg_stat_statements.`);
    }
  };

  const handleExportPgDump = async () => {
    const data = await run('EXPORT_PG_DUMP', { dbName, dbUser, dbPassword });
    if (data?.ok) {
      setPgDumpText(data.ddl || '-- Empty schema');
      toast(
        `Exported live PostgreSQL ${
          introspection?.serverInfo?.server_version || ''
        } DDL via pg_dump (${dbName}).`
      );
    }
  };

  const cliConnCmd = `PGPASSWORD=${dbPassword} psql -h 127.0.0.1 -p ${port} -U ${dbUser} -d ${dbName}`;
  const livePgVer = introspection?.serverInfo?.server_version || null;

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <div className="font-bold text-zinc-900 dark:text-zinc-100 flex flex-wrap items-center gap-2">
            <span>
              {activeRuntime === 'NATIVE_PG18'
                ? `Zero-Daemon Native PostgreSQL ${livePgVer || '18'} Engine — Local AlloyDB Express Twin`
                : `AlloyDB Omni Container (google/alloydbomni:${
                    em?.omniImageTag || 'latest'
                  }${livePgVer ? ` · PG ${livePgVer}` : ''})`}
            </span>
            <StatusPill tone={psqlInstalled ? 'emerald' : 'amber'}>
              {psqlInstalled ? `psql ${psqlVersion || 'Ready'}` : 'psql Client Required'}
            </StatusPill>
            {pgbenchAvailable && <StatusPill tone="blue">pgbench Profiler Ready</StatusPill>}
          </div>
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
            Executes live wire-protocol SQL,{' '}
            {activeRuntime === 'DOCKER' ? (
              <>
                <Chip>alloydb_scann</Chip> + <Chip>vector</Chip>,{' '}
              </>
            ) : (
              <>
                <Chip>uuidv7()</Chip>,{' '}
              </>
            )}
            <Chip>pg_stat_statements</Chip>, <Chip>pgbench</Chip> TPS profiling, and{' '}
            <Chip>pg_dump</Chip> snapshots over <Chip>127.0.0.1:{port}</Chip>.
          </div>
        </div>
        {navigateStudio && (
          <Btn
            icon={ArrowRight}
            onClick={() => navigateStudio('ALLOYDB_STUDIO', 'LIVE_SQL_AND_OMNI')}
            featureId="EMU_BTN_OPEN_ALLOYDB_STUDIO_WB"
          >
            Open AlloyDB Mastery Studio
          </Btn>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Panel
          title={`Connection & Live PostgreSQL${
            livePgVer ? ` ${livePgVer}` : ''
          } Catalog Introspection`}
          icon={Layers}
          right={
            <Btn
              icon={RefreshCw}
              onClick={handleIntrospect}
              disabled={!running || !psqlInstalled}
              busy={busy === 'INTROSPECT_OMNI'}
              featureId="EMU_BTN_OMNI_INTROSPECT"
            >
              Introspect Catalog
            </Btn>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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

          <div className="flex items-center gap-2">
            <Chip className="flex-1 break-all">{cliConnCmd}</Chip>
            <Btn
              icon={copiedKey === 'omni-psql-cli' ? Check : Copy}
              onClick={() => copy('omni-psql-cli', cliConnCmd, 'Copied psql connection command.')}
              featureId="EMU_BTN_COPY_OMNI_PSQL"
            >
              Copy
            </Btn>
          </div>

          {introspection ? (
            <div className="space-y-2 text-[11px]">
              <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2 space-y-1">
                <div className="font-bold text-zinc-900 dark:text-zinc-100">
                  DB: {introspection.serverInfo?.database || dbName} | Server:{' '}
                  {introspection.serverInfo?.server_version || 'n/a'}
                </div>
                {introspection.serverInfo?.banner && (
                  <div className="text-[10px] text-zinc-500 break-words">
                    {introspection.serverInfo.banner}
                  </div>
                )}
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-zinc-500 mb-1">
                  Active Extensions ({(introspection.extensions || []).length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {(introspection.extensions || []).map((ext) => (
                    <Chip key={ext.extname}>
                      {ext.extname} v{ext.extversion}
                    </Chip>
                  ))}
                  {(introspection.extensions || []).length === 0 && (
                    <span className="text-zinc-500">No extensions returned.</span>
                  )}
                </div>
              </div>
              {(introspection.availableExtensions || []).length > 0 && (
                <div>
                  <div className="text-[10px] uppercase font-bold text-zinc-500 mb-1">
                    1-Click Enable Available PG 18 Extensions
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {introspection.availableExtensions.map((ae) => (
                      <button
                        key={ae.name}
                        type="button"
                        data-feature-id="EMU_BTN_OMNI_ENABLE_EXT"
                        data-omni-ext={ae.name}
                        onClick={() =>
                          setSql(
                            `CREATE EXTENSION IF NOT EXISTS "${ae.name}";\nSELECT extname, extversion FROM pg_extension ORDER BY extname;`
                          )
                        }
                        className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500 bg-white dark:bg-zinc-900 text-[10px] text-zinc-700 dark:text-zinc-300 cursor-pointer"
                      >
                        + {ae.name} ({ae.installed_version || ae.default_version})
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="text-[10px] uppercase font-bold text-zinc-500 mb-1">
                  User Tables ({(introspection.tables || []).length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {(introspection.tables || []).map((t) => (
                    <Chip key={`${t.table_schema}.${t.table_name}`}>
                      {t.table_schema}.{t.table_name}
                    </Chip>
                  ))}
                  {(introspection.tables || []).length === 0 && (
                    <span className="text-zinc-500">
                      No user tables yet — run a template or Clone Cloud Schema.
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-zinc-500">
              {running
                ? 'Click Introspect Catalog to list live PostgreSQL 18 extensions and user schemas.'
                : 'Start the PG 18 / AlloyDB Omni engine above to introspect live extensions and tables.'}
            </div>
          )}
        </Panel>

        <Panel title="Interactive PostgreSQL 18 SQL Runner & Hot-Query Inspector" icon={Terminal}>
          <div className="flex flex-wrap gap-1.5">
            {OMNI_SQL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSql(tpl.sql)}
                data-feature-id={`EMU_BTN_OMNI_TPL_${tpl.id}`}
                className="px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 hover:border-amber-500/60 bg-zinc-50 dark:bg-zinc-900 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer transition"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          <div>
            <label className={LABEL_CLS}>PostgreSQL 18 SQL / DDL / EXPLAIN</label>
            <textarea
              rows={5}
              className={INPUT_CLS}
              value={sql}
              onChange={(e) => setSql(e.target.value)}
            />
          </div>

          <div data-action-toolbar="true" className="flex flex-wrap gap-2">
            <Btn
              variant="primary"
              icon={Play}
              onClick={handleExecutePsql}
              disabled={!running || !psqlInstalled || !sql.trim()}
              busy={busy === 'EXECUTE_PSQL'}
              featureId="EMU_BTN_OMNI_EXEC_PSQL"
            >
              Execute via /usr/bin/psql
            </Btn>
            <Btn
              icon={Activity}
              onClick={handleTopQueries}
              disabled={!running || !psqlInstalled}
              busy={busy === 'TOP_QUERIES_OMNI'}
              featureId="EMU_BTN_OMNI_TOP_QUERIES"
            >
              pg_stat_statements Hot Queries
            </Btn>
            {pgDumpAvailable && (
              <Btn
                icon={FileCode2}
                onClick={handleExportPgDump}
                disabled={!running}
                busy={busy === 'EXPORT_PG_DUMP'}
                featureId="EMU_BTN_OMNI_PG_DUMP"
              >
                Export pg_dump DDL
              </Btn>
            )}
          </div>

          {sqlResult && (
            <div className="space-y-1.5">
              {Array.isArray(sqlResult.columns) && sqlResult.columns.length > 0 ? (
                <div className="max-h-56 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800">
                  <table className="w-full text-[11px]">
                    <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
                      <tr>
                        {sqlResult.columns.map((c) => (
                          <th key={c.name} className="text-left px-2 py-1">
                            {c.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {(sqlResult.rows || []).map((row, idx) => (
                        <tr
                          key={idx}
                          className="border-t border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                        >
                          {sqlResult.columns.map((c) => (
                            <td key={c.name} className="px-2 py-1 break-all">
                              {String(row[c.name] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <JsonBlock value={sqlResult.commandOutput || sqlResult.rawStdout || sqlResult} />
              )}
            </div>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Panel
          title="Live pgbench TPS & Latency Micro-Benchmark (127.0.0.1)"
          icon={Gauge}
          right={
            benchResult?.tps ? (
              <StatusPill tone="emerald">{benchResult.tps.toLocaleString()} TPS</StatusPill>
            ) : null
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div data-feature-id="EMU_OPT_PGBENCH_CLIENTS">
              <label className={LABEL_CLS}>Concurrent Clients (-c)</label>
              <select
                className={INPUT_CLS}
                value={benchClients}
                onChange={(e) => setBenchClients(e.target.value)}
              >
                <option value="4">4 Concurrent Clients</option>
                <option value="8">8 Concurrent Clients</option>
                <option value="16">16 Concurrent Clients</option>
              </select>
            </div>
            <div data-feature-id="EMU_OPT_PGBENCH_PROFILE">
              <label className={LABEL_CLS}>Benchmark Profile</label>
              <select
                className={INPUT_CLS}
                value={benchMode}
                onChange={(e) => setBenchMode(e.target.value)}
              >
                <option value="READ_ONLY">SELECT-Only Point Lookups (-S)</option>
                <option value="TPC_B">TPC-B Read/Write ACID Mix</option>
              </select>
            </div>
          </div>
          <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
            <Btn
              variant="primary"
              icon={Gauge}
              onClick={handleRunPgbench}
              disabled={!running || !pgbenchAvailable}
              busy={busy === 'RUN_PGBENCH'}
              featureId="EMU_BTN_OMNI_PGBENCH"
            >
              Run 2s Live pgbench Stress Test
            </Btn>
            <span className="text-[10px] text-zinc-500">
              Auto-initializes scale=1 (100,000 pgbench_accounts rows) on first run
            </span>
          </div>
          {benchResult && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-xs">
              <div>
                <div className="text-[10px] uppercase text-zinc-500">Throughput</div>
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  {benchResult.tps?.toLocaleString() ?? 'n/a'} TPS
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-zinc-500">Avg Latency</div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100">
                  {benchResult.latencyAvgMs ?? 'n/a'} ms
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-zinc-500">Transactions</div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100">
                  {benchResult.transactionsProcessed?.toLocaleString() ?? 'n/a'}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-zinc-500">Conn Setup</div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100">
                  {benchResult.initialConnMs ?? 'n/a'} ms
                </div>
              </div>
            </div>
          )}
        </Panel>

        <Panel
          title="Portable PostgreSQL 18 Schema Snapshot (pg_dump --schema-only)"
          icon={FileCode2}
          right={
            pgDumpText ? (
              <Btn
                icon={copiedKey === 'omni-pgdump' ? Check : Copy}
                onClick={() => copy('omni-pgdump', pgDumpText, 'Copied pg_dump DDL snapshot.')}
                featureId="EMU_BTN_COPY_PGDUMP"
              >
                Copy DDL
              </Btn>
            ) : null
          }
        >
          <pre className="h-40 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
            {pgDumpText ||
              'Click "Export pg_dump DDL" above to extract clean, owner-free PostgreSQL 18 DDL ready for Cloud AlloyDB Express.'}
          </pre>
        </Panel>
      </div>
    </div>
  );
}

/* ============================================================================
 * Main Studio
 * ============================================================================ */

export default function LocalCloudEmulatorsStudio({
  projectId,
  initialSubTab = 'FLEET_CONTROL',
  subTabNonce = 0,
  onSubTabChange,
  onShowToast,
  onShowError,
  onNavigateStudio,
  onNavigateTab,
  onRunInShell,
}) {
  const navigateStudio = onNavigateStudio || onNavigateTab;
  const [activeSubTab, setActiveSubTab] = useState(() =>
    initialSubTab && SUB_TABS.some((t) => t.id === initialSubTab)
      ? initialSubTab
      : 'FLEET_CONTROL'
  );

  useEffect(() => {
    if (initialSubTab && SUB_TABS.some((t) => t.id === initialSubTab)) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab, subTabNonce]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState('');
  const [portDraft, setPortDraft] = useState({});
  const [runtimeDraft, setRuntimeDraft] = useState({});
  const [storeOnDiskDraft, setStoreOnDiskDraft] = useState({});
  const [faultInjectionDraft, setFaultInjectionDraft] = useState(false);
  const [firestoreEditionDraft, setFirestoreEditionDraft] = useState('standard');
  const [omniTagDraft, setOmniTagDraft] = useState('18.4.0');
  const [smokeReport, setSmokeReport] = useState(null);
  const [sdkMatrix, setSdkMatrix] = useState(null);
  const [sdkReleaseNotes, setSdkReleaseNotes] = useState(null);
  const [sdkReleaseLoading, setSdkReleaseLoading] = useState(true);
  const [sdkReleaseError, setSdkReleaseError] = useState('');

  useEffect(() => {
    let cancelled = false;
    axios
      .get('/api/sdk/version-matrix')
      .then((res) => {
        if (!cancelled && res.data?.coreVersion) setSdkMatrix(res.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setSdkReleaseLoading(true);
    setSdkReleaseError('');
    axios
      .get('/api/gcloud-lab/release-notes', { signal: controller.signal })
      .then((res) => {
        if (res.data?.ok || res.data?.sdkVersion || res.data?.components) {
          setSdkReleaseNotes(res.data);
        } else {
          setSdkReleaseError('SDK release notes payload unavailable.');
        }
      })
      .catch((err) => {
        if (
          controller.signal.aborted ||
          err?.code === 'ERR_CANCELED' ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError'
        ) {
          return;
        }
        setSdkReleaseError(
          errorText(err, 'Local SDK release notes endpoint is currently unavailable.')
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setSdkReleaseLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, []);
  const [remediation, setRemediation] = useState({});
  const [probeResults, setProbeResults] = useState({});
  const [copiedKey, setCopiedKey] = useState(null);
  const [openConnectCards, setOpenConnectCards] = useState({});
  const [connectTabByType, setConnectTabByType] = useState({});
  const [workbenchType, setWorkbenchType] = useState('PUBSUB');
  const [cloneResults, setCloneResults] = useState({});
  const [envFormat, setEnvFormat] = useState('bash');
  const [logType, setLogType] = useState('PUBSUB');
  const [logData, setLogData] = useState(null);
  const [logsAuto, setLogsAuto] = useState(false);
  const [logBusy, setLogBusy] = useState(false);
  const [pipelineWorkload, setPipelineWorkload] = useState('global-payment-settlement');
  const [pipelineAmount, setPipelineAmount] = useState('249.50');
  const [pipelineRegion, setPipelineRegion] = useState('europe-west1');
  const [pipelineAutoStart, setPipelineAutoStart] = useState(true);
  const [pipelineReport, setPipelineReport] = useState(null);
  const [harnessData, setHarnessData] = useState(null);
  const [harnessFormat, setHarnessFormat] = useState('nodeTestEsm');
  const [showRuntimeGuide, setShowRuntimeGuide] = useState(true);
  const [resetEpoch, setResetEpoch] = useState({});
  const [liveWatch, setLiveWatch] = useState(false);
  const [liveWatchTick, setLiveWatchTick] = useState(0);
  const omniTagTouchedRef = useRef(false);
  const logRef = useRef(null);
  const activeProjectRef = useRef(projectId);
  const overviewAbortRef = useRef(null);
  const logsAbortRef = useRef(null);
  const liveWatchInFlightRef = useRef(false);

  useEffect(() => {
    activeProjectRef.current = projectId;
    return () => {
      overviewAbortRef.current?.abort();
      logsAbortRef.current?.abort();
    };
  }, [projectId]);

  const toast = useCallback(
    (msg) => {
      if (onShowToast && msg) onShowToast(msg);
    },
    [onShowToast]
  );

  const base = `/api/project/${encodeURIComponent(projectId || '')}/emulators`;

  const emulators = useMemo(() => overview?.emulators || [], [overview]);
  const byType = useMemo(
    () => Object.fromEntries(emulators.map((e) => [e.emulatorType, e])),
    [emulators]
  );

  /* ---------------- Overview ---------------- */

  const fetchOverview = useCallback(
    async (silent = false, refresh = false) => {
      if (!projectId) return;
      const reqProject = projectId;
      overviewAbortRef.current?.abort();
      const controller = new AbortController();
      overviewAbortRef.current = controller;
      if (!silent) setLoading(true);
      try {
        const res = await axios.get(
          `/api/project/${encodeURIComponent(reqProject)}/emulators/overview${
            refresh ? '?refresh=1' : ''
          }`,
          { signal: controller.signal }
        );
        if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
        setOverview(res.data);
        setLoadError('');
        setPortDraft((prev) => {
          const next = { ...prev };
          (res.data?.emulators || []).forEach((e) => {
            if (!next[e.emulatorType]) {
              next[e.emulatorType] = {
                port: String(e.port ?? ''),
                restPort: e.restPort ? String(e.restPort) : '',
              };
            }
          });
          return next;
        });
        setStoreOnDiskDraft((prev) => {
          const next = { ...prev };
          (res.data?.emulators || []).forEach((e) => {
            if (next[e.emulatorType] === undefined) {
              next[e.emulatorType] = Boolean(e.storeOnDisk || e.diskSnapshotAvailable);
            }
            if (e.emulatorType === 'SPANNER' && e.enableFaultInjection !== undefined) {
              setFaultInjectionDraft((cur) =>
                e.status === 'RUNNING' ? Boolean(e.enableFaultInjection) : cur
              );
            }
            if (e.emulatorType === 'FIRESTORE' && e.firestoreEdition) {
              setFirestoreEditionDraft((cur) =>
                e.status === 'RUNNING' ? e.firestoreEdition : cur
              );
            }
            if (e.emulatorType === 'ALLOYDB_OMNI' && e.omniImageTag) {
              setOmniTagDraft((cur) =>
                e.status === 'RUNNING' || !omniTagTouchedRef.current
                  ? e.omniImageTag
                  : cur
              );
            }
          });
          return next;
        });
      } catch (err) {
        if (
          controller.signal.aborted ||
          isCancelled(err) ||
          err?.code === 'ERR_CANCELED' ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          activeProjectRef.current !== reqProject
        ) {
          return;
        }
        const msg = errorText(err, 'Failed to load local emulator fleet.');
        setLoadError(msg);
        if (!silent && onShowError) onShowError(msg);
      } finally {
        if (!silent && !controller.signal.aborted && activeProjectRef.current === reqProject) {
          setLoading(false);
        }
      }
    },
    [projectId, onShowError]
  );

  useEffect(() => {
    omniTagTouchedRef.current = false;
    setLiveWatch(false);
    setLiveWatchTick(0);
    setOverview(null);
    setPortDraft({});
    setRemediation({});
    setProbeResults({});
    setCloneResults({});
    setLogData(null);
    fetchOverview();
  }, [projectId, fetchOverview]);

  useEffect(() => {
    const onOpen = (ev) => {
      const detail = ev?.detail || {};
      if (detail.subTab && SUB_TABS.some((t) => t.id === detail.subTab)) {
        setActiveSubTab(detail.subTab);
        onSubTabChange?.(detail.subTab);
      }
      if (detail.emulatorType && EMULATOR_META[detail.emulatorType]) {
        setWorkbenchType(detail.emulatorType);
        setLogType(detail.emulatorType);
      }
    };
    window.addEventListener('cloudpulse:open-local-emulators', onOpen);
    return () =>
      window.removeEventListener('cloudpulse:open-local-emulators', onOpen);
  }, []);

  /* ---------------- Copy ---------------- */

  const copy = useCallback(
    (key, text, label = 'Copied to clipboard.') => {
      navigator.clipboard?.writeText(String(text || ''));
      setCopiedKey(key);
      toast(label);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1800);
    },
    [toast]
  );

  /* ---------------- Fleet actions ---------------- */

  const setRemed = (type, value) =>
    setRemediation((prev) => ({ ...prev, [type]: value }));

  const handleStart = async (type) => {
    const em = byType[type];
    const d = portDraft[type] || {};
    setBusy(`start-${type}`);
    setRemed(type, null);
    try {
      const res = await axios.post(`${base}/start`, {
        emulatorType: type,
        port: Number(d.port) || em?.port,
        restPort:
          type === 'SPANNER' ? Number(d.restPort) || em?.restPort : undefined,
        runtimeMode:
          runtimeDraft[type] ||
          em?.runtimeMode ||
          (type === 'ALLOYDB_OMNI'
            ? host.containerRuntimeAvailable
              ? 'DOCKER'
              : 'NATIVE_PG18'
            : 'GCLOUD_CLI'),
        storeOnDisk: Boolean(storeOnDiskDraft[type]),
        enableFaultInjection: type === 'SPANNER' ? Boolean(faultInjectionDraft) : undefined,
        firestoreEdition: type === 'FIRESTORE' ? firestoreEditionDraft : undefined,
        omniImageTag: type === 'ALLOYDB_OMNI' ? omniTagDraft : undefined,
      });
      toast(res.data?.message || `${EMULATOR_META[type].short} emulator started.`);
      await fetchOverview(true);
      if (activeSubTab === 'ENV_AND_LOGS' && logType === type) {
        fetchLogs(type);
      }
    } catch (err) {
      if (isCancelled(err)) return;
      const data = err.response?.data || {};
      setRemed(type, {
        error: errorText(err, 'Failed to start local emulator.'),
        cmd: data.manualInstallCmd || data.installCommand || '',
        stderrTail: data.stderrTail || '',
      });
      toast(errorText(err, 'Failed to start local emulator.'));
    } finally {
      setBusy('');
    }
  };

  const handleStartAll = async () => {
    setBusy('start-all');
    try {
      const res = await axios.post(`${base}/start`, {
        startAll: true,
      });
      toast(res.data?.message || 'Started installed local emulators.');
      await fetchOverview(true);
    } catch (err) {
      if (!isCancelled(err)) {
        toast(errorText(err, 'Failed to start all local emulators.'));
      }
    } finally {
      setBusy('');
    }
  };

  const handleRunSmokeTest = async () => {
    setBusy('smoke-test');
    try {
      const res = await axios.post(`${base}/smoke-test`, {});
      setSmokeReport(res.data);
      toast(
        `Local roundtrip smoke verified: ${res.data?.passedCount ?? 0}/${
          res.data?.testedCount ?? 0
        } running emulator(s) passed.`
      );
    } catch (err) {
      if (!isCancelled(err)) {
        toast(errorText(err, 'Local roundtrip smoke test failed.'));
      }
    } finally {
      setBusy('');
    }
  };

  const handlePullContainerImage = async (type, tagOverride) => {
    const em = byType[type];
    const isOmni = type === 'ALLOYDB_OMNI';
    const cleanTag = String(tagOverride || omniTagDraft || 'latest').trim();
    const isSharedBundle =
      em?.dockerPackagingTrack === 'SHARED_CLOUDSDK_EMULATORS_BUNDLE';
    const targetImg = isOmni
      ? `google/alloydbomni:${cleanTag}`
      : em?.dockerImage || 'container image';
    setBusy(isSharedBundle ? 'pull-shared-sdk' : `pull-${type}`);
    setRemed(type, null);
    try {
      const res = await axios.post(`${base}/pull-image`, {
        emulatorType: type,
        omniImageTag: isOmni ? cleanTag : undefined,
      });
      toast(
        res.data?.message ||
          `Pulled ${targetImg}${
            isSharedBundle
              ? ' (now ready for Pub/Sub, Firestore, Datastore & Bigtable).'
              : ' into local cache.'
          }`
      );
      await fetchOverview(true, true);
    } catch (err) {
      if (isCancelled(err)) return;
      const data = err.response?.data || {};
      setRemed(type, {
        error: errorText(err, `Failed to pull ${targetImg}.`),
        cmd:
          data.manualPullCmd ||
          `${host.containerRuntimeBin || 'docker'} pull ${targetImg}`,
        stderrTail: data.stderrTail || '',
      });
      toast(errorText(err, `Failed to pull ${targetImg}.`));
    } finally {
      setBusy('');
    }
  };

  const handleInstallComponentId = async (componentId, targetKey = 'BIGTABLE') => {
    if (!componentId) return;
    setBusy(`install-${componentId}`);
    setRemed(targetKey, null);
    try {
      const res = await axios.post(`${base}/install-component`, {
        componentId,
      });
      toast(res.data?.message || `Installed ${componentId}.`);
      await fetchOverview(true, true);
    } catch (err) {
      if (isCancelled(err)) return;
      const data = err.response?.data || {};
      setRemed(targetKey, {
        error: errorText(err, `Failed to install ${componentId}.`),
        cmd: data.manualInstallCmd || data.installCommand || '',
        stderrTail: '',
      });
      toast(errorText(err, `Failed to install ${componentId}.`));
    } finally {
      setBusy('');
    }
  };

  const bumpResetEpoch = useCallback((types) => {
    setResetEpoch((prev) => {
      const next = { ...prev };
      for (const t of types) {
        next[t] = (next[t] || 0) + 1;
      }
      return next;
    });
  }, []);

  const getRuntimeConfig = useCallback(
    (type) => {
      const em = byType[type];
      const hostInfo = overview?.hostReadiness || {};
      const isOmni = type === 'ALLOYDB_OMNI';
      const cachedOmniMap = isOmni
        ? Object.fromEntries(
            (em?.cachedOmniImages || []).map((img) => [img.tag, img.size || 'cached'])
          )
        : {};
      const selectedOmniCachedSize = isOmni ? cachedOmniMap[omniTagDraft] || null : null;
      const mode =
        runtimeDraft[type] ||
        em?.runtimeMode ||
        (isOmni
          ? hostInfo.containerRuntimeAvailable && (em?.omniImageCached || selectedOmniCachedSize)
            ? 'DOCKER'
            : hostInfo.nativePostgresAvailable
              ? 'NATIVE_PG18'
              : 'DOCKER'
          : 'GCLOUD_CLI');
      const activeDockerImage = isOmni
        ? `google/alloydbomni:${omniTagDraft}`
        : em?.dockerImage || '';
      const activeDockerCached = isOmni
        ? Boolean(selectedOmniCachedSize)
        : Boolean(em?.dockerImageCached);
      const activeDockerCachedSize = isOmni
        ? selectedOmniCachedSize
        : em?.dockerImageCachedSize || null;
      const isSharedSdkBundle =
        em?.dockerPackagingTrack === 'SHARED_CLOUDSDK_EMULATORS_BUNDLE';
      const pullBusy =
        busy === `pull-${type}` || (isSharedSdkBundle && busy === 'pull-shared-sdk');
      const startBlocked = isOmni
        ? mode === 'DOCKER'
          ? !hostInfo.containerRuntimeAvailable || !activeDockerCached
          : !hostInfo.nativePostgresAvailable
        : mode === 'DOCKER'
          ? !hostInfo.containerRuntimeAvailable || !activeDockerCached
          : !em?.componentInstalled;
      const startBlockedTitle = startBlocked
        ? mode === 'DOCKER' && !activeDockerCached
          ? `Pull ${activeDockerImage} first (1 click) or switch Runtime Mode to ${
              isOmni ? 'NATIVE_PG18' : 'GCLOUD_CLI'
            }`
          : isOmni
            ? 'Install Docker/Podman or PostgreSQL 18 on host to launch AlloyDB twin'
            : 'Install the SDK component or switch Runtime Mode to DOCKER first'
        : undefined;
      return {
        isOmni,
        cachedOmniMap,
        selectedOmniCachedSize,
        mode,
        activeDockerImage,
        activeDockerCached,
        activeDockerCachedSize,
        isSharedSdkBundle,
        pullBusy,
        startBlocked,
        startBlockedTitle,
      };
    },
    [byType, overview, omniTagDraft, runtimeDraft, busy]
  );

  const handleStop = async (type) => {
    setBusy(`stop-${type}`);
    try {
      const res = await axios.post(`${base}/stop`, { emulatorType: type });
      toast(res.data?.message || `${EMULATOR_META[type].short} emulator stopped.`);
      await fetchOverview(true);
      bumpResetEpoch([type]);
      if (activeSubTab === 'ENV_AND_LOGS' && logType === type) {
        fetchLogs(type);
      }
    } catch (err) {
      if (!isCancelled(err)) toast(errorText(err, 'Failed to stop emulator.'));
    } finally {
      setBusy('');
    }
  };

  const handleStopAll = async () => {
    setBusy('stop-all');
    try {
      const res = await axios.post(`${base}/stop`, { stopAll: true });
      toast(`Stopped ${(res.data?.stopped || []).length} running local emulator(s).`);
      await fetchOverview(true);
      bumpResetEpoch(EMULATOR_ORDER);
    } catch (err) {
      if (!isCancelled(err)) toast(errorText(err, 'Failed to stop emulators.'));
    } finally {
      setBusy('');
    }
  };

  const handleReset = async (type) => {
    setBusy(`reset-${type}`);
    try {
      const res = await axios.post(`${base}/reset-data`, { emulatorType: type });
      toast(
        `${EMULATOR_META[type].short} local state purged${
          res.data?.restarted ? ' and emulator restarted' : ''
        }.`
      );
      if (res.data?.restartError) {
        setRemed(type, { error: res.data.restartError, cmd: '', stderrTail: '' });
      }
      await fetchOverview(true);
      bumpResetEpoch([type]);
      if (activeSubTab === 'ENV_AND_LOGS' && logType === type) {
        fetchLogs(type);
      }
    } catch (err) {
      if (!isCancelled(err)) toast(errorText(err, 'Failed to reset emulator state.'));
    } finally {
      setBusy('');
    }
  };

  const handleInstall = async (type) => {
    const em = byType[type];
    if (!em?.componentId) return;
    setBusy(`install-${type}`);
    setRemed(type, null);
    try {
      const res = await axios.post(`${base}/install-component`, {
        componentId: em.componentId,
      });
      toast(res.data?.message || `Installed ${em.componentId}.`);
      await fetchOverview(true, true);
    } catch (err) {
      if (isCancelled(err)) return;
      const data = err.response?.data || {};
      setRemed(type, {
        error: errorText(err, 'Failed to install SDK component.'),
        cmd: data.manualInstallCmd || data.installCommand || '',
        stderrTail: '',
      });
      toast(errorText(err, 'Failed to install SDK component.'));
    } finally {
      setBusy('');
    }
  };

  const callWorkbench = useCallback(
    async (type, action, extra = {}) => {
      const em = byType[type];
      const drafted = portDraft[type] || {};
      const res = await axios.post(`${base}/workbench`, {
        emulatorType: type,
        action,
        port: Number(drafted.port) || em?.port,
        restPort:
          type === 'SPANNER'
            ? Number(drafted.restPort) || em?.restPort || undefined
            : undefined,
        ...extra,
      });
      return res.data;
    },
    [base, byType, portDraft]
  );

  const handleProbe = async (type) => {
    setBusy(`probe-${type}`);
    try {
      const data = await callWorkbench(type, 'PROBE_PORT');
      setProbeResults((prev) => ({ ...prev, [type]: data }));
      toast(
        data.portOpen
          ? `${EMULATOR_META[type].short} ${data.hostPort} is open (${data.tcpRttMs} ms).`
          : `${EMULATOR_META[type].short} ${data.hostPort} is closed.`
      );
    } catch (err) {
      if (!isCancelled(err)) toast(errorText(err, 'TCP probe failed.'));
    } finally {
      setBusy('');
    }
  };

  const openWorkbench = (type) => {
    setWorkbenchType(type);
    setActiveSubTab('LIVE_WORKBENCH');
    onSubTabChange?.('LIVE_WORKBENCH');
  };

  const handleClone = async (type) => {
    setBusy(`clone-${type}`);
    try {
      const res = await axios.post(`${base}/clone-cloud-schema`, {
        emulatorType: type,
      });
      setCloneResults((prev) => ({ ...prev, [type]: res.data }));
      toast(res.data?.summary || 'Cloud schema cloned into local emulator.');
    } catch (err) {
      if (isCancelled(err)) return;
      setCloneResults((prev) => ({
        ...prev,
        [type]: { ok: false, error: errorText(err, 'Clone failed.') },
      }));
      toast(errorText(err, 'Failed to clone cloud schema.'));
    } finally {
      setBusy('');
    }
  };

  const handleRunPipeline = async () => {
    setBusy('arch-pipeline');
    try {
      const res = await axios.post(`${base}/architecture-pipeline`, {
        workloadName: pipelineWorkload.trim() || 'global-payment-settlement',
        amountUsd: Number(pipelineAmount) || 249.5,
        region: pipelineRegion.trim() || 'europe-west1',
        autoStartMissing: Boolean(pipelineAutoStart),
      });
      setPipelineReport(res.data);
      toast(
        `6-Engine Pipeline (${res.data?.txId}): ${res.data?.passedStagesCount}/${res.data?.activeStagesCount} active stages verified in ${res.data?.totalElapsedMs} ms.`
      );
      if (pipelineAutoStart) await fetchOverview(true);
    } catch (err) {
      if (!isCancelled(err)) {
        toast(errorText(err, 'Failed to run 6-engine local pipeline.'));
      }
    } finally {
      setBusy('');
    }
  };

  const fetchHarness = useCallback(async () => {
    if (!projectId) return;
    try {
      const res = await axios.get(`${base}/test-harness`);
      setHarnessData(res.data?.harnesses || null);
    } catch (err) {
      if (!isCancelled(err)) {
        toast(errorText(err, 'Failed to load CI/CD test harness.'));
      }
    }
  }, [base, projectId, toast]);

  useEffect(() => {
    if (activeSubTab === 'PIPELINE_AND_CHAOS' && !harnessData) {
      fetchHarness();
    }
  }, [activeSubTab, harnessData, fetchHarness]);

  /* ---------------- Logs ---------------- */

  const fetchLogs = useCallback(
    async (type, silent = false) => {
      if (!projectId) return;
      const reqProject = projectId;
      logsAbortRef.current?.abort();
      const controller = new AbortController();
      logsAbortRef.current = controller;
      if (!silent) setLogBusy(true);
      try {
        const res = await axios.get(`${base}/${type}/logs`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
        setLogData(res.data);
      } catch (err) {
        if (
          controller.signal.aborted ||
          err?.code === 'ERR_CANCELED' ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          activeProjectRef.current !== reqProject
        ) {
          return;
        }
        if (!silent && !isCancelled(err)) {
          toast(errorText(err, 'Failed to read emulator logs.'));
        }
      } finally {
        if (!silent && !controller.signal.aborted && activeProjectRef.current === reqProject) {
          setLogBusy(false);
        }
      }
    },
    [base, projectId, toast]
  );

  useEffect(() => {
    if (activeSubTab !== 'ENV_AND_LOGS') return undefined;
    fetchLogs(logType);
    if (!logsAuto) return undefined;
    const id = setInterval(() => fetchLogs(logType, true), 3000);
    return () => clearInterval(id);
  }, [activeSubTab, logType, logsAuto, fetchLogs]);

  useEffect(() => {
    if (!liveWatch || !projectId) return undefined;
    const id = setInterval(async () => {
      if (liveWatchInFlightRef.current) return;
      liveWatchInFlightRef.current = true;
      try {
        const tasks = [fetchOverview(true)];
        if (activeSubTab === 'ENV_AND_LOGS' && !logsAuto) {
          tasks.push(fetchLogs(logType, true));
        } else if (activeSubTab === 'LIVE_WORKBENCH') {
          setLiveWatchTick((t) => t + 1);
        }
        await Promise.allSettled(tasks);
      } finally {
        liveWatchInFlightRef.current = false;
      }
    }, 2000);
    return () => {
      clearInterval(id);
      liveWatchInFlightRef.current = false;
    };
  }, [liveWatch, projectId, activeSubTab, logType, logsAuto, fetchOverview, fetchLogs]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logData]);

  /* ---------------- Derived ---------------- */

  const host = overview?.hostReadiness || {};
  const activeCount = overview?.activeCount || 0;
  const burnTotal = emulators.reduce(
    (sum, e) => sum + (Number(e.localBurnUsdPerHr) || 0),
    0
  );
  const assets = overview?.cloudAssets || {};
  const counts = assets.counts || {};
  const apiStatus = assets.apiStatus || {};
  const bundle = overview?.envExportBundle || {};

  const sdkBinaryMatrixData = useMemo(() => {
    const components = sdkReleaseNotes?.components || {};
    const rows = SDK_BINARY_MATRIX_KEYS.map((item) => ({
      ...item,
      version: components[item.id] || null,
    }));
    const installedCount = rows.filter((r) => Boolean(r.version)).length;
    const latestRelease = Array.isArray(sdkReleaseNotes?.releases)
      ? sdkReleaseNotes.releases[0] || null
      : null;

    const highlightedNotes = [];
    const otherNotes = [];
    if (latestRelease && Array.isArray(latestRelease.sections)) {
      latestRelease.sections.forEach((sec) => {
        const category = sec?.category || 'General';
        const items = Array.isArray(sec?.items) ? sec.items : [];
        items.forEach((raw) => {
          const text =
            typeof raw === 'string'
              ? raw
              : raw?.text || raw?.description || raw?.summary || raw?.title || '';
          if (!text) return;
          const entry = { category, text };
          if (
            LOCAL_TOOLING_RELEASE_PATTERN.test(category) ||
            LOCAL_TOOLING_RELEASE_PATTERN.test(text)
          ) {
            highlightedNotes.push(entry);
          } else {
            otherNotes.push(entry);
          }
        });
      });
    }

    const breakingChanges = Array.isArray(latestRelease?.breakingChanges)
      ? latestRelease.breakingChanges
          .map((item) =>
            typeof item === 'string'
              ? item
              : item?.text || item?.description || item?.summary || ''
          )
          .filter(Boolean)
      : [];

    const resolvedVersion =
      sdkReleaseNotes?.sdkVersion ||
      latestRelease?.version ||
      sdkMatrix?.coreVersion ||
      host.gcloudVersion ||
      null;

    const summaryParts = [];
    if (components['cloud-spanner-emulator']) {
      summaryParts.push(`Spanner ${components['cloud-spanner-emulator']}`);
    }
    if (components['cloud-firestore-emulator']) {
      summaryParts.push(`Firestore ${components['cloud-firestore-emulator']}`);
    }
    if (components['pubsub-emulator']) {
      summaryParts.push(`Pub/Sub ${components['pubsub-emulator']}`);
    }
    if (components['bundled-python3-unix']) {
      summaryParts.push(`Python ${components['bundled-python3-unix']}`);
    }

    return {
      resolvedVersion,
      coreDate: sdkReleaseNotes?.coreDate || latestRelease?.date || null,
      rows,
      installedCount,
      latestRelease,
      highlightedNotes,
      otherNotes,
      breakingChanges,
      summaryLine: summaryParts.join(' · '),
    };
  }, [sdkReleaseNotes, sdkMatrix, host.gcloudVersion]);

  const pillLabel = (e) => {
    if (e.status === 'RUNNING') return { tone: 'emerald', text: 'RUNNING' };
    if (e.readinessState === 'CONTAINER_RUNTIME_REQUIRED')
      return { tone: 'amber', text: 'DOCKER / PODMAN REQUIRED' };
    if (!e.componentInstalled && (runtimeDraft[e.emulatorType] || e.runtimeMode) !== 'DOCKER')
      return { tone: 'amber', text: 'SDK COMPONENT MISSING' };
    if (e.readinessState === 'JAVA_25_REQUIRED_OR_DOCKER')
      return { tone: 'amber', text: 'JAVA 25 JRE REQUIRED (OR USE DOCKER)' };
    return { tone: 'zinc', text: 'STOPPED' };
  };

  /* ============================================================================
   * Render: Header + Sub tabs
   * ============================================================================ */

  const header = (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone="amber">
              <Cpu className="w-3 h-3" />
              GOOGLE CLOUD LOCAL EMULATORS
            </StatusPill>
            <StatusPill tone="emerald">
              <DollarSign className="w-3 h-3" />
              $0.00/hr Inner-Loop Compute
            </StatusPill>
            <StatusPill tone="blue">
              <Container className="w-3 h-3" />
              gcloud beta emulators or Docker
            </StatusPill>
            {sdkMatrix?.coreVersion && (
              <StatusPill tone="amber">
                <Terminal className="w-3 h-3" />
                SDK {sdkMatrix.coreVersion} · Spanner {sdkMatrix.emulators?.SPANNER} · Firestore {sdkMatrix.emulators?.FIRESTORE} · {sdkMatrix.emulators?.BIGTABLE}
              </StatusPill>
            )}
          </div>
          <h2 className="text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Local Cloud Emulators Studio
          </h2>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Run Pub/Sub, Firestore, Datastore, Spanner, Bigtable and AlloyDB Omni
            (PostgreSQL 18 — Local AlloyDB Express Twin) on <Chip>127.0.0.1</Chip>,
            drive them through a live REST &amp; <Chip>psql</Chip> workbench, mirror
            the schema of <Chip>{projectId || 'your-gcp-project'}</Chip> into them,
            and export <Chip>*_EMULATOR_HOST</Chip> &amp; <Chip>DATABASE_URL</Chip>{' '}
            bundles for your SDKs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            aria-pressed={liveWatch}
            onClick={() => setLiveWatch((v) => !v)}
            title="Automatically refresh emulator fleet status and active workbench/logs every 2 seconds"
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer transition-colors ${
              liveWatch
                ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                liveWatch
                  ? 'bg-emerald-500 animate-pulse'
                  : 'bg-zinc-400 dark:bg-zinc-600'
              }`}
            />
            <span>Live Watch (2s)</span>
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Local Cloud Emulators Modules"
        className="cp-segmented-menu flex flex-wrap gap-1.5"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-subtab-id={tab.id}
              data-feature-id={`EMU_TAB_${tab.id}`}
              title={tab.shortDesc}
              onClick={() => {
                setActiveSubTab(tab.id);
                onSubTabChange?.(tab.id);
              }}
              className={`px-3 h-9 rounded-md border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                isActive ? TAB_ACTIVE : TAB_INACTIVE
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  /* ============================================================================
   * Tab 1: FLEET_CONTROL
   * ============================================================================ */

  const readinessCells = [
    {
      label: 'Active Local Emulators',
      value: `${activeCount}/${emulators.length || EMULATOR_ORDER.length}`,
      sub: activeCount > 0 ? 'running' : 'idle',
    },
    {
      label: 'Google Cloud SDK',
      value: host.gcloudVersion || (overview ? 'Not found' : '...'),
      sub: host.gcloudInstalled === false ? 'install gcloud' : 'detected',
    },
    {
      label: 'Java JRE Runtime',
      value: host.javaInstalled ? host.javaVersion || 'installed' : overview ? 'Not installed' : '...',
      sub: host.java25Ready ? 'Java 25+ ready' : 'Java 25+ needed for SDK mode',
    },
    {
      label: 'Omni / PG 18 Runtime',
      value: host.containerRuntimeAvailable
        ? host.containerRuntimeVersion || host.dockerVersion || 'Container'
        : host.nativePostgresAvailable
          ? `PG ${host.nativePostgresVersion || '18'}`
          : overview
            ? 'Unavailable'
            : '...',
      sub: host.containerRuntimeAvailable
        ? `${(host.containerRuntimeBin || 'docker').toUpperCase()} + Omni`
        : host.nativePostgresAvailable
          ? 'Zero-Daemon Native Ready'
          : 'Install Docker or PG 18',
    },
    {
      label: 'Local Compute Burn',
      value: `${fmtUsd(burnTotal)}/hr`,
      sub: 'local processes',
    },
  ];

  const fleetTab = (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5">
        {readinessCells.map((c) => (
          <div key={c.label}>
            <div className="text-[10px] uppercase tracking-wider font-semibold text-zinc-500">
              {c.label}
            </div>
            <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {c.value}
              <span className="ml-1.5 text-[10px] font-normal text-zinc-500">
                {c.sub}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
        <Btn
          icon={RefreshCw}
          busy={loading}
          onClick={() => fetchOverview(false, true)}
          featureId="EMU_BTN_REFRESH_FLEET"
        >
          Refresh Fleet
        </Btn>
        {emulators.some((e) => {
          if (e.status === 'RUNNING') return false;
          if (e.requiresContainerRuntime) {
            return Boolean(
              (host.containerRuntimeAvailable && e.omniImageCached) ||
                (e.supportsNativePg18 && host.nativePostgresAvailable)
            );
          }
          return Boolean(
            (e.componentInstalled && e.javaRuntimeSatisfied) ||
              (host.containerRuntimeAvailable && e.dockerImageCached)
          );
        }) && (
          <Btn
            variant="primary"
            icon={Play}
            busy={busy === 'start-all'}
            onClick={handleStartAll}
            featureId="EMU_BTN_START_ALL"
          >
            Start All Installed (
            {
              emulators.filter((e) =>
                e.requiresContainerRuntime
                  ? Boolean(
                      (host.containerRuntimeAvailable && e.omniImageCached) ||
                        (e.supportsNativePg18 && host.nativePostgresAvailable)
                    )
                  : Boolean(
                      (e.componentInstalled && e.javaRuntimeSatisfied) ||
                        (host.containerRuntimeAvailable && e.dockerImageCached)
                    )
              ).length
            }
            )
          </Btn>
        )}
        <Btn
          icon={Activity}
          onClick={() => {
            setActiveSubTab('PIPELINE_AND_CHAOS');
            onSubTabChange?.('PIPELINE_AND_CHAOS');
          }}
          featureId="EMU_BTN_JUMP_PIPELINE"
        >
          6-Engine Pipeline Lab
        </Btn>
        <Btn
          icon={Container}
          onClick={() => setShowRuntimeGuide((prev) => !prev)}
          featureId="EMU_BTN_TOGGLE_RUNTIME_GUIDE"
        >
          {showRuntimeGuide ? 'Hide Runtime Architecture' : 'Native vs Docker Guide'}
        </Btn>
        {activeCount > 0 && (
          <Btn
            icon={Zap}
            busy={busy === 'smoke-test'}
            onClick={handleRunSmokeTest}
            featureId="EMU_BTN_SMOKE_TEST"
          >
            Verify Running Emulators ({activeCount})
          </Btn>
        )}
        {activeCount > 0 && (
          <Btn
            variant="danger"
            icon={Square}
            busy={busy === 'stop-all'}
            onClick={handleStopAll}
            featureId="EMU_BTN_STOP_ALL"
          >
            Stop All Running
          </Btn>
        )}
        {overview?.timestamp && (
          <span className="text-[10px] text-zinc-500">
            Last scan {overview.timestamp}
          </span>
        )}
      </div>

      {showRuntimeGuide && (
        <div
          data-feature-id="EMU_PANEL_RUNTIME_ARCHITECTURE_GUIDE"
          className="rounded-xl border border-amber-500/35 bg-amber-500/5 p-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
              <Container className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Why Every Emulator Offers Both Native Host Process &amp; Official Google Docker Containers
              </span>
            </div>
            <span className="text-[10.5px] text-zinc-500">
              Same 127.0.0.1 ports &amp; *_EMULATOR_HOST variables across both runtimes
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  1. Native Host Process
                </span>
                <StatusPill tone="emerald">Fastest (&lt;1s)</StatusPill>
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Runs <code className="font-mono">gcloud beta emulators</code> (Java 25 / native binaries) or Zero-Daemon Host <code className="font-mono">PostgreSQL 18</code> directly on your OS with zero container pull overhead.
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  2. Standalone DB Containers
                </span>
                <StatusPill
                  tone={
                    byType.SPANNER?.dockerImageCached && byType.ALLOYDB_OMNI?.omniImageCached
                      ? 'emerald'
                      : 'amber'
                  }
                >
                  Spanner &amp; AlloyDB Omni
                </StatusPill>
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Dedicated Google images: <code className="font-mono">cloud-spanner-emulator/emulator</code> (gRPC + REST + Chaos Faults) &amp; <code className="font-mono">google/alloydbomni</code> (real <code className="font-mono">alloydb_scann</code> + <code className="font-mono">pgvector</code> + Columnar Engine).
              </p>
            </div>
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-bold text-zinc-900 dark:text-zinc-100">
                  3. Shared 4-in-1 SDK Container
                </span>
                <StatusPill tone={byType.PUBSUB?.dockerImageCached ? 'emerald' : 'amber'}>
                  {byType.PUBSUB?.dockerImageCached
                    ? `Cached (${byType.PUBSUB?.dockerImageCachedSize || 'ready'})`
                    : '1 Pull Powers All 4'}
                </StatusPill>
              </div>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Pub/Sub, Firestore, Datastore &amp; Bigtable share <code className="font-mono">google-cloud-cli:emulators</code> (bundles OpenJDK + all 4 emulators, bind-mounting <code className="font-mono">/emulator-data</code> &amp; <code className="font-mono">firestore.rules</code>).
              </p>
            </div>
          </div>
        </div>
      )}

      {smokeReport && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>
                End-to-End Local Loopback Roundtrip Benchmark: {smokeReport.passedCount}/
                {smokeReport.testedCount} Passed
              </span>
            </div>
            <span className="text-[10px] text-zinc-500">
              {smokeReport.testedAt}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {(smokeReport.results || []).map((r) => (
              <div
                key={r.emulatorType}
                className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2 text-[11px] font-mono space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    {EMULATOR_META[r.emulatorType]?.short || r.emulatorType}
                  </span>
                  <StatusPill tone={r.ok ? 'emerald' : 'amber'}>
                    {r.ok ? `${r.roundtripMs} ms` : 'FAILED'}
                  </StatusPill>
                </div>
                <div className="text-[10px] text-zinc-500">{r.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loadError && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{loadError}</span>
        </div>
      )}

      {!overview && loading && (
        <div className="text-xs text-zinc-500 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          Scanning host for gcloud, Java, Docker and emulator sockets...
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {EMULATOR_ORDER.map((type) => {
          const em = byType[type];
          if (!em) return null;
          const meta = EMULATOR_META[type];
          const Icon = meta.icon;
          const pill = pillLabel(em);
          const running = em.status === 'RUNNING';
          const d = portDraft[type] || { port: '', restPort: '' };
          const rm = remediation[type];
          const probe = probeResults[type];
          const isOmni = type === 'ALLOYDB_OMNI';
          const cachedOmniMap = isOmni
            ? Object.fromEntries(
                (em.cachedOmniImages || []).map((img) => [
                  img.tag,
                  img.size || 'cached',
                ])
              )
            : {};
          const selectedOmniCachedSize = isOmni
            ? cachedOmniMap[omniTagDraft] || null
            : null;
          const mode =
            runtimeDraft[type] ||
            em.runtimeMode ||
            (isOmni
              ? host.containerRuntimeAvailable
                ? 'DOCKER'
                : 'NATIVE_PG18'
              : 'GCLOUD_CLI');
          const activeDockerImage = isOmni
            ? `google/alloydbomni:${omniTagDraft}`
            : em.dockerImage;
          const activeDockerCached = isOmni
            ? Boolean(selectedOmniCachedSize)
            : Boolean(em.dockerImageCached);
          const activeDockerCachedSize = isOmni
            ? selectedOmniCachedSize
            : em.dockerImageCachedSize || null;
          const isSharedSdkBundle =
            em.dockerPackagingTrack === 'SHARED_CLOUDSDK_EMULATORS_BUNDLE';
          const pullBusy =
            busy === `pull-${type}` || (isSharedSdkBundle && busy === 'pull-shared-sdk');
          const startBlocked = isOmni
            ? mode === 'DOCKER'
              ? !host.containerRuntimeAvailable || !activeDockerCached
              : !host.nativePostgresAvailable
            : mode === 'DOCKER'
              ? !host.containerRuntimeAvailable || !activeDockerCached
              : !em.componentInstalled;
          const connectOpen = Boolean(openConnectCards[type]);
          const liveHostPort = running
            ? em.hostPort
            : d.port
              ? `127.0.0.1:${d.port}`
              : em.hostPort;
          const livePgUrl = isOmni
            ? running
              ? em.envVarValue
              : String(em.envVarValue || '').replace(
                  /:(\d+)\//,
                  `:${d.port || em.port}/`
                )
            : undefined;
          const connectKit = connectOpen
            ? getEmulatorConnectKit({
                emulatorType: type,
                projectId,
                hostPort: liveHostPort,
                pgUrl: livePgUrl,
                isRunning: running,
              })
            : null;
          const activeConnectTabId = connectTabByType[type] || 'node';
          const activeConnectTab =
            connectKit?.tabs.find((t) => t.id === activeConnectTabId) ||
            connectKit?.tabs[0] ||
            null;
          return (
            <div
              key={type}
              data-emulator-type={type}
              data-emulator-port={d.port || em.port}
              data-emulator-mode={mode}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="w-4 h-4 text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                      {em.displayName}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {em.protocol}
                    </div>
                  </div>
                </div>
                <StatusPill tone={pill.tone}>{pill.text}</StatusPill>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <Chip>
                  {em.envVarName}={em.envVarValue}
                </Chip>
                {em.restHostPort && <Chip>REST {em.restHostPort}</Chip>}
                <Chip>
                  {mode === 'DOCKER'
                    ? `Image ${activeDockerImage}`
                    : isOmni
                      ? `Engine ${em.componentId}`
                      : `SDK component ${em.componentId}`}
                </Chip>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">PID</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {running ? fmtNum(em.pid) : 'n/a'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">RSS MB</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {running ? fmtNum(em.rssMb) : 'n/a'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">TCP RTT ms</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {running ? fmtNum(em.tcpRttMs) : 'n/a'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">Uptime</div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {fmtUptime(em.uptimeSec)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div data-feature-id="EMU_OPT_PORT_INPUT">
                  <label className={LABEL_CLS}>
                    {type === 'SPANNER' ? 'gRPC Port' : 'Port'}
                  </label>
                  <input
                    className={INPUT_CLS}
                    inputMode="numeric"
                    value={d.port}
                    disabled={running}
                    onChange={(e) =>
                      setPortDraft((prev) => ({
                        ...prev,
                        [type]: { ...d, port: e.target.value.replace(/\D/g, '') },
                      }))
                    }
                  />
                </div>
                {type === 'SPANNER' && (
                  <div data-feature-id="EMU_OPT_SPANNER_REST_PORT">
                    <label className={LABEL_CLS}>REST Port</label>
                    <input
                      className={INPUT_CLS}
                      inputMode="numeric"
                      value={d.restPort}
                      disabled={running}
                      onChange={(e) =>
                        setPortDraft((prev) => ({
                          ...prev,
                          [type]: { ...d, restPort: e.target.value.replace(/\D/g, '') },
                        }))
                      }
                    />
                  </div>
                )}
                {isOmni ? (
                  <>
                    <div data-feature-id="EMU_OPT_RUNTIME_MODE">
                      <label className={LABEL_CLS}>Engine Runtime</label>
                      <select
                        className={INPUT_CLS}
                        value={mode}
                        disabled={running}
                        onChange={(e) =>
                          setRuntimeDraft((prev) => ({ ...prev, [type]: e.target.value }))
                        }
                      >
                        {OMNI_RUNTIME_MODES.map((m) => {
                          const disabledOpt =
                            (m.id === 'DOCKER' && !host.containerRuntimeAvailable) ||
                            (m.id === 'NATIVE_PG18' && !host.nativePostgresAvailable);
                          return (
                            <option key={m.id} value={m.id} disabled={disabledOpt}>
                              {disabledOpt ? `${m.label} — unavailable` : m.label}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div data-feature-id="EMU_OPT_OMNI_IMAGE_TAG">
                      <label className={LABEL_CLS}>
                        {mode === 'NATIVE_PG18' ? 'Host PG 18 Binary' : 'Omni Image Tag'}
                      </label>
                      {mode === 'NATIVE_PG18' ? (
                        <input
                          className={INPUT_CLS}
                          disabled
                          value={`PostgreSQL ${host.nativePostgresVersion || '18'} (Zero-Daemon)`}
                        />
                      ) : (
                        <select
                          className={INPUT_CLS}
                          value={omniTagDraft}
                          disabled={running}
                          onChange={(e) => {
                            omniTagTouchedRef.current = true;
                            setOmniTagDraft(e.target.value);
                          }}
                        >
                          {OMNI_IMAGE_TAGS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                              {cachedOmniMap[t.id]
                                ? ` [CACHED ${cachedOmniMap[t.id]}]`
                                : ''}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </>
                ) : (
                  <div
                    data-feature-id="EMU_OPT_RUNTIME_MODE"
                    className={type === 'SPANNER' ? '' : 'sm:col-span-2'}
                  >
                    <label className={LABEL_CLS}>Runtime Mode</label>
                    <select
                      className={INPUT_CLS}
                      value={mode}
                      disabled={running}
                      onChange={(e) =>
                        setRuntimeDraft((prev) => ({ ...prev, [type]: e.target.value }))
                      }
                    >
                      {RUNTIME_MODES.map((m) => {
                        const dockerDisabled =
                          m.id === 'DOCKER' && !host.containerRuntimeAvailable;
                        const optLabel =
                          m.id === 'GCLOUD_CLI'
                            ? 'GCLOUD_CLI — Native SDK Process (<1s)'
                            : dockerDisabled
                              ? 'DOCKER — Official Container (daemon unavailable)'
                              : activeDockerCached
                                ? `DOCKER — Official Container [CACHED ${activeDockerCachedSize || 'ready'}]`
                                : isSharedSdkBundle
                                  ? 'DOCKER — Shared 4-in-1 SDK Container [Pull Required]'
                                  : 'DOCKER — Official Container [Pull Required]';
                        return (
                          <option key={m.id} value={m.id} disabled={dockerDisabled}>
                            {optLabel}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>

              {/* Persistence & SDK 595.0.0 Native Runtime Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/70 dark:bg-zinc-900/60 px-2.5 py-1.5 text-[11px]">
                {['PUBSUB', 'FIRESTORE', 'DATASTORE', 'ALLOYDB_OMNI'].includes(type) ? (
                  <label
                    data-feature-id="EMU_OPT_PERSIST_DISK"
                    className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      disabled={running}
                      checked={Boolean(storeOnDiskDraft[type])}
                      onChange={(e) =>
                        setStoreOnDiskDraft((prev) => ({
                          ...prev,
                          [type]: e.target.checked,
                        }))
                      }
                      className="accent-amber-500"
                    />
                    <HardDrive className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {isOmni ? 'Persist PGDATA Volume on Disk' : 'Persist State on Disk'}
                    </span>
                    {em.diskSnapshotAvailable && (
                      <StatusPill tone="emerald">Snapshot Ready</StatusPill>
                    )}
                  </label>
                ) : (
                  <span
                    data-feature-id="EMU_OPT_IN_MEMORY_BADGE"
                    className="text-[10px] text-zinc-500 cursor-help"
                  >
                    In-memory local engine ($0.00/hr)
                  </span>
                )}

                {type === 'SPANNER' && (
                  <label
                    data-feature-id="EMU_OPT_SPANNER_FAULT_INJECTION"
                    className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      disabled={running}
                      checked={Boolean(faultInjectionDraft)}
                      onChange={(e) => setFaultInjectionDraft(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span>Chaos Fault Injection (--enable-fault-injection)</span>
                  </label>
                )}

                {type === 'FIRESTORE' && (
                  <div
                    data-feature-id="EMU_OPT_FIRESTORE_EDITION"
                    className="inline-flex items-center gap-1.5"
                  >
                    <span className="text-[10px] uppercase text-zinc-500">Edition:</span>
                    <select
                      disabled={running}
                      value={firestoreEditionDraft}
                      onChange={(e) => setFirestoreEditionDraft(e.target.value)}
                      className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] text-zinc-800 dark:text-zinc-200"
                    >
                      <option value="standard">Standard</option>
                      <option value="enterprise">Enterprise (SDK 595)</option>
                    </select>
                  </div>
                )}

                {type === 'BIGTABLE' && (
                  <span
                    data-feature-id="EMU_OPT_CBT_STATUS_BADGE"
                    className="inline-flex items-center gap-1.5 cursor-help"
                  >
                    <StatusPill tone={host.cbtInstalled ? 'emerald' : 'amber'}>
                      {host.cbtInstalled ? 'cbt CLI Ready' : 'cbt CLI Optional'}
                    </StatusPill>
                  </span>
                )}

                {!isOmni && mode === 'DOCKER' && host.containerRuntimeAvailable && (
                  <span
                    data-feature-id="EMU_OPT_DOCKER_CACHE_BADGE"
                    className="inline-flex items-center gap-1.5 cursor-help"
                  >
                    <StatusPill tone={activeDockerCached ? 'emerald' : 'amber'}>
                      {activeDockerCached
                        ? `Image Cached (${activeDockerCachedSize || 'ready'})`
                        : isSharedSdkBundle
                          ? 'Shared 4-in-1 SDK Image Not Pulled'
                          : 'Container Image Not Pulled'}
                    </StatusPill>
                  </span>
                )}

                {isOmni && (
                  <div className="inline-flex flex-wrap items-center gap-1.5">
                    {mode === 'DOCKER' && host.containerRuntimeAvailable && (
                      <span
                        data-feature-id="EMU_OPT_DOCKER_CACHE_BADGE"
                        className="inline-flex items-center gap-1.5 cursor-help"
                      >
                        <StatusPill tone={selectedOmniCachedSize ? 'emerald' : 'amber'}>
                          {selectedOmniCachedSize
                            ? `Image Cached (${selectedOmniCachedSize})`
                            : `Tag ${omniTagDraft} Not Pulled`}
                        </StatusPill>
                      </span>
                    )}
                    <span
                      data-feature-id="EMU_OPT_PSQL_STATUS_BADGE"
                      className="inline-flex items-center gap-1.5 cursor-help"
                    >
                      <StatusPill tone={host.psqlInstalled ? 'emerald' : 'amber'}>
                        {host.psqlInstalled
                          ? host.psqlVersion || 'psql Ready'
                          : 'psql Client Missing'}
                      </StatusPill>
                    </span>
                  </div>
                )}
              </div>

              {em.installHint && !running && !rm && (
                <div className="text-[11px] text-amber-700 dark:text-amber-300 flex flex-wrap items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Host hint:</span>
                  <Chip>{em.installHint}</Chip>
                </div>
              )}

              {rm && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
                  <div className="flex items-start gap-2 text-xs text-zinc-900 dark:text-zinc-100">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span className="font-semibold">{rm.error}</span>
                  </div>
                  {rm.cmd && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip className="break-all">{rm.cmd}</Chip>
                      <Btn
                        icon={copiedKey === `rem-${type}` ? Check : Copy}
                        onClick={() =>
                          copy(`rem-${type}`, rm.cmd, 'Copied remediation command.')
                        }
                        featureId="EMU_BTN_COPY_REMEDIATION"
                      >
                        Copy Remediation Command
                      </Btn>
                    </div>
                  )}
                  {rm.stderrTail && (
                    <pre className="max-h-28 overflow-auto rounded bg-zinc-950 text-zinc-200 p-2 text-[10px] font-mono whitespace-pre-wrap">
                      {rm.stderrTail}
                    </pre>
                  )}
                </div>
              )}

              <div data-action-toolbar="true" className="flex flex-wrap gap-2">
                {!running &&
                  mode === 'DOCKER' &&
                  !activeDockerCached &&
                  host.containerRuntimeAvailable && (
                    <Btn
                      variant="primary"
                      icon={Download}
                      onClick={() =>
                        handlePullContainerImage(
                          type,
                          isOmni ? omniTagDraft : undefined
                        )
                      }
                      busy={pullBusy}
                      featureId="EMU_BTN_PULL_IMAGE"
                      ariaLabel={`Pull Container Image ${activeDockerImage}`}
                    >
                      {isOmni
                        ? `Pull Omni :${omniTagDraft}`
                        : isSharedSdkBundle
                          ? 'Pull Shared 4-in-1 SDK Image'
                          : 'Pull Container Image'}
                    </Btn>
                  )}
                {!running && (
                  <Btn
                    variant={
                      mode === 'DOCKER' && !activeDockerCached ? 'default' : 'primary'
                    }
                    icon={Play}
                    onClick={() => handleStart(type)}
                    busy={busy === `start-${type}`}
                    disabled={startBlocked || !d.port}
                    title={
                      startBlocked
                        ? mode === 'DOCKER' && !activeDockerCached
                          ? `Pull ${activeDockerImage} first (1 click) or switch Runtime Mode to ${
                              isOmni ? 'NATIVE_PG18' : 'GCLOUD_CLI'
                            }`
                          : isOmni
                            ? 'Install Docker/Podman or PostgreSQL 18 on host to launch AlloyDB Express PG 18 twin'
                            : 'Install the SDK component or switch Runtime Mode to DOCKER first'
                        : undefined
                    }
                    featureId="EMU_BTN_START_EMULATOR"
                    ariaLabel={`Start Emulator ${meta.short}`}
                  >
                    {isOmni
                      ? mode === 'NATIVE_PG18'
                        ? 'Start Native PG 18'
                        : 'Start Omni Container'
                      : mode === 'DOCKER'
                        ? 'Start Container'
                        : 'Start Emulator'}
                  </Btn>
                )}
                {running && (
                  <Btn
                    variant="danger"
                    icon={Square}
                    onClick={() => handleStop(type)}
                    busy={busy === `stop-${type}`}
                    featureId="EMU_BTN_STOP_EMULATOR"
                    ariaLabel={`Stop Emulator ${meta.short}`}
                  >
                    {isOmni
                      ? mode === 'NATIVE_PG18'
                        ? 'Stop Native PG 18'
                        : 'Stop Omni Container'
                      : mode === 'DOCKER'
                        ? 'Stop Container'
                        : 'Stop Emulator'}
                  </Btn>
                )}
                <Btn
                  icon={RotateCcw}
                  onClick={() => handleReset(type)}
                  busy={busy === `reset-${type}`}
                  featureId="EMU_BTN_RESET_EMULATOR"
                  ariaLabel={`Reset Emulator State ${meta.short}`}
                >
                  Reset Emulator State
                </Btn>
                <Btn
                  icon={ArrowRight}
                  onClick={() => openWorkbench(type)}
                  featureId="EMU_BTN_OPEN_WORKBENCH"
                  ariaLabel={`Open Workbench ${meta.short}`}
                >
                  Open Workbench
                </Btn>
                <button
                  type="button"
                  onClick={() =>
                    setOpenConnectCards((prev) => ({
                      ...prev,
                      [type]: !prev[type],
                    }))
                  }
                  aria-expanded={connectOpen}
                  aria-label={`Connect Code ${meta.short}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${
                    connectOpen
                      ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                      : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Connect Code</span>
                </button>
                {isOmni && navigateStudio && (
                  <Btn
                    icon={Layers}
                    onClick={() => navigateStudio('ALLOYDB_STUDIO', 'LIVE_SQL_AND_OMNI')}
                    featureId="EMU_BTN_OPEN_ALLOYDB_STUDIO"
                    ariaLabel="Open AlloyDB Mastery Studio"
                  >
                    AlloyDB Studio
                  </Btn>
                )}
                {!em.componentInstalled && !em.requiresContainerRuntime && (
                  <Btn
                    icon={Download}
                    onClick={() => handleInstall(type)}
                    busy={busy === `install-${type}`}
                    featureId="EMU_BTN_INSTALL_COMPONENT"
                    ariaLabel={`Install SDK Component ${em.componentId}`}
                  >
                    Install SDK Component
                  </Btn>
                )}
                <Btn
                  icon={Wifi}
                  onClick={() => handleProbe(type)}
                  busy={busy === `probe-${type}`}
                  featureId="EMU_BTN_PROBE_PORT"
                  ariaLabel={`Probe TCP Port ${meta.short}`}
                >
                  Probe TCP Port
                </Btn>
              </div>

              {probe && (
                <div className="text-[11px] text-zinc-700 dark:text-zinc-300 flex flex-wrap items-center gap-2">
                  <StatusPill tone={probe.portOpen ? 'emerald' : 'zinc'}>
                    {probe.portOpen ? 'SOCKET OPEN' : 'SOCKET CLOSED'}
                  </StatusPill>
                  <span>{probe.hostPort}</span>
                  <span>RTT {fmtNum(probe.tcpRttMs, ' ms')}</span>
                  {probe.httpBanner && (
                    <span className="text-zinc-500 truncate max-w-xs">
                      {probe.httpBanner}
                    </span>
                  )}
                </div>
              )}

              {connectOpen && connectKit && activeConnectTab && (
                <div
                  data-connect-panel={type}
                  className="rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      <Code2 className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>Connect Your Code</span>
                      <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                        {meta.short}
                      </span>
                    </div>
                    {running ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        Listening on {liveHostPort}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        Start this emulator to accept live connections
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 shrink-0">
                          ENV
                        </span>
                        <code className="font-mono text-xs text-zinc-800 dark:text-zinc-200 truncate">
                          {connectKit.exportCmd}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copy(
                            `connect-export-${type}`,
                            connectKit.exportCmd,
                            `Copied ${connectKit.envKey} export command.`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border border-zinc-300 dark:border-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 shrink-0 cursor-pointer"
                      >
                        {copiedKey === `connect-export-${type}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedKey === `connect-export-${type}` ? 'Copied' : 'Copy'}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-2.5 py-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 shrink-0">
                          CLI
                        </span>
                        <code className="font-mono text-xs text-zinc-800 dark:text-zinc-200 truncate">
                          {connectKit.cliExecCmd}
                        </code>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copy(
                            `connect-cli-${type}`,
                            connectKit.cliExecCmd,
                            'Copied zero-config CLI exec command.'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border border-zinc-300 dark:border-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 shrink-0 cursor-pointer"
                      >
                        {copiedKey === `connect-cli-${type}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedKey === `connect-cli-${type}` ? 'Copied' : 'Copy'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label={`${meta.short} SDK languages`}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {connectKit.tabs.map((tab) => {
                        const isActive = tab.id === activeConnectTab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() =>
                              setConnectTabByType((prev) => ({
                                ...prev,
                                [type]: tab.id,
                              }))
                            }
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
                              isActive
                                ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/45 hover:text-zinc-900 dark:hover:text-zinc-100'
                            }`}
                          >
                            {tab.shortLabel || tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        copy(
                          `connect-code-${type}-${activeConnectTab.id}`,
                          activeConnectTab.code,
                          `Copied ${meta.short} ${activeConnectTab.label} snippet.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 bg-white hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    >
                      {copiedKey === `connect-code-${type}-${activeConnectTab.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedKey === `connect-code-${type}-${activeConnectTab.id}`
                          ? 'Copied Snippet'
                          : 'Copy Snippet'}
                      </span>
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                      {activeConnectTab.label}
                    </div>
                    <pre className="max-h-60 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 text-xs font-mono leading-relaxed text-zinc-800 dark:text-zinc-200 whitespace-pre">
                      <code>{activeConnectTab.code}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ============================================================================
   * Tab 2: LIVE_WORKBENCH
   * ============================================================================ */

  const wbEm = byType[workbenchType];
  const wbRunning = wbEm?.status === 'RUNNING';

  const runWorkbench = useCallback(
    async (action, extra = {}, opts = {}) => {
      setBusy(`wb-${action}`);
      try {
        return await callWorkbench(workbenchType, action, extra);
      } catch (err) {
        if (!isCancelled(err)) {
          const msg = errorText(err, `${action} failed.`);
          toast(msg);
          if (typeof opts?.onError === 'function') {
            opts.onError(err?.response?.data || { error: msg });
          }
        }
        return null;
      } finally {
        setBusy('');
      }
    },
    [callWorkbench, workbenchType, toast]
  );

  const wbBusyAction = busy.startsWith('wb-') ? busy.slice(3) : '';

  const workbenchTab = (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Local Emulator Selector"
        className="cp-segmented-menu flex flex-wrap gap-1.5"
      >
        {WORKBENCH_ORDER.map((type) => {
          const em = byType[type];
          const meta = EMULATOR_META[type];
          const Icon = meta.icon;
          const isActive = workbenchType === type;
          const isRun = em?.status === 'RUNNING';
          const shownPort = type === 'SPANNER' ? em?.restPort : em?.port;
          return (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-feature-id={`EMU_PILL_${type}`}
              onClick={() => setWorkbenchType(type)}
              className={`px-3 h-9 rounded-md border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                isActive ? TAB_ACTIVE : TAB_INACTIVE
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isRun ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-600'
                }`}
              />
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>
                {meta.short}
                {shownPort ? ` :${shownPort}` : ''}
              </span>
            </button>
          );
        })}
      </div>

      {wbEm && (() => {
        const wbRt = getRuntimeConfig(workbenchType);
        const wbPortVal = portDraft[workbenchType]?.port || wbEm.port;
        return (
          <div
            data-emulator-type={workbenchType}
            data-emulator-port={wbPortVal}
            data-emulator-mode={wbRt.mode}
            className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <StatusPill tone={wbRunning ? 'emerald' : 'zinc'}>
                {wbRunning ? 'RUNNING' : 'STOPPED'}
              </StatusPill>
              <Chip>{wbEm.hostPort}</Chip>
              {wbEm.restHostPort && <Chip>REST {wbEm.restHostPort}</Chip>}
              <Chip>
                {wbEm.envVarName}={wbEm.envVarValue}
              </Chip>
              {wbRunning && (
                <span className="text-zinc-500">
                  PID {fmtNum(wbEm.pid)} | RTT {fmtNum(wbEm.tcpRttMs, ' ms')}
                </span>
              )}
            </div>
            <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setOpenConnectCards((prev) => ({
                    ...prev,
                    [`wb:${workbenchType}`]: !prev[`wb:${workbenchType}`],
                  }))
                }
                aria-expanded={Boolean(openConnectCards[`wb:${workbenchType}`])}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer ${
                  openConnectCards[`wb:${workbenchType}`]
                    ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                    : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-zinc-700'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Connect Code</span>
              </button>
              {!wbRunning ? (
                <>
                  {wbRt.mode === 'DOCKER' &&
                    !wbRt.activeDockerCached &&
                    host.containerRuntimeAvailable && (
                      <Btn
                        variant="primary"
                        icon={Download}
                        onClick={() =>
                          handlePullContainerImage(
                            workbenchType,
                            wbRt.isOmni ? omniTagDraft : undefined
                          )
                        }
                        busy={wbRt.pullBusy}
                        featureId="EMU_BTN_PULL_IMAGE"
                        ariaLabel={`Pull Container Image ${wbRt.activeDockerImage}`}
                      >
                        {wbRt.isOmni
                          ? `Pull Omni :${omniTagDraft}`
                          : wbRt.isSharedSdkBundle
                            ? 'Pull Shared 4-in-1 SDK Image'
                            : 'Pull Container Image'}
                      </Btn>
                    )}
                  <Btn
                    variant={
                      wbRt.mode === 'DOCKER' && !wbRt.activeDockerCached ? 'default' : 'primary'
                    }
                    icon={Play}
                    onClick={() => handleStart(workbenchType)}
                    busy={busy === `start-${workbenchType}`}
                    disabled={!wbPortVal || wbRt.startBlocked}
                    title={wbRt.startBlockedTitle}
                    featureId="EMU_BTN_START_SELECTED"
                  >
                    {workbenchType === 'ALLOYDB_OMNI'
                      ? wbRt.mode === 'NATIVE_PG18'
                        ? 'Start Native PG 18'
                        : 'Start Omni Container'
                      : wbRt.mode === 'DOCKER'
                        ? `Start ${EMULATOR_META[workbenchType].short} Container`
                        : `Start ${EMULATOR_META[workbenchType].short} Emulator`}
                  </Btn>
                </>
              ) : (
                <>
                  <Btn
                    icon={RotateCcw}
                    onClick={() => handleReset(workbenchType)}
                    busy={busy === `reset-${workbenchType}`}
                    featureId="EMU_BTN_RESET_EMULATOR"
                    ariaLabel={`Reset Emulator State ${EMULATOR_META[workbenchType].short}`}
                  >
                    Reset State
                  </Btn>
                  <Btn
                    variant="danger"
                    icon={Square}
                    onClick={() => handleStop(workbenchType)}
                    busy={busy === `stop-${workbenchType}`}
                    featureId="EMU_BTN_STOP_EMULATOR"
                    ariaLabel={`Stop Emulator ${EMULATOR_META[workbenchType].short}`}
                  >
                    {workbenchType === 'ALLOYDB_OMNI'
                      ? wbEm.runtimeMode === 'NATIVE_PG18'
                        ? 'Stop Native PG 18'
                        : 'Stop Omni Container'
                      : wbEm.runtimeMode === 'DOCKER'
                        ? `Stop ${EMULATOR_META[workbenchType].short} Container`
                        : `Stop ${EMULATOR_META[workbenchType].short} Emulator`}
                  </Btn>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {wbEm && (() => {
        const wbDraft = portDraft[workbenchType] || {};
        const wbIsOmni = workbenchType === 'ALLOYDB_OMNI';
        const wbHostPort = wbRunning
          ? wbEm.hostPort
          : wbDraft.port
            ? `127.0.0.1:${wbDraft.port}`
            : wbEm.hostPort;
        const wbPgUrl = wbIsOmni
          ? wbRunning
            ? wbEm.envVarValue
            : String(wbEm.envVarValue || '').replace(
                /:(\d+)\//,
                `:${wbDraft.port || wbEm.port}/`
              )
          : undefined;
        const wbKit = getEmulatorConnectKit({
          emulatorType: workbenchType,
          projectId,
          hostPort: wbHostPort,
          pgUrl: wbPgUrl,
          isRunning: wbRunning,
        });
        const wbLangId = connectTabByType[workbenchType] || 'node';
        const wbLangTab =
          wbKit.tabs.find((t) => t.id === wbLangId) || wbKit.tabs[0];
        const wbMeta = EMULATOR_META[workbenchType];
        return (
          <CollapsibleStrip
            label={`Connect Your Code to ${wbMeta.short} (${wbKit.envKey})`}
            summary={wbRunning ? `Listening on ${wbHostPort}` : 'Start emulator to connect'}
            icon={Code2}
            open={Boolean(openConnectCards[`wb:${workbenchType}`])}
            onOpenChange={(next) =>
              setOpenConnectCards((prev) => ({
                ...prev,
                [`wb:${workbenchType}`]: next,
              }))
            }
          >
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#10141d]">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      1-Line Shell Export
                    </div>
                    <code className="block text-[11px] font-mono text-zinc-800 dark:text-zinc-200 truncate">
                      {wbKit.exportCmd}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(`wb-export-${workbenchType}`, wbKit.exportCmd)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                  >
                    {copiedKey === `wb-export-${workbenchType}` ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === `wb-export-${workbenchType}` ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#10141d]">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      Zero-Config Test Runner CLI
                    </div>
                    <code className="block text-[11px] font-mono text-zinc-800 dark:text-zinc-200 truncate">
                      {wbKit.cliExecCmd}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copy(`wb-cli-${workbenchType}`, wbKit.cliExecCmd)}
                    className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                  >
                    {copiedKey === `wb-cli-${workbenchType}` ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === `wb-cli-${workbenchType}` ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1">
                  {wbKit.tabs.map((tab) => {
                    const active = wbLangTab?.id === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() =>
                          setConnectTabByType((prev) => ({
                            ...prev,
                            [workbenchType]: tab.id,
                          }))
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#10141d] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                {wbLangTab && (
                  <button
                    type="button"
                    onClick={() =>
                      copy(`wb-snippet-${workbenchType}-${wbLangTab.id}`, wbLangTab.code)
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white hover:bg-zinc-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                  >
                    {copiedKey === `wb-snippet-${workbenchType}-${wbLangTab.id}` ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedKey === `wb-snippet-${workbenchType}-${wbLangTab.id}`
                        ? 'Copied Snippet'
                        : 'Copy Snippet'}
                    </span>
                  </button>
                )}
              </div>

              {wbLangTab && (
                <pre className="p-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-950 text-zinc-100 text-xs font-mono overflow-x-auto leading-relaxed">
                  {wbLangTab.code}
                </pre>
              )}
            </div>
          </CollapsibleStrip>
        );
      })()}

      {remediation[workbenchType] && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
          <div className="flex items-start gap-2 text-xs text-zinc-900 dark:text-zinc-100">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span className="font-semibold">{remediation[workbenchType].error}</span>
          </div>
          {remediation[workbenchType].cmd && (
            <div className="flex flex-wrap items-center gap-2">
              <Chip className="break-all">{remediation[workbenchType].cmd}</Chip>
              <Btn
                icon={copiedKey === `rem-${workbenchType}` ? Check : Copy}
                onClick={() =>
                  copy(
                    `rem-${workbenchType}`,
                    remediation[workbenchType].cmd,
                    'Copied remediation command.'
                  )
                }
                featureId="EMU_BTN_COPY_REMEDIATION"
              >
                Copy Remediation Command
              </Btn>
            </div>
          )}
        </div>
      )}

      {!wbRunning && wbEm && (
        <div className="text-[11px] text-zinc-500">
          Start the {EMULATOR_META[workbenchType].short} emulator to enable the
          workbench actions below.
        </div>
      )}

      {workbenchType === 'PUBSUB' && (
        <PubSubPanel
          key={`PUBSUB-${resetEpoch.PUBSUB || 0}`}
          run={runWorkbench}
          busy={wbBusyAction}
          running={wbRunning}
          toast={toast}
          liveWatchTick={liveWatchTick}
        />
      )}
      {workbenchType === 'DATASTORE' && (
        <DatastorePanel
          key={`DATASTORE-${resetEpoch.DATASTORE || 0}`}
          run={runWorkbench}
          busy={wbBusyAction}
          running={wbRunning}
          toast={toast}
          liveWatchTick={liveWatchTick}
        />
      )}
      {workbenchType === 'FIRESTORE' && (
        <FirestorePanel
          key={`FIRESTORE-${resetEpoch.FIRESTORE || 0}`}
          run={runWorkbench}
          busy={wbBusyAction}
          running={wbRunning}
          toast={toast}
          onRefreshOverview={() => fetchOverview(true)}
          liveWatchTick={liveWatchTick}
        />
      )}
      {workbenchType === 'SPANNER' && (
        <SpannerPanel
          key={`SPANNER-${resetEpoch.SPANNER || 0}`}
          run={runWorkbench}
          busy={wbBusyAction}
          running={wbRunning}
          toast={toast}
          liveWatchTick={liveWatchTick}
        />
      )}
      {workbenchType === 'BIGTABLE' && (
        <BigtablePanel
          key={`BIGTABLE-${resetEpoch.BIGTABLE || 0}`}
          run={runWorkbench}
          busy={wbBusyAction}
          running={wbRunning}
          em={wbEm}
          cbtInstalled={Boolean(host.cbtInstalled || wbEm?.cbtInstalled)}
          onInstallCbt={() => handleInstallComponentId('cbt', 'BIGTABLE')}
          installingCbt={busy === 'install-cbt'}
          projectId={projectId}
          toast={toast}
          copy={copy}
          copiedKey={copiedKey}
          liveWatchTick={liveWatchTick}
        />
      )}
      {workbenchType === 'ALLOYDB_OMNI' && (
        <AlloyDbOmniPanel
          key={`ALLOYDB_OMNI-${resetEpoch.ALLOYDB_OMNI || 0}`}
          run={runWorkbench}
          busy={wbBusyAction}
          running={wbRunning}
          em={wbEm}
          psqlInstalled={Boolean(host.psqlInstalled ?? wbEm?.psqlInstalled)}
          psqlVersion={host.psqlVersion || wbEm?.psqlVersion}
          pgbenchAvailable={Boolean(host.pgbenchAvailable ?? wbEm?.pgbenchAvailable)}
          pgDumpAvailable={Boolean(host.pgDumpAvailable ?? wbEm?.pgDumpAvailable)}
          toast={toast}
          copy={copy}
          copiedKey={copiedKey}
          navigateStudio={navigateStudio}
        />
      )}
    </div>
  );

  /* ============================================================================
   * Tab 2B: PIPELINE_AND_CHAOS (6-Engine Event-Driven GCP Pipeline & CI Harness)
   * ============================================================================ */

  const pipelineOmniLabel =
    byType.ALLOYDB_OMNI?.runtimeMode === 'NATIVE_PG18'
      ? 'AlloyDB PG 18 uuidv7 OLTP'
      : 'AlloyDB Omni OLTP';

  const pipelineMermaidDsl = useMemo(() => {
    const p = (t, def) => byType[t]?.port || def;
    const spRest = byType.SPANNER?.restPort || 9020;
    return [
      'flowchart LR',
      `  CLIENT["App / Producer (127.0.0.1)"] --> PS["1. Pub/Sub Bus (:${p('PUBSUB', 8085)})"]`,
      `  PS --> OMNI["2. ${pipelineOmniLabel} (:${p('ALLOYDB_OMNI', 5433)})"]`,
      `  OMNI --> SP["3. Spanner Global Consensus (:${spRest})"]`,
      `  SP --> FS["4. Firestore Realtime App State (:${p('FIRESTORE', 8086)})"]`,
      `  SP --> DS["5. Datastore Audit Index (:${p('DATASTORE', 8081)})"]`,
      `  PS --> BT["6. Bigtable Telemetry Sink (:${p('BIGTABLE', 8089)})"]`,
    ].join('\n');
  }, [byType, pipelineOmniLabel]);

  const activeHarnessCode = harnessData?.[harnessFormat] || '';
  const activeHarnessMeta =
    HARNESS_FORMATS.find((f) => f.id === harnessFormat) || HARNESS_FORMATS[0];

  const handleDownloadHarness = () => {
    if (!activeHarnessCode) return;
    const blob = new Blob([activeHarnessCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeHarnessMeta.filename;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Downloaded ${activeHarnessMeta.filename}.`);
  };

  const maxStageMs = Math.max(
    1,
    ...(pipelineReport?.stages || []).map((s) => Number(s.latencyMs) || 0)
  );

  const pipelineTab = (
    <div className="space-y-3">
      <MermaidArchitectureDiagram
        code={pipelineMermaidDsl}
        title="6-Engine Local Event-Driven GCP Transaction Topology (127.0.0.1 Loopback)"
        subtitle={`Pub/Sub Ingress -> ${pipelineOmniLabel} -> Spanner Global Ledger -> Firestore + Datastore + Bigtable`}
        defaultExpanded={false}
      />

      <Panel
        title="Live 6-Engine Cross-Emulator Transaction Simulator ($0.00 Cloud Burn)"
        icon={Activity}
        right={
          pipelineReport ? (
            <StatusPill
              tone={
                pipelineReport.passedStagesCount === pipelineReport.activeStagesCount
                  ? 'emerald'
                  : 'amber'
              }
            >
              {pipelineReport.passedStagesCount}/{pipelineReport.activeStagesCount} STAGES PASSED (
              {pipelineReport.totalElapsedMs} ms)
            </StatusPill>
          ) : (
            <StatusPill tone="emerald">$0.00/hr Local Mesh</StatusPill>
          )
        }
      >
        <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Executes a real correlated event-driven transaction across all 6 local Google Cloud
          engines on <Chip>127.0.0.1</Chip>: publishes &amp; acknowledges a Pub/Sub event, commits an
          ACID UUID row in AlloyDB Omni / PostgreSQL 18, replicates to Spanner SQL, projects
          realtime state to Firestore, writes an immutable Datastore audit entity, and sinks
          wide-column telemetry to Bigtable.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className={LABEL_CLS}>Workload / Event Pipeline</label>
            <input
              className={INPUT_CLS}
              value={pipelineWorkload}
              onChange={(e) => setPipelineWorkload(e.target.value)}
              placeholder="global-payment-settlement"
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Settlement Amount (USD)</label>
            <input
              className={INPUT_CLS}
              value={pipelineAmount}
              onChange={(e) => setPipelineAmount(e.target.value)}
              placeholder="249.50"
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Target GCP Region Tag</label>
            <input
              className={INPUT_CLS}
              value={pipelineRegion}
              onChange={(e) => setPipelineRegion(e.target.value)}
              placeholder="europe-west1"
            />
          </div>
        </div>

        <div data-action-toolbar="true" className="flex flex-wrap items-center gap-3">
          <Btn
            variant="primary"
            icon={Play}
            busy={busy === 'arch-pipeline'}
            onClick={handleRunPipeline}
            featureId="EMU_BTN_RUN_6ENGINE_PIPELINE"
          >
            Execute 6-Engine Transaction Pipeline
          </Btn>
          <label
            data-feature-id="EMU_OPT_PIPELINE_AUTO_START"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={pipelineAutoStart}
              onChange={(e) => setPipelineAutoStart(e.target.checked)}
              className="accent-amber-500"
            />
            <span>Auto-Start Any Stopped Local Engines</span>
          </label>
        </div>

        {pipelineReport && (
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-xs">
              <div>
                <div className="text-[10px] uppercase text-zinc-500">Correlation TX ID</div>
                <div className="font-bold text-amber-700 dark:text-amber-300 truncate">
                  {pipelineReport.txId}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-zinc-500">AlloyDB Ledger UUID</div>
                <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {pipelineReport.ledgerUuid || 'n/a'}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-zinc-500">End-to-End Latency</div>
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  {pipelineReport.totalElapsedMs} ms
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-zinc-500">Cloud Burn Saved</div>
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  {fmtUsd(pipelineReport.cloudEquivalentCostPerHr)}/hr -&gt; $0.00
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {(pipelineReport.stages || []).map((st) => {
                const MetaIcon = EMULATOR_META[st.emulatorType]?.icon || Server;
                const widthPct =
                  st.status === 'SKIPPED'
                    ? 0
                    : Math.max(6, Math.min(100, Math.round((st.latencyMs / maxStageMs) * 100)));
                return (
                  <div
                    key={st.stageOrder}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2.5 space-y-1.5 text-[11px] font-mono"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                        <MetaIcon className="w-3.5 h-3.5 text-amber-500" />
                        <span>
                          {st.stageOrder}. {EMULATOR_META[st.emulatorType]?.short || st.emulatorType}
                        </span>
                      </span>
                      <StatusPill
                        tone={
                          st.status === 'PASSED'
                            ? 'emerald'
                            : st.status === 'SKIPPED'
                              ? 'zinc'
                              : 'rose'
                        }
                      >
                        {st.status === 'PASSED' ? `${st.latencyMs} ms` : st.status}
                      </StatusPill>
                    </div>
                    <div className="text-[10px] uppercase text-zinc-500">{st.role}</div>
                    <div className="h-1.5 w-full rounded bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full ${
                          st.status === 'PASSED' ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-zinc-600 dark:text-zinc-400 break-words">
                      {st.detail}
                    </div>
                    {st.artifactId && <Chip className="inline-block break-all">{st.artifactId}</Chip>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Panel>

      <Panel
        title="CI/CD Local Integration Test & GitHub Actions Harness Generator"
        icon={FileCode2}
        right={
          <Btn
            icon={RefreshCw}
            onClick={fetchHarness}
            featureId="EMU_BTN_REFRESH_HARNESS"
          >
            Regenerate
          </Btn>
        }
      >
        <div
          role="tablist"
          aria-label="CI Test Harness Format"
          className="cp-segmented-menu flex flex-wrap gap-1.5"
        >
          {HARNESS_FORMATS.map((f) => {
            const isActive = harnessFormat === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-feature-id={`EMU_HARNESS_${f.id}`}
                onClick={() => setHarnessFormat(f.id)}
                className={`px-3 h-8 rounded-md border text-xs font-bold cursor-pointer transition ${
                  isActive ? TAB_ACTIVE : TAB_INACTIVE
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <pre className="max-h-72 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
          {activeHarnessCode || 'Generating project-scoped integration test harness...'}
        </pre>

        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={copiedKey === 'ci-harness' ? Check : Copy}
            onClick={() =>
              copy('ci-harness', activeHarnessCode, `Copied ${activeHarnessMeta.filename}.`)
            }
            disabled={!activeHarnessCode}
            featureId="EMU_BTN_COPY_HARNESS"
          >
            Copy {activeHarnessMeta.filename}
          </Btn>
          <Btn
            icon={Download}
            onClick={handleDownloadHarness}
            disabled={!activeHarnessCode}
            featureId="EMU_BTN_DOWNLOAD_HARNESS"
          >
            Download {activeHarnessMeta.filename}
          </Btn>
        </div>
      </Panel>
    </div>
  );

  /* ============================================================================
   * Tab 3: CLOUD_SCHEMA_SYNC
   * ============================================================================ */

  const cloudSummary = (type) => {
    switch (type) {
      case 'PUBSUB':
        return {
          count: `${counts.pubsubTopics ?? 0} topics / ${counts.pubsubSubscriptions ?? 0} subscriptions`,
          names: (assets.pubsubTopics || []).map((t) => t.shortName),
          api: apiStatus.pubsub,
        };
      case 'FIRESTORE':
        return {
          count: `${(assets.firestoreDatabases || []).filter((d) => !/DATASTORE/i.test(d.type || '')).length} Firestore database(s)`,
          names: (assets.firestoreDatabases || [])
            .filter((d) => !/DATASTORE/i.test(d.type || ''))
            .map((d) => d.shortName),
          api: apiStatus.firestore,
        };
      case 'DATASTORE':
        return {
          count: `${(assets.firestoreDatabases || []).filter((d) => /DATASTORE/i.test(d.type || '')).length} Datastore-mode database(s)`,
          names: (assets.firestoreDatabases || [])
            .filter((d) => /DATASTORE/i.test(d.type || ''))
            .map((d) => d.shortName),
          api: apiStatus.firestore,
        };
      case 'SPANNER':
        return {
          count: `${counts.spannerInstances ?? 0} instance(s)`,
          names: (assets.spannerInstances || []).map((i) => i.shortName),
          api: apiStatus.spanner,
        };
      case 'ALLOYDB_OMNI':
        return {
          count: `${counts.alloydbClusters ?? 0} AlloyDB cluster(s)`,
          names: (assets.alloydbClusters || []).map((c) =>
            c.location ? `${c.shortName} (${c.location})` : c.shortName
          ),
          api: apiStatus.alloydb,
        };
      default:
        return {
          count: `${counts.bigtableInstances ?? 0} instance(s)`,
          names: (assets.bigtableInstances || []).map((i) => i.shortName),
          api: apiStatus.bigtable,
        };
    }
  };

  const apiTone = (s) =>
    s === 'ENABLED' ? 'emerald' : s === 'API_DISABLED' || s === 'PERMISSION_DENIED' ? 'amber' : 'zinc';

  const cloudBurnTotal = emulators.reduce(
    (sum, e) => sum + (Number(e.cloudConsoleBurnUsdPerHr) || 0),
    0
  );

  const syncTab = (
    <div className="space-y-3">
      <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Left column is read live from Google Cloud project{' '}
        <Chip>{projectId || 'your-gcp-project'}</Chip>; right column is your
        local <Chip>127.0.0.1</Chip> emulator. Cloning only reads from Cloud and
        writes to the local emulator.
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {EMULATOR_ORDER.map((type) => {
          const em = byType[type];
          if (!em) return null;
          const meta = EMULATOR_META[type];
          const Icon = meta.icon;
          const cs = cloudSummary(type);
          const running = em.status === 'RUNNING';
          const clone = cloneResults[type];
          const rt = getRuntimeConfig(type);
          const rm = remediation[type];
          return (
            <div
              key={type}
              data-emulator-type={type}
              data-emulator-port={em.port}
              data-emulator-mode={rt.mode}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 space-y-3"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                <Icon className="w-4 h-4 text-amber-500" />
                {em.displayName}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-zinc-500">
                      <Cloud className="w-3 h-3" />
                      Live Cloud
                    </span>
                    <StatusPill tone={apiTone(cs.api)}>{cs.api || 'UNKNOWN'}</StatusPill>
                  </div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {cs.count}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {cs.names.slice(0, 6).map((n) => (
                      <Chip key={n}>{n}</Chip>
                    ))}
                    {cs.names.length > 6 && (
                      <span className="text-[10px] text-zinc-500">
                        +{cs.names.length - 6} more
                      </span>
                    )}
                    {cs.names.length === 0 && (
                      <span className="text-[10px] text-zinc-500">
                        No resources found.
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-zinc-500">
                      <Server className="w-3 h-3" />
                      Local Emulator
                    </span>
                    <StatusPill tone={running ? 'emerald' : 'zinc'}>
                      {running ? 'RUNNING' : 'STOPPED'}
                    </StatusPill>
                  </div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {em.hostPort}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {fmtUsd(em.localBurnUsdPerHr)}/hr local compute
                  </div>
                </div>
              </div>

              {rm && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-zinc-900 dark:text-zinc-100 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{rm.error}</span>
                </div>
              )}

              <div data-action-toolbar="true" className="flex flex-wrap items-center gap-2">
                {!running ? (
                  <Btn
                    variant="primary"
                    icon={Play}
                    onClick={() => handleStart(type)}
                    busy={busy === `start-${type}`}
                    disabled={rt.startBlocked}
                    title={rt.startBlockedTitle}
                    featureId="EMU_BTN_START_EMULATOR"
                    ariaLabel={`Start Emulator ${meta.short}`}
                  >
                    Start {meta.short}
                  </Btn>
                ) : (
                  <Btn
                    variant="danger"
                    icon={Square}
                    onClick={() => handleStop(type)}
                    busy={busy === `stop-${type}`}
                    featureId="EMU_BTN_STOP_EMULATOR"
                    ariaLabel={`Stop Emulator ${meta.short}`}
                  >
                    Stop {meta.short}
                  </Btn>
                )}
                <Btn
                  variant={running ? 'primary' : 'default'}
                  icon={GitCompareArrows}
                  onClick={() => handleClone(type)}
                  busy={busy === `clone-${type}`}
                  disabled={!running}
                  title={running ? undefined : 'Start the local emulator first'}
                  featureId="EMU_BTN_CLONE_SCHEMA"
                  ariaLabel={`Clone Cloud Schema to Local Emulator ${meta.short}`}
                >
                  Clone Cloud Schema to Local Emulator
                </Btn>
              </div>

              {clone && (
                <div
                  className={`rounded-md border p-2.5 space-y-1 text-[11px] ${
                    clone.ok === false
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                      : 'border-emerald-500/40 bg-emerald-500/10 text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  <div className="font-semibold">
                    {clone.ok === false ? clone.error : clone.summary}
                  </div>
                  {(clone.clonedItems || []).slice(0, 12).map((it, idx) => (
                    <div key={`${it.kind}-${it.name}-${idx}`} className="">
                      <Chip>{it.kind}</Chip> {it.name}{' '}
                      <span className="text-zinc-500">{it.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Panel title="FinOps: Local Inner-Loop vs Cloud Dev Instance Burn" icon={DollarSign}>
        <div className="overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-[11px]">
            <thead className="bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400">
              <tr>
                <th className="text-left px-2.5 py-1.5">Service</th>
                <th className="text-left px-2.5 py-1.5">Local Emulator</th>
                <th className="text-left px-2.5 py-1.5">Cloud Dev Instance (reference)</th>
                <th className="text-left px-2.5 py-1.5">Cloud / 730h month</th>
                <th className="text-left px-2.5 py-1.5">Savings</th>
              </tr>
            </thead>
            <tbody>
              {emulators.map((e) => (
                <tr
                  key={e.emulatorType}
                  className="border-t border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"
                >
                  <td className="px-2.5 py-1.5">{EMULATOR_META[e.emulatorType]?.short}</td>
                  <td className="px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
                    {fmtUsd(e.localBurnUsdPerHr)}/hr
                  </td>
                  <td className="px-2.5 py-1.5">{fmtUsd(e.cloudConsoleBurnUsdPerHr)}/hr</td>
                  <td className="px-2.5 py-1.5">
                    {fmtUsd((Number(e.cloudConsoleBurnUsdPerHr) || 0) * 730)}
                  </td>
                  <td className="px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
                    {fmtUsd(
                      ((Number(e.cloudConsoleBurnUsdPerHr) || 0) -
                        (Number(e.localBurnUsdPerHr) || 0)) *
                        730
                    )}
                    /mo
                  </td>
                </tr>
              ))}
              <tr className="border-t border-zinc-300 dark:border-zinc-700 font-bold text-zinc-900 dark:text-zinc-100">
                <td className="px-2.5 py-1.5">All {emulators.length || EMULATOR_ORDER.length} services</td>
                <td className="px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
                  {fmtUsd(burnTotal)}/hr
                </td>
                <td className="px-2.5 py-1.5">{fmtUsd(cloudBurnTotal)}/hr</td>
                <td className="px-2.5 py-1.5">{fmtUsd(cloudBurnTotal * 730)}</td>
                <td className="px-2.5 py-1.5 text-emerald-700 dark:text-emerald-300">
                  {fmtUsd((cloudBurnTotal - burnTotal) * 730)}/mo
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="text-[10px] text-zinc-500 leading-relaxed">
          Cloud figures are the reference development-tier hourly burn reported by
          the CloudPulse backend for an always-on dev instance of each service;
          local emulators run on your own machine at <Chip>$0.00/hr</Chip> of
          Google Cloud spend.
        </div>
      </Panel>
    </div>
  );

  /* ============================================================================
   * Tab 4: ENV_AND_LOGS
   * ============================================================================ */

  const envText = (() => {
    if (envFormat === 'bash') return bundle.bash || '';
    if (envFormat === 'dotenv') return bundle.dotenv || '';
    if (envFormat === 'dockerCompose') return bundle.dockerCompose || '';
    return bundle.sdkSnippets?.combined || '';
  })();

  const logsTab = (
    <div className="space-y-3">
      <Panel title="*_EMULATOR_HOST Environment Exporter" icon={FileCode2}>
        <div
          role="tablist"
          aria-label="Environment Export Format"
          className="cp-segmented-menu flex flex-wrap gap-1.5"
        >
          {ENV_FORMATS.map((f) => {
            const isActive = envFormat === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-feature-id={`EMU_FMT_${f.id}`}
                onClick={() => setEnvFormat(f.id)}
                className={`px-3 h-8 rounded-md border text-xs font-bold cursor-pointer transition ${
                  isActive ? TAB_ACTIVE : TAB_INACTIVE
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {envFormat === 'sdk' ? (
          <div className="space-y-2">
            {[
              ['Node.js', bundle.sdkSnippets?.nodejs],
              ['Python', bundle.sdkSnippets?.python],
              ['Go', bundle.sdkSnippets?.go],
            ].map(([lang, code]) => (
              <div key={lang} className="space-y-1">
                <div className="text-[10px] font-bold uppercase text-zinc-500">
                  {lang}
                </div>
                <pre className="max-h-56 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
                  {code || 'No snippet available.'}
                </pre>
              </div>
            ))}
          </div>
        ) : (
          <pre className="max-h-72 overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-2.5 text-[11px] font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
            {envText || 'Environment bundle will appear after the fleet scan completes.'}
          </pre>
        )}

        <div data-action-toolbar="true" className="flex flex-wrap gap-2">
          <Btn
            variant="primary"
            icon={copiedKey === 'env-bundle' ? Check : Copy}
            onClick={() =>
              copy('env-bundle', envText, 'Copied emulator environment bundle.')
            }
            disabled={!envText}
            featureId="EMU_BTN_COPY_ENV_BUNDLE"
          >
            Copy Environment Bundle
          </Btn>
          {onRunInShell && bundle.bash && (
            <Btn
              variant="secondary"
              icon={Terminal}
              onClick={() => onRunInShell(bundle.bash)}
              featureId="EMU_BTN_SHELL_ENV_BUNDLE"
            >
              Export in Cloud Shell
            </Btn>
          )}
          {navigateStudio && (
            <Btn
              variant="secondary"
              icon={ArrowRight}
              onClick={() => navigateStudio('FUNCTIONS_STUDIO')}
              featureId="EMU_BTN_JUMP_CLOUD_PUBSUB"
            >
              Open Cloud Eventarc &amp; Pub/Sub Studio
            </Btn>
          )}
        </div>
      </Panel>

      <Panel
        title="Live Emulator Process Logs (stdout / stderr)"
        icon={Terminal}
        right={
          <label
            data-feature-id="EMU_OPT_LOGS_AUTO_REFRESH"
            className="flex items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-400 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={logsAuto}
              onChange={(e) => setLogsAuto(e.target.checked)}
              className="accent-amber-500"
            />
            Auto-refresh every 3s
          </label>
        }
      >
        <div
          role="tablist"
          aria-label="Emulator Log Selector"
          className="cp-segmented-menu flex flex-wrap gap-1.5"
        >
          {EMULATOR_ORDER.map((type) => {
            const isActive = logType === type;
            const Icon = EMULATOR_META[type].icon;
            return (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-feature-id={`EMU_LOGPILL_${type}`}
                onClick={() => setLogType(type)}
                className={`px-3 h-8 rounded-md border text-xs font-bold flex items-center gap-2 cursor-pointer transition ${
                  isActive ? TAB_ACTIVE : TAB_INACTIVE
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{EMULATOR_META[type].short}</span>
              </button>
            );
          })}
        </div>

        {(() => {
          const logRt = getRuntimeConfig(logType);
          const logRm = remediation[logType];
          return (
            <>
              <div
                data-action-toolbar="true"
                data-emulator-type={logType}
                data-emulator-port={byType[logType]?.port}
                data-emulator-mode={logRt.mode}
                className="flex flex-wrap items-center gap-2"
              >
                <Btn
                  icon={RefreshCw}
                  busy={logBusy}
                  onClick={() => fetchLogs(logType)}
                  featureId="EMU_BTN_REFRESH_LOGS"
                >
                  Refresh Logs
                </Btn>
                <Btn
                  icon={Wifi}
                  busy={busy === `probe-${logType}`}
                  onClick={() => handleProbe(logType)}
                  featureId="EMU_BTN_PROBE_PORT"
                  ariaLabel={`Probe TCP Port ${EMULATOR_META[logType].short}`}
                >
                  Probe TCP Port
                </Btn>
                {byType[logType]?.status === 'RUNNING' ? (
                  <Btn
                    variant="danger"
                    icon={Square}
                    busy={busy === `stop-${logType}`}
                    onClick={() => handleStop(logType)}
                    featureId="EMU_BTN_STOP_EMULATOR"
                    ariaLabel={`Stop Emulator ${EMULATOR_META[logType].short}`}
                  >
                    Stop {EMULATOR_META[logType].short}
                  </Btn>
                ) : (
                  <Btn
                    variant="primary"
                    icon={Play}
                    busy={busy === `start-${logType}`}
                    disabled={logRt.startBlocked}
                    title={logRt.startBlockedTitle}
                    onClick={() => handleStart(logType)}
                    featureId="EMU_BTN_START_EMULATOR"
                    ariaLabel={`Start Emulator ${EMULATOR_META[logType].short}`}
                  >
                    Start {EMULATOR_META[logType].short}
                  </Btn>
                )}
                {logData && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                    <StatusPill tone={logData.portOpen ? 'emerald' : 'zinc'}>
                      {logData.status}
                    </StatusPill>
                    <span>PID {fmtNum(logData.pid)}</span>
                    <span>RSS {fmtNum(logData.rssMb, ' MB')}</span>
                    <span>RTT {fmtNum(logData.tcpRttMs, ' ms')}</span>
                  </div>
                )}
              </div>
              {logRm && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-zinc-900 dark:text-zinc-100 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{logRm.error}</span>
                </div>
              )}
            </>
          );
        })()}

        {probeResults[logType] && (
          <div className="text-[11px] text-zinc-700 dark:text-zinc-300">
            Probe: {probeResults[logType].hostPort}{' '}
            {probeResults[logType].portOpen ? 'open' : 'closed'}, RTT{' '}
            {fmtNum(probeResults[logType].tcpRttMs, ' ms')}
          </div>
        )}

        <pre
          ref={logRef}
          className="h-72 overflow-auto rounded-md border border-zinc-300 dark:border-zinc-800 bg-zinc-950 text-zinc-200 p-2.5 text-[11px] font-mono whitespace-pre-wrap break-all"
        >
          {logData
            ? (logData.lines || []).length > 0
              ? logData.lines.join('\n')
              : 'No output captured yet. Logs appear once this emulator is started from CloudPulse.'
            : 'Loading emulator log buffer...'}
        </pre>
      </Panel>
    </div>
  );

  const sdkBinaryMatrixStrip = (
    <CollapsibleStrip
      defaultOpen={false}
      icon={Package}
      label={`Local SDK ${
        sdkBinaryMatrixData.resolvedVersion || 'CLI'
      } & Emulator Binary Matrix`}
      count={
        sdkReleaseNotes
          ? `${sdkBinaryMatrixData.installedCount}/${SDK_BINARY_MATRIX_KEYS.length}`
          : undefined
      }
      badge={
        sdkBinaryMatrixData.coreDate
          ? `Core ${sdkBinaryMatrixData.coreDate}`
          : sdkReleaseLoading
            ? 'Loading'
            : undefined
      }
      summary={
        sdkReleaseLoading
          ? 'Reading installed gcloud binaries & latest SDK release notes...'
          : sdkBinaryMatrixData.summaryLine ||
            (sdkReleaseError
              ? 'Release notes unavailable — expand for gcloud components update'
              : 'Expand for installed binary versions & latest SDK release notes')
      }
    >
      <div className="space-y-4 pt-1">
        {/* Top utility bar with 1-click copyable gcloud components update */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#10141d] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
            <Terminal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              Google Cloud SDK{' '}
              <span className="font-mono tabular-nums">
                {sdkBinaryMatrixData.resolvedVersion || 'detecting...'}
              </span>
            </span>
            {sdkBinaryMatrixData.coreDate && (
              <span className="px-2 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                {sdkBinaryMatrixData.coreDate}
              </span>
            )}
            {sdkReleaseNotes && (
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {sdkBinaryMatrixData.installedCount} of{' '}
                {SDK_BINARY_MATRIX_KEYS.length} tracked local binaries installed
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <code className="px-2.5 py-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 font-mono text-xs text-zinc-800 dark:text-zinc-200">
              {SDK_COMPONENTS_UPDATE_CMD}
            </code>
            <button
              type="button"
              onClick={() =>
                copy(
                  'sdk-components-update',
                  SDK_COMPONENTS_UPDATE_CMD,
                  'Copied gcloud components update command.'
                )
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/60 text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer transition-colors"
            >
              {copiedKey === 'sdk-components-update' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              )}
              <span>
                {copiedKey === 'sdk-components-update' ? 'Copied' : 'Copy Update CLI'}
              </span>
            </button>
            {onRunInShell && (
              <button
                type="button"
                onClick={() => onRunInShell(SDK_COMPONENTS_UPDATE_CMD)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 hover:border-amber-500/60 text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer transition-colors"
              >
                <Terminal className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Run in Shell</span>
              </button>
            )}
          </div>
        </div>

        {/* Graceful loading / unavailable notice */}
        {sdkReleaseLoading && !sdkReleaseNotes && (
          <div className="flex items-center gap-2 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#10141d] px-3.5 py-2.5 text-xs text-zinc-600 dark:text-zinc-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              Querying <code className="font-mono">/api/gcloud-lab/release-notes</code>{' '}
              for installed SDK components and release notes...
            </span>
          </div>
        )}

        {!sdkReleaseLoading && sdkReleaseError && !sdkReleaseNotes && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              {sdkReleaseError} You can still run{' '}
              <code className="font-mono">{SDK_COMPONENTS_UPDATE_CMD}</code> locally
              to keep emulator binaries current.
            </span>
          </div>
        )}

        {/* Installed Local Binary Versions Grid */}
        {sdkReleaseNotes && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                <Cpu className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Installed Local Binary Versions</span>
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Live host inventory via <code className="font-mono">gcloud components list</code>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {sdkBinaryMatrixData.rows.map((bin) => {
                const isInstalled = Boolean(bin.version);
                return (
                  <div
                    key={bin.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#10141d] px-3 py-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {bin.label}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 shrink-0">
                          {bin.group}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {bin.id}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded border font-mono tabular-nums text-[11px] font-semibold ${
                        isInstalled
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {isInstalled ? bin.version : 'Not installed'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Latest SDK Release Notes (releases[0]) */}
        {sdkBinaryMatrixData.latestRelease && (
          <div className="space-y-2.5 rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#10141d] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  Latest SDK Release Notes
                </span>
                {sdkBinaryMatrixData.latestRelease.version && (
                  <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/15 text-[11px] font-mono font-semibold text-amber-900 dark:text-amber-200">
                    v{sdkBinaryMatrixData.latestRelease.version}
                  </span>
                )}
                {sdkBinaryMatrixData.latestRelease.date && (
                  <span className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    {sdkBinaryMatrixData.latestRelease.date}
                  </span>
                )}
              </div>
              {sdkBinaryMatrixData.highlightedNotes.length > 0 && (
                <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  {sdkBinaryMatrixData.highlightedNotes.length} Emulator &amp; Local Tooling{' '}
                  {sdkBinaryMatrixData.highlightedNotes.length === 1 ? 'Upgrade' : 'Upgrades'}
                </span>
              )}
            </div>

            {sdkBinaryMatrixData.breakingChanges.length > 0 && (
              <div className="rounded-md border border-red-500/30 bg-red-500/10 p-2.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Breaking Changes</span>
                </div>
                <ul className="space-y-1 text-xs text-red-800 dark:text-red-200 list-disc pl-4">
                  {sdkBinaryMatrixData.breakingChanges.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {sdkBinaryMatrixData.highlightedNotes.length > 0 ? (
              <div className="space-y-1.5">
                {sdkBinaryMatrixData.highlightedNotes.map((entry, idx) => (
                  <div
                    key={`${entry.category}-${idx}`}
                    className="flex flex-wrap sm:flex-nowrap items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    <span className="px-1.5 py-0.5 rounded border border-amber-500/35 bg-amber-500/15 text-[11px] font-semibold text-amber-900 dark:text-amber-200 shrink-0">
                      {entry.category}
                    </span>
                    <span className="leading-relaxed">{entry.text}</span>
                  </div>
                ))}
              </div>
            ) : sdkBinaryMatrixData.otherNotes.length > 0 ? (
              <div className="space-y-1.5">
                {sdkBinaryMatrixData.otherNotes.slice(0, 6).map((entry, idx) => (
                  <div
                    key={`${entry.category}-${idx}`}
                    className="flex flex-wrap sm:flex-nowrap items-start gap-2 rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-[#151a25] px-3 py-2 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 shrink-0">
                      {entry.category}
                    </span>
                    <span className="leading-relaxed">{entry.text}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No emulator or local-tooling items listed in this release summary.
              </p>
            )}
          </div>
        )}
      </div>
    </CollapsibleStrip>
  );

  return (
    <div className="space-y-3">
      {header}
      {sdkBinaryMatrixStrip}
      {activeSubTab === 'FLEET_CONTROL' && fleetTab}
      {activeSubTab === 'LIVE_WORKBENCH' && workbenchTab}
      {activeSubTab === 'PIPELINE_AND_CHAOS' && pipelineTab}
      {activeSubTab === 'CLOUD_SCHEMA_SYNC' && syncTab}
      {activeSubTab === 'ENV_AND_LOGS' && (
        <div className="space-y-4">
          <EmulatorConnectCodePanel
            projectId={projectId}
            emulators={emulators}
            onRefreshOverview={() => fetchOverview(true)}
            onShowToast={toast}
            onRunInShell={onRunInShell}
          />
          {logsTab}
        </div>
      )}
    </div>
  );
}
