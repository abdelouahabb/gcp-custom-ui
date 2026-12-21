/**
 * Clean 2026 Path-Based URL Router for CloudPulse Studios.
 * Maps internal STUDIO_ID + SUB_TAB_ID state to clean lowercase paths:
 *   /                        -> OVERVIEW (RESOURCES_KPIS)
 *   /apis                    -> OVERVIEW (APIS_KILLSWITCH)
 *   /bigquery                -> BIGQUERY_STUDIO
 *   /bigquery/lineage        -> BIGQUERY_STUDIO (DATA_LINEAGE)
 *   /storage/objects         -> CLOUD_STORAGE (OBJECTS)
 *   /finops/zombies          -> FINOPS (ZOMBIE_EXECUTOR)
 *   /sre/vulnerabilities     -> SRE_WAR_ROOM (SCC_VULNS)
 * Also transparently accepts optional `/p/:projectId/...` prefixes and legacy
 * `?studio=...&tab=...&project=...` bookmarks, rewriting them to clean paths.
 */

export const VALID_TOP_LEVEL_STUDIOS = new Set([
  'OVERVIEW',
  'INNOVATION_LAB',
  'STARTUP_10X',
  'MCP_HUB',
  'LOCAL_EMULATORS',
  'CLOUD_NEXUS',
  'HORIZON_2027',
  'FRONTIER_OPS',
  'GLOBAL_MAP',
  'VPC_NETWORKS',
  'VM_SSH',
  'CLOUD_STORAGE',
  'CLOUD_RUN',
  'GKE_STUDIO',
  'WAVE9_STUDIO',
  'CLOUD_BUILD_AUTOPSY',
  'SQL_LOCK_DOCTOR',
  'PUBSUB_DLQ_WORKBENCH',
  'FUNCTIONS_STUDIO',
  'CLOUD_SQL_STUDIO',
  'ALLOYDB_STUDIO',
  'DATA_ENGINEER_STUDIO',
  'MANAGED_SPARK_STUDIO',
  'BIGQUERY_STUDIO',
  'BIGLAKE_STUDIO',
  'WAVE10_FRONTIER',
  'CLOUD_SOC',
  'SOVEREIGN_STUDIO',
  'AWS_AZURE_PARITY',
  'ALIBABA_HUAWEI_PARITY',
  'SRE_WAR_ROOM',
  'FINOPS',
  'ORG_GOVERNANCE',
  'CI_PR_GATE',
  'TF_DRIFT_CONTROL',
  'TEAM_RBAC',
  'LOGS_SHELL',
  'RECYCLE_BIN',
  'DOCS_GUIDE',
]);

const STUDIO_TO_PATH = {
  OVERVIEW: '',
  GLOBAL_MAP: 'global-map',
  INNOVATION_LAB: 'lab',
  STARTUP_10X: 'startup',
  MCP_HUB: 'mcp',
  LOCAL_EMULATORS: 'emulators',
  CLOUD_NEXUS: 'nexus',
  HORIZON_2027: 'horizon-2027',
  FRONTIER_OPS: 'frontier-ops',
  VM_SSH: 'vms',
  VPC_NETWORKS: 'vpc',
  CLOUD_RUN: 'cloud-run',
  GKE_STUDIO: 'gke',
  FUNCTIONS_STUDIO: 'functions',
  WAVE9_STUDIO: 'cloud-build',
  CLOUD_BUILD_AUTOPSY: 'cloud-build/autopsy',
  SQL_LOCK_DOCTOR: 'sql/doctor',
  PUBSUB_DLQ_WORKBENCH: 'pubsub/dlq',
  CLOUD_STORAGE: 'storage',
  CLOUD_SQL_STUDIO: 'cloud-sql',
  ALLOYDB_STUDIO: 'alloydb',
  DATA_ENGINEER_STUDIO: 'data-engineering',
  MANAGED_SPARK_STUDIO: 'spark',
  BIGQUERY_STUDIO: 'bigquery',
  BIGLAKE_STUDIO: 'biglake',
  WAVE10_FRONTIER: 'spanner',
  SOVEREIGN_STUDIO: 'iam',
  CLOUD_SOC: 'soc',
  SRE_WAR_ROOM: 'sre',
  AWS_AZURE_PARITY: 'aws-azure',
  ALIBABA_HUAWEI_PARITY: 'alibaba-huawei',
  FINOPS: 'finops',
  ORG_GOVERNANCE: 'org-governance',
  CI_PR_GATE: 'ci-gate',
  TF_DRIFT_CONTROL: 'terraform/drift',
  TEAM_RBAC: 'team-rbac',
  LOGS_SHELL: 'logs',
  RECYCLE_BIN: 'recycle-bin',
  DOCS_GUIDE: 'docs',
};

