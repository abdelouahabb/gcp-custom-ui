import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import axios from 'axios';
import {
  DollarSign,
  Share2,
  FileCode2,
  Download,
  ShieldAlert,
  ShieldCheck,
  Moon,
  Sun,
  Zap,
  Globe,
  Lock,
  Server,
  Rocket,
  HardDrive,
  Database,
  Network,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  PlusCircle,
  AlertTriangle,
  Sparkles,
  Leaf,
  Terminal,
} from 'lucide-react';
import EngineerWishlistWave2 from './EngineerWishlistWave2';
import AutonomousCloudBrain from './AutonomousCloudBrain';
import EngineerMoonshotsWave3 from './EngineerMoonshotsWave3';
import GcloudAlphaBetaStudio from './GcloudAlphaBetaStudio';
import Wave11MoonshotStudio from './Wave11MoonshotStudio';
import Wave12RoadsterFlightDeckStudio from './Wave12RoadsterFlightDeckStudio';
import Wave13StarlinkNeuralinkStudio from './Wave13StarlinkNeuralinkStudio';
import Wave14QuantumTimeTravelDoctorStudio from './Wave14QuantumTimeTravelDoctorStudio';
import Wave15DysonSupplyLoggingTlsStudio from './Wave15DysonSupplyLoggingTlsStudio';
import Wave16EnterpriseMoonshotStudio from './Wave16EnterpriseMoonshotStudio';
import FivePersonaCommandCenter from './FivePersonaCommandCenter';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import { useTimezone } from '../context/TimezoneContext';
import { calculateLiveBurnRate } from '../utils/burnRate';

export { calculateLiveBurnRate };

const Horizon2027Studio = lazy(() => import('./Horizon2027Studio'));
const LiveEstateArchitectureCanvas = lazy(() => import('./LiveEstateArchitectureCanvas'));

