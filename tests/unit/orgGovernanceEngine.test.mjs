import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CRITICAL_ORG_CONSTRAINTS,
  validateBillingTableRef,
  analyzeOrgPolicies,
  parseBigQueryQueryRows,
  summarizeBillingExportRows,
} from '../../server/orgGovernanceEngine.js';

test('validateBillingTableRef: accepts valid BigQuery billing export table references', () => {
  const exact = validateBillingTableRef(
    'billing-prod-01.finops_export.gcp_billing_export_v1_01A2B3_C4D5E6'
  );
  assert.equal(exact.valid, true);
  assert.equal(exact.projectId, 'billing-prod-01');
  assert.equal(exact.datasetId, 'finops_export');
  assert.equal(exact.tableId, 'gcp_billing_export_v1_01A2B3_C4D5E6');

  const wildcard = validateBillingTableRef('my_org_proj.billing_ds.gcp_billing_export_v1_*');
  assert.equal(wildcard.valid, true);
  assert.equal(wildcard.tableRef, 'my_org_proj.billing_ds.gcp_billing_export_v1_*');
});

test('validateBillingTableRef: blocks SQL injection payloads and malformed references', () => {
  const maliciousInputs = [
    '',
    '   ',
    null,
    12345,
    'proj.ds',
    'proj.ds.tbl.extra',
    'proj.ds.gcp_billing_export_v1; DROP TABLE users;--',
    "proj.ds.gcp_billing_export_v1' OR '1'='1",
    'proj.ds.`gcp_billing_export_v1`',
    'proj.ds.gcp_billing_export_v1 -- comment',
    'proj.ds.gcp_billing_export_v1 /* block */',
    'proj.ds.gcp_billing_export_v1 UNION SELECT 1',
    'proj.ds*.gcp_billing_export_v1',
    'proj.ds-hyphen.gcp_billing_export_v1',
  ];

  for (const input of maliciousInputs) {
    const res = validateBillingTableRef(input);
    assert.equal(res.valid, false, `Expected rejection for: ${String(input)}`);
    assert.ok(typeof res.error === 'string' && res.error.length > 5);
  }
});

test('analyzeOrgPolicies: scores enforced, partial, and unprotected constraints with CLI/TF output', () => {
  const policies = [
    {
      name: 'projects/demo-proj/policies/iam.disableServiceAccountKeyCreation',
      spec: {
        inheritFromParent: true,
        rules: [{ enforce: true }],
      },
    },
    {
      name: 'projects/demo-proj/policies/compute.vmExternalIpAccess',
      spec: {
        rules: [{ denyAll: true }],
      },
    },
    {
      name: 'projects/demo-proj/policies/storage.uniformBucketLevelAccess',
      spec: {
        rules: [
          {
            enforce: true,
            condition: {
              expression: "resource.matchTag('123456/env', 'prod')",
              title: 'Prod only',
            },
          },
        ],
      },
    },
    {
      name: 'projects/demo-proj/policies/gcp.resourceLocations',
      spec: {
        rules: [{ values: { allowedValues: ['in:eu-locations'] } }],
      },
    },
    {
      name: 'projects/demo-proj/policies/compute.requireShieldedVm',
      spec: {
        rules: [{ enforce: false }],
      },
    },
  ];

  // CRM v1 getAncestry order: leaf-to-root (project -> folder -> org)
  const ancestry = [
    { resourceId: { type: 'project', id: 'demo-proj' } },
    { resourceId: { type: 'folder', id: '444444' } },
    { resourceId: { type: 'organization', id: '999999999' } },
  ];

  const report = analyzeOrgPolicies({ policies, ancestry, projectId: 'demo-proj' });

  assert.equal(CRITICAL_ORG_CONSTRAINTS.length, 8);
  assert.equal(report.hasOrganization, true);
  assert.equal(report.organizationId, '999999999');
  assert.deepEqual(
    report.ancestry.map((a) => a.type),
    ['organization', 'folder', 'project']
  );

  // 3 ENFORCED + 1 PARTIAL_RULES (0.5) + 4 UNPROTECTED => 3.5 / 8 = 44%
  assert.equal(report.counts.enforced, 3);
  assert.equal(report.counts.partial, 1);
  assert.equal(report.counts.unprotected, 4);
  assert.equal(report.complianceScore, 44);

  const saKey = report.constraints.find(
    (c) => c.id === 'iam.disableServiceAccountKeyCreation'
  );
  assert.equal(saKey.status, 'ENFORCED');
  assert.equal(saKey.activeIamBlocker, true);
  assert.equal(saKey.inheritedFromParent, true);
  assert.ok(saKey.gcloudCli.includes('gcloud org-policies set-policy'));
  assert.ok(saKey.gcloudCli.includes('organizations/999999999/policies/iam.disableServiceAccountKeyCreation'));
  assert.ok(saKey.terraformHcl.includes('resource "google_org_policy_policy"'));

  const ubla = report.constraints.find(
    (c) => c.id === 'storage.uniformBucketLevelAccess'
  );
  assert.equal(ubla.status, 'PARTIAL_RULES');
  assert.equal(ubla.activeDeployBlocker, true);

  const shielded = report.constraints.find((c) => c.id === 'compute.requireShieldedVm');
  assert.equal(shielded.status, 'UNPROTECTED');
  assert.equal(shielded.activeDeployBlocker, false);

  assert.equal(report.iamBlockers.length, 1);
  assert.equal(report.deployBlockers.length, 3);
});

