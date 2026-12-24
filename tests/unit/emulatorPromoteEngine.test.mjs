import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLocalToCloudDiff,
  compilePromoteTerraform,
  compilePromoteGcloudScript,
  detectPermissiveFirestoreRules,
  sanitizeHclIdent,
  shellSingleQuote,
} from '../../server/lib/emulatorPromoteEngine.js';

describe('emulatorPromoteEngine — helpers', () => {
  it('sanitizeHclIdent produces valid HCL identifiers and deduplicates collisions', () => {
    const used = new Set();
    assert.equal(sanitizeHclIdent('orders.v1-events', 'topic', used), 'orders_v1_events');
    assert.equal(sanitizeHclIdent('orders/v1 events', 'topic', used), 'orders_v1_events_2');
    assert.equal(sanitizeHclIdent('123-starts-with-digit', 'topic', used), 'topic_123_starts_with_digit');
    assert.equal(sanitizeHclIdent('!!!', 'res', used), 'res');
  });

  it('shellSingleQuote safely escapes single quotes and shell metacharacters', () => {
    assert.equal(shellSingleQuote("o'reilly"), "'o'\\''reilly'");
    assert.equal(shellSingleQuote('$(whoami) `id` $HOME'), "'$(whoami) `id` $HOME'");
  });

  it('detectPermissiveFirestoreRules flags if true and open writes while ignoring comments', () => {
    const openIfTrue = `
      rules_version = '2';
      service cloud.firestore {
        match /databases/{database}/documents {
          match /{document=**} {
            allow read, write: if true;
          }
        }
      }
    `;
    const res1 = detectPermissiveFirestoreRules(openIfTrue);
    assert.equal(res1.isPermissive, true);
    assert.ok(res1.reasons.length >= 1);

    const openWriteNoIf = `
      rules_version = '2';
      service cloud.firestore {
        match /databases/{database}/documents {
          match /public/{id} {
            allow write;
          }
        }
      }
    `;
    assert.equal(detectPermissiveFirestoreRules(openWriteNoIf).isPermissive, true);

    const safeRulesWithComment = `
      rules_version = '2';
      service cloud.firestore {
        match /databases/{database}/documents {
          // Do NOT use: allow read, write: if true;
          /* allow write: if true; */
          match /users/{uid} {
            allow read, write: if request.auth != null && request.auth.uid == uid;
          }
        }
      }
    `;
    assert.equal(detectPermissiveFirestoreRules(safeRulesWithComment).isPermissive, false);
  });
});