const PATH_TO_STUDIO = Object.fromEntries(
  Object.entries(STUDIO_TO_PATH)
    .filter(([, slug]) => Boolean(slug))
    .map(([studioId, slug]) => [slug, studioId])
);

// Default sub-tab omitted from URL so `/storage`, `/bigquery`, `/finops`, `/` stay crisp
export const STUDIO_DEFAULT_SUBTAB = {
  OVERVIEW: 'RESOURCES_KPIS',
  VM_SSH: 'VM_FLEET',
  CLOUD_STORAGE: 'BUCKETS',
  BIGQUERY_STUDIO: 'SQL_WORKBENCH',
  BIGLAKE_STUDIO: 'METASTORE_CATALOGS',
  ALLOYDB_STUDIO: 'EXPRESS_QUICKSTART',
  DATA_ENGINEER_STUDIO: 'ICEBERG_50_MATRIX',
  MANAGED_SPARK_STUDIO: 'SERVERLESS_BATCHES',
  LOCAL_EMULATORS: 'FLEET_CONTROL',
  CLOUD_NEXUS: 'TERRAFORM_DRIFT',
  HORIZON_2027: 'AUTOPILOT',
  FRONTIER_OPS: 'TIME_MACHINE',
  VPC_NETWORKS: '',
  SOVEREIGN_STUDIO: 'IAM_SURGEON',
  INNOVATION_LAB: 'WAVE11_MOONSHOT',
  SRE_WAR_ROOM: 'SLI_SLO_ATTAINMENT',
  FINOPS: 'BILLING_CREDITS',
  LOGS_SHELL: 'CLOUD_LOGS_SHELL',
  GKE_STUDIO: 'CLUSTERS',
  FUNCTIONS_STUDIO: 'TRIGGER_WIZARD',
  WAVE9_STUDIO: 'CLOUD_BUILD_GITHUB',
  AWS_AZURE_PARITY: 'RESOURCE_GROUPS',
  ALIBABA_HUAWEI_PARITY: 'ALIYUN_PTS_MSE_FLASH_SALE_SURGE',
  RECYCLE_BIN: 'ALL',
};

