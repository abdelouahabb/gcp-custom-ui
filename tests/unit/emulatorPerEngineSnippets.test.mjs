import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUPPORTED_EMULATOR_TYPES,
  getEmulatorConnectKit,
} from '../../src/utils/emulatorPerEngineSnippets.js';

const EXPECTED_SPEC = {
  PUBSUB: {
    envKey: 'PUBSUB_EMULATOR_HOST',
    hostPort: '127.0.0.1:18085',
    tabLabels: [
      'Node.js (@google-cloud/pubsub)',
      'Python (google-cloud-pubsub)',
      'Go (cloud.google.com/go/pubsub)',
      'cURL (REST)',
    ],
  },
  FIRESTORE: {
    envKey: 'FIRESTORE_EMULATOR_HOST',
    hostPort: '127.0.0.1:18080',
    tabLabels: [
      'Node.js (@google-cloud/firestore)',
      'Python (google-cloud-firestore)',
      'Go (cloud.google.com/go/firestore)',
      'cURL (REST)',
    ],
  },
  DATASTORE: {
    envKey: 'DATASTORE_EMULATOR_HOST',
    hostPort: '127.0.0.1:18081',
    tabLabels: [
      'Node.js (@google-cloud/datastore)',
      'Python (google-cloud-datastore)',
      'Go (cloud.google.com/go/datastore)',
      'cURL (REST)',
    ],
  },
  SPANNER: {
    envKey: 'SPANNER_EMULATOR_HOST',
    hostPort: '127.0.0.1:19010',
    tabLabels: [
      'Node.js (@google-cloud/spanner)',
      'Python (google-cloud-spanner)',
      'Go (cloud.google.com/go/spanner)',
      'gcloud spanner',
    ],
  },
  BIGTABLE: {
    envKey: 'BIGTABLE_EMULATOR_HOST',
    hostPort: '127.0.0.1:18086',
    tabLabels: [
      'Node.js (@google-cloud/bigtable)',
      'Python (google-cloud-bigtable)',
      'Go (cloud.google.com/go/bigtable)',
      'cbt CLI',
    ],
  },
  ALLOYDB_OMNI: {
    envKey: 'DATABASE_URL',
    hostPort: '127.0.0.1:15432',
    pgUrl: 'postgresql://postgres:custompass@127.0.0.1:15432/postgres',
    tabLabels: [
      'Node.js (pg)',
      'Python (psycopg)',
      'Go (pgx)',
      'psql CLI',
    ],
  },
};

test('SUPPORTED_EMULATOR_TYPES covers all 6 local cloud emulator engines', () => {
  assert.deepEqual(SUPPORTED_EMULATOR_TYPES, [
    'PUBSUB',
    'FIRESTORE',
    'DATASTORE',
    'SPANNER',
    'BIGTABLE',
    'ALLOYDB_OMNI',
  ]);
});

for (const emulatorType of SUPPORTED_EMULATOR_TYPES) {
  test(`getEmulatorConnectKit(${emulatorType}) returns valid env vars, CLI commands, and 4 language tabs`, () => {
    const spec = EXPECTED_SPEC[emulatorType];
    const projectId = 'acme-sandbox-42';
    const kit = getEmulatorConnectKit({
      emulatorType,
      projectId,
      hostPort: spec.hostPort,
      pgUrl: spec.pgUrl,
      isRunning: true,
    });

    const expectedEnvValue = spec.pgUrl || spec.hostPort;

    assert.equal(kit.envKey, spec.envKey);
    assert.equal(kit.envValue, expectedEnvValue);
    assert.equal(kit.exportCmd, `export ${spec.envKey}='${expectedEnvValue}'`);
    assert.equal(kit.dotenvLine, `${spec.envKey}=${expectedEnvValue}`);
    assert.equal(
      kit.cliExecCmd,
      `node cli/cloudpulse-emulators.mjs exec --project='${projectId}' -- npm test`
    );
    assert.match(
      kit.evalCmd,
      new RegExp(`/api/project/${projectId}/emulators/env\\?format=shell`)
    );
    assert.equal(kit.isRunning, true);

    assert.equal(Array.isArray(kit.tabs), true);
    assert.equal(kit.tabs.length, 4);
    assert.deepEqual(
      kit.tabs.map((t) => t.label),
      spec.tabLabels
    );

    for (const tab of kit.tabs) {
      assert.ok(tab.id && typeof tab.id === 'string');
      assert.ok(tab.code && tab.code.trim().length > 20, `${emulatorType}:${tab.id} code should be non-empty`);
      assert.ok(
        tab.code.includes(projectId),
        `${emulatorType}:${tab.id} should inject exact projectId`
      );
      assert.ok(
        tab.code.includes(expectedEnvValue),
        `${emulatorType}:${tab.id} should inject exact hostPort / pgUrl`
      );
    }
  });
}

