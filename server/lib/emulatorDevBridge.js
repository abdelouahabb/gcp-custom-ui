import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { redactSecretsDeep } from './securityGuards.js';

export const MAX_SNAPSHOTS_PER_PROJECT = 50;
export const MAX_SNAPSHOT_BYTES = 10 * 1024 * 1024; // 10 MB
export const SNAPSHOT_NAME_RE = /^[a-zA-Z0-9._-]{1,64}$/;
export const PROJECT_ID_RE = /^[a-z0-9][a-z0-9-]{2,62}$/i;
const ENV_KEY_RE = /^[A-Z_][A-Z0-9_]*$/i;

export const DEFAULT_SNAPSHOTS_ROOT = path.resolve(
  process.cwd(),
  '.cloudpulse-logs',
  'emulator-snapshots'
);

const EMULATOR_ENV_MAPPING = {
  FIRESTORE: 'FIRESTORE_EMULATOR_HOST',
  PUBSUB: 'PUBSUB_EMULATOR_HOST',
  DATASTORE: 'DATASTORE_EMULATOR_HOST',
  SPANNER: 'SPANNER_EMULATOR_HOST',
  BIGTABLE: 'BIGTABLE_EMULATOR_HOST',
  ALLOYDB_OMNI: 'DATABASE_URL',
};

/**
 * Validates a snapshot name strictly against path traversal and invalid characters.
 */
export function validateSnapshotName(rawName) {
  const name = String(rawName ?? '').trim();
  if (!name || name === '.' || name === '..' || name.includes('..')) {
    throw new Error(
      'Invalid snapshot name: must be 1-64 characters matching [a-zA-Z0-9._-] and cannot be "." or "..".'
    );
  }
  if (name.includes('/') || name.includes('\\') || !SNAPSHOT_NAME_RE.test(name)) {
    throw new Error(
      `Invalid snapshot name "${name}": must match /^[a-zA-Z0-9._-]{1,64}$/ without path separators.`
    );
  }
  return name;
}

/**
 * Validates a GCP project ID for safe directory scoping.
 */
export function validateSafeProjectId(rawProjectId) {
  const projectId = String(rawProjectId ?? '').trim();
  if (!projectId || !PROJECT_ID_RE.test(projectId) || projectId.includes('..')) {
    throw new Error(`Invalid GCP project ID "${projectId}".`);
  }
  return projectId;
}

/**
 * Builds a live environment variable map from currently RUNNING emulators.
 * Only running emulators are included so developer SDKs do not accidentally target stopped ports.
 */
export function buildEmulatorEnvMap({ projectId, emulators = [] } = {}) {
  const cleanProject = String(projectId || '').trim() || 'local-dev';
  const envMap = {
    GOOGLE_CLOUD_PROJECT: cleanProject,
    GCLOUD_PROJECT: cleanProject,
  };

  if (!Array.isArray(emulators)) {
    return envMap;
  }

  for (const em of emulators) {
    if (!em || typeof em !== 'object') continue;
    const isRunning =
      String(em.status || '').toUpperCase() === 'RUNNING' || em.portOpen === true;
    if (!isRunning) continue;

    const type = String(em.emulatorType || '').trim().toUpperCase();
    const envKey = EMULATOR_ENV_MAPPING[type];
    if (!envKey) continue;

    if (type === 'ALLOYDB_OMNI') {
      const port = Number(em.port) || 5433;
      const password = em.omniPassword || 'localdevpass';
      const dbUrl =
        em.envVarValue && String(em.envVarValue).startsWith('postgresql://')
          ? String(em.envVarValue)
          : `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
      envMap.DATABASE_URL = dbUrl;
    } else {
      const hostPort = em.hostPort
        ? String(em.hostPort).trim()
        : em.port
          ? `127.0.0.1:${em.port}`
          : null;
      if (hostPort) {
        envMap[envKey] = hostPort;
      }
    }
  }

  return envMap;
}

function escapePosixSingleQuoted(val) {
  return `'${String(val).replace(/'/g, `'\\''`)}'`;
}

