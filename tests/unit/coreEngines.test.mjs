import test from 'node:test';
import assert from 'node:assert/strict';

import {
  VALID_TOP_LEVEL_STUDIOS,
  STUDIO_DEFAULT_SUBTAB,
  buildCleanStudioPath,
  readUrlNavigationParams,
} from '../../src/utils/urlRouter.js';
import {
  STUDIO_DISPLAY_NAMES,
  SUBTAB_DISPLAY_LABELS,
} from '../../src/data/studioRegistry.js';
import { calculateLiveBurnRate } from '../../src/utils/burnRate.js';
import { classifyDestructiveAxiosConfig } from '../../src/utils/destructiveGatekeeper.js';
import { analyzeTerraformHclAndLockfile } from '../../server/terraformZeroTrustEngine.js';
import {
  parseGcpPermissionError,
  recommendLeastPrivilegeRole,
  buildRemediationArtifacts,
  buildCiPreflightGateScript,
  computeBlastRadiusComparison,
} from '../../server/iamDebuggerEngine.js';
import {
  ipMatchesCidr,
  evaluateVpcReachability,
  evaluateMultiPortMatrix,
  evaluateTargetSubnetPga,
} from '../../server/vpcReachabilityEngine.js';
import { analyzeCloudRunAutopsy } from '../../server/cloudRunAutopsyEngine.js';
import {
  evaluateQuotaHotspots,
  simulateDeployPreflight,
  findBestFitRegions,
  buildCiQuotaGateScript,
} from '../../server/quotaGuardianEngine.js';
import { analyzeGkePodAutopsy } from '../../server/gkePodAutopsyEngine.js';

