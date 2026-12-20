import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildCleanStudioPath,
  readUrlNavigationParams,
} from '../../src/utils/urlRouter.js';
import { calculateLiveBurnRate } from '../../src/utils/burnRate.js';
import { classifyDestructiveAxiosConfig } from '../../src/utils/destructiveGatekeeper.js';
import { analyzeTerraformHclAndLockfile } from '../../server/terraformZeroTrustEngine.js';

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
});

test('burnRate: accurately computes running, Spot, stopped residual disk & scale-to-zero Cloud Run', () => {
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
      { name: 'vm-stop', status: 'TERMINATED', machineType: 'e2-medium', diskSizeGb: 20, staticExternalIp: true },
    ]
  );
  assert.equal(result.breakdown.length, 4);
  const idleRun = result.breakdown.find((b) => b.name === 'idle-api');
  const stoppedVm = result.breakdown.find((b) => b.name === 'vm-stop');
  assert.equal(idleRun.hourly, 0);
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
  const guarded = classifyDestructiveAxiosConfig({
    method: 'delete',
    url: '/api/project/demo/storage/buckets/my-bucket',
  });
  assert.ok(guarded && typeof guarded.title === 'string' && guarded.title.length > 0);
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

  // Re-scan the auto-hardened HCL and verify 0 remaining findings!
  const scan2 = analyzeTerraformHclAndLockfile({
    projectId: 'demo-proj',
    hclText: scan1.hardenedHcl,
  });
  assert.equal(scan2.hclFindings.length, 0, `Expected 0 findings after auto-harden, got: ${scan2.hclFindings.map((f) => f.id).join(', ')}`);
});
