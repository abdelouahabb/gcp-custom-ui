import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseGcloudReleaseNotes,
  detectHostSdkEnvDeprecation,
  scanLegacy596Patterns,
} from '../../server/lib/gcloudReleaseNotes.js';

const SAMPLE_RELEASE_NOTES = `# Google Cloud CLI - Release Notes

Copyright 2014-2026 Google Inc. All rights reserved.

Subscribe to these release notes at [https://groups.google.com/forum/#!forum/google-cloud-sdk-announce](https://groups.google.com/forum/#!forum/google-cloud-sdk-announce).


## 596.0.2 (2026-12-23)

### Cloud Spanner Emulator

*   Updated Cloud Spanner emulator to v1.5.63. For more information, see
    <https://github.com/GoogleCloudPlatform/cloud-spanner-emulator>.

### Kubernetes Engine

*   Updated \`gke-gcloud-auth-plugin\` to 0.5.23, rebuilt with Go 1.27.5.


Subscribe to these release notes at [https://groups.google.com/forum/#!forum/google-cloud-sdk-announce](https://groups.google.com/forum/#!forum/google-cloud-sdk-announce).


## 596.0.1 (2026-12-17)

### Google Cloud CLI

*   General bug fixes.


Subscribe to these release notes at [https://groups.google.com/forum/#!forum/google-cloud-sdk-announce](https://groups.google.com/forum/#!forum/google-cloud-sdk-announce).


## 596.0.0 (2026-12-15)

### Breaking Changes

*   **(Google Cloud CLI)** Google Cloud CLI will drop support for 32-bit platforms by the end of
  January 2027. Migrate to a 64-bit platform to continue receiving updates.
*   **(Google Cloud CLI)** Google Cloud CLI will exclusively use its managed Python interpreter
  starting February 2027, regardless of \`CLOUDSDK_PYTHON\`,
  \`CLOUDSDK_BQ_PYTHON\`, and \`CLOUDSDK_GSUTIL_PYTHON\`. Unset these variables to
  test with the default managed interpreter now.
*   **(Cloud Data Catalog)** Removed \`gcloud data-catalog search\` command. Use
  \`gcloud dataplex entries search\` instead.

### AI Platform

*   Added \`--ignore-conflicts\` flag to
    \`gcloud ai semantic-governance-policies create\` and
    \`gcloud ai semantic-governance-policies update\` to save a policy without
    checking it for conflicts with other policies on its agent.
`;

test('parseGcloudReleaseNotes parses 596.0.2, 596.0.1, and 596.0.0 with Breaking Changes and wrapped bullets', () => {
  const { releases } = parseGcloudReleaseNotes(SAMPLE_RELEASE_NOTES, {
    maxReleases: 5,
  });

  assert.equal(releases.length, 3);

  // 596.0.2
  assert.equal(releases[0].version, '596.0.2');
  assert.equal(releases[0].date, '2026-12-23');
  assert.deepEqual(releases[0].breakingChanges, []);
  assert.equal(releases[0].sections.length, 2);
  assert.equal(releases[0].sections[0].category, 'Cloud Spanner Emulator');
  assert.equal(
    releases[0].sections[0].items[0],
    'Updated Cloud Spanner emulator to v1.5.63. For more information, see <https://github.com/GoogleCloudPlatform/cloud-spanner-emulator>.'
  );
  // Ensure boilerplate "Subscribe to these release notes" is not appended to the last bullet
  assert.ok(
    !releases[0].sections[1].items[0].includes('Subscribe to these release notes')
  );

  // 596.0.1
  assert.equal(releases[1].version, '596.0.1');
  assert.equal(releases[1].date, '2026-12-17');
  assert.deepEqual(releases[1].breakingChanges, []);
  assert.deepEqual(releases[1].sections, [
    { category: 'Google Cloud CLI', items: ['General bug fixes.'] },
  ]);

  // 596.0.0
  assert.equal(releases[2].version, '596.0.0');
  assert.equal(releases[2].date, '2026-12-15');
  assert.equal(releases[2].breakingChanges.length, 3);
  assert.ok(
    releases[2].breakingChanges[0].includes(
      'drop support for 32-bit platforms by the end of January 2027'
    )
  );
  assert.ok(
    releases[2].breakingChanges[1].includes(
      'CLOUDSDK_PYTHON`, `CLOUDSDK_BQ_PYTHON`, and `CLOUDSDK_GSUTIL_PYTHON`'
    )
  );
  assert.equal(releases[2].sections.length, 1);
  assert.equal(releases[2].sections[0].category, 'AI Platform');
  assert.ok(
    releases[2].sections[0].items[0].includes(
      'checking it for conflicts with other policies on its agent.'
    )
  );
});

test('parseGcloudReleaseNotes respects maxReleases and handles empty input', () => {
  const { releases } = parseGcloudReleaseNotes(SAMPLE_RELEASE_NOTES, {
    maxReleases: 2,
  });
  assert.equal(releases.length, 2);
  assert.equal(releases[0].version, '596.0.2');
  assert.equal(releases[1].version, '596.0.1');

  assert.deepEqual(parseGcloudReleaseNotes(''), { releases: [] });
  assert.deepEqual(parseGcloudReleaseNotes(null), { releases: [] });
});

test('detectHostSdkEnvDeprecation reports CLEAN on 64-bit host with no deprecated env vars', () => {
  const res = detectHostSdkEnvDeprecation({}, 'x64');
  assert.equal(res.status, 'CLEAN');
  assert.deepEqual(res.findings, []);
});

