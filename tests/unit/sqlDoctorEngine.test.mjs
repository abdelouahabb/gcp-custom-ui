import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnoseSqlAndSpannerHealth } from '../../server/sqlDoctorEngine.js';

const BASE_PG_INSTANCE = {
  name: 'prod-orders-pg',
  region: 'us-central1',
  databaseVersion: 'POSTGRES_16',
  state: 'RUNNABLE',
  connectionName: 'demo-proj:us-central1:prod-orders-pg',
  settings: {
    tier: 'db-custom-2-7680',
    dataDiskSizeGb: '100',
    storageAutoResize: true,
    databaseFlags: [{ name: 'max_connections', value: '200' }],
    ipConfiguration: {
      privateNetwork: 'projects/demo-proj/global/networks/prod-vpc',
      ipv4Enabled: false,
    },
  },
};

test('1. CONNECTION_POOL_SATURATION: detects too many clients log & high connection pool utilization', () => {
  const res = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 45, memoryPct: 60, diskPct: 40, connections: 196, maxConnections: 200 },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'FATAL: sorry, too many clients already (remaining connection slots are reserved)',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'CONNECTION_POOL_SATURATION');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.vitals.connectionPct, 98);
  assert.match(res.remediationCli, /gcloud sql instances patch prod-orders-pg --database-flags=max_connections=/);
  assert.match(res.terraformHcl, /google_sql_database_instance/);
  assert.ok(res.diagnosticQueries.some((q) => q.sql.includes('pg_stat_activity')));
});

test('2. LOCK_CONTENTION_OR_DEADLOCK: detects Postgres deadlock & Spanner ABORTED lock contention', () => {
  const pgRes = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 55, memoryPct: 52, diskPct: 38, connections: 80, maxConnections: 200 },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'ERROR: deadlock detected — Process 1421 waits for ShareLock on transaction 99210; idle in transaction',
      },
    ],
  });

  assert.equal(pgRes.rootCauseCode, 'LOCK_CONTENTION_OR_DEADLOCK');
  assert.equal(pgRes.severity, 'CRITICAL');
  assert.match(pgRes.remediationCli, /idle_in_transaction_session_timeout=30000/);
  assert.ok(pgRes.diagnosticQueries.some((q) => q.sql.includes('pg_locks')));

  const spannerRes = diagnoseSqlAndSpannerHealth({
    engineType: 'SPANNER',
    projectId: 'demo-proj',
    instance: {
      name: 'projects/demo-proj/instances/ledger-spanner',
      config: 'projects/demo-proj/instanceConfigs/regional-us-central1',
      processingUnits: 200,
      state: 'READY',
    },
    metrics: { cpuPct: 62, diskPct: 30, connections: 40 },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'ABORTED: Transaction aborted due to lock contention on hot row key',
      },
    ],
  });

  assert.equal(spannerRes.rootCauseCode, 'LOCK_CONTENTION_OR_DEADLOCK');
  assert.equal(spannerRes.instanceSummary.dialect, 'SPANNER');
  assert.ok(spannerRes.diagnosticQueries.some((q) => q.sql.includes('SPANNER_SYS.LOCK_STATS_TOP_MINUTE')));
  assert.match(spannerRes.remediationCli, /gcloud spanner databases execute-sql/);
});

test('3. CPU_OR_MEMORY_EXHAUSTION: detects CPU >= 85% and Memory >= 85% / OOM', () => {
  const cpuRes = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 92.4, memoryPct: 65, diskPct: 45, connections: 90, maxConnections: 200 },
    logEntries: [],
  });

  assert.equal(cpuRes.rootCauseCode, 'CPU_OR_MEMORY_EXHAUSTION');
  assert.equal(cpuRes.severity, 'CRITICAL');
  assert.match(cpuRes.remediationCli, /gcloud sql instances patch prod-orders-pg --tier=db-custom-4-15360/);
  assert.match(cpuRes.terraformHcl, /db-custom-4-15360/);

  const oomRes = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 48, memoryPct: 94.1, diskPct: 40, connections: 70, maxConnections: 200 },
    logEntries: [{ severity: 'ERROR', message: 'FATAL: out of memory (OOMKilled)' }],
  });
  assert.equal(oomRes.rootCauseCode, 'CPU_OR_MEMORY_EXHAUSTION');
  assert.match(oomRes.title, /Memory Exhaustion/i);
});