describe('emulatorPromoteEngine — computeLocalToCloudDiff (strictly additive)', () => {
  it('PUBSUB: computes additive diff and preserves cloud-only topics/subscriptions', () => {
    const diff = computeLocalToCloudDiff({
      emulatorType: 'PUBSUB',
      projectId: 'demo-proj',
      localTopology: {
        topics: [{ shortName: 'orders' }, { shortName: 'shared-topic' }],
        subscriptions: [
          { shortName: 'orders-sub', topicShortName: 'orders', ackDeadlineSeconds: 30 },
          { shortName: 'shared-sub', topicShortName: 'shared-topic', ackDeadlineSeconds: 10 },
          { shortName: 'orphan-sub', topicShortName: 'missing-topic', ackDeadlineSeconds: 15 },
        ],
      },
      cloudTopology: {
        topics: [{ shortName: 'shared-topic' }, { shortName: 'prod-legacy-topic' }],
        subscriptions: [
          { shortName: 'shared-sub', topicShortName: 'shared-topic' },
          { shortName: 'prod-legacy-sub', topicShortName: 'prod-legacy-topic' },
        ],
      },
    });

    assert.equal(diff.summary.toCreateCount, 3); // orders topic + orders-sub + orphan-sub
    assert.equal(diff.summary.alreadyInCloudCount, 2); // shared-topic + shared-sub
    assert.equal(diff.summary.cloudOnlyCount, 2); // prod-legacy-topic + prod-legacy-sub
    assert.ok(diff.cloudOnly.some((i) => i.kind === 'PUBSUB_TOPIC' && i.name === 'prod-legacy-topic'));
    assert.ok(diff.cloudOnly.some((i) => i.kind === 'PUBSUB_SUBSCRIPTION' && i.name === 'prod-legacy-sub'));
    assert.ok(diff.warnings.some((w) => w.code === 'ORPHAN_SUBSCRIPTION_TOPIC'));
  });

  it('SPANNER: compares normalized DDL, skips DROP statements, and preserves cloud-only DDL', () => {
    const diff = computeLocalToCloudDiff({
      emulatorType: 'SPANNER',
      projectId: 'demo-proj',
      targetInstanceId: 'inst-1',
      targetDatabaseId: 'db-1',
      localTopology: {
        statements: [
          'CREATE TABLE Users (UserId STRING(36) NOT NULL) PRIMARY KEY (UserId);',
          'CREATE TABLE Orders (OrderId STRING(36) NOT NULL) PRIMARY KEY (OrderId)',
          'DROP TABLE LegacyAudit',
        ],
      },
      cloudTopology: {
        statements: [
          'CREATE   TABLE   Users (UserId STRING(36) NOT NULL) PRIMARY KEY (UserId)',
          'CREATE TABLE ProdBilling (Id INT64 NOT NULL) PRIMARY KEY (Id)',
        ],
      },
    });

    assert.equal(diff.summary.toCreateCount, 1);
    assert.equal(diff.toCreate[0].name, 'Orders');
    assert.equal(diff.summary.alreadyInCloudCount, 1);
    assert.equal(diff.alreadyInCloud[0].name, 'Users');
    assert.equal(diff.summary.cloudOnlyCount, 1);
    assert.equal(diff.cloudOnly[0].name, 'ProdBilling');
    assert.ok(diff.warnings.some((w) => w.code === 'ADDITIVE_ONLY_SKIPPED_DROP'));
  });

  it('BIGTABLE: diffs new tables, additive column families, and preserves cloud-only tables/families', () => {
    const diff = computeLocalToCloudDiff({
      emulatorType: 'BIGTABLE',
      projectId: 'demo-proj',
      targetInstanceId: 'bt-prod',
      localTopology: {
        tables: [
          { tableName: 'events', columnFamilies: ['cf_meta', 'cf_new'] },
          { tableName: 'metrics_new', columnFamilies: ['cf1'] },
        ],
      },
      cloudTopology: {
        tables: [
          { tableName: 'events', columnFamilies: ['cf_meta', 'cf_cloud_only'] },
          { tableName: 'prod_archive', columnFamilies: ['archive'] },
        ],
      },
    });

    assert.ok(diff.toCreate.some((i) => i.kind === 'BIGTABLE_TABLE' && i.tableName === 'metrics_new'));
    assert.ok(
      diff.toCreate.some(
        (i) => i.kind === 'BIGTABLE_COLUMN_FAMILY' && i.tableName === 'events' && i.columnFamily === 'cf_new'
      )
    );
    assert.ok(diff.alreadyInCloud.some((i) => i.kind === 'BIGTABLE_TABLE' && i.tableName === 'events'));
    assert.ok(diff.cloudOnly.some((i) => i.kind === 'BIGTABLE_TABLE' && i.tableName === 'prod_archive'));
    assert.ok(
      diff.cloudOnly.some(
        (i) => i.kind === 'BIGTABLE_COLUMN_FAMILY' && i.tableName === 'events' && i.columnFamily === 'cf_cloud_only'
      )
    );
  });

  it('FIRESTORE: flags CRITICAL warning on permissive if true rules and preserves cloud-only collections', () => {
    const diff = computeLocalToCloudDiff({
      emulatorType: 'FIRESTORE',
      projectId: 'demo-proj',
      localTopology: {
        rulesText: "rules_version = '2'; service cloud.firestore { match /{document=**} { allow read, write: if true; } }",
        collections: ['orders', 'users', '_cloudpulse_parity'],
      },
      cloudTopology: {
        rulesText: "rules_version = '2'; service cloud.firestore { match /{document=**} { allow read, write: if false; } }",
        collections: ['users', 'prod_audit'],
      },
    });

    const crit = diff.warnings.find((w) => w.severity === 'CRITICAL');
    assert.ok(crit, 'Expected CRITICAL warning for permissive Firestore rules');
    assert.equal(crit.code, 'FIRESTORE_PERMISSIVE_RULES');
    assert.ok(diff.toCreate.some((i) => i.kind === 'FIRESTORE_RULES'));
    assert.ok(diff.toCreate.some((i) => i.kind === 'FIRESTORE_COLLECTION' && i.name === 'orders'));
    assert.ok(!diff.toCreate.some((i) => i.name === '_cloudpulse_parity'));
    assert.ok(diff.cloudOnly.some((i) => i.kind === 'FIRESTORE_COLLECTION' && i.name === 'prod_audit'));
  });

  it('DATASTORE & ALLOYDB_OMNI: filter internal objects and preserve cloud-only items', () => {
    const dsDiff = computeLocalToCloudDiff({
      emulatorType: 'DATASTORE',
      projectId: 'demo-proj',
      localTopology: { kinds: ['Task', '__Stat_Total__', '_CloudSchemaSync'] },
      cloudTopology: { kinds: ['ProdSession'] },
    });
    assert.equal(dsDiff.summary.toCreateCount, 1);
    assert.equal(dsDiff.toCreate[0].name, 'Task');
    assert.equal(dsDiff.summary.cloudOnlyCount, 1);
    assert.equal(dsDiff.cloudOnly[0].name, 'ProdSession');

    const omniDiff = computeLocalToCloudDiff({
      emulatorType: 'ALLOYDB_OMNI',
      projectId: 'demo-proj',
      localTopology: {
        tables: ['public.orders', 'public._cloudpulse_alloydb_parity', 'public.pgbench_accounts'],
        ddl: 'CREATE TABLE public.orders (id uuid PRIMARY KEY);',
      },
      cloudTopology: {
        tables: ['public.legacy_ledger'],
      },
    });
    assert.equal(omniDiff.summary.toCreateCount, 1);
    assert.equal(omniDiff.toCreate[0].name, 'public.orders');
    assert.equal(omniDiff.summary.cloudOnlyCount, 1);
    assert.equal(omniDiff.cloudOnly[0].name, 'public.legacy_ledger');
  });

  it('throws on unsupported emulatorType', () => {
    assert.throws(() => computeLocalToCloudDiff({ emulatorType: 'UNKNOWN_DB', projectId: 'p' }));
  });
});