test('detectHostSdkEnvDeprecation flags CLOUDSDK_PYTHON, CLOUDSDK_BQ_PYTHON, CLOUDSDK_GSUTIL_PYTHON', () => {
  const res = detectHostSdkEnvDeprecation(
    {
      CLOUDSDK_PYTHON: '/usr/bin/python3.11',
      CLOUDSDK_BQ_PYTHON: '/usr/bin/python3.11',
      CLOUDSDK_GSUTIL_PYTHON: '/usr/bin/python3.11',
    },
    'x64'
  );
  assert.equal(res.status, 'WARNING');
  assert.equal(res.findings.length, 3);
  assert.deepEqual(
    res.findings.map((f) => f.variable),
    ['CLOUDSDK_PYTHON', 'CLOUDSDK_BQ_PYTHON', 'CLOUDSDK_GSUTIL_PYTHON']
  );
  assert.equal(res.findings[0].remediation, 'unset CLOUDSDK_PYTHON');
});

test('detectHostSdkEnvDeprecation flags 32-bit ia32 host architecture', () => {
  const res = detectHostSdkEnvDeprecation({}, 'ia32');
  assert.equal(res.status, 'WARNING');
  assert.equal(res.findings.length, 1);
  assert.equal(res.findings[0].id, 'HOST_ARCH_32BIT_DEPRECATED');
  assert.equal(res.findings[0].arch, 'ia32');
  assert.equal(res.findings[0].cutoffDate, '2027-01');
});

test('scanLegacy596Patterns detects and auto-rewrites removed gcloud data-catalog commands', () => {
  const script = [
    'gcloud data-catalog search "type=TABLE" --include-project-ids=my-proj',
    'gcloud data-catalog entries describe my-entry --entry-group=eg1',
    'gcloud beta data-catalog entries list --entry-group=eg1',
    'gcloud data-catalog entries lookup --linked-resource=//bigquery.googleapis.com/p/d/t',
    'gcloud data-catalog entries create my-entry --entry-group=eg1',
    'gcloud data-catalog entries update my-entry --entry-group=eg1',
    'gcloud data-catalog entries delete my-entry --entry-group=eg1',
    'gcloud data-catalog entry-groups list --location=us-central1',
    'gcloud data-catalog tag-templates list --location=us-central1',
    'gcloud data-catalog tags list --entry=my-entry',
  ].join('\n');

  const result = scanLegacy596Patterns(script);
  assert.equal(result.hasIssues, true);
  assert.equal(result.totalMatches, 10);

  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries search "type=TABLE" --include-project-ids=my-proj'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries describe my-entry --entry-group=eg1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries list --entry-group=eg1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries lookup --linked-resource=//bigquery.googleapis.com/p/d/t'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries create my-entry --entry-group=eg1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries update my-entry --entry-group=eg1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries delete my-entry --entry-group=eg1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entry-groups list --location=us-central1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex aspect-types list --location=us-central1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      'gcloud dataplex entries list --entry=my-entry'
    )
  );
  assert.ok(!result.rewrittenText.includes('data-catalog'));
});

test('scanLegacy596Patterns rewrites bq --s3_service_directory_service to --service_directory_service', () => {
  const cmd =
    'bq mk --connection --connection_type=AWS --location=us --s3_service_directory_service=projects/p/locations/us/namespaces/ns/services/svc my_conn\n' +
    'bq update --connection --s3_service_directory_service=projects/p/locations/us/namespaces/ns/services/svc my_conn';

  const result = scanLegacy596Patterns(cmd);
  assert.equal(result.hasIssues, true);
  assert.equal(result.totalMatches, 2);
  assert.equal(result.findings[0].id, 'BQ_S3_SERVICE_DIR_REMOVED');
  assert.ok(!result.rewrittenText.includes('--s3_service_directory_service'));
  assert.ok(
    result.rewrittenText.includes(
      '--service_directory_service=projects/p/locations/us/namespaces/ns/services/svc'
    )
  );
});

test('scanLegacy596Patterns returns clean result for modern gcloud dataplex and bq commands', () => {
  const cleanCmd =
    'gcloud dataplex entries search "type=TABLE"\nbq mk --connection --service_directory_service=svc my_conn';
  const result = scanLegacy596Patterns(cleanCmd);
  assert.equal(result.hasIssues, false);
  assert.equal(result.totalMatches, 0);
  assert.deepEqual(result.findings, []);
  assert.equal(result.rewrittenText, cleanCmd);
});

test('scanLegacy596Patterns matches entries star/unstar only once without corrupting into dataplex', () => {
  const script = [
    'gcloud data-catalog entries star my-entry --entry-group=eg1',
    'gcloud beta data-catalog entries unstar my-entry --entry-group=eg1',
  ].join('\n');

  const result = scanLegacy596Patterns(script);
  assert.equal(result.hasIssues, true);
  assert.equal(result.totalMatches, 2);
  assert.equal(result.findings.length, 1);
  assert.equal(result.findings[0].id, 'DATACATALOG_ENTRIES_STAR_REMOVED');
  assert.equal(result.findings[0].matchCount, 2);
  assert.ok(
    result.rewrittenText.includes(
      '# [REMOVED IN SDK 596.0.0] gcloud data-catalog entries star my-entry --entry-group=eg1'
    )
  );
  assert.ok(
    result.rewrittenText.includes(
      '# [REMOVED IN SDK 596.0.0] gcloud data-catalog entries unstar my-entry --entry-group=eg1'
    )
  );
  assert.ok(!result.rewrittenText.includes('gcloud dataplex entries star'));
  assert.ok(!result.rewrittenText.includes('gcloud dataplex entries unstar'));
});
