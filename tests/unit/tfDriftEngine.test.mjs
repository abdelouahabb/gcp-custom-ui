import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTerraformStateV4,
  parseTerraformLock,
  normalizeLiveGcpResources,
  computeClickOpsDrift,
} from '../../server/tfDriftEngine.js';

test('parseTerraformStateV4 extracts managed GCP resources and redacts secrets deeply', () => {
  const sampleState = {
    version: 4,
    terraform_version: '1.9.5',
    serial: 42,
    lineage: 'abc-123-lineage',
    resources: [
      {
        mode: 'data',
        type: 'google_storage_bucket',
        name: 'ignored_data_source',
        instances: [{ attributes: { name: 'data-only-bucket', location: 'US' } }],
      },
      {
        mode: 'managed',
        type: 'google_compute_instance',
        name: 'app_vm',
        instances: [
          {
            attributes: {
              name: 'prod-web-01',
              project: 'acme-prod',
              zone: 'us-central1-a',
              machine_type: 'e2-standard-4',
              current_status: 'RUNNING',
              deletion_protection: true,
              metadata: {
                db_password: 'super-secret-password-123',
                ssh_private_key: '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBg==\n-----END PRIVATE KEY-----',
              },
            },
          },
        ],
      },
      {
        mode: 'managed',
        module: 'module.storage',
        type: 'google_storage_bucket',
        name: 'data',
        instances: [
          {
            index_key: 'logs',
            attributes: {
              name: 'acme-prod-logs',
              location: 'us',
              storage_class: 'STANDARD',
              uniform_bucket_level_access: true,
              public_access_prevention: 'enforced',
            },
          },
        ],
      },
      {
        mode: 'managed',
        type: 'google_sql_database_instance',
        name: 'primary_db',
        instances: [
          {
            attributes: {
              name: 'pg-primary',
              region: 'us-central1',
              database_version: 'POSTGRES_16',
              root_password: 'never-leak-this-password',
              deletion_protection: true,
              settings: [{ tier: 'db-custom-2-7680' }],
            },
          },
        ],
      },
      {
        mode: 'managed',
        type: 'google_project_iam_member',
        name: 'unsupported_type',
        instances: [{ attributes: { role: 'roles/viewer' } }],
      },
    ],
  };

  const parsed = parseTerraformStateV4(sampleState);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.version, 4);
  assert.equal(parsed.terraformVersion, '1.9.5');
  assert.equal(parsed.serial, 42);
  assert.equal(parsed.totalManagedCount, 4);
  assert.equal(parsed.unsupportedCount, 1);
  assert.equal(parsed.resources.length, 3);

  const vm = parsed.resources.find((r) => r.tfType === 'google_compute_instance');
  assert.ok(vm);
  assert.equal(vm.tfAddress, 'google_compute_instance.app_vm');
  assert.equal(vm.resourceName, 'prod-web-01');
  assert.equal(vm.location, 'us-central1-a');
  assert.equal(vm.trackedAttributes.machineType, 'e2-standard-4');
  assert.equal(vm.sanitizedAttributes.metadata.db_password, '[REDACTED]');
  assert.equal(vm.sanitizedAttributes.metadata.ssh_private_key, '[REDACTED]');

  const bucket = parsed.resources.find((r) => r.tfType === 'google_storage_bucket');
  assert.ok(bucket);
  assert.equal(bucket.tfAddress, 'module.storage.google_storage_bucket.data["logs"]');
  assert.equal(bucket.trackedAttributes.location, 'US');
  assert.equal(bucket.trackedAttributes.uniformBucketLevelAccess, true);

  const sql = parsed.resources.find((r) => r.tfType === 'google_sql_database_instance');
  assert.ok(sql);
  assert.equal(sql.sanitizedAttributes.root_password, '[REDACTED]');
  assert.equal(sql.trackedAttributes.tier, 'db-custom-2-7680');

  const bad = parseTerraformStateV4('{ not valid json');
  assert.equal(bad.ok, false);
  assert.match(bad.error, /Invalid Terraform state JSON/i);
});