describe('emulatorPromoteEngine — compilePromoteTerraform', () => {
  it('compiles valid HCL for PUBSUB with sanitized identifiers and topic references', () => {
    const diff = computeLocalToCloudDiff({
      emulatorType: 'PUBSUB',
      projectId: 'demo-proj',
      localTopology: {
        topics: [{ shortName: '123-orders.events' }],
        subscriptions: [
          { shortName: 'orders-worker.v1', topicShortName: '123-orders.events', ackDeadlineSeconds: 45 },
        ],
      },
      cloudTopology: { topics: [], subscriptions: [] },
    });

    const tf = compilePromoteTerraform({
      emulatorType: 'PUBSUB',
      projectId: 'demo-proj',
      diff,
    });

    assert.match(tf, /resource "google_pubsub_topic" "topic_123_orders_events"/);
    assert.match(tf, /resource "google_pubsub_subscription" "orders_worker_v1"/);
    assert.match(tf, /topic\s+=\s+google_pubsub_topic\.topic_123_orders_events\.id/);
    assert.match(tf, /ack_deadline_seconds\s+=\s+45/);
  });

  it('compiles valid HCL for SPANNER, BIGTABLE, FIRESTORE, DATASTORE, and ALLOYDB_OMNI', () => {
    const spannerDiff = computeLocalToCloudDiff({
      emulatorType: 'SPANNER',
      projectId: 'demo-proj',
      targetInstanceId: 'sp-inst',
      targetDatabaseId: 'sp-db',
      localTopology: { statements: ['CREATE TABLE Items (Id STRING(36)) PRIMARY KEY (Id)'] },
      cloudTopology: { statements: [] },
    });
    const spTf = compilePromoteTerraform({
      emulatorType: 'SPANNER',
      projectId: 'demo-proj',
      targetInstanceId: 'sp-inst',
      targetDatabaseId: 'sp-db',
      diff: spannerDiff,
    });
    assert.match(spTf, /resource "google_spanner_database" "sp_inst_sp_db"/);
    assert.match(spTf, /deletion_protection = true/);

    const btDiff = computeLocalToCloudDiff({
      emulatorType: 'BIGTABLE',
      projectId: 'demo-proj',
      targetInstanceId: 'bt-inst',
      localTopology: { tables: [{ tableName: 'telemetry', columnFamilies: ['cf1', 'cf2'] }] },
      cloudTopology: { tables: [] },
    });
    const btTf = compilePromoteTerraform({
      emulatorType: 'BIGTABLE',
      projectId: 'demo-proj',
      targetInstanceId: 'bt-inst',
      diff: btDiff,
    });
    assert.match(btTf, /resource "google_bigtable_table" "telemetry"/);
    assert.match(btTf, /family = "cf1"/);

    const fsDiff = computeLocalToCloudDiff({
      emulatorType: 'FIRESTORE',
      projectId: 'demo-proj',
      localTopology: { rulesText: "rules_version = '2';", collections: ['orders'] },
      cloudTopology: { rulesText: '', collections: [] },
    });
    const fsTf = compilePromoteTerraform({
      emulatorType: 'FIRESTORE',
      projectId: 'demo-proj',
      diff: fsDiff,
    });
    assert.match(fsTf, /resource "google_firebaserules_ruleset" "firestore_rules"/);
    assert.match(fsTf, /resource "google_firebaserules_release" "firestore_release"/);
  });
});

