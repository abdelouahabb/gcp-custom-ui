import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  MAX_CASES,
  listCases,
  getCase,
  createCase,
  addEvidence,
  updateCase,
  deleteCase,
  buildShareableSnapshot,
} from '../../server/incidentCaseStore.js';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-incident-case-test-'));

after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function makeStorePath(name) {
  return path.join(tmpDir, `${name}.json`);
}

test('incidentCaseStore: CRUD lifecycle, filtering, and validation', () => {
  const storePath = makeStorePath('crud');
  const opts = { storePath };

  // Empty/missing store returns []
  assert.deepEqual(listCases({}, opts), []);

  // Create two cases across different projects
  const c1 = createCase(
    {
      title: 'Cloud Run checkout-api 403 outage',
      severity: 'SEV-1',
      projectId: 'acme-prod-9942',
      summary: 'Checkout requests failing with IAM 403.',
      createdBy: 'oncall-sre@acme-corp.example',
    },
    opts
  );
  const c2 = createCase(
    {
      title: 'VPC firewall drop on port 5432',
      severity: 'SEV-3',
      projectId: 'acme-staging-1102',
      summary: 'AlloyDB connector timed out.',
    },
    opts
  );

  assert.match(c1.id, /^case-[a-zA-Z0-9_-]{4,64}$/);
  assert.equal(c1.status, 'OPEN');
  assert.equal(c1.severity, 'SEV-1');
  assert.equal(listCases({}, opts).length, 2);
  assert.equal(listCases({ projectId: 'acme-prod-9942' }, opts).length, 1);
  assert.equal(getCase(c1.id, opts)?.title, c1.title);

  // Update status and root cause
  const updated = updateCase(
    c1.id,
    {
      status: 'MITIGATED',
      rootCause: 'Runtime SA missing roles/bigquery.jobUser permission.',
    },
    opts
  );
  assert.equal(updated.status, 'MITIGATED');
  assert.equal(updated.rootCause, 'Runtime SA missing roles/bigquery.jobUser permission.');
  assert.equal(listCases({ status: 'MITIGATED' }, opts).length, 1);
  assert.equal(listCases({ status: 'OPEN' }, opts).length, 1);

  // Validation errors
  assert.throws(() => createCase({ title: '' }, opts), /title is required/i);
  assert.throws(() => createCase({ title: 'Bad sev', severity: 'SEV-9' }, opts), /Invalid severity/i);
  assert.throws(() => updateCase(c1.id, { status: 'BOGUS' }, opts), /Invalid status/i);
  assert.throws(() => deleteCase('../etc/passwd', opts), /Invalid incident case ID/i);

  // Delete case
  const del = deleteCase(c2.id, opts);
  assert.equal(del.deleted, true);
  assert.equal(getCase(c2.id, opts), null);
  assert.equal(listCases({}, opts).length, 1);
});

test('incidentCaseStore: pins evidence and redacts secrets via redactSecretsDeep on disk', () => {
  const storePath = makeStorePath('evidence-secrets');
  const opts = { storePath };

  const c = createCase(
    {
      title: 'IAM 403 Investigation',
      severity: 'SEV-2',
      projectId: 'finops-prod-4410',
    },
    opts
  );

  const fakeJwt = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.signaturePayloadXYZ123';
  const result = addEvidence(
    c.id,
    {
      sourceStudio: 'IAM_DEBUGGER',
      title: 'Missing bigquery.jobs.create permission',
      severity: 'SEV-2',
      resource: 'projects/finops-prod-4410/serviceAccounts/runner@finops-prod-4410.iam.gserviceaccount.com',
      summary: `Observed 403 PERMISSION_DENIED with Bearer ${fakeJwt} from 34.120.45.67`,
      command:
        'gcloud projects add-iam-policy-binding finops-prod-4410 --member=serviceAccount:runner@finops-prod-4410.iam.gserviceaccount.com --role=roles/bigquery.jobUser',
      meta: {
        permission: 'bigquery.jobs.create',
        apiKey: 'AIzaSyFakeSecretApiKeyValue1234567890',
        authorization: `Bearer ${fakeJwt}`,
        nested: {
          client_secret: 'super-secret-value',
          httpStatus: 403,
        },
      },
    },
    opts
  );

  assert.equal(result.incidentCase.evidence.length, 1);
  assert.equal(result.evidence.meta.permission, 'bigquery.jobs.create');
  assert.equal(result.evidence.meta.apiKey, '[REDACTED]');
  assert.equal(result.evidence.meta.authorization, '[REDACTED]');
  assert.equal(result.evidence.meta.nested.client_secret, '[REDACTED]');
  assert.equal(result.evidence.meta.nested.httpStatus, 403);

  // Verify raw file on disk contains zero leaked secret values
  const rawDisk = fs.readFileSync(storePath, 'utf8');
  assert.ok(!rawDisk.includes(fakeJwt), 'JWT must never be written to disk');
  assert.ok(!rawDisk.includes('super-secret-value'), 'client_secret must never be written to disk');
  assert.ok(!rawDisk.includes('AIzaSyFakeSecretApiKeyValue1234567890'), 'apiKey must never be written to disk');
});