function escapeFishSingleQuoted(val) {
  return `'${String(val).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

function formatDotenvValue(val) {
  const str = String(val);
  if (str === '') return '""';
  if (/[\s#"'`$\\\r\n]/.test(str)) {
    const escaped = str
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n');
    return `"${escaped}"`;
  }
  return str;
}

/**
 * Formats an emulator env map into dotenv, POSIX shell, fish, VS Code launch.json snippet, or JSON.
 */
export function formatEmulatorEnv(envMap = {}, format = 'dotenv') {
  const entries = Object.entries(envMap || {}).filter(
    ([k, v]) => ENV_KEY_RE.test(k) && v !== undefined && v !== null
  );
  const fmt = String(format || 'dotenv').trim().toLowerCase();

  if (fmt === 'json') {
    const cleanObj = Object.fromEntries(entries.map(([k, v]) => [k, String(v)]));
    return JSON.stringify(cleanObj, null, 2);
  }

  if (fmt === 'vscode') {
    const cleanObj = Object.fromEntries(entries.map(([k, v]) => [k, String(v)]));
    const body = JSON.stringify(cleanObj, null, 2);
    return `"env": ${body}`;
  }

  if (fmt === 'shell') {
    return entries
      .map(([k, v]) => `export ${k}=${escapePosixSingleQuoted(v)}`)
      .join('\n');
  }

  if (fmt === 'fish') {
    return entries
      .map(([k, v]) => `set -gx ${k} ${escapeFishSingleQuoted(v)}`)
      .join('\n');
  }

  // Default: dotenv
  return entries.map(([k, v]) => `${k}=${formatDotenvValue(v)}`).join('\n');
}

/**
 * Generates zero-placeholder copy-paste client snippets using the exact live ports from envMap.
 */