// Clean human-friendly sub-tab slugs per studio (with automatic kebab-case fallback for all others)
const SUBTAB_SHORT_SLUGS = {
  OVERVIEW: {
    RESOURCES_KPIS: '',
    APIS_KILLSWITCH: 'apis',
    FLEET_MATRIX: 'fleet',
    STUDIO_DIRECTORY: 'studios',
  },
  VM_SSH: {
    VM_FLEET: '',
  },
  CLOUD_STORAGE: {
    BUCKETS: '',
    OBJECTS: 'objects',
    S3_COMPATIBLE_IMPORT: 's3-import',
    FINOPS_LIFECYCLE: 'lifecycle',
    DLP_XRAY: 'dlp',
    RANSOMWARE_AIRGAP: 'ransomware',
  },
  BIGQUERY_STUDIO: {
    SQL_WORKBENCH: '',
    TABLES_SQL: 'tables-sql',
    DATASETS: 'datasets',
    DATA_LINEAGE: 'lineage',
    LIVE_JOBS: 'jobs',
    FINOPS_CRYSTAL: 'finops',
    TIME_MACHINE: 'time-machine',
    AI_VECTOR_STREAMING: 'ai-vectors',
    LINEAGE_BLAST_RADIUS: 'partition-surgeon',
    ALLOYDB_BRIDGE: 'alloydb-bridge',
  },
  BIGLAKE_STUDIO: {
    METASTORE_CATALOGS: '',
    COMPACTION_DOCTOR: 'compaction',
    DATABRICKS_UNITY_BRIDGE: 'unity-glue',
  },
  ALLOYDB_STUDIO: {
    EXPRESS_QUICKSTART: '',
    ZERO_LOCKIN_PGLOGICAL: 'zero-lockin',
    SCANN_VECTOR_RAG: 'scann-rag',
    BEYOND_AURORA_AGENTS: 'beyond-aurora',
    LIVE_SQL_AND_OMNI: 'sql-omni',
    PLAYBOOK_MATRIX: 'playbooks',
  },
  DATA_ENGINEER_STUDIO: {
    ICEBERG_50_MATRIX: '',
    DATA_FABRIC_MESH: 'fabric',
    BQ_PROPERTY_GRAPH: 'property-graph',
    MEDALLION_ELT: 'medallion',
    DATAFORM_SQLX: 'dataform',
    DATAPLEX_MESH: 'dataplex',
    SCHEMA_CONTRACTS: 'contracts',
    SLOT_DOCTOR_DAGS: 'slot-doctor',
    DATA_AGENT_KIT: 'agent-kit',
    SERVERLESS_SPARK: 'spark',
    GCP_LAKEHOUSE_WORKSPACE: 'lakehouse',
    STREAMING_ICEBERG_CDC: 'streaming-cdc',
  },
  MANAGED_SPARK_STUDIO: {
    SERVERLESS_BATCHES: '',
    SPARK_CONNECT_NOTEBOOKS: 'notebooks',
    DIAGNOSTICS_RCA: 'rca',
    KNOWLEDGE_LINEAGE_BIGFRAMES: 'bigframes',
  },
  LOCAL_EMULATORS: {
    FLEET_CONTROL: '',
    LIVE_WORKBENCH: 'workbench',
    PIPELINE_AND_CHAOS: 'pipeline',
    CLOUD_SCHEMA_SYNC: 'schema-sync',
    ENV_AND_LOGS: 'logs',
  },
  CLOUD_NEXUS: {
    TERRAFORM_DRIFT: '',
    TERRAFORM_ZERO_TRUST: 'terraform-security',
    BLAST_RADIUS: 'blast-radius',
    VERTEX_ARENA: 'vertex-arena',
    FLIGHT_RECORDER: 'flight-recorder',
  },
  HORIZON_2027: {
    AUTOPILOT: '',
    READINESS_2027: 'readiness',
    CARBON_SOVEREIGN: 'carbon',
    AGENTIC_MESH: 'agentic',
    SCIENTIFIC_LAB: 'lab',
  },
  FRONTIER_OPS: {
    TIME_MACHINE: '',
    PURPLE_ARENA: 'purple-arena',
    BLAST_RADIUS: 'blast-radius',
    FLIGHT_RECORDER: 'flight-recorder',
  },
  CLOUD_SOC: {
    KILL_CHAINS: '',
    PURPLE_ARENA: 'purple-arena',
    CUSTOM_DETECTORS: 'custom-detectors',
    TERRAFORM_ZERO_TRUST: 'terraform-security',
  },
  SOVEREIGN_STUDIO: {
    IAM_SURGEON: '',
    IAM_DEBUGGER: 'debugger',
    TIME_MACHINE: 'time-machine',
    CLOUD_TIME_MACHINE: 'cloud-time-machine',
    SECRETS_KMS_WAF: 'secrets',
    WIF_KEYLESS: 'wif',
    COMPLIANCE_BLUEPRINT: 'dora-blueprint',
  },
  SRE_WAR_ROOM: {
    SLI_SLO_ATTAINMENT: '',
    SCC_VULNS: 'vulnerabilities',
    IAM_PAM_JIT: 'pam',
    AGENTIC_COMMANDER: 'commander',
    GPU_QUOTA_RADAR: 'quotas',
    CAUSAL_FLIGHT_RECORDER: 'flight-recorder',
    WHAT_IF_BLAST_RADIUS: 'blast-radius',
    LIVE_FLIGHT_RECORDER: 'live-flight-recorder',
    WAR_ROOM_SLOS: 'slo-burn',
  },
  FINOPS: {
    BILLING_CREDITS: '',
    QUOTA_GUARDIAN: 'quotas',
    LOGGING_FINOPS: 'logging',
    ZOMBIE_EXECUTOR: 'zombies',
    FINOPS_AUTOPILOT: 'autopilot',
    CARBON_SOVEREIGN: 'carbon',
  },
  VPC_NETWORKS: {
    VPC_RULES: '',
    REACHABILITY_DEBUGGER: 'reachability',
  },
  CLOUD_RUN: {
    FLEET: '',
    CRASH_AUTOPSY: 'autopsy',
    ALLOYDB_BRIDGE: 'alloydb-bridge',
  },
  LOGS_SHELL: {
    CLOUD_LOGS_SHELL: '',
    LOCAL_AUDIT_LOG: 'audit',
  },
  GKE_STUDIO: {
    CLUSTERS: '',
    FLEET_DEPLOY: 'fleet',
    POD_AUTOPSY: 'autopsy',
    WORKLOAD_YAML: 'workloads',
    GPU_FINOPS: 'gpu-finops',
    COMPUTECLASS_GATEWAY_2027: 'compute-class',
  },
  FUNCTIONS_STUDIO: {
    TRIGGER_WIZARD: '',
    LIVE_FLEET: 'fleet',
    FINOPS_COMPARE: 'finops',
    CHOREOGRAPHER: 'workflows',
    EVENTARC_BUS_3ENGINE_2027: 'eventarc-bus',
    PUBSUB_TIMEMACHINE: 'pubsub',
  },
  WAVE9_STUDIO: {
    CLOUD_BUILD_GITHUB: '',
    SUPPLY_CHAIN_AR: 'artifact-registry',
  },
  INNOVATION_LAB: {
    WAVE11_MOONSHOT: '',
    HORIZON_SUITE: 'horizon',
    LIVE_CANVAS: 'live-canvas',
    TOPOLOGY: 'topology',
    GCLOUD_ALPHA_BETA: 'cli',
    TELEPORT_DIFF: 'carbon-gpu',
    FINOPS_SLEEP: 'sleep-scheduler',
    TERRAFORM: 'terraform',
    BENCHMARK: 'benchmark',
    FIVE_PERSONA_COUNCIL: 'council',
    WAVE12_ROADSTER: 'drift-migrator',
    WAVE13_STARLINK_NEURALINK: 'edge-dag',
    WAVE14_QUANTUM_DOCTOR: 'pqc-vault',
    WAVE15_DYSON_MOONSHOT: 'anomaly-tls',
    WAVE16_ENTERPRISE_MOONSHOT: 'dr-gameday',
  },
  RECYCLE_BIN: {
    ALL: '',
    CLOUD_RUN: 'cloud-run',
    COMPUTE_VM: 'vms',
    DISABLED_API: 'apis',
    VPC_FIREWALL: 'firewalls',
  },
};