test('parseTerraformLock computes age, flags stale locks (>30m), and emits safe force-unlock CLI', () => {
  const nowMs = Date.parse('2026-12-21T12:00:00Z');

  const staleLock = parseTerraformLock(
    JSON.stringify({
      ID: '1703152800-lock-uuid-99',
      Operation: 'OperationTypeApply',
      Info: 'CI pipeline #404',
      Who: 'github-actions@runner-07',
      Version: '1.9.5',
      Created: '2026-12-21T11:15:00Z',
      Path: 'acme-tfstate/prod/default.tfstate',
    }),
    { nowMs }
  );

  assert.equal(staleLock.locked, true);
  assert.equal(staleLock.id, '1703152800-lock-uuid-99');
  assert.equal(staleLock.who, 'github-actions@runner-07');
  assert.equal(staleLock.ageMinutes, 45);
  assert.equal(staleLock.isStale, true);
  assert.equal(staleLock.forceUnlockCli, 'terraform force-unlock 1703152800-lock-uuid-99');

  const freshLock = parseTerraformLock(
    {
      ID: 'fresh-lock-1; rm -rf /',
      Operation: 'OperationTypePlan',
      Who: 'dev@laptop',
      Created: '2026-12-21T11:50:00Z',
    },
    { nowMs }
  );

  assert.equal(freshLock.locked, true);
  assert.equal(freshLock.ageMinutes, 10);
  assert.equal(freshLock.isStale, false);
  // Shell metacharacters must be stripped from force-unlock CLI
  assert.ok(!freshLock.forceUnlockCli.includes(';'));
  assert.ok(!freshLock.forceUnlockCli.includes('/'));

  const empty = parseTerraformLock(null);
  assert.equal(empty.locked, false);
});