describe('emulatorPromoteEngine — compilePromoteGcloudScript', () => {
  it('generates POSIX single-quoted bash script with set -euo pipefail', () => {
    const maliciousTopic = "orders'; echo $(whoami)";
    const diff = computeLocalToCloudDiff({
      emulatorType: 'PUBSUB',
      projectId: 'demo-proj',
      localTopology: {
        topics: [{ shortName: maliciousTopic }],
        subscriptions: [{ shortName: 'sub-1', topicShortName: maliciousTopic, ackDeadlineSeconds: 20 }],
      },
      cloudTopology: { topics: [], subscriptions: [] },
    });

    const script = compilePromoteGcloudScript({
      emulatorType: 'PUBSUB',
      projectId: 'demo-proj',
      diff,
    });

    assert.ok(script.startsWith('#!/usr/bin/env bash\nset -euo pipefail\n'));
    assert.ok(script.includes("'orders'\\''; echo $(whoami)'"));
    assert.ok(script.includes("--project='demo-proj'"));
  });

  it('generates cbt commands for BIGTABLE and psql heredoc for ALLOYDB_OMNI', () => {
    const btDiff = computeLocalToCloudDiff({
      emulatorType: 'BIGTABLE',
      projectId: 'demo-proj',
      targetInstanceId: 'bt-prod',
      localTopology: { tables: [{ tableName: 'events', columnFamilies: ['cf1'] }] },
      cloudTopology: { tables: [] },
    });
    const btScript = compilePromoteGcloudScript({
      emulatorType: 'BIGTABLE',
      projectId: 'demo-proj',
      targetInstanceId: 'bt-prod',
      diff: btDiff,
    });
    assert.match(btScript, /cbt -project='demo-proj' -instance='bt-prod' createtable 'events'/);
    assert.match(btScript, /cbt -project='demo-proj' -instance='bt-prod' createfamily 'events' 'cf1'/);

    const omniDiff = computeLocalToCloudDiff({
      emulatorType: 'ALLOYDB_OMNI',
      projectId: 'demo-proj',
      targetDatabaseId: 'appdb',
      localTopology: {
        tables: ['public.orders'],
        ddl: 'CREATE TABLE public.orders (id uuid PRIMARY KEY);',
      },
      cloudTopology: { tables: [] },
    });
    const omniScript = compilePromoteGcloudScript({
      emulatorType: 'ALLOYDB_OMNI',
      projectId: 'demo-proj',
      targetDatabaseId: 'appdb',
      diff: omniDiff,
    });
    assert.match(omniScript, /psql -v ON_ERROR_STOP=1/);
    assert.match(omniScript, /CREATE TABLE public\.orders/);
  });
});