test('incidentCaseStore: GDE Privacy Shield redaction in Markdown and JSON snapshots', () => {
  const sampleJwt = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiYWxpY2UifQ.secretSignatureValue999';
  const sampleCase = {
    id: 'case-snap-9001',
    title: 'Production 403 on finops-prod-4410',
    severity: 'SEV-1',
    status: 'MITIGATED',
    projectId: 'finops-prod-4410',
    summary:
      'Traffic from external IP 34.120.45.67 (internal hop 10.128.0.5) hit 403 for alice.sre@example-corp.io in projects/finops-prod-4410.',
    rootCause:
      'Service account runner@finops-prod-4410.iam.gserviceaccount.com lacked bigquery.jobs.create (roles/bigquery.jobUser).',
    createdBy: 'alice.sre@example-corp.io',
    createdAt: '2026-12-21T10:00:00.000Z',
    updatedAt: '2026-12-21T10:15:00.000Z',
    evidence: [
      {
        id: 'ev-001',
        timestamp: '2026-12-21T10:05:00.000Z',
        sourceStudio: 'IAM_DEBUGGER',
        severity: 'SEV-1',
        title: '403 PERMISSION_DENIED on bigquery.jobs.create',
        resource: 'projects/finops-prod-4410/locations/us-central1/services/checkout-api',
        summary: `Client 203.0.113.42 presented Bearer ${sampleJwt} as bob@example-corp.io.`,
        command:
          'gcloud projects add-iam-policy-binding --project=finops-prod-4410 --member="serviceAccount:runner@finops-prod-4410.iam.gserviceaccount.com" --role="roles/bigquery.jobUser"',
        meta: {
          permission: 'bigquery.jobs.create',
          callerIp: '34.120.45.67',
          internalIp: '10.128.0.5',
          token: sampleJwt,
        },
      },
    ],
  };

  // 1. Redacted Markdown snapshot (default)
  const mdSnap = buildShareableSnapshot(sampleCase, { format: 'markdown', redact: true });
  assert.equal(mdSnap.format, 'markdown');
  assert.equal(mdSnap.redacted, true);
  assert.equal(mdSnap.filename, 'case-snap-9001-gde-redacted.md');

  // Sensitive identifiers MUST be masked
  assert.ok(!mdSnap.content.includes('finops-prod-4410'), 'Project ID must be masked');
  assert.ok(!mdSnap.content.includes('alice.sre@example-corp.io'), 'User email must be masked');
  assert.ok(!mdSnap.content.includes('bob@example-corp.io'), 'Evidence email must be masked');
  assert.ok(!mdSnap.content.includes('runner@finops-prod-4410.iam.gserviceaccount.com'), 'SA email must be masked');
  assert.ok(!mdSnap.content.includes('34.120.45.67'), 'External IPv4 must be masked');
  assert.ok(!mdSnap.content.includes('203.0.113.42'), 'External IPv4 in evidence must be masked');
  assert.ok(!mdSnap.content.includes(sampleJwt), 'JWT must be masked');

  // Redaction placeholders MUST be present
  assert.ok(mdSnap.content.includes('[PROJECT_REDACTED]'));
  assert.ok(mdSnap.content.includes('[EMAIL_REDACTED]'));
  assert.ok(mdSnap.content.includes('[IP_REDACTED]'));

  // Technical root causes, permissions, timestamps, internal IPs, and CLI commands MUST be preserved
  assert.ok(mdSnap.content.includes('bigquery.jobs.create'));
  assert.ok(mdSnap.content.includes('roles/bigquery.jobUser'));
  assert.ok(mdSnap.content.includes('2026-12-21T10:05:00.000Z'));
  assert.ok(mdSnap.content.includes('10.128.0.5'));
  assert.ok(mdSnap.content.includes('gcloud projects add-iam-policy-binding'));

  // 2. Redacted JSON snapshot
  const jsonSnap = buildShareableSnapshot(sampleCase, { format: 'json', redact: true });
  assert.equal(jsonSnap.format, 'json');
  assert.equal(jsonSnap.filename, 'case-snap-9001-gde-redacted.json');
  const parsed = JSON.parse(jsonSnap.content);
  assert.equal(parsed.projectId, '[PROJECT_REDACTED]');
  assert.equal(parsed.createdBy, '[EMAIL_REDACTED]');
  assert.equal(parsed.evidence[0].meta.permission, 'bigquery.jobs.create');
  assert.equal(parsed.evidence[0].meta.callerIp, '[IP_REDACTED]');
  assert.equal(parsed.evidence[0].meta.internalIp, '10.128.0.5');
  assert.equal(parsed.evidence[0].meta.token, '[REDACTED]');

  // 3. Raw snapshot keeps project ID & non-secret details but still redacts secrets
  const rawSnap = buildShareableSnapshot(sampleCase, { format: 'markdown', redact: false });
  assert.equal(rawSnap.redacted, false);
  assert.equal(rawSnap.filename, 'case-snap-9001-raw.md');
  assert.ok(rawSnap.content.includes('finops-prod-4410'));
  assert.ok(!rawSnap.content.includes(sampleJwt), 'Secrets must stay redacted even in raw export');
});

test('incidentCaseStore: safe fallback on corrupted file and enforces 100-case cap', () => {
  const corruptPath = makeStorePath('corrupt');
  fs.writeFileSync(corruptPath, '{not valid json', 'utf8');
  assert.deepEqual(listCases({}, { storePath: corruptPath }), []);

  const capPath = makeStorePath('cap');
  for (let i = 0; i < MAX_CASES + 5; i += 1) {
    createCase({ title: `Incident #${i + 1}`, severity: 'SEV-4' }, { storePath: capPath });
  }
  const all = listCases({}, { storePath: capPath });
  assert.equal(all.length, MAX_CASES);
  assert.equal(all[0].title, `Incident #${MAX_CASES + 5}`);
});