export default function Revolutionary2026Suite({
  projectId,
  overview,
  initialSubTab = 'WAVE11_MOONSHOT',
  subTabNonce = 0,
  onSubTabChange,
  onRefreshOverview,
  onOpenProvision,
  onDeleteResource,
  onSelectStudioTab,
  onOpenBigQuerySql,
  onOpenTimeMachine,
  onOpenHealthAndDrift,
  onSelectProject,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const { activeTimeZone, utcOffsetLabel } = useTimezone();
  const terraformSectionRef = useRef(null);
  const topologySectionRef = useRef(null);
  const VALID_LAB_SUBTABS = new Set([
    'HORIZON_SUITE',
    'LIVE_CANVAS',
    'WAVE11_MOONSHOT',
    'WAVE12_ROADSTER',
    'WAVE13_STARLINK_NEURALINK',
    'WAVE14_QUANTUM_DOCTOR',
    'WAVE15_DYSON_MOONSHOT',
    'WAVE16_ENTERPRISE_MOONSHOT',
    'FIVE_PERSONA_COUNCIL',
    'GCLOUD_ALPHA_BETA',
    'FINOPS_SLEEP',
    'TELEPORT_DIFF',
    'X2',
    'X3',
    'TOPOLOGY',
    'BENCHMARK',
    'DREAM_BRAIN',
    'TERRAFORM',
  ]);
  const normalizeSubTabId = (id) => {
    if (!id) return 'WAVE11_MOONSHOT';
    if (id === 'HORIZON_SUITE' || id === 'LIVE_CANVAS') return id;
    if (id === 'REVERSE_TERRAFORM') return 'TERRAFORM';
    if (id === 'ZOMBIE_HUNTER' || id === 'ZOMBIES') return 'FINOPS_SLEEP';
    if (id === 'X5') return 'WAVE13_STARLINK_NEURALINK';
    if (id === 'MOONSHOT_X1_DLP' || id === 'X1' || id === 'X4') return 'X3';
    if (id === 'QUANTUM_NEXUS') return 'TOPOLOGY';
    if (
      id === 'APPHUB_GDC' ||
      id === 'APP_TOPOLOGY' ||
      id === 'DESIGN_CENTER'
    ) {
      return 'TOPOLOGY';
    }
    if (String(id).startsWith('FIVE_PERSONA_')) return id;
    if (VALID_LAB_SUBTABS.has(id)) return id;
    return 'WAVE11_MOONSHOT';
  };
  const [subTab, setSubTab] = useState(
    normalizeSubTabId(initialSubTab) || 'WAVE11_MOONSHOT'
  );
  const [liveSdkVersion, setLiveSdkVersion] = useState('Latest SDK');

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get('/api/gcloud-lab/release-notes', { signal: controller.signal })
      .then((res) => {
        const ver = res.data?.sdkVersion || res.data?.coreVersion;
        if (ver) setLiveSdkVersion(ver);
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, []);
  const [innovationTrack, setInnovationTrack] = useState(() => {
    const n = normalizeSubTabId(initialSubTab);
    if (n === 'HORIZON_SUITE') return 'HORIZON';
    if (n === 'LIVE_CANVAS') return 'CANVAS';
    return 'MOONSHOTS';
  });
  const [labCategory, setLabCategory] = useState(() => {
    const norm = normalizeSubTabId(initialSubTab);
    if (norm === 'TERRAFORM') return 'AI_IAC';
    if (norm === 'FINOPS_SLEEP') return 'FINOPS';
    return 'ALL';
  });
  const applyNormalizedSubTab = useCallback(
    (rawId) => {
      if (rawId === 'SECURITY' || rawId === 'MODEL_ARMOR_FINOPS') {
        if (onSelectStudioTab) {
          onSelectStudioTab('CLOUD_SOC');
          return;
        }
      }
      if (rawId === 'MOONSHOT_X1_DLP' || rawId === 'X1') {
        if (onSelectStudioTab) {
          onSelectStudioTab('CLOUD_STORAGE', 'DLP_XRAY');
          return;
        }
      }
      if (rawId === 'X4') {
        if (onSelectStudioTab) {
          onSelectStudioTab('CLOUD_STORAGE', 'RANSOMWARE_AIRGAP');
          return;
        }
      }
      if (rawId === 'ZOMBIE_HUNTER' || rawId === 'ZOMBIES') {
        if (onSelectStudioTab) {
          onSelectStudioTab('ZOMBIE_HUNTER');
          return;
        }
      }
      const normalized = normalizeSubTabId(rawId);
      setSubTab(normalized);
      setInnovationTrack(
        normalized === 'HORIZON_SUITE'
          ? 'HORIZON'
          : normalized === 'LIVE_CANVAS'
            ? 'CANVAS'
            : 'MOONSHOTS'
      );
      if (normalized === 'TERRAFORM') {
        setLabCategory('AI_IAC');
        setTimeout(() => {
          terraformSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      } else if (normalized === 'FINOPS_SLEEP') {
        setLabCategory('FINOPS');
      } else if (normalized === 'TOPOLOGY') {
        setLabCategory('ALL');
        setTimeout(() => {
          topologySectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      } else {
        setLabCategory('ALL');
      }
    },
    [onSelectStudioTab]
  );

  useEffect(() => {
    if (initialSubTab) {
      applyNormalizedSubTab(initialSubTab);
    }
  }, [initialSubTab, subTabNonce, applyNormalizedSubTab]);

  useEffect(() => {
    const handleInnovationSubTab = (evt) => {
      const targetSubTab = evt?.detail?.subTab;
      if (targetSubTab) {
        applyNormalizedSubTab(targetSubTab);
        onSubTabChange?.(targetSubTab);
      }
    };
    window.addEventListener(
      'cloudpulse:innovation-subtab',
      handleInnovationSubTab
    );
    return () =>
      window.removeEventListener(
        'cloudpulse:innovation-subtab',
        handleInnovationSubTab
      );
  }, [applyNormalizedSubTab, onSubTabChange]);
  const [vms, setVms] = useState(() =>
    (overview?.resources || []).filter((r) => r.type === 'Compute Engine VM')
  );
  const [auditData, setAuditData] = useState(null);
  const [sreBridgeData, setSreBridgeData] = useState(null);
  const [socBridgeData, setSocBridgeData] = useState(null);
  const [hibernateBusy, setHibernateBusy] = useState(false);
  const [copiedType, setCopiedType] = useState(null);
  const [iacFormat, setIacFormat] = useState('TERRAFORM');

  const [extraIacInventory, setExtraIacInventory] = useState({
    secrets: [],
    sqlInstances: [],
    gkeClusters: [],
    arRepos: [],
  });

  const fetchExtraData = useCallback(async () => {
    if (!projectId) return;
    try {
      const [vmRes, secRes, secretsRes, sqlRes, gkeRes, arRes, sreRes, socRes] = await Promise.all([
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/vms`)
          .catch(() => ({ data: { vms: [] } })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/security-audit`)
          .catch(() => ({ data: null })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/sovereign/secrets-kms`)
          .catch(() => ({ data: { secrets: [] } })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/wave9/cloud-sql`)
          .catch(() => ({ data: { instances: [] } })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/wave9/gke-vertex`)
          .catch(() => ({ data: { clusters: [] } })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/wave9/supply-chain`)
          .catch(() => ({ data: { repositories: [] } })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/wave8/war-room`)
          .catch(() => ({ data: null })),
        axios
          .get(`/api/project/${encodeURIComponent(projectId)}/soc/overview`)
          .catch(() => ({ data: null })),
      ]);
      const fetchedVms = vmRes.data?.vms || [];
      const overviewVms = (overview?.resources || []).filter(
        (r) => r.type === 'Compute Engine VM'
      );
      setVms(fetchedVms.length > 0 ? fetchedVms : overviewVms);
      setAuditData(secRes.data);
      setSreBridgeData(sreRes.data);
      setSocBridgeData(socRes.data);
      setExtraIacInventory({
        secrets: secretsRes.data?.secrets || [],
        sqlInstances: sqlRes.data?.instances || [],
        gkeClusters: gkeRes.data?.clusters || [],
        arRepos: arRes.data?.repositories || [],
      });
    } catch {
      // ignore transient telemetry notice
    }
  }, [projectId, overview]);

  useEffect(() => {
    fetchExtraData();
  }, [fetchExtraData, overview]);

  const burn = useMemo(
    () => calculateLiveBurnRate(overview, vms),
    [overview, vms]
  );

  const handleHibernateToggle = async (mode) => {
    if (hibernateBusy) return;
    setHibernateBusy(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/hibernate`,
        { mode }
      );
      if (onShowToast) onShowToast(res.data?.message);
      await fetchExtraData();
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      if (onShowError) {
        onShowError(
          err.response?.data?.error ||
            err.message ||
            'Failed to toggle Night-Mode Hibernate.'
        );
      }
    } finally {
      setHibernateBusy(false);
    }
  };

  // Generate 100% live Reverse-Terraform (main.tf), Terraform 1.5+ Import Blocks (imports.tf) & Reproducible gcloud Script
  const generatedTerraform = useMemo(() => {
    const vpcs = overview?.vpcs || [];
    const firewalls = overview?.firewalls || [];
    const runServices = overview?.cloudRunServices || [];
    const buckets = (overview?.resources || []).filter(
      (r) => r.type === 'Cloud Storage Bucket'
    );
    const datasets = (overview?.resources || []).filter(
      (r) => r.type === 'BigQuery Dataset'
    );
    const gkeClusters =
      extraIacInventory.gkeClusters.length > 0
        ? extraIacInventory.gkeClusters
        : (overview?.resources || []).filter((r) => r.type && r.type.includes('GKE'));
    const sqlInstances = extraIacInventory.sqlInstances || [];
    const secrets = extraIacInventory.secrets || [];
    const arRepos = extraIacInventory.arRepos || [];
    const customServiceAccounts = (auditData?.serviceAccounts || []).filter(
      (sa) =>
        sa.email &&
        sa.email.endsWith(`@${projectId}.iam.gserviceaccount.com`)
    );

    const lines = [
      `# ============================================================================`,
      `# Reverse-Engineered Full-Stack Terraform Blueprint (main.tf)`,
      `# Generated Live by CloudPulse 2026 from GCP Project: ${projectId}`,
      `# Includes: VPCs, Firewalls, VMs, Cloud Run v2, GCS, BigQuery, GKE, Cloud SQL,`,
      `#           Secret Manager, Artifact Registry & Custom IAM Service Accounts`,
      `# Timestamp: ${new Date().toISOString()}`,
      `# ============================================================================`,
      ``,
      `terraform {`,
      `  required_version = ">= 1.5.0"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "~> 6.0"`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `provider "google" {`,
      `  project = "${projectId}"`,
      `  region  = "us-central1"`,
      `}`,
      ``,
    ];

    customServiceAccounts.forEach((sa) => {
      const accountId = sa.email.split('@')[0];
      const tfId = accountId.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_service_account" "${tfId}" {`,
        `  account_id   = "${accountId}"`,
        `  display_name = "${(sa.displayName || accountId).replace(/"/g, '\\"')}"`,
        `}`,
        ``
      );
    });

    vpcs.forEach((v) => {
      const tfId = v.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_compute_network" "${tfId}" {`,
        `  name                    = "${v.name}"`,
        `  auto_create_subnetworks = ${Boolean(v.autoCreateSubnetworks)}`,
        `  routing_mode            = "${v.routingMode || 'REGIONAL'}"`,
        `  mtu                     = ${v.mtu || 1460}`,
        `}`,
        ``
      );
    });

    firewalls.forEach((fw) => {
      const tfId = fw.name.replace(/[^a-zA-Z0-9_]/g, '_');
      const proto = fw.allowed?.[0]?.IPProtocol || 'tcp';
      const ports = fw.allowed?.[0]?.ports || [];
      lines.push(
        `resource "google_compute_firewall" "${tfId}" {`,
        `  name      = "${fw.name}"`,
        `  network   = "${fw.network || 'default'}"`,
        `  direction = "${fw.direction || 'INGRESS'}"`,
        `  priority  = ${fw.priority ?? 1000}`,
        `  allow {`,
        `    protocol = "${proto}"`,
        ...(ports.length > 0
          ? [`    ports    = ${JSON.stringify(ports)}`]
          : []),
        `  }`,
        `  source_ranges = ${JSON.stringify(
          fw.sourceRanges?.length ? fw.sourceRanges : ['0.0.0.0/0']
        )}`,
        `}`,
        ``
      );
    });

    vms.forEach((vm) => {
      const tfId = vm.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_compute_instance" "${tfId}" {`,
        `  name         = "${vm.name}"`,
        `  machine_type = "${vm.machineType}"`,
        `  zone         = "${vm.zone}"`,
        `  boot_disk {`,
        `    initialize_params {`,
        `      size = ${vm.diskSizeGb || 20}`,
        `      type = "${vm.diskType || 'pd-balanced'}"`,
        `    }`,
        `  }`,
        `  network_interface {`,
        `    network = "${vm.network || 'default'}"`,
        ...(vm.externalIp !== 'None' ? [`    access_config {}`] : []),
        `  }`,
        ...(vm.spotInstance
          ? [
              `  scheduling {`,
              `    provisioning_model          = "SPOT"`,
              `    instance_termination_action = "STOP"`,
              `    automatic_restart           = false`,
              `    on_host_maintenance         = "TERMINATE"`,
              `  }`,
            ]
          : []),
        `}`,
        ``
      );
    });

    runServices.forEach((srv) => {
      const tfId = srv.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_cloud_run_v2_service" "${tfId}" {`,
        `  name     = "${srv.name}"`,
        `  location = "${srv.region}"`,
        `  ingress  = "${srv.ingress || 'INGRESS_TRAFFIC_ALL'}"`,
        `  template {`,
        ...(srv.serviceAccount
          ? [`    service_account = "${srv.serviceAccount}"`]
          : []),
        `    execution_environment = "${srv.executionEnvironment || 'EXECUTION_ENVIRONMENT_GEN2'}"`,
        `    scaling {`,
        `      min_instance_count = ${srv.minInstances ?? 0}`,
        `      max_instance_count = ${srv.maxInstances ?? 10}`,
        `    }`,
        ...(Number(srv.gpuCount || 0) > 0
          ? [
              `    node_selector {`,
              `      accelerator = "${srv.gpuType || 'nvidia-l4'}"`,
              `    }`,
              `    gpu_zonal_redundancy_disabled = ${!srv.gpuZonalRedundancy}`,
            ]
          : []),
        `    containers {`,
        `      image = "${srv.containerImage}"`,
        `      resources {`,
        `        cpu_idle          = ${Boolean(srv.cpuIdle)}`,
        `        startup_cpu_boost = ${Boolean(srv.startupCpuBoost)}`,
        `        limits = {`,
        `          cpu    = "${srv.cpu || '1'}"`,
        `          memory = "${srv.memory || '512Mi'}"`,
        ...(Number(srv.gpuCount || 0) > 0
          ? [`          "nvidia.com/gpu" = "${srv.gpuCount}"`]
          : []),
        `        }`,
        `      }`,
        `    }`,
        `  }`,
        `}`,
        ``
      );
    });

    gkeClusters.forEach((c) => {
      const tfId = (c.name || 'gke_cluster').replace(/[^a-zA-Z0-9_]/g, '_');
      const isAutopilot = Boolean(c.autopilot || String(c.mode || '').includes('AUTOPILOT'));
      lines.push(
        `resource "google_container_cluster" "${tfId}" {`,
        `  name             = "${c.name}"`,
        `  location         = "${c.location || c.region || 'us-central1'}"`,
        ...(isAutopilot ? [`  enable_autopilot = true`] : [`  initial_node_count = ${c.currentNodeCount || 1}`]),
        `}`,
        ``
      );
    });

    sqlInstances.forEach((db) => {
      const tfId = (db.name || 'cloud_sql').replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_sql_database_instance" "${tfId}" {`,
        `  name             = "${db.name}"`,
        `  database_version = "${db.databaseVersion || 'POSTGRES_16'}"`,
        `  region           = "${db.region || 'us-central1'}"`,
        `  settings {`,
        `    tier              = "${db.tier || 'db-custom-2-7680'}"`,
        `    availability_type = "${db.availabilityType || 'ZONAL'}"`,
        `  }`,
        `}`,
        ``
      );
    });

    secrets.forEach((sec) => {
      const secId = (sec.name || '').split('/').pop();
      if (!secId) return;
      const tfId = secId.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_secret_manager_secret" "${tfId}" {`,
        `  secret_id = "${secId}"`,
        `  replication {`,
        `    auto {}`,
        `  }`,
        `}`,
        ``
      );
    });

    arRepos.forEach((repo) => {
      const repoId = (repo.name || '').split('/').pop();
      if (!repoId) return;
      const tfId = repoId.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_artifact_registry_repository" "${tfId}" {`,
        `  location      = "${repo.location || 'us-central1'}"`,
        `  repository_id = "${repoId}"`,
        `  format        = "${repo.format || 'DOCKER'}"`,
        `}`,
        ``
      );
    });

    buckets.forEach((b) => {
      const tfId = b.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_storage_bucket" "${tfId}" {`,
        `  name                        = "${b.name}"`,
        `  location                    = "${(b.region || 'US').toUpperCase()}"`,
        `  storage_class               = "${b.storageClass || 'STANDARD'}"`,
        `  uniform_bucket_level_access = true`,
        `}`,
        ``
      );
    });

    datasets.forEach((d) => {
      const cleanDs = d.name.split('.').pop();
      const tfId = cleanDs.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `resource "google_bigquery_dataset" "${tfId}" {`,
        `  dataset_id = "${cleanDs}"`,
        `  location   = "${d.region || 'US'}"`,
        `}`,
        ``
      );
    });

    return lines.join('\n');
  }, [overview, vms, projectId, extraIacInventory, auditData]);

  // Generate Terraform 1.5+ Declarative `import {}` blocks so engineers can adopt live GCP resources without recreating them
  const generatedTerraformImports = useMemo(() => {
    const vpcs = overview?.vpcs || [];
    const firewalls = overview?.firewalls || [];
    const runServices = overview?.cloudRunServices || [];
    const buckets = (overview?.resources || []).filter(
      (r) => r.type === 'Cloud Storage Bucket'
    );
    const datasets = (overview?.resources || []).filter(
      (r) => r.type === 'BigQuery Dataset'
    );
    const secrets = extraIacInventory.secrets || [];
    const arRepos = extraIacInventory.arRepos || [];
    const customServiceAccounts = (auditData?.serviceAccounts || []).filter(
      (sa) =>
        sa.email &&
        sa.email.endsWith(`@${projectId}.iam.gserviceaccount.com`)
    );

    const lines = [
      `# ============================================================================`,
      `# Terraform 1.5+ Declarative State Import Blueprint (imports.tf)`,
      `# Run \`terraform plan -generate-config-out=generated.tf\` or \`terraform apply\``,
      `# to adopt your existing live GCP resources into Terraform state with 0 downtime`,
      `# Project: ${projectId}`,
      `# ============================================================================`,
      ``,
    ];

    customServiceAccounts.forEach((sa) => {
      const accountId = sa.email.split('@')[0];
      const tfId = accountId.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_service_account.${tfId}`,
        `  id = "projects/${projectId}/serviceAccounts/${sa.email}"`,
        `}`,
        ``
      );
    });

    vpcs.forEach((v) => {
      const tfId = v.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_compute_network.${tfId}`,
        `  id = "projects/${projectId}/global/networks/${v.name}"`,
        `}`,
        ``
      );
    });

    firewalls.forEach((fw) => {
      const tfId = fw.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_compute_firewall.${tfId}`,
        `  id = "projects/${projectId}/global/firewalls/${fw.name}"`,
        `}`,
        ``
      );
    });

    vms.forEach((vm) => {
      const tfId = vm.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_compute_instance.${tfId}`,
        `  id = "projects/${projectId}/zones/${vm.zone}/instances/${vm.name}"`,
        `}`,
        ``
      );
    });

    runServices.forEach((srv) => {
      const tfId = srv.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_cloud_run_v2_service.${tfId}`,
        `  id = "projects/${projectId}/locations/${srv.region}/services/${srv.name}"`,
        `}`,
        ``
      );
    });

    secrets.forEach((sec) => {
      const secId = (sec.name || '').split('/').pop();
      if (!secId) return;
      const tfId = secId.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_secret_manager_secret.${tfId}`,
        `  id = "projects/${projectId}/secrets/${secId}"`,
        `}`,
        ``
      );
    });

    arRepos.forEach((repo) => {
      const repoId = (repo.name || '').split('/').pop();
      if (!repoId) return;
      const tfId = repoId.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_artifact_registry_repository.${tfId}`,
        `  id = "projects/${projectId}/locations/${repo.location || 'us-central1'}/repositories/${repoId}"`,
        `}`,
        ``
      );
    });

    buckets.forEach((b) => {
      const tfId = b.name.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_storage_bucket.${tfId}`,
        `  id = "${b.name}"`,
        `}`,
        ``
      );
    });

    datasets.forEach((d) => {
      const cleanDs = d.name.split('.').pop();
      const tfId = cleanDs.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(
        `import {`,
        `  to = google_bigquery_dataset.${tfId}`,
        `  id = "projects/${projectId}/datasets/${cleanDs}"`,
        `}`,
        ``
      );
    });

    return lines.join('\n');
  }, [overview, vms, projectId, extraIacInventory, auditData]);

  const generatedMermaidC4 = useMemo(() => {
    const vpcs = overview?.vpcs || [];
    const firewalls = overview?.firewalls || [];
    const runServices = overview?.cloudRunServices || [];
    const effectiveVms =
      vms.length > 0
        ? vms
        : (overview?.resources || []).filter(
            (r) => r.type === 'Compute Engine VM'
          );
    const buckets = (overview?.resources || []).filter(
      (r) => r.type === 'Cloud Storage Bucket'
    );
    const datasets = (overview?.resources || []).filter(
      (r) => r.type === 'BigQuery Dataset'
    );
    const secrets = extraIacInventory.secrets || [];
    const sqlInstances = extraIacInventory.sqlInstances || [];
    const gkeClusters = extraIacInventory.gkeClusters || [];

    const vmNames = effectiveVms
      .slice(0, 2)
      .map((v) => v.name)
      .join(', ');
    const bucketNames = buckets
      .slice(0, 2)
      .map((b) => b.name)
      .join(', ');
    const datasetNames = datasets
      .slice(0, 2)
      .map((d) => d.name)
      .join(', ');

    const lines = [
      `flowchart TB`,
      `  subgraph Edge["Global Edge, VPC Perimeter & Identity (${projectId})"]`,
      `    Internet["External HTTPS / SSH Clients"]`,
      `    VPC["VPC Networks (${vpcs.length || 1} VPCs · ${firewalls.length} Firewall Rules)"]`,
    ];
    if (secrets.length > 0) {
      lines.push(`    Secrets["Secret Manager Vault (${secrets.length} Secrets)"]`);
    }
    lines.push(`  end`);

    lines.push(`  subgraph Compute["Serverless, Containers & VM Compute Fleet"]`);
    lines.push(
      `    VMs["Compute Engine (${effectiveVms.length} VMs${vmNames ? `: ${vmNames}` : ''})"]`
    );
    if (runServices.length > 0) {
      lines.push(`    CloudRun["Cloud Run v2 (${runServices.length} Services)"]`);
    }
    if (gkeClusters.length > 0) {
      lines.push(`    GKE["GKE Kubernetes (${gkeClusters.length} Clusters)"]`);
    }
    lines.push(`  end`);

    lines.push(`  subgraph Data["Project Storage & Lakehouse (Standalone Serverless Resources)"]`);
    if (buckets.length > 0) {
      lines.push(
        `    GCS["Cloud Storage (${buckets.length} Buckets${bucketNames ? `: ${bucketNames}` : ''})"]`
      );
    }
    if (datasets.length > 0) {
      lines.push(
        `    BQ["BigQuery Lakehouse (${datasets.length} Datasets${datasetNames ? `: ${datasetNames}` : ''})"]`
      );
    }
    if (sqlInstances.length > 0) {
      lines.push(`    SQL["Cloud SQL / AlloyDB (${sqlInstances.length} Instances)"]`);
    }
    lines.push(`  end`);

    // Only emit edges for verified, real infrastructure attachments (no assumed VMs -> GCS/BQ arrows!)
    lines.push(`  Internet -->|${firewalls.length} VPC Firewall Rules| VPC`);
    if (effectiveVms.length > 0) {
      const primaryNet = effectiveVms[0]?.network || vpcs[0]?.name || 'default';
      lines.push(`  VPC -->|Subnetwork nic0 (${primaryNet})| VMs`);

      // Only connect VMs -> GCS or VMs -> BQ if VM metadata/labels explicitly reference a bucket or dataset
      const vmMetaStr = JSON.stringify(
        effectiveVms.map((v) => ({
          labels: v.labels,
          metadataKeys: v.metadataKeys,
        }))
      ).toLowerCase();
      const hasExplicitGcsBinding =
        buckets.length > 0 &&
        buckets.some((b) => b.name && vmMetaStr.includes(b.name.toLowerCase()));
      const hasExplicitBqBinding =
        datasets.length > 0 &&
        datasets.some((d) => {
          const shortDs = (d.name || '').split('.').pop().toLowerCase();
          return shortDs && vmMetaStr.includes(shortDs);
        });

      if (hasExplicitGcsBinding) {
        lines.push(`  VMs -->|Configured Bucket Metadata| GCS`);
      }
      if (hasExplicitBqBinding) {
        lines.push(`  VMs -->|Configured Dataset Metadata| BQ`);
      }
    }

    if (runServices.length > 0) {
      const runEnvStr = JSON.stringify(runServices).toLowerCase();
      if (runEnvStr.includes('vpcaccess') || runEnvStr.includes('networkinterfaces')) {
        lines.push(`  VPC -->|Direct VPC Egress| CloudRun`);
      } else {
        lines.push(`  Internet -->|HTTPS Ingress| CloudRun`);
      }
      if (secrets.length > 0 && runEnvStr.includes('secretkeyref')) {
        lines.push(`  Secrets -->|Mounted Secret Env| CloudRun`);
      }
      if (
        buckets.length > 0 &&
        buckets.some((b) => b.name && runEnvStr.includes(b.name.toLowerCase()))
      ) {
        lines.push(`  CloudRun -->|Bucket Env / Volume Mount| GCS`);
      }
      if (
        datasets.length > 0 &&
        datasets.some((d) => {
          const shortDs = (d.name || '').split('.').pop().toLowerCase();
          return shortDs && runEnvStr.includes(shortDs);
        })
      ) {
        lines.push(`  CloudRun -->|Dataset Env Config| BQ`);
      }
      if (
        sqlInstances.length > 0 &&
        sqlInstances.some((s) => s.name && runEnvStr.includes(s.name.toLowerCase()))
      ) {
        lines.push(`  CloudRun -->|Cloud SQL Auth Proxy| SQL`);
      }
    }

    return lines.join('\n');
  }, [overview, vms, projectId, extraIacInventory]);

  const generatedGcloudScript = useMemo(() => {
    const vpcs = overview?.vpcs || [];
    const firewalls = overview?.firewalls || [];
    const runServices = overview?.cloudRunServices || [];
    const buckets = (overview?.resources || []).filter(
      (r) => r.type === 'Cloud Storage Bucket'
    );
    const datasets = (overview?.resources || []).filter(
      (r) => r.type === 'BigQuery Dataset'
    );
    const secrets = extraIacInventory.secrets || [];
    const arRepos = extraIacInventory.arRepos || [];
    const customServiceAccounts = (auditData?.serviceAccounts || []).filter(
      (sa) =>
        sa.email &&
        sa.email.endsWith(`@${projectId}.iam.gserviceaccount.com`)
    );

    const lines = [
      `#!/usr/bin/env bash`,
      `# ============================================================================`,
      `# Reproducible gcloud Infrastructure Clone Script (deploy-${projectId}.sh)`,
      `# Generated Live from GCP Project: ${projectId}`,
      `# ============================================================================`,
      `set -euo pipefail`,
      `PROJECT_ID="\${1:-${projectId}}"`,
      `echo "Replicating full-stack infrastructure onto project: $PROJECT_ID"`,
      ``,
    ];

    customServiceAccounts.forEach((sa) => {
      const accountId = sa.email.split('@')[0];
      lines.push(
        `gcloud iam service-accounts create ${accountId} --project="$PROJECT_ID" --display-name="${(
          sa.displayName || accountId
        ).replace(/"/g, '\\"')}" || true`
      );
    });

    vpcs
      .filter((v) => v.name !== 'default')
      .forEach((v) => {
        lines.push(
          `gcloud compute networks create ${v.name} --project="$PROJECT_ID" --subnet-mode=${
            v.autoCreateSubnetworks ? 'auto' : 'custom'
          } --bgp-routing-mode=${(v.routingMode || 'regional').toLowerCase()} --mtu=${
            v.mtu || 1460
          }`
        );
      });

    firewalls.forEach((fw) => {
      const proto = fw.allowed?.[0]?.IPProtocol || 'tcp';
      const ports = fw.allowed?.[0]?.ports || [];
      const allowSpec = ports.length ? `${proto}:${ports.join(',')}` : proto;
      lines.push(
        `gcloud compute firewall-rules create ${fw.name} --project="$PROJECT_ID" --network=${
          fw.network || 'default'
        } --allow=${allowSpec} --source-ranges=${(
          fw.sourceRanges || ['0.0.0.0/0']
        ).join(',')}`
      );
    });

    vms.forEach((vm) => {
      lines.push(
        `gcloud compute instances create ${vm.name} --project="$PROJECT_ID" --zone=${
          vm.zone
        } --machine-type=${vm.machineType} --boot-disk-size=${
          vm.diskSizeGb || 20
        }GB --boot-disk-type=${vm.diskType || 'pd-balanced'}${
          vm.spotInstance ? ' --provisioning-model=SPOT' : ''
        }`
      );
    });

    arRepos.forEach((repo) => {
      const repoId = (repo.name || '').split('/').pop();
      if (!repoId) return;
      lines.push(
        `gcloud artifacts repositories create ${repoId} --project="$PROJECT_ID" --location=${
          repo.location || 'us-central1'
        } --repository-format=${(repo.format || 'DOCKER').toLowerCase()} || true`
      );
    });

    secrets.forEach((sec) => {
      const secId = (sec.name || '').split('/').pop();
      if (!secId) return;
      lines.push(
        `gcloud secrets create ${secId} --project="$PROJECT_ID" --replication-policy="automatic" || true`
      );
    });

    runServices.forEach((srv) => {
      const hasGpu = Number(srv.gpuCount || 0) > 0;
      lines.push(
        `gcloud run deploy ${srv.name} --project="$PROJECT_ID" --region=${
          srv.region
        } --image=${srv.containerImage} --cpu=${srv.cpu} --memory=${
          srv.memory
        } --min-instances=${srv.minInstances} --max-instances=${
          srv.maxInstances
        } ${
          srv.cpuIdle
            ? '--billing=request --cpu-throttling'
            : '--billing=instance --no-cpu-throttling'
        }${
          hasGpu
            ? ` --gpu=1 --gpu-type=${srv.gpuType} --no-gpu-zonal-redundancy`
            : ''
        } ${
          srv.allowUnauthenticated
            ? '--allow-unauthenticated'
            : '--no-allow-unauthenticated'
        }`
      );
    });

    buckets.forEach((b) => {
      lines.push(
        `gcloud storage buckets create gs://${b.name} --project="$PROJECT_ID" --location=${(
          b.region || 'US'
        ).toUpperCase()} --uniform-bucket-level-access`
      );
    });

    datasets.forEach((d) => {
      const cleanDs = d.name.split('.').pop();
      lines.push(
        `bq --location=${d.region || 'US'} mk --dataset "$PROJECT_ID:${cleanDs}" || true`
      );
    });

    return lines.join('\n');
  }, [overview, vms, projectId, extraIacInventory, auditData]);

  const vpcs = overview?.vpcs || [];
  const firewalls = overview?.firewalls || [];
  const runServices = overview?.cloudRunServices || [];
  const buckets = (overview?.resources || []).filter(
    (r) => r.type === 'Cloud Storage Bucket'
  );
  const publicFirewalls = firewalls.filter(
    (f) => !f.disabled && (f.sourceRanges || []).includes('0.0.0.0/0')
  );
  const publicRun = runServices.filter((s) => s.allowUnauthenticated);

  return (
    <div className="bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-5 relative overflow-hidden">
      {/* Header & Live Wallet Burn-Rate Ticker */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              Cloud Innovation
            </h3>
            <span className="text-[10px] font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 px-2.5 py-0.5 rounded-full">
              AUTONOMOUS CLOUD &amp; R&amp;D LAB
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Enterprise capabilities beyond the standard Google Cloud Console: 30-Day Billing Anomaly Forecaster &amp; 24/7 Spend Cap, 1-Tap Night-Mode Hibernate ($0), Attack-Surface Topology, BigLake Iceberg, Spanner Graph ($65/mo), Serverless Spark &amp; SA Key Kill-Switch.
          </p>
        </div>

        {/* Live Burn Rate Radar Pill */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 shrink-0">
          <div className="flex items-center gap-2.5 pr-1">
            <div className="w-8 h-8 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4" />
            </div>
            <div className="whitespace-nowrap">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Live Run-Rate Radar
              </div>
              <div className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                ${burn.hourly.toFixed(4)}/hr ·{' '}
                <span className="text-blue-600 dark:text-blue-400">
                  ~${burn.monthly.toFixed(2)}/mo
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              data-feature-id="FINOPS_PARK_COMPUTE"
              disabled={hibernateBusy}
              onClick={() => handleHibernateToggle('SLEEP')}
              title="Stop all running VMs and scale warm Cloud Run instances to 0 (Active compute → $0/hr; Persistent Disks & unused Static External IPs still bill)"
              className="h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Moon className="w-3.5 h-3.5 shrink-0" />
              <span>{hibernateBusy ? 'Parking...' : 'Park Compute'}</span>
            </button>

            <button
              type="button"
              data-feature-id="FINOPS_WAKE_FLEET"
              disabled={hibernateBusy}
              onClick={() => handleHibernateToggle('WAKE')}
              title="Wake parked Compute VMs and restore warm Cloud Run instances"
              className="h-8 px-3 rounded-md bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-300 dark:border-zinc-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sun className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span>Wake Fleet</span>
            </button>
          </div>
        </div>
      </div>

      {/* Unified Cloud Innovation 3-Track Switcher (15 Moonshots + Autonomous Cloud + Live Canvas) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
        <button
          type="button"
          data-feature-id="CLOUD_INNOVATION_TRACK_MOONSHOTS"
          onClick={() => {
            setInnovationTrack('MOONSHOTS');
            const nextSub =
              subTab === 'HORIZON_SUITE' || subTab === 'LIVE_CANVAS'
                ? 'WAVE11_MOONSHOT'
                : subTab;
            setSubTab(nextSub);
            onSubTabChange?.(nextSub);
          }}
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
            innovationTrack === 'MOONSHOTS'
              ? 'border-amber-500 bg-amber-500/10 shadow-xs'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] hover:border-amber-500/40'
          }`}
        >
          <div>
            <div
              className={`text-xs font-extrabold flex items-center gap-1.5 ${
                innovationTrack === 'MOONSHOTS'
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              <Rocket className="w-3.5 h-3.5 text-amber-500" />
              <span>1. SDK {liveSdkVersion} CLI Lab &amp; Moonshots</span>
            </div>
            <div className="text-[10.5px] text-zinc-500 mt-0.5">
              Migration Doctor, 5-Persona Council, PQC Vault, DR GameDay &amp; Load Test
            </div>
          </div>
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 shrink-0">
            15 Studios
          </span>
        </button>

        <button
          type="button"
          data-feature-id="CLOUD_INNOVATION_TRACK_HORIZON"
          onClick={() => {
            setInnovationTrack('HORIZON');
            setSubTab('HORIZON_SUITE');
            onSubTabChange?.('HORIZON_SUITE');
          }}
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
            innovationTrack === 'HORIZON'
              ? 'border-amber-500 bg-amber-500/10 shadow-xs'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] hover:border-amber-500/40'
          }`}
        >
          <div>
            <div
              className={`text-xs font-extrabold flex items-center gap-1.5 ${
                innovationTrack === 'HORIZON'
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>2. Autonomous Cloud &amp; Scientific Lab</span>
            </div>
            <div className="text-[10.5px] text-zinc-500 mt-0.5">
              Intent Autopilot, 2027 Cutoff Radar, Carbon, Agentic Mesh &amp; A/B Lab
            </div>
          </div>
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-zinc-200/80 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 shrink-0">
            5 Pillars
          </span>
        </button>

        <button
          type="button"
          data-feature-id="CLOUD_INNOVATION_TRACK_CANVAS"
          onClick={() => {
            setInnovationTrack('CANVAS');
            setSubTab('LIVE_CANVAS');
            onSubTabChange?.('LIVE_CANVAS');
          }}
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
            innovationTrack === 'CANVAS'
              ? 'border-amber-500 bg-amber-500/10 shadow-xs'
              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] hover:border-amber-500/40'
          }`}
        >
          <div>
            <div
              className={`text-xs font-extrabold flex items-center gap-1.5 ${
                innovationTrack === 'CANVAS'
                  ? 'text-amber-800 dark:text-amber-300'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              <Share2 className="w-3.5 h-3.5 text-amber-500" />
              <span>3. Interactive Live Estate Canvas</span>
            </div>
            <div className="text-[10.5px] text-zinc-500 mt-0.5">
              Click any live GCP node → Real Config, Terraform HCL &amp; Shell Inspect
            </div>
          </div>
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
            9-API Map
          </span>
        </button>
      </div>

      {innovationTrack === 'HORIZON' && (
        <Suspense
          fallback={
            <div className="p-6 text-xs text-zinc-500 animate-pulse">
              Loading Autonomous Cloud, Readiness &amp; Scientific Lab...
            </div>
          }
        >
          <Horizon2027Studio
            projectId={projectId}
            embedded
            onRunInShell={onRunInShell}
            onNavigateTab={onSelectStudioTab}
            onShowToast={onShowToast}
            onShowError={onShowError}
          />
        </Suspense>
      )}

      {innovationTrack === 'CANVAS' && (
        <Suspense
          fallback={
            <div className="p-6 text-xs text-zinc-500 animate-pulse">
              Loading Interactive Live Estate Architecture Canvas...
            </div>
          }
        >
          <LiveEstateArchitectureCanvas
            projectId={projectId}
            onRunInShell={onRunInShell}
            onNavigateTab={onSelectStudioTab}
            onShowToast={onShowToast}
            onShowError={onShowError}
          />
        </Suspense>
      )}

      {/* Category Filter Toolbar + 15-Studio Zero-Duplicate 3x5 Navigation Grid */}
      {innovationTrack === 'MOONSHOTS' && (
      <>
      <div className="space-y-3">
        <div className="px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
              Filter by Lab Domain:
            </span>
            <select
              aria-label="Filter by Lab Domain"
              data-feature-id="INNOVATION_DOMAIN_FILTER_SELECT"
              value={labCategory}
              onChange={(e) => {
                const nextCat = e.target.value;
                setLabCategory(nextCat);
                if (
                  nextCat === 'ALPHA_BETA' &&
                  ![
                    'WAVE11_MOONSHOT',
                    'WAVE12_ROADSTER',
                    'WAVE13_STARLINK_NEURALINK',
                    'WAVE14_QUANTUM_DOCTOR',
                    'WAVE15_DYSON_MOONSHOT',
                    'WAVE16_ENTERPRISE_MOONSHOT',
                    'GCLOUD_ALPHA_BETA',
                  ].includes(subTab) &&
                  !String(subTab || '').startsWith('FIVE_PERSONA_')
                ) {
                  setSubTab('WAVE11_MOONSHOT');
                } else if (
                  nextCat === 'FINOPS' &&
                  !['FINOPS_SLEEP', 'TELEPORT_DIFF', 'X3'].includes(subTab)
                ) {
                  setSubTab('FINOPS_SLEEP');
                } else if (
                  nextCat === 'PERF_TOPOLOGY' &&
                  !['TOPOLOGY', 'BENCHMARK', 'X2'].includes(subTab)
                ) {
                  setSubTab('TOPOLOGY');
                } else if (
                  nextCat === 'AI_IAC' &&
                  !['DREAM_BRAIN', 'TERRAFORM'].includes(subTab)
                ) {
                  setSubTab('DREAM_BRAIN');
                }
              }}
              className="h-8 px-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer"
            >
              <option value="ALL">All Domains (15 Zero-Overlap Studios)</option>
              <option value="ALPHA_BETA">Release Canary, Drift Migration, PQC Vault, DR GameDay, 10-Persona Board &amp; SDK {liveSdkVersion} (8)</option>
              <option value="FINOPS">Night-Mode Scheduler, 40-Region Carbon/GPU Matrix &amp; Egress Tollbooth (3)</option>
              <option value="PERF_TOPOLOGY">4-Layer Exposure Topology &amp; Load/Cold-Start Suite (2)</option>
              <option value="AI_IAC">Pre-Crime Billing Forecaster, Dream Stack &amp; Reverse-Terraform + C4 Mermaid (2)</option>
            </select>
            {labCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => setLabCategory('ALL')}
                className="h-8 px-2.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white hover:bg-zinc-100 dark:bg-zinc-950 dark:hover:bg-zinc-800 text-[10px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
          <span className="text-[11px] text-zinc-500">
            15 Specialized Studios — hover any studio for architecture &amp; live GCP API guide:
          </span>
        </div>

        {/* 15-Studio Zero-Duplicate Sub-Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[
            {
              id: 'WAVE11_MOONSHOT',
              category: 'ALPHA_BETA',
              badge: 'DEPLOY & QUOTAS',
              label:
                'Release & Multi-Project Studio — Cloud Deploy Canary, Firestore NoSQL & Quota Optimizer',
              tip: 'Release & Multi-Project Studio: Live Google Cloud Deploy Canary Pipelines, Cloud Firestore NoSQL Document CRUD, Active Assist Recommender & Regional Quotas, Multi-Project Estate Matrix & 1-Click Cloud Run Self-Hosting',
              icon: Rocket,
            },
            {
              id: 'WAVE12_ROADSTER',
              category: 'ALPHA_BETA',
              badge: 'DRIFT & TELEPORT',
              label:
                'Autonomous Drift & Migration Deck — Closed-Loop Drift Reconciler & 5-Mode Cross-Project Migrator',
              tip: 'Autonomous Drift & Migration Deck: Closed-Loop Cloud Drift Reconciler with SHA-256 state receipts and 5-Mode Cross-Project Resource Migrator (BigQuery + GCS + Secrets + Cloud Run + VPC Firewalls)',
              icon: Rocket,
            },
            {
              id: 'WAVE13_STARLINK_NEURALINK',
              category: 'ALPHA_BETA',
              badge: 'EDGE & DAG',
              label:
                'Global Edge & Prompt-to-DAG Studio — 10-Region Control-Plane Probe & NL-to-DAG Compiler',
              tip: 'Global Edge & Prompt-to-DAG Studio: 10-Region Live DNS/TLS 1.3 Control-Plane Probe + US/EU BigQuery Geo-Standby Streamer, and Natural-Language Prompt-to-4-Node GCP DAG + Terraform Bootstrap Compiler',
              icon: Globe,
            },
            {
              id: 'WAVE14_QUANTUM_DOCTOR',
              category: 'ALPHA_BETA',
              badge: 'PQC VAULT',
              label:
                'Post-Quantum Secrets Vault — Hybrid X25519 + SHAKE256 + AES-256-GCM Secret Manager Vault',
              tip: 'Hybrid Post-Quantum Secrets Vault: Seal, fetch, decrypt, and tamper-test X25519 ECDH + SHAKE256 Lattice KDF + AES-256-GCM + Ed25519 envelopes directly in Google Cloud Secret Manager',
              icon: Lock,
            },
            {
              id: 'WAVE15_DYSON_MOONSHOT',
              category: 'ALPHA_BETA',
              badge: 'ANOMALY & X.509',
              label:
                'Anomaly SQL & TLS 1.3 X.509 Lab — BigQuery Z-Score/Vector SQL & Live Socket Cert Inspector',
              tip: 'Anomaly SQL & TLS 1.3 X.509 Lab: Read-only BigQuery Standard SQL Z-Score, IQR & Cosine Vector CTE Engine, and real TCP/TLS 1.3 X.509 Certificate Chain, SANs & Expiry Socket Inspector',
              icon: Database,
            },
            {
              id: 'WAVE16_ENTERPRISE_MOONSHOT',
              category: 'ALPHA_BETA',
              badge: 'DR GAMEDAY',
              label:
                'Multi-Region DR GameDay Prover — Regional Blackout Simulator, RTO/RPO Prover & US DR Vault',
              tip: 'Multi-Region Disaster Recovery (DR) GameDay Prover: Evaluate single-region SPOFs across live assets, seal Ed25519 + SHA-256 GameDay Audit Receipts, and provision a US Multi-Region DR Vault',
              icon: Globe,
            },
            {
              id: 'FIVE_PERSONA_COUNCIL',
              category: 'ALPHA_BETA',
              badge: '10-PERSONA',
              label:
                '10-Persona War-Room — Enterprise Architecture Review Board (Architect, SRE, FinOps, SecOps)',
              tip: '10-Persona War-Room & Enterprise Architecture Review Board: (01) Cloud Architect, (02) Cloud Engineer, (03) Data Engineer, (04) Network Engineer, (05) DevSecOps Lead, (06) AI/MLOps, (07) SRE Commander, (08) DBRE, (09) FinOps & GreenOps, and (10) K8s Platform Engineer + Live C4 Mermaid Visualizer',
              icon: ShieldCheck,
            },
            {
              id: 'GCLOUD_ALPHA_BETA',
              category: 'ALPHA_BETA',
              badge: `SDK ${liveSdkVersion}`,
              label:
                `[SDK ${liveSdkVersion}] Google Cloud CLI Lab — Agent Identity GA, AI Semantic Gov, Model Armor Residency, GKE Target Node & Dataplex`,
              tip: `Google Cloud SDK ${liveSdkVersion} [GA], [BETA], and [ALPHA] CLI Lab (Waves 1–8): Agent Identity resolve-authorization GA, AI Semantic Governance --ignore-conflicts, Model Armor --data-residency-compliant, GKE --target-node-version, BigLake Iceberg Views SQL representations, Filestore Volume Pools, Dataplex migration & bq 2.1.43 hardening`,
              icon: Terminal,
            },
            {
              id: 'FINOPS_SLEEP',
              category: 'FINOPS',
              badge: 'NIGHT CRON',
              label:
                'Night-Mode Compute Scheduler — Cloud Scheduler Cron, Instance Schedules & Residual Floor',
              tip: 'Automate timezone-aware Google Cloud Scheduler cron hibernation + Compute Engine Instance Schedules, and audit residual parked floor charges (Persistent Disks & reserved Static IPs)',
              icon: Moon,
            },
            {
              id: 'TELEPORT_DIFF',
              category: 'FINOPS',
              badge: 'CARBON & GPU',
              label:
                '40-Region Carbon CFE% & GPU Matrix — GreenOps Intensity, Tier Pricing & L4/H100/A100 Check',
              tip: 'Compare regional Carbon-Free Energy (CFE%), FinOps tier multipliers, and NVIDIA GPU (L4 / H100 / A100) SKU availability across 40 global GCP regions before migrating Cloud Run workloads',
              icon: Leaf,
            },
            {
              id: 'X3',
              category: 'FINOPS',
              badge: 'EGRESS AUDIT',
              label:
                'Data-Gravity Egress Tollbooth — Cross-Region & Inter-Continental Transfer Cost Analyzer',
              tip: 'Detect hidden $/GB cross-region and inter-continental data transfer fees between Compute VMs, Cloud Run, GCS Buckets, and BigQuery',
              icon: DollarSign,
            },
            {
              id: 'TOPOLOGY',
              category: 'PERF_TOPOLOGY',
              badge: '4-LAYER GRAPH',
              label:
                '4-Layer Cloud Topology — Live Architecture & Public Exposure Graph',
              tip: 'Visualize your live 4-Layer GCP Architecture (Public Internet Edge, VPC Backbone, Compute/Serverless, Storage/Lakehouse) and inspect exposure blast radius',
              icon: Share2,
            },
            {
              id: 'BENCHMARK',
              category: 'PERF_TOPOLOGY',
              badge: 'LOAD & COLD-START',
              label:
                'Stress Arena & Cold-Start Surgeon — Live HTTP P50/P95 Load Tester & Distroless Builder',
              tip: 'Performance & Cold-Start Lab: (1) Live Stress Arena & HTTP X-Ray P50/P95 Load Tester, and (2) Cloud Run Cold-Start Waterfall Surgeon & Distroless Dockerfile Generator',
              icon: Zap,
            },
            {
              id: 'DREAM_BRAIN',
              category: 'AI_IAC',
              badge: 'PRE-CRIME',
              label:
                'Pre-Crime Bill & Dream Stack — 30-Day Billing Forecaster & Multi-Region Architect',
              tip: 'Pre-Crime Billing Time-Crystal & Dream Stack Compiler: Forecast 30-day billing anomalies across 22 cost traps, arm a 24/7 Google Cloud Spend Cap, and compile multi-region architectures with live SKU pricing',
              icon: Sparkles,
            },
            {
              id: 'TERRAFORM',
              category: 'AI_IAC',
              badge: 'IaC & C4 MERMAID',
              label:
                'Reverse-Terraform & C4 Mermaid — Live Project to main.tf, gcloud Script & Visual C4 Diagram',
              tip: 'Reverse-engineer your live GCP VPCs, Firewall Rules, VMs, Cloud Run services, and Storage Buckets into Terraform HCL (main.tf), Terraform 1.5+ import blocks, a reproducible gcloud script, or a visual C4 Mermaid Architecture Diagram',
              icon: FileCode2,
            },
          ]
            .filter((t) => labCategory === 'ALL' || t.category === labCategory)
            .map((t) => {
              const Icon = t.icon;
              const active =
                subTab === t.id ||
                (t.id === 'BENCHMARK' && subTab === 'X2') ||
                (t.id === 'FIVE_PERSONA_COUNCIL' &&
                  String(subTab || '').startsWith('FIVE_PERSONA_'));
              return (
                <button
                  key={t.id}
                  type="button"
                  data-feature-id={t.id}
                  onClick={() => {
                    setSubTab(t.id);
                    onSubTabChange?.(t.id);
                  }}
                  title={t.tip}
                  className={`w-full h-11 px-3 rounded-md border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                      : 'bg-zinc-50 dark:bg-[#131314] border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-bold leading-snug truncate">
                      {String(t.label).split(' — ')[0]}
                    </span>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      active
                        ? 'bg-black/15 text-zinc-950'
                        : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {t.badge}
                  </span>
                </button>
              );
            })}
        </div>

        {/* Cross-Studio Canonical Deep-Link Bar */}
        {onSelectStudioTab && (
          <div className="px-3.5 py-2.5 rounded-xl bg-zinc-50/80 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-zinc-500 dark:text-zinc-400">
              Related Google Cloud Control Planes:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-feature-id="BRIDGE_STARTUP_10X"
                onClick={() => onSelectStudioTab('STARTUP_10X')}
                title="Open dedicated Startup 10X Mentor Studio (Runway, Burn Guardrails & Launch Readiness)"
                className="px-2.5 py-1 rounded-md bg-white dark:bg-zinc-950 hover:border-blue-500/50 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Startup 10X Studio →
              </button>
              <button
                type="button"
                data-feature-id="BRIDGE_MCP_HUB"
                onClick={() => onSelectStudioTab('MCP_HUB')}
                title="Open dedicated MCP Servers Studio (48 Official *.googleapis.com/mcp Endpoints)"
                className="px-2.5 py-1 rounded-md bg-white dark:bg-zinc-950 hover:border-blue-500/50 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                48 Official MCP Servers →
              </button>
              <button
                type="button"
                data-feature-id="BRIDGE_STORAGE_DLP"
                onClick={() => onSelectStudioTab('CLOUD_STORAGE', 'RAM_DLP')}
                title="Open Storage RAM DLP X-Ray & SEC 17a-4 WORM Ransomware Shield inside Cloud Storage Studio"
                className="px-2.5 py-1 rounded-md bg-white dark:bg-zinc-950 hover:border-blue-500/50 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Storage RAM DLP &amp; WORM Lock →
              </button>
              <button
                type="button"
                data-feature-id="BRIDGE_IAM_SURGEON"
                onClick={() => onSelectStudioTab('SOVEREIGN_STUDIO', 'IAM_SURGEON')}
                title="Open IAM Surgeon, SA Key Kill-Switch & SHA-256 Time-Machine inside IAM Studio"
                className="px-2.5 py-1 rounded-md bg-white dark:bg-zinc-950 hover:border-blue-500/50 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                IAM Surgeon &amp; SA Key Kill-Switch →
              </button>
              <button
                type="button"
                data-feature-id="BRIDGE_CLOUD_SOC"
                onClick={() => onSelectStudioTab('CLOUD_SOC')}
                title="Open 20-Pillar Cloud SOC, Vertex AI Model Armor & Red-Team Ledger"
                className="px-2.5 py-1 rounded-md bg-white dark:bg-zinc-950 hover:border-blue-500/50 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cloud SOC &amp; Model Armor →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FLAGSHIP MULTI-REGION DR GAMEDAY & RTO/RPO PROVER */}
      {subTab === 'WAVE16_ENTERPRISE_MOONSHOT' && (
        <Wave16EnterpriseMoonshotStudio
          projectId={projectId}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onShowToast={onShowToast}
          onShowError={onShowError}
        />
      )}

      {/* FLAGSHIP SUPPLY-CHAIN SLSA & LOG RCA STUDIO */}
      {subTab === 'WAVE15_DYSON_MOONSHOT' && (
        <Wave15DysonSupplyLoggingTlsStudio
          projectId={projectId}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onOpenBigQuerySql={onOpenBigQuerySql}
          onShowToast={onShowToast}
        />
      )}

      {/* FLAGSHIP HYBRID POST-QUANTUM SECRETS VAULT */}
      {subTab === 'WAVE14_QUANTUM_DOCTOR' && (
        <Wave14QuantumTimeTravelDoctorStudio
          projectId={projectId}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onShowToast={onShowToast}
          onRefreshOverview={onRefreshOverview}
        />
      )}

      {/* FLAGSHIP GLOBAL EDGE & PROMPT-TO-DAG STUDIO */}
      {subTab === 'WAVE13_STARLINK_NEURALINK' && (
        <Wave13StarlinkNeuralinkStudio
          projectId={projectId}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onOpenBigQuerySql={onOpenBigQuerySql}
          onShowToast={onShowToast}
          onRefreshOverview={onRefreshOverview}
        />
      )}

      {/* FLAGSHIP AUTONOMOUS DRIFT & MIGRATION DECK */}
      {subTab === 'WAVE12_ROADSTER' && (
        <Wave12RoadsterFlightDeckStudio
          projectId={projectId}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onShowToast={onShowToast}
          onRefreshOverview={onRefreshOverview}
        />
      )}

      {/* FLAGSHIP RELEASE & MULTI-PROJECT STUDIO */}
      {subTab === 'WAVE11_MOONSHOT' && (
        <Wave11MoonshotStudio
          projectId={projectId}
          overview={overview}
          liveBurn={burn}
          onSelectProject={onSelectProject}
          onSelectStudioTab={onSelectStudioTab}
          onRunInShell={onRunInShell}
          onShowToast={onShowToast}
          onShowError={onShowError}
        />
      )}

      {/* FLAGSHIP 10-PERSONA ENTERPRISE ARCHITECTURE BOARD & PRE-FLIGHT WAR-ROOM */}
      {String(subTab || '').startsWith('FIVE_PERSONA_') && (
        <FivePersonaCommandCenter
          projectId={projectId}
          initialPersona={
            subTab === 'FIVE_PERSONA_COUNCIL'
              ? 'ARCHITECT'
              : String(subTab).replace('FIVE_PERSONA_', '')
          }
          onNavigateTab={onSelectStudioTab}
          onOpenBigQuerySql={onOpenBigQuerySql}
          onRunInShell={onRunInShell}
          onOpenHealthAndDrift={onOpenHealthAndDrift}
          onOpenTimeMachine={onOpenTimeMachine}
          onShowToast={onShowToast}
          onShowError={onShowError}
        />
      )}

      {/* FLAGSHIP WAVE 1–8: [GA / BETA / ALPHA] GCLOUD FRONTIER STUDIO */}
      {subTab === 'GCLOUD_ALPHA_BETA' && (
        <GcloudAlphaBetaStudio
          projectId={projectId}
          onShowToast={onShowToast}
          onOpenShellWithCommand={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onOpenHealthAndDrift={onOpenHealthAndDrift}
        />
      )}

      {/* TAB 1: INTERACTIVE LIVE CLOUD TOPOLOGY & BLAST-RADIUS GRAPH */}
      {subTab === 'TOPOLOGY' && (
        <div ref={topologySectionRef} className="space-y-4 scroll-mt-24">
          <div className="p-4 rounded-xl bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300 font-semibold flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>
                  App Hub &amp; Live Multi-Layer Architecture Exposure Graph — {projectId}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('GCLOUD_ALPHA_BETA');
                    onSubTabChange?.('GCLOUD_ALPHA_BETA');
                    setTimeout(() => {
                      window.dispatchEvent(
                        new CustomEvent('cloudpulse:alpha-beta-subtab', {
                          detail: { subTab: 'WAVE2_DEV_KNOWLEDGE_TOPOLOGY' },
                        })
                      );
                    }, 40);
                  }}
                  className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold cursor-pointer"
                >
                  ← Grounded Dev Knowledge &amp; Design Center [GA 592.0.0]
                </button>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Public Internet Exposed (
                  {publicFirewalls.length + publicRun.length})
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  IAM / VPC Protected ({vpcs.length + buckets.length})
                </span>
                {onRunInShell && (
                  <button
                    type="button"
                    onClick={() =>
                      onRunInShell(
                        `gcloud asset search-all-resources --scope=projects/${projectId} --format="table(assetType,displayName,location,state)"`
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Terminal className="w-3 h-3" />
                    <span>$ Run 4-Layer Asset Discovery in Cloud Shell</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSubTab('TERRAFORM');
                    setIacFormat('MERMAID_C4');
                  }}
                  className="px-2.5 py-1 rounded-md bg-blue-500/15 hover:bg-blue-500/25 text-blue-600 dark:text-blue-300 border border-blue-500/30 text-[10px] font-bold cursor-pointer"
                >
                  Export C4 Mermaid Diagram →
                </button>
                {onOpenBigQuerySql && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenBigQuerySql(`-- CloudPulse 4-Layer Cloud Topology — Cloud Asset Inventory Exposure Audit SQL
SELECT
  asset_type,
  location,
  COUNT(*) AS total_assets
FROM \`${projectId}.cloud_asset_inventory.assets_all\`
GROUP BY 1, 2
ORDER BY total_assets DESC;`)
                    }
                    className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-[10px] font-bold cursor-pointer"
                  >
                    Query Asset Inventory in BigQuery →
                  </button>
                )}
              </div>
            </div>

            {/* 4-Column Equal-Width Interactive Architecture Graph */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch pt-2">
              {/* Layer 1: Public Internet & Edge Ingress */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16171a] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="text-[10px] uppercase text-zinc-600 dark:text-zinc-300 font-bold flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Layer 1 · Public Internet Edge</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs">
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      0.0.0.0/0 · Global Ingress
                    </div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-1">
                      {publicFirewalls.length} Open Firewall Rule(s) ·{' '}
                      {publicRun.length} Public HTTPS Run Endpoint(s)
                    </div>
                  </div>

                  {publicFirewalls.map((fw) => (
                    <div
                      key={fw.id}
                      onClick={() =>
                        onSelectStudioTab && onSelectStudioTab('VPC_NETWORKS')
                      }
                      title={`Click to inspect or lock firewall rule "${fw.name}" in VPC & Firewall Studio`}
                      className="p-2 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/60 text-[11px] font-mono flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="truncate">
                        <span className="text-zinc-900 dark:text-zinc-100 font-bold">
                          {fw.name}
                        </span>
                        <div className="text-[10px] text-zinc-500">
                          Allow{' '}
                          {(fw.allowed || [])
                            .map(
                              (a) =>
                                `${a.IPProtocol}${
                                  a.ports ? ':' + a.ports.join(',') : ''
                                }`
                            )
                            .join(' ')}
                        </div>
                      </div>
                      <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 shrink-0">
                        0.0.0.0/0 →
                      </span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onSelectStudioTab && onSelectStudioTab('VPC_NETWORKS')
                  }
                  className="w-full py-1.5 px-2.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 text-center cursor-pointer transition-colors"
                >
                  Open Firewall &amp; IAP Perimeter Studio →
                </button>
              </div>

              {/* Layer 2: VPC Networks & Subnets */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16171a] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="text-[10px] uppercase text-zinc-600 dark:text-zinc-300 font-bold flex items-center gap-1.5">
                    <Network className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Layer 2 · VPC Backbone ({vpcs.length})</span>
                  </div>
                  {vpcs.map((vpc) => (
                    <div
                      key={vpc.id}
                      onClick={() =>
                        onSelectStudioTab && onSelectStudioTab('VPC_NETWORKS')
                      }
                      title={`Click to inspect VPC "${vpc.name}" in VPC & Firewall Studio`}
                      className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/60 text-xs space-y-1 cursor-pointer transition-colors"
                    >
                      <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                        <span>vpc/{vpc.name}</span>
                        <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-1.5 py-0.5 rounded-full">
                          MTU {vpc.mtu} →
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                        {vpc.routingMode} BGP · {vpc.subnetsCount} Regional
                        Subnets
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProvision && onOpenProvision('VPC_NETWORK')}
                  title="Open the Live Resource Provisioner pre-set to create a new custom or auto-mode VPC Network"
                  className="w-full py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                >
                  + Provision VPC Network
                </button>
              </div>

              {/* Layer 3: Compute VMs & Cloud Run Serverless */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16171a] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="text-[10px] uppercase text-zinc-600 dark:text-zinc-300 font-bold flex items-center gap-1.5">
                    <Rocket className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>
                      Layer 3 · Compute &amp; Serverless (
                      {vms.length + runServices.length})
                    </span>
                  </div>

                  {vms.length === 0 && runServices.length === 0 ? (
                    <div className="p-3 rounded-lg bg-white dark:bg-zinc-900 border border-dashed border-zinc-200 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400">
                      0 Active VMs or Cloud Run Services ($0.00/hr compute burn)
                    </div>
                  ) : (
                    <>
                      {vms.map((vm) => (
                        <div
                          key={vm.id}
                          onClick={() =>
                            onSelectStudioTab && onSelectStudioTab('VM_SSH')
                          }
                          title={`Click to open VM "${vm.name}" in Compute Engine Web-SSH & SCP/SFTP Studio`}
                          className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/60 text-[11px] cursor-pointer transition-colors"
                        >
                          <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                            <span>VM: {vm.name}</span>
                            <span className="text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-1.5 py-0.5 rounded-full">
                              {vm.zone} · SSH/SCP →
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                            {vm.machineType} · Ext IP: {vm.externalIp}
                          </div>
                        </div>
                      ))}
                      {runServices.map((srv) => (
                        <div
                          key={srv.id}
                          onClick={() =>
                            onSelectStudioTab && onSelectStudioTab('CLOUD_RUN')
                          }
                          title={`Click to manage Cloud Run service "${srv.name}" in Cloud Run Serverless Studio`}
                          className="p-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/60 text-[11px] cursor-pointer transition-colors"
                        >
                          <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
                            <span>Run: {srv.name}</span>
                            <span className="text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 px-1.5 py-0.5 rounded-full">
                              {srv.region} →
                            </span>
                          </div>
                          <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                            {srv.cpu} vCPU · {srv.memory} ·{' '}
                            {srv.cpuIdle ? 'Request Billing' : 'Instance Billing'}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenProvision && onOpenProvision('CLOUD_RUN')}
                    title="Open the Live Resource Provisioner to deploy a new serverless Cloud Run container service"
                    className="py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                  >
                    + Deploy Run
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenProvision && onOpenProvision('COMPUTE_VM')
                    }
                    title="Open the Live Resource Provisioner to launch a new Compute Engine VM instance"
                    className="py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                  >
                    + Launch VM
                  </button>
                </div>
              </div>

              {/* Layer 4: Data & Object Storage */}
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#16171a] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="text-[10px] uppercase text-zinc-600 dark:text-zinc-300 font-bold flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Layer 4 · Storage &amp; Lakehouse ({buckets.length})</span>
                  </div>
                  {buckets.map((b) => (
                    <div
                      key={b.id}
                      onClick={() =>
                        onSelectStudioTab &&
                        onSelectStudioTab('CLOUD_STORAGE', 'OBJECTS', {
                          bucketName: b.name,
                        })
                      }
                      title={`Click to open gs://${b.name} in the Cloud Storage Multi-Format Object Workbench (M02)`}
                      className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-blue-500/60 text-[11px] cursor-pointer transition-colors"
                    >
                      <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-2">
                        <span className="truncate">gs://{b.name}</span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-blue-600 dark:text-blue-400 shrink-0">
                          Workbench →
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between mt-0.5">
                        <span>{b.region}</span>
                        <span className="text-zinc-600 dark:text-zinc-300 font-semibold">
                          Uniform IAM Enforced
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenProvision && onOpenProvision('GCS_BUCKET')}
                    title="Open the Live Resource Provisioner to create a compliant Cloud Storage bucket"
                    className="py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                  >
                    + Create Bucket
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectStudioTab &&
                      onSelectStudioTab(
                        'CLOUD_STORAGE',
                        'S3_COMPATIBLE_IMPORT'
                      )
                    }
                    title="Open S3 / MinIO / Ceph RGW Multi-Cloud Bucket Importer (M03)"
                    className="py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 transition-colors cursor-pointer"
                  >
                    Import S3/MinIO
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: NIGHT-MODE COMPUTE SCHEDULER & RESIDUAL FLOOR BREAKDOWN */}
      {subTab === 'FINOPS_SLEEP' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
              <div className="text-[10px] uppercase text-zinc-400">
                Active Compute vs Residual Parked Floor
              </div>
              <div className="text-2xl font-extrabold text-zinc-950 dark:text-zinc-50 mt-1">
                ${(burn.computeHourly || 0).toFixed(4)}
                <span className="text-xs font-normal text-zinc-500"> / hr active compute</span>
              </div>
              <div className="text-[11px] text-zinc-500 mt-1.5 space-y-0.5">
                <div className="text-emerald-600 dark:text-emerald-400">
                  • Drops to $0.0000/hr when parked via Top Header Switch or Night Cron
                </div>
                <div className="text-amber-600 dark:text-amber-400">
                  • Residual Disks / Static IPs / Storage Floor: ${(burn.residualHourly || 0).toFixed(4)}/hr (~${(burn.residualMonthly || 0).toFixed(2)}/mo)
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
              <div>
                <div className="text-[10px] uppercase text-zinc-400">
                  Projected 30-Day Run Rate (24/7 vs Night-Scheduled)
                </div>
                <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1">
                  ${((burn.computeMonthly || 0) * 0.24 + (burn.residualMonthly || 0)).toFixed(2)}
                  <span className="text-xs font-normal text-zinc-500"> / mo if scheduled 08:00–20:00 Mon–Fri</span>
                </div>
                <div className="text-[11px] text-zinc-500 mt-1.5">
                  vs. ${burn.monthly.toFixed(2)}/mo unscheduled 24/7 run rate
                </div>
              </div>
              {onSelectStudioTab && (
                <div className="pt-2.5 mt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-zinc-500">
                    Unattached disks, unused static IPs &amp; idle VMs:
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectStudioTab('ZOMBIE_HUNTER')}
                    className="px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Open FinOps Zombie Reaper →
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* FinOps Transparency & Cloud Scheduler Automation Explainer */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Left Card: What Still Bills When Parked (Disks, Static IPs, Storage) */}
            <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/30 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  <h4 className="text-xs font-extrabold uppercase text-amber-600 dark:text-amber-400">
                    Important Billing Notice: What Still Charges While Parked?
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 whitespace-nowrap shrink-0">
                  UNALLOCATED &amp; DISK FLOOR
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                Parking your project drops <strong>active vCPU, RAM, GPU, and warm Cloud Run instance charges to $0.00/hr</strong>, but Google Cloud still bills for persistent storage and unallocated network reservations:
              </p>
              <ul className="space-y-1.5 text-[11px] text-zinc-600 dark:text-zinc-300">
                <li>
                  • <strong>Attached Persistent Disks / Hyperdisks (`pd-balanced` / `pd-ssd`)</strong>: Billed at <strong>$0.04–$0.10/GB-month</strong> (~$2.00/mo per 20 GB boot disk) even when the VM is in <code className="text-amber-500">TERMINATED</code> (Stopped) state.
                </li>
                <li>
                  • <strong>Unused / Parked Static External IPv4 Addresses</strong>: Google Cloud charges <strong>$0.010/hr (~$7.30/month)</strong> for any reserved Static External IPv4 address attached to a stopped VM or left unattached. <em>(Ephemeral external IPs are released automatically at $0.00/hr when stopped).</em>
                </li>
                <li>
                  • <strong>Cloud Storage, Snapshots &amp; Standard GKE Control Planes</strong>: Stored GCS objects ($0.020/GB-mo) and non-Autopilot GKE cluster management fees continue unless deleted.
                </li>
              </ul>
            </div>

            {/* Right Card: How Cloud Scheduler + Compute Instance Schedules Automate Night-Mode */}
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Zap className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
                    <h4 className="text-xs font-extrabold uppercase text-zinc-900 dark:text-zinc-100">
                      Google Cloud Scheduler + Compute Instance Schedules
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      TZ: {activeTimeZone} ({utcOffsetLabel})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onRunInShell && (
                      <button
                        type="button"
                        onClick={() =>
                          onRunInShell(
                            `gcloud compute resource-policies create instance-schedule night-finops-schedule --project=${projectId} --region=us-central1 --vm-start-schedule="0 8 * * 1-5" --vm-stop-schedule="0 20 * * 1-5" --timezone="${activeTimeZone}"`
                          )
                        }
                        className="h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
                      >
                        <Terminal className="w-3 h-3 shrink-0" />
                        <span>$ Run Cron in Cloud Shell</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const schedulerCli = `# 1. Native Compute Engine Instance Schedule (Stops VMs at 20:00, Wakes at 08:00 Mon-Fri in ${activeTimeZone})
gcloud compute resource-policies create instance-schedule night-finops-schedule \\
  --project=${projectId} \\
  --region=us-central1 \\
  --vm-start-schedule="0 8 * * 1-5" \\
  --vm-stop-schedule="0 20 * * 1-5" \\
  --timezone="${activeTimeZone}"

# 2. Google Cloud Scheduler Cron Job for Cloud Run minInstances=0 Night Hibernation (${activeTimeZone})
gcloud scheduler jobs create http cloudpulse-night-sleep-cron \\
  --project=${projectId} \\
  --location=us-central1 \\
  --schedule="0 20 * * 1-5" \\
  --time-zone="${activeTimeZone}" \\
  --uri="https://us-central1-run.googleapis.com/apis/serving.knative.dev/v1/namespaces/${projectId}/services" \\
  --http-method=POST \\
  --oauth-service-account-email="${projectId}@appspot.gserviceaccount.com"`;
                        navigator.clipboard?.writeText(schedulerCli);
                        setCopiedType('CLOUD_SCHEDULER_CLI');
                        setTimeout(() => setCopiedType(null), 1800);
                      }}
                      className="h-7 px-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-colors cursor-pointer"
                    >
                      {copiedType === 'CLOUD_SCHEDULER_CLI' ? (
                        <>
                          <Check className="w-3 h-3 shrink-0" />
                          <span>Copied Cron CLI</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 shrink-0" />
                          <span>Copy Scheduler CLI</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  Night-Mode supports both <strong>on-demand REST hibernation</strong> and <strong>timezone-aware 24/7 Google Cloud Scheduler cron automation ({activeTimeZone})</strong>:
                </p>
                <ul className="space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                  <li>
                    • <strong>1-Click Manual Trigger (Above)</strong>: Immediately calls <code className="text-blue-500">compute.instances.stop</code> and patches Cloud Run <code className="text-blue-500">minInstanceCount=0</code> via <code className="text-blue-500">POST /api/project/{projectId}/hibernate</code>.
                  </li>
                  <li>
                    • <strong>Unattended Cron (`cloudscheduler.googleapis.com` + `resourcePolicies`)</strong>: Uses <strong>Google Cloud Scheduler</strong> (<code className="text-emerald-600 dark:text-emerald-400">0 20 * * 1-5</code> sleep / <code className="text-emerald-600 dark:text-emerald-400">0 8 * * 1-5</code> wake in <code className="text-emerald-600 dark:text-emerald-400">{activeTimeZone}</code>; first 3 jobs free) + <strong>Compute Engine Instance Schedules</strong> (<code className="text-emerald-600 dark:text-emerald-400">--timezone=&quot;{activeTimeZone}&quot;</code>) so GCP hibernates and wakes your fleet on your exact local schedule even when your browser is closed.
                  </li>
                </ul>
              </div>
              <pre className="bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-lg p-2.5 text-[10px] font-mono overflow-x-auto">
{`gcloud compute resource-policies create instance-schedule night-finops-schedule \\
  --project=${projectId} --region=us-central1 --vm-start-schedule="0 8 * * 1-5" --vm-stop-schedule="0 20 * * 1-5" --timezone="${activeTimeZone}"
gcloud scheduler jobs create http cloudpulse-night-sleep-cron --schedule="0 20 * * 1-5" --time-zone="${activeTimeZone}" --location=us-central1 ...`}
              </pre>
            </div>
          </div>

          <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="bg-zinc-100 dark:bg-zinc-900 px-4 py-2.5 text-xs font-bold text-zinc-700 dark:text-zinc-300">
              Line-Item Hourly & Monthly Cost Breakdown ({burn.breakdown.length}{' '}
              Active Resources)
            </div>
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {burn.breakdown.map((item, idx) => (
                <div
                  key={idx}
                  className="px-4 py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {item.name}
                    </span>{' '}
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                      {item.category}
                    </span>
                    <div className="text-[11px] text-zinc-500">
                      {item.detail}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-zinc-900 dark:text-zinc-100">
                      ${item.hourly.toFixed(4)}/hr
                    </div>
                    <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                      ${item.monthly.toFixed(2)}/mo
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 1-TAP REVERSE-TERRAFORM, STATE IMPORT, GCLOUD, GITOPS & C4 MERMAID EXPORTER */}
      {subTab === 'TERRAFORM' && (
        <div ref={terraformSectionRef} className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 flex-1">
              <button
                type="button"
                data-feature-id="IAC_TAB_HCL"
                onClick={() => setIacFormat('TERRAFORM')}
                title="Switch view to Full-Stack HashiCorp Terraform HCL (main.tf) synthesized from your live GCP resources"
                className={`w-full h-9 px-3 rounded-md text-xs font-bold border cursor-pointer transition-colors truncate ${
                  iacFormat === 'TERRAFORM'
                    ? 'bg-amber-500 text-zinc-950 border-amber-500'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                }`}
              >
                Terraform HCL (main.tf)
              </button>
              <button
                type="button"
                data-feature-id="IAC_TAB_IMPORTS"
                onClick={() => setIacFormat('TERRAFORM_IMPORT')}
                title="Switch view to Terraform 1.5+ Declarative import {} blocks (imports.tf) to adopt existing GCP resources into Terraform state with zero downtime"
                className={`w-full h-9 px-3 rounded-md text-xs font-bold border cursor-pointer transition-colors truncate ${
                  iacFormat === 'TERRAFORM_IMPORT'
                    ? 'bg-amber-500 text-zinc-950 border-amber-500'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                }`}
              >
                Terraform 1.5+ Imports (imports.tf)
              </button>
              <button
                type="button"
                data-feature-id="IAC_TAB_GCLOUD"
                onClick={() => setIacFormat('GCLOUD_SH')}
                title="Switch view to a reproducible bash gcloud CLI script (deploy.sh) to clone your project infrastructure"
                className={`w-full h-9 px-3 rounded-md text-xs font-bold border cursor-pointer transition-colors truncate ${
                  iacFormat === 'GCLOUD_SH'
                    ? 'bg-amber-500 text-zinc-950 border-amber-500'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                }`}
              >
                gcloud Clone Script (deploy.sh)
              </button>
              <button
                type="button"
                data-feature-id="IAC_TAB_GITOPS_DELTA"
                onClick={() => setIacFormat('SESSION_GITOPS_DELTA')}
                title="Inspect live ClickOps-to-GitOps Terraform HCL patches generated from your SRE War-Room & Cloud SOC actions"
                className={`w-full h-9 px-3 rounded-md text-xs font-bold border cursor-pointer transition-colors truncate ${
                  iacFormat === 'SESSION_GITOPS_DELTA'
                    ? 'bg-amber-500 text-zinc-950 border-amber-500'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                }`}
              >
                Session GitOps Delta (SRE + SOC)
              </button>
              <button
                type="button"
                data-feature-id="IAC_TAB_C4_MERMAID"
                onClick={() => setIacFormat('MERMAID_C4')}
                title="Render live C4 Mermaid Architecture Diagram (interactive SVG visualization + Mermaid flowchart source code)"
                className={`w-full h-9 px-3 rounded-md text-xs font-bold border cursor-pointer transition-colors truncate ${
                  iacFormat === 'MERMAID_C4'
                    ? 'bg-amber-500 text-zinc-950 border-amber-500'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                }`}
              >
                C4 Mermaid Diagram (Visual + Code)
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const sessionDeltaText =
                    sreBridgeData?.healthAndSocBridge?.gitOpsBridge
                      ?.terraformPatchHcl ||
                    socBridgeData?.healthAndDriftBridge?.gitOpsBridge
                      ?.terraformPatchHcl ||
                    '# 0 session mutations recorded yet in Flight Recorder.';
                  const text =
                    iacFormat === 'TERRAFORM'
                      ? generatedTerraform
                      : iacFormat === 'TERRAFORM_IMPORT'
                      ? generatedTerraformImports
                      : iacFormat === 'SESSION_GITOPS_DELTA'
                      ? sessionDeltaText
                      : iacFormat === 'MERMAID_C4'
                      ? generatedMermaidC4
                      : generatedGcloudScript;
                  navigator.clipboard?.writeText(text);
                  setCopiedType(iacFormat);
                  setTimeout(() => setCopiedType(null), 1800);
                }}
                title="Copy the complete generated Infrastructure-as-Code blueprint to your clipboard"
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-md cursor-pointer shrink-0"
              >
                {copiedType === iacFormat ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied Blueprint!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>
                      Copy{' '}
                      {iacFormat === 'TERRAFORM'
                        ? 'main.tf'
                        : iacFormat === 'TERRAFORM_IMPORT'
                        ? 'imports.tf'
                        : iacFormat === 'SESSION_GITOPS_DELTA'
                        ? 'session_delta.tf'
                        : iacFormat === 'MERMAID_C4'
                        ? 'architecture.mmd'
                        : 'deploy-stack.sh'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const sessionDeltaText =
                    sreBridgeData?.healthAndSocBridge?.gitOpsBridge
                      ?.terraformPatchHcl ||
                    socBridgeData?.healthAndDriftBridge?.gitOpsBridge
                      ?.terraformPatchHcl ||
                    '# 0 session mutations recorded yet in Flight Recorder.';
                  const text =
                    iacFormat === 'TERRAFORM'
                      ? generatedTerraform
                      : iacFormat === 'TERRAFORM_IMPORT'
                      ? generatedTerraformImports
                      : iacFormat === 'SESSION_GITOPS_DELTA'
                      ? sessionDeltaText
                      : iacFormat === 'MERMAID_C4'
                      ? generatedMermaidC4
                      : generatedGcloudScript;
                  const filename =
                    iacFormat === 'TERRAFORM'
                      ? `${projectId}-main.tf`
                      : iacFormat === 'TERRAFORM_IMPORT'
                      ? `${projectId}-imports.tf`
                      : iacFormat === 'SESSION_GITOPS_DELTA'
                      ? `${projectId}-session-delta.tf`
                      : iacFormat === 'MERMAID_C4'
                      ? `${projectId}-architecture.mmd`
                      : `deploy-${projectId}.sh`;
                  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = filename;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                title="Download the generated file to disk"
                className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-md cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>

              {onRunInShell && (
                <button
                  type="button"
                  onClick={() =>
                    onRunInShell(
                      iacFormat === 'GCLOUD_SH'
                        ? generatedGcloudScript
                        : `terraform init && terraform plan -var="project_id=${projectId}"`
                    )
                  }
                  title="Execute terraform plan or gcloud clone script directly inside Cloud Shell"
                  className="inline-flex items-center gap-1.5 bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-700 text-emerald-400 border border-emerald-500/40 text-xs font-bold px-3 py-1.5 rounded-md cursor-pointer shrink-0"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>
                    {iacFormat === 'GCLOUD_SH'
                      ? '$ Run deploy.sh in Cloud Shell'
                      : '$ Run terraform plan in Cloud Shell'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {iacFormat === 'MERMAID_C4' ? (
            <MermaidArchitectureDiagram
              code={generatedMermaidC4}
              title={`Live Reverse-Compiled C4 Architecture Diagram — ${projectId}`}
              defaultMode="SPLIT"
            />
          ) : (
            <pre className="bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 text-xs font-mono overflow-x-auto max-h-[420px] leading-relaxed">
              {iacFormat === 'TERRAFORM'
                ? generatedTerraform
                : iacFormat === 'TERRAFORM_IMPORT'
                ? generatedTerraformImports
                : iacFormat === 'SESSION_GITOPS_DELTA'
                ? sreBridgeData?.healthAndSocBridge?.gitOpsBridge
                    ?.terraformPatchHcl ||
                  socBridgeData?.healthAndDriftBridge?.gitOpsBridge
                    ?.terraformPatchHcl ||
                  '# 0 session mutations recorded yet in Flight Recorder.\n# Execute any control-plane action in SRE War-Room or Cloud SOC to auto-generate declarative Terraform HCL patches here.'
                : generatedGcloudScript}
            </pre>
          )}
        </div>
      )}

      {/* UNIFIED LATENCY & PERFORMANCE SUITE: STRESS ARENA (BENCHMARK) + COLD-START SURGEON (X2) */}
      {['BENCHMARK', 'X2'].includes(subTab) && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-2 rounded-xl bg-zinc-50 dark:bg-[#131314] border border-zinc-200 dark:border-zinc-800">
            {[
              {
                id: 'BENCHMARK',
                label: 'Stress Arena & HTTP X-Ray P50/P95 Load Tester',
                badge: 'LOAD BENCHMARK',
              },
              {
                id: 'X2',
                label: 'Cloud Run Cold-Start Surgeon & Distroless Builder',
                badge: 'COLD-START WATERFALL',
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`w-full px-3 py-2 rounded-md text-left border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  subTab === item.id
                    ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                    : 'bg-white dark:bg-[#202124] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                }`}
              >
                <span className="text-xs font-bold truncate">{item.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                    subTab === item.id
                      ? 'bg-black/15 text-zinc-950'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {item.badge}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* WAVE 2: STRESS ARENA & 40-REGION CARBON / GPU MATRIX */}
      {['BENCHMARK', 'TELEPORT_DIFF'].includes(subTab) && (
        <EngineerWishlistWave2
          activeMode={subTab}
          projectId={projectId}
          overview={overview}
          vms={vms}
          onRefreshOverview={() => {
            fetchExtraData();
            if (onRefreshOverview) onRefreshOverview();
          }}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onOpenBigQuerySql={onOpenBigQuerySql}
          onShowToast={onShowToast}
          onShowError={onShowError}
        />
      )}

      {/* AUTONOMOUS CLOUD BRAIN — PRE-CRIME BILLING & DREAM STACK COMPILER */}
      {subTab === 'DREAM_BRAIN' && (
        <AutonomousCloudBrain
          projectId={projectId}
          overview={overview}
          vms={vms}
          burn={burn}
          onHibernateSleep={() => handleHibernateToggle('SLEEP')}
          onOpenProvision={onOpenProvision}
          onOpenFinOps={() =>
            onSelectStudioTab && onSelectStudioTab('FINOPS')
          }
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onOpenBigQuerySql={onOpenBigQuerySql}
          onShowToast={onShowToast}
        />
      )}

      {/* WAVE 3: COLD-START SURGEON (X2) & DATA-GRAVITY EGRESS TOLLBOOTH (X3) */}
      {['X2', 'X3'].includes(subTab) && (
        <EngineerMoonshotsWave3
          activeTab={subTab}
          projectId={projectId}
          overview={overview}
          onOpenObjectInWorkbench={(bucketName, objName) => {
            if (onSelectStudioTab) {
              onSelectStudioTab('CLOUD_STORAGE', 'OBJECTS', {
                bucketName,
                objectName: objName || '',
              });
            }
          }}
          onRefreshGlobal={() => {
            fetchExtraData();
            if (onRefreshOverview) onRefreshOverview();
          }}
          onRunInShell={onRunInShell}
          onSelectStudioTab={onSelectStudioTab}
          onOpenBigQuerySql={onOpenBigQuerySql}
          onShowToast={onShowToast}
          onShowError={onShowError}
        />
      )}
      </>
      )}
    </div>
  );
}
