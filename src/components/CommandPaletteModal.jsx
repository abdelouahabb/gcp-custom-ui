import React, { useState, useEffect, useRef, useMemo } from 'react';
import axios from 'axios';
import {
  Search, Mic, MicOff, Terminal, Rocket, Server, Moon, Sun, ShieldAlert, ShieldCheck,
  FileCode, Network, DollarSign, Zap, Sparkles, X, ArrowRight, CheckCircle2,
  Loader2, PowerOff, Key, Database, Globe, Cpu, Hammer, Inbox, Building2, ClipboardList, Bot, GitCompare
} from 'lucide-react';

export default function CommandPaletteModal({
  isOpen,
  onClose,
  projectId,
  overview,
  vms = [],
  onSelectTab,
  onOpenCreateModal,
  onOpenKillSwitch,
  onOpenCopilot,
  onToggleGdeMode,
  onRefreshAll,
  onShowToast,
  onShowError,
}) {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [executingId, setExecutingId] = useState(null);
  const [toastMsg, setRawToastMsg] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [liveResources, setLiveResources] = useState([]);
  const [liveSearchLoading, setLiveSearchLoading] = useState(false);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const setToastMsg = (msgObj) => {
    if (!msgObj) {
      setRawToastMsg(null);
      return;
    }
    if (msgObj.type === 'error' && onShowError) {
      onShowError(msgObj.text);
    } else if (onShowToast) {
      onShowToast(msgObj.text);
    } else {
      setRawToastMsg(msgObj);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
      setQuery('');
      setSelectedIndex(0);
      setToastMsg(null);
      if (projectId) {
        setLiveSearchLoading(true);
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/wave27/live-search`)
          .then((res) => setLiveResources(res.data?.items || []))
          .catch(() => setLiveResources([]))
          .finally(() => setLiveSearchLoading(false));
      }
    }
  }, [isOpen, projectId]);

  const toggleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setToastMsg({
        type: 'warning',
        text: 'Web Speech API not supported in this browser. Type your natural language command above!'
      });
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((res) => res[0].transcript)
          .join('');
        setQuery(transcript);
        setSelectedIndex(0);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const runDirectHibernate = async (mode) => {
    if (!projectId) return;
    setExecutingId(`hibernate-${mode}`);
    setToastMsg(null);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/hibernate`,
        { mode }
      );
      const data = res.data || {};
      setToastMsg({
        type: 'success',
        text:
          data.summary ||
          `${mode} executed (${(data.actions || []).length} resources updated)`
      });
      if (onRefreshAll) onRefreshAll();
    } catch (e) {
      setToastMsg({
        type: 'error',
        text: e.response?.data?.error || e.message
      });
    } finally {
      setExecutingId(null);
    }
  };

  const actions = useMemo(() => {
    const normalizedVms = (vms || []).map((v) => ({
      name: v.name,
      rawStatus: v.details?.status || v.status || 'RUNNING',
      machineType: v.machineType || v.details?.machineType || 'e2-medium',
      zone: v.zone || v.details?.zone || v.region || 'us-east1-b',
      externalIp: v.externalIp || v.details?.externalIp || 'internal'
    }));
    const runningVms = normalizedVms.filter(
      (v) => v.rawStatus === 'RUNNING' || v.rawStatus === 'HEALTHY'
    );
    const stoppedVms = normalizedVms.filter(
      (v) => v.rawStatus !== 'RUNNING' && v.rawStatus !== 'HEALTHY'
    );
    const crServices = overview?.cloudRunServices || overview?.cloudRun || [];

    const baseActions = [
      {
        id: 'wave27-sre-sli-slo',
        category: 'Wave 27 · Governance, Lineage & FinOps',
        title: 'Open SRE Live SLI / SLO Attainment & Error-Budget Cockpit',
        subtitle: 'Track live SLI %, Allowed Downtime (SLO), Error Budget fuel gauge, multi-window burn rates & Gemini 4 Ship vs. Stabilize verdict',
        keywords: 'sre sli slo error budget burn rate attainment uptime promise ship stabilize cockpit',
        badge: 'SLI / SLO COCKPIT',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: ShieldCheck,
        run: () => {
          onSelectTab('SRE_WAR_ROOM', 'SLI_SLO_ATTAINMENT');
          onClose();
        },
      },
      {
        id: 'wave27-logging-finops',
        category: 'Wave 27 · Governance, Lineage & FinOps',
        title: 'Open Cloud Logging FinOps Auditor & Log-Sink Exclusion Studio',
        subtitle: 'Inspect live Cloud Monitoring bytes_ingested, noisy INFO/DEBUG streams, and apply 1-click _Default log-sink exclusions',
        keywords: 'logging finops log spend bytes_ingested exclusion filter _default sink noisy logs audit',
        badge: 'LOG FINOPS',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: DollarSign,
        run: () => {
          onSelectTab('FINOPS', 'LOGGING_FINOPS');
          onClose();
        },
      },
      {
        id: 'wave27-zombie-reaper',
        category: 'Wave 27 · Governance, Lineage & FinOps',
        title: 'Open FinOps Idle-Zombie Executor (Live Disk, IP & Idle VM Cleanup)',
        subtitle: 'Scan unattached Persistent Disks, unused Static External IPs, Compute Idle Recommender VMs & always-on Cloud SQL with 1-click gated cleanup',
        keywords: 'zombie reaper idle disk unattached static ip recommender cleanup savings finops delete disk release ip',
        badge: 'ZOMBIE EXECUTOR',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: PowerOff,
        run: () => {
          onSelectTab('FINOPS', 'ZOMBIE_EXECUTOR');
          onClose();
        },
      },
      {
        id: 'wave27-bq-lineage',
        category: 'Wave 27 · Governance, Lineage & FinOps',
        title: 'Open BigQuery Data Lineage & Downstream Blast-Radius Studio',
        subtitle: 'Trace live Data Lineage API + INFORMATION_SCHEMA.VIEWS dependencies, inspect lineage DAG & run Vertex AI gemini-4-neon breaking-change brief',
        keywords: 'bigquery data lineage blast radius upstream downstream schema breaking change gemini-4-neon impact dag',
        badge: 'BQ LINEAGE',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('BIGQUERY_STUDIO', 'DATA_LINEAGE');
          onClose();
        },
      },
      {
        id: 'wave27-iam-pam',
        category: 'Wave 27 · Governance, Lineage & FinOps',
        title: 'Open IAM Least-Privilege & PAM Just-in-Time Access Control',
        subtitle: 'Audit standing Owner/Editor principals, GCP IAM Recommender findings, stale >90d SA keys, and request 30m PAM JIT grants',
        keywords: 'iam pam privileged access manager jit least privilege recommender stale keys owner editor security',
        badge: 'IAM + PAM JIT',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: ShieldCheck,
        run: () => {
          onSelectTab('SRE_WAR_ROOM', 'IAM_PAM_JIT');
          onClose();
        },
      },
      {
        id: 'superpower-iam-debugger',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live IAM "Why Did This Fail?" Debugger & Least-Privilege Simulator',
        subtitle: 'Trace 403 PERMISSION_DENIED errors, run 5+ custom Workload Preflight Bundles, compare all project SAs & compile 0ms CEL auto-expiring grants',
        keywords: 'iam debugger 403 permission denied why did this fail least privilege workload preflight compare sas cel ttl terraform',
        badge: 'IAM DEBUGGER',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Key,
        run: () => {
          onSelectTab('SOVEREIGN_STUDIO', 'IAM_DEBUGGER');
          onClose();
        },
      },
      {
        id: 'superpower-vpc-reachability',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live VPC "Why Can\'t A Reach B?" Firewall & Route Path Debugger',
        subtitle: 'Trace Egress -> Route -> Subnet PGA -> Ingress hops, scan 6 critical ports, harvest 7d firewall denies & generate zero-trust firewall HCL',
        keywords: 'vpc reachability firewall route path why cant a reach b iap ssh postgres port matrix pga private google access',
        badge: 'VPC PATH',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Network,
        run: () => {
          onSelectTab('VPC_NETWORKS', 'REACHABILITY_DEBUGGER');
          onClose();
        },
      },
      {
        id: 'superpower-cloudrun-autopsy',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live Cloud Run Crash & Cold-Start Autopsy Debugger',
        subtitle: 'Diagnose OOMKilled, $PORT timeouts, 403 IAM & 503 crashes, diff revisions, probe live URL latency & scan entire 72h Cloud Run fleet',
        keywords: 'cloud run autopsy crash oom cold start revision diff probe latency fleet radar rollback 503',
        badge: 'RUN AUTOPSY',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Zap,
        run: () => {
          onSelectTab('CLOUD_RUN', 'CRASH_AUTOPSY');
          onClose();
        },
      },
      {
        id: 'superpower-quota-guardian',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live Quota & Capacity "Will My Deploy Fail?" Pre-Flight Guardian',
        subtitle: 'Predict QUOTA_EXCEEDED before deploy, find multi-region best-fit capacity today, filter live quota hotspots & export CI quota gate .sh',
        keywords: 'quota preflight guardian capacity vcpu gpu ssd region best fit quota exceeded finops ci gate',
        badge: 'QUOTA GUARD',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Cpu,
        run: () => {
          onSelectTab('FINOPS', 'QUOTA_GUARDIAN');
          onClose();
        },
      },
      {
        id: 'superpower-gke-pod-autopsy',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live GKE "Why Is My Pod Pending / CrashLoopBackOff?" Autopsy',
        subtitle: 'Diagnose ImagePullBackOff, OOMKilled (137), CrashLoopBackOff, Unschedulable pods & Workload Identity 403s with IAM & Quota handoffs',
        keywords: 'gke pod autopsy crashloopbackoff pending oomkilled imagepullbackoff workload identity kubernetes kubectl',
        badge: 'GKE AUTOPSY',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Cpu,
        run: () => {
          onSelectTab('GKE_STUDIO', 'POD_AUTOPSY');
          onClose();
        },
      },
      {
        id: 'superpower-cloud-build-autopsy',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live Cloud Build & Artifact Registry Failure Autopsy',
        subtitle: 'Diagnose failed Cloud Build steps, Artifact Registry 403/push failures, Secret Manager denials, Kaniko/Docker errors & private pool timeouts',
        keywords: 'cloud build artifact registry autopsy ci cd failure docker kaniko 403 secret manager private pool timeout',
        badge: 'BUILD AUTOPSY',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Hammer,
        run: () => {
          onSelectTab('CLOUD_BUILD_AUTOPSY');
          onClose();
        },
      },
      {
        id: 'superpower-sql-lock-doctor',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live Cloud SQL & Spanner Lock Doctor',
        subtitle: 'Diagnose Cloud SQL, Spanner & AlloyDB lock contention, deadlocks, CPU/memory/disk saturation, connection exhaustion & replication lag with gcloud/Terraform fixes',
        keywords: 'cloud sql spanner alloydb lock doctor deadlock slow query cpu memory connections replication lag postgres mysql',
        badge: 'SQL DOCTOR',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Database,
        run: () => {
          onSelectTab('SQL_LOCK_DOCTOR');
          onClose();
        },
      },
      {
        id: 'superpower-pubsub-dlq-workbench',
        category: 'GCP Engineer Superpowers',
        title: 'Open Live Pub/Sub & Eventarc DLQ Workbench',
        subtitle: 'Inspect Pub/Sub backlogs, Eventarc trigger health, push 403/5xx failures, poison messages with non-destructive DLQ peek & replay/seek CLI commands',
        keywords: 'pubsub eventarc dlq dead letter queue backlog poison message push 403 peek replay seek',
        badge: 'PUBSUB DLQ',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Inbox,
        run: () => {
          onSelectTab('PUBSUB_DLQ_WORKBENCH');
          onClose();
        },
      },
      {
        id: 'm4-org-finops-policy-rollup',
        category: 'Governance, FinOps & Incidents',
        title: 'Open Org FinOps & Policy Rollup (/org-governance)',
        subtitle: 'Inspect live Org Policy v2 inheritance, Cloud Resource Manager ancestry guardrails & multi-project BigQuery Billing Export rollups',
        keywords: 'org governance policy v2 ancestry constraints bigquery billing export rollup finops multi-project cud sud',
        badge: 'ORG GOVERNANCE',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Building2,
        run: () => {
          onSelectTab('ORG_GOVERNANCE');
          onClose();
        },
      },
      {
        id: 'l2-ci-cd-pr-gate-bot',
        category: 'Governance, FinOps & Incidents',
        title: 'Open CI/CD PR Gate & Headless Bot (/ci-gate)',
        subtitle: 'Run headless HCSEC-2026-64 Terraform Zero-Trust & Quota Pre-Flight PR gates, preview PR Markdown comments & export GitHub Actions / Cloud Build YAML',
        keywords: 'ci cd pr gate headless bot github actions cloud build yaml hcsec-2026-64 terraform zero trust quota preflight slack block kit',
        badge: 'CI PR GATE',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Bot,
        run: () => {
          onSelectTab('CI_PR_GATE');
          onClose();
        },
      },
      {
        id: 'l3-terraform-drift-control-plane',
        category: 'Governance, FinOps & Incidents',
        title: 'Open Live Terraform State & Click-Ops Drift Control Plane (/terraform/drift)',
        subtitle: 'Discover GCS .tfstate & .tflock locks, diff live GCP estate against Terraform state, detect Click-Ops drift & export reconciliation .tf import blocks',
        keywords: 'terraform drift control plane tfstate tflock click-ops shadow resources orphaned state gcs remote state import block reconciliation',
        badge: 'TF DRIFT',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: GitCompare,
        run: () => {
          onSelectTab('TF_DRIFT_CONTROL');
          onClose();
        },
      },
      {
        id: 'l1-team-rbac-approvals',
        category: 'Governance, FinOps & Incidents',
        title: 'Open Team RBAC, Cloud Run IAP & 2-Person Approvals (/team-rbac)',
        subtitle: 'Inspect live Cloud Run IAP operator identity, RBAC role capabilities (ADMIN / OPERATOR / VIEWER) & enforce 2-person approval queue for production mutations',
        keywords: 'team rbac cloud run iap 2-person approvals two person governance approval queue admin operator viewer break-glass',
        badge: 'TEAM RBAC',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: ShieldCheck,
        run: () => {
          onSelectTab('TEAM_RBAC');
          onClose();
        },
      },
      {
        id: 'm4-open-incident-case-drawer',
        category: 'Governance, FinOps & Incidents',
        title: 'Open Incident Investigation Case Drawer',
        subtitle: 'Review pinned incident timelines, root-cause notes & export GDE-redacted shareable incident snapshots (Markdown / JSON)',
        keywords: 'incident case drawer timeline evidence pin gde redacted snapshot postmortem sev-1 sev-2',
        badge: 'INCIDENTS',
        badgeColor: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/30',
        icon: ClipboardList,
        run: () => {
          onClose();
          window.dispatchEvent(new CustomEvent('cloudpulse:open-incident-drawer'));
        },
      },
      ...(liveResources || []).map((lr) => ({
        id: `live-res-${lr.id}`,
        category: `Live GCP ${lr.type}`,
        title: `${lr.name} (${lr.region})`,
        subtitle: lr.subtitle,
        keywords: `${lr.name} ${lr.type} ${lr.region} ${lr.subtitle} live resource`,
        badge: lr.type.toUpperCase(),
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Database,
        run: () => {
          onSelectTab(lr.targetTab || 'BIGQUERY_STUDIO');
          onClose();
        },
      })),
      {
        id: 'open-managed-spark-studio',
        category: 'Data, Lakehouse & Managed Spark',
        title: 'Open Managed Service for Apache Spark & Dataproc Serverless Studio',
        subtitle: 'Submit $0/hr Idle Serverless Spark 3.5 Batches, generate ManagedSparkSession (Spark Connect) .ipynb notebooks on BigLake Iceberg, inspect sparkApplications Stages/SQL & GCS driver logs, and audit 7 Spark IAM roles',
        keywords: 'managed spark apache spark dataproc serverless pyspark spark connect managedsparksession notebook ipynb biglake iceberg broadcast join toPandas oom rca sparkapplications driveroutput',
        badge: 'MANAGED SPARK 3.5',
        badgeColor: 'text-orange-700 dark:text-orange-300 bg-orange-500/15 border-orange-500/30',
        icon: Zap,
        run: () => {
          onSelectTab('MANAGED_SPARK_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-startup-10x-mentor-studio',
        category: 'Startup 10X (Google for Startups Mentor)',
        title: 'Open Dedicated Startup 10X Menu — Google for Startups Scale & Bottleneck Radar',
        subtitle: 'Expose & fix Cloud Run Cold-Start & Legacy VPC Connector lags, Cloud SQL 200-instance Connection Storms, Launch-Day HTTP 429 Quota Walls, $2k–$350k Credit Vampires, SOC2 Deal-Blockers & GenAI -80% Context Caching',
        keywords: 'startup 10x google for startups mentor cold start vpc connector cloud sql connection storm quota wall 429 credit runway vampires soc2 context cache',
        badge: 'STARTUP 10X MENU',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('STARTUP_10X');
          onClose();
        }
      },
      {
        id: 'open-appengine-exterminator-neutralizer',
        category: '2026 Innovation Lab (Star)',
        title: 'Open App Engine Service Exterminator, default $0.00/mo Neutralizer & 1-Click Cloud Run Migrator',
        subtitle: 'Delete non-default App Engine services via REST v1 (missing from GCP Console UI), neutralize the non-deletable default service to $0.00/mo, or migrate to Cloud Run',
        keywords: 'app engine delete service default neutralize 0/mo user_disabled zombie versions appspot migrate cloud run exterminator',
        badge: 'APP ENGINE FIX',
        badgeColor: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/30',
        icon: PowerOff,
        run: () => {
          onSelectTab('CLOUD_RUN');
          onClose();
        }
      },
      {
        id: 'open-cloudrun-direct-iap-zero-lb',
        category: '2026 Innovation Lab (Star)',
        title: 'Open App Engine-Style 1-Click Direct Cloud Run IAP Control Plane ($0.00/mo · Zero Load Balancer)',
        subtitle: 'Enable Google Sign-In on any Cloud Run .run.app URL without an $18.25/mo Load Balancer + custom OAuth 2.0 Client binder for standalone @gmail.com projects',
        keywords: 'cloud run iap identity aware proxy google sign in zero load balancer 0/mo oauth client id secret iapenabled app engine',
        badge: 'CLOUD RUN IAP ($0/MO)',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Key,
        run: () => {
          onSelectTab('CLOUD_RUN');
          onClose();
        }
      },
      {
        id: 'open-10-persona-enterprise-board',
        category: '2026 Innovation Lab (Star)',
        title: 'Open 10-Persona Enterprise Architecture Board & Contextual Studio Helpers (01 Architect -> 10 K8s/IDP)',
        subtitle: 'All 10 Engineering Personas: (01) Cloud Architect, (02) Cloud Engineer, (03) Data Engineer, (04) Network Engineer, (05) DevSecOps, (06) AI/MLOps, (07) SRE Commander, (08) DBRE, (09) FinOps & GreenOps, (10) K8s & IDP Platform',
        keywords: '10 persona 5 persona architect cloud engineer data engineer network engineer devsecops ai mlops sre commander dbre database reliability finops greenops kubernetes idp platform contextual helper blackout spof terraform lineage dlq packet trace oidc model armor slo freeze pitr',
        badge: '10-PERSONA BOARD',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: ShieldCheck,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'FIVE_PERSONA_COUNCIL');
          onClose();
        }
      },
      {
        id: 'open-gcloud-595-frontier',
        category: '2026 Innovation Lab (Star)',
        title: 'Open [GA/BETA/ALPHA] Google Cloud SDK 596.0.1 CLI Lab (Agent Identity GA, AI Semantic Gov, Model Armor Residency, GKE Target Node & Dataplex)',
        subtitle: 'Interactive SDK 596.0.1 CLI Workbench (Waves 1–8) across Agent Identity GA, AI Semantic Governance, Model Armor Data Residency, GKE --target-node-version, BigLake Iceberg Views, Filestore Volume Pools, Dataplex migration & bq 2.1.43 hardening',
        keywords: 'gcloud 596 596.0.1 596.0.0 595 595.0.0 594 592 591 ga alpha beta agent identity semantic governance model armor residency gke target node version filestore volume pools dataplex data catalog bigtable memory layers firestore mongodb workload manager',
        badge: 'GCLOUD 596.0.1',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Cpu,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'GCLOUD_ALPHA_BETA');
          onClose();
        }
      },
      {
        id: 'open-horizon-2027-studio',
        category: '2027 Horizon Studio (Star)',
        title: 'Open 2027 Horizon Studio (Autonomous Intent Autopilot, Deprecation Radar, Carbon-Zero Arbiter & Agentic Zero-Trust)',
        subtitle: 'Live Gemini 4 intent-to-plan DAG, 2027 platform cutoff gauge, live CFE% carbon placement matrix & Agent Identity GA Zero-Trust Mesh',
        keywords: '2027 horizon autopilot intent deprecation radar carbon cfe sovereign agentic zero trust model armor future cloud',
        badge: '2027 HORIZON',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Sparkles,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'HORIZON_SUITE');
          onClose();
        }
      },
      {
        id: 'open-wave16-dr-gameday',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Multi-Region DR GameDay & RTO/RPO Blackout Prover',
        subtitle: 'Evaluate single-region SPOFs across live assets, seal Ed25519 + SHA-256 GameDay Audit Receipts, and provision a US Multi-Region DR Vault',
        keywords: 'wave 16 dr disaster recovery gameday blackout outage rto rpo spof multi region failover vault',
        badge: 'DR GAMEDAY',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Globe,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'WAVE16_ENTERPRISE_MOONSHOT');
          onClose();
        }
      },
      {
        id: 'open-wave15-dyson-moonshot',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Anomaly SQL & TLS 1.3 X.509 Lab — BigQuery Z-Score/Vector SQL & Live Socket Cert Inspector',
        subtitle: 'Live BigQuery Standard SQL Z-Score, IQR & Cosine Vector CTE Engine + Real TCP/TLS 1.3 X.509 Certificate Chain, SANs & Expiry Inspector',
        keywords: 'wave 15 bigquery vector cosine similarity zscore anomaly sql tls 1.3 x509 certificate cipher san expiration socket',
        badge: 'ANOMALY & X.509',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'WAVE15_DYSON_MOONSHOT');
          onClose();
        }
      },
      {
        id: 'open-wave14-quantum-doctor',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Hybrid Post-Quantum Secrets Vault — X25519 + SHAKE256 + AES-256-GCM Secret Manager',
        subtitle: 'Seal, fetch, decrypt, and 1-bit tamper-test X25519 ECDH + SHAKE256 Lattice KDF + AES-256-GCM + Ed25519 envelopes in GCP Secret Manager',
        keywords: 'wave 14 post quantum pqc x25519 shake256 hkdf aes-256-gcm ed25519 secret manager envelope vault tamper proof',
        badge: 'PQC VAULT',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Key,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'WAVE14_QUANTUM_DOCTOR');
          onClose();
        }
      },
      {
        id: 'open-wave13-starlink-neuralink',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Global Edge & Prompt-to-DAG Studio — 10-Region Control-Plane Probe & NL-to-DAG Compiler',
        subtitle: '10-Region Live DNS/TLS 1.3 Control-Plane Probe + US/EU BigQuery Geo-Standby Streamer, and Natural-Language Prompt-to-4-Node GCP DAG Compiler',
        keywords: 'wave 13 global edge multi region tls 1.3 latency probe geo standby natural language schema dag compiler terraform',
        badge: 'EDGE & DAG',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Globe,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'WAVE13_STARLINK_NEURALINK');
          onClose();
        }
      },
      {
        id: 'open-wave12-roadster',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Autonomous Drift & Migration Deck — Closed-Loop Drift Reconciler & 5-Mode Cross-Project Migrator',
        subtitle: 'Closed-Loop Cloud Drift Reconciler (SHA-256 Receipts) and 5-Mode Cross-Project Resource Migrator (BQ/GCS/Secrets/Cloud Run/VPC Firewalls)',
        keywords: 'wave 12 autopilot drift reconciler self healing merkle sha256 cross project teleporter migrator copy bigquery bucket secret firewall',
        badge: 'DRIFT & TELEPORT',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'WAVE12_ROADSTER');
          onClose();
        }
      },
      {
        id: 'open-wave11-moonshot',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Release & Multi-Project Studio — Cloud Deploy Canary Pipelines, Firestore NoSQL & Quota Optimizer',
        subtitle: 'Live clouddeploy.googleapis.com, firestore.googleapis.com, Active Assist Recommender, Multi-Project Matrix & Executive HTML Report',
        keywords: 'wave 11 cloud deploy canary pipeline firestore nosql document recommender quota multi project compare dossier',
        badge: 'DEPLOY & QUOTAS',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'WAVE11_MOONSHOT');
          onClose();
        }
      },
      {
        id: 'open-wave10-frontier',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Spanner Graph ($65/mo 100-PU), Serverless Spark 2.2, Workflows & Model Armor',
        subtitle: 'ISO GQL Graph queries, scale-to-$0 Spark over BigLake Iceberg, Saga Workflows & AI Prompt Firewall',
        keywords: 'spanner graph gql spark serverless dataproc workflows saga model armor vertex ai wave 10',
        badge: '2026 FRONTIER',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('WAVE10_FRONTIER');
          onClose();
        }
      },
      {
        id: 'open-aws-azure-parity',
        category: '2026 Innovation Lab (Star)',
        title: 'Open AWS & Azure Parity Super-Studio (Resource Groups, Spend Fuse, IAM Simulator, SAS URLs & 1-Screen LB)',
        subtitle: 'Azure-style Resource Groups + 1-Click Teardown, Hard-Spend Stop-Loss Fuse, AWS IAM Policy Simulator, Presigned URLs & Global LB Wizard',
        keywords: 'aws azure resource group tagger hard spend fuse stop loss budget iam policy simulator switch role presigned url sas s3 load balancer waf',
        badge: 'AWS/AZURE PARITY',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('AWS_AZURE_PARITY');
          onClose();
        }
      },
      {
        id: 'open-biglake-iceberg',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Dedicated BigLake & Apache Iceberg Open Lakehouse Studio',
        subtitle: 'Manage BigLake Metastore REST Catalogs, 1-Click CLOUD_RESOURCE Connections, Iceberg Compaction Doctor & Cross-Cloud Omni',
        keywords: 'biglake bigquery iceberg parquet lakehouse open table governance compaction omni s3 azure',
        badge: 'BIGLAKE 2026',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('BIGLAKE_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-data-engineer-studio',
        category: '2026 Innovation Lab (Star)',
        title: 'Open 2026 Data Engineering Studio (Medallion ELT, Dataform/dbt SQLX & Dataplex 591.0.0)',
        subtitle: '1-Canvas Bronze→Silver→Gold Pipeline Builder, Auto-Clean QUALIFY Dedup, Dataplex Profiling/Products & -$348/mo Serverless DAGs',
        keywords: 'data engineer medallion bronze silver gold dataform dbt sqlx dataplex profile qualitycomposer airflow dag skew slot 591.0.0',
        badge: 'DATA ENGINEER',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('DATA_ENGINEER_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-sa-key-killswitch',
        category: '2026 Innovation Lab (Star)',
        title: 'Open Service Account .json Key & OAuth Token Kill-Switch Vault (Sovereign IAM)',
        subtitle: 'Create, download, disable, or emergency-revoke stolen SA .json keys & active tokens with Owner self-protection',
        keywords: 'iam service account key json token revoke kill switch stolen credential sovereign owner',
        badge: 'IAM KILL-SWITCH',
        badgeColor: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/30',
        icon: Key,
        run: () => {
          onSelectTab('SOVEREIGN_STUDIO');
          onClose();
        }
      },
      {
        id: 'sleep-project',
        category: 'FinOps & Sleep Mode',
        title: 'Park Project for the Night (Hibernate All Running VMs & Warm Cloud Run)',
        subtitle: `Stops ${runningVms.length} running VM(s) & scales warm Cloud Run instances to 0 min-instances`,
        keywords: 'sleep hibernate park night stop all vms save money finops pause',
        badge: '1-TAP FINOPS',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Moon,
        run: () => runDirectHibernate('SLEEP')
      },
      {
        id: 'wake-project',
        category: 'FinOps & Sleep Mode',
        title: 'Wake Up Hibernated Project (Restore Stopped VMs & Warm Cloud Run)',
        subtitle: 'Starts previously parked VMs and restores Cloud Run min-instances',
        keywords: 'wake resume morning start all vms unpark restore',
        badge: '1-TAP WAKE',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Sun,
        run: () => runDirectHibernate('WAKE')
      },
      {
        id: 'open-topology',
        category: '2026 Revolutionary Suite',
        title: 'Open Interactive Cloud Topology & Blast-Radius Graph',
        subtitle: 'Visualize Public Internet 0.0.0.0/0 exposure → VPC → Compute/Cloud Run → Storage',
        keywords: 'topology graph map network architecture blast radius visual diagram',
        badge: '2026 LAB',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Network,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'TOPOLOGY');
          onClose();
        }
      },
      {
        id: 'open-terraform',
        category: '2026 Revolutionary Suite',
        title: 'Export Live Project to Terraform (main.tf) & gcloud Blueprint',
        subtitle: 'Reverse-engineer your live VMs, Cloud Run, VPCs, and Buckets into IaC code',
        keywords: 'terraform iac export main.tf clone script blueprint code',
        badge: 'REVERSE IaC',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: FileCode,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'TERRAFORM');
          onClose();
        }
      },
      {
        id: 'open-finops-radar',
        category: '2026 Revolutionary Suite',
        title: 'Open Night-Mode Compute Scheduler & Residual Floor Breakdown',
        subtitle: 'Automate Cloud Scheduler cron hibernation + Compute Instance Schedules and inspect $/hr & $/mo breakdown',
        keywords: 'burn rate cost price radar billing hourly monthly night cron scheduler sleep',
        badge: 'NIGHT CRON',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: DollarSign,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'FINOPS_SLEEP');
          onClose();
        }
      },
      {
        id: 'open-benchmark-xray',
        category: 'Wave 2 Engineer Wishlist',
        title: 'Run Live Cold-Start & P95 Latency Stress Benchmark + HTTP Header X-Ray',
        subtitle: 'Fire concurrent HTTP bursts against Cloud Run or VM URLs and inspect headers/trace',
        keywords: 'benchmark latency load test stress cold start p95 p99 xray headers curl',
        badge: 'STRESS & X-RAY',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Zap,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'BENCHMARK');
          onClose();
        }
      },
      {
        id: 'open-zombie-hunter',
        category: 'FinOps & Sleep Mode',
        title: 'Run FinOps Zombie Resource Reaper — Unattached Disk, Static IP & Idle VM Cleaner',
        subtitle: 'Detect unattached Persistent Disks, unused Static External IPs ($7.30/mo), and idle VMs in FinOps Studio',
        keywords: 'zombie hunter reaper idle orphan disk unused static ip clean waste save money',
        badge: 'ZOMBIE REAPER',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: ShieldAlert,
        run: () => {
          onSelectTab('ZOMBIE_HUNTER');
          onClose();
        }
      },
      {
        id: 'open-teleport-diff-carbon',
        category: 'Wave 2 Engineer Wishlist',
        title: '40-Region Carbon CFE% & GPU SKU Matrix — GreenOps & Regional Pricing Gatekeeper',
        subtitle: 'Compare Carbon-Free Energy CFE%, tier pricing, and NVIDIA L4/H100/A100 GPU availability across 40 regions',
        keywords: 'teleport clone region migrate carbon green cfe gpu l4 h100 a100 pricing',
        badge: 'CARBON & GPU',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Globe,
        run: () => {
          onSelectTab('INNOVATION_LAB', 'TELEPORT_DIFF');
          onClose();
        }
      },
      {
        id: 'create-cloudrun',
        category: 'Provisioning & Deploy',
        title: 'Deploy New Cloud Run Gen2 Service (Serverless / L4 or Blackwell GPU)',
        subtitle: 'Launch container with Request-based ($0 idle) or Instance-based billing & GPU',
        keywords: 'deploy cloud run container serverless gpu l4 rtx 6000 create service',
        badge: 'PROVISION',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Rocket,
        run: () => {
          onClose();
          onOpenCreateModal('CLOUD_RUN');
        }
      },
      {
        id: 'create-gke',
        category: 'Provisioning & Deploy',
        title: 'Create New GKE Cluster (Autopilot Serverless K8s or Standard Spot GPU Pool)',
        subtitle: 'Provision GKE cluster with SEC/GDPR/HIPAA compliance locks, Workload Identity & Binary Auth',
        keywords: 'create gke kubernetes cluster autopilot standard gpu l4 a100 spot k8s',
        badge: 'PROVISION K8S',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Cpu,
        run: () => {
          onClose();
          onOpenCreateModal('GKE_CLUSTER');
        }
      },
      {
        id: 'create-vm',
        category: 'Provisioning & Deploy',
        title: 'Create New Compute Engine VM (13 Regions, Spot VM, C3/C4/Arm64/GPU)',
        subtitle: 'Provision VM with pre-deploy live cost calculator, startup script & SSH',
        keywords: 'create vm compute engine instance spot linux ubuntu gpu arm64',
        badge: 'PROVISION',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Server,
        run: () => {
          onClose();
          onOpenCreateModal('VM');
        }
      },
      {
        id: 'create-vpc',
        category: 'Provisioning & Deploy',
        title: 'Create New VPC Network or Ingress Firewall Rule',
        subtitle: 'Provision custom/auto-mode VPC network or TCP/UDP/ICMP firewall rule',
        keywords: 'create vpc network firewall rule subnet bgp mtu',
        badge: 'NETWORK',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Network,
        run: () => {
          onClose();
          onOpenCreateModal('VPC_NETWORK');
        }
      },
      {
        id: 'create-cloud-sql',
        category: 'Provisioning & Deploy',
        title: 'Create Cloud SQL (MySQL 8.4 / Postgres 16) or Google Cloud AlloyDB Cluster',
        subtitle: 'Choose MySQL or PostgreSQL, and for PostgreSQL fork between Classic Cloud SQL vs. AlloyDB with SEC/GDPR/HIPAA locks',
        keywords: 'create cloud sql mysql postgres postgresql alloydb database vector scann pgvector',
        badge: 'PROVISION DB',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onClose();
          onOpenCreateModal('CLOUD_SQL');
        }
      },
      {
        id: 'create-bucket',
        category: 'Provisioning & Deploy',
        title: 'Create Cloud Storage Bucket or BigQuery Lakehouse Dataset',
        subtitle: 'Provision multi-region GCS bucket or BigQuery analytics dataset',
        keywords: 'create bucket storage gcs bigquery dataset',
        badge: 'DATA',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Database,
        run: () => {
          onClose();
          onOpenCreateModal('BUCKET');
        }
      },
      {
        id: 'open-gke-studio',
        category: 'Compute & Containers Studios',
        title: 'Open Dedicated GKE Studio (Autopilot, Spot GPUs & K8s Workloads)',
        subtitle: '1-Click GKE Autopilot / Spot GPU Cluster Provisioner, K8s YAML Composer & kubeconfig Fleet Manager',
        keywords: 'gke studio kubernetes cluster autopilot spot gpu k8s yaml kubeconfig',
        badge: 'GKE STUDIO',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Cpu,
        run: () => {
          onSelectTab('GKE_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-cloud-build-studio',
        category: 'Compute & Containers Studios',
        title: 'Open Cloud Build & GitHub Source-to-Container Studio',
        subtitle: 'Clone any GitHub repo, build via Buildpacks or Dockerfile, push to Artifact Registry & auto-deploy to Cloud Run or GKE',
        keywords: 'cloud build github repo dockerfile buildpacks container ci cd artifact registry deploy',
        badge: 'CLOUD BUILD CI/CD',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('WAVE9_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-cloudrun-gke-migrator',
        category: 'Compute & Containers Studios',
        title: 'Convert Cloud Run to GKE Kubernetes + Tune Direct VPC & Storage Volumes',
        subtitle: '6-Resource K8s Transpiler (Deployment, HPA v2, PDB, NetworkPolicy, Workload Identity), Direct VPC Egress & GCS/RAM/NFS Volume Mounts',
        keywords: 'cloud run to kubernetes gke convert migrate yaml direct vpc egress storage volume gcs fuse ramdisk nfs',
        badge: 'CLOUD RUN 2026',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Globe,
        run: () => {
          onSelectTab('CLOUD_RUN');
          onClose();
        }
      },
      {
        id: 'open-functions-eventarc-studio',
        category: 'Compute & Containers Studios',
        title: 'Open Cloud Functions (v1 & v2) & Demystified Eventarc Trigger Studio',
        subtitle: 'Plain-English Eventarc trigger wizard, 4-stage visual pipeline X-Ray, 1-Tap Eventarc IAM Auto-Doctor & v1→v2 concurrency upgrader (-78% cost)',
        keywords: 'cloud functions eventarc trigger v1 v2 gen2 gcs pubsub bigquery cron iam doctor serverless',
        badge: 'FUNCTIONS & EVENTARC',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Zap,
        run: () => {
          onSelectTab('FUNCTIONS_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-bigquery-studio',
        category: 'Data Lakehouse & Sovereign SRE Studios',
        title: 'Open BigQuery 2026 Lakehouse & Compliance Studio',
        subtitle: 'Physical compressed billing (-54%), SQL Dry-Run Cost Estimator & 168h Point-in-Time Recovery',
        keywords: 'bigquery sql dataset table physical billing dry run point in time recovery',
        badge: 'BIGQUERY',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('BIGQUERY_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-alloydb-studio',
        category: 'Data Lakehouse & Sovereign SRE Studios',
        title: 'Open Dedicated AlloyDB Mastery, Express, Zero Lock-in & SCaNN AI Studio',
        subtitle: 'AlloyDB Express (PG 18) Provisioner & In-Place Enterprise Upgrade, pglogical Migration & Stock PG DR Exit, AlloyDB Omni, SCaNN Vector RAG & Beyond Aurora AI Agents',
        keywords: 'alloydb express pg18 scann pgvector pglogical omni docker aurora columnar agents rag postgres',
        badge: 'ALLOYDB STUDIO',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/35',
        icon: Database,
        run: () => {
          onSelectTab('ALLOYDB_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-cloud-sql-studio',
        category: 'Data Lakehouse & Sovereign SRE Studios',
        title: 'Open Dedicated Cloud SQL (MySQL & PostgreSQL) & AlloyDB Studio',
        subtitle: 'Classic Cloud SQL vs. AlloyDB Architecture Fork, AI Vector (alloydb_scann / pgvector / MySQL VECTOR) Surgeon & IAM Auth Proxy v2 Vault',
        keywords: 'cloud sql mysql postgres postgresql alloydb database vector scann pgvector proxy',
        badge: 'CLOUD SQL & ALLOYDB',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('CLOUD_SQL_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-sql-sbom-studio',
        category: 'Data Lakehouse & Sovereign SRE Studios',
        title: 'Open Artifact Registry SLSA-3 Supply-Chain & OCI SBOM Studio',
        subtitle: 'Audit container digests, sweep untagged orphan layers, and enforce immutable tag compliance locks',
        keywords: 'artifact registry sbom slsa container digest docker immutable tags',
        badge: 'ARTIFACT SBOM',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Database,
        run: () => {
          onSelectTab('WAVE9_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-sovereign-studio',
        category: 'Data Lakehouse & Sovereign SRE Studios',
        title: 'Open Sovereign Cloud Time-Machine, IAM Surgeon & Drift Radar',
        subtitle: '24h JIT CEL IAM conditions, SHA-256 Merkle drift detection & Sovereign Secret Manager',
        keywords: 'sovereign iam surgeon jit condition drift merkle time machine secret manager kms',
        badge: 'WAVE 7',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Key,
        run: () => {
          onSelectTab('SOVEREIGN_STUDIO');
          onClose();
        }
      },
      {
        id: 'open-sre-war-room',
        category: 'Data Lakehouse & Sovereign SRE Studios',
        title: 'Open Autonomous SRE Incident War-Room & VPC-SC Perimeter Studio',
        subtitle: 'LogRCA root-cause clusters, 14.4x SLO Burn Radar, VPC-SC Exfiltration Shield & Pub/Sub DLQ',
        keywords: 'sre war room incident slo burn rate vpc-sc exfiltration pubsub dlq postmortem',
        badge: 'WAVE 8',
        badgeColor: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/30',
        icon: ShieldAlert,
        run: () => {
          onSelectTab('SRE_WAR_ROOM');
          onClose();
        }
      },
      {
        id: 'open-shell-logs',
        category: 'AI & Developer Tools',
        title: 'Open Mobile Cloud Shell & Real-Time Log Streamer',
        subtitle: 'Execute live gcloud / bq CLI commands and inspect Cloud Logging entries',
        keywords: 'shell terminal cli logs gcloud bq bash',
        badge: 'CLOUD SHELL',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Terminal,
        run: () => {
          onSelectTab('LOGS_SHELL');
          onClose();
        }
      },
      {
        id: 'open-gemini-sre',
        category: 'AI & Developer Tools',
        title: 'Ask Gemini SRE Copilot (Diagnose Latency, Costs & Architecture)',
        subtitle: 'AI SRE assistant with full context of your live VMs, Buckets, and APIs',
        keywords: 'gemini ai copilot sre assistant ask help',
        badge: 'AI SRE',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Sparkles,
        run: () => {
          onClose();
          if (onOpenCopilot) onOpenCopilot();
        }
      },
      {
        id: 'open-mcp-servers-hub',
        category: 'AI & Developer Tools',
        title: 'Open 2026 Google Cloud Official Remote MCP Servers Hub (48 Endpoints · 505 Tools)',
        subtitle: 'Live JSON-RPC 2.0 initialize + tools/list + tools/call workbench, Schema Form Builder, Gemini 4 ReAct SSE & OpenAPI 3.1 SDK Codegen',
        keywords: 'mcp model context protocol servers json-rpc tools list call gemini claude cursor bigquery gke run',
        badge: '48 MCP SERVERS',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Cpu,
        run: () => {
          onSelectTab('MCP_HUB');
          onClose();
        }
      },
      {
        id: 'open-mcp-swagger-sdk-codegen',
        category: 'AI & Developer Tools',
        title: 'Open MCP Swagger / OpenAPI 3.1 Studio, Typed SDK Codegen (TS/Py/Go) & CI Contract Suite',
        subtitle: 'Compile live tools/list into OpenAPI 3.1.0, Postman v2.1, typed TS/Python/Go client SDKs & live CI/CD contract tests',
        keywords: 'mcp swagger openapi 3.1 postman sdk codegen typescript python go ci contract test github actions',
        badge: 'OPENAPI + SDK',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Cpu,
        run: () => {
          const detail = { sectionId: 'mcp-swagger-openapi-studio' };
          window.__cloudpulsePendingMcpDeepLink = detail;
          onSelectTab('MCP_HUB');
          setTimeout(() => window.dispatchEvent(new CustomEvent('cloudpulse:mcp-deep-link', { detail })), 120);
          onClose();
        }
      },
      {
        id: 'open-mcp-gemini-react-sse',
        category: 'AI & Developer Tools',
        title: 'Open Gemini 4 Autonomous ReAct MCP Architect (Live SSE + Multi-Run .md Dossier)',
        subtitle: 'Multi-turn dynamic tools/list -> tools/call ReAct loop with 2/3-turn depth selector, SSE flight-card & combined Markdown dossier export',
        keywords: 'mcp gemini 4 react loop sse streaming autonomous agent markdown dossier export',
        badge: 'REACT + SSE',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Cpu,
        run: () => {
          const detail = { sectionId: 'mcp-demo-gemini' };
          window.__cloudpulsePendingMcpDeepLink = detail;
          onSelectTab('MCP_HUB');
          setTimeout(() => window.dispatchEvent(new CustomEvent('cloudpulse:mcp-deep-link', { detail })), 120);
          onClose();
        }
      },
      {
        id: 'open-mcp-benchmark-matrix',
        category: 'AI & Developer Tools',
        title: 'Open Live MCP Latency & Tool-Safety Benchmark Matrix (ECharts)',
        subtitle: 'Benchmark live ping + initialize + tools/list latencies and Read-Only vs Destructive safety ratios across GCP MCP servers',
        keywords: 'mcp benchmark latency ping echarts safety ratio tools list',
        badge: 'ECHARTS BENCH',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Cpu,
        run: () => {
          const detail = { sectionId: 'mcp-benchmark-matrix' };
          window.__cloudpulsePendingMcpDeepLink = detail;
          onSelectTab('MCP_HUB');
          setTimeout(() => window.dispatchEvent(new CustomEvent('cloudpulse:mcp-deep-link', { detail })), 120);
          onClose();
        }
      },
      {
        id: 'open-mcp-wire-audit-timeline',
        category: 'AI & Developer Tools',
        title: 'Open Live MCP Wire Audit Timeline & 1-Click Replay Ledger',
        subtitle: 'Inspect every live initialize, tools/list, ping, tools/call & 409 Safety-Gate hit with full raw wire JSON and 1-click replay',
        keywords: 'mcp wire audit timeline ledger replay json-rpc safety gate telemetry',
        badge: 'WIRE AUDIT',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Cpu,
        run: () => {
          const detail = { sectionId: 'mcp-wire-audit-timeline' };
          window.__cloudpulsePendingMcpDeepLink = detail;
          onSelectTab('MCP_HUB');
          setTimeout(() => window.dispatchEvent(new CustomEvent('cloudpulse:mcp-deep-link', { detail })), 120);
          onClose();
        }
      },
      {
        id: 'open-mcp-custom-https-probe',
        category: 'AI & Developer Tools',
        title: 'Connect & Probe Custom HTTPS MCP Server URL (Cloud Run / Streamable HTTP)',
        subtitle: 'Run live initialize + ping + tools/list against any custom HTTPS MCP endpoint with GCP OAuth2, Bearer, or Public auth',
        keywords: 'mcp custom url cloud run probe streamable http external server',
        badge: 'CUSTOM MCP',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Cpu,
        run: () => {
          const detail = { sectionId: 'mcp-demo-workbench', openCustomUrl: true };
          window.__cloudpulsePendingMcpDeepLink = detail;
          onSelectTab('MCP_HUB');
          setTimeout(() => window.dispatchEvent(new CustomEvent('cloudpulse:mcp-deep-link', { detail })), 120);
          onClose();
        }
      },
      {
        id: 'open-cloudrun-time-machine',
        category: '2026 SRE & Developer Velocity',
        title: 'Open Cloud Run Revision Time-Machine, Crash-Loop Autopsy & 1-Click Rollback',
        subtitle: 'Diagnose OOMKilled (Exit 137), PORT mismatch & broken Secret refs, diff revisions side-by-side & shift 100% traffic in 1 click',
        keywords: 'cloud run revision time machine rollback crash loop autopsy exit 137 oomkilled port diff traffic pin',
        badge: 'TIME-MACHINE',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Rocket,
        run: () => {
          onSelectTab('CLOUD_RUN');
          onClose();
        }
      },
      {
        id: 'open-cloudrun-dead-artifacts-hunter',
        category: '2026 SRE & Developer Velocity',
        title: 'Search & Purge Dead Containers (Artifact Registry) & Build Artifacts (Cloud Storage)',
        subtitle: 'Cross-reference live Cloud Run services against Artifact Registry images & _cloudbuild / run-sources-* buckets to sweep dead containers & tarballs',
        keywords: 'cloud run dead container artifact registry orphan digest cloud storage build staging tarball sweep purge',
        badge: 'ARTIFACT HUNTER',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Database,
        run: () => {
          onSelectTab('CLOUD_RUN');
          onClose();
        }
      },
      {
        id: 'open-local-iap-tunnel-bridge',
        category: '2026 SRE & Developer Velocity',
        title: 'Open 127.0.0.1 Zero-Public-IP Developer Port-Forward & IAP Tunnel Manager',
        subtitle: 'Bind private VMs, Cloud SQL / AlloyDB & IAM-locked Cloud Run to localhost without paying $7.30/mo for public IPv4',
        keywords: '127.0.0.1 localhost tunnel iap port forward private vm cloud sql alloydb proxy zero public ip',
        badge: '127.0.0.1 TUNNEL',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Network,
        run: () => {
          onSelectTab('VM_SSH');
          onClose();
        }
      },
      {
        id: 'open-recycle-bin-30d',
        category: '2026 SRE & Developer Velocity',
        title: 'Open 30-Day Cloud Recycle Bin (Deleted Resources & Disabled GCP APIs)',
        subtitle: 'Windows-style Recycle Bin for GCP: Inspect deleted resources & disabled APIs over 30 days with honest Native Data Recovery vs. Empty Resource Shell Re-Creation badges',
        keywords: 'recycle bin trash deleted resources disabled apis undelete restore 30 days soft delete bigquery time travel cloudaudit',
        badge: '30-DAY RECYCLE BIN',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: ShieldCheck,
        run: () => {
          onSelectTab('RECYCLE_BIN');
          onClose();
        }
      },
      {
        id: 'open-audit-who-changed-what',
        category: '2026 SRE & Developer Velocity',
        title: 'Open Live Cloud Audit "Who-Changed-What" Activity Timeline & Change Inspector',
        subtitle: 'Chronological feed of IAM, Cloud Run, Secret Manager, VM & Firewall mutations with principal email, caller IP & payload diff',
        keywords: 'audit timeline who changed what cloudaudit activity log principal email ip mutation history',
        badge: 'AUDIT TIMELINE',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Terminal,
        run: () => {
          onSelectTab('LOGS_SHELL');
          onClose();
        }
      },
      {
        id: 'open-quota-429-radar',
        category: 'Emergency & Governance',
        title: 'Open Live GCP API Quota Saturation & HTTP 429 Outage Early-Warning Radar',
        subtitle: 'Inspect regional CPU, GPU (L4/A100/H100), Static IP, Cloud Run & Vertex AI RPM quota saturation + 1-click quota increase CLI',
        keywords: 'quota saturation radar http 429 rate limit exhausted gpu cpu static ip vertex ai increase',
        badge: '429 QUOTA RADAR',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: ShieldAlert,
        run: () => {
          onClose();
          onOpenCreateModal('API');
        }
      },
      {
        id: 'manage-apis',
        category: 'Emergency & Governance',
        title: 'Open Emergency Mobile API Kill-Switch & Service Manager',
        subtitle: 'Enable or immediately disable Google Cloud APIs (Compute, Vertex AI, Run)',
        keywords: 'api enable disable kill switch services',
        badge: 'API OPS',
        badgeColor: 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30',
        icon: Key,
        run: () => {
          onClose();
          onOpenCreateModal('API');
        }
      },
      {
        id: 'open-chrono-logs-nlp',
        category: '2026 SRE & Developer Velocity',
        title: 'Open 2026 Neural Chrono-Log & LQL Tutorial Studio (3-Layer NLP-to-LQL + Drain3 + Trace Waterfall)',
        subtitle: 'Compile plain English into LQL at $0.00 (Porter Stemmer + NER + BM25), learn official LQL syntax, and cut $0.50/GiB log noise',
        keywords: 'logs logging chrono lql query language tutorial natural language nlp error 500 latency trace waterfall drain3 sink exclusion',
        badge: 'NLP + LQL',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Terminal,
        run: () => {
          onSelectTab('LOGS_SHELL');
          onClose();
        }
      },
      {
        id: 'open-mobile-cloud-shell',
        category: '2026 SRE & Developer Velocity',
        title: 'Open Hybrid Mobile Cloud Shell (Direct REST Bridge + Native gcloud / bq / gsutil / kubectl CLI)',
        subtitle: 'Run sub-500ms Direct REST fleet queries and real native CLI commands with command history and read-only guardrails',
        keywords: 'shell terminal cli bash gcloud bq gsutil kubectl command inspect audit timeline who changed what',
        badge: 'HYBRID SHELL',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Terminal,
        run: () => {
          onSelectTab('LOGS_SHELL');
          onClose();
        }
      },
      {
        id: 'open-always-free-auditor',
        category: 'FinOps & Sleep Mode',
        title: 'Open Google Cloud "Always Free" Tier Auditor & $0.00/Mo Micro-Charge Killer',
        subtitle: 'Audit 15 GCP services against monthly Free Tier limits and eliminate stealth Artifact Registry, Logging, and Secret Manager micro-charges',
        keywords: 'free tier always free $0 micro charge killer billing credit bonus quota e2-micro',
        badge: '$0 FREE TIER',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: DollarSign,
        run: () => {
          onSelectTab('BILLING_APIS');
          onClose();
        }
      },
      {
        id: 'toggle-gde-tutorial-mode',
        category: '2026 SRE & Developer Velocity',
        title: 'Toggle GDE Streamer & Video Tutorial Privacy Shield (Alt+G)',
        subtitle: 'Masks personal emails, Cloud Billing Account IDs, GCP project numbers & public IPv4s across all 20 tabs for safe screen sharing',
        keywords: 'gde mode streamer tutorial privacy shield hide email billing account id screen share video recording mask pii',
        badge: 'GDE SHIELD',
        badgeColor: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/30',
        icon: Sparkles,
        run: () => {
          onClose();
          if (onToggleGdeMode) onToggleGdeMode();
        }
      },
      {
        id: 'emergency-killswitch',
        category: 'Emergency & Governance',
        title: 'Open Emergency Project Billing Kill-Switch (Unlink Billing Account)',
        subtitle: 'Nuclear option to immediately freeze all project spending if keys are leaked',
        keywords: 'emergency billing kill switch unlink stop spending hacked leak quota 429',
        badge: 'NUCLEAR',
        badgeColor: 'text-red-700 dark:text-red-300 bg-red-500/15 border-red-500/30',
        icon: PowerOff,
        run: () => {
          onClose();
          if (onOpenKillSwitch) onOpenKillSwitch();
        }
      }
    ];

    // Add dynamic live VM quick actions
    runningVms.forEach((vm) => {
      baseActions.push({
        id: `vm-ssh-${vm.name}`,
        category: 'Live Compute Engine Fleet',
        title: `Open Web SSH & Fleet Manager for VM "${vm.name}"`,
        subtitle: `${vm.machineType} • ${vm.zone} • External IP: ${vm.externalIp}`,
        keywords: `vm ssh ${vm.name} ${vm.zone} ${vm.machineType} stop suspend compute instance`,
        badge: 'RUNNING VM',
        badgeColor: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
        icon: Terminal,
        run: () => {
          onSelectTab('VM_SSH');
          onClose();
        }
      });
    });

    stoppedVms.forEach((vm) => {
      baseActions.push({
        id: `vm-start-${vm.name}`,
        category: 'Live Compute Engine Fleet',
        title: `Manage / Boot Stopped VM "${vm.name}"`,
        subtitle: `${vm.machineType} • ${vm.zone} • Status: ${vm.rawStatus}`,
        keywords: `vm start boot ${vm.name} ${vm.zone} stopped compute instance`,
        badge: vm.rawStatus,
        badgeColor: 'text-zinc-700 dark:text-slate-300 bg-zinc-100 dark:bg-slate-800 border-zinc-300 dark:border-slate-700',
        icon: Server,
        run: () => {
          onSelectTab('VM_SSH');
          onClose();
        }
      });
    });

    crServices.forEach((svc) => {
      const minInst = svc.minInstances ?? svc.minScale ?? 0;
      const maxInst = svc.maxInstances ?? svc.maxScale ?? 10;
      const gpuTag = svc.gpuType ? ` • GPU: ${svc.gpuType}` : '';
      baseActions.push({
        id: `cr-manage-${svc.name}`,
        category: 'Live Cloud Run Services',
        title: `Configure Cloud Run Service "${svc.name}" (${svc.region})`,
        subtitle: `Scale ${minInst}-${maxInst} • ${svc.cpu || '1'} vCPU • ${svc.memory || '512Mi'}${gpuTag}`,
        keywords: `cloud run service ${svc.name} ${svc.region} scale gpu container serverless`,
        badge: svc.gpuType ? 'GPU RUN' : 'CLOUD RUN',
        badgeColor: 'text-blue-700 dark:text-blue-300 bg-blue-500/15 border-blue-500/30',
        icon: Globe,
        run: () => {
          onSelectTab('CLOUD_RUN');
          onClose();
        }
      });
    });

    if (!query.trim()) return baseActions;

    // Computational NLP Porter Stemmer + Conversational Stop-Word Filter + BM25 Ranker ($0.00 Local)
    const STOP_WORDS = new Set([
      'a', 'an', 'the', 'to', 'for', 'in', 'on', 'of', 'with', 'my', 'me',
      'please', 'can', 'you', 'how', 'do', 'i', 'want', 'show', 'open', 'go',
      'take', 'check', 'view', 'let', 'us', 'is', 'are', 'and', 'or', 'at', 'by', 'from'
    ]);
    const stemWord = (w) =>
      w
        .replace(/ies$/, 'y')
        .replace(/(ing|ed|es|s)$/, '')
        .replace(/ation$/, 'ate');

    const rawTokens = query
      .toLowerCase()
      .replace(/[^a-z0-9$._-]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const meaningfulTokens = rawTokens.filter((t) => !STOP_WORDS.has(t));
    const activeTokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
    const stemmedTokens = activeTokens.map(stemWord);

    const scored = baseActions
      .map((item) => {
        const titleLower = item.title.toLowerCase();
        const kwLower = (item.keywords || '').toLowerCase();
        const subLower = (item.subtitle || '').toLowerCase();
        const catLower = (item.category || '').toLowerCase();
        const fullHay = `${titleLower} ${kwLower} ${subLower} ${catLower}`;

        let score = 0;
        let matchedCount = 0;

        activeTokens.forEach((tok, i) => {
          const stem = stemmedTokens[i];
          let tokenMatched = false;
          if (titleLower.includes(tok) || (stem.length >= 3 && titleLower.includes(stem))) {
            score += 12;
            tokenMatched = true;
          }
          if (kwLower.includes(tok) || (stem.length >= 3 && kwLower.includes(stem))) {
            score += 9;
            tokenMatched = true;
          }
          if (subLower.includes(tok) || (stem.length >= 3 && subLower.includes(stem))) {
            score += 5;
            tokenMatched = true;
          }
          if (catLower.includes(tok) || (stem.length >= 3 && catLower.includes(stem))) {
            score += 3;
            tokenMatched = true;
          }
          if (tokenMatched) matchedCount += 1;
        });

        // Phrase proximity bonus
        if (fullHay.includes(query.toLowerCase().trim())) {
          score += 20;
        }

        const coverage = matchedCount / activeTokens.length;
        return { item, score, coverage, matchedCount };
      })
      .filter((entry) => entry.matchedCount > 0 && (entry.coverage >= 0.5 || entry.score >= 12))
      .sort((a, b) => b.coverage - a.coverage || b.score - a.score);

    return scored.map((entry) => ({
      ...entry.item,
      nlpMatchPct: Math.min(99, Math.round(entry.coverage * 75 + Math.min(24, entry.score))),
    }));
  }, [query, vms, overview, projectId, liveResources]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (actions.length ? (prev - 1 + actions.length) % actions.length : 0));
      } else if (e.key === 'Enter' && actions[selectedIndex]) {
        e.preventDefault();
        actions[selectedIndex].run();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, actions, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[140] flex items-start justify-center pt-12 sm:pt-20 px-3 bg-black/65 backdrop-blur-md cp-studio-enter"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white dark:bg-[#10141d] border border-zinc-200 dark:border-[#262e42] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Search & Voice Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-200 dark:border-[#1e2433] bg-zinc-50/80 dark:bg-[#0c0f16]">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder='Search studios, resources, or run ops... e.g. "park night", "terraform", "deploy gpu", "mcp"'
            className="w-full bg-transparent border-none shadow-none text-sm text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-[#647087] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedIndex(0);
              }}
              title="Clear search query"
              className="p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleVoiceInput}
            title="Voice-to-Cloud Natural Language Input"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
              isListening
                ? 'bg-red-500/20 border-red-500/50 text-red-700 dark:text-red-300 animate-pulse'
                : 'bg-white dark:bg-[#151a25] hover:bg-zinc-100 dark:hover:bg-[#1e2636] border-zinc-200 dark:border-[#262e42] text-zinc-700 dark:text-zinc-300'
            }`}
          >
            {isListening ? (
              <MicOff className="w-3.5 h-3.5 text-red-500" />
            ) : (
              <Mic className="w-3.5 h-3.5 text-blue-500" />
            )}
            <span className="hidden sm:inline">{isListening ? 'Listening...' : 'Voice Ops'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#151a25] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Natural Language Prompt Chips */}
        <div
          data-action-toolbar="true"
          className="px-4 py-2 bg-zinc-100/60 dark:bg-[#090b10] border-b border-zinc-200 dark:border-[#1e2433] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-[#647087] shrink-0 mr-0.5">
              Quick Prompts:
            </span>
            {[
              { label: 'Log FinOps', q: 'logging finops' },
              { label: 'Idle Zombies', q: 'zombie' },
              { label: 'BQ Lineage', q: 'lineage' },
              { label: 'IAM + PAM', q: 'iam pam' },
              { label: 'Park for night', q: 'park night' },
              { label: 'Export Terraform', q: 'terraform' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  setQuery(chip.q);
                  setSelectedIndex(0);
                }}
                className="px-2 py-0.5 rounded bg-white dark:bg-[#151a25] hover:bg-zinc-50 dark:hover:bg-[#1e2636] border border-zinc-200 dark:border-[#262e42] text-[11px] font-medium text-zinc-700 dark:text-zinc-300 whitespace-nowrap transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>
          <span className="hidden sm:inline text-[10px] text-zinc-400 dark:text-[#647087] shrink-0 tabular-nums">
            {liveSearchLoading ? 'Indexing live GCP…' : `${liveResources.length} live · `}{actions.length} actions
          </span>
        </div>

        {/* Fallback Bottom-Right Toast if rendered standalone */}
        {toastMsg && !onShowToast && (
          <div
            className={`fixed bottom-8 right-5 z-[150] max-w-md p-3.5 rounded-lg border text-xs flex items-center justify-between gap-3 shadow-2xl backdrop-blur-md ${
              toastMsg.type === 'error'
                ? 'bg-[#0c0f16]/95 border-red-500/60 text-red-200'
                : 'bg-[#0c0f16]/95 border-emerald-500/60 text-emerald-200'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              {toastMsg.text}
            </span>
            <button
              type="button"
              onClick={() => setRawToastMsg(null)}
              className="p-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Action Results List */}
        <div
          data-action-toolbar="true"
          className="max-h-[58vh] overflow-y-auto p-2 space-y-1"
        >
          {actions.length === 0 ? (
            <div className="py-10 text-center text-zinc-500 dark:text-[#8b95a5] text-xs">
              No matching cloud action found for &ldquo;{query}&rdquo;. Try &ldquo;sleep&rdquo;, &ldquo;terraform&rdquo;, &ldquo;topology&rdquo;, or &ldquo;gpu&rdquo;.
            </div>
          ) : (
            actions.map((action, idx) => {
              const Icon = action.icon;
              const isSelected = idx === selectedIndex;
              const isBusy =
                (executingId === 'hibernate-SLEEP' && action.id === 'sleep-project') ||
                (executingId === 'hibernate-WAKE' && action.id === 'wake-project');

              return (
                <button
                  key={action.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => action.run()}
                  className={`w-full text-left px-3 py-2.5 rounded-md flex items-center justify-between gap-3 border-l-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-l-amber-500 bg-amber-500/12 dark:bg-amber-500/14 border border-amber-500/35'
                      : 'border-l-transparent hover:bg-zinc-100 dark:hover:bg-[#151a25] border border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`p-2 rounded-lg border shrink-0 mt-0.5 ${action.badgeColor}`}>
                      {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">{action.title}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[11px] border ${action.badgeColor}`}>
                          {action.badge}
                        </span>
                        {action.nlpMatchPct && (
                          <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                            NLP {action.nlpMatchPct}%
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 dark:text-[#8b95a5] truncate mt-0.5">{action.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isSelected && <kbd className="cp-kbd">↵</kbd>}
                    <ArrowRight
                      className={`w-4 h-4 transition-transform ${
                        isSelected
                          ? 'text-amber-500 translate-x-0.5'
                          : 'text-zinc-400 dark:text-[#647087]'
                      }`}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-zinc-50 dark:bg-[#0c0f16] border-t border-zinc-200 dark:border-[#1e2433] flex items-center justify-between text-[11px] text-zinc-500 dark:text-[#8b95a5]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="cp-kbd">↑↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="cp-kbd">↵</kbd>
              <span>Execute</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="cp-kbd">ESC</kbd>
              <span>Close</span>
            </span>
          </div>
          <span className="text-[10.5px] text-blue-600 dark:text-blue-400 font-semibold">
            Project: {projectId || 'None'}
          </span>
        </div>
      </div>
    </div>
  );
}