export function buildSdkQuickstarts({ projectId, envMap = {} } = {}) {
  const proj = String(projectId || envMap.GOOGLE_CLOUD_PROJECT || 'local-dev').trim();
  const fsHost = envMap.FIRESTORE_EMULATOR_HOST || null;
  const psHost = envMap.PUBSUB_EMULATOR_HOST || null;
  const dsHost = envMap.DATASTORE_EMULATOR_HOST || null;
  const spHost = envMap.SPANNER_EMULATOR_HOST || null;
  const btHost = envMap.BIGTABLE_EMULATOR_HOST || null;
  const dbUrl = envMap.DATABASE_URL || null;

  const nodeLines = [
    `// Node.js (ESM) — Auto-routes to CloudPulse local emulators via env vars`,
    `// Run with: node cli/cloudpulse-emulators.mjs exec --project=${proj} -- node app.mjs`,
  ];
  if (fsHost) {
    nodeLines.push(
      `import { Firestore } from '@google-cloud/firestore';`,
      `// FIRESTORE_EMULATOR_HOST=${fsHost}`,
      `const firestore = new Firestore({ projectId: process.env.GOOGLE_CLOUD_PROJECT || '${proj}' });`,
      `await firestore.collection('dev_checks').doc('ping').set({ ok: true, ts: Date.now() });`
    );
  }
  if (psHost) {
    nodeLines.push(
      `import { PubSub } from '@google-cloud/pubsub';`,
      `// PUBSUB_EMULATOR_HOST=${psHost}`,
      `const pubsub = new PubSub({ projectId: process.env.GOOGLE_CLOUD_PROJECT || '${proj}' });`,
      `const [topic] = await pubsub.topic('dev-events').get({ autoCreate: true });`,
      `await topic.publishMessage({ json: { source: 'local-dev', ok: true } });`
    );
  }
  if (dbUrl) {
    nodeLines.push(
      `import pg from 'pg';`,
      `// DATABASE_URL=${dbUrl}`,
      `const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL || '${dbUrl}' });`,
      `const { rows } = await pool.query('SELECT current_setting(\\'server_version\\') AS pg_version, now()');`,
      `console.log(rows[0]);`
    );
  }
  if (!fsHost && !psHost && !dbUrl) {
    nodeLines.push(
      `// Start Firestore, Pub/Sub, or AlloyDB Omni in CloudPulse to populate live emulator ports.`,
      `console.log('GOOGLE_CLOUD_PROJECT =', process.env.GOOGLE_CLOUD_PROJECT || '${proj}');`
    );
  }

  const pyLines = [
    `# Python 3 — Auto-routes to CloudPulse local emulators via env vars`,
    `# Run with: node cli/cloudpulse-emulators.mjs exec --project=${proj} -- python3 app.py`,
    `import os`,
  ];
  if (fsHost) {
    pyLines.push(
      `from google.cloud import firestore`,
      `# FIRESTORE_EMULATOR_HOST=${fsHost}`,
      `db = firestore.Client(project=os.getenv("GOOGLE_CLOUD_PROJECT", "${proj}"))`,
      `db.collection("dev_checks").document("ping").set({"ok": True})`
    );
  }
  if (psHost) {
    pyLines.push(
      `from google.cloud import pubsub_v1`,
      `# PUBSUB_EMULATOR_HOST=${psHost}`,
      `publisher = pubsub_v1.PublisherClient()`,
      `topic_path = publisher.topic_path(os.getenv("GOOGLE_CLOUD_PROJECT", "${proj}"), "dev-events")`,
      `publisher.publish(topic_path, b'{"ok": true}').result()`
    );
  }
  if (dbUrl) {
    pyLines.push(
      `import psycopg`,
      `# DATABASE_URL=${dbUrl}`,
      `with psycopg.connect(os.getenv("DATABASE_URL", "${dbUrl}")) as conn:`,
      `    print(conn.execute("SELECT version(), now()").fetchone())`
    );
  }
  if (!fsHost && !psHost && !dbUrl) {
    pyLines.push(
      `# Start Firestore, Pub/Sub, or AlloyDB Omni in CloudPulse to populate live emulator ports.`,
      `print("GOOGLE_CLOUD_PROJECT =", os.getenv("GOOGLE_CLOUD_PROJECT", "${proj}"))`
    );
  }

  const goLines = [
    `// Go — Auto-routes to CloudPulse local emulators via env vars`,
    `// Run with: node cli/cloudpulse-emulators.mjs exec --project=${proj} -- go run .`,
    `package main`,
    ``,
    `import (`,
    `\t"context"`,
    `\t"fmt"`,
    `\t"os"`,
  ];
  if (fsHost) goLines.push(`\t"cloud.google.com/go/firestore"`);
  if (psHost) goLines.push(`\t"cloud.google.com/go/pubsub"`);
  goLines.push(`)`, ``, `func main() {`, `\tctx := context.Background()`, `\tprojectID := os.Getenv("GOOGLE_CLOUD_PROJECT")`, `\tif projectID == "" { projectID = "${proj}" }`);
  if (fsHost) {
    goLines.push(
      `\t// FIRESTORE_EMULATOR_HOST=${fsHost}`,
      `\tfsClient, err := firestore.NewClient(ctx, projectID)`,
      `\tif err != nil { panic(err) }`,
      `\tdefer fsClient.Close()`,
      `\t_, _ = fsClient.Collection("dev_checks").Doc("ping").Set(ctx, map[string]any{"ok": true})`
    );
  }
  if (psHost) {
    goLines.push(
      `\t// PUBSUB_EMULATOR_HOST=${psHost}`,
      `\tpsClient, err := pubsub.NewClient(ctx, projectID)`,
      `\tif err != nil { panic(err) }`,
      `\tdefer psClient.Close()`,
      `\tfmt.Println("Pub/Sub client connected to", os.Getenv("PUBSUB_EMULATOR_HOST"))`
    );
  }
  if (!fsHost && !psHost) {
    goLines.push(`\tfmt.Println("GOOGLE_CLOUD_PROJECT =", projectID)`);
  }
  goLines.push(`}`);

  const curlLines = [
    `# Direct curl / psql against live local emulators for project ${proj}`,
  ];
  if (psHost) {
    curlLines.push(
      `# Pub/Sub (${psHost}): list topics`,
      `curl -sS "http://${psHost}/v1/projects/${proj}/topics"`
    );
  }
  if (fsHost) {
    curlLines.push(
      `# Firestore (${fsHost}): list top-level collections`,
      `curl -sS -X POST "http://${fsHost}/v1/projects/${proj}/databases/(default)/documents:listCollectionIds" -H "Authorization: Bearer owner" -H "Content-Type: application/json" -d '{}'`
    );
  }
  if (dsHost) {
    curlLines.push(`# Datastore (${dsHost}): health check`, `curl -sS "http://${dsHost}/"`);
  }
  if (spHost) {
    curlLines.push(`# Spanner gRPC (${spHost}): set SPANNER_EMULATOR_HOST=${spHost}`);
  }
  if (btHost) {
    curlLines.push(
      `# Bigtable (${btHost}): list tables with cbt`,
      `BIGTABLE_EMULATOR_HOST=${btHost} cbt -project=${proj} -instance=local-bt ls`
    );
  }
  if (dbUrl) {
    curlLines.push(
      `# AlloyDB Omni / PG 18: interactive SQL shell`,
      `psql "${dbUrl}" -c "SELECT current_setting('server_version') AS pg_version, now();"`
    );
  }
  if (!psHost && !fsHost && !dsHost && !spHost && !btHost && !dbUrl) {
    curlLines.push(`# No emulators currently running. Start one in CloudPulse Local Emulators Studio first.`);
  }

  return {
    node: nodeLines.join('\n'),
    python: pyLines.join('\n'),
    go: goLines.join('\n'),
    curl_psql: curlLines.join('\n'),
  };
}