test('computeClickOpsDrift classifies CLICK_OPS_DRIFT, UNMANAGED_SHADOW, ORPHANED_STATE, and IN_SYNC', () => {
  const state = parseTerraformStateV4({
    version: 4,
    terraform_version: '1.9.5',
    serial: 12,
    resources: [
      {
        mode: 'managed',
        type: 'google_compute_instance',
        name: 'web',
        instances: [
          {
            attributes: {
              name: 'web-01',
              zone: 'us-central1-a',
              machine_type: 'e2-medium',
              current_status: 'RUNNING',
              deletion_protection: false,
            },
          },
        ],
      },
      {
        mode: 'managed',
        type: 'google_storage_bucket',
        name: 'assets',
        instances: [
          {
            attributes: {
              name: 'acme-assets',
              location: 'US',
              storage_class: 'STANDARD',
              uniform_bucket_level_access: true,
              public_access_prevention: 'enforced',
            },
          },
        ],
      },
      {
        mode: 'managed',
        type: 'google_cloud_run_v2_service',
        name: 'api',
        instances: [
          {
            attributes: {
              name: 'payments-api',
              location: 'us-central1',
              ingress: 'INGRESS_TRAFFIC_INTERNAL_ONLY',
            },
          },
        ],
      },
      {
        mode: 'managed',
        type: 'google_compute_firewall',
        name: 'deleted_rule',
        instances: [
          {
            attributes: {
              name: 'legacy-allow-8080',
              network: 'default',
              direction: 'INGRESS',
              priority: 1000,
              disabled: false,
              source_ranges: ['10.0.0.0/8'],
            },
          },
        ],
      },
    ],
  });

  const live = normalizeLiveGcpResources({
    projectId: 'acme-prod',
    vms: [
      {
        name: 'web-01',
        zone: 'https://www.googleapis.com/compute/v1/projects/acme-prod/zones/us-central1-a',
        machineType: 'https://www.googleapis.com/compute/v1/projects/acme-prod/zones/us-central1-a/machineTypes/n2-standard-8',
        status: 'STOPPED',
        deletionProtection: false,
      },
    ],
    buckets: [
      {
        name: 'acme-assets',
        location: 'US',
        storageClass: 'STANDARD',
        iamConfiguration: {
          uniformBucketLevelAccess: { enabled: true },
          publicAccessPrevention: 'enforced',
        },
      },
      {
        name: 'shadow-clickops-bucket',
        location: 'EUROPE-WEST1',
        storageClass: 'STANDARD',
        iamConfiguration: {
          uniformBucketLevelAccess: { enabled: false },
          publicAccessPrevention: 'inherited',
        },
      },
    ],
    cloudRunServices: [
      {
        name: 'projects/acme-prod/locations/us-central1/services/payments-api',
        ingress: 'INGRESS_TRAFFIC_ALL',
      },
    ],
    firewalls: [],
  });

  const drift = computeClickOpsDrift({
    stateResources: state.resources,
    liveResources: live,
    projectId: 'acme-prod',
    stateMeta: { bucket: 'acme-tfstate', object: 'prod/default.tfstate', terraformVersion: '1.9.5', serial: 12 },
  });

  assert.equal(drift.summary.driftedCount, 2); // web-01 + payments-api
  assert.equal(drift.summary.inSyncCount, 1); // acme-assets
  assert.equal(drift.summary.shadowCount, 1); // shadow-clickops-bucket
  assert.equal(drift.summary.orphanedCount, 1); // legacy-allow-8080
  // 1 in sync out of (4 live + 1 orphan = 5) => 20%
  assert.equal(drift.driftScorePct, 20);

  const vmDrift = drift.items.find((i) => i.resourceName === 'web-01');
  assert.equal(vmDrift.category, 'CLICK_OPS_DRIFT');
  assert.ok(vmDrift.diffs.some((d) => d.attribute === 'machineType' && d.stateValue === 'e2-medium' && d.liveValue === 'n2-standard-8'));
  assert.ok(vmDrift.diffs.some((d) => d.attribute === 'status' && d.stateValue === 'RUNNING' && d.liveValue === 'STOPPED'));

  const runDrift = drift.items.find((i) => i.resourceName === 'payments-api');
  assert.equal(runDrift.category, 'CLICK_OPS_DRIFT');
  assert.equal(runDrift.severity, 'CRITICAL');
  assert.ok(runDrift.diffs.some((d) => d.attribute === 'ingress' && d.liveValue === 'INGRESS_TRAFFIC_ALL'));

  const shadow = drift.items.find((i) => i.resourceName === 'shadow-clickops-bucket');
  assert.equal(shadow.category, 'UNMANAGED_SHADOW');
  assert.match(shadow.importBlockHcl, /import\s*\{/);
  assert.match(shadow.importBlockHcl, /to\s*=\s*google_storage_bucket\.shadow_clickops_bucket/);
  assert.match(shadow.importBlockHcl, /id\s*=\s*"acme-prod\/shadow-clickops-bucket"/);
  assert.equal(shadow.importCli, 'terraform import google_storage_bucket.shadow_clickops_bucket "acme-prod/shadow-clickops-bucket"');

  const orphan = drift.items.find((i) => i.resourceName === 'legacy-allow-8080');
  assert.equal(orphan.category, 'ORPHANED_STATE');
  assert.equal(orphan.remediation.stateRmCli, "terraform state rm 'google_compute_firewall.deleted_rule'");
  assert.equal(orphan.remediation.refreshOnlyCli, 'terraform plan -refresh-only');

  const synced = drift.items.find((i) => i.resourceName === 'acme-assets');
  assert.equal(synced.category, 'IN_SYNC');
  assert.equal(synced.diffs.length, 0);

  // Compiled reconciliation.tf and PR Markdown report
  assert.match(drift.reconciliationTf, /import\s*\{/);
  assert.match(drift.reconciliationTf, /google_storage_bucket\.shadow_clickops_bucket/);
  assert.match(drift.reconciliationTf, /terraform state rm 'google_compute_firewall\.deleted_rule'/);
  assert.match(drift.prDriftReportMd, /# Terraform Remote State & Click-Ops Drift Report/);
  assert.match(drift.prDriftReportMd, /payments-api/);
  assert.match(drift.prDriftReportMd, /shadow-clickops-bucket/);
});