test('analyzeOrgPolicies: handles standalone project with zero policies gracefully', () => {
  const report = analyzeOrgPolicies({ policies: [], ancestry: [], projectId: 'solo-proj' });
  assert.equal(report.hasOrganization, false);
  assert.equal(report.organizationId, null);
  assert.equal(report.complianceScore, 0);
  assert.equal(report.counts.unprotected, 8);
  assert.equal(report.ancestry.length, 1);
  assert.equal(report.ancestry[0].id, 'solo-proj');
  assert.ok(
    report.constraints[0].gcloudCli.includes('projects/solo-proj/policies/'),
    'Standalone project CLI should target projects/<projectId>'
  );
});

test('summarizeBillingExportRows: aggregates multi-project gross, CUD/SUD credits, net, SKUs, and daily trend', () => {
  const rows = [
    {
      project_id: 'prod-core',
      project_name: 'Production Core',
      service_description: 'Compute Engine',
      sku_description: 'N2 Instance Core running in Americas',
      usage_date: '2026-12-19',
      currency: 'USD',
      gross_cost: 1200,
      credits_total: -300,
      cud_credits: -240,
      sud_credits: -60,
      promo_credits: 0,
    },
    {
      project_id: 'prod-core',
      project_name: 'Production Core',
      service_description: 'BigQuery',
      sku_description: 'Analysis',
      usage_date: '2026-12-20',
      currency: 'USD',
      gross_cost: 300,
      credits_total: -30,
      cud_credits: 0,
      sud_credits: 0,
      promo_credits: -30,
    },
    {
      project_id: 'analytics-lake',
      project_name: 'Analytics Lakehouse',
      service_description: 'BigQuery',
      sku_description: 'Active Logical Storage',
      usage_date: '2026-12-20',
      currency: 'USD',
      gross_cost: 500,
      credits_total: -70,
      cud_credits: -70,
      sud_credits: 0,
      promo_credits: 0,
    },
  ];

  const summary = summarizeBillingExportRows({
    rows,
    billingTable: 'org-billing.finops.gcp_billing_export_v1_01',
  });

  assert.equal(summary.totalGrossCost, 2000);
  assert.equal(summary.totalCredits, -400);
  assert.equal(summary.totalNetCost, 1600);
  assert.equal(summary.creditSavingsPct, 20);
  assert.equal(summary.creditBreakdown.cud, -310);
  assert.equal(summary.creditBreakdown.sud, -60);
  assert.equal(summary.creditBreakdown.promo, -30);

  // Sorted desc by netCost: prod-core (1170) > analytics-lake (430)
  assert.equal(summary.byProject.length, 2);
  assert.equal(summary.byProject[0].projectId, 'prod-core');
  assert.equal(summary.byProject[0].netCost, 1170);
  assert.equal(summary.byProject[1].projectId, 'analytics-lake');
  assert.equal(summary.byProject[1].netCost, 430);

  // Services: Compute Engine (900 net) > BigQuery (700 net)
  assert.equal(summary.byService.length, 2);
  assert.equal(summary.byService[0].service, 'Compute Engine');
  assert.equal(summary.byService[0].netCost, 900);
  assert.equal(summary.byService[1].service, 'BigQuery');
  assert.equal(summary.byService[1].netCost, 700);

  // Top SKUs & dailyTrend sorted ascending
  assert.equal(summary.topSkus.length, 3);
  assert.equal(summary.topSkus[0].sku, 'N2 Instance Core running in Americas');
  assert.deepEqual(
    summary.dailyTrend.map((d) => d.date),
    ['2026-12-19', '2026-12-20']
  );
  assert.equal(summary.dailyTrend[0].netCost, 900);
  assert.equal(summary.dailyTrend[1].netCost, 700);
});

test('parseBigQueryQueryRows: converts BigQuery REST schema/rows payload to typed JS objects', () => {
  const bqPayload = {
    schema: {
      fields: [
        { name: 'project_id', type: 'STRING' },
        { name: 'gross_cost', type: 'FLOAT' },
        { name: 'credits_total', type: 'FLOAT64' },
      ],
    },
    rows: [
      { f: [{ v: 'proj-a' }, { v: '125.5' }, { v: '-25.5' }] },
      { f: [{ v: 'proj-b' }, { v: '50' }, { v: '0' }] },
    ],
  };

  const parsed = parseBigQueryQueryRows(bqPayload);
  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], {
    project_id: 'proj-a',
    gross_cost: 125.5,
    credits_total: -25.5,
  });

  const summary = summarizeBillingExportRows({ rows: parsed, billingTable: 'p.d.t' });
  assert.equal(summary.totalGrossCost, 175.5);
  assert.equal(summary.totalCredits, -25.5);
  assert.equal(summary.totalNetCost, 150);
});