function resolveProjectSnapshotDir(projectId, baseDir = DEFAULT_SNAPSHOTS_ROOT) {
  const safeProject = validateSafeProjectId(projectId);
  const root = path.resolve(baseDir || DEFAULT_SNAPSHOTS_ROOT);
  const projDir = path.resolve(root, safeProject);
  if (!projDir.startsWith(`${root}${path.sep}`)) {
    throw new Error('Resolved project snapshot directory escapes root.');
  }
  return { root, projDir, safeProject };
}

function resolveSnapshotFilePath(projectId, name, baseDir = DEFAULT_SNAPSHOTS_ROOT) {
  const safeName = validateSnapshotName(name);
  const { projDir, safeProject } = resolveProjectSnapshotDir(projectId, baseDir);
  const filePath = path.resolve(projDir, `${safeName}.json`);
  if (!filePath.startsWith(`${projDir}${path.sep}`)) {
    throw new Error('Resolved snapshot file path escapes project directory.');
  }
  return { projDir, filePath, safeProject, safeName };
}

function computeSnapshotSummary(data = {}) {
  const pubsubTopics = Array.isArray(data?.pubsub?.topics) ? data.pubsub.topics.length : 0;
  const pubsubSubscriptions = Array.isArray(data?.pubsub?.subscriptions)
    ? data.pubsub.subscriptions.length
    : 0;
  const collections = Array.isArray(data?.firestore?.collections)
    ? data.firestore.collections
    : [];
  const firestoreCollections = collections.length;
  const firestoreDocuments = collections.reduce(
    (sum, col) => sum + (Array.isArray(col?.documents) ? col.documents.length : 0),
    0
  );
  return {
    pubsubTopics,
    pubsubSubscriptions,
    firestoreCollections,
    firestoreDocuments,
  };
}

/**
 * Atomically saves a named golden emulator snapshot (max 50 per project, secret-redacted).
 */