test('getEmulatorConnectKit(ALLOYDB_OMNI) derives DATABASE_URL from hostPort when pgUrl is omitted', () => {
  const kit = getEmulatorConnectKit({
    emulatorType: 'ALLOYDB_OMNI',
    projectId: 'finops-dev-99',
    hostPort: '127.0.0.1:25432',
    isRunning: false,
  });

  assert.equal(kit.envKey, 'DATABASE_URL');
  assert.equal(kit.envValue, 'postgresql://postgres:localdevpass@127.0.0.1:25432/postgres');
  assert.equal(kit.isRunning, false);
  for (const tab of kit.tabs) {
    assert.ok(tab.code.includes('127.0.0.1:25432'));
    assert.ok(tab.code.includes('finops-dev-99'));
  }
});

test('getEmulatorConnectKit throws a clear error for unsupported emulator types', () => {
  assert.throws(
    () =>
      getEmulatorConnectKit({
        emulatorType: 'UNKNOWN_ENGINE',
        projectId: 'acme-sandbox-42',
        hostPort: '127.0.0.1:9999',
      }),
    /Unsupported emulatorType/
  );
});

test('getEmulatorConnectKit safely escapes POSIX single quotes and JS/Python/Go literals', () => {
  const trickyPgUrl = "postgresql://postgres:p'a$s`w\"d\\1@127.0.0.1:15432/postgres";
  const trickyProj = "proj'$(id)`x\"y";

  const omniKit = getEmulatorConnectKit({
    emulatorType: 'ALLOYDB_OMNI',
    projectId: trickyProj,
    hostPort: '127.0.0.1:15432',
    pgUrl: trickyPgUrl,
    isRunning: true,
  });

  // POSIX single-quote escaping prevents $ / ` / " expansion and escapes single quotes safely
  assert.equal(
    omniKit.exportCmd,
    `export DATABASE_URL='postgresql://postgres:p'\\''a$s\`w"d\\1@127.0.0.1:15432/postgres'`
  );
  assert.equal(
    omniKit.cliExecCmd,
    `node cli/cloudpulse-emulators.mjs exec --project='proj'\\''$(id)\`x"y' -- npm test`
  );
  // dotenv quotes values containing special characters
  assert.ok(omniKit.dotenvLine.startsWith('DATABASE_URL="') && omniKit.dotenvLine.endsWith('"'));

  const nodeTab = omniKit.tabs.find((t) => t.id === 'node');
  const pythonTab = omniKit.tabs.find((t) => t.id === 'python');
  const goTab = omniKit.tabs.find((t) => t.id === 'go');
  const cliTab = omniKit.tabs.find((t) => t.id === 'cli');

  // JS single-quoted string escapes ' and \
  assert.ok(nodeTab.code.includes("p\\'a$s`w\"d\\\\1"));
  // Python and Go double-quoted strings use JSON.stringify escaping
  assert.ok(pythonTab.code.includes(JSON.stringify(trickyPgUrl)));
  assert.ok(goTab.code.includes(JSON.stringify(trickyPgUrl)));
  // CLI tab uses POSIX single-quote escaping
  assert.ok(cliTab.code.includes(omniKit.exportCmd));

  // Verify Pub/Sub cURL tab URL-encodes projectId and single-quotes the URL
  const psKit = getEmulatorConnectKit({
    emulatorType: 'PUBSUB',
    projectId: trickyProj,
    hostPort: '127.0.0.1:18085',
    isRunning: true,
  });
  const psCliTab = psKit.tabs.find((t) => t.id === 'cli');
  assert.ok(psCliTab.code.includes("http://127.0.0.1:18085/v1/projects/proj'\\''%24(id)%60x%22y/topics"));
  assert.ok(!psCliTab.code.includes(`"http://127.0.0.1:18085/v1/projects/${trickyProj}`));
});