function toKebabSlug(id) {
  return String(id || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SUBTAB_SLUG_ALIASES = {
  CLOUD_STORAGE: {
    worm: 'RANSOMWARE_AIRGAP',
  },
  BIGQUERY_STUDIO: {
    sql: 'SQL_WORKBENCH',
  },
  LOCAL_EMULATORS: {
    fleet: 'FLEET_CONTROL',
    sync: 'CLOUD_SCHEMA_SYNC',
    env: 'ENV_AND_LOGS',
  },
};

function fromKebabSlug(studioId, slug) {
  const clean = String(slug || '')
    .trim()
    .toLowerCase();
  if (!clean) return STUDIO_DEFAULT_SUBTAB[studioId] || '';
  const map = SUBTAB_SHORT_SLUGS[studioId];
  if (map) {
    for (const [subId, subSlug] of Object.entries(map)) {
      if (subSlug === clean) return subId;
    }
  }
  const aliasMap = SUBTAB_SLUG_ALIASES[studioId];
  if (aliasMap && aliasMap[clean]) {
    return aliasMap[clean];
  }
  return clean.toUpperCase().replace(/-/g, '_');
}

/**
 * Builds a clean, modern path URL (e.g. `/`, `/apis`, `/bigquery/lineage`, `/storage/objects`)
 * with zero query-string clutter.
 */
export function buildCleanStudioPath(studioId, subTabId = '') {
  const studio = VALID_TOP_LEVEL_STUDIOS.has(studioId) ? studioId : 'OVERVIEW';
  const defaultSub = STUDIO_DEFAULT_SUBTAB[studio] ?? '';
  const rawSub = String(subTabId || '').trim();

  if (studio === 'OVERVIEW') {
    if (!rawSub || rawSub === 'RESOURCES_KPIS') return '/';
    const ovSlug = SUBTAB_SHORT_SLUGS.OVERVIEW[rawSub] ?? toKebabSlug(rawSub);
    return ovSlug ? `/${ovSlug}` : '/';
  }

  const baseSlug = STUDIO_TO_PATH[studio] || toKebabSlug(studio);
  if (!rawSub || rawSub === defaultSub) {
    return `/${baseSlug}`;
  }

  const studioMap = SUBTAB_SHORT_SLUGS[studio];
  const subSlug =
    studioMap && Object.prototype.hasOwnProperty.call(studioMap, rawSub)
      ? studioMap[rawSub]
      : toKebabSlug(rawSub);

  return subSlug ? `/${baseSlug}/${subSlug}` : `/${baseSlug}`;
}

/**
 * Parses either a clean path (`/bigquery/lineage`, `/p/my-proj/storage/objects`, `/apis`)
 * OR a legacy query-param URL (`/?studio=BIGQUERY_STUDIO&tab=DATA_LINEAGE&project=...`)
 * into `{ project, studio, tab }`.
 */
export function readUrlNavigationParams() {
  if (typeof window === 'undefined') {
    return { project: '', studio: '', tab: '' };
  }
  try {
    const params = new URLSearchParams(window.location.search);
    const queryProject = (params.get('project') || '').trim();
    const queryStudio = (params.get('studio') || '').trim();
    const queryTab = (params.get('tab') || '').trim();

    let segments = String(window.location.pathname || '/')
      .split('/')
      .map((s) => decodeURIComponent(s.trim()))
      .filter(Boolean);

    let pathProject = '';
    if (segments[0] === 'p' && segments[1]) {
      pathProject = segments[1];
      segments = segments.slice(2);
    }

    // Legacy `?studio=...` fallback if pathname is root `/`
    if (segments.length === 0 && queryStudio) {
      return {
        project: pathProject || queryProject,
        studio: queryStudio,
        tab: queryTab,
      };
    }

    if (segments.length === 0) {
      return {
        project: pathProject || queryProject,
        studio: '',
        tab: queryTab,
      };
    }

    const first = segments[0].toLowerCase();
    const second = (segments[1] || '').toLowerCase();

    // Overview root sub-routes (`/apis`, `/fleet`, `/studios`)
    if (first === 'apis') {
      return {
        project: pathProject || queryProject,
        studio: 'OVERVIEW',
        tab: 'APIS_KILLSWITCH',
      };
    }
    if (first === 'fleet') {
      return {
        project: pathProject || queryProject,
        studio: 'OVERVIEW',
        tab: 'FLEET_MATRIX',
      };
    }
    if (first === 'studios') {
      return {
        project: pathProject || queryProject,
        studio: 'OVERVIEW',
        tab: 'STUDIO_DIRECTORY',
      };
    }
    if (first === 'cloud-build' && second === 'autopsy') {
      return {
        project: pathProject || queryProject,
        studio: 'CLOUD_BUILD_AUTOPSY',
        tab: queryTab || '',
      };
    }
    if (first === 'sql' && second === 'doctor') {
      return {
        project: pathProject || queryProject,
        studio: 'SQL_LOCK_DOCTOR',
        tab: queryTab || '',
      };
    }
    if (first === 'pubsub' && second === 'dlq') {
      return {
        project: pathProject || queryProject,
        studio: 'PUBSUB_DLQ_WORKBENCH',
        tab: queryTab || '',
      };
    }
    if (first === 'terraform' && second === 'drift') {
      return {
        project: pathProject || queryProject,
        studio: 'TF_DRIFT_CONTROL',
        tab: queryTab || '',
      };
    }

    // Optional `/multi-cloud/aws-azure` or `/parity/aws-azure` alias
    if ((first === 'multi-cloud' || first === 'parity') && second) {
      const mcStudio =
        second === 'alibaba-huawei'
          ? 'ALIBABA_HUAWEI_PARITY'
          : 'AWS_AZURE_PARITY';
      const third = (segments[2] || '').toLowerCase();
      return {
        project: pathProject || queryProject,
        studio: mcStudio,
        tab: third ? fromKebabSlug(mcStudio, third) : '',
      };
    }

    const matchedStudio =
      PATH_TO_STUDIO[first] ||
      (VALID_TOP_LEVEL_STUDIOS.has(segments[0].toUpperCase().replace(/-/g, '_'))
        ? segments[0].toUpperCase().replace(/-/g, '_')
        : segments[0].toUpperCase().replace(/-/g, '_'));

    const resolvedTab = second
      ? fromKebabSlug(matchedStudio, second)
      : queryTab || '';

    return {
      project: pathProject || queryProject,
      studio: matchedStudio,
      tab: resolvedTab,
    };
  } catch {
    return { project: '', studio: '', tab: '' };
  }
}