test('4. DISK_STORAGE_CRITICAL: detects disk >= 85%, No space left on device, and disabled auto-resize', () => {
  const res = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: {
      ...BASE_PG_INSTANCE,
      settings: {
        ...BASE_PG_INSTANCE.settings,
        storageAutoResize: false,
      },
    },
    metrics: { cpuPct: 35, memoryPct: 50, diskPct: 91.5, connections: 40, maxConnections: 200 },
    logEntries: [
      {
        severity: 'CRITICAL',
        message: 'PANIC: could not write to file pg_wal/000001: No space left on device',
      },
    ],
  });

  assert.equal(res.rootCauseCode, 'DISK_STORAGE_CRITICAL');
  assert.equal(res.severity, 'CRITICAL');
  assert.equal(res.vitals.storageAutoResize, false);
  assert.match(res.remediationCli, /--storage-auto-increase/);
  assert.match(res.terraformHcl, /disk_autoresize = true/);
});

test('5. IAM_OR_NETWORK_AUTH_FAILURE: emits IAM Debugger handoff for 403 and VPC Debugger handoff for private-IP timeout', () => {
  const iamRes = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 20, memoryPct: 30, diskPct: 25, connections: 5, maxConnections: 200 },
    logEntries: [
      {
        severity: 'ERROR',
        message:
          'Cloud SQL Auth Proxy: Error 403 PERMISSION_DENIED: api-sa@demo-proj.iam.gserviceaccount.com lacks cloudsql.instances.connect (missing roles/cloudsql.client)',
      },
    ],
  });

  assert.equal(iamRes.rootCauseCode, 'IAM_OR_NETWORK_AUTH_FAILURE');
  assert.equal(iamRes.severity, 'CRITICAL');
  assert.equal(iamRes.handoff?.studio, 'SOVEREIGN_STUDIO');
  assert.equal(iamRes.handoff?.subTab, 'IAM_DEBUGGER');
  assert.equal(iamRes.handoff?.permission, 'cloudsql.instances.connect');
  assert.equal(iamRes.handoff?.principal, 'serviceAccount:api-sa@demo-proj.iam.gserviceaccount.com');
  assert.match(iamRes.remediationCli, /roles\/cloudsql\.client/);

  const vpcRes = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 18, memoryPct: 28, diskPct: 25, connections: 0, maxConnections: 200 },
    logEntries: [
      {
        severity: 'ERROR',
        message: 'dial tcp 10.24.0.5:5432: i/o timeout — private-ip VPC unreachable',
      },
    ],
  });

  assert.equal(vpcRes.rootCauseCode, 'IAM_OR_NETWORK_AUTH_FAILURE');
  assert.equal(vpcRes.handoff?.studio, 'VPC_NETWORKS');
  assert.equal(vpcRes.handoff?.subTab, 'REACHABILITY_DEBUGGER');
  assert.equal(vpcRes.handoff?.port, 5432);
  assert.equal(vpcRes.handoff?.checkEgress, true);
});

test('6. HEALTHY_BASELINE: returns INFO severity and diagnostic SQL when all vitals are nominal', () => {
  const res = diagnoseSqlAndSpannerHealth({
    engineType: 'CLOUD_SQL',
    projectId: 'demo-proj',
    instance: BASE_PG_INSTANCE,
    metrics: { cpuPct: 24.5, memoryPct: 41.2, diskPct: 33.0, connections: 32, maxConnections: 200 },
    logEntries: [{ severity: 'INFO', message: 'checkpoint complete: wrote 128 buffers' }],
  });

  assert.equal(res.rootCauseCode, 'HEALTHY_BASELINE');
  assert.equal(res.severity, 'INFO');
  assert.equal(res.handoff, null);
  assert.ok(res.diagnosticQueries.length >= 3);
  assert.match(res.remediationCli, /gcloud sql instances describe prod-orders-pg/);
});
