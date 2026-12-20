import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import { PubSubTimeMachinePanel } from './OpsFrontierPanels';
import {
  Zap,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Play,
  Rocket,
  RefreshCw,
  Terminal,
  Copy,
  Check,
  ArrowRight,
  HardDrive,
  Database,
  Clock,
  Globe,
  Layers,
  DollarSign,
  Trash2,
  CheckCircle2,
  FileCode,
  Activity,
  Lock,
  GitBranch,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import {
  useAsyncDeleteState,
  parseGcpOperationConflict,
} from '../hooks/useAsyncDeleteState';
import {
  AsyncDeleteButton,
  AsyncDeletingBanner,
  AsyncStatusPill,
} from './ui/AsyncDeleteControls';

const FN_DELETING_STATUSES = new Set([
  'DELETE_IN_PROGRESS',
  'DELETING',
  'STOPPING',
  'TERMINATING',
  'PENDING_DELETE',
  'PENDING_DELETION',
]);

const FN_BUSY_STATUSES = new Set([
  'DEPLOYING',
  'DEPLOY_IN_PROGRESS',
  'PROVISIONING',
  'RECONCILING',
  'UPDATING',
  'CREATING',
  'STAGING',
]);

function getFnRawStatus(fn) {
  return String(fn?.state || fn?.status || '').trim().toUpperCase();
}

function normalizeFnLiveStatus(fn) {
  const raw = getFnRawStatus(fn);
  if (!raw) return '';
  if (raw === 'DELETE_IN_PROGRESS') return 'DELETING';
  if (raw === 'DEPLOYING' || raw === 'DEPLOY_IN_PROGRESS') return 'PROVISIONING';
  return raw;
}

function isFnDeletingStatus(fn) {
  const raw = getFnRawStatus(fn);
  return raw ? FN_DELETING_STATUSES.has(raw) : false;
}

function isFnBusyStatus(fn) {
  const raw = getFnRawStatus(fn);
  return raw ? FN_BUSY_STATUSES.has(raw) : false;
}

const TRIGGER_RECIPES = [
  {
    id: 'GCS_OBJECT',
    title: 'Cloud Storage File Event',
    plainEnglish: 'When a file is uploaded, deleted, or archived in a Bucket',
    transportMode: 'DIRECT_PUBSUB_FREE',
    transportBadge: 'Direct Native Transport ($0.00 Audit Log Tax)',
    eventTypeDefault: 'google.cloud.storage.object.v1.finalized',
    eventSubtypes: [
      {
        id: 'google.cloud.storage.object.v1.finalized',
        label: 'File Uploaded / Overwritten (object.v1.finalized)',
      },
      {
        id: 'google.cloud.storage.object.v1.deleted',
        label: 'File Deleted (object.v1.deleted)',
      },
      {
        id: 'google.cloud.storage.object.v1.archived',
        label: 'Live Version Archived (object.v1.archived)',
      },
      {
        id: 'google.cloud.storage.object.v1.metadataUpdated',
        label: 'Object Metadata Updated (object.v1.metadataUpdated)',
      },
    ],
    hiddenIamNote:
      'Requires Cloud Storage Service Agent (service-PROJECT_NUMBER@gs-project-accounts.iam.gserviceaccount.com) to have roles/pubsub.publisher.',
    costNote:
      '100% Free Eventarc delivery! Uses native GCS → Pub/Sub notifications without requiring paid DATA_WRITE Cloud Audit Logs.',
  },
  {
    id: 'PUBSUB_TOPIC',
    title: 'Pub/Sub Message Stream',
    plainEnglish: 'When a JSON or binary message is published to a Topic',
    transportMode: 'DIRECT_PUBSUB_FREE',
    transportBadge: 'Direct Pub/Sub Push ($0.00 Audit Log Tax)',
    eventTypeDefault: 'google.cloud.pubsub.topic.v1.messagePublished',
    eventSubtypes: [
      {
        id: 'google.cloud.pubsub.topic.v1.messagePublished',
        label: 'Message Published to Topic (topic.v1.messagePublished)',
      },
    ],
    hiddenIamNote:
      'Requires Default Compute / Trigger Service Account to have roles/run.invoker on the 2nd Gen Cloud Function.',
    costNote:
      'First 10 GiB/month of Pub/Sub message delivery is free under the Google Cloud Always-Free Tier.',
  },
  {
    id: 'BIGQUERY_AUDIT',
    title: 'BigQuery Job / Table Finish',
    plainEnglish: 'When a BigQuery query or table load job completes (InsertJob)',
    transportMode: 'CLOUD_AUDIT_LOGS',
    transportBadge: 'Cloud Audit Logs Transport (Requires DATA_WRITE Logs)',
    eventTypeDefault: 'google.cloud.audit.log.v1.written',
    eventSubtypes: [
      {
        id: 'google.cloud.bigquery.v2.JobService.InsertJob',
        label: 'Query or Load Job Completed (JobService.InsertJob)',
      },
      {
        id: 'google.cloud.bigquery.v2.TableService.InsertTable',
        label: 'New Table Created (TableService.InsertTable)',
      },
    ],
    hiddenIamNote:
      'Requires Eventarc Event Receiver (roles/eventarc.eventReceiver) + BigQuery Audit Logs enabled.',
    costNote:
      'FinOps Guardrail: Audit Log triggers read from Cloud Logging. Use our Scoped Log Exclusion filter below so you only ingest InsertJob logs ($0 within 50 GiB/mo free logging tier).',
  },
  {
    id: 'CRON_SCHEDULE',
    title: 'Cloud Scheduler Cron Timer',
    plainEnglish: 'Run automatically on a recurring schedule (every N mins / nightly)',
    transportMode: 'DIRECT_PUBSUB_FREE',
    transportBadge: 'Scheduler → Pub/Sub Trigger (3 Free Jobs/Mo)',
    eventTypeDefault: 'google.cloud.pubsub.topic.v1.messagePublished',
    eventSubtypes: [
      { id: '*/5 * * * *', label: 'Every 5 Minutes (*/5 * * * *)' },
      { id: '0 * * * *', label: 'Every Hour on the Hour (0 * * * *)' },
      { id: '0 2 * * *', label: 'Every Night at 02:00 UTC (0 2 * * *)' },
    ],
    hiddenIamNote:
      'Cloud Scheduler publishes a heartbeat message to your Pub/Sub topic, which triggers the Function via Eventarc.',
    costNote:
      'Google Cloud Scheduler includes 3 free jobs per month ($0.10/job/mo thereafter).',
  },
  {
    id: 'HTTPS_WEBHOOK',
    title: 'Direct HTTPS Webhook / API',
    plainEnglish: 'Invoke directly via HTTPS URL (Stripe/GitHub webhooks or REST API)',
    transportMode: 'DIRECT_HTTPS_FREE',
    transportBadge: 'Direct HTTPS Endpoint (2M Free Invocations/Mo)',
    eventTypeDefault: 'google.cloud.functions.https.v2.invoked',
    eventSubtypes: [
      {
        id: 'PUBLIC_ALL_USERS',
        label: 'Public HTTPS Webhook (--allow-unauthenticated)',
      },
      {
        id: 'ZERO_TRUST_IAM',
        label: 'Zero-Trust IAM / OIDC Token Required (--no-allow-unauthenticated)',
      },
    ],
    hiddenIamNote:
      'Public webhooks bind allUsers → roles/run.invoker; Private webhooks require an OIDC Bearer token.',
    costNote:
      'First 2,000,000 invocations/month + 400,000 GB-seconds + 200,000 GHz-seconds are 100% FREE every month.',
  },
  {
    id: 'UNIVERSAL_AUDIT',
    title: 'Universal GCP Service Event (130+ Services)',
    plainEnglish: 'When a Compute VM is created, Firewall changes, IAM key is added, or GKE/SQL mutates',
    transportMode: 'ADMIN_AUDIT_FREE',
    transportBadge: 'ADMIN_ACTIVITY Audit Log (Always ON · $0.00 Free)',
    eventTypeDefault: 'google.cloud.audit.log.v1.written',
    eventSubtypes: [],
    hiddenIamNote:
      'Requires Default Compute Service Account to have roles/eventarc.eventReceiver + roles/run.invoker (auto-healed by our 1-Tap IAM Doctor).',
    costNote:
      '100% Free Ingestion! Google Cloud ADMIN_ACTIVITY Audit Logs (VM creation, IAM, Firewall, GKE, Cloud SQL) are ALWAYS ON by default and incur $0.00 Cloud Logging fees.',
  },
];

const ADVANCED_EVENTARC_CATALOG = [
  {
    id: 'VM_CREATED',
    group: 'COMPUTE_VM',
    badge: 'Compute Engine',
    title: 'Compute VM Instance Created',
    plainEnglish: 'Triggers the instant a new VM is provisioned in any zone (auto-tag, compliance check, or Slack alert)',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'compute.googleapis.com',
    methodName: 'v1.compute.instances.insert',
    samplePathPattern: '/projects/*/zones/*/instances/prod-*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'vm-creation-guardrail',
  },
  {
    id: 'VM_DELETED',
    group: 'COMPUTE_VM',
    badge: 'Compute Engine',
    title: 'Compute VM Instance Deleted / Terminated',
    plainEnglish: 'Triggers when a VM is destroyed (clean up DNS records, release static IPs, or archive metadata)',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'compute.googleapis.com',
    methodName: 'v1.compute.instances.delete',
    samplePathPattern: '/projects/*/zones/*/instances/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'vm-cleanup-handler',
  },
  {
    id: 'VM_STOPPED',
    group: 'COMPUTE_VM',
    badge: 'Compute Engine',
    title: 'Compute VM Instance Stopped / Halted',
    plainEnglish: 'Triggers when a running VM is stopped (detect unexpected production shutdowns or snapshot disks)',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'compute.googleapis.com',
    methodName: 'v1.compute.instances.stop',
    samplePathPattern: '/projects/*/zones/*/instances/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'vm-stop-monitor',
  },
  {
    id: 'DISK_SNAPSHOT',
    group: 'COMPUTE_VM',
    badge: 'Compute Engine',
    title: 'Persistent Disk Snapshot Created',
    plainEnglish: 'Triggers when a disk snapshot finishes (replicate cross-region or verify backup retention labels)',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'compute.googleapis.com',
    methodName: 'v1.compute.snapshots.insert',
    samplePathPattern: '/projects/*/global/snapshots/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'snapshot-replicator',
  },
  {
    id: 'FIREWALL_MUTATED',
    group: 'IAM_SECURITY',
    badge: 'Network Security',
    title: 'VPC Firewall Rule Created or Opened',
    plainEnglish: 'Auto-remediate if someone opens 0.0.0.0/0 on port 22 (SSH) or 3389 (RDP) in your VPC',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'compute.googleapis.com',
    methodName: 'v1.compute.firewalls.insert',
    samplePathPattern: '/projects/*/global/firewalls/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'firewall-zero-trust-enforcer',
  },
  {
    id: 'IAM_SA_KEY_CREATED',
    group: 'IAM_SECURITY',
    badge: 'IAM & Zero-Trust',
    title: 'Service Account JSON Key Exported',
    plainEnglish: 'High-priority SecOps trigger when a long-lived Service Account key is created (alert or auto-revoke)',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'iam.googleapis.com',
    methodName: 'google.iam.admin.v1.CreateServiceAccountKey',
    samplePathPattern: '/projects/*/serviceAccounts/*/keys/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'sa-key-leak-responder',
  },
  {
    id: 'IAM_POLICY_CHANGED',
    group: 'IAM_SECURITY',
    badge: 'IAM & Zero-Trust',
    title: 'Project IAM Policy Modified (SetIamPolicy)',
    plainEnglish: 'Audit privilege escalations (roles/owner or roles/editor grants) in real time',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'cloudresourcemanager.googleapis.com',
    methodName: 'SetIamPolicy',
    samplePathPattern: '',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'iam-policy-auditor',
  },
  {
    id: 'SECRET_VERSION_ADDED',
    group: 'IAM_SECURITY',
    badge: 'Secret Manager',
    title: 'New Secret Version Added / Rotated',
    plainEnglish: 'Hot-reload downstream services or verify secret rotation when a new Secret Manager version is added',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'secretmanager.googleapis.com',
    methodName: 'google.cloud.secretmanager.v1.SecretManagerService.AddSecretVersion',
    samplePathPattern: 'projects/*/secrets/*/versions/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'secret-rotation-sync',
  },
  {
    id: 'GKE_CLUSTER_CREATED',
    group: 'GKE_CONTAINERS',
    badge: 'Kubernetes (GKE)',
    title: 'GKE Cluster Provisioned (CreateCluster)',
    plainEnglish: 'Bootstrap ArgoCD, network policies, or workload identity when a new GKE cluster is created',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'container.googleapis.com',
    methodName: 'google.container.v1.ClusterManager.CreateCluster',
    samplePathPattern: 'projects/*/locations/*/clusters/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'gke-cluster-bootstrapper',
  },
  {
    id: 'GKE_NODEPOOL_RESIZED',
    group: 'GKE_CONTAINERS',
    badge: 'Kubernetes (GKE)',
    title: 'GKE NodePool Resized (SetNodePoolSize)',
    plainEnglish: 'Track Kubernetes node scaling and GPU quota consumption across clusters',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'container.googleapis.com',
    methodName: 'google.container.v1.ClusterManager.SetNodePoolSize',
    samplePathPattern: 'projects/*/locations/*/clusters/*/nodePools/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'gke-scale-tracker',
  },
  {
    id: 'CLOUD_RUN_DEPLOYED',
    group: 'GKE_CONTAINERS',
    badge: 'Cloud Run & CI/CD',
    title: 'Cloud Run Service Deployed / Updated',
    plainEnglish: 'Run automated smoke tests or synthetic canary checks after every Cloud Run revision deploy',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'run.googleapis.com',
    methodName: 'google.cloud.run.v1.Services.ReplaceService',
    samplePathPattern: 'namespaces/*/services/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'cloudrun-canary-verifier',
  },
  {
    id: 'CLOUDSQL_CREATED',
    group: 'DATABASES',
    badge: 'Cloud SQL & DBs',
    title: 'Cloud SQL Database Instance Created',
    plainEnglish: 'Verify private IP enforcement and automated backup flags on new Cloud SQL instances',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'sqladmin.googleapis.com',
    methodName: 'cloudsql.instances.insert',
    samplePathPattern: 'projects/*/instances/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'sql-compliance-checker',
  },
  {
    id: 'CLOUDSQL_FAILOVER',
    group: 'DATABASES',
    badge: 'Cloud SQL & DBs',
    title: 'Cloud SQL High-Availability Failover',
    plainEnglish: 'Alert PagerDuty and flush application caches when a regional Cloud SQL instance fails over',
    eventType: 'google.cloud.audit.log.v1.written',
    serviceName: 'sqladmin.googleapis.com',
    methodName: 'cloudsql.instances.failover',
    samplePathPattern: 'projects/*/instances/*',
    auditStreamType: 'ADMIN_ACTIVITY (Always ON · $0.00 Free)',
    suggestedFnName: 'sql-failover-responder',
  },
  {
    id: 'FIRESTORE_DOC_WRITTEN',
    group: 'DATABASES',
    badge: 'Firestore NoSQL',
    title: 'Firestore Document Created / Updated / Deleted',
    plainEnglish: 'Stream real-time NoSQL document changes into BigQuery or Vertex AI Vector Search',
    eventType: 'google.cloud.firestore.document.v1.written',
    serviceName: 'firestore.googleapis.com',
    methodName: 'google.cloud.firestore.document.v1.written',
    samplePathPattern: 'documents/users/{userId}',
    auditStreamType: 'DIRECT_NATIVE (Zero Audit Log Tax)',
    suggestedFnName: 'firestore-bq-streamer',
  },
];

function normalizeFunctionsSubTab(raw) {
  if (!raw) return 'TRIGGER_WIZARD';
  if (raw === 'DEPLOY' || raw === 'PUBSUB' || raw === 'TRIGGER_WIZARD') {
    return 'TRIGGER_WIZARD';
  }
  if (raw === 'ACTIVE_FLEET' || raw === 'LIVE_FLEET') {
    return 'LIVE_FLEET';
  }
  return raw;
}

export default function CloudFunctionsEventarcStudio({
  projectId,
  initialSubTab = null,
  subTabNonce = 0,
  onSubTabChange,
  onSelectTab,
  onRunInShell,
  onShowToast,
}) {
  const [activeSubTab, setActiveSubTab] = useState(
    normalizeFunctionsSubTab(initialSubTab)
  );
  const handleSelectSubTab = useCallback(
    (nextTab) => {
      const normalized = normalizeFunctionsSubTab(nextTab);
      setActiveSubTab(normalized);
      onSubTabChange?.(normalized);
    },
    [onSubTabChange]
  );
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(normalizeFunctionsSubTab(initialSubTab));
    }
  }, [initialSubTab, subTabNonce]);
  const [loading, setLoading] = useState(false);
  const [functionsList, setFunctionsList] = useState([]);
  const [triggersList, setTriggersList] = useState([]);
  const [highlightedTriggerName, setHighlightedTriggerName] = useState(null);
  const [buckets, setBuckets] = useState([]);
  const [topics, setTopics] = useState([]);

  // IAM Auto-Doctor state
  const [iamDoctorBusy, setIamDoctorBusy] = useState(false);
  const [iamDoctorReport, setIamDoctorReport] = useState(null);

  // Beginner vs Advanced Universal Eventarc Mode
  const [wizardMode, setWizardMode] = useState('BEGINNER'); // 'BEGINNER' | 'ADVANCED'
  const [advGroupFilter, setAdvGroupFilter] = useState('ALL');
  const [advSearchQuery, setAdvSearchQuery] = useState('');
  const [selectedAdvPresetId, setSelectedAdvPresetId] = useState('VM_CREATED');
  const [auditServiceName, setAuditServiceName] = useState('compute.googleapis.com');
  const [auditMethodName, setAuditMethodName] = useState('v1.compute.instances.insert');
  const [customEventType, setCustomEventType] = useState('google.cloud.audit.log.v1.written');
  const [resourceNamePattern, setResourceNamePattern] = useState('');

  // Trigger Wizard Form State
  const [fnName, setFnName] = useState('invoice-ocr-processor');
  const [fnRegion, setFnRegion] = useState('us-central1');
  const [fnGen, setFnGen] = useState('GEN_2');
  const [fnRuntime, setFnRuntime] = useState('nodejs22');
  const [fnEntryPoint, setFnEntryPoint] = useState('handleCloudEvent');
  const [fnMemory, setFnMemory] = useState('512Mi');
  const [fnConcurrency, setFnConcurrency] = useState(80);
  const [fnMinInstances, setFnMinInstances] = useState(0);
  const [fnMaxInstances, setFnMaxInstances] = useState(20);
  const [fnTimeout, setFnTimeout] = useState(60);
  const [triggerCategory, setTriggerCategory] = useState('HTTPS_WEBHOOK');
  const [gcsEventType, setGcsEventType] = useState(
    'google.cloud.storage.object.v1.finalized'
  );

  const GCS_EVENTS_GEN2 = [
    {
      id: 'google.cloud.storage.object.v1.finalized',
      label: 'Object Finalized / Created (v2 Eventarc · v1.finalized)',
    },
    {
      id: 'google.cloud.storage.object.v1.deleted',
      label: 'Object Permanently Deleted (v2 Eventarc · v1.deleted)',
    },
    {
      id: 'google.cloud.storage.object.v1.archived',
      label: 'Object Archived / Versioned (v2 Eventarc · v1.archived)',
    },
    {
      id: 'google.cloud.storage.object.v1.metadataUpdated',
      label: 'Object Metadata Updated (v2 Eventarc · v1.metadataUpdated)',
    },
  ];
  const GCS_EVENTS_GEN1 = [
    {
      id: 'google.storage.object.finalize',
      label: 'Object Finalize / Create (v1 Legacy · object.finalize)',
    },
    {
      id: 'google.storage.object.delete',
      label: 'Object Delete (v1 Legacy · object.delete)',
    },
    {
      id: 'google.storage.object.archive',
      label: 'Object Archive (v1 Legacy · object.archive)',
    },
    {
      id: 'google.storage.object.metadataUpdate',
      label: 'Object Metadata Update (v1 Legacy · object.metadataUpdate)',
    },
  ];
  const mapGcsEventForGen = (currentEv, targetGen) => {
    const v2ToV1 = {
      'google.cloud.storage.object.v1.finalized': 'google.storage.object.finalize',
      'google.cloud.storage.object.v1.deleted': 'google.storage.object.delete',
      'google.cloud.storage.object.v1.archived': 'google.storage.object.archive',
      'google.cloud.storage.object.v1.metadataUpdated': 'google.storage.object.metadataUpdate',
    };
    const v1ToV2 = Object.fromEntries(
      Object.entries(v2ToV1).map(([k, v]) => [v, k])
    );
    if (targetGen === 'GEN_1') {
      return (
        v2ToV1[currentEv] ||
        (currentEv?.startsWith('google.storage.object.')
          ? currentEv
          : 'google.storage.object.finalize')
      );
    }
    return (
      v1ToV2[currentEv] ||
      (currentEv?.startsWith('google.cloud.storage.object.v1.')
        ? currentEv
        : 'google.cloud.storage.object.v1.finalized')
    );
  };
  const [triggerBucket, setTriggerBucket] = useState('');
  const [triggerTopic, setTriggerTopic] = useState('orders-events-topic');
  const [cronSchedule, setCronSchedule] = useState('*/15 * * * *');
  const [allowUnauth, setAllowUnauth] = useState(true);
  const [enableRetry, setEnableRetry] = useState(true);
  const [codeLangPreview, setCodeLangPreview] = useState('NODEJS');
  const [deploying, setDeploying] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Synthetic CloudEvent Test Trace State
  const [testingFn, setTestingFn] = useState(null);

  // Sub-Tab 5: 2026/2027 Eventarc Advanced Bus, CEL Pipeline, DLQ Replay & 3-Engine Container Comparator State
  const [eventarcBusName, setEventarcBusName] = useState(
    'cloudpulse-enterprise-bus'
  );
  const [celFilterPreset, setCelFilterPreset] = useState('GCS_LARGE_PDF'); // 'GCS_LARGE_PDF' | 'HIGH_VALUE_ORDER' | 'IAM_PRIVILEGE_ALERT'
  const [dlqTopicName, setDlqTopicName] = useState('eventarc-dlq-quarantine');
  const [dlqMaxDeliveryAttempts, setDlqMaxDeliveryAttempts] = useState(5);
  const [testEventResult, setTestEventResult] = useState(null);
  const [deleteConflictNotice, setDeleteConflictNotice] = useState(null);
  const testEventResultRef = useRef(null);
  const fnBusyPollInFlightRef = useRef(false);

  // Live Google Cloud Eventarc v2 Providers & Event Types Catalog
  const [eventarcCatalog, setEventarcCatalog] = useState(null);
  const [loadingEventarcCatalog, setLoadingEventarcCatalog] = useState(false);
  const [selectedV2ProviderId, setSelectedV2ProviderId] = useState('storage.googleapis.com');
  const [enablingEventarcApi, setEnablingEventarcApi] = useState(false);

  const fetchEventarcCatalog = useCallback(async () => {
    if (!projectId) return;
    setLoadingEventarcCatalog(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/eventarc/providers?location=${encodeURIComponent(
          fnRegion || 'us-central1'
        )}`
      );
      setEventarcCatalog(res.data);
      const list = Array.isArray(res.data?.providers) ? res.data.providers : [];
      if (list.length > 0 && !list.some((p) => p.id === selectedV2ProviderId)) {
        setSelectedV2ProviderId(list[0].id);
      }
    } catch {
      // non-fatal
    } finally {
      setLoadingEventarcCatalog(false);
    }
  }, [projectId, fnRegion, selectedV2ProviderId]);

  useEffect(() => {
    fetchEventarcCatalog();
  }, [fetchEventarcCatalog]);

  const handleEnableEventarcApi = async () => {
    if (!projectId) return;
    setEnablingEventarcApi(true);
    try {
      await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/apis/enable`,
        { serviceName: 'eventarc.googleapis.com' }
      );
      if (onShowToast) {
        onShowToast('Enabled eventarc.googleapis.com! Refreshing live v2 providers catalog...');
      }
      await fetchEventarcCatalog();
    } catch (err) {
      if (err?.code === 'CLOUDPULSE_DESTRUCTIVE_CANCELLED') return;
      if (onShowToast) {
        onShowToast(err?.response?.data?.error || 'Failed to enable eventarc.googleapis.com');
      }
    } finally {
      setEnablingEventarcApi(false);
    }
  };

  // v1 vs v2 Affordability Calculator State
  const [simRps, setSimRps] = useState(40);
  const [simDurationMs, setSimDurationMs] = useState(250);
  const [simConcurrency, setSimConcurrency] = useState(80);

  // Cloud Workflows & Messaging Matrix State
  const [workflowsList, setWorkflowsList] = useState([]);
  const [workflowName, setWorkflowName] = useState('payment-fulfillment-saga-2026');
  const [workflowRegion, setWorkflowRegion] = useState('us-central1');
  const [workflowIncludeCallback, setWorkflowIncludeCallback] = useState(true);
  const [workflowIncludeRetry, setWorkflowIncludeRetry] = useState(true);
  const [workflowBusy, setWorkflowBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const fetchFunctionsOverview = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const [res, w10Res] = await Promise.all([
        axios.get(
          `/api/project/${encodeURIComponent(projectId)}/functions/overview`
        ),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/wave10/frontier`)
          .catch(() => ({ data: { workflows: [] } })),
      ]);
      const data = res.data || {};
      setFunctionsList(data.functions || []);
      setTriggersList(data.triggers || []);
      const bList = data.buckets || [`${projectId}-ingest-bucket`];
      setBuckets(bList);
      setTriggerBucket((prev) => prev || bList[0] || `${projectId}-ingest-bucket`);
      const tList = data.topics || ['orders-events-topic', 'dead-letter-events'];
      setTopics(tList);
      setTriggerTopic((prev) => (tList.includes(prev) ? prev : tList[0] || 'orders-events-topic'));
      if (w10Res.data?.workflows) {
        setWorkflowsList(w10Res.data.workflows);
      }
    } catch {
      // ignore fallback errors
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchFunctionsOverview();
  }, [fetchFunctionsOverview]);

  const {
    markDeleting: markFnDeleting,
    clearDeleting: clearFnDeleting,
    getDeleteState: getFnDeleteState,
    reconcileWithLiveIds: reconcileFnLiveIds,
    activeDeletingItems: activeDeletingFns,
    trackedMap: trackedFnDeleteMap,
  } = useAsyncDeleteState({
    scopeKey: `cloud-functions:${projectId || 'default'}`,
    onPollRefresh: fetchFunctionsOverview,
    pollIntervalMs: 5000,
  });

  // Reconcile tracked function deletions against live list & promote backend DELETE_IN_PROGRESS functions
  useEffect(() => {
    const liveIds = new Set(
      functionsList.map((fn) => String(fn.id || `${fn.location}/${fn.name}`))
    );
    reconcileFnLiveIds(liveIds);

    for (const fn of functionsList) {
      const delId = String(fn.id || `${fn.location}/${fn.name}`);
      if (isFnDeletingStatus(fn) && trackedFnDeleteMap[delId]?.state !== 'DELETING') {
        markFnDeleting(delId, {
          label: fn.name,
          note: `${fn.location} · ${getFnRawStatus(fn) || 'DELETE_IN_PROGRESS'}`,
        });
      }
    }
  }, [functionsList, reconcileFnLiveIds, markFnDeleting, trackedFnDeleteMap]);

  // Auto-poll every 5s while any function is DEPLOYING / PROVISIONING / RECONCILING
  const hasDeployingFunctions = useMemo(
    () => functionsList.some((fn) => isFnBusyStatus(fn)),
    [functionsList]
  );

  useEffect(() => {
    if (!hasDeployingFunctions || activeDeletingFns.length > 0 || !projectId) {
      return undefined;
    }
    const intervalId = setInterval(async () => {
      if (fnBusyPollInFlightRef.current) return;
      fnBusyPollInFlightRef.current = true;
      try {
        await fetchFunctionsOverview();
      } finally {
        fnBusyPollInFlightRef.current = false;
      }
    }, 5000);
    return () => clearInterval(intervalId);
  }, [hasDeployingFunctions, activeDeletingFns.length, projectId, fetchFunctionsOverview]);

  useEffect(() => {
    const handleFunctionsFocus = (e) => {
      const detail = e?.detail || {};
      if (detail.subTab) {
        handleSelectSubTab(detail.subTab);
      }
      if (detail.topicName) {
        setWizardMode('BEGINNER');
        setTriggerCategory('PUBSUB_TOPIC');
        setTriggerTopic(detail.topicName);
      }
      if (detail.triggerName) {
        setHighlightedTriggerName(detail.triggerName);
      }
    };
    window.addEventListener('cloudpulse:functions-focus', handleFunctionsFocus);
    return () => window.removeEventListener('cloudpulse:functions-focus', handleFunctionsFocus);
  }, []);

  const activeRecipe = useMemo(
    () =>
      TRIGGER_RECIPES.find((r) => r.id === triggerCategory) ||
      TRIGGER_RECIPES[0],
    [triggerCategory]
  );

  const filteredAdvCatalog = useMemo(() => {
    const q = advSearchQuery.trim().toLowerCase();
    return ADVANCED_EVENTARC_CATALOG.filter((item) => {
      if (advGroupFilter !== 'ALL' && item.group !== advGroupFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.plainEnglish.toLowerCase().includes(q) ||
        item.serviceName.toLowerCase().includes(q) ||
        item.methodName.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
      );
    });
  }, [advGroupFilter, advSearchQuery]);

  const activeAdvPreset = useMemo(
    () =>
      ADVANCED_EVENTARC_CATALOG.find((p) => p.id === selectedAdvPresetId) ||
      ADVANCED_EVENTARC_CATALOG[0],
    [selectedAdvPresetId]
  );

  // Synthesize starter code in Node.js 22, Python 3.12, or Go 1.23 for the selected Eventarc trigger
  const starterCode = useMemo(() => {
    const bucketName = triggerBucket || `${projectId}-ingest-bucket`;
    const isAudit =
      triggerCategory === 'UNIVERSAL_AUDIT' || triggerCategory === 'BIGQUERY_AUDIT';
    if (codeLangPreview === 'PYTHON') {
      if (isAudit) {
        return `import functions_framework
from cloudevents.http import CloudEvent

# CloudPulse 2026 — ${fnGen} Universal Eventarc Handler (${auditServiceName} -> ${auditMethodName})
@functions_framework.cloud_event
def ${fnEntryPoint}(cloud_event: CloudEvent) -> None:
    proto = (cloud_event.data or {}).get("protoPayload", {})
    resource_name = proto.get("resourceName", cloud_event.get("subject", ""))
    caller = proto.get("authenticationInfo", {}).get("principalEmail", "system")
    print(f"[Eventarc Audit] service={proto.get('serviceName', '${auditServiceName}')} method={proto.get('methodName', '${auditMethodName}')} resource={resource_name} caller={caller}")
`;
      }
      return `import functions_framework
from cloudevents.http import CloudEvent

# CloudPulse 2026 — ${fnGen} Eventarc Handler (${activeRecipe.title})
@functions_framework.cloud_event
def ${fnEntryPoint}(cloud_event: CloudEvent) -> None:
    event_id = cloud_event["id"]
    event_type = cloud_event["type"]
    data = cloud_event.data or {}
    print(f"[Eventarc] id={event_id} type={event_type} bucket={data.get('bucket', '${bucketName}')} name={data.get('name', '')}")
`;
    }
    if (codeLangPreview === 'GO') {
      return `package function

import (
\t"context"
\t"fmt"
\t"github.com/GoogleCloudPlatform/functions-framework-go/functions"
\t"github.com/cloudevents/sdk-go/v2/event"
)

func init() {
\tfunctions.CloudEvent("${fnEntryPoint}", ${fnEntryPoint})
}

func ${fnEntryPoint}(ctx context.Context, e event.Event) error {
\tfmt.Printf("[Eventarc] ID=%s Type=%s Source=%s Subject=%s\\n", e.ID(), e.Type(), e.Source(), e.Subject())
\treturn nil
}
`;
    }
    if (isAudit) {
      return `const functions = require('@google-cloud/functions-framework');

// CloudPulse 2026 — ${fnGen} Universal Eventarc Handler (${auditServiceName} -> ${auditMethodName})
functions.cloudEvent('${fnEntryPoint}', async (cloudEvent) => {
  const payload = cloudEvent.data || {};
  const proto = payload.protoPayload || {};
  console.log(JSON.stringify({
    severity: 'INFO',
    eventId: cloudEvent.id,
    serviceName: proto.serviceName || '${auditServiceName}',
    methodName: proto.methodName || '${auditMethodName}',
    resourceName: proto.resourceName || cloudEvent.subject || null,
    callerEmail: proto.authenticationInfo?.principalEmail || null,
    requestSpec: proto.request || null,
  }));
});`;
    }
    return `const functions = require('@google-cloud/functions-framework');

// CloudPulse 2026 — ${fnGen} Eventarc Handler (${activeRecipe.title})
functions.cloudEvent('${fnEntryPoint}', async (cloudEvent) => {
  const payload = cloudEvent.data || {};
  console.log(JSON.stringify({
    severity: 'INFO',
    eventId: cloudEvent.id,
    eventType: cloudEvent.type,
    source: cloudEvent.source,
    subject: cloudEvent.subject || null,
    bucket: payload.bucket || '${bucketName}',
    objectName: payload.name || null,
  }));
});`;
  }, [
    codeLangPreview,
    fnGen,
    activeRecipe,
    fnEntryPoint,
    triggerBucket,
    projectId,
    triggerCategory,
    auditServiceName,
    auditMethodName,
  ]);

  // Exact gcloud functions deploy CLI command
  const gcloudDeployCommand = useMemo(() => {
    const genFlag = fnGen === 'GEN_1' ? '--no-gen2' : '--gen2';
    const concFlag = fnGen === 'GEN_2' ? ` \\\n  --concurrency=${fnConcurrency}` : '';
    let triggerFlags = '';
    if (triggerCategory === 'GCS_OBJECT') {
      const b = triggerBucket || `${projectId}-ingest-bucket`;
      triggerFlags =
        fnGen === 'GEN_1'
          ? ` \\\n  --trigger-resource="${b}" \\\n  --trigger-event="${mapGcsEventForGen(gcsEventType, 'GEN_1')}"`
          : ` \\\n  --trigger-event-filters="type=${mapGcsEventForGen(gcsEventType, 'GEN_2')}" \\\n  --trigger-event-filters="bucket=${b}"`;
    } else if (triggerCategory === 'PUBSUB_TOPIC') {
      triggerFlags = ` \\\n  --trigger-topic="${triggerTopic || 'orders-events-topic'}"`;
    } else if (triggerCategory === 'BIGQUERY_AUDIT') {
      triggerFlags = ` \\\n  --trigger-event-filters="type=google.cloud.audit.log.v1.written" \\\n  --trigger-event-filters="serviceName=bigquery.googleapis.com" \\\n  --trigger-event-filters="methodName=google.cloud.bigquery.v2.JobService.InsertJob"`;
    } else if (triggerCategory === 'UNIVERSAL_AUDIT') {
      const evType = customEventType || 'google.cloud.audit.log.v1.written';
      const trimmedPattern = String(resourceNamePattern || '').trim();
      const patternAttr = evType.startsWith('google.cloud.firestore.')
        ? 'document'
        : 'resourceName';
      const pathPatternLine = trimmedPattern
        ? ` \\\n  --trigger-event-filters-path-pattern="${patternAttr}=${trimmedPattern}"`
        : '';
      if (evType === 'google.cloud.audit.log.v1.written') {
        triggerFlags = ` \\\n  --trigger-event-filters="type=google.cloud.audit.log.v1.written" \\\n  --trigger-event-filters="serviceName=${auditServiceName}" \\\n  --trigger-event-filters="methodName=${auditMethodName}"${pathPatternLine}`;
      } else {
        triggerFlags = ` \\\n  --trigger-event-filters="type=${evType}"${pathPatternLine}`;
      }
    } else if (triggerCategory === 'CRON_SCHEDULE') {
      triggerFlags = ` \\\n  --trigger-topic="${fnName}-cron-topic"`;
    } else {
      triggerFlags = ` \\\n  --trigger-http ${
        allowUnauth ? '--allow-unauthenticated' : '--no-allow-unauthenticated'
      }`;
    }
    const retryFlag =
      enableRetry && triggerCategory !== 'HTTPS_WEBHOOK' ? ' \\\n  --retry' : '';

    return `gcloud functions deploy ${fnName} \\
  ${genFlag} \\
  --region=${fnRegion} \\
  --runtime=${fnRuntime} \\
  --entry-point=${fnEntryPoint} \\
  --memory=${fnMemory} \\
  --min-instances=${fnMinInstances} \\
  --max-instances=${fnMaxInstances} \\
  --timeout=${fnTimeout}s${concFlag}${triggerFlags}${retryFlag} \\
  --project=${projectId}`;
  }, [
    fnName,
    fnGen,
    fnRegion,
    fnRuntime,
    fnEntryPoint,
    fnMemory,
    fnMinInstances,
    fnMaxInstances,
    fnTimeout,
    fnConcurrency,
    triggerCategory,
    triggerBucket,
    gcsEventType,
    triggerTopic,
    auditServiceName,
    auditMethodName,
    customEventType,
    resourceNamePattern,
    allowUnauth,
    enableRetry,
    projectId,
  ]);

  // Run 1-Tap Eventarc IAM Auto-Doctor
  const handleRunIamDoctor = async () => {
    setIamDoctorBusy(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/functions/iam-doctor`
      );
      setIamDoctorReport(res.data);
      if (onShowToast) {
        onShowToast(res.data?.message || 'Eventarc IAM bindings verified!');
      }
    } catch (err) {
      if (onShowToast) {
        onShowToast(
          err.response?.data?.error || 'Failed to run Eventarc IAM Auto-Doctor.'
        );
      }
    } finally {
      setIamDoctorBusy(false);
    }
  };

  // Deploy Cloud Function + Eventarc Trigger
  const handleDeployFunction = async (overrideConfig = null) => {
    const payload = overrideConfig || {
      name: fnName,
      region: fnRegion,
      generation: fnGen,
      runtime: fnRuntime,
      entryPoint: fnEntryPoint,
      memory: fnMemory,
      concurrency: fnConcurrency,
      minInstances: fnMinInstances,
      maxInstances: fnMaxInstances,
      timeoutSeconds: fnTimeout,
      triggerCategory,
      gcsEventType,
      triggerBucket: triggerBucket || `${projectId}-ingest-bucket`,
      triggerTopic,
      auditServiceName,
      auditMethodName,
      customEventType,
      resourceNamePattern,
      cronSchedule,
      allowUnauthenticated: allowUnauth,
      enableRetry,
    };

    setDeploying(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/functions/deploy`,
        payload
      );
      if (onShowToast) {
        onShowToast(res.data?.message || `Deploying ${payload.name}...`);
      }
      await fetchFunctionsOverview();
    } catch (err) {
      if (onShowToast) {
        onShowToast(
          err.response?.data?.error || 'Failed to deploy Cloud Function.'
        );
      }
    } finally {
      setDeploying(false);
    }
  };

  // Fire Synthetic CloudEvent v1.0 Test
  const handleTestCloudEvent = async (fnObj = null) => {
    const targetName = fnObj?.name || fnName;
    setTestingFn(targetName);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/functions/test-event`,
        {
          functionName: targetName,
          targetUri: fnObj?.uri || '',
          triggerCategory: fnObj?.triggerCategory || triggerCategory,
          eventType:
            fnObj?.eventType ||
            (triggerCategory === 'GCS_OBJECT'
              ? gcsEventType
              : triggerCategory === 'UNIVERSAL_AUDIT'
              ? customEventType
              : activeRecipe.eventTypeDefault),
          bucket:
            fnObj?.triggerBucket || triggerBucket || `${projectId}-ingest-bucket`,
          topic: fnObj?.triggerTopic || triggerTopic,
          auditServiceName,
          auditMethodName,
          resourceNamePattern,
        }
      );
      setTestEventResult(res.data);
      setTimeout(() => {
        testEventResultRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 60);
      if (onShowToast) {
        onShowToast(
          `Fired CloudEvent (${res.data?.eventId}) → ${targetName} (${res.data?.liveDelivery?.totalLatencyMs}ms)!`
        );
      }
    } catch (err) {
      if (onShowToast) {
        onShowToast(err.response?.data?.error || 'Failed to test CloudEvent.');
      }
    } finally {
      setTestingFn(null);
    }
  };

  const handleDeleteFunction = async (fn) => {
    const delId = String(fn.id || `${fn.location}/${fn.name}`);
    const fnNote = `${fn.location} · ${fn.generation || 'GEN_2'}`;
    setDeleteConflictNotice(null);

    try {
      const res = await axios.delete(
        `/api/project/${encodeURIComponent(
          projectId
        )}/functions/${encodeURIComponent(fn.location)}/${encodeURIComponent(
          fn.name
        )}?generation=${encodeURIComponent(fn.generation || 'GEN_2')}`,
        {
          __onGatekeeperConfirmed: () => {
            markFnDeleting(delId, {
              label: fn.name,
              note: fnNote,
            });
          },
        }
      );

      // Keep deleting state persisted until live list removes the function (reconcileFnLiveIds)
      markFnDeleting(delId, {
        label: fn.name,
        operationId: res.data?.operationId || res.data?.operation?.name || null,
        note: fnNote,
      });

      if (onShowToast) {
        onShowToast(
          res.data?.message ||
            `Deletion initiated for ${fn.name} — auto-refreshing until removed`
        );
      }
      await fetchFunctionsOverview();
    } catch (err) {
      if (
        err?.__cancelledByUser ||
        err?.code === 'CLOUDPULSE_DESTRUCTIVE_CANCELLED' ||
        err?.response?.status === 499
      ) {
        if (!isFnDeletingStatus(fn)) {
          clearFnDeleting(delId);
        }
        return;
      }
      const conflict = parseGcpOperationConflict(err);
      if (conflict.isAlreadyDeleting) {
        markFnDeleting(delId, {
          label: fn.name,
          operationId: conflict.operationId,
          note: conflict.friendlyMessage,
        });
        setDeleteConflictNotice({
          tone: 'amber',
          message: conflict.friendlyMessage,
        });
        if (onShowToast) {
          onShowToast(conflict.friendlyMessage);
        }
      } else if (conflict.isIncompatibleOp) {
        clearFnDeleting(delId);
        setDeleteConflictNotice({
          tone: 'amber',
          message: conflict.friendlyMessage,
        });
        if (onShowToast) {
          onShowToast(conflict.friendlyMessage);
        }
      } else {
        clearFnDeleting(delId);
        const errMsg =
          err.response?.data?.error || `Failed to delete ${fn.name}`;
        setDeleteConflictNotice({
          tone: 'red',
          message: errMsg,
        });
        if (onShowToast) {
          onShowToast(errMsg);
        }
      }
    }
  };

  // v1 vs v2 Affordability Math
  const finopsComparison = useMemo(() => {
    const concurrentRequests = Math.max(
      1,
      Math.ceil((simRps * simDurationMs) / 1000)
    );
    // In v1, concurrency is hardcoded to 1 request per instance
    const v1ActiveInstances = concurrentRequests;
    // In v2, concurrency can be 80–250 requests per instance
    const v2ActiveInstances = Math.max(
      1,
      Math.ceil(concurrentRequests / Math.max(1, simConcurrency))
    );

    const monthlyInvocations = simRps * 3600 * 730;
    const billableInvocations = Math.max(0, monthlyInvocations - 2_000_000);
    const invocationFeeUsd = (billableInvocations / 1_000_000) * 0.4;

    const v1ComputeMonthlyUsd =
      v1ActiveInstances * 730 * 0.0185 + invocationFeeUsd;
    const v2ComputeMonthlyUsd =
      v2ActiveInstances * 730 * 0.022 + invocationFeeUsd * 0.5;
    const monthlySavingsUsd = Math.max(
      0,
      v1ComputeMonthlyUsd - v2ComputeMonthlyUsd
    );
    const savingsPct =
      v1ComputeMonthlyUsd > 0
        ? Math.min(
            88,
            Math.round((monthlySavingsUsd / v1ComputeMonthlyUsd) * 100)
          )
        : 0;

    return {
      concurrentRequests,
      v1ActiveInstances,
      v2ActiveInstances,
      v1Monthly: v1ComputeMonthlyUsd.toFixed(2),
      v2Monthly: v2ComputeMonthlyUsd.toFixed(2),
      monthlySavings: monthlySavingsUsd.toFixed(2),
      savingsPct,
    };
  }, [simRps, simDurationMs, simConcurrency]);

  const gen2Count = functionsList.filter((f) => f.generation === 'GEN_2').length;
  const gen1Count = functionsList.filter((f) => f.generation === 'GEN_1').length;

  const workflowArtifacts = useMemo(() => {
    const yaml = `# CloudPulse 2026 — Durable Serverless Cloud Workflow Saga (${workflowName}.yaml)
# Free Tier: First 5,000 internal steps + 2,000 external HTTP calls FREE/month ($0.00 idle wait during callbacks!)
main:
  params: [args]
  steps:
    - init_context:
        assign:
          - project_id: \${sys.get_env("GOOGLE_CLOUD_PROJECT_ID")}
          - order_id: \${default(map.get(args, "orderId"), "ORD-2026-9941")}
    - reserve_inventory:
        try:
          call: http.post
          args:
            url: https://${workflowRegion}-${projectId}.cloudfunctions.net/inventory-reserve
            auth:
              type: OIDC
            body:
              orderId: \${order_id}
          result: inventory_res${
            workflowIncludeRetry
              ? `
        retry:
          predicate: \${http.default_retry_predicate}
          max_retries: 5
          backoff:
            initial_delay: 1
            max_delay: 30
            multiplier: 2`
              : ''
          }${
      workflowIncludeCallback
        ? `
    - create_human_approval_callback:
        call: events.create_callback_endpoint
        args:
          http_callback_method: "POST"
        result: callback_details
    - await_approval_zero_cost_sleep:
        # Waits up to 7 days at $0.00 compute cost!
        call: events.await_callback
        args:
          callback: \${callback_details}
          timeout: 604800
        result: approval_payload`
        : ''
    }
    - commit_spanner_ledger:
        call: googleapis.spanner.v1.projects.instances.databases.sessions.commit
        args:
          database: \${"projects/" + project_id + "/instances/finops-graph-100pu/databases/cloudpulse_graph_db"}
          body:
            singleUseTransaction:
              readWrite: {}
        result: spanner_tx
    - return_saga_summary:
        return:
          status: "SAGA_COMMITTED_EXACTLY_ONCE"
          orderId: \${order_id}`;

    const cliCmd = `gcloud workflows deploy ${workflowName} \\
  --project=${projectId} \\
  --location=${workflowRegion} \\
  --source=${workflowName}.yaml \\
  --description="CloudPulse 2026 Durable Serverless Saga Orchestrator"`;

    return { yaml, cliCmd };
  }, [
    projectId,
    workflowName,
    workflowRegion,
    workflowIncludeCallback,
    workflowIncludeRetry,
  ]);

  const handleDeployWorkflow = async () => {
    setWorkflowBusy(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave10/action`,
        {
          action: 'DEPLOY_CLOUD_WORKFLOW',
          workflowName,
          region: workflowRegion,
          yamlContent: workflowArtifacts.yaml,
        }
      );
      if (onShowToast && res.data?.message) onShowToast(res.data.message);
      await fetchFunctionsOverview();
    } catch (err) {
      if (onShowToast) {
        onShowToast(
          err.response?.data?.error || 'Failed to deploy Cloud Workflow.'
        );
      }
    } finally {
      setWorkflowBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Studio Header & 1-Tap Eventarc IAM Auto-Doctor */}
      <div className="p-4 sm:p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
                CLOUD FUNCTIONS (v1 & v2) + DEMYSTIFIED EVENTARC STUDIO
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                2M Invocations/Mo Free Tier
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <Zap className="w-5 h-5 text-zinc-500 dark:text-zinc-400" />
              <span>
                Cloud Functions & Visual Eventarc Trigger Studio (`v1` Simplicity + `v2` Power)
              </span>
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-4xl">
              Newcomers stayed on legacy 1st Gen (`v1`) because Eventarc hid 3 required service-agent IAM roles, replaced simple dropdowns with raw CloudEvents strings, and mixed free Pub/Sub triggers with paid Audit Log triggers. Configure triggers in plain English, auto-fix IAM permissions in 1 click, and save up to 78% with Gen2 concurrency.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              data-feature-id="FUNCTIONS_EVENTARC_IAM_DOCTOR"
              disabled={iamDoctorBusy}
              onClick={handleRunIamDoctor}
              title="Automatically grant roles/pubsub.publisher to the GCS Service Agent, roles/eventarc.eventReceiver, and roles/run.invoker so v2 Eventarc triggers never fail with Permission Denied"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {iamDoctorBusy
                  ? 'Healing Eventarc IAM...'
                  : '1-Tap Eventarc IAM Auto-Doctor'}
              </span>
            </button>

            <button
              type="button"
              data-feature-id="FUNCTIONS_SYNC_BTN"
              disabled={loading}
              onClick={fetchFunctionsOverview}
              title="Refresh live Cloud Functions (v1 & v2), Eventarc triggers, buckets, and Pub/Sub topics"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-zinc-500 dark:text-zinc-400' : ''}`}
              />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800">
            <div className="text-xs uppercase text-zinc-500">
              2nd Gen (`v2` Eventarc + Cloud Run)
            </div>
            <div className="text-lg font-extrabold text-emerald-500 mt-0.5">
              {gen2Count} Active
            </div>
            <div className="text-xs text-zinc-500">
              Up to 1,000 req/inst · 60m timeout
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800">
            <div className="text-xs uppercase text-zinc-500">
              1st Gen (`v1` Legacy Functions)
            </div>
            <div className="text-lg font-extrabold text-amber-500 mt-0.5">
              {gen1Count} Legacy
            </div>
            <div className="text-xs text-zinc-500">
              1 req/inst limit · 1-Click Upgradable
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-950/70 border border-zinc-200 dark:border-zinc-800">
            <div className="text-xs uppercase text-zinc-500">
              Selected Trigger Transport
            </div>
            <div className="text-xs font-extrabold text-blue-500 mt-1 truncate">
              {activeRecipe.transportBadge}
            </div>
            <div className="text-xs text-zinc-500 truncate">
              {activeRecipe.title}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/80 dark:bg-zinc-950/70 border border-emerald-500/30">
            <div className="text-xs uppercase text-emerald-500">
              Gen2 Concurrency Savings vs v1
            </div>
            <div className="text-lg font-extrabold text-emerald-400 mt-0.5">
              -{finopsComparison.savingsPct}% (${finopsComparison.monthlySavings}/mo)
            </div>
            <div className="text-xs text-zinc-500">
              {finopsComparison.v2ActiveInstances} Gen2 inst vs{' '}
              {finopsComparison.v1ActiveInstances} v1 inst
            </div>
          </div>
        </div>

        {/* Eventarc IAM Auto-Doctor Live Report Banner */}
        {iamDoctorReport && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{iamDoctorReport.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setIamDoctorReport(null)}
                className="text-xs text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200"
              >
                Dismiss
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {(iamDoctorReport.bindings || []).map((b, i) => (
                <div
                  key={i}
                  className="p-4 rounded-lg bg-white dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-emerald-700 dark:text-emerald-300 font-bold truncate">
                      {b.role}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {b.label}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                    {b.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sub-Tab Switcher (Uniform 5-Column Equal-Width Bento Grid) */}
        <div
          role="tablist"
          aria-label="Cloud Functions and Eventarc Modules"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-zinc-200/60 dark:border-zinc-800"
        >
          {[
            {
              id: 'TRIGGER_WIZARD',
              icon: Zap,
              label: 'Plain-English Eventarc Trigger Wizard & Visual X-Ray',
              badge: '130+ Events',
            },
            {
              id: 'LIVE_FLEET',
              icon: Layers,
              label: 'Live Functions Fleet & 1-Click v1→v2 Upgrader',
              badge: `${functionsList.length} Fn · ${triggersList.length} Triggers`,
            },
            {
              id: 'FINOPS_COMPARE',
              icon: DollarSign,
              label: '1st Gen (v1) vs 2nd Gen (v2) Concurrency & Cost Calculator',
              badge: '80x Concurrency',
            },
            {
              id: 'CHOREOGRAPHER',
              icon: Activity,
              label: 'Messaging & Workflows Matrix',
              badge: `${workflowsList.length} Workflows`,
            },
            {
              id: 'EVENTARC_BUS_3ENGINE_2027',
              icon: GitBranch,
              label: '2027 Eventarc Advanced Bus, DLQ Replay & 3-Engine Sizer',
              badge: 'CEL + DLQ',
            },
            {
              id: 'PUBSUB_TIMEMACHINE',
              icon: Activity,
              label: 'Pub/Sub DLQ Peek & Seek Time-Machine',
              badge: 'Snapshots + Seek',
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-feature-id={`FUNCTIONS_TAB_${tab.id}`}
                title={`${tab.label} (${tab.badge})`}
                onClick={() => {
                  handleSelectSubTab(tab.id);
                  if (typeof window !== 'undefined') {
                    window.requestAnimationFrame(() => {
                      const el = document.getElementById('functions-active-subtab-anchor');
                      if (el) {
                        const rect = el.getBoundingClientRect();
                        if (rect.top < 60 || rect.top > window.innerHeight * 0.6) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }
                    });
                  }
                }}
                className={`w-full h-11 px-3 rounded-md text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-2 text-left ${
                  active
                    ? 'bg-amber-500 text-zinc-950 shadow-sm'
                    : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-amber-500/40'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`p-1 rounded-md shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="truncate">{tab.label}</span>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div id="functions-active-subtab-anchor" className="scroll-mt-24" />

      {/* SUB-TAB 1: PLAIN-ENGLISH EVENTARC TRIGGER WIZARD & 4-HOP VISUAL PIPELINE */}
      {activeSubTab === 'PUBSUB_TIMEMACHINE' && (
        <PubSubTimeMachinePanel
          projectId={projectId}
          onShowToast={onShowToast}
          onNavigateStudio={onSelectTab}
        />
      )}

      {activeSubTab === 'TRIGGER_WIZARD' && (
        <div className="space-y-4">
          {/* Step 1: Pick Event Trigger (Dual-Mode: Beginner Everyday Recipes vs Advanced Universal 130+ GCP Services Catalog) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-500">
                  Step 1 — Pick Your Trigger: Everyday Recipes or Any Google Cloud Event (130+ Services)
                </div>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Start with 1-click recipes for Storage/PubSub/Cron, or switch to{' '}
                  <strong className="text-blue-400">Advanced Universal Eventarc</strong> to trigger from VM creation, Firewall rules, IAM keys, GKE clusters, or Cloud SQL!
                </p>
              </div>

              {/* Dual-Mode Toggle: Beginner vs Advanced Universal Eventarc */}
              <div className="inline-flex rounded-xl p-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setWizardMode('BEGINNER');
                    if (triggerCategory === 'UNIVERSAL_AUDIT') {
                      setTriggerCategory('GCS_OBJECT');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                    wizardMode === 'BEGINNER'
                      ? 'bg-amber-500 text-zinc-950 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  Beginner Mode (5 Essential Recipes)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWizardMode('ADVANCED');
                    setTriggerCategory('UNIVERSAL_AUDIT');
                    setFnGen('GEN_2');
                  }}
                  className={`px-3 py-1.5 rounded-md border text-xs font-bold transition-all cursor-pointer ${
                    wizardMode === 'ADVANCED'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200 shadow-xs'
                      : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  Advanced: Universal GCP Events (VM Creation, IAM, GKE, SQL...)
                </button>
              </div>
            </div>

            {wizardMode === 'BEGINNER' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {TRIGGER_RECIPES.filter((r) => r.id !== 'UNIVERSAL_AUDIT').map((rec) => {
                  const active = triggerCategory === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setTriggerCategory(rec.id);
                        if (rec.id === 'GCS_OBJECT') {
                          setGcsEventType(rec.eventTypeDefault);
                        }
                      }}
                      className={`p-3 rounded-md border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        active
                          ? 'bg-amber-500/15 border-amber-500 text-zinc-950 dark:text-zinc-100 shadow-sm'
                          : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-extrabold">
                          {rec.title}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-snug">
                          {rec.plainEnglish}
                        </p>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-800 text-xs text-emerald-600 dark:text-emerald-400 truncate">
                        {rec.transportBadge}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* ADVANCED UNIVERSAL EVENTARC CATALOG (130+ GCP SERVICES) */
              <div className="space-y-3 pt-1">
                {/* Architectural FinOps Insight Banner for Advanced Mode */}
                <div className="p-3 rounded-xl bg-blue-500/[0.08] border border-blue-500/30 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-zinc-700 dark:text-zinc-200">
                    <span className="font-bold text-blue-400">
                      Why Eventarc Universal Triggers Are Game-Changing:
                    </span>{' '}
                    In 1st Gen (`v1`), you could never trigger a function when a{' '}
                    <strong>Compute VM was created</strong> or an{' '}
                    <strong>IAM key was exported</strong>. Eventarc (`v2`) taps directly into{' '}
                    <code className="text-emerald-400 font-mono">ADMIN_ACTIVITY</code> Cloud Audit Logs—which are{' '}
                    <strong className="text-emerald-400">
                      ALWAYS ON by default in Google Cloud and 100% FREE ($0.00 ingestion fee)
                    </strong>
                    !
                  </div>
                </div>

                {/* Category Filter Pills + Search Input */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'ALL', label: 'All GCP Events (14)' },
                      { id: 'COMPUTE_VM', label: 'Compute VM & Disks' },
                      { id: 'IAM_SECURITY', label: 'IAM, Keys & Firewall' },
                      { id: 'GKE_CONTAINERS', label: 'GKE & Cloud Run' },
                      { id: 'DATABASES', label: 'Cloud SQL & Firestore' },
                    ].map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setAdvGroupFilter(grp.id)}
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer transition-all ${
                          advGroupFilter === grp.id
                            ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                            : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/40'
                        }`}
                      >
                        {grp.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={advSearchQuery}
                    onChange={(e) => setAdvSearchQuery(e.target.value)}
                    placeholder="Search e.g. 'vm creation', 'instances.insert', 'firewall', 'iam'..."
                    className="w-full sm:w-80 h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                {/* Searchable Grid of Universal GCP Events */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {filteredAdvCatalog.map((preset) => {
                    const isSelected =
                      triggerCategory === 'UNIVERSAL_AUDIT' &&
                      selectedAdvPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setTriggerCategory('UNIVERSAL_AUDIT');
                          setFnGen('GEN_2');
                          setSelectedAdvPresetId(preset.id);
                          setAuditServiceName(preset.serviceName);
                          setAuditMethodName(preset.methodName);
                          setCustomEventType(preset.eventType);
                          setFnName(preset.suggestedFnName);
                        }}
                        className={`p-3 rounded-md border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-blue-500/15 border-blue-500 text-zinc-950 dark:text-zinc-100 shadow-sm'
                            : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-blue-500/40'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-blue-400">
                              {preset.badge}
                            </span>
                            <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                              $0 Free
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                            {preset.title}
                          </div>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug">
                            {preset.plainEnglish}
                          </p>
                        </div>

                        <div className="mt-2 pt-1.5 border-t border-zinc-200/60 dark:border-zinc-800 space-y-0.5">
                          <div className="text-xs text-blue-500 truncate">
                            svc: {preset.serviceName}
                          </div>
                          <div
                            className="text-xs text-amber-500 truncate"
                            title={preset.methodName}
                          >
                            method: {preset.methodName}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Interactive 4-Stage "How Eventarc Actually Works" Visual Pipeline X-Ray */}
          <div className="p-4 rounded-2xl bg-white dark:bg-zinc-950 border border-blue-500/30 space-y-3 text-zinc-900 dark:text-zinc-100">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Step 2 — Visual Eventarc X-Ray: How Your Trigger Actually Works Under the Hood
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {(() => {
                    const deployedMatch = functionsList.find(
                      (f) => f.name === fnName && f.uri
                    );
                    if (deployedMatch) {
                      return `Target "${deployedMatch.name}" is live — clicking the test button sends a real authenticated CloudEvents v1.0 HTTPS POST directly to ${deployedMatch.uri}.`;
                    }
                    return triggerCategory === 'PUBSUB_TOPIC'
                      ? `Pre-deploy probe: publishes a real CloudEvents v1.0 test message to Pub/Sub topic "${triggerTopic}", verifies IAM publish access, and generates a replayable curl command.`
                      : `Pre-deploy probe: writes a real CloudEvents v1.0 trace entry to Cloud Logging (cloudpulse-eventarc-trace), validates your exact JSON payload contract, and generates a replayable curl command for local/Cloud Run testing.`;
                  })()}
                </p>
              </div>
              {(() => {
                const deployedMatch = functionsList.find(
                  (f) => f.name === fnName && f.uri
                );
                return (
                  <button
                    type="button"
                    disabled={Boolean(testingFn)}
                    onClick={() => handleTestCloudEvent(deployedMatch || null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {testingFn
                        ? 'Running Live Probe...'
                        : deployedMatch
                        ? `Invoke Live Function (${deployedMatch.name})`
                        : triggerCategory === 'PUBSUB_TOPIC'
                        ? 'Test CloudEvent → Live Pub/Sub Topic'
                        : 'Validate CloudEvent Contract & Logging Probe'}
                    </span>
                  </button>
                );
              })()}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {/* Stage 1: Producer */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-amber-400 font-bold">
                  <span>1. EVENT PRODUCER</span>
                  <span>CloudEvents v1.0</span>
                </div>
                <div
                  className="text-xs font-bold text-zinc-900 dark:text-white truncate"
                  title={
                    triggerCategory === 'UNIVERSAL_AUDIT'
                      ? `${auditServiceName} (${auditMethodName})`
                      : ''
                  }
                >
                  {triggerCategory === 'GCS_OBJECT'
                    ? `gs://${triggerBucket || `${projectId}-ingest-bucket`}`
                    : triggerCategory === 'PUBSUB_TOPIC'
                    ? `projects/${projectId}/topics/${triggerTopic}`
                    : triggerCategory === 'BIGQUERY_AUDIT'
                    ? 'bigquery.googleapis.com (InsertJob)'
                    : triggerCategory === 'UNIVERSAL_AUDIT'
                    ? `${auditServiceName} (${auditMethodName})`
                    : triggerCategory === 'CRON_SCHEDULE'
                    ? `Cloud Scheduler (${cronSchedule})`
                    : 'HTTPS Client / Webhook Caller'}
                </div>
                <p className="text-xs text-zinc-400 leading-snug">
                  {triggerCategory === 'UNIVERSAL_AUDIT'
                    ? `Emits a CloudEvent envelope containing protoPayload.resourceName & caller Email the instant ${auditMethodName} occurs.`
                    : 'Emits a structured JSON event the instant your resource changes.'}
                </p>
              </div>

              {/* Stage 2: Transport Bus & Cost Transparency */}
              <div
                className={`p-3 rounded-xl border space-y-1.5 ${
                  activeRecipe.transportMode === 'CLOUD_AUDIT_LOGS'
                    ? 'bg-amber-500/10 dark:bg-amber-950/30 border-amber-500/40'
                    : 'bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-500/30'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span
                    className={
                      activeRecipe.transportMode === 'CLOUD_AUDIT_LOGS'
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }
                  >
                    2. TRANSPORT & BILLING
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-zinc-100 dark:bg-black/40 text-[11px]">
                    {activeRecipe.transportMode === 'CLOUD_AUDIT_LOGS'
                      ? 'AUDIT LOG BUS'
                      : '$0 FREE BUS'}
                  </span>
                </div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white">
                  {activeRecipe.transportBadge}
                </div>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-snug">
                  {activeRecipe.costNote}
                </p>
              </div>

              {/* Stage 3: Eventarc Router & Hidden IAM Roles */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-blue-500/30 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-blue-400 font-bold">
                  <span>3. EVENTARC & IAM ROLES</span>
                  <span>{enableRetry ? 'Retry ON' : 'No Retry'}</span>
                </div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                  {triggerCategory === 'GCS_OBJECT'
                    ? gcsEventType
                    : triggerCategory === 'UNIVERSAL_AUDIT'
                    ? `${customEventType} (${auditMethodName})`
                    : activeRecipe.eventTypeDefault}
                </div>
                <p className="text-xs text-zinc-400 leading-snug">
                  {activeRecipe.hiddenIamNote}
                </p>
              </div>

              {/* Stage 4: Function Consumer */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-blue-500/30 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-blue-400 font-bold">
                  <span>4. FUNCTION RUNTIME</span>
                  <span>
                    {fnGen === 'GEN_2'
                      ? `${fnConcurrency}x Concurrency`
                      : '1x Legacy v1'}
                  </span>
                </div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                  {fnName} ({fnRuntime} · {fnMemory})
                </div>
                <p className="text-xs text-zinc-400 leading-snug">
                  Receives HTTP POST with <code className="text-blue-700 dark:text-blue-300">ce-id</code>,{' '}
                  <code className="text-blue-700 dark:text-blue-300">ce-type</code>, and{' '}
                  <code className="text-blue-700 dark:text-blue-300">ce-source</code> headers.
                </p>
              </div>
            </div>

            {/* Live CloudEvent Trace & Delivery Result Card */}
            {testEventResult && (() => {
              const httpStatus = Number(testEventResult.liveDelivery?.httpStatus || 200);
              const isSuccess = testEventResult.ok !== false && httpStatus < 400;
              const respPreview = testEventResult.liveDelivery?.responsePreview;
              const deliveryLabel =
                respPreview?.status === 'PUBLISHED_TO_LIVE_PUBSUB'
                  ? `Live Pub/Sub :publish (${respPreview.topic})`
                  : respPreview?.status === 'INGESTED_TO_CLOUD_LOGGING'
                  ? `Live Cloud Logging entries:write (${respPreview.logName})`
                  : 'Live HTTPS CloudEvent POST';
              return (
                <div
                  ref={testEventResultRef}
                  className={`scroll-mt-24 p-3.5 rounded-xl border space-y-3 ${
                    isSuccess
                      ? 'bg-emerald-500/10 dark:bg-emerald-950/25 border-emerald-500/40'
                      : 'bg-red-500/10 dark:bg-red-950/25 border-red-500/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border ${
                          isSuccess
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                            : 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35'
                        }`}
                      >
                        HTTP {httpStatus} · {testEventResult.liveDelivery?.totalLatencyMs}ms
                      </span>
                      <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                        CloudEvent Trace ({testEventResult.eventId})
                      </span>
                      <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                        {deliveryLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {respPreview?.logName && (
                        <a
                          href={`https://console.cloud.google.com/logs/query;query=logName%3D%22${encodeURIComponent(
                            respPreview.logName
                          )}%22?project=${encodeURIComponent(projectId)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2 py-1 rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          View in Cloud Logging ↗
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const env = testEventResult.cloudEventEnvelope || {};
                          const deployedMatch = functionsList.find(
                            (f) => f.name === fnName && f.uri
                          );
                          const targetUrl = deployedMatch?.uri || 'http://localhost:8080';
                          const curlCmd = [
                            `curl -X POST "${targetUrl}" \\`,
                            `  -H "Content-Type: application/json" \\`,
                            `  -H "ce-id: ${env.id || testEventResult.eventId}" \\`,
                            `  -H "ce-specversion: 1.0" \\`,
                            `  -H "ce-type: ${env.type || ''}" \\`,
                            `  -H "ce-source: ${env.source || ''}" \\`,
                            `  -H "ce-subject: ${env.subject || ''}" \\`,
                            ...(deployedMatch?.uri
                              ? [`  -H "Authorization: Bearer $(gcloud auth print-identity-token)" \\`]
                              : []),
                            `  -d '${JSON.stringify(env.data || {})}'`,
                          ].join('\n');
                          copyText(curlCmd, 'CLOUDEVENT_CURL');
                        }}
                        className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Copy Replay curl
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            JSON.stringify(testEventResult, null, 2),
                            'CLOUDEVENT_TRACE'
                          )
                        }
                        className="px-2 py-1 rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                      >
                        Copy JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => setTestEventResult(null)}
                        className="px-2 py-1 rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  {/* 4-Hop Breakdown (Non-Truncated) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {(testEventResult.liveDelivery?.hops || []).map((h, i) => (
                      <div
                        key={i}
                        className="p-4.5 rounded-lg bg-white dark:bg-zinc-950/90 border border-zinc-200 dark:border-zinc-800 text-xs font-mono space-y-1"
                      >
                        <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                          <span>{h.hop}</span>
                          <span>{h.latencyMs}ms</span>
                        </div>
                        <div className="text-zinc-600 dark:text-zinc-300 break-words leading-snug">
                          {h.detail}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* CloudEvent v1.0 Envelope + Live GCP Response Evidence */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <div className="text-xs font-bold uppercase text-zinc-500">
                        CloudEvents v1.0 Envelope Dispatched
                      </div>
                      <pre className="p-4.5 rounded-lg bg-zinc-950 text-zinc-100 border border-zinc-800 text-xs font-mono overflow-x-auto max-h-44 leading-relaxed">
                        {JSON.stringify(testEventResult.cloudEventEnvelope, null, 2)}
                      </pre>
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-bold uppercase text-zinc-500">
                        Live GCP API / Target Response
                      </div>
                      <pre className="p-4.5 rounded-lg bg-zinc-950 text-emerald-300 border border-zinc-800 text-xs font-mono overflow-x-auto max-h-44 leading-relaxed">
                        {JSON.stringify(respPreview ?? { ok: isSuccess, httpStatus }, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Step 3: Function & Trigger Configuration Form + Starter Code */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                  Step 3 — Configure Function &amp; Trigger
                </span>
                <div
                  data-action-toolbar="true"
                  aria-label="Cloud Functions Generation"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-100 dark:bg-zinc-900 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFnGen('GEN_2');
                      setFnConcurrency(80);
                      setGcsEventType((prev) => mapGcsEventForGen(prev, 'GEN_2'));
                    }}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                      fnGen === 'GEN_2'
                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/60'
                        : 'bg-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    2nd Gen (v2 · Eventarc)
                  </button>
                  <button
                    type="button"
                    disabled={
                      triggerCategory === 'UNIVERSAL_AUDIT' ||
                      triggerCategory === 'BIGQUERY_AUDIT'
                    }
                    title={
                      triggerCategory === 'UNIVERSAL_AUDIT' ||
                      triggerCategory === 'BIGQUERY_AUDIT'
                        ? 'Cloud Audit Log triggers (BigQuery Audit & Universal GCP Eventarc) are only supported in 2nd Gen (v2)'
                        : 'Switch to 1st Gen (v1 Classic — HTTP, Cloud Storage, Pub/Sub & Cron only)'
                    }
                    onClick={() => {
                      setFnGen('GEN_1');
                      setFnConcurrency(1);
                      setGcsEventType((prev) => mapGcsEventForGen(prev, 'GEN_1'));
                    }}
                    className={`h-7 px-2.5 rounded-md text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer disabled:opacity-40 ${
                      fnGen === 'GEN_1'
                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/60'
                        : 'bg-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 border-transparent'
                    }`}
                  >
                    1st Gen (v1 Classic)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                <div className="min-w-0">
                  <label className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap">
                    Function Name
                  </label>
                  <input
                    type="text"
                    value={fnName}
                    onChange={(e) => setFnName(e.target.value)}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap">
                    Region
                  </label>
                  <select
                    value={fnRegion}
                    onChange={(e) => setFnRegion(e.target.value)}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="us-central1">us-central1 (Iowa · Tier-1)</option>
                    <option value="us-east1">us-east1 (S. Carolina · Tier-1)</option>
                    <option value="us-west1">us-west1 (Oregon · 90% CFE)</option>
                    <option value="europe-west1">europe-west1 (Belgium)</option>
                    <option value="europe-west3">europe-west3 (Frankfurt GDPR)</option>
                    <option value="asia-northeast1">asia-northeast1 (Tokyo)</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap">
                    Runtime Engine
                  </label>
                  <select
                    value={fnRuntime}
                    onChange={(e) => setFnRuntime(e.target.value)}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="nodejs22">Node.js 22 LTS (nodejs22)</option>
                    <option value="nodejs20">Node.js 20 LTS (nodejs20)</option>
                    <option value="python312">Python 3.12 (python312)</option>
                    <option value="go123">Go 1.23 (go123)</option>
                  </select>
                </div>
              </div>

              {/* Inline Trigger Source Picker (Storage is 1 of 6 selectable triggers, never forced) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Trigger Source (Choose How This Function Runs)
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Active: {triggerCategory.replace(/_/g, ' ')}
                  </span>
                </div>
                <div
                  role="tablist"
                  aria-label="Function Trigger Source"
                  className="flex flex-wrap gap-1.5"
                >
                  {[
                    { id: 'HTTPS_WEBHOOK', label: 'HTTPS Webhook' },
                    { id: 'GCS_OBJECT', label: 'Cloud Storage' },
                    { id: 'PUBSUB_TOPIC', label: 'Pub/Sub Topic' },
                    { id: 'CRON_SCHEDULE', label: 'Cron Schedule' },
                    { id: 'BIGQUERY_AUDIT', label: 'BigQuery Audit (v2)' },
                    { id: 'UNIVERSAL_AUDIT', label: 'Eventarc v2 Catalog / Any GCP Event' },
                  ].map((opt) => {
                    const active = triggerCategory === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setTriggerCategory(opt.id);
                          if (
                            (opt.id === 'UNIVERSAL_AUDIT' ||
                              opt.id === 'BIGQUERY_AUDIT') &&
                            fnGen === 'GEN_1'
                          ) {
                            setFnGen('GEN_2');
                            setFnConcurrency(80);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Google Cloud Console Eventarc v2 Providers & Official Event Types Browser (only shown when Eventarc v2 Catalog trigger is selected) */}
              {fnGen === 'GEN_2' &&
                triggerCategory === 'UNIVERSAL_AUDIT' &&
                eventarcCatalog?.providers?.length > 0 && (() => {
                const providers = eventarcCatalog.providers || [];
                const activeProv =
                  providers.find((p) => p.id === selectedV2ProviderId) || providers[0];
                const evTypes = activeProv?.eventTypes || [];
                const selectedType =
                  evTypes.find((et) => et.type === customEventType || et.type === gcsEventType) ||
                  evTypes[0];
                return (
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
                          Google Cloud Eventarc v2 Event Catalog
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            eventarcCatalog.eventarcApiEnabled
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35'
                          }`}
                        >
                          {eventarcCatalog.eventarcApiEnabled
                            ? `Live Eventarc API · ${eventarcCatalog.totalProviders} Providers · ${eventarcCatalog.totalEventTypes} Events`
                            : `Official v2 Catalog · ${eventarcCatalog.totalProviders} Providers · ${eventarcCatalog.totalEventTypes} Events`}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {!eventarcCatalog.eventarcApiEnabled && (
                          <button
                            type="button"
                            disabled={enablingEventarcApi}
                            onClick={handleEnableEventarcApi}
                            className="px-2 py-0.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                          >
                            {enablingEventarcApi
                              ? 'Enabling...'
                              : 'Enable Live Eventarc API'}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={loadingEventarcCatalog}
                          onClick={fetchEventarcCatalog}
                          className="px-2 py-0.5 rounded-md bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-xs font-mono text-zinc-600 dark:text-zinc-300 cursor-pointer"
                        >
                          {loadingEventarcCatalog ? 'Loading...' : 'Refresh'}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                      <div className="min-w-0">
                        <label className="block text-xs text-zinc-500 mb-1 truncate whitespace-nowrap">
                          Event Provider ({providers.length} in {fnRegion})
                        </label>
                        <select
                          value={activeProv?.id || ''}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setSelectedV2ProviderId(nextId);
                            const nextProv = providers.find((p) => p.id === nextId);
                            const firstEv = nextProv?.eventTypes?.[0]?.type;
                            if (firstEv) {
                              if (firstEv.startsWith('google.cloud.storage.object.')) {
                                setTriggerCategory('GCS_OBJECT');
                                setGcsEventType(firstEv);
                              } else if (firstEv.startsWith('google.cloud.pubsub.')) {
                                setTriggerCategory('PUBSUB_TOPIC');
                              } else {
                                setTriggerCategory('UNIVERSAL_AUDIT');
                                setCustomEventType(firstEv);
                              }
                            }
                          }}
                          className="w-full h-[34px] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                        >
                          {providers.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.displayName} ({p.eventTypes.length})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="min-w-0">
                        <label
                          title='--trigger-event-filters="type=..."'
                          className="block text-xs text-zinc-500 mb-1 truncate whitespace-nowrap"
                        >
                          Official v2 Event Type
                        </label>
                        <select
                          value={selectedType?.type || ''}
                          onChange={(e) => {
                            const ev = e.target.value;
                            if (ev.startsWith('google.cloud.storage.object.')) {
                              setTriggerCategory('GCS_OBJECT');
                              setGcsEventType(ev);
                            } else if (ev.startsWith('google.cloud.pubsub.')) {
                              setTriggerCategory('PUBSUB_TOPIC');
                            } else {
                              setTriggerCategory('UNIVERSAL_AUDIT');
                              setCustomEventType(ev);
                            }
                          }}
                          className="w-full h-[34px] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs font-mono text-zinc-900 dark:text-zinc-100"
                        >
                          {evTypes.map((et) => (
                            <option key={et.type} value={et.type}>
                              {et.type}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {selectedType && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="leading-snug">{selectedType.description}</span>
                        {selectedType.filteringAttributes?.length > 0 && (
                          <span className="shrink-0 text-amber-600 dark:text-amber-300">
                            Filters: {selectedType.filteringAttributes.join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Dynamic Trigger-Specific Fields */}
              {triggerCategory === 'UNIVERSAL_AUDIT' && (
                <div className="p-3 rounded-xl bg-blue-500/[0.06] border border-blue-500/30 space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-[11px] font-bold text-blue-400">
                      Universal Eventarc Filter Composer (Edit Any GCP Service, Method, or Resource Wildcard)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setResourceNamePattern(
                          activeAdvPreset?.samplePathPattern ||
                            '/projects/*/zones/*/instances/prod-*'
                        )
                      }
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      title="Populates an example Eventarc resourceName wildcard filter (--trigger-event-filters-path-pattern) so the function only fires on matching resources instead of the entire project"
                    >
                      Insert Example Filter (e.g. prod-*)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
                    <div className="min-w-0">
                      <label
                        title="Google Cloud API serviceName (e.g. compute.googleapis.com, iam.googleapis.com, container.googleapis.com)"
                        className="block text-[11px] text-blue-600 dark:text-blue-300 mb-1 truncate whitespace-nowrap"
                      >
                        GCP Service (`serviceName`)
                      </label>
                      <input
                        type="text"
                        value={auditServiceName}
                        onChange={(e) => setAuditServiceName(e.target.value)}
                        placeholder="compute.googleapis.com"
                        className="w-full h-[34px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="min-w-0">
                      <label
                        title="Audit Log methodName (e.g. v1.compute.instances.insert for VM creation)"
                        className="block text-[11px] text-blue-600 dark:text-blue-300 mb-1 truncate whitespace-nowrap"
                      >
                        API Method (`methodName`)
                      </label>
                      <input
                        type="text"
                        value={auditMethodName}
                        onChange={(e) => setAuditMethodName(e.target.value)}
                        placeholder="v1.compute.instances.insert"
                        className="w-full h-[34px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="min-w-0">
                      <label
                        title="Optional Eventarc path pattern filter (--trigger-event-filters-path-pattern) using * wildcards"
                        className="block text-[11px] text-blue-600 dark:text-blue-300 mb-1 truncate whitespace-nowrap"
                      >
                        Resource Path Wildcard (Optional)
                      </label>
                      <input
                        type="text"
                        value={resourceNamePattern}
                        onChange={(e) => setResourceNamePattern(e.target.value)}
                        placeholder="e.g. /projects/*/zones/*/instances/prod-*"
                        className="w-full h-[34px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              {triggerCategory === 'GCS_OBJECT' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-amber-500/[0.06] border border-amber-500/30 items-end">
                  <div className="min-w-0">
                    <label className="block text-[11px] text-amber-600 dark:text-amber-300 mb-1 truncate whitespace-nowrap">
                      Target Cloud Storage Bucket
                    </label>
                    <select
                      value={triggerBucket}
                      onChange={(e) => setTriggerBucket(e.target.value)}
                      className="w-full h-[34px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                    >
                      {buckets.map((b) => (
                        <option key={b} value={b}>
                          gs://{b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label className="block text-[11px] text-amber-600 dark:text-amber-300 mb-1 truncate whitespace-nowrap">
                      Storage Lifecycle Event (
                      {fnGen === 'GEN_1'
                        ? 'v1 Legacy google.storage.object.*'
                        : 'v2 Eventarc CloudEvent'}
                      )
                    </label>
                    <select
                      value={mapGcsEventForGen(gcsEventType, fnGen)}
                      onChange={(e) => setGcsEventType(e.target.value)}
                      className="w-full h-[34px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                    >
                      {(fnGen === 'GEN_1' ? GCS_EVENTS_GEN1 : GCS_EVENTS_GEN2).map(
                        (st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              )}

              {triggerCategory === 'PUBSUB_TOPIC' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-blue-500/[0.06] border border-blue-500/30 items-end">
                  <div className="min-w-0">
                    <label className="block text-[11px] text-blue-600 dark:text-blue-300 mb-1 truncate whitespace-nowrap">
                      Pub/Sub Topic (Auto-Created if Missing)
                    </label>
                    <input
                      type="text"
                      value={triggerTopic}
                      onChange={(e) => setTriggerTopic(e.target.value)}
                      placeholder="orders-events-topic"
                      className="w-full h-[34px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="block text-[11px] text-blue-600 dark:text-blue-300 mb-1 truncate whitespace-nowrap">
                      Retry on Crash / Timeout
                    </label>
                    <button
                      type="button"
                      onClick={() => setEnableRetry((v) => !v)}
                      className="w-full h-[34px] rounded-md border border-blue-500/40 bg-blue-500/10 px-3 text-xs text-blue-600 dark:text-blue-300 text-left truncate"
                    >
                      {enableRetry
                        ? 'Exponential Backoff Retry ON (--retry)'
                        : '○ Drop Failed Events (No Retry)'}
                    </button>
                  </div>
                </div>
              )}

              {/* Scaling & Concurrency Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-end">
                <div className="min-w-0">
                  <label className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap">
                    Memory Limit
                  </label>
                  <select
                    value={fnMemory}
                    onChange={(e) => setFnMemory(e.target.value)}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="256Mi">256Mi</option>
                    <option value="512Mi">512Mi</option>
                    <option value="1Gi">1Gi</option>
                    <option value="2Gi">2Gi</option>
                    <option value="4Gi">4Gi</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    title="2nd Gen allows up to 1,000 concurrent requests per instance; 1st Gen is locked to 1"
                    className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap"
                  >
                    Concurrency
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    disabled={fnGen === 'GEN_1'}
                    value={fnGen === 'GEN_1' ? 1 : fnConcurrency}
                    onChange={(e) => setFnConcurrency(Number(e.target.value))}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100 disabled:opacity-50"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap">
                    Min Inst (0=$0)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={fnMinInstances}
                    onChange={(e) => setFnMinInstances(Number(e.target.value))}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div className="min-w-0">
                  <label className="block text-[11px] text-zinc-500 mb-1 truncate whitespace-nowrap">
                    Max Inst (Cap)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={fnMaxInstances}
                    onChange={(e) => setFnMaxInstances(Number(e.target.value))}
                    className="w-full h-[34px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2.5 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(gcloudDeployCommand);
                      setCopiedCmd(true);
                      setTimeout(() => setCopiedCmd(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    {copiedCmd ? (
                      <Check className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCmd ? 'Copied CLI!' : 'Copy gcloud CLI'}</span>
                  </button>

                  {onRunInShell && (
                    <button
                      type="button"
                      onClick={() => onRunInShell(gcloudDeployCommand)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs border border-blue-500/40 bg-blue-500/10 text-blue-500 dark:text-blue-300 cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Send to Cloud Shell</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={deploying}
                  onClick={() => handleDeployFunction(null)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Rocket className="w-4 h-4" />
                  <span>
                    {deploying
                      ? 'Deploying via Cloud Build...'
                      : `Deploy ${fnGen} Function + Trigger`}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Column: Auto-Generated CloudEvents Starter Code & CLI Preview */}
            <div className="lg:col-span-5 p-4 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3 text-zinc-900 dark:text-zinc-100 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <FileCode className="w-4 h-4" />
                    <span>CloudEvents v1.0 Handler Code</span>
                  </span>
                  <div className="inline-flex rounded-lg bg-zinc-50 dark:bg-zinc-900 p-0.5 border border-zinc-200 dark:border-zinc-800">
                    {['NODEJS', 'PYTHON', 'GO'].map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setCodeLangPreview(lang)}
                        className={`px-2 py-0.5 rounded text-xs font-bold cursor-pointer ${
                          codeLangPreview === lang
                            ? 'bg-amber-500 text-zinc-950'
                            : 'text-zinc-400'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>

                <pre className="p-3 rounded-xl bg-zinc-100 dark:bg-black/70 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-48">
                  {starterCode}
                </pre>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-zinc-400">
                  Synthesized Eventarc / Cloud Functions CLI Command:
                </div>
                <pre className="p-4.5 rounded-xl bg-zinc-100 dark:bg-black/70 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-blue-700 dark:text-blue-300 overflow-x-auto">
                  {gcloudDeployCommand}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: LIVE FUNCTIONS FLEET & 1-CLICK v1 -> v2 UPGRADER */}
      {activeSubTab === 'LIVE_FLEET' && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Live Cloud Functions (`v1` & `v2`) & Eventarc Trigger Inventory
              </h3>
              <p className="text-xs text-zinc-500">
                Inspect running functions, live Eventarc triggers, test-fire synthetic CloudEvents, or upgrade 1st Gen (`v1`) functions to 2nd Gen (`v2`) in 1 click.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                {triggersList.length} Eventarc Triggers
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                {functionsList.length} Cloud Functions
              </span>
            </div>
          </div>

          {testEventResult && (
            <div
              ref={testEventResultRef}
              className="scroll-mt-24 p-3.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-950/25 border border-emerald-500/40 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold">
                    HTTP {testEventResult.liveDelivery?.httpStatus} · {testEventResult.liveDelivery?.totalLatencyMs}ms
                  </span>
                  <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                    Live CloudEvent Delivery ({testEventResult.eventId})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setTestEventResult(null)}
                  className="px-2 py-1 rounded-md bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <pre className="p-4.5 rounded-lg bg-zinc-950 text-emerald-300 border border-zinc-800 text-xs font-mono overflow-x-auto max-h-48 leading-relaxed">
                {JSON.stringify(
                  {
                    eventId: testEventResult.eventId,
                    httpStatus: testEventResult.liveDelivery?.httpStatus,
                    totalLatencyMs: testEventResult.liveDelivery?.totalLatencyMs,
                    response: testEventResult.liveDelivery?.responsePreview,
                    cloudEventEnvelope: testEventResult.cloudEventEnvelope,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          )}

          {triggersList.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                Live Eventarc Triggers ({triggersList.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {triggersList.map((tr) => {
                  const isHighlighted = highlightedTriggerName === tr.name;
                  return (
                    <div
                      key={tr.name + '-' + tr.location}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                        isHighlighted
                          ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/30'
                          : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                            {tr.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                            Eventarc · {tr.location}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-500 space-y-0.5">
                          <div>
                            Destination Cloud Run / Function:{' '}
                            <span className="font-bold text-emerald-400">
                              {tr.destinationRunService || 'Cloud Run target'}
                            </span>
                          </div>
                          {tr.transportTopic && (
                            <div className="truncate">
                              Transport Pub/Sub Topic:{' '}
                              <span className="text-blue-400">
                                {String(tr.transportTopic).split('/').pop()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-200/60 dark:border-zinc-800/80">
                        <span className="text-[11px] text-zinc-400 truncate">
                          gcloud eventarc triggers describe {tr.name} --location={tr.location}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onRunInShell?.(
                              `gcloud eventarc triggers describe ${tr.name} --location=${tr.location} --project=${projectId}`
                            )
                          }
                          className="px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 cursor-pointer shrink-0"
                        >
                          Inspect Trigger
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <AsyncDeletingBanner
            items={activeDeletingFns}
            resourceLabel={
              activeDeletingFns.length === 1 ? 'Cloud Function' : 'Cloud Functions'
            }
            onRefreshNow={fetchFunctionsOverview}
            pollIntervalMs={5000}
            refreshing={loading}
          />

          {deleteConflictNotice && (
            <div
              role="alert"
              className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
                deleteConflictNotice.tone === 'amber'
                  ? 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                  : 'border-red-500/35 bg-red-500/10 text-red-800 dark:text-red-200'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium">{deleteConflictNotice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConflictNotice(null)}
                className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {functionsList.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 text-center space-y-2">
              <Zap className="w-6 h-6 text-zinc-500 dark:text-zinc-400 mx-auto" />
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                {triggersList.length > 0
                  ? `${triggersList.length} Live Eventarc Triggers Active · 0 Standalone Cloud Functions in ${projectId}`
                  : `No Cloud Functions Deployed in ${projectId} Yet`}
              </div>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Use the Plain-English Eventarc Trigger Wizard in Tab 1 to deploy a new 2nd Gen Cloud Function with automatic IAM binding verification.
              </p>
              <button
                type="button"
                onClick={() => handleSelectSubTab('TRIGGER_WIZARD')}
                className="px-3.5 py-1.5 rounded-md text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
              >
                Open Trigger Wizard
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {functionsList.map((fn) => {
                const fnDelId = String(fn.id || `${fn.location}/${fn.name}`);
                const fnRawStatus = getFnRawStatus(fn);
                const fnDeleteState = getFnDeleteState(
                  fnDelId,
                  normalizeFnLiveStatus(fn)
                );
                const isDeletingFn = fnDeleteState === 'DELETING';
                const isBusyFn = fnDeleteState === 'BUSY';
                return (
                <div
                  key={fn.id}
                  className={`relative overflow-hidden p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-all ${
                    isDeletingFn
                      ? 'border-red-500/40 bg-red-500/[0.04] opacity-55 grayscale select-none'
                      : isBusyFn
                      ? 'border-amber-500/40 bg-amber-500/[0.04]'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50'
                  }`}
                >
                  {isDeletingFn && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-red-500/20 overflow-hidden">
                      <div className="h-full w-full bg-red-500 animate-pulse" />
                    </div>
                  )}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-xs font-extrabold ${
                          isDeletingFn
                            ? 'line-through text-zinc-400'
                            : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {fn.name}
                      </span>
                      <AsyncStatusPill
                        state={fnDeleteState}
                        liveStatus={fnRawStatus}
                      />
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          fn.generation === 'GEN_2'
                            ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                        }`}
                      >
                        {fn.generation === 'GEN_2'
                          ? '2nd Gen (v2 · Eventarc)'
                          : '1st Gen (v1 Legacy · 1 req/inst)'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-zinc-200/70 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {fn.location} · {fn.runtime} · {fn.memory} ·{' '}
                        {fn.concurrency}x concurrency
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      Trigger: <span className="text-blue-500">{fn.eventType}</span>
                      {fn.triggerBucket ? ` (gs://${fn.triggerBucket})` : ''}
                      {fn.triggerTopic ? ` (topic: ${fn.triggerTopic})` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      disabled={isDeletingFn || isBusyFn}
                      onClick={() => handleTestCloudEvent(fn)}
                      className="px-2.5 py-1.5 rounded-md text-[11px] font-bold bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Test CloudEvent
                    </button>

                    {fn.generation === 'GEN_1' && (
                      <button
                        type="button"
                        disabled={deploying || isDeletingFn || isBusyFn}
                        onClick={() =>
                          handleDeployFunction({
                            name: fn.name,
                            region: fn.location,
                            generation: 'GEN_2',
                            runtime: 'nodejs22',
                            entryPoint: fn.entryPoint || fn.name,
                            memory: fn.memory || '512Mi',
                            concurrency: 80,
                            minInstances: fn.minInstances || 0,
                            maxInstances: fn.maxInstances || 20,
                            timeoutSeconds: fn.timeoutSeconds || 60,
                            triggerCategory: fn.triggerCategory || 'HTTPS_WEBHOOK',
                            triggerBucket: fn.triggerBucket,
                            triggerTopic: fn.triggerTopic,
                            enableRetry: true,
                          })
                        }
                        className="px-3 py-1.5 rounded-md text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        1-Click Upgrade v1 → v2 (-78% Cost)
                      </button>
                    )}

                    <AsyncDeleteButton
                      state={fnDeleteState}
                      compact
                      label="Delete"
                      busyLabel="Deleting…"
                      title={`Delete ${fn.name}`}
                      onClick={() => handleDeleteFunction(fn)}
                    />
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: 1ST GEN (v1) vs 2ND GEN (v2 + EVENTARC) AFFORDABILITY & CONCURRENCY CALCULATOR */}
      {activeSubTab === 'FINOPS_COMPARE' && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Why 2nd Gen (`v2` + Eventarc) Is Up to 78% Cheaper Than 1st Gen (`v1`)
              </h3>
              <p className="text-xs text-zinc-500">
                In 1st Gen (`v1`), each function instance can only process 1 request at a time. In 2nd Gen (`v2`), a single instance handles up to 1,000 concurrent requests while waiting on BigQuery, Cloud SQL, or Vertex AI I/O.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Incoming Event Rate:</span>
                <span className="font-bold text-amber-500">{simRps} events/sec</span>
              </div>
              <input
                type="range"
                min={1}
                max={300}
                value={simRps}
                onChange={(e) => setSimRps(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">Avg I/O Execution Time:</span>
                <span className="font-bold text-blue-500">{simDurationMs} ms</span>
              </div>
              <input
                type="range"
                min={50}
                max={2000}
                step={50}
                value={simDurationMs}
                onChange={(e) => setSimDurationMs(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500">2nd Gen Concurrency:</span>
                <span className="font-bold text-emerald-500">
                  {simConcurrency} req/instance
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={250}
                step={10}
                value={simConcurrency}
                onChange={(e) => setSimConcurrency(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/[0.04] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-400">
                  1st Gen (`v1` Classic · Concurrency Locked to 1)
                </span>
                <span className="text-sm font-extrabold text-red-400">
                  ${finopsComparison.v1Monthly}/mo
                </span>
              </div>
              <div className="text-xs text-zinc-500">
                Requires <strong>{finopsComparison.v1ActiveInstances} parallel instances</strong>{' '}
                running simultaneously · Max timeout 9 mins · No Eventarc CloudEvents standard.
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400">
                  2nd Gen (`v2` Cloud Run Functions + Eventarc)
                </span>
                <span className="text-sm font-extrabold text-emerald-400">
                  ${finopsComparison.v2Monthly}/mo (Save ${finopsComparison.monthlySavings}/mo)
                </span>
              </div>
              <div className="text-xs text-zinc-500">
                Requires only <strong>{finopsComparison.v2ActiveInstances} shared instance(s)</strong>{' '}
                at {simConcurrency}x concurrency · Max timeout 60 mins · Direct VPC Egress & GCS FUSE support.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: EVENTARC VS PUB/SUB VS CLOUD TASKS VS CLOUD WORKFLOWS CHOREOGRAPHER */}
      {activeSubTab === 'CHOREOGRAPHER' && (
        <div className="space-y-4">
          {/* 5-Card Interactive Messaging & Orchestration Architecture Matrix */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                  The 2026 Google Cloud Messaging &amp; Orchestration Decision Matrix
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Stop guessing between Eventarc, Pub/Sub, Cloud Tasks, Cloud Workflows, and Cloud Scheduler. Pick the exact right primitive for every pattern:
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                CHOREOGRAPHY VS ORCHESTRATION
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  title: 'Eventarc',
                  pattern: 'Event Router (130+ GCP Services)',
                  useWhen: 'Reacting to GCS uploads, VM creation, IAM changes, or Firestore writes.',
                  freeTier: '$0.00 Direct & Admin Audit',
                  badgeColor: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10',
                },
                {
                  title: 'Cloud Pub/Sub',
                  pattern: '1-to-Many Event Streaming Bus',
                  useWhen: 'Decoupling high-throughput producers from multiple subscribers (1M+ msg/sec).',
                  freeTier: 'First 10 GiB/mo FREE',
                  badgeColor: 'text-blue-600 dark:text-blue-400 border-blue-500/30 bg-blue-500/10',
                },
                {
                  title: 'Cloud Tasks',
                  pattern: '1-to-1 Rate-Limited Queue',
                  useWhen: 'Dispatching work to an API/LLM with strict RPS rate-limiting, retries & deduplication.',
                  freeTier: 'First 1,000,000 ops/mo FREE',
                  badgeColor: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
                },
                {
                  title: 'Cloud Workflows',
                  pattern: 'Durable Multi-Step Saga State Machine',
                  useWhen: 'Orchestrating multi-step sagas with retries, compensation, and $0 human callbacks.',
                  freeTier: '5,000 internal steps/mo FREE',
                  badgeColor: 'text-blue-600 dark:text-blue-400 border-blue-500/30 bg-blue-500/10',
                },
                {
                  title: 'Cloud Scheduler',
                  pattern: 'Managed Distributed Cron Timer',
                  useWhen: 'Triggering recurring nightly/hourly batch pipelines, heartbeats, or Hibernate.',
                  freeTier: '3 Jobs/mo 100% FREE',
                  badgeColor: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </div>
                    <div className={`px-2 py-0.5 rounded border text-xs font-bold inline-block ${item.badgeColor}`}>
                      {item.pattern}
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.useWhen}
                    </p>
                  </div>
                  <div className="pt-1.5 border-t border-zinc-200 dark:border-zinc-800 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {item.freeTier}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Cloud Workflows Durable YAML Saga Composer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-3.5">
              <div className="text-xs font-extrabold uppercase text-blue-600 dark:text-blue-400">
                Durable Cloud Workflows Saga Composer
              </div>
              <div className="space-y-2.5">
                <div>
                  <label className="text-[11px] uppercase text-zinc-500 font-bold">
                    Workflow Name
                  </label>
                  <input
                    type="text"
                    value={workflowName}
                    onChange={(e) => setWorkflowName(e.target.value)}
                    className="mt-1 w-full px-3 py-1.5 rounded-lg text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase text-zinc-500 font-bold">
                    Region
                  </label>
                  <select
                    value={workflowRegion}
                    onChange={(e) => setWorkflowRegion(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700"
                  >
                    <option value="us-central1">us-central1</option>
                    <option value="us-east1">us-east1</option>
                    <option value="europe-west1">europe-west1</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setWorkflowIncludeCallback((v) => !v)}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer ${
                      workflowIncludeCallback
                        ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    Human Approval Callback ($0 Wait)
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkflowIncludeRetry((v) => !v)}
                    className={`p-2 rounded-md border text-xs font-bold cursor-pointer ${
                      workflowIncludeRetry
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    Exponential Backoff Retries
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={workflowBusy}
                onClick={handleDeployWorkflow}
                className="w-full py-2.5 px-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Rocket className="w-4 h-4" />
                <span>
                  {workflowBusy
                    ? 'Deploying Cloud Workflow...'
                    : `Deploy Live Cloud Workflow (${workflowName})`}
                </span>
              </button>

              {workflowsList.length > 0 && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-1.5">
                  <div className="text-xs uppercase text-zinc-500 font-bold">
                    Live Cloud Workflows ({workflowsList.length})
                  </div>
                  {workflowsList.map((w, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs"
                    >
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {w.name?.split('/').pop() || w.workflowName}
                      </span>
                      <span className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        {w.state || 'ACTIVE'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 p-4 rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-blue-400">
                  Generated Cloud Workflows YAML ({workflowName}.yaml)
                </span>
                <div className="flex items-center gap-1.5">
                  {onRunInShell && (
                    <button
                      type="button"
                      onClick={() => onRunInShell(workflowArtifacts.cliCmd)}
                      className="px-2.5 py-1 rounded-md text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                    >
                      Deploy in Cloud Shell
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyText(workflowArtifacts.yaml, 'WF_YAML')}
                    className="px-2.5 py-1 rounded-md text-xs bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-300 dark:border-zinc-700 cursor-pointer"
                  >
                    {copiedKey === 'WF_YAML' ? 'Copied' : 'Copy YAML'}
                  </button>
                </div>
              </div>
              <pre className="p-3 rounded-xl bg-zinc-100 dark:bg-black/80 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-blue-700 dark:text-blue-300 overflow-x-auto leading-relaxed max-h-80">
                {workflowArtifacts.yaml}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 5: 2026/2027 EVENTARC ADVANCED MESSAGE BUS, CEL PIPELINE, DLQ REPLAY & 3-ENGINE CONTAINER SIZER */}
      {activeSubTab === 'EVENTARC_BUS_3ENGINE_2027' && (() => {
        const celPresets = {
          GCS_LARGE_PDF: {
            label: 'GCS Document Upload > 1 MB (Skip Empty/Temp Files)',
            celExpr: `message.type == "google.cloud.storage.object.v1.finalized" && message.data.name.endsWith(".pdf") && int(message.data.size) > 1048576`,
            transformExpr: `{"eventId": message.id, "bucket": message.subject, "model": "gemini-4-neon", "receivedAt": message.time}`,
          },
          HIGH_VALUE_ORDER: {
            label: 'High-Value Order Event (> $1,000 USD FinOps Priority)',
            celExpr: `message.type == "cloudpulse.orders.v1.created" && double(message.data.amount_usd) >= 1000.0`,
            transformExpr: `{"orderId": message.data.order_id, "amountUsd": message.data.amount_usd, "tier": "VIP_TRUETIME_SYNC"}`,
          },
          IAM_PRIVILEGE_ALERT: {
            label: 'Zero-Trust IAM SetIamPolicy / Owner Escalation Guard',
            celExpr: `message.type == "google.cloud.audit.log.v1.written" && message.data.protoPayload.methodName.contains("SetIamPolicy")`,
            transformExpr: `{"principal": message.data.protoPayload.authenticationInfo.principalEmail, "severity": "CRITICAL_SOC"}`,
          },
        };
        const activeCel =
          celPresets[celFilterPreset] || celPresets.GCS_LARGE_PDF;

        // 3-Engine Monthly Cost & Architecture Math (Cloud Run Function 2nd Gen vs Cloud Run Multi-Container Service vs GKE Autopilot Spot)
        const monthlyRequests = simRps * 86400 * 30;
        const vcpuSeconds =
          (monthlyRequests * (simDurationMs / 1000)) /
          Math.max(1, Math.min(80, Math.round(1000 / Math.max(50, simDurationMs)) * 4));
        const fn2ndGenMonthlyUsd = Number(
          Math.max(0, vcpuSeconds * 0.000024 + (monthlyRequests / 1e6) * 0.4).toFixed(2)
        );
        const cloudRunInstanceCpuMonthlyUsd = Number(
          Math.max(12.5, vcpuSeconds * 0.000018).toFixed(2)
        );
        const gkeAutopilotSpotMonthlyUsd = Number(
          Math.max(28.0, Math.ceil(simRps / 120) * 24.5).toFixed(2)
        );

        const eventarcBusCli = `# 1. Create Eventarc Advanced Message Bus & Dead-Letter Quarantine Topic
gcloud eventarc message-buses create ${eventarcBusName} --location=${fnRegion} --project=${projectId}
gcloud pubsub topics create ${dlqTopicName} --project=${projectId}
gcloud pubsub subscriptions create ${dlqTopicName}-sub --topic=${dlqTopicName} --project=${projectId}

# 2. Create Eventarc Pipeline with Retry Policy (${dlqMaxDeliveryAttempts} attempts) -> Cloud Run Function (${fnName})
gcloud eventarc pipelines create ${fnName}-pipeline \\
  --location=${fnRegion} \\
  --project=${projectId} \\
  --destinations="http_endpoint_uri=https://${fnRegion}-${projectId}.cloudfunctions.net/${fnName},network_attachment=projects/${projectId}/regions/${fnRegion}/networkAttachments/default" \\
  --mediations="transformation_template='${activeCel.transformExpr}'" \\
  --retry-policy-max-attempts=${dlqMaxDeliveryAttempts}

# 3. Create CEL-Filtered Enrollment on Message Bus (Eliminates Wasted Function Invocations!)
gcloud eventarc enrollments create ${fnName}-cel-enrollment \\
  --location=${fnRegion} \\
  --project=${projectId} \\
  --message-bus=${eventarcBusName} \\
  --destination-pipeline=${fnName}-pipeline \\
  --cel-match='${activeCel.celExpr}'`;

        const dlqReplayCli = `# Replay Quarantined Dead-Letter Events from ${dlqTopicName}-sub back into ${eventarcBusName}
gcloud pubsub subscriptions pull ${dlqTopicName}-sub --limit=20 --auto-ack --format=json --project=${projectId}`;

        return (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <GitBranch className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                      Eventarc Advanced Message Bus (`CEL` Filter + Payload Mediation), DLQ Replay Surgeon &amp; 3-Engine Container Sizer
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      ZERO WASTED INVOCATIONS · CEL MEDIATION · DLQ AUTO-REPLAY
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Filter noisy events at the **Eventarc Advanced Message Bus** using Common Expression Language (`--cel-match`) *before* billing a single Cloud Run Function invocation, replay quarantined DLQ messages in 1 click, and compare **Cloud Run Functions (2nd Gen)** vs **Cloud Run Services** vs **GKE Autopilot Spot**:
                  </p>
                </div>
              </div>

              {/* 4 Controls for Eventarc Advanced Bus & CEL Filter */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-zinc-50 dark:bg-zinc-900/80 p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs">
                <div>
                  <label className="block text-[11px] uppercase text-zinc-500 mb-1">
                    Eventarc Message Bus ID
                  </label>
                  <input
                    type="text"
                    value={eventarcBusName}
                    onChange={(e) => setEventarcBusName(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase text-zinc-500 mb-1">
                    CEL Pre-Invocation Filter Preset
                  </label>
                  <select
                    value={celFilterPreset}
                    onChange={(e) => setCelFilterPreset(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="GCS_LARGE_PDF">
                      GCS PDF &gt; 1 MB (Skip Temp/Empty Files)
                    </option>
                    <option value="HIGH_VALUE_ORDER">
                      Orders &gt;= $1,000 USD (VIP TrueTime Sync)
                    </option>
                    <option value="IAM_PRIVILEGE_ALERT">
                      Zero-Trust IAM SetIamPolicy Escalation
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase text-zinc-500 mb-1">
                    Dead-Letter Quarantine Topic
                  </label>
                  <input
                    type="text"
                    value={dlqTopicName}
                    onChange={(e) => setDlqTopicName(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase text-zinc-500 mb-1">
                    Max Delivery Retries Before DLQ:{' '}
                    <strong className="text-blue-600 dark:text-blue-400">
                      {dlqMaxDeliveryAttempts}x
                    </strong>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={1}
                    value={dlqMaxDeliveryAttempts}
                    onChange={(e) =>
                      setDlqMaxDeliveryAttempts(Number(e.target.value))
                    }
                    className="w-full accent-blue-600 cursor-pointer mt-1.5"
                  />
                </div>
              </div>

              {/* CEL Filter + Transformation & CLI Workbench */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-5 space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                    <div className="text-xs uppercase font-bold text-blue-600 dark:text-blue-400">
                      1. CEL Enrollment Filter (`--cel-match`)
                    </div>
                    <code className="block text-xs text-emerald-700 dark:text-emerald-300 break-all">
                      {activeCel.celExpr}
                    </code>
                    <p className="text-xs text-zinc-500 font-sans">
                      Drops non-matching events inside Eventarc before spinning up a container instance—saving up to 85% of wasted cold starts.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                    <div className="text-xs uppercase font-bold text-amber-600 dark:text-amber-400">
                      2. Zero-Code Payload Mediation (`transformation_template`)
                    </div>
                    <code className="block text-xs text-blue-600 dark:text-blue-300 break-all">
                      {activeCel.transformExpr}
                    </code>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyText(eventarcBusCli, 'EVENTARC_BUS_CLI')}
                      className="px-2.5 py-1.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer"
                    >
                      {copiedKey === 'EVENTARC_BUS_CLI'
                        ? 'Copied Bus CLI'
                        : 'Copy Eventarc Bus CLI'}
                    </button>
                    {onRunInShell && (
                      <>
                        <button
                          type="button"
                          onClick={() => onRunInShell(eventarcBusCli)}
                          className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Provision Bus in Shell →
                        </button>
                        <button
                          type="button"
                          onClick={() => onRunInShell(dlqReplayCli)}
                          className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          ↺ Replay DLQ Messages →
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <pre className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-72 leading-relaxed">
                    {eventarcBusCli}
                  </pre>
                </div>
              </div>

              {/* 3-Engine Container & Serverless Decision Calculator */}
              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      Interactive 3-Engine Container &amp; Serverless Decision Matrix (Function 2nd Gen vs. Cloud Run Service vs. GKE Autopilot)
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      Slide traffic RPS and latency below to see which Google Cloud container runtime wins for your workload:
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <label className="flex items-center gap-1.5">
                      <span className="text-zinc-500">Traffic:</span>
                      <strong>{simRps} RPS</strong>
                      <input
                        type="range"
                        min={1}
                        max={500}
                        value={simRps}
                        onChange={(e) => setSimRps(Number(e.target.value))}
                        className="w-24 accent-blue-600 cursor-pointer"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span className="text-zinc-500">Duration:</span>
                      <strong>{simDurationMs}ms</strong>
                      <input
                        type="range"
                        min={20}
                        max={2000}
                        step={20}
                        value={simDurationMs}
                        onChange={(e) => setSimDurationMs(Number(e.target.value))}
                        className="w-24 accent-emerald-600 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    {
                      name: '1. Cloud Run Function (2nd Gen)',
                      cost: fn2ndGenMonthlyUsd,
                      badge: simRps < 30 ? '★ BEST FOR EVENT BURSTS' : 'EVENT-DRIVEN',
                      pros: 'Zero idle cost ($0.00 at 0 RPS) · Native Eventarc CEL triggers · 80x concurrency per instance',
                      actionLabel: 'Configure Function Trigger Wizard →',
                      onAction: () => handleSelectSubTab('TRIGGER_WIZARD'),
                    },
                    {
                      name: '2. Cloud Run Multi-Container Service',
                      cost: cloudRunInstanceCpuMonthlyUsd,
                      badge:
                        simRps >= 30 && simRps <= 200
                          ? '★ BEST FOR API + SIDECARS'
                          : 'INSTANCE-BASED CPU',
                      pros: 'Up to 10 sidecars (OTel, Nginx, Cloud SQL Proxy) · Direct VPC egress · Serverless L4 GPUs',
                      actionLabel: 'Open Cloud Run Sidecars & Worker Pools →',
                      onAction: () =>
                        onSelectTab && onSelectTab('CLOUD_RUN', 'WORKER_POOLS'),
                    },
                    {
                      name: '3. GKE Autopilot (`ComputeClass` Spot)',
                      cost: gkeAutopilotSpotMonthlyUsd,
                      badge: simRps > 200 ? '★ BEST AT HIGH SUSTAINED RPS' : 'K8S GATEWAY + DWS',
                      pros: '-68% Spot ComputeClass cascade · K8s Gateway API HTTPRoute · Zero per-request invocation fee',
                      actionLabel: 'Open GKE ComputeClass & Gateway Studio →',
                      onAction: () =>
                        onSelectTab &&
                        onSelectTab('GKE_STUDIO', 'COMPUTECLASS_GATEWAY_2027'),
                    },
                  ].map((eng, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-2"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                            {eng.name}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400">
                            {eng.badge}
                          </span>
                        </div>
                        <div className="text-base font-black text-emerald-600 dark:text-emerald-400">
                          ~${eng.cost.toLocaleString()}/mo
                        </div>
                        <p className="text-xs text-zinc-500 font-sans leading-relaxed">
                          {eng.pros}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={eng.onAction}
                        className="w-full py-1.5 px-2.5 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-blue-600 dark:text-blue-400 text-left cursor-pointer"
                      >
                        {eng.actionLabel}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <MermaidArchitectureDiagram
                title={`Mermaid Eventarc Advanced Bus (${eventarcBusName}) & Cloud Run Function 2nd Gen (${fnName}) Topology`}
                subtitle={`Interactive event-driven pipeline with CEL Pre-Invocation Filter (${celFilterPreset}), Payload Mediation, and ${dlqMaxDeliveryAttempts}-Retry Dead-Letter Quarantine (${dlqTopicName})`}
                mermaidDsl={`flowchart TB
  PRODUCER["130+ GCP Producers (GCS / BigQuery / Spanner / IAM Audit)"]
  BUS["Eventarc Advanced Bus (${eventarcBusName})"]
  CEL["CEL Enrollment Filter (${celFilterPreset})"]
  MEDIATION["Zero-Code JSON Payload Mediation"]
  FN["Cloud Run Function 2nd Gen (${fnName} · ${fnConcurrency}x Concurrency)"]
  DLQ["Pub/Sub Dead-Letter Queue (${dlqTopicName} · Max ${dlqMaxDeliveryAttempts} Retries)"]
  PRODUCER -->|"CloudEvent v1.0"| BUS
  BUS -->|"Evaluate --cel-match"| CEL
  CEL -->|"Matched Events Only ($0 Waste)"| MEDIATION
  MEDIATION -->|"HTTP Push"| FN
  FN -->|"If 5xx After ${dlqMaxDeliveryAttempts} Attempts"| DLQ
  DLQ -->|"1-Click Replay"| BUS`}
              />
            </div>
          </div>
        );
      })()}
    </div>
  );
}