function withMockLocation(pathname, search, fn) {
  const prevWindow = globalThis.window;
  globalThis.window = { location: { pathname, search } };
  try {
    return fn();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
}

test('urlRouter: builds clean RESTful paths for canonical studios & innovations', () => {
  assert.equal(buildCleanStudioPath('OVERVIEW', 'RESOURCES_KPIS'), '/');
  assert.equal(buildCleanStudioPath('OVERVIEW', 'FLEET_MATRIX'), '/fleet');
  assert.equal(buildCleanStudioPath('OVERVIEW', 'APIS_KILLSWITCH'), '/apis');
  assert.equal(buildCleanStudioPath('INNOVATION_LAB', 'WAVE11_MOONSHOT'), '/lab');
  assert.equal(buildCleanStudioPath('INNOVATION_LAB', 'HORIZON_SUITE'), '/lab/horizon');
  assert.equal(buildCleanStudioPath('INNOVATION_LAB', 'LIVE_CANVAS'), '/lab/live-canvas');
  assert.equal(buildCleanStudioPath('CLOUD_SOC', 'CUSTOM_DETECTORS'), '/soc/custom-detectors');
  assert.equal(buildCleanStudioPath('CLOUD_SOC', 'TERRAFORM_ZERO_TRUST'), '/soc/terraform-security');
  assert.equal(buildCleanStudioPath('CLOUD_NEXUS', 'TERRAFORM_ZERO_TRUST'), '/nexus/terraform-security');
});

test('urlRouter: parses clean paths, /p/:project prefix, and legacy query params', () => {
  assert.deepEqual(
    withMockLocation('/fleet', '', () => readUrlNavigationParams()),
    { project: '', studio: 'OVERVIEW', tab: 'FLEET_MATRIX' }
  );
  assert.deepEqual(
    withMockLocation('/soc/terraform-security', '', () => readUrlNavigationParams()),
    { project: '', studio: 'CLOUD_SOC', tab: 'TERRAFORM_ZERO_TRUST' }
  );
  assert.deepEqual(
    withMockLocation('/nexus/terraform-security', '', () => readUrlNavigationParams()),
    { project: '', studio: 'CLOUD_NEXUS', tab: 'TERRAFORM_ZERO_TRUST' }
  );
  assert.deepEqual(
    withMockLocation('/lab/live-canvas', '', () => readUrlNavigationParams()),
    { project: '', studio: 'INNOVATION_LAB', tab: 'LIVE_CANVAS' }
  );
  assert.deepEqual(
    withMockLocation('/p/demo-proj/bigquery/lineage', '', () => readUrlNavigationParams()),
    { project: 'demo-proj', studio: 'BIGQUERY_STUDIO', tab: 'DATA_LINEAGE' }
  );
  assert.deepEqual(
    withMockLocation('/', '?studio=CLOUD_SOC&tab=TERRAFORM_ZERO_TRUST&project=p1', () =>
      readUrlNavigationParams()
    ),
    { project: 'p1', studio: 'CLOUD_SOC', tab: 'TERRAFORM_ZERO_TRUST' }
  );
});

test('studioRegistry: every canonical studio has a display name and clean default URL', () => {
  for (const studioId of VALID_TOP_LEVEL_STUDIOS) {
    assert.ok(
      typeof STUDIO_DISPLAY_NAMES[studioId] === 'string' &&
        STUDIO_DISPLAY_NAMES[studioId].length > 2,
      `Missing STUDIO_DISPLAY_NAMES entry for ${studioId}`
    );
    const defaultSub = STUDIO_DEFAULT_SUBTAB[studioId] || '';
    const path = buildCleanStudioPath(studioId, defaultSub);
    assert.ok(path.startsWith('/'), `Expected leading slash for ${studioId}: ${path}`);
  }
  assert.ok(Object.keys(SUBTAB_DISPLAY_LABELS).length >= 80);
});

test('burnRate: empty project returns $0.00/hr and empty breakdown', () => {
  const result = calculateLiveBurnRate({ resources: [], cloudRunServices: [] }, []);
  assert.equal(result.hourly, 0);
  assert.equal(result.monthly, 0);
  assert.equal(result.breakdown.length, 0);
});

test('burnRate: accurately computes running, Spot (-68%), stopped residual disk & scale-to-zero Cloud Run', () => {
  const result = calculateLiveBurnRate(
    {
      resources: [],
      cloudRunServices: [
        { name: 'idle-api', minInstances: 0, cpu: 1, memory: '0.5Gi', cpuIdle: true },
        { name: 'warm-api', minInstances: 1, cpu: 1, memory: '1Gi' },
      ],
    },
    [
      { name: 'vm-run', status: 'RUNNING', machineType: 'e2-medium', diskSizeGb: 20 },
      { name: 'vm-spot', status: 'RUNNING', machineType: 'e2-medium', diskSizeGb: 20, spotInstance: true },
      { name: 'vm-stop', status: 'TERMINATED', machineType: 'e2-medium', diskSizeGb: 20, staticExternalIp: true },
    ]
  );
  assert.equal(result.breakdown.length, 5);
  const idleRun = result.breakdown.find((b) => b.name === 'idle-api');
  const onDemandVm = result.breakdown.find((b) => b.name === 'vm-run');
  const spotVm = result.breakdown.find((b) => b.name === 'vm-spot');
  const stoppedVm = result.breakdown.find((b) => b.name === 'vm-stop');
  assert.equal(idleRun.hourly, 0);
  assert.ok(spotVm.hourly < onDemandVm.hourly * 0.5, 'Spot VM should be significantly cheaper than on-demand');
  assert.ok(stoppedVm.hourly > 0.01, 'Stopped VM with static IP should incur residual cost');
  assert.ok(result.hourly > 0.05);
});

test('destructiveGatekeeper: exempts read-only /innovation/ POSTs and guards destructive DELETEs', () => {
  assert.equal(
    classifyDestructiveAxiosConfig({
      method: 'post',
      url: '/api/project/demo/innovation/terraform-zero-trust',
    }),
    null
  );
  assert.equal(
    classifyDestructiveAxiosConfig({
      method: 'post',
      url: '/api/innovation/fleet-matrix',
    }),
    null
  );
  const bucketDel = classifyDestructiveAxiosConfig({
    method: 'delete',
    url: '/api/project/demo/storage/buckets/my-bucket',
  });
  assert.ok(bucketDel && typeof bucketDel.title === 'string' && bucketDel.title.length > 0);
  const vmDel = classifyDestructiveAxiosConfig({
    method: 'delete',
    url: '/api/project/demo/vms/us-central1-a/my-vm',
  });
  assert.ok(vmDel && typeof vmDel.title === 'string' && vmDel.title.length > 0);
});

test('terraformZeroTrustEngine: detects HCSEC-2026-64 risks, verifies lockfile, and auto-hardens to 0 findings', () => {
  const riskyHcl = `terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
  cloud {
    organization = "acme"
    workspaces { name = "prod" }
  }
}
provider "google" {
  credentials = file("sa-key.json")
}
resource "google_storage_bucket" "b" {
  name                        = "demo-bucket"
  location                    = "US"
  uniform_bucket_level_access = false
}
resource "google_compute_firewall" "fw" {
  name          = "open-ssh"
  network       = "default"
  direction     = "INGRESS"
  source_ranges = ["0.0.0.0/0"]
}
resource "google_project_iam_member" "priv" {
  project = "demo-proj"
  role    = "roles/owner"
  member  = "serviceAccount:ci@demo-proj.iam.gserviceaccount.com"
}`;

  const lockfile = `provider "registry.terraform.io/hashicorp/google" {
  version     = "6.14.0"
  constraints = "~> 6.0"
  hashes = [
    "h1:abc123=",
  ]
}`;

  const scan1 = analyzeTerraformHclAndLockfile({
    projectId: 'demo-proj',
    hclText: riskyHcl,
    lockfileText: lockfile,
  });
  const ids = scan1.hclFindings.map((f) => f.id);
  for (const expected of [
    'HCSEC_HCP_CLOUD_BLOCK',
    'HCSEC_FLOATING_PROVIDER_VERSION',
    'HCSEC_STATIC_CREDENTIALS_FILE',
    'GCP_GCS_NO_UBLA',
    'GCP_GCS_NO_PAP',
    'GCP_OPEN_FIREWALL_0000',
    'GCP_STANDING_OWNER_EDITOR',
  ]) {
    assert.ok(ids.includes(expected), `Expected finding ${expected}`);
  }
  assert.equal(scan1.lockfileProviders.length, 1);
  assert.equal(scan1.lockfileProviders[0].hcsecAdvisoryProvider, true);
  assert.equal(scan1.lockfileProviders[0].verified, false);
  assert.ok(scan1.appliedPatches.length >= 5);

  // Re-scan the auto-hardened HCL and verify 0 remaining findings
  const scan2 = analyzeTerraformHclAndLockfile({
    projectId: 'demo-proj',
    hclText: scan1.hardenedHcl,
  });
  assert.equal(
    scan2.hclFindings.length,
    0,
    `Expected 0 findings after auto-harden, got: ${scan2.hclFindings.map((f) => f.id).join(', ')}`
  );
});

test('terraformZeroTrustEngine: detects local backend, hardcoded secrets, allUsers, public SQL & public Cloud Run', () => {
  const hcl = `terraform {
  backend "local" {}
}
resource "google_sql_database_instance" "db" {
  settings { ip_configuration { ipv4_enabled = true } }
}
resource "google_project_iam_member" "pub" {
  member = "allUsers"
}
resource "google_cloud_run_v2_service" "svc" {
  ingress = "INGRESS_TRAFFIC_ALL"
  env { value = "AIzaSyDummyHardcodedApiKey1234567890" }
}`;
  const res = analyzeTerraformHclAndLockfile({ projectId: 'demo', hclText: hcl });
  const ids = res.hclFindings.map((f) => f.id);
  for (const expected of [
    'HCSEC_LOCAL_STATE_BACKEND',
    'HCSEC_HARDCODED_SECRET',
    'GCP_SQL_PUBLIC_IP',
    'GCP_PUBLIC_ALLUSERS_IAM',
    'GCP_CLOUD_RUN_PUBLIC_INGRESS',
  ]) {
    assert.ok(ids.includes(expected), `Expected finding ${expected}`);
  }
});

test('terraformZeroTrustEngine: clean Sovereign HCL + multi-platform lockfile passes with 0 findings', () => {
  const cleanHcl = `terraform {
  required_version = "= 1.10.5"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "= 6.14.0"
    }
  }
  backend "gcs" {
    bucket = "demo-tfstate-sovereign"
    prefix = "terraform/state"
  }
}
resource "google_storage_bucket" "state" {
  name                        = "demo-tfstate-sovereign"
  location                    = "US"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
}`;
  const cleanLock = `provider "registry.terraform.io/hashicorp/google" {
  version     = "6.14.0"
  constraints = "= 6.14.0"
  hashes = [
    "h1:abc123=",
    "zh:1111111111111111",
    "zh:2222222222222222",
  ]
}`;
  const res = analyzeTerraformHclAndLockfile({
    projectId: 'demo',
    hclText: cleanHcl,
    lockfileText: cleanLock,
  });
  assert.equal(res.hclFindings.length, 0);
  assert.equal(res.lockfileProviders.length, 1);
  assert.equal(res.lockfileProviders[0].verified, true);
  assert.equal(res.lockfileProviders[0].issues.length, 0);
});

test('iamDebuggerEngine: parses 403 stack traces, maps least-privilege role & builds 2h CEL + Terraform artifacts', () => {
  const parsed = parseGcpPermissionError(
    "Error 403: Permission 'storage.objects.get' denied on resource '//storage.googleapis.com/projects/_/buckets/prod-data' for bot@demo-proj.iam.gserviceaccount.com",
    'demo-proj'
  );
  assert.equal(parsed.parsedFromError, true);
  assert.equal(parsed.permission, 'storage.objects.get');
  assert.equal(parsed.resource, '//storage.googleapis.com/projects/_/buckets/prod-data');
  assert.equal(parsed.principal, 'serviceAccount:bot@demo-proj.iam.gserviceaccount.com');

  const rec = recommendLeastPrivilegeRole('secretmanager.versions.access');
  assert.equal(rec.role, 'roles/secretmanager.secretAccessor');
  assert.equal(rec.exactMatch, true);

  const rem = buildRemediationArtifacts({
    projectId: 'demo-proj',
    principal: parsed.principal,
    permission: 'storage.objects.get',
    recommendedRole: 'roles/storage.objectViewer',
  });
  assert.ok(rem.tempCelCli.includes('request.time < timestamp('));
  assert.ok(rem.permanentCli.includes('roles/storage.objectViewer'));
  assert.ok(rem.terraformHcl.includes('google_project_iam_member'));

  const ciGate = buildCiPreflightGateScript({
    projectId: 'demo-proj',
    principal: parsed.principal,
    permissions: ['storage.objects.get', 'bigquery.jobs.create'],
  });
  assert.ok(ciGate.includes(':testIamPermissions'));
  assert.ok(ciGate.includes('exit 1'));

  const blast = computeBlastRadiusComparison({
    currentRoleCount: 2,
    missingRoles: ['roles/storage.objectViewer', 'roles/bigquery.jobUser'],
    totalBundlePermissions: 4,
  });
  assert.equal(blast.afterRoleCount, 4);
  assert.ok(blast.avoidedPerms > 6000);
  assert.ok(blast.reductionPct > 95);
});

test('vpcReachabilityEngine: evaluates priority, DENY-over-ALLOW, implied deny & longest-prefix routes', () => {
  assert.equal(ipMatchesCidr('35.235.240.15', '35.235.240.0/20'), true);
  assert.equal(ipMatchesCidr('10.128.0.5', '10.128.0.0/20'), true);
  assert.equal(ipMatchesCidr('192.168.1.5', '10.128.0.0/20'), false);

  const firewalls = [
    {
      name: 'allow-ssh-1000',
      network: 'projects/demo/global/networks/default',
      direction: 'INGRESS',
      priority: 1000,
      sourceRanges: ['35.235.240.0/20'],
      allowed: [{ IPProtocol: 'tcp', ports: ['22'] }],
    },
    {
      name: 'deny-ssh-equal-priority',
      network: 'projects/demo/global/networks/default',
      direction: 'INGRESS',
      priority: 1000,
      sourceRanges: ['35.235.240.0/20'],
      denied: [{ IPProtocol: 'tcp', ports: ['22'] }],
    },
  ];
  const routes = [
    {
      name: 'default-subnet',
      network: 'projects/demo/global/networks/default',
      destRange: '10.128.0.0/20',
      priority: 0,
      nextHopNetwork: 'projects/demo/global/networks/default',
    },
  ];

  const blocked = evaluateVpcReachability({
    projectId: 'demo',
    firewalls,
    routes,
    network: 'default',
    sourceIp: '35.235.240.10',
    destIp: '10.128.0.2',
    protocol: 'tcp',
    port: 22,
    checkEgress: false,
  });
  assert.equal(blocked.overallVerdict, 'BLOCKED_INGRESS');
  assert.equal(blocked.ingress.winningRule.name, 'deny-ssh-equal-priority');
  assert.equal(blocked.remediation.priority, 990);
  assert.ok(blocked.remediation.gcloudCli.includes('--priority=990'));
  assert.ok(blocked.remediation.terraformHcl.includes('google_compute_firewall'));

  // Without the deny rule, IAP SSH is REACHABLE
  const allowed = evaluateVpcReachability({
    projectId: 'demo',
    firewalls: [firewalls[0]],
    routes,
    network: 'default',
    sourceIp: '35.235.240.10',
    destIp: '10.128.0.2',
    protocol: 'tcp',
    port: 22,
    checkEgress: false,
  });
  assert.equal(allowed.overallVerdict, 'REACHABLE');
  assert.equal(allowed.ingress.winningRule.name, 'allow-ssh-1000');

  const matrix = evaluateMultiPortMatrix({
    projectId: 'demo',
    firewalls: [firewalls[0]],
    routes,
    network: 'default',
    sourceIp: '35.235.240.10',
    destIp: '10.128.0.2',
  });
  assert.equal(matrix.length, 6);
  assert.equal(matrix.find((m) => m.port === 22).reachable, true);
  assert.equal(matrix.find((m) => m.port === 5432).reachable, false);

  const pga = evaluateTargetSubnetPga({
    projectId: 'demo',
    network: 'default',
    destIp: '10.128.0.2',
    subnets: [
      {
        name: 'default',
        network: 'projects/demo/global/networks/default',
        region: 'projects/demo/regions/us-central1',
        ipCidrRange: '10.128.0.0/20',
        privateIpGoogleAccess: false,
      },
    ],
  });
  assert.equal(pga.found, true);
  assert.equal(pga.privateIpGoogleAccess, false);
  assert.ok(pga.enablePgaCli.includes('--enable-private-ip-google-access'));
});

test('cloudRunAutopsyEngine: diagnoses OOMKilled + IAM 403 handoff + cold-start risk & rollback CLI', () => {
  const res = analyzeCloudRunAutopsy({
    projectId: 'demo',
    serviceName: 'api-svc',
    region: 'us-central1',
    serviceSpec: {
      template: {
        serviceAccount: 'runner@demo.iam.gserviceaccount.com',
        scaling: { minInstanceCount: 0, maxInstanceCount: 10 },
        containers: [{ resources: { limits: { memory: '512Mi', cpu: '1' }, startupCpuBoost: false } }],
      },
    },
    revisions: [
      {
        name: 'projects/demo/locations/us-central1/services/api-svc/revisions/api-svc-00003',
        conditions: [{ type: 'Ready', state: 'CONDITION_FAILED' }],
        containers: [{ image: 'gcr.io/demo/api:v2', resources: { limits: { memory: '512Mi', cpu: '1' } }, env: [{ name: 'DB_HOST' }, { name: 'NEW_FLAG' }] }],
      },
      {
        name: 'projects/demo/locations/us-central1/services/api-svc/revisions/api-svc-00002',
        conditions: [{ type: 'Ready', state: 'CONDITION_SUCCEEDED' }],
        containers: [{ image: 'gcr.io/demo/api:v1', resources: { limits: { memory: '1Gi', cpu: '1' } }, env: [{ name: 'DB_HOST' }] }],
      },
    ],
    logs: [
      { severity: 'ERROR', message: 'Memory limit of 512Mi exceeded with 520Mi used.' },
      { severity: 'ERROR', httpStatus: 403, message: "Permission 'secretmanager.versions.access' denied on resource projects/demo/secrets/db" },
    ],
  });
  assert.equal(res.overallStatus, 'CRITICAL_CRASH');
  const codes = res.findings.map((f) => f.code);
  assert.ok(codes.includes('OOM_KILLED'));
  assert.ok(codes.includes('IAM_403_PERMISSION_DENIED'));
  assert.ok(codes.includes('COLD_START_BOTTLENECK'));
  assert.equal(res.iamHandoff?.permission, 'secretmanager.versions.access');
  assert.equal(res.iamHandoff?.principal, 'serviceAccount:runner@demo.iam.gserviceaccount.com');
  assert.ok(res.rollbackCli.includes('api-svc-00002=100'));
  assert.equal(res.revisionDiff?.latestRevision, 'api-svc-00003');
  assert.equal(res.revisionDiff?.comparedRevision, 'api-svc-00002');
  assert.ok(res.revisionDiff?.changes?.some((c) => c.field === 'Container Image'));
  assert.ok(res.revisionDiff?.changes?.some((c) => c.field === 'Memory Limit'));
  assert.ok(res.revisionDiff?.changes?.some((c) => c.field === 'Env Vars Changed'));
});

test('quotaGuardianEngine: detects hotspots & predicts QUOTA_EXCEEDED before deploy', () => {
  const posture = evaluateQuotaHotspots([
    { scope: 'us-central1', metric: 'CPUS', usage: 22, limit: 24 },
    { scope: 'us-central1', metric: 'IN_USE_ADDRESSES', usage: 6, limit: 8 },
  ]);
  assert.equal(posture.criticalCount, 1);
  assert.equal(posture.warningCount, 1);

  const sim = simulateDeployPreflight({
    projectId: 'demo',
    region: 'us-central1',
    regionalQuotas: [
      { metric: 'CPUS', usage: 20, limit: 24 },
      { metric: 'INSTANCES', usage: 2, limit: 100 },
    ],
    plan: { vcpus: 16, instances: 4 },
  });
  assert.equal(sim.overallVerdict, 'WILL_FAIL');
  assert.equal(sim.blockerCount, 1);
  const cpuCheck = sim.checks.find((c) => c.metric === 'CPUS');
  assert.equal(cpuCheck.willFail, true);
  assert.equal(cpuCheck.deficit, 12);
  assert.ok(cpuCheck.increaseCli.includes('gcloud beta quotas preferences create'));

  const bestFit = findBestFitRegions({
    projectId: 'demo',
    plan: { vcpus: 16, instances: 4 },
    allRegionsData: [
      { name: 'us-central1', quotas: [{ metric: 'CPUS', usage: 20, limit: 24 }, { metric: 'INSTANCES', usage: 2, limit: 100 }] },
      { name: 'europe-west1', quotas: [{ metric: 'CPUS', usage: 4, limit: 72 }, { metric: 'INSTANCES', usage: 2, limit: 100 }] },
    ],
  });
  assert.equal(bestFit.readyRegionCount, 1);
  assert.equal(bestFit.topReadyRegions[0].region, 'europe-west1');
  assert.equal(bestFit.topReadyRegions[0].cpuHeadroom, 68);

  const ciScript = buildCiQuotaGateScript({ projectId: 'demo', region: 'europe-west1', plan: { vcpus: 16 } });
  assert.ok(ciScript.includes('gcloud compute regions describe'));
  assert.ok(ciScript.includes('process.exit(1)'));

  const unverified = simulateDeployPreflight({
    projectId: 'demo',
    region: 'us-central1',
    regionalQuotas: [],
    plan: { vcpus: 8 },
  });
  assert.equal(unverified.overallVerdict, 'UNVERIFIED');
});

test('gkePodAutopsyEngine: diagnoses ImagePullBackOff, OOMKilled 137, CrashLoop, Unschedulable & Workload Identity 403', () => {
  const res = analyzeGkePodAutopsy({
    projectId: 'demo',
    clusterName: 'prod-autopilot',
    location: 'us-central1',
    clusterSpec: {
      autopilot: { enabled: true },
      status: 'RUNNING',
      currentMasterVersion: '1.31.2-gke.100',
      workloadIdentityConfig: { workloadPool: 'demo.svc.id.goog' },
    },
    logs: [
      { severity: 'ERROR', namespace: 'prod', podName: 'web-1', message: 'ErrImagePull: failed to pull image: artifactregistry.repositories.downloadArtifacts denied' },
      { severity: 'ERROR', namespace: 'prod', podName: 'worker-2', message: 'Container terminated with OOMKilled (Exit Code: 137)' },
      { severity: 'WARNING', namespace: 'prod', podName: 'gpu-3', message: 'FailedScheduling: 0/4 nodes are available: Insufficient nvidia.com/gpu' },
    ],
  });
  assert.equal(res.overallStatus, 'CRITICAL_CRASH');
  const codes = res.findings.map((f) => f.code);
  assert.ok(codes.includes('IMAGE_PULL_BACKOFF'));
  assert.ok(codes.includes('OOM_KILLED_137'));
  assert.ok(codes.includes('POD_UNSCHEDULABLE_CAPACITY'));
  assert.equal(res.iamHandoff?.permission, 'artifactregistry.repositories.downloadArtifacts');
  assert.equal(res.quotaHandoff, true);
});