export function saveEmulatorSnapshot({
  projectId,
  name,
  description = '',
  payload = {},
  baseDir = DEFAULT_SNAPSHOTS_ROOT,
} = {}) {
  const { projDir, filePath, safeProject, safeName } = resolveSnapshotFilePath(
    projectId,
    name,
    baseDir
  );

  fs.mkdirSync(projDir, { recursive: true });

  const exists = fs.existsSync(filePath);
  if (!exists) {
    const existingFiles = fs
      .readdirSync(projDir)
      .filter((f) => f.endsWith('.json') && !f.endsWith('.tmp'));
    if (existingFiles.length >= MAX_SNAPSHOTS_PER_PROJECT) {
      throw new Error(
        `Snapshot limit reached (${MAX_SNAPSHOTS_PER_PROJECT} snapshots max per project). Delete an older snapshot before creating "${safeName}".`
      );
    }
  }

  const nowIso = new Date().toISOString();
  let previousCreatedAt = null;
  if (exists) {
    try {
      const prevStat = fs.statSync(filePath);
      if (prevStat.isFile() && prevStat.size <= MAX_SNAPSHOT_BYTES) {
        const prev = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        previousCreatedAt = prev?.createdAt || null;
      }
    } catch {
      previousCreatedAt = null;
    }
  }

  const redactedData = redactSecretsDeep(payload || {});
  const redactedDescription = redactSecretsDeep(String(description || '').trim().slice(0, 280));
  const summary = computeSnapshotSummary(redactedData);

  const record = {
    version: 1,
    name: safeName,
    projectId: safeProject,
    description: redactedDescription,
    createdAt: previousCreatedAt || nowIso,
    updatedAt: nowIso,
    summary,
    data: redactedData,
  };

  const serialized = JSON.stringify(record, null, 2);
  const sizeBytes = Buffer.byteLength(serialized, 'utf8');
  if (sizeBytes > MAX_SNAPSHOT_BYTES) {
    throw new Error(
      `Snapshot payload exceeds maximum allowed size (${MAX_SNAPSHOT_BYTES} bytes).`
    );
  }
  const tmpSuffix = `${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const tmpPath = `${filePath}.${tmpSuffix}`;

  try {
    fs.writeFileSync(tmpPath, serialized, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
    } catch {
      // ignore cleanup error
    }
    throw err;
  }

  return {
    name: record.name,
    projectId: record.projectId,
    description: record.description,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    sizeBytes,
    summary: record.summary,
  };
}

/**
 * Lists all saved golden emulator snapshots for a project, sorted newest first.
 */
export function listEmulatorSnapshots({ projectId, baseDir = DEFAULT_SNAPSHOTS_ROOT } = {}) {
  const { projDir } = resolveProjectSnapshotDir(projectId, baseDir);
  if (!fs.existsSync(projDir)) {
    return [];
  }

  const files = fs
    .readdirSync(projDir)
    .filter((f) => f.endsWith('.json') && !f.endsWith('.tmp'));

  const items = [];
  for (const file of files) {
    const fullPath = path.join(projDir, file);
    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || stat.size > MAX_SNAPSHOT_BYTES) continue;
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      items.push({
        name: parsed?.name || file.replace(/\.json$/, ''),
        projectId: parsed?.projectId || projectId,
        description: parsed?.description || '',
        createdAt: parsed?.createdAt || stat.birthtime.toISOString(),
        updatedAt: parsed?.updatedAt || stat.mtime.toISOString(),
        sizeBytes: stat.size,
        summary: parsed?.summary || computeSnapshotSummary(parsed?.data),
      });
    } catch {
      // Skip unreadable/corrupt JSON files
    }
  }

  items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return items;
}

/**
 * Loads a single named golden emulator snapshot, or returns null if not found.
 */
export function loadEmulatorSnapshot({ projectId, name, baseDir = DEFAULT_SNAPSHOTS_ROOT } = {}) {
  const { filePath, safeName } = resolveSnapshotFilePath(projectId, name, baseDir);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size > MAX_SNAPSHOT_BYTES) {
    throw new Error(
      `Snapshot "${safeName}" exceeds maximum allowed size (${MAX_SNAPSHOT_BYTES} bytes).`
    );
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Deletes a named golden emulator snapshot cleanly.
 */
export function deleteEmulatorSnapshot({
  projectId,
  name,
  baseDir = DEFAULT_SNAPSHOTS_ROOT,
} = {}) {
  const { filePath, safeName } = resolveSnapshotFilePath(projectId, name, baseDir);
  if (!fs.existsSync(filePath)) {
    return { deleted: false, name: safeName };
  }
  fs.rmSync(filePath, { force: true });
  return { deleted: true, name: safeName };
}
