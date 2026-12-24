import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  buildEmulatorEnvMap,
  formatEmulatorEnv,
  buildSdkQuickstarts,
  validateSnapshotName,
  saveEmulatorSnapshot,
  listEmulatorSnapshots,
  loadEmulatorSnapshot,
  deleteEmulatorSnapshot,
  MAX_SNAPSHOTS_PER_PROJECT,
  MAX_SNAPSHOT_BYTES,
} from '../../server/lib/emulatorDevBridge.js';
import {
  validateApiBaseUrl,
  filterEmulatorEnvMap,
} from '../../cli/cloudpulse-emulators.mjs';

const __filename = fileURLToPath(import.meta.url);
const ROOT_DIR = path.resolve(path.dirname(__filename), '..', '..');
const CLI_PATH = path.join(ROOT_DIR, 'cli', 'cloudpulse-emulators.mjs');

test('buildEmulatorEnvMap includes only RUNNING emulators plus project IDs', () => {
  const envMap = buildEmulatorEnvMap({
    projectId: 'demo-bridge-proj',
    emulators: [
      { emulatorType: 'PUBSUB', status: 'RUNNING', port: 8085, hostPort: '127.0.0.1:8085' },
      { emulatorType: 'FIRESTORE', status: 'STOPPED', port: 8086, hostPort: '127.0.0.1:8086' },
      { emulatorType: 'DATASTORE', status: 'RUNNING', port: 8081, hostPort: '127.0.0.1:8081' },
      { emulatorType: 'SPANNER', status: 'RUNNING', port: 9010, hostPort: '127.0.0.1:9010' },
      { emulatorType: 'BIGTABLE', status: 'STOPPED', port: 8089, hostPort: '127.0.0.1:8089' },
      {
        emulatorType: 'ALLOYDB_OMNI',
        status: 'RUNNING',
        port: 5433,
        envVarValue: 'postgresql://postgres:localdevpass@127.0.0.1:5433/postgres',
      },
    ],
  });

  assert.equal(envMap.GOOGLE_CLOUD_PROJECT, 'demo-bridge-proj');
  assert.equal(envMap.GCLOUD_PROJECT, 'demo-bridge-proj');
  assert.equal(envMap.PUBSUB_EMULATOR_HOST, '127.0.0.1:8085');
  assert.equal(envMap.DATASTORE_EMULATOR_HOST, '127.0.0.1:8081');
  assert.equal(envMap.SPANNER_EMULATOR_HOST, '127.0.0.1:9010');
  assert.equal(envMap.DATABASE_URL, 'postgresql://postgres:localdevpass@127.0.0.1:5433/postgres');
  assert.equal('FIRESTORE_EMULATOR_HOST' in envMap, false);
  assert.equal('BIGTABLE_EMULATOR_HOST' in envMap, false);
});

test('formatEmulatorEnv supports dotenv, shell single-quote escaping, fish, vscode, and json', () => {
  const sampleEnv = {
    GOOGLE_CLOUD_PROJECT: 'demo-proj',
    FIRESTORE_EMULATOR_HOST: '127.0.0.1:8086',
    TRICKY_VAL: "o'reilly $HOME `whoami`",
  };

  const shellOut = formatEmulatorEnv(sampleEnv, 'shell');
  assert.match(shellOut, /export GOOGLE_CLOUD_PROJECT='demo-proj'/);
  assert.match(shellOut, /export FIRESTORE_EMULATOR_HOST='127\.0\.0\.1:8086'/);
  assert.ok(shellOut.includes(`export TRICKY_VAL='o'\\''reilly $HOME \`whoami\`'`));

  const fishOut = formatEmulatorEnv(sampleEnv, 'fish');
  assert.match(fishOut, /set -gx GOOGLE_CLOUD_PROJECT 'demo-proj'/);
  assert.ok(fishOut.includes(`set -gx TRICKY_VAL 'o\\'reilly $HOME \`whoami\`'`));

  const dotenvOut = formatEmulatorEnv(sampleEnv, 'dotenv');
  assert.match(dotenvOut, /GOOGLE_CLOUD_PROJECT=demo-proj/);
  assert.match(dotenvOut, /TRICKY_VAL="o'reilly \$HOME `whoami`"/);

  const vscodeOut = formatEmulatorEnv(sampleEnv, 'vscode');
  assert.ok(vscodeOut.startsWith('"env": {'));
  const parsedVscode = JSON.parse(`{${vscodeOut}}`);
  assert.equal(parsedVscode.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8086');

  const jsonOut = formatEmulatorEnv(sampleEnv, 'json');
  assert.deepEqual(JSON.parse(jsonOut), sampleEnv);
});

test('buildSdkQuickstarts embeds exact live ports from envMap for node, python, go, and curl_psql', () => {
  const envMap = {
    GOOGLE_CLOUD_PROJECT: 'demo-sdk-proj',
    FIRESTORE_EMULATOR_HOST: '127.0.0.1:18086',
    PUBSUB_EMULATOR_HOST: '127.0.0.1:18085',
    DATABASE_URL: 'postgresql://postgres:localdevpass@127.0.0.1:15433/postgres',
  };

  const quickstarts = buildSdkQuickstarts({ projectId: 'demo-sdk-proj', envMap });
  assert.ok(quickstarts.node.includes('127.0.0.1:18086'));
  assert.ok(quickstarts.node.includes('127.0.0.1:18085'));
  assert.ok(quickstarts.node.includes('127.0.0.1:15433'));
  assert.ok(quickstarts.python.includes('127.0.0.1:18086'));
  assert.ok(quickstarts.python.includes('127.0.0.1:15433'));
  assert.ok(quickstarts.go.includes('127.0.0.1:18086'));
  assert.ok(quickstarts.go.includes('127.0.0.1:18085'));
  assert.ok(quickstarts.curl_psql.includes('http://127.0.0.1:18085/v1/projects/demo-sdk-proj/topics'));
  assert.ok(quickstarts.curl_psql.includes('psql "postgresql://postgres:localdevpass@127.0.0.1:15433/postgres"'));
});

test('snapshot save/list/load/delete, secret redaction, path-traversal rejection, and max-50 cap', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-emu-snap-'));
  try {
    // 1. Path traversal and invalid name rejection
    for (const badName of ['.', '..', '../escape', 'a/b', 'a\\b', '', 'bad name!', 'x'.repeat(65)]) {
      assert.throws(() => validateSnapshotName(badName), /Invalid snapshot name/i);
      assert.throws(
        () => saveEmulatorSnapshot({ projectId: 'demo-proj', name: badName, baseDir: tmpDir }),
        /Invalid snapshot name/i
      );
    }

    // 2. Save + redact secrets + load + list + delete
    const saved = saveEmulatorSnapshot({
      projectId: 'demo-proj',
      name: 'golden-v1.0',
      description: 'Seeded orders and topics',
      payload: {
        pubsub: {
          topics: [{ name: 'projects/demo-proj/topics/orders', shortName: 'orders' }],
          subscriptions: [
            {
              name: 'projects/demo-proj/subscriptions/orders-sub',
              shortName: 'orders-sub',
              topicShortName: 'orders',
              ackDeadlineSeconds: 15,
            },
          ],
        },
        firestore: {
          collections: [
            {
              collectionId: 'orders',
              documents: [
                {
                  documentId: 'ord-1',
                  fields: {
                    status: { stringValue: 'PAID' },
                    apiKey: 'super-secret-key-should-be-redacted',
                  },
                },
              ],
            },
          ],
        },
      },
      baseDir: tmpDir,
    });

    assert.equal(saved.name, 'golden-v1.0');
    assert.equal(saved.summary.pubsubTopics, 1);
    assert.equal(saved.summary.pubsubSubscriptions, 1);
    assert.equal(saved.summary.firestoreCollections, 1);
    assert.equal(saved.summary.firestoreDocuments, 1);

    const listed = listEmulatorSnapshots({ projectId: 'demo-proj', baseDir: tmpDir });
    assert.equal(listed.length, 1);
    assert.equal(listed[0].name, 'golden-v1.0');

    const loaded = loadEmulatorSnapshot({
      projectId: 'demo-proj',
      name: 'golden-v1.0',
      baseDir: tmpDir,
    });
    assert.equal(loaded.data.firestore.collections[0].documents[0].fields.apiKey, '[REDACTED]');

    const delRes = deleteEmulatorSnapshot({
      projectId: 'demo-proj',
      name: 'golden-v1.0',
      baseDir: tmpDir,
    });
    assert.equal(delRes.deleted, true);
    assert.equal(
      loadEmulatorSnapshot({ projectId: 'demo-proj', name: 'golden-v1.0', baseDir: tmpDir }),
      null
    );

    // 3. Enforce max 50 snapshots per project (overwrite allowed)
    for (let i = 1; i <= MAX_SNAPSHOTS_PER_PROJECT; i += 1) {
      saveEmulatorSnapshot({
        projectId: 'demo-cap-proj',
        name: `snap-${i}`,
        payload: {},
        baseDir: tmpDir,
      });
    }
    // Overwriting an existing snapshot succeeds
    const overwritten = saveEmulatorSnapshot({
      projectId: 'demo-cap-proj',
      name: 'snap-1',
      description: 'updated',
      payload: {},
      baseDir: tmpDir,
    });
    assert.equal(overwritten.description, 'updated');

    // Creating a 51st distinct snapshot throws
    assert.throws(
      () =>
        saveEmulatorSnapshot({
          projectId: 'demo-cap-proj',
          name: 'snap-51',
          payload: {},
          baseDir: tmpDir,
        }),
      /Snapshot limit reached/i
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('cli/cloudpulse-emulators.mjs --help prints usage and exits 0', () => {
  const out = execFileSync(process.execPath, [CLI_PATH, '--help'], { encoding: 'utf8' });
  assert.match(out, /CloudPulse Local Emulators Developer Bridge CLI/);
  assert.match(out, /env\s+\[--project=<id>\]/);
  assert.match(out, /exec\s+\[--project=<id>\]/);
  assert.match(out, /--snapshot=<name>/);
});

test('cli/cloudpulse-emulators.mjs env & exec inject emulator env and propagate exact exit code', async () => {
  let restoreCalled = false;
  const server = http.createServer((req, res) => {
    if (req.url === '/api/project/demo-cli-proj/emulators/env?format=shell') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end("export GOOGLE_CLOUD_PROJECT='demo-cli-proj'\nexport PUBSUB_EMULATOR_HOST='127.0.0.1:8085'");
      return;
    }
    if (req.url === '/api/project/demo-cli-proj/emulators/env?format=json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          env: {
            GOOGLE_CLOUD_PROJECT: 'demo-cli-proj',
            PUBSUB_EMULATOR_HOST: '127.0.0.1:8085',
          },
        })
      );
      return;
    }
    if (
      req.method === 'POST' &&
      req.url === '/api/project/demo-cli-proj/emulators/snapshots/seed-1/restore'
    ) {
      restoreCalled = true;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const apiUrl = `http://127.0.0.1:${port}`;

  const runChild = (args) =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (d) => {
        stdout += d.toString('utf8');
      });
      child.stderr.on('data', (d) => {
        stderr += d.toString('utf8');
      });
      child.on('error', reject);
      child.on('exit', (status) => resolve({ status, stdout, stderr }));
    });

  try {
    const envRes = await runChild([
      CLI_PATH,
      'env',
      '--project=demo-cli-proj',
      '--format=shell',
      `--api=${apiUrl}`,
    ]);
    assert.equal(envRes.status, 0, envRes.stderr);
    assert.match(envRes.stdout, /export PUBSUB_EMULATOR_HOST='127\.0\.0\.1:8085'/);

    const execRes = await runChild([
      CLI_PATH,
      'exec',
      '--project=demo-cli-proj',
      '--snapshot=seed-1',
      `--api=${apiUrl}`,
      '--',
      process.execPath,
      '-e',
      'if (process.env.PUBSUB_EMULATOR_HOST !== "127.0.0.1:8085") process.exit(9); process.exit(42);',
    ]);
    assert.equal(restoreCalled, true);
    assert.equal(execRes.status, 42, execRes.stderr);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('snapshot byte cap rejects oversized writes, skips oversized files in list, and rejects oversized load', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-emu-cap-'));
  try {
    // 1. Oversized payload rejected on save
    const hugeStr = 'a'.repeat(MAX_SNAPSHOT_BYTES + 1024);
    assert.throws(
      () =>
        saveEmulatorSnapshot({
          projectId: 'demo-size-proj',
          name: 'too-big',
          payload: { blob: hugeStr },
          baseDir: tmpDir,
        }),
      /exceeds maximum allowed size/i
    );

    // 2. Pre-existing oversized file on disk is skipped by list and rejected by load
    const projDir = path.join(tmpDir, 'demo-size-proj');
    fs.mkdirSync(projDir, { recursive: true });
    const oversizedPath = path.join(projDir, 'oversized-disk.json');
    fs.writeFileSync(oversizedPath, Buffer.alloc(MAX_SNAPSHOT_BYTES + 64, 0x20));

    saveEmulatorSnapshot({
      projectId: 'demo-size-proj',
      name: 'normal-snap',
      payload: { pubsub: { topics: [{ name: 'projects/demo-size-proj/topics/t1' }], subscriptions: [] } },
      baseDir: tmpDir,
    });

    const listed = listEmulatorSnapshots({ projectId: 'demo-size-proj', baseDir: tmpDir });
    assert.equal(listed.length, 1);
    assert.equal(listed[0].name, 'normal-snap');

    assert.throws(
      () =>
        loadEmulatorSnapshot({
          projectId: 'demo-size-proj',
          name: 'oversized-disk',
          baseDir: tmpDir,
        }),
      /exceeds maximum allowed size/i
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('CLI validateApiBaseUrl & filterEmulatorEnvMap block SSRF and non-allowlisted env keys', () => {
  assert.equal(validateApiBaseUrl('http://127.0.0.1:4000/'), 'http://127.0.0.1:4000');
  assert.equal(validateApiBaseUrl('http://localhost:4000///'), 'http://localhost:4000');
  assert.equal(validateApiBaseUrl('http://[::1]:4000'), 'http://[::1]:4000');

  assert.throws(() => validateApiBaseUrl('http://169.254.169.254'), /Refusing non-loopback/i);
  assert.throws(() => validateApiBaseUrl('https://evil.example.com'), /Refusing non-loopback/i);
  assert.equal(
    validateApiBaseUrl('https://trusted.example.com/', { allowRemote: true }),
    'https://trusted.example.com'
  );
  assert.throws(() => validateApiBaseUrl('file:///etc/passwd'), /Unsupported --api URL protocol/i);
  assert.throws(
    () => validateApiBaseUrl('http://user:pass@127.0.0.1:4000'),
    /embedded credentials/i
  );

  const filtered = filterEmulatorEnvMap({
    GOOGLE_CLOUD_PROJECT: 'demo-proj',
    PUBSUB_EMULATOR_HOST: '127.0.0.1:8085',
    LD_PRELOAD: '/tmp/evil.so',
    NODE_OPTIONS: '--require /tmp/evil.js',
    PATH: '/evil/bin',
    DATABASE_URL: 12345,
  });
  assert.deepEqual(filtered, {
    GOOGLE_CLOUD_PROJECT: 'demo-proj',
    PUBSUB_EMULATOR_HOST: '127.0.0.1:8085',
  });
});

test('CLI works when invoked via symlink and rejects non-loopback --api on command line', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cp-emu-symlink-'));
  try {
    const symlinkPath = path.join(tmpDir, 'cloudpulse-emulators-link.mjs');
    fs.symlinkSync(CLI_PATH, symlinkPath);
    const out = execFileSync(process.execPath, [symlinkPath, '--help'], { encoding: 'utf8' });
    assert.match(out, /CloudPulse Local Emulators Developer Bridge CLI/);

    assert.throws(
      () =>
        execFileSync(
          process.execPath,
          [CLI_PATH, 'env', '--project=demo-proj', '--api=http://169.254.169.254'],
          { encoding: 'utf8', stdio: 'pipe' }
        ),
      /Refusing non-loopback/i
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
