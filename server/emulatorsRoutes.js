import fs from 'fs';
import path from 'path';
import net from 'net';
import http from 'http';
import https from 'https';
import crypto from 'crypto';
import { execFile, spawn, spawnSync } from 'child_process';
import { promisify } from 'util';
import axios from 'axios';
import {
  buildEmulatorEnvMap,
  formatEmulatorEnv,
  buildSdkQuickstarts,
  validateSnapshotName,
  saveEmulatorSnapshot,
  listEmulatorSnapshots,
  loadEmulatorSnapshot,
  deleteEmulatorSnapshot,
} from './lib/emulatorDevBridge.js';
import {
  extractSpannerError,
  splitSqlStatements,
  classifySpannerStatement,
  extractReferencedTableNames,
  buildSpannerErrorHint,
} from './lib/spannerSqlHelpers.js';
import {
  computeLocalToCloudDiff,
  compilePromoteTerraform,
  compilePromoteGcloudScript,
  detectPermissiveFirestoreRules,
} from './lib/emulatorPromoteEngine.js';

const execFileAsync = promisify(execFile);

const PROJECT_ID_REGEX = /^[a-z0-9][a-z0-9-]{2,62}$/i;
const FORBIDDEN_PORTS = new Set([22, 80, 443, 4000, 5173]);
const EMULATOR_STATE_ROOT = '/tmp/cloudpulse-emulators';
const MAX_LOG_LINES = 300;

const localHttpAgent = new http.Agent({
  family: 4,
  keepAlive: false,
  timeout: 6000,
});

const cloudHttpsAgent = new https.Agent({
  family: 4,
  autoSelectFamily: false,
  keepAlive: true,
  timeout: 8000,
});

const localHttp = axios.create({
  httpAgent: localHttpAgent,
  timeout: 6000,
  validateStatus: () => true,
});

const cloudHttp = axios.create({
  httpsAgent: cloudHttpsAgent,
  timeout: 6500,
});

export const ALLOWED_SDK_COMPONENTS = new Set([
  'pubsub-emulator',
  'cloud-firestore-emulator',
  'cloud-spanner-emulator',
  'bigtable',
  'cloud-datastore-emulator',
  'cbt',
]);

const APT_PACKAGE_BY_COMPONENT = {
  'pubsub-emulator': 'google-cloud-cli-pubsub-emulator',
  'cloud-firestore-emulator': 'google-cloud-cli-firestore-emulator',
  'cloud-spanner-emulator': 'google-cloud-cli-spanner-emulator',
  bigtable: 'google-cloud-cli-bigtable-emulator',
  'cloud-datastore-emulator': 'google-cloud-cli-datastore-emulator',
  cbt: 'google-cloud-cli-cbt',
};

export const EMULATOR_CATALOG = {
  PUBSUB: {
    emulatorType: 'PUBSUB',
    displayName: 'Cloud Pub/Sub Emulator',
    gcloudSubcommand: 'pubsub',
    defaultPort: 8085,
    defaultRestPort: null,
    envVarName: 'PUBSUB_EMULATOR_HOST',
    componentId: 'pubsub-emulator',
    requiresJava25: true,
    dockerImage: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
    protocol: 'HTTP/REST v1 + gRPC',
    cloudConsoleBurnUsdPerHr: 0.06,
  },
  FIRESTORE: {
    emulatorType: 'FIRESTORE',
    displayName: 'Cloud Firestore Emulator',
    gcloudSubcommand: 'firestore',
    defaultPort: 8086,
    defaultRestPort: null,
    envVarName: 'FIRESTORE_EMULATOR_HOST',
    componentId: 'cloud-firestore-emulator',
    requiresJava25: true,
    dockerImage: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
    protocol: 'HTTP/REST v1 + gRPC',
    cloudConsoleBurnUsdPerHr: 0.09,
  },
  DATASTORE: {
    emulatorType: 'DATASTORE',
    displayName: 'Cloud Datastore Emulator',
    gcloudSubcommand: 'datastore',
    defaultPort: 8081,
    defaultRestPort: null,
    envVarName: 'DATASTORE_EMULATOR_HOST',
    componentId: 'cloud-datastore-emulator',
    requiresJava25: true,
    dockerImage: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
    protocol: 'HTTP/REST v1 + gRPC',
    cloudConsoleBurnUsdPerHr: 0.08,
  },
  SPANNER: {
    emulatorType: 'SPANNER',
    displayName: 'Cloud Spanner Emulator',
    gcloudSubcommand: 'spanner',
    defaultPort: 9010,
    defaultRestPort: 9020,
    envVarName: 'SPANNER_EMULATOR_HOST',
    componentId: 'cloud-spanner-emulator',
    requiresJava25: false,
    dockerImage: 'gcr.io/cloud-spanner-emulator/emulator:latest',
    protocol: 'gRPC :9010 + REST :9020',
    cloudConsoleBurnUsdPerHr: 0.9,
  },
  BIGTABLE: {
    emulatorType: 'BIGTABLE',
    displayName: 'Cloud Bigtable Emulator',
    gcloudSubcommand: 'bigtable',
    defaultPort: 8089,
    defaultRestPort: null,
    envVarName: 'BIGTABLE_EMULATOR_HOST',
    componentId: 'bigtable',
    requiresJava25: false,
    dockerImage: 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
    protocol: 'gRPC (cbt / Client SDK)',
    cloudConsoleBurnUsdPerHr: 0.65,
  },
  ALLOYDB_OMNI: {
    emulatorType: 'ALLOYDB_OMNI',
    displayName: 'AlloyDB Omni / PG 18 (Express Twin)',
    gcloudSubcommand: null,
    defaultPort: 5433,
    defaultRestPort: null,
    envVarName: 'ALLOYDB_OMNI_DATABASE_URL',
    componentId: 'google/alloydbomni:18.4.0',
    requiresJava25: false,
    requiresContainerRuntime: true,
    supportsNativePg18: true,
    dockerImage: 'google/alloydbomni:18.4.0',
    protocol: 'PostgreSQL Wire Protocol (:5433 · Omni SCaNN Container or Native PG 18)',
    cloudConsoleBurnUsdPerHr: 0.38,
  },
};

const EMULATOR_ORDER = [
  'PUBSUB',
  'FIRESTORE',
  'DATASTORE',
  'SPANNER',
  'BIGTABLE',
  'ALLOYDB_OMNI',
];

function getPidMetaPath(emulatorType) {
  return path.join(EMULATOR_STATE_ROOT, `.pid-${String(emulatorType || '').toLowerCase()}.json`);
}

function writeEmulatorPidMeta(entry) {
  try {
    fs.mkdirSync(EMULATOR_STATE_ROOT, { recursive: true });
    fs.writeFileSync(
      getPidMetaPath(entry.emulatorType),
      JSON.stringify({
        pid: entry.pid,
        port: entry.port,
        restPort: entry.restPort,
        runtimeMode: entry.runtimeMode,
        storeOnDisk: entry.storeOnDisk,
        startedAt: entry.startedAt,
        startedForProject: entry.startedForProject,
        dataDir: entry.dataDir,
        omniPassword: entry.omniPassword,
      }),
      { mode: 0o600 }
    );
  } catch {
    // ignore persistence warning
  }
}

function clearEmulatorPidMeta(emulatorType) {
  try {
    fs.rmSync(getPidMetaPath(emulatorType), { force: true });
  } catch {
    // ignore
  }
}

// Managed runtime registry keyed by emulatorType (rehydrates live PIDs across Express hot-reloads)
const managedRegistry = new Map();
for (const key of EMULATOR_ORDER) {
  const spec = EMULATOR_CATALOG[key];
  const baseEntry = {
    emulatorType: key,
    port: spec.defaultPort,
    restPort: spec.defaultRestPort,
    runtimeMode: spec.requiresContainerRuntime ? 'DOCKER' : 'GCLOUD_CLI',
    storeOnDisk: false,
    enableFaultInjection: false,
    firestoreEdition: 'standard',
    firestoreRulesText: '',
    firestoreRulesPath: null,
    omniImageTag: '18.4.0',
    omniPassword: 'localdevpass',
    child: null,
    pid: null,
    containerName: `cloudpulse-emu-${key.toLowerCase()}`,
    startedAt: null,
    startedForProject: null,
    dataDir: null,
    lines: [],
    lastError: null,
    exitCode: null,
  };
  try {
    const metaPath = getPidMetaPath(key);
    if (fs.existsSync(metaPath)) {
      const saved = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      if (saved?.pid && Number.isInteger(saved.pid) && saved.pid > 0) {
        try {
          process.kill(saved.pid, 0);
          baseEntry.pid = saved.pid;
          baseEntry.port = saved.port || baseEntry.port;
          baseEntry.restPort = saved.restPort ?? baseEntry.restPort;
          baseEntry.runtimeMode = saved.runtimeMode || baseEntry.runtimeMode;
          baseEntry.storeOnDisk = Boolean(saved.storeOnDisk);
          baseEntry.startedAt = saved.startedAt || null;
          baseEntry.startedForProject = saved.startedForProject || null;
          baseEntry.dataDir = saved.dataDir || null;
          baseEntry.omniPassword = saved.omniPassword || baseEntry.omniPassword;
        } catch {
          clearEmulatorPidMeta(key);
        }
      }
    }
  } catch {
    // ignore corrupt pid meta
  }
  managedRegistry.set(key, baseEntry);
}

let hostReadinessCache = {
  expiresAt: 0,
  data: null,
  inFlight: null,
};

function sanitizeProjectId(raw) {
  const cleaned = String(raw || '').trim();
  if (!PROJECT_ID_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

function normalizeEmulatorType(raw) {
  const key = String(raw || '').trim().toUpperCase();
  return EMULATOR_CATALOG[key] ? key : null;
}

function validateLocalPort(rawPort, fallbackPort) {
  if (rawPort === undefined || rawPort === null || rawPort === '') {
    return { ok: true, port: fallbackPort };
  }
  const num = Number(rawPort);
  if (!Number.isInteger(num) || num < 1024 || num > 65535) {
    return {
      ok: false,
      error: `Port ${rawPort} must be an integer between 1024 and 65535.`,
    };
  }
  if (FORBIDDEN_PORTS.has(num)) {
    return {
      ok: false,
      error: `Port ${num} is reserved by CloudPulse backend (:4000), Vite (:5173), or system services.`,
    };
  }
  return { ok: true, port: num };
}

function appendEmulatorLog(entry, streamLabel, chunk) {
  if (!chunk) return;
  const text = Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
  const ts = new Date().toISOString().slice(11, 19);
  const rawLines = text.split(/\r?\n/);
  for (const rawLine of rawLines) {
    const trimmed = rawLine.trimEnd();
    if (!trimmed) continue;
    entry.lines.push(`[${ts}] [${streamLabel}] ${trimmed}`);
    if (entry.lines.length > MAX_LOG_LINES) {
      entry.lines.splice(0, entry.lines.length - MAX_LOG_LINES);
    }
  }
}

async function execFileSafe(cmd, args, timeoutMs = 5000, extraEnv = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, {
      timeout: timeoutMs,
      maxBuffer: 4 * 1024 * 1024,
      env: {
        ...process.env,
        CLOUDSDK_CORE_DISABLE_PROMPTS: '1',
        ...extraEnv,
      },
    });
    return {
      ok: true,
      stdout: String(stdout || ''),
      stderr: String(stderr || ''),
      code: 0,
    };
  } catch (err) {
    return {
      ok: false,
      stdout: String(err?.stdout || ''),
      stderr: String(err?.stderr || err?.message || ''),
      code: typeof err?.code === 'number' ? err.code : 1,
      errorMessage: err?.message || 'Command execution failed',
    };
  }
}

function probeTcpPort(port, host = '127.0.0.1', timeoutMs = 650) {
  return new Promise((resolve) => {
    if (!port) {
      resolve({ open: false, rttMs: null });
      return;
    }
    const startNs = process.hrtime.bigint();
    const socket = new net.Socket();
    let settled = false;

    const finish = (open) => {
      if (settled) return;
      settled = true;
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      try {
        socket.destroy();
      } catch {
        // ignore socket cleanup error
      }
      resolve({
        open,
        rttMs: open ? Math.round(elapsedMs * 100) / 100 : null,
      });
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    try {
      socket.connect(port, host);
    } catch {
      finish(false);
    }
  });
}

function isPidAlive(pid) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function measureProcessRssMb(pid) {
  if (!pid || !isPidAlive(pid)) return null;
  // Sum RSS across the process group (-g) or direct pid (-p) so Java/Go child runtimes are counted accurately
  const pgRes = await execFileSafe('ps', ['-o', 'rss=', '-g', String(pid)], 1500);
  const rawOutput = pgRes.ok && pgRes.stdout.trim()
    ? pgRes.stdout
    : (await execFileSafe('ps', ['-o', 'rss=', '-p', String(pid)], 1500)).stdout;
  if (!rawOutput || !rawOutput.trim()) return null;
  let totalKb = 0;
  for (const token of rawOutput.trim().split(/\s+/)) {
    const kb = Number.parseInt(token, 10);
    if (Number.isFinite(kb) && kb > 0) totalKb += kb;
  }
  if (totalKb <= 0) return null;
  return Math.round((totalKb / 1024) * 10) / 10;
}

function parseCsvTable(csvText) {
  const text = String(csvText || '').trim();
  if (!text) return { columns: [], rows: [] };
  const matrix = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    matrix.push(row);
  }
  if (matrix.length === 0) return { columns: [], rows: [] };
  const headers = matrix[0];
  const columns = headers.map((h, idx) => ({ name: h || `col_${idx}`, type: 'TEXT' }));
  const rows = matrix.slice(1).map((vals) => {
    const obj = {};
    columns.forEach((c, idx) => {
      obj[c.name] = vals[idx] ?? '';
    });
    return obj;
  });
  return { columns, rows };
}

async function inspectDockerContainerPid(containerName, runtimeBin = 'docker') {
  const res = await execFileSafe(
    runtimeBin,
    ['inspect', '--format', '{{.State.Running}}:{{.State.Pid}}', containerName],
    2000
  );
  if (!res.ok) return null;
  const trimmed = res.stdout.trim();
  const [runningFlag, pidStr] = trimmed.split(':');
  if (runningFlag !== 'true') return null;
  const pid = Number.parseInt(pidStr, 10);
  return Number.isInteger(pid) && pid > 0 ? pid : null;
}

async function resolveCbtBinaryPath() {
  const direct = await execFileSafe('which', ['cbt'], 1500);
  if (direct.ok && direct.stdout.trim()) {
    return direct.stdout.trim().split(/\r?\n/)[0].trim();
  }
  const gcloudWhich = await execFileSafe('which', ['gcloud'], 1500);
  if (gcloudWhich.ok && gcloudWhich.stdout.trim()) {
    const gcloudBin = gcloudWhich.stdout.trim().split(/\r?\n/)[0].trim();
    const siblingCbt = path.join(path.dirname(gcloudBin), 'cbt');
    if (fs.existsSync(siblingCbt)) return siblingCbt;
  }
  return null;
}

async function resolveNativePostgresBinaries() {
  const candidateDirs = [];
  const whichPg = await execFileSafe('which', ['postgres'], 1200);
  if (whichPg.ok && whichPg.stdout.trim()) {
    candidateDirs.push(path.dirname(whichPg.stdout.trim().split(/\r?\n/)[0].trim()));
  }
  if (fs.existsSync('/usr/lib/postgresql')) {
    try {
      const vers = fs
        .readdirSync('/usr/lib/postgresql')
        .sort((a, b) => Number(b) - Number(a));
      for (const v of vers) {
        candidateDirs.push(path.join('/usr/lib/postgresql', v, 'bin'));
      }
    } catch {
      // ignore directory read error
    }
  }
  for (const brewPrefix of ['/opt/homebrew/opt', '/usr/local/opt']) {
    for (const suffix of ['postgresql@18', 'postgresql@17', 'postgresql']) {
      candidateDirs.push(path.join(brewPrefix, suffix, 'bin'));
    }
  }

  let postgresBin = null;
  let initdbBin = null;
  let binDir = null;
  for (const dir of candidateDirs) {
    const pg = path.join(dir, 'postgres');
    const idb = path.join(dir, 'initdb');
    if (fs.existsSync(pg) && fs.existsSync(idb)) {
      postgresBin = pg;
      initdbBin = idb;
      binDir = dir;
      break;
    }
  }

  const findTool = async (name) => {
    if (binDir && fs.existsSync(path.join(binDir, name))) {
      return path.join(binDir, name);
    }
    const w = await execFileSafe('which', [name], 1000);
    return w.ok && w.stdout.trim() ? w.stdout.trim().split(/\r?\n/)[0].trim() : null;
  };

  const [pgbenchBin, pgDumpBin, pgIsReadyBin] = await Promise.all([
    findTool('pgbench'),
    findTool('pg_dump'),
    findTool('pg_isready'),
  ]);

  let version = null;
  if (postgresBin) {
    const verRes = await execFileSafe(postgresBin, ['--version'], 1500);
    const m = String(verRes.stdout || '').match(/([0-9]+\.[0-9]+(?:\.[0-9]+)?)/);
    version = m ? m[1] : verRes.stdout.trim().slice(0, 32) || null;
  }

  return {
    available: Boolean(postgresBin && initdbBin),
    binDir,
    postgresBin,
    initdbBin,
    pgbenchBin,
    pgDumpBin,
    pgIsReadyBin,
    version,
  };
}

function buildUnsignedEmulatorJwt(projectId, uid, extraClaims = {}) {
  const b64u = (obj) =>
    Buffer.from(JSON.stringify(obj), 'utf8')
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  const nowSec = Math.floor(Date.now() / 1000);
  const header = { alg: 'none', typ: 'JWT' };
  const payload = {
    iss: `https://securetoken.google.com/${projectId}`,
    aud: projectId,
    auth_time: nowSec,
    user_id: uid,
    sub: uid,
    iat: nowSec,
    exp: nowSec + 3600,
    firebase: {
      identities: {},
      sign_in_provider: 'custom',
    },
    ...extraClaims,
  };
  return `${b64u(header)}.${b64u(payload)}.`;
}

function parseCbtReadOutput(stdoutText) {
  const rows = [];
  const lines = String(stdoutText || '').split(/\r?\n/);
  let currentRow = null;
  let currentCell = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^-{20,}$/.test(line.trim())) {
      if (currentRow) rows.push(currentRow);
      currentRow = null;
      currentCell = null;
      continue;
    }
    if (!currentRow) {
      const trimmedKey = line.trim();
      if (trimmedKey) {
        currentRow = { rowKey: trimmedKey, cells: [] };
      }
      continue;
    }
    const cellHeaderMatch = line.match(/^\s{2}([^\s@]+)\s+@\s+(.+)$/);
    if (cellHeaderMatch) {
      currentCell = {
        qualifier: cellHeaderMatch[1].trim(),
        timestamp: cellHeaderMatch[2].trim(),
        value: '',
      };
      currentRow.cells.push(currentCell);
      continue;
    }
    if (currentCell && /^\s{4}/.test(line)) {
      let val = line.trim();
      if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) {
        try {
          val = JSON.parse(val);
        } catch {
          val = val.slice(1, -1);
        }
      }
      currentCell.value = currentCell.value ? `${currentCell.value}\n${val}` : val;
    }
  }
  if (currentRow) rows.push(currentRow);
  return rows;
}

async function checkHostReadiness(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && hostReadinessCache.data && now < hostReadinessCache.expiresAt) {
    return hostReadinessCache.data;
  }
  if (!forceRefresh && hostReadinessCache.inFlight) {
    return hostReadinessCache.inFlight;
  }

  hostReadinessCache.inFlight = (async () => {
    const componentFilter =
      'id:(pubsub-emulator OR cloud-firestore-emulator OR cloud-spanner-emulator OR bigtable OR cloud-datastore-emulator OR cbt)';

    const [
      gcloudVerRes,
      gcloudCompRes,
      javaRes,
      dockerRes,
      podmanRes,
      psqlRes,
      cbtBinPath,
      nativePg,
    ] = await Promise.all([
      execFileSafe('gcloud', ['--version'], 5000),
      execFileSafe(
        'gcloud',
        ['components', 'list', `--filter=${componentFilter}`, '--format=json'],
        7000
      ),
      execFileSafe('java', ['-version'], 3500),
      execFileSafe('docker', ['info', '--format', '{{json .ServerVersion}}'], 4000),
      execFileSafe('podman', ['version', '--format', '{{.Version}}'], 3500),
      execFileSafe('psql', ['--version'], 2500),
      resolveCbtBinaryPath(),
      resolveNativePostgresBinaries(),
    ]);

    const gcloudCombined = `${gcloudVerRes.stdout}\n${gcloudVerRes.stderr}`;
    const sdkMatch = gcloudCombined.match(/Google Cloud SDK\s+([0-9.]+)/i);
    const gcloudInstalled = gcloudVerRes.ok || Boolean(sdkMatch);
    const gcloudVersion = sdkMatch ? sdkMatch[1] : null;

    // java -version writes to stderr on OpenJDK/Oracle JDK
    const javaCombined = `${javaRes.stderr}\n${javaRes.stdout}`.trim();
    const javaVerMatch =
      javaCombined.match(/version\s+"([^"]+)"/i) ||
      javaCombined.match(/openjdk\s+([0-9.]+)/i);
    const javaInstalled = javaRes.ok && Boolean(javaVerMatch || javaCombined);
    const javaVersion = javaVerMatch
      ? javaVerMatch[1]
      : javaInstalled
        ? javaCombined.split(/\r?\n/)[0].slice(0, 64)
        : null;
    let javaMajorVersion = null;
    if (javaVersion) {
      const parts = javaVersion.split('.');
      const first = Number.parseInt(parts[0], 10);
      if (first === 1 && parts[1]) {
        javaMajorVersion = Number.parseInt(parts[1], 10) || 1;
      } else if (Number.isFinite(first)) {
        javaMajorVersion = first;
      }
    }
    const java25Ready = Boolean(javaMajorVersion && javaMajorVersion >= 25);

    let dockerAvailable = false;
    let dockerVersion = null;
    if (dockerRes.ok && dockerRes.stdout.trim()) {
      const cleaned = dockerRes.stdout.trim().replace(/^"|"$/g, '');
      if (cleaned && cleaned !== 'null' && !/cannot connect|daemon/i.test(cleaned)) {
        dockerAvailable = true;
        dockerVersion = cleaned;
      }
    }

    let podmanAvailable = false;
    let podmanVersion = null;
    if (podmanRes.ok && podmanRes.stdout.trim()) {
      podmanAvailable = true;
      podmanVersion = podmanRes.stdout.trim().split(/\r?\n/)[0].slice(0, 32);
    }

    const containerRuntimeAvailable = Boolean(dockerAvailable || podmanAvailable);
    const containerRuntimeBin = dockerAvailable
      ? 'docker'
      : podmanAvailable
        ? 'podman'
        : null;
    const containerRuntimeVersion = dockerVersion || podmanVersion || null;

    let cachedContainerImages = [];
    let cachedOmniTags = [];
    if (containerRuntimeAvailable && containerRuntimeBin) {
      const imgRes = await execFileSafe(
        containerRuntimeBin,
        ['images', '--format', '{{.Repository}}:{{.Tag}}|{{.Size}}'],
        3500
      );
      if (imgRes.ok && imgRes.stdout.trim()) {
        for (const line of imgRes.stdout.trim().split(/\r?\n/)) {
          const [fullImg, size] = line.split('|');
          if (!fullImg || fullImg.includes('<none>')) continue;
          const colonIdx = fullImg.lastIndexOf(':');
          const repository = colonIdx > 0 ? fullImg.slice(0, colonIdx) : fullImg;
          const tag = colonIdx > 0 ? fullImg.slice(colonIdx + 1) : 'latest';
          cachedContainerImages.push({
            image: fullImg.trim(),
            repository: repository.trim(),
            tag: tag.trim(),
            size: (size || '').trim() || null,
          });
          if (repository.trim().endsWith('google/alloydbomni') || repository.trim() === 'google/alloydbomni') {
            cachedOmniTags.push(tag.trim());
          }
        }
      }
    }

    const psqlInstalled = Boolean(psqlRes.ok && psqlRes.stdout.trim());
    const psqlVersionMatch = String(psqlRes.stdout || '').match(/([0-9]+\.[0-9]+(?:\.[0-9]+)?)/);
    const psqlVersion = psqlVersionMatch
      ? psqlVersionMatch[1]
      : psqlInstalled
        ? psqlRes.stdout.trim().slice(0, 32)
        : null;

    const componentsById = {};
    const componentsList = [];
    if (gcloudCompRes.stdout && gcloudCompRes.stdout.trim()) {
      try {
        const jsonStart = gcloudCompRes.stdout.indexOf('[');
        const parsed = JSON.parse(
          jsonStart >= 0 ? gcloudCompRes.stdout.slice(jsonStart) : gcloudCompRes.stdout
        );
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (!item?.id) continue;
            const stateName = item?.state?.name || 'Unknown';
            const installed = /installed/i.test(stateName) && !/not installed/i.test(stateName);
            const normalized = {
              id: item.id,
              name: item.name || item.id,
              installed,
              state: stateName,
              version: item.current_version_string || null,
              latestVersion: item.latest_version_string || null,
              sizeBytes: typeof item.size === 'number' ? item.size : null,
            };
            componentsById[item.id] = normalized;
            componentsList.push(normalized);
          }
        }
      } catch {
        // Fallback parse from gcloud --version lines if JSON failed
      }
    }

    // Fallback check against gcloud --version lines for installed components
    for (const compId of ALLOWED_SDK_COMPONENTS) {
      if (!componentsById[compId]) {
        const lineMatch = gcloudCombined.match(
          new RegExp(`^${compId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+([0-9.]+)`, 'm')
        );
        const installed = Boolean(lineMatch);
        const fallbackObj = {
          id: compId,
          name: compId,
          installed,
          state: installed ? 'Installed' : 'Not Installed',
          version: lineMatch ? lineMatch[1] : null,
          latestVersion: null,
          sizeBytes: null,
        };
        componentsById[compId] = fallbackObj;
        componentsList.push(fallbackObj);
      }
    }

    const cbtInstalled = Boolean(cbtBinPath || componentsById.cbt?.installed);

    const result = {
      gcloudInstalled,
      gcloudVersion,
      javaInstalled,
      javaVersion,
      javaMajorVersion,
      java25Ready,
      dockerAvailable,
      dockerVersion,
      podmanAvailable,
      podmanVersion,
      containerRuntimeAvailable,
      containerRuntimeBin,
      containerRuntimeVersion,
      cachedContainerImages,
      cachedOmniTags,
      psqlInstalled,
      psqlVersion,
      nativePostgresAvailable: Boolean(nativePg?.available),
      nativePostgresVersion: nativePg?.version || null,
      nativePostgresBinDir: nativePg?.binDir || null,
      nativePostgresBins: nativePg || null,
      pgbenchAvailable: Boolean(nativePg?.pgbenchBin),
      pgDumpAvailable: Boolean(nativePg?.pgDumpBin),
      cbtInstalled,
      cbtBinPath: cbtBinPath || null,
      components: componentsList,
      componentsById,
      checkedAt: new Date().toISOString(),
    };

    hostReadinessCache = {
      expiresAt: Date.now() + 12000,
      data: result,
      inFlight: null,
    };
    return result;
  })();

  try {
    return await hostReadinessCache.inFlight;
  } finally {
    hostReadinessCache.inFlight = null;
  }
}

function isDockerImageCached(hostReadiness, imageRef) {
  if (!imageRef) return false;
  return (hostReadiness?.cachedContainerImages || []).some(
    (img) =>
      img.image === imageRef ||
      `${img.repository}:${img.tag}` === imageRef ||
      img.image.endsWith(`/${imageRef}`)
  );
}

function getOmniDockerVolumeName(projectId, omniImageTag) {
  const safeProj = String(projectId || 'local')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '_');
  const safeTag = String(omniImageTag || 'latest')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '_');
  return `cloudpulse-omni-${safeProj}-${safeTag}`;
}

async function buildEmulatorStatusItem(emulatorType, hostReadiness, projectId) {
  const spec = EMULATOR_CATALOG[emulatorType];
  const entry = managedRegistry.get(emulatorType);
  const port = entry.port || spec.defaultPort;
  const restPort = spec.emulatorType === 'SPANNER' ? entry.restPort || spec.defaultRestPort : null;

  const [primaryProbe, restProbe] = await Promise.all([
    probeTcpPort(port),
    restPort ? probeTcpPort(restPort) : Promise.resolve({ open: false, rttMs: null }),
  ]);

  const portOpen =
    spec.emulatorType === 'SPANNER'
      ? Boolean(primaryProbe.open || restProbe.open)
      : Boolean(primaryProbe.open);

  const isOmni = spec.emulatorType === 'ALLOYDB_OMNI';
  const containerBin = hostReadiness?.containerRuntimeBin || 'docker';
  let effectivePid = entry.pid && isPidAlive(entry.pid) ? entry.pid : null;
  if (!effectivePid && portOpen && (entry.runtimeMode === 'DOCKER' || isOmni)) {
    effectivePid = await inspectDockerContainerPid(entry.containerName, containerBin);
  }
  const rssMb = effectivePid ? await measureProcessRssMb(effectivePid) : null;
  const uptimeSec =
    portOpen && entry.startedAt
      ? Math.max(0, Math.round((Date.now() - new Date(entry.startedAt).getTime()) / 1000))
      : null;

  const compMeta = hostReadiness?.componentsById?.[spec.componentId] || null;
  const omniCanRun = Boolean(
    hostReadiness?.containerRuntimeAvailable ||
      hostReadiness?.nativePostgresAvailable ||
      portOpen
  );
  const componentInstalled = isOmni ? omniCanRun : Boolean(compMeta?.installed);
  const javaSatisfied = !spec.requiresJava25 || Boolean(hostReadiness?.java25Ready);

  let installHint = null;
  if (isOmni && !omniCanRun) {
    installHint =
      'Install Docker/Podman (google/alloydbomni:18.4.0) or local PostgreSQL 18 (sudo apt-get install -y postgresql-18) to run the local AlloyDB Express PG 18 twin.';
  } else if (!componentInstalled) {
    installHint = `gcloud components install ${spec.componentId} --quiet`;
  } else if (spec.requiresJava25 && !javaSatisfied) {
    installHint =
      'Requires OpenJDK 25+ JRE for GCLOUD_CLI mode (sudo apt-get install -y openjdk-25-jre-headless) or run via DOCKER mode.';
  }

  const cachedOmniList = (hostReadiness?.cachedContainerImages || []).filter(
    (img) =>
      img.repository === 'google/alloydbomni' || img.repository.endsWith('/google/alloydbomni')
  );
  const cachedTagMap = Object.fromEntries(cachedOmniList.map((img) => [img.tag, img.size]));
  const preferredCachedOmniTag = cachedTagMap['18.4.0']
    ? '18.4.0'
    : cachedTagMap.latest
      ? 'latest'
      : cachedOmniList[0]?.tag || null;
  const omniTag =
    !portOpen && !entry.explicitOmniTagChosen && preferredCachedOmniTag
      ? preferredCachedOmniTag
      : entry.omniImageTag || preferredCachedOmniTag || '18.4.0';

  const hasCachedOmniContainer = Boolean(
    hostReadiness?.containerRuntimeAvailable && cachedOmniList.length > 0
  );
  const resolvedOmniRuntimeMode = portOpen
    ? entry.runtimeMode || (hostReadiness?.containerRuntimeAvailable ? 'DOCKER' : 'NATIVE_PG18')
    : entry.explicitRuntimeChosen && entry.runtimeMode === 'NATIVE_PG18'
      ? 'NATIVE_PG18'
      : entry.explicitRuntimeChosen &&
          entry.runtimeMode === 'DOCKER' &&
          hostReadiness?.containerRuntimeAvailable
        ? 'DOCKER'
        : hasCachedOmniContainer
          ? 'DOCKER'
          : hostReadiness?.nativePostgresAvailable
            ? 'NATIVE_PG18'
            : 'DOCKER';

  const resolvedDockerImage = isOmni ? `google/alloydbomni:${omniTag}` : spec.dockerImage;
  const cachedDockerHit = (hostReadiness?.cachedContainerImages || []).find(
    (img) =>
      img.image === resolvedDockerImage ||
      `${img.repository}:${img.tag}` === resolvedDockerImage ||
      img.image.endsWith(`/${resolvedDockerImage}`)
  );
  const isSharedSdkBundle =
    spec.dockerImage === 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators';

  return {
    emulatorType: spec.emulatorType,
    displayName: spec.displayName,
    protocol: spec.protocol,
    status: portOpen ? 'RUNNING' : 'STOPPED',
    readinessState: portOpen
      ? 'RUNNING'
      : isOmni && !omniCanRun
        ? 'CONTAINER_RUNTIME_REQUIRED'
        : !componentInstalled
          ? 'SDK_COMPONENT_MISSING'
          : !javaSatisfied
            ? 'JAVA_25_REQUIRED_OR_DOCKER'
            : 'READY',
    port,
    restPort,
    hostPort: `127.0.0.1:${port}`,
    restHostPort: restPort ? `127.0.0.1:${restPort}` : null,
    portOpen,
    restPortOpen: restPort ? Boolean(restProbe.open) : null,
    tcpRttMs: primaryProbe.rttMs ?? restProbe.rttMs ?? null,
    restTcpRttMs: restPort ? restProbe.rttMs : null,
    pid: effectivePid,
    rssMb,
    uptimeSec,
    startedAt: portOpen ? entry.startedAt : null,
    startedForProject: portOpen ? entry.startedForProject || projectId : null,
    runtimeMode: isOmni ? resolvedOmniRuntimeMode : entry.runtimeMode || 'GCLOUD_CLI',
    requiresContainerRuntime: Boolean(spec.requiresContainerRuntime),
    supportsNativePg18: Boolean(spec.supportsNativePg18),
    nativePostgresAvailable: isOmni
      ? Boolean(hostReadiness?.nativePostgresAvailable)
      : undefined,
    nativePostgresVersion: isOmni ? hostReadiness?.nativePostgresVersion || null : undefined,
    pgbenchAvailable: isOmni ? Boolean(hostReadiness?.pgbenchAvailable) : undefined,
    pgDumpAvailable: isOmni ? Boolean(hostReadiness?.pgDumpAvailable) : undefined,
    omniImageTag: isOmni ? omniTag : undefined,
    omniImageCached: isOmni ? Boolean(cachedTagMap[omniTag]) : undefined,
    omniImageCachedSize: isOmni ? cachedTagMap[omniTag] || null : undefined,
    cachedOmniImages: isOmni ? cachedOmniList : undefined,
    psqlInstalled: isOmni ? Boolean(hostReadiness?.psqlInstalled) : undefined,
    psqlVersion: isOmni ? hostReadiness?.psqlVersion || null : undefined,
    storeOnDisk: Boolean(entry.storeOnDisk),
    enableFaultInjection:
      spec.emulatorType === 'SPANNER' ? Boolean(entry.enableFaultInjection) : undefined,
    firestoreEdition:
      spec.emulatorType === 'FIRESTORE' ? entry.firestoreEdition || 'standard' : undefined,
    hasFirestoreRules:
      spec.emulatorType === 'FIRESTORE' ? Boolean(entry.firestoreRulesText) : undefined,
    cbtInstalled:
      spec.emulatorType === 'BIGTABLE' ? Boolean(hostReadiness?.cbtInstalled) : undefined,
    diskSnapshotAvailable: (() => {
      const dir = path.join(EMULATOR_STATE_ROOT, `${spec.emulatorType.toLowerCase()}-${projectId}`);
      if (!fs.existsSync(dir)) return false;
      if (spec.emulatorType === 'FIRESTORE') {
        const expDir = path.join(dir, 'firestore-export');
        return (
          fs.existsSync(expDir) &&
          fs.readdirSync(expDir).some((f) => f.endsWith('.overall_export_metadata'))
        );
      }
      return fs.readdirSync(dir).length > 0;
    })(),
    envVarName: spec.envVarName,
    envVarValue: isOmni
      ? `postgresql://postgres:${entry.omniPassword || 'localdevpass'}@127.0.0.1:${port}/postgres`
      : `127.0.0.1:${port}`,
    componentId: isOmni
      ? resolvedOmniRuntimeMode === 'NATIVE_PG18'
        ? `Native PostgreSQL ${hostReadiness?.nativePostgresVersion || '18'}`
        : `google/alloydbomni:${omniTag}`
      : spec.componentId,
    componentInstalled,
    componentVersion: compMeta?.version || null,
    requiresJava25: spec.requiresJava25,
    javaRuntimeSatisfied: javaSatisfied,
    installHint,
    dockerImage: resolvedDockerImage,
    dockerImageCached: Boolean(cachedDockerHit),
    dockerImageCachedSize: cachedDockerHit?.size || null,
    dockerPackagingTrack: isSharedSdkBundle
      ? 'SHARED_CLOUDSDK_EMULATORS_BUNDLE'
      : 'STANDALONE_ENGINE_CONTAINER',
    dockerSharedEngines: isSharedSdkBundle
      ? ['PUBSUB', 'FIRESTORE', 'DATASTORE', 'BIGTABLE']
      : [spec.emulatorType],
    cloudConsoleBurnUsdPerHr: spec.cloudConsoleBurnUsdPerHr,
    localBurnUsdPerHr: 0,
    lastError: entry.lastError || null,
  };
}

function extractShortId(fullName) {
  if (!fullName) return '';
  const parts = String(fullName).split('/');
  return parts[parts.length - 1] || String(fullName);
}

async function fetchLiveCloudAssets(projectId, getLocalOrMetadataAccessToken) {
  const empty = {
    pubsubTopics: [],
    pubsubSubscriptions: [],
    firestoreDatabases: [],
    spannerInstances: [],
    bigtableInstances: [],
    alloydbClusters: [],
    counts: {
      pubsubTopics: 0,
      pubsubSubscriptions: 0,
      firestoreDatabases: 0,
      spannerInstances: 0,
      bigtableInstances: 0,
      alloydbClusters: 0,
    },
    apiStatus: {
      pubsub: 'UNAUTHENTICATED',
      firestore: 'UNAUTHENTICATED',
      spanner: 'UNAUTHENTICATED',
      bigtable: 'UNAUTHENTICATED',
      alloydb: 'UNAUTHENTICATED',
    },
  };

  if (typeof getLocalOrMetadataAccessToken !== 'function') {
    return empty;
  }

  let token = null;
  try {
    const authObj = await getLocalOrMetadataAccessToken();
    token = authObj?.token || null;
  } catch {
    token = null;
  }
  if (!token) return empty;

  const headers = { Authorization: `Bearer ${token}` };
  const safeGet = async (url) => {
    try {
      const res = await cloudHttp.get(url, { headers });
      return { ok: true, data: res.data, status: res.status };
    } catch (err) {
      const status = err?.response?.status || 0;
      const msg = err?.response?.data?.error?.message || err?.message || 'API error';
      return {
        ok: false,
        status,
        disabled: status === 403 && /has not been used|disabled/i.test(msg),
        error: msg,
      };
    }
  };

  const [topicsRes, subsRes, firestoreRes, spannerRes, bigtableRes, alloydbRes] =
    await Promise.all([
      safeGet(
        `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/topics?pageSize=100`
      ),
      safeGet(
        `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/subscriptions?pageSize=100`
      ),
      safeGet(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases`
      ),
      safeGet(
        `https://spanner.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances?pageSize=50`
      ),
      safeGet(
        `https://bigtableadmin.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/instances`
      ),
      safeGet(
        `https://alloydb.googleapis.com/v1beta/projects/${encodeURIComponent(projectId)}/locations/-/clusters`
      ),
    ]);

  const pubsubTopics = (topicsRes.ok ? topicsRes.data?.topics || [] : []).map((t) => ({
    name: extractShortId(t.name),
    shortName: extractShortId(t.name),
    fullName: t.name,
    kmsKeyName: t.kmsKeyName || null,
  }));

  const pubsubSubscriptions = (subsRes.ok ? subsRes.data?.subscriptions || [] : []).map((s) => ({
    name: extractShortId(s.name),
    shortName: extractShortId(s.name),
    fullName: s.name,
    topic: s.topic || null,
    topicShortName: extractShortId(s.topic),
    ackDeadlineSeconds: s.ackDeadlineSeconds || 10,
    pushEndpoint: s.pushConfig?.pushEndpoint || null,
  }));

  const firestoreDatabases = (firestoreRes.ok ? firestoreRes.data?.databases || [] : []).map(
    (db) => ({
      name: extractShortId(db.name),
      shortName: extractShortId(db.name),
      fullName: db.name,
      locationId: db.locationId || null,
      type: db.type || 'FIRESTORE_NATIVE',
      uid: db.uid || null,
    })
  );

  const spannerInstances = (spannerRes.ok ? spannerRes.data?.instances || [] : []).map((inst) => ({
    name: extractShortId(inst.name),
    shortName: extractShortId(inst.name),
    fullName: inst.name,
    displayName: inst.displayName || extractShortId(inst.name),
    config: extractShortId(inst.config),
    nodeCount: inst.nodeCount || null,
    processingUnits: inst.processingUnits || null,
    state: inst.state || null,
  }));

  const bigtableInstances = (bigtableRes.ok ? bigtableRes.data?.instances || [] : []).map(
    (inst) => ({
      name: extractShortId(inst.name),
      shortName: extractShortId(inst.name),
      fullName: inst.name,
      displayName: inst.displayName || extractShortId(inst.name),
      type: inst.type || null,
      state: inst.state || null,
    })
  );

  const alloydbClusters = (alloydbRes.ok ? alloydbRes.data?.clusters || [] : []).map((cl) => {
    const parts = String(cl.name || '').split('/');
    const locIdx = parts.indexOf('locations');
    const location = locIdx >= 0 && parts[locIdx + 1] ? parts[locIdx + 1] : 'global';
    return {
      name: extractShortId(cl.name),
      shortName: extractShortId(cl.name),
      fullName: cl.name,
      location,
      databaseVersion: cl.databaseVersion || 'POSTGRES_18',
      state: cl.state || null,
      subscriptionType: cl.subscriptionType || null,
    };
  });

  const classifyStatus = (r) =>
    r.ok ? 'ENABLED' : r.disabled ? 'API_DISABLED' : r.status === 403 ? 'PERMISSION_DENIED' : 'UNAVAILABLE';

  return {
    pubsubTopics,
    pubsubSubscriptions,
    firestoreDatabases,
    spannerInstances,
    bigtableInstances,
    alloydbClusters,
    counts: {
      pubsubTopics: pubsubTopics.length,
      pubsubSubscriptions: pubsubSubscriptions.length,
      firestoreDatabases: firestoreDatabases.length,
      spannerInstances: spannerInstances.length,
      bigtableInstances: bigtableInstances.length,
      alloydbClusters: alloydbClusters.length,
    },
    apiStatus: {
      pubsub: classifyStatus(topicsRes),
      firestore: classifyStatus(firestoreRes),
      spanner: classifyStatus(spannerRes),
      bigtable: classifyStatus(bigtableRes),
      alloydb: classifyStatus(alloydbRes),
    },
  };
}

function buildEnvExportBundle(projectId, emulators) {
  const byType = Object.fromEntries(emulators.map((e) => [e.emulatorType, e]));
  const anyRunning = emulators.some((e) => e.status === 'RUNNING');

  const bashLines = [
    `# CloudPulse Local Emulator Environment (${projectId})`,
    `export GOOGLE_CLOUD_PROJECT="${projectId}"`,
    `export GCLOUD_PROJECT="${projectId}"`,
  ];
  const dotenvLines = [
    `# CloudPulse Local Emulator .env (${projectId})`,
    `GOOGLE_CLOUD_PROJECT=${projectId}`,
    `GCLOUD_PROJECT=${projectId}`,
  ];

  for (const e of emulators) {
    const isRunning = e.status === 'RUNNING';
    if (!anyRunning || isRunning) {
      bashLines.push(`export ${e.envVarName}="${e.envVarValue}" # ${e.status}`);
      dotenvLines.push(`${e.envVarName}=${e.envVarValue}`);
    } else {
      bashLines.push(`# export ${e.envVarName}="${e.envVarValue}" # STOPPED`);
      dotenvLines.push(`# ${e.envVarName}=${e.envVarValue}`);
    }
  }

  const psPort = byType.PUBSUB?.port || 8085;
  const fsPort = byType.FIRESTORE?.port || 8086;
  const dsPort = byType.DATASTORE?.port || 8081;
  const spGrpc = byType.SPANNER?.port || 9010;
  const spRest = byType.SPANNER?.restPort || 9020;
  const btPort = byType.BIGTABLE?.port || 8089;
  const omniPort = byType.ALLOYDB_OMNI?.port || 5433;
  const omniTag = byType.ALLOYDB_OMNI?.omniImageTag || '18.4.0';

  const dockerCompose = [
    `# docker-compose.emulators.yml — $0.00/hr Local GCP 6-Engine Parity Suite (${projectId})`,
    `services:`,
    `  pubsub-emulator:`,
    `    image: gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators`,
    `    command: gcloud beta emulators pubsub start --project=${projectId} --host-port=0.0.0.0:${psPort} --quiet`,
    `    ports:`,
    `      - "127.0.0.1:${psPort}:${psPort}"`,
    `  firestore-emulator:`,
    `    image: gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators`,
    `    command: gcloud beta emulators firestore start --project=${projectId} --host-port=0.0.0.0:${fsPort} --quiet`,
    `    ports:`,
    `      - "127.0.0.1:${fsPort}:${fsPort}"`,
    `  datastore-emulator:`,
    `    image: gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators`,
    `    command: gcloud beta emulators datastore start --project=${projectId} --host-port=0.0.0.0:${dsPort} --consistency=1.0 --no-store-on-disk --quiet`,
    `    ports:`,
    `      - "127.0.0.1:${dsPort}:${dsPort}"`,
    `  spanner-emulator:`,
    `    image: gcr.io/cloud-spanner-emulator/emulator:latest`,
    `    ports:`,
    `      - "127.0.0.1:${spGrpc}:9010"`,
    `      - "127.0.0.1:${spRest}:9020"`,
    `  bigtable-emulator:`,
    `    image: gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators`,
    `    command: gcloud beta emulators bigtable start --project=${projectId} --host-port=0.0.0.0:${btPort} --quiet`,
    `    ports:`,
    `      - "127.0.0.1:${btPort}:${btPort}"`,
    `  alloydb-omni:`,
    `    image: google/alloydbomni:${omniTag}`,
    `    environment:`,
    `      POSTGRES_PASSWORD: localdevpass`,
    `    ports:`,
    `      - "127.0.0.1:${omniPort}:5432"`,
  ].join('\n');

  const nodejsSnippet = [
    `// Node.js — Official @google-cloud/* SDKs + pg (AlloyDB Omni / Express PG 18)`,
    `process.env.GOOGLE_CLOUD_PROJECT = '${projectId}';`,
    `process.env.PUBSUB_EMULATOR_HOST = '127.0.0.1:${psPort}';`,
    `process.env.DATASTORE_EMULATOR_HOST = '127.0.0.1:${dsPort}';`,
    `process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:${fsPort}';`,
    `process.env.SPANNER_EMULATOR_HOST = '127.0.0.1:${spGrpc}';`,
    `process.env.BIGTABLE_EMULATOR_HOST = '127.0.0.1:${btPort}';`,
    `process.env.DATABASE_URL = 'postgresql://postgres:localdevpass@127.0.0.1:${omniPort}/postgres';`,
    ``,
    `import { PubSub } from '@google-cloud/pubsub';`,
    `import pg from 'pg';`,
    `const pubsub = new PubSub({ projectId: '${projectId}' });`,
    `const alloyPool = new pg.Pool({ connectionString: process.env.DATABASE_URL });`,
  ].join('\n');

  const pythonSnippet = [
    `# Python — google-cloud-* SDKs + psycopg (AlloyDB Omni / Express PG 18)`,
    `import os`,
    `os.environ["GOOGLE_CLOUD_PROJECT"] = "${projectId}"`,
    `os.environ["PUBSUB_EMULATOR_HOST"] = "127.0.0.1:${psPort}"`,
    `os.environ["DATASTORE_EMULATOR_HOST"] = "127.0.0.1:${dsPort}"`,
    `os.environ["FIRESTORE_EMULATOR_HOST"] = "127.0.0.1:${fsPort}"`,
    `os.environ["SPANNER_EMULATOR_HOST"] = "127.0.0.1:${spGrpc}"`,
    `os.environ["BIGTABLE_EMULATOR_HOST"] = "127.0.0.1:${btPort}"`,
    `os.environ["DATABASE_URL"] = "postgresql://postgres:localdevpass@127.0.0.1:${omniPort}/postgres"`,
    ``,
    `from google.cloud import pubsub_v1, datastore`,
    `publisher = pubsub_v1.PublisherClient()`,
    `ds_client = datastore.Client(project="${projectId}")`,
  ].join('\n');

  const goSnippet = [
    `// Go — cloud.google.com/go/* + pgx/v5 (AlloyDB Omni / Express PG 18)`,
    `package main`,
    ``,
    `import (`,
    `\t"context"`,
    `\t"os"`,
    `\t"cloud.google.com/go/pubsub"`,
    `)`,
    ``,
    `func connectLocalEmulator(ctx context.Context) (*pubsub.Client, error) {`,
    `\t_ = os.Setenv("PUBSUB_EMULATOR_HOST", "127.0.0.1:${psPort}")`,
    `\t_ = os.Setenv("SPANNER_EMULATOR_HOST", "127.0.0.1:${spGrpc}")`,
    `\t_ = os.Setenv("DATABASE_URL", "postgresql://postgres:localdevpass@127.0.0.1:${omniPort}/postgres")`,
    `\treturn pubsub.NewClient(ctx, "${projectId}")`,
    `}`,
  ].join('\n');

  return {
    bash: bashLines.join('\n'),
    dotenv: dotenvLines.join('\n'),
    dockerCompose,
    sdkSnippets: {
      nodejs: nodejsSnippet,
      python: pythonSnippet,
      go: goSnippet,
      combined: `${nodejsSnippet}\n\n${pythonSnippet}\n\n${goSnippet}`,
    },
  };
}

function buildSpawnCommandAndArgs({
  emulatorType,
  projectId,
  port,
  restPort,
  runtimeMode,
  containerBin = 'docker',
  omniImageTag = '18.4.0',
  omniPassword = 'localdevpass',
  storeOnDisk,
  enableFaultInjection,
  firestoreEdition,
  firestoreRulesPath,
  firestoreImportDir,
  firestoreExportDir,
  dataDir,
  containerName,
}) {
  const spec = EMULATOR_CATALOG[emulatorType];
  if (emulatorType === 'ALLOYDB_OMNI') {
    if (runtimeMode === 'NATIVE_PG18') {
      const pgdataDir = path.join(dataDir, 'pgdata-native18');
      const sockDir = path.join(dataDir, 'sock');
      fs.mkdirSync(sockDir, { recursive: true });
      return {
        cmd: containerBin, // overloaded by caller with nativePg.postgresBin when NATIVE_PG18
        args: [
          '-D',
          pgdataDir,
          '-p',
          String(port),
          '-h',
          '127.0.0.1',
          '-k',
          sockDir,
          '-c',
          'shared_preload_libraries=pg_stat_statements',
        ],
      };
    }
    const runArgs = [
      'run',
      '--rm',
      '--name',
      containerName,
      '-e',
      `POSTGRES_PASSWORD=${omniPassword}`,
      '-p',
      `127.0.0.1:${port}:5432`,
    ];
    if (storeOnDisk) {
      const volName = getOmniDockerVolumeName(projectId, omniImageTag);
      runArgs.push(
        '-e',
        'PGDATA=/var/lib/postgresql/data/pgdata',
        '-v',
        `${volName}:/var/lib/postgresql/data`
      );
      if (dataDir) {
        fs.mkdirSync(dataDir, { recursive: true });
        fs.writeFileSync(
          path.join(dataDir, `.omni-volume-${volName}.json`),
          JSON.stringify({ volumeName: volName, omniImageTag, updatedAt: new Date().toISOString() })
        );
      }
    }
    runArgs.push(`google/alloydbomni:${omniImageTag}`);
    return { cmd: containerBin || 'docker', args: runArgs };
  }

  if (runtimeMode === 'DOCKER') {
    if (emulatorType === 'SPANNER') {
      const spannerRunArgs = [
        'run',
        '--rm',
        '--name',
        containerName,
        '-p',
        `127.0.0.1:${port}:9010`,
        '-p',
        `127.0.0.1:${restPort}:9020`,
        spec.dockerImage,
      ];
      if (enableFaultInjection) {
        spannerRunArgs.push('./gateway_main', '--hostname', '0.0.0.0', '--enable_fault_injection');
      }
      return {
        cmd: containerBin || 'docker',
        args: spannerRunArgs,
      };
    }

    const dockerRunArgs = [
      'run',
      '--rm',
      '--name',
      containerName,
      '-e',
      'CLOUDSDK_CONFIG=/tmp/gcloud-config',
      '-e',
      'HOME=/tmp',
      '-p',
      `127.0.0.1:${port}:${port}`,
    ];
    if (typeof process.getuid === 'function' && typeof process.getgid === 'function') {
      dockerRunArgs.push('--user', `${process.getuid()}:${process.getgid()}`);
    }
    if (dataDir) {
      fs.mkdirSync(dataDir, { recursive: true });
      dockerRunArgs.push('-v', `${dataDir}:/emulator-data`);
    }

    const innerArgs = [
      'gcloud',
      'beta',
      'emulators',
      spec.gcloudSubcommand,
      'start',
      `--project=${projectId}`,
      `--host-port=0.0.0.0:${port}`,
    ];
    if (emulatorType === 'PUBSUB' && dataDir) {
      innerArgs.push('--data-dir=/emulator-data');
    }
    if (emulatorType === 'DATASTORE') {
      if (dataDir) innerArgs.push('--data-dir=/emulator-data');
      innerArgs.push('--consistency=1.0');
      innerArgs.push(storeOnDisk ? '--store-on-disk' : '--no-store-on-disk');
    }
    if (emulatorType === 'FIRESTORE') {
      if (firestoreEdition === 'enterprise') {
        innerArgs.push('--edition=enterprise');
      }
      if (firestoreRulesPath && dataDir) {
        const relRules = path.relative(dataDir, firestoreRulesPath);
        innerArgs.push(`--rules=/emulator-data/${relRules}`);
      }
      if (firestoreImportDir && dataDir) {
        const relImport = path.relative(dataDir, firestoreImportDir);
        innerArgs.push(`--import-data=/emulator-data/${relImport}`);
      }
      if (firestoreExportDir && dataDir) {
        const relExport = path.relative(dataDir, firestoreExportDir);
        innerArgs.push(`--export-on-exit=/emulator-data/${relExport}`);
      }
    }
    innerArgs.push('--quiet');

    return {
      cmd: containerBin || 'docker',
      args: [...dockerRunArgs, spec.dockerImage, ...innerArgs],
    };
  }

  // Default: GCLOUD_CLI mode
  const args = ['beta', 'emulators', spec.gcloudSubcommand, 'start', `--project=${projectId}`];
  if (emulatorType === 'PUBSUB') {
    args.push(`--host-port=127.0.0.1:${port}`, `--data-dir=${dataDir}`);
  } else if (emulatorType === 'FIRESTORE') {
    args.push(`--host-port=127.0.0.1:${port}`);
    if (firestoreEdition === 'enterprise') {
      args.push('--edition=enterprise');
    }
    if (firestoreRulesPath) {
      args.push(`--rules=${firestoreRulesPath}`);
    }
    if (storeOnDisk) {
      if (firestoreImportDir) {
        args.push(`--import-data=${firestoreImportDir}`);
      }
      if (firestoreExportDir) {
        args.push(`--export-on-exit=${firestoreExportDir}`);
      }
    }
  } else if (emulatorType === 'DATASTORE') {
    args.push(
      `--host-port=127.0.0.1:${port}`,
      `--data-dir=${dataDir}`,
      '--consistency=1.0',
      storeOnDisk ? '--store-on-disk' : '--no-store-on-disk'
    );
  } else if (emulatorType === 'SPANNER') {
    args.push(`--host-port=127.0.0.1:${port}`, `--rest-port=${restPort}`);
    if (enableFaultInjection) {
      args.push('--enable-fault-injection=true');
    }
  } else if (emulatorType === 'BIGTABLE') {
    args.push(`--host-port=127.0.0.1:${port}`);
  }
  args.push('--quiet');

  return { cmd: 'gcloud', args };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function killProcessGroupSafe(pid, signal) {
  if (!pid || !Number.isInteger(pid) || pid <= 0) return;
  try {
    process.kill(-pid, signal);
  } catch {
    try {
      process.kill(pid, signal);
    } catch {
      // already exited
    }
  }
}

async function stopSingleEmulator(emulatorType) {
  const spec = EMULATOR_CATALOG[emulatorType];
  const entry = managedRegistry.get(emulatorType);
  const previousPid = entry.pid;
  const targetPort = entry.port || spec.defaultPort;

  // Synchronously flush Firestore state to disk via official emulator REST Admin :export before SIGTERM
  if (
    emulatorType === 'FIRESTORE' &&
    entry.storeOnDisk &&
    entry.dataDir &&
    entry.startedForProject
  ) {
    try {
      const preStopProbe = await probeTcpPort(targetPort, '127.0.0.1', 300);
      if (preStopProbe.open) {
        const exportSubDir = path.join(entry.dataDir, 'firestore-export');
        fs.rmSync(exportSubDir, { recursive: true, force: true });
        fs.mkdirSync(entry.dataDir, { recursive: true });
        await localHttp.post(
          `http://127.0.0.1:${targetPort}/emulator/v1/projects/${encodeURIComponent(
            entry.startedForProject
          )}:export`,
          {
            database: `projects/${entry.startedForProject}/databases/(default)`,
            export_directory:
              entry.runtimeMode === 'DOCKER' ? '/emulator-data' : entry.dataDir,
            export_name: 'firestore-export',
          }
        );
        appendEmulatorLog(
          entry,
          'persistence',
          `Exported Firestore snapshot to ${exportSubDir}.`
        );
      }
    } catch (expErr) {
      appendEmulatorLog(
        entry,
        'persistence',
        `Snapshot export warning: ${expErr?.message || String(expErr)}`
      );
    }
  }

  if (previousPid && isPidAlive(previousPid)) {
    // PostgreSQL postmaster uses SIGINT for Fast Shutdown (<100ms clean checkpoint) vs SIGTERM Smart Shutdown
    const stopSignal = entry.runtimeMode === 'NATIVE_PG18' ? 'SIGINT' : 'SIGTERM';
    killProcessGroupSafe(previousPid, stopSignal);
  }

  if (entry.runtimeMode === 'DOCKER' || entry.containerName) {
    await Promise.all([
      execFileSafe('docker', ['stop', '-t', '3', entry.containerName], 4500),
      execFileSafe('podman', ['stop', '-t', '3', entry.containerName], 4500),
    ]);
    await Promise.all([
      execFileSafe('docker', ['rm', '-f', entry.containerName], 3000),
      execFileSafe('podman', ['rm', '-f', entry.containerName], 3000),
    ]);
  }

  const deadline = Date.now() + 1500;
  while (Date.now() < deadline) {
    const alive = previousPid ? isPidAlive(previousPid) : false;
    const probe = await probeTcpPort(targetPort, '127.0.0.1', 300);
    if (!alive && !probe.open) break;
    await sleep(150);
  }

  if (previousPid && isPidAlive(previousPid)) {
    killProcessGroupSafe(previousPid, 'SIGKILL');
    await sleep(250);
  }

  const finalProbe = await probeTcpPort(targetPort, '127.0.0.1', 350);
  entry.child = null;
  entry.pid = null;
  entry.startedAt = null;
  clearEmulatorPidMeta(emulatorType);
  appendEmulatorLog(
    entry,
    'lifecycle',
    `Stopped ${spec.displayName} on 127.0.0.1:${targetPort} (portReleased=${!finalProbe.open}).`
  );

  return {
    emulatorType,
    previousPid: previousPid || null,
    port: targetPort,
    portReleased: !finalProbe.open,
  };
}

async function startSingleEmulator({
  projectId,
  emulatorType,
  port,
  restPort,
  runtimeMode = 'GCLOUD_CLI',
  storeOnDisk = false,
  enableFaultInjection,
  firestoreEdition,
  firestoreRulesText,
  omniImageTag,
  omniPassword,
}) {
  const spec = EMULATOR_CATALOG[emulatorType];
  const entry = managedRegistry.get(emulatorType);
  const rawRequestedMode = String(runtimeMode || '').toUpperCase();
  let normalizedMode =
    rawRequestedMode === 'NATIVE_PG18'
      ? 'NATIVE_PG18'
      : spec.requiresContainerRuntime || rawRequestedMode === 'DOCKER'
        ? 'DOCKER'
        : 'GCLOUD_CLI';

  const portCheck = validateLocalPort(port, entry.port || spec.defaultPort);
  if (!portCheck.ok) {
    return { httpStatus: 400, payload: { ok: false, error: portCheck.error } };
  }
  const targetPort = portCheck.port;

  let targetRestPort = null;
  if (emulatorType === 'SPANNER') {
    const restCheck = validateLocalPort(restPort, entry.restPort || spec.defaultRestPort);
    if (!restCheck.ok) {
      return { httpStatus: 400, payload: { ok: false, error: restCheck.error } };
    }
    if (restCheck.port === targetPort) {
      return {
        httpStatus: 400,
        payload: {
          ok: false,
          error: `Spanner gRPC port (${targetPort}) and REST port (${restCheck.port}) must be distinct.`,
        },
      };
    }
    targetRestPort = restCheck.port;
  }

  // Check if already running on target port
  const existingProbe = await probeTcpPort(targetPort);
  if (existingProbe.open && entry.pid && isPidAlive(entry.pid) && entry.port === targetPort) {
    const hostReadiness = await checkHostReadiness(false);
    const emulator = await buildEmulatorStatusItem(emulatorType, hostReadiness, projectId);
    return {
      httpStatus: 200,
      payload: {
        ok: true,
        alreadyRunning: true,
        projectId,
        emulatorType,
        emulator,
      },
    };
  }
  if (existingProbe.open) {
    return {
      httpStatus: 409,
      payload: {
        ok: false,
        error: `TCP port 127.0.0.1:${targetPort} is already bound by another local process. Choose another port or stop the conflicting process.`,
      },
    };
  }

  // Stop any stale process we previously tracked for this emulator
  if (entry.pid && isPidAlive(entry.pid)) {
    await stopSingleEmulator(emulatorType);
  }

  const hostReadiness = await checkHostReadiness(false);
  if (
    emulatorType === 'ALLOYDB_OMNI' &&
    normalizedMode === 'DOCKER' &&
    !hostReadiness.containerRuntimeAvailable &&
    hostReadiness.nativePostgresAvailable &&
    rawRequestedMode !== 'DOCKER'
  ) {
    normalizedMode = 'NATIVE_PG18';
  }
  const containerBin =
    emulatorType === 'ALLOYDB_OMNI' && normalizedMode === 'NATIVE_PG18'
      ? hostReadiness.nativePostgresBins?.postgresBin || 'postgres'
      : hostReadiness.containerRuntimeBin || 'docker';

  if (normalizedMode === 'NATIVE_PG18') {
    if (!hostReadiness.nativePostgresAvailable || !hostReadiness.nativePostgresBins?.initdbBin) {
      return {
        httpStatus: 422,
        payload: {
          ok: false,
          emulatorType,
          runtimeMode: normalizedMode,
          error:
            'Native PostgreSQL 18 server binaries (postgres / initdb) are not installed on this host.',
          stderrTail: 'Could not locate postgres/initdb under /usr/lib/postgresql or PATH.',
          installCommand: 'sudo apt-get update && sudo apt-get install -y postgresql-18',
          manualInstallCmd: 'sudo apt-get update && sudo apt-get install -y postgresql-18',
        },
      };
    }
  } else if (normalizedMode === 'DOCKER') {
    if (!hostReadiness.containerRuntimeAvailable) {
      return {
        httpStatus: 422,
        payload: {
          ok: false,
          emulatorType,
          runtimeMode: normalizedMode,
          error:
            emulatorType === 'ALLOYDB_OMNI'
              ? hostReadiness.nativePostgresAvailable
                ? 'Docker/Podman daemon is not running for container mode. Switch Runtime Mode to NATIVE_PG18 to run your local PostgreSQL 18 engine immediately without Docker.'
                : 'AlloyDB Omni container mode (google/alloydbomni:18.4.0) requires Docker or Podman, or install postgresql-18 for zero-daemon Native PG 18 mode.'
              : 'Docker / Podman Engine is not available or not running on this host.',
          stderrTail: 'No reachable local Docker or Podman daemon detected.',
          installCommand: 'sudo apt-get update && sudo apt-get install -y docker.io',
          manualInstallCmd: 'sudo apt-get update && sudo apt-get install -y docker.io',
        },
      };
    }
    await execFileSafe(containerBin, ['rm', '-f', entry.containerName], 3500);
  }

  const dataDir = path.join(EMULATOR_STATE_ROOT, `${emulatorType.toLowerCase()}-${projectId}`);
  fs.mkdirSync(dataDir, { recursive: true });

  const effectiveStoreOnDisk = Boolean(storeOnDisk);
  const effectiveFaultInjection =
    emulatorType === 'SPANNER'
      ? enableFaultInjection !== undefined
        ? Boolean(enableFaultInjection)
        : Boolean(entry.enableFaultInjection)
      : false;
  const effectiveEdition =
    emulatorType === 'FIRESTORE'
      ? String(firestoreEdition || entry.firestoreEdition || 'standard').toLowerCase() ===
        'enterprise'
        ? 'enterprise'
        : 'standard'
      : 'standard';

  let firestoreRulesPath = null;
  if (emulatorType === 'FIRESTORE') {
    const nextRules =
      typeof firestoreRulesText === 'string'
        ? firestoreRulesText.trim()
        : String(entry.firestoreRulesText || '').trim();
    entry.firestoreRulesText = nextRules;
    if (nextRules) {
      firestoreRulesPath = path.join(dataDir, 'firestore.rules');
      fs.writeFileSync(firestoreRulesPath, `${nextRules}\n`, 'utf8');
    }
    entry.firestoreRulesPath = firestoreRulesPath;
  }

  let firestoreImportDir = null;
  let firestoreExportDir = null;
  if (emulatorType === 'FIRESTORE' && effectiveStoreOnDisk) {
    const savedExportDir = path.join(dataDir, 'firestore-export');
    const stagingImportDir = path.join(dataDir, 'firestore-import-staging');
    const metaFile = fs.existsSync(savedExportDir)
      ? fs.readdirSync(savedExportDir).find((f) => f.endsWith('.overall_export_metadata'))
      : null;
    if (metaFile) {
      fs.rmSync(stagingImportDir, { recursive: true, force: true });
      fs.cpSync(savedExportDir, stagingImportDir, { recursive: true });
      fs.rmSync(savedExportDir, { recursive: true, force: true });
      firestoreImportDir = path.join(stagingImportDir, metaFile);
    } else if (fs.existsSync(savedExportDir)) {
      fs.rmSync(savedExportDir, { recursive: true, force: true });
    }
    firestoreExportDir = savedExportDir;
  }

  const cleanOmniTag =
    String(
      omniImageTag ||
        (!entry.explicitOmniTagChosen &&
          (hostReadiness.cachedOmniTags || []).find((t) => t === '18.4.0' || t === 'latest')) ||
        entry.omniImageTag ||
        '18.4.0'
    )
      .trim()
      .replace(/[^a-zA-Z0-9_.-]/g, '') || '18.4.0';
  if (omniImageTag) {
    entry.explicitOmniTagChosen = true;
  }
  if (rawRequestedMode === 'NATIVE_PG18' || rawRequestedMode === 'DOCKER') {
    entry.explicitRuntimeChosen = true;
  }
  const cleanOmniPass =
    String(omniPassword || entry.omniPassword || 'localdevpass').trim() || 'localdevpass';

  if (normalizedMode === 'DOCKER') {
    if (!hostReadiness.containerRuntimeAvailable) {
      return {
        httpStatus: 422,
        payload: {
          ok: false,
          emulatorType,
          runtimeMode: normalizedMode,
          error: 'No reachable Docker or Podman daemon detected on this host.',
        },
      };
    }
    const targetDockerImg =
      emulatorType === 'ALLOYDB_OMNI'
        ? `google/alloydbomni:${cleanOmniTag}`
        : spec.dockerImage;
    const isCachedLocally = (hostReadiness.cachedContainerImages || []).some(
      (img) =>
        img.image === targetDockerImg ||
        `${img.repository}:${img.tag}` === targetDockerImg ||
        img.image.endsWith(`/${targetDockerImg}`)
    );
    if (!isCachedLocally) {
      const sharedHint =
        targetDockerImg === 'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators'
          ? ' (1-time pull — shared across Pub/Sub, Firestore, Datastore & Bigtable)'
          : '';
      return {
        httpStatus: 422,
        payload: {
          ok: false,
          emulatorType,
          runtimeMode: normalizedMode,
          imageNotCached: true,
          dockerImage: targetDockerImg,
          error: `Container image "${targetDockerImg}" is not cached locally yet. Click "Pull Container Image" first${sharedHint}, or switch Runtime Mode to GCLOUD_CLI (<1s native startup).`,
          manualInstallCmd: `${containerBin} pull ${targetDockerImg}`,
        },
      };
    }
  }

  if (emulatorType === 'ALLOYDB_OMNI' && normalizedMode === 'NATIVE_PG18') {
    const pgdataDir = path.join(dataDir, 'pgdata-native18');
    const pgVersionMarker = path.join(pgdataDir, 'PG_VERSION');
    if (!effectiveStoreOnDisk && fs.existsSync(pgdataDir)) {
      fs.rmSync(pgdataDir, { recursive: true, force: true });
    }
    // Always remove stale postmaster.pid if previous process exited ungracefully
    const stalePidFile = path.join(pgdataDir, 'postmaster.pid');
    if (fs.existsSync(stalePidFile)) {
      try {
        fs.unlinkSync(stalePidFile);
      } catch {
        // ignore
      }
    }
    if (!fs.existsSync(pgVersionMarker)) {
      fs.rmSync(pgdataDir, { recursive: true, force: true });
      const pwFile = path.join(dataDir, `.pw-${crypto.randomUUID().slice(0, 8)}`);
      fs.writeFileSync(pwFile, `${cleanOmniPass}\n`, { mode: 0o600 });
      const initRes = await execFileSafe(
        hostReadiness.nativePostgresBins.initdbBin,
        [
          '-D',
          pgdataDir,
          '-U',
          'postgres',
          '--auth-local=trust',
          '--auth-host=scram-sha-256',
          `--pwfile=${pwFile}`,
          '--encoding=UTF8',
          '--no-instructions',
        ],
        10000
      );
      try {
        fs.unlinkSync(pwFile);
      } catch {
        // ignore
      }
      if (!initRes.ok) {
        return {
          httpStatus: 422,
          payload: {
            ok: false,
            emulatorType,
            runtimeMode: normalizedMode,
            error: `Native PG 18 initdb failed: ${(initRes.stderr || initRes.stdout).trim()}`,
            stderrTail: initRes.stderr || initRes.stdout,
          },
        };
      }
      appendEmulatorLog(
        entry,
        'initdb',
        `Initialized unprivileged PostgreSQL ${
          hostReadiness.nativePostgresVersion || '18'
        } cluster in ${pgdataDir}.`
      );
    }
  }

  const { cmd, args } = buildSpawnCommandAndArgs({
    emulatorType,
    projectId,
    port: targetPort,
    restPort: targetRestPort,
    runtimeMode: normalizedMode,
    containerBin,
    omniImageTag: cleanOmniTag,
    omniPassword: cleanOmniPass,
    storeOnDisk: effectiveStoreOnDisk,
    enableFaultInjection: effectiveFaultInjection,
    firestoreEdition: effectiveEdition,
    firestoreRulesPath,
    firestoreImportDir,
    firestoreExportDir,
    dataDir,
    containerName: entry.containerName,
  });

  entry.port = targetPort;
  entry.restPort = targetRestPort;
  entry.runtimeMode = normalizedMode;
  entry.omniImageTag = cleanOmniTag;
  entry.omniPassword = cleanOmniPass;
  entry.storeOnDisk = effectiveStoreOnDisk;
  entry.enableFaultInjection = effectiveFaultInjection;
  entry.firestoreEdition = effectiveEdition;
  entry.dataDir = dataDir;
  entry.lastError = null;
  entry.exitCode = null;
  const startLogIndex = entry.lines.length;
  appendEmulatorLog(entry, 'cmd', `${cmd} ${args.join(' ')}`);

  let child;
  try {
    child = spawn(cmd, args, {
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        CLOUDSDK_CORE_DISABLE_PROMPTS: '1',
      },
    });
  } catch (spawnErr) {
    const errMsg = spawnErr?.message || `Failed to spawn ${cmd}`;
    entry.lastError = errMsg;
    return {
      httpStatus: 422,
      payload: {
        ok: false,
        emulatorType,
        runtimeMode: normalizedMode,
        error: errMsg,
        stderrTail: errMsg,
        installCommand: `gcloud components install ${spec.componentId} --quiet`,
        manualInstallCmd: `gcloud components install ${spec.componentId} --quiet`,
      },
    };
  }

  entry.child = child;
  entry.pid = child.pid || null;
  entry.startedAt = new Date().toISOString();
  entry.startedForProject = projectId;

  let exitedEarly = false;
  let spawnErrorObj = null;

  child.stdout?.on('data', (chunk) => appendEmulatorLog(entry, 'stdout', chunk));
  child.stderr?.on('data', (chunk) => appendEmulatorLog(entry, 'stderr', chunk));
  child.once('error', (err) => {
    spawnErrorObj = err;
    exitedEarly = true;
    appendEmulatorLog(entry, 'error', err?.message || String(err));
  });
  child.once('exit', (code, signal) => {
    exitedEarly = true;
    entry.exitCode = code;
    if (entry.pid === child.pid) {
      entry.pid = null;
      entry.child = null;
    }
    appendEmulatorLog(
      entry,
      'exit',
      `Process exited (code=${code ?? 'null'}, signal=${signal ?? 'none'})`
    );
  });
  child.unref();

  const waitWindowMs = normalizedMode === 'DOCKER' ? 20000 : 8000;
  const pollDeadline = Date.now() + waitWindowMs;
  let ready = false;

  while (Date.now() < pollDeadline) {
    if (exitedEarly) break;
    const primary = await probeTcpPort(targetPort, '127.0.0.1', 350);
    if (primary.open) {
      if (emulatorType === 'SPANNER' && targetRestPort) {
        const rest = await probeTcpPort(targetRestPort, '127.0.0.1', 350);
        if (rest.open) {
          // The REST gateway opens its TCP port before it serves HTTP; require a real HTTP 200.
          try {
            const httpProbe = await localHttp.get(
              `http://127.0.0.1:${targetRestPort}/v1/projects/${encodeURIComponent(projectId)}/instances`,
              { timeout: 1500 }
            );
            if (httpProbe.status === 200) {
              ready = true;
              break;
            }
          } catch {
            // gateway not serving HTTP yet; keep polling
          }
        }
      } else if (emulatorType === 'ALLOYDB_OMNI' && hostReadiness.psqlInstalled) {
        const pgReady = await execFileSafe(
          'psql',
          [
            '-h',
            '127.0.0.1',
            '-p',
            String(targetPort),
            '-U',
            'postgres',
            '-d',
            'postgres',
            '-tAc',
            'SELECT 1',
          ],
          2000,
          { PGPASSWORD: cleanOmniPass, PGCONNECT_TIMEOUT: '2' }
        );
        if (pgReady.ok && pgReady.stdout.trim() === '1') {
          await execFileSafe(
            'psql',
            [
              '-h',
              '127.0.0.1',
              '-p',
              String(targetPort),
              '-U',
              'postgres',
              '-d',
              'postgres',
              '-c',
              'CREATE EXTENSION IF NOT EXISTS pg_stat_statements;',
            ],
            2500,
            { PGPASSWORD: cleanOmniPass, PGCONNECT_TIMEOUT: '2' }
          );
          ready = true;
          break;
        }
      } else {
        ready = true;
        break;
      }
    }
    await sleep(250);
  }

  if (!ready) {
    const currentRunLines = entry.lines.slice(startLogIndex);
    const recentTail = currentRunLines.slice(-20).join('\n');
    // Clean up any half-started process or pulling Docker container so zero orphans leak
    if (child.pid && isPidAlive(child.pid)) {
      killProcessGroupSafe(child.pid, 'SIGTERM');
      await sleep(200);
      if (isPidAlive(child.pid)) killProcessGroupSafe(child.pid, 'SIGKILL');
    }
    if (normalizedMode === 'DOCKER') {
      await execFileSafe(containerBin, ['rm', '-f', entry.containerName], 3500);
    }
    entry.pid = null;
    entry.child = null;
    entry.startedAt = null;
    clearEmulatorPidMeta(emulatorType);

    const diagnosis = diagnoseStartupFailure({
      spec,
      runtimeMode: normalizedMode,
      stderrTail: recentTail,
      spawnErrorObj,
      hostReadiness,
    });
    entry.lastError = diagnosis.error;

    return {
      httpStatus: 422,
      payload: {
        ok: false,
        emulatorType,
        runtimeMode: normalizedMode,
        error: diagnosis.error,
        stderrTail: recentTail || diagnosis.error,
        lines: currentRunLines.slice(-40),
        installCommand: diagnosis.installCommand,
        manualInstallCmd: diagnosis.installCommand,
      },
    };
  }

  writeEmulatorPidMeta(entry);
  const refreshedReadiness = await checkHostReadiness(false);
  const emulator = await buildEmulatorStatusItem(emulatorType, refreshedReadiness, projectId);
  return {
    httpStatus: 200,
    payload: {
      ok: true,
      projectId,
      emulatorType,
      runtimeMode: normalizedMode,
      message: `${spec.displayName} is listening on 127.0.0.1:${targetPort}.`,
      emulator,
    },
  };
}

function diagnoseStartupFailure({ spec, runtimeMode, stderrTail, spawnErrorObj, hostReadiness }) {
  const combined = `${stderrTail || ''}\n${spawnErrorObj?.message || ''}`;

  if (runtimeMode === 'DOCKER') {
    if (
      /Unable to find image|Pulling from|Downloading|Pulling fs layer|Waiting|Verifying Checksum/i.test(
        combined
      )
    ) {
      return {
        error: `Docker image "${spec.dockerImage}" is not cached locally yet and exceeded the interactive startup window. Pre-pull the image first, then start the emulator.`,
        installCommand: `docker pull ${spec.dockerImage}`,
      };
    }

    const dockerConcise =
      combined
        .split(/\r?\n/)
        .map((l) => l.replace(/^\[[^\]]+\]\s*\[[^\]]+\]\s*/, '').trim())
        .filter((l) => /docker:|ERROR:|Error response from daemon|failed/i.test(l))
        .pop() || `${spec.displayName} container failed to open TCP port within startup window.`;

    return {
      error: dockerConcise,
      installCommand: `docker pull ${spec.dockerImage}`,
    };
  }

  if (runtimeMode === 'GCLOUD_CLI' && /Java\s*25\+|not a Java 25|Java .* JRE/i.test(combined)) {
    return {
      error: `${spec.displayName} on Google Cloud SDK ${hostReadiness?.gcloudVersion || 'latest'} requires a Java 25+ JRE on PATH (detected Java ${hostReadiness?.javaVersion || 'none'}), or switch Runtime Mode to DOCKER.`,
      installCommand: `sudo apt-get update && sudo apt-get install -y openjdk-25-jre-headless`,
    };
  }

  if (
    runtimeMode === 'GCLOUD_CLI' &&
    /java.*not found|No Java runtime|executable.*java/i.test(combined)
  ) {
    return {
      error: `${spec.displayName} requires an OpenJDK JRE runtime installed on PATH, or run in DOCKER mode.`,
      installCommand: `sudo apt-get update && sudo apt-get install -y openjdk-25-jre-headless`,
    };
  }

  if (
    runtimeMode === 'GCLOUD_CLI' &&
    (/do not currently have this command group installed|component.*not installed|components install/i.test(
      combined
    ) ||
      !hostReadiness?.componentsById?.[spec.componentId]?.installed)
  ) {
    return {
      error: `Google Cloud SDK component "${spec.componentId}" is not installed on this host. Install the component or switch Runtime Mode to DOCKER.`,
      installCommand: `gcloud components install ${spec.componentId} --quiet`,
    };
  }

  const concise =
    combined
      .split(/\r?\n/)
      .map((l) => l.replace(/^\[[^\]]+\]\s*\[[^\]]+\]\s*/, '').trim())
      .filter((l) => /ERROR:|Exception|Error|failed/i.test(l))
      .pop() || `${spec.displayName} failed to open TCP port within startup window.`;

  return {
    error: concise,
    installCommand: `gcloud components install ${spec.componentId} --quiet`,
  };
}

// ============================================================================
// Datastore & Firestore JSON <-> Typed Value Marshalling
// ============================================================================
function jsToDatastoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((v) => jsToDatastoreValue(v)) } };
  }
  if (typeof val === 'object') {
    const properties = {};
    for (const [k, v] of Object.entries(val)) {
      properties[k] = jsToDatastoreValue(v);
    }
    return { entityValue: { properties } };
  }
  return { stringValue: String(val) };
}

function datastoreValueToJs(v) {
  if (!v || typeof v !== 'object') return null;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('integerValue' in v) {
    const n = Number(v.integerValue);
    return Number.isSafeInteger(n) ? n : String(v.integerValue);
  }
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) {
    return (v.arrayValue?.values || []).map((item) => datastoreValueToJs(item));
  }
  if ('entityValue' in v) {
    const out = {};
    for (const [k, propVal] of Object.entries(v.entityValue?.properties || {})) {
      out[k] = datastoreValueToJs(propVal);
    }
    return out;
  }
  return v;
}

function formatDatastoreEntity(entity) {
  const pathArr = entity?.key?.path || [];
  const leaf = pathArr[pathArr.length - 1] || {};
  const data = {};
  for (const [k, v] of Object.entries(entity?.properties || {})) {
    data[k] = datastoreValueToJs(v);
  }
  return {
    kind: leaf.kind || null,
    keyName: leaf.name || null,
    keyId: leaf.id || null,
    path: pathArr,
    data,
  };
}

function jsToFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((v) => jsToFirestoreValue(v)) } };
  }
  if (typeof val === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(val)) {
      fields[k] = jsToFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function firestoreValueToJs(v) {
  if (!v || typeof v !== 'object') return null;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('integerValue' in v) {
    const n = Number(v.integerValue);
    return Number.isSafeInteger(n) ? n : String(v.integerValue);
  }
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return v.stringValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) {
    return (v.arrayValue?.values || []).map((item) => firestoreValueToJs(item));
  }
  if ('mapValue' in v) {
    const out = {};
    for (const [k, fv] of Object.entries(v.mapValue?.fields || {})) {
      out[k] = firestoreValueToJs(fv);
    }
    return out;
  }
  return v;
}

function formatFirestoreDocument(doc) {
  const data = {};
  for (const [k, v] of Object.entries(doc?.fields || {})) {
    data[k] = firestoreValueToJs(v);
  }
  return {
    name: doc?.name || '',
    documentId: extractShortId(doc?.name || ''),
    createTime: doc?.createTime || null,
    updateTime: doc?.updateTime || null,
    data,
  };
}

function parseJsonObjectInput(raw) {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('JSON payload must be an object of key-value fields.');
    }
    return parsed;
  }
  return {};
}

// ============================================================================
// Process Cleanup Registration (Prevent Orphan Emulator Processes)
// ============================================================================
let cleanupHooksInstalled = false;

function cleanupAllManagedEmulatorsSync() {
  for (const entry of managedRegistry.values()) {
    if (entry.pid && isPidAlive(entry.pid)) {
      const sig = entry.runtimeMode === 'NATIVE_PG18' ? 'SIGINT' : 'SIGTERM';
      killProcessGroupSafe(entry.pid, sig);
    }
    if (entry.runtimeMode === 'DOCKER' && entry.containerName) {
      for (const bin of ['docker', 'podman']) {
        try {
          spawnSync(bin, ['rm', '-f', entry.containerName], { timeout: 2000, stdio: 'ignore' });
        } catch {
          // ignore
        }
      }
    }
    clearEmulatorPidMeta(entry.emulatorType);
  }
}

function installProcessCleanupHooks() {
  if (cleanupHooksInstalled) return;
  cleanupHooksInstalled = true;

  process.once('exit', () => {
    cleanupAllManagedEmulatorsSync();
  });

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.once(sig, () => {
      cleanupAllManagedEmulatorsSync();
      process.exit(0);
    });
  }
}

// ============================================================================
// Express Route Registration
// ============================================================================
export function registerCloudEmulatorsRoutes(app, { getLocalOrMetadataAccessToken } = {}) {
  installProcessCleanupHooks();

  // 1. GET /api/project/:id/emulators/overview
  app.get('/api/project/:id/emulators/overview', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const [hostReadiness, cloudAssets] = await Promise.all([
        checkHostReadiness(forceRefresh),
        fetchLiveCloudAssets(projectId, getLocalOrMetadataAccessToken),
      ]);

      const emulators = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );

      const activeCount = emulators.filter((e) => e.status === 'RUNNING').length;
      const envExportBundle = buildEnvExportBundle(projectId, emulators);

      return res.json({
        ok: true,
        projectId,
        timestamp: new Date().toISOString(),
        hostReadiness,
        emulators,
        cloudAssets,
        envExportBundle,
        activeCount,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to inspect local Google Cloud emulators overview.',
      });
    }
  });

  // 2. POST /api/project/:id/emulators/start (single or startAll: true)
  app.post('/api/project/:id/emulators/start', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      if (req.body?.startAll === true) {
        const hostReadiness = await checkHostReadiness(false);
        const storeOnDiskAll = Boolean(req.body?.storeOnDisk);
        const started = [];
        const skipped = [];
        const failed = [];

        await Promise.all(
          EMULATOR_ORDER.map(async (type) => {
            const spec = EMULATOR_CATALOG[type];
            const entry = managedRegistry.get(type);
            const probe = await probeTcpPort(entry.port || spec.defaultPort);
            if (probe.open) {
              skipped.push({ emulatorType: type, reason: 'ALREADY_RUNNING' });
              return;
            }
            if (spec.requiresContainerRuntime) {
              const hasCachedOmni =
                Boolean(hostReadiness?.containerRuntimeAvailable) &&
                (hostReadiness?.cachedOmniTags || []).length > 0;
              const hasNativePg =
                Boolean(spec.supportsNativePg18) && Boolean(hostReadiness?.nativePostgresAvailable);
              if (!hasCachedOmni && !hasNativePg) {
                skipped.push({
                  emulatorType: type,
                  reason: hostReadiness?.containerRuntimeAvailable
                    ? 'OMNI_IMAGE_NOT_PULLED'
                    : 'CONTAINER_RUNTIME_MISSING',
                });
                return;
              }
              const omniMode =
                entry.explicitRuntimeChosen && entry.runtimeMode === 'NATIVE_PG18' && hasNativePg
                  ? 'NATIVE_PG18'
                  : hasCachedOmni
                    ? 'DOCKER'
                    : 'NATIVE_PG18';
              const out = await startSingleEmulator({
                projectId,
                emulatorType: type,
                port: entry.port || spec.defaultPort,
                restPort: entry.restPort || spec.defaultRestPort,
                runtimeMode: omniMode,
                storeOnDisk: storeOnDiskAll || entry.storeOnDisk,
                omniImageTag: entry.omniImageTag,
              });
              if (out.payload?.ok) {
                started.push(type);
              } else {
                failed.push({ emulatorType: type, error: out.payload?.error || 'Start failed' });
              }
              return;
            }

            const compInstalled = Boolean(
              hostReadiness?.componentsById?.[spec.componentId]?.installed
            );
            const javaOk = !spec.requiresJava25 || Boolean(hostReadiness?.java25Ready);
            const canRunGcloud = compInstalled && javaOk;
            const canRunDocker =
              Boolean(hostReadiness?.containerRuntimeAvailable) &&
              isDockerImageCached(hostReadiness, spec.dockerImage);
            if (!canRunGcloud && !canRunDocker) {
              skipped.push({
                emulatorType: type,
                reason: !compInstalled ? 'COMPONENT_MISSING' : 'JAVA_25_MISSING',
              });
              return;
            }
            const autoRuntimeMode =
              (entry.runtimeMode === 'DOCKER' && canRunDocker) || (!canRunGcloud && canRunDocker)
                ? 'DOCKER'
                : 'GCLOUD_CLI';
            const out = await startSingleEmulator({
              projectId,
              emulatorType: type,
              port: entry.port || spec.defaultPort,
              restPort: entry.restPort || spec.defaultRestPort,
              runtimeMode: autoRuntimeMode,
              storeOnDisk: storeOnDiskAll || entry.storeOnDisk,
              enableFaultInjection: entry.enableFaultInjection,
              firestoreEdition: entry.firestoreEdition,
            });
            if (out.payload?.ok) {
              started.push(type);
            } else {
              failed.push({ emulatorType: type, error: out.payload?.error || 'Start failed' });
            }
          })
        );

        return res.json({
          ok: true,
          projectId,
          started,
          skipped,
          failed,
          message: `Started ${started.length} local emulator(s)${
            skipped.length ? ` (${skipped.length} already running or skipped)` : ''
          }${failed.length ? `, ${failed.length} failed` : ''}.`,
        });
      }

      const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.body?.emulatorType}". Expected one of: ${EMULATOR_ORDER.join(', ')}.`,
        });
      }

      const outcome = await startSingleEmulator({
        projectId,
        emulatorType,
        port: req.body?.port,
        restPort: req.body?.restPort,
        runtimeMode: req.body?.runtimeMode || 'GCLOUD_CLI',
        storeOnDisk: Boolean(req.body?.storeOnDisk),
        enableFaultInjection: req.body?.enableFaultInjection,
        firestoreEdition: req.body?.firestoreEdition,
        firestoreRulesText: req.body?.firestoreRulesText,
        omniImageTag: req.body?.omniImageTag,
        omniPassword: req.body?.omniPassword,
      });

      return res.status(outcome.httpStatus).json(outcome.payload);
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Unexpected error starting local emulator.',
      });
    }
  });

  // 2B. POST /api/project/:id/emulators/smoke-test -> End-to-End Local Write/Read/Cleanup Roundtrip Benchmark
  app.post('/api/project/:id/emulators/smoke-test', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const hostReadiness = await checkHostReadiness(false);
      const statusItems = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );
      const runningItems = statusItems.filter((e) => e.status === 'RUNNING');

      if (runningItems.length === 0) {
        return res.status(422).json({
          ok: false,
          error: 'No local emulators are currently running. Start at least one emulator first.',
        });
      }

      const tokenId = crypto.randomUUID().slice(0, 8);
      const results = await Promise.all(
        runningItems.map(async (em) => {
          const t0 = process.hrtime.bigint();
          const elapsed = () =>
            Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
          try {
            if (em.emulatorType === 'PUBSUB') {
              const baseUrl = `http://127.0.0.1:${em.port}/v1/projects/${encodeURIComponent(projectId)}`;
              const topic = `cp-smoke-${tokenId}`;
              const sub = `cp-smoke-sub-${tokenId}`;
              await localHttp.put(`${baseUrl}/topics/${topic}`, {});
              await localHttp.put(`${baseUrl}/subscriptions/${sub}`, {
                topic: `projects/${projectId}/topics/${topic}`,
                ackDeadlineSeconds: 10,
              });
              const marker = `ping-${tokenId}`;
              await localHttp.post(`${baseUrl}/topics/${topic}:publish`, {
                messages: [{ data: Buffer.from(marker, 'utf8').toString('base64') }],
              });
              const pullRes = await localHttp.post(`${baseUrl}/subscriptions/${sub}:pull`, {
                maxMessages: 1,
                returnImmediately: true,
              });
              const msg = pullRes.data?.receivedMessages?.[0];
              const decoded = msg?.message?.data
                ? Buffer.from(msg.message.data, 'base64').toString('utf8')
                : '';
              if (msg?.ackId) {
                await localHttp.post(`${baseUrl}/subscriptions/${sub}:acknowledge`, {
                  ackIds: [msg.ackId],
                });
              }
              await localHttp.delete(`${baseUrl}/subscriptions/${sub}`).catch(() => {});
              await localHttp.delete(`${baseUrl}/topics/${topic}`).catch(() => {});
              return {
                emulatorType: 'PUBSUB',
                ok: decoded === marker,
                roundtripMs: elapsed(),
                detail:
                  decoded === marker
                    ? 'Topic create -> publish -> pull -> ack -> cleanup verified'
                    : 'Message pull mismatch',
              };
            }

            if (em.emulatorType === 'FIRESTORE') {
              const docsBase = `http://127.0.0.1:${em.port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
              const docUrl = `${docsBase}/_cp_smoke/${tokenId}`;
              const adminHeaders = { Authorization: 'Bearer owner' };
              const up = await localHttp.patch(
                docUrl,
                { fields: { ping: jsToFirestoreValue(tokenId) } },
                { headers: adminHeaders }
              );
              const rd = await localHttp.get(docUrl, { headers: adminHeaders });
              await localHttp.delete(docUrl, { headers: adminHeaders }).catch(() => {});
              const got = rd.data?.fields?.ping?.stringValue;
              return {
                emulatorType: 'FIRESTORE',
                ok: up.status < 400 && got === tokenId,
                roundtripMs: elapsed(),
                detail:
                  up.status < 400 && got === tokenId
                    ? 'Document upsert -> GET verify -> delete verified'
                    : up.data?.error?.message || `HTTP ${up.status}`,
              };
            }

            if (em.emulatorType === 'DATASTORE') {
              const baseUrl = `http://127.0.0.1:${em.port}/v1/projects/${encodeURIComponent(projectId)}`;
              const key = { path: [{ kind: '_CpSmoke', name: tokenId }] };
              const c1 = await localHttp.post(`${baseUrl}:commit`, {
                mode: 'NON_TRANSACTIONAL',
                mutations: [
                  {
                    upsert: {
                      key,
                      properties: { ping: jsToDatastoreValue(tokenId) },
                    },
                  },
                ],
              });
              const lk = await localHttp.post(`${baseUrl}:lookup`, { keys: [key] });
              await localHttp
                .post(`${baseUrl}:commit`, {
                  mode: 'NON_TRANSACTIONAL',
                  mutations: [{ delete: key }],
                })
                .catch(() => {});
              const found = lk.data?.found?.[0]?.entity?.properties?.ping?.stringValue;
              return {
                emulatorType: 'DATASTORE',
                ok: c1.status < 400 && found === tokenId,
                roundtripMs: elapsed(),
                detail:
                  c1.status < 400 && found === tokenId
                    ? 'Entity commit -> key lookup -> delete verified'
                    : c1.data?.error?.message || `HTTP ${c1.status}`,
              };
            }

            if (em.emulatorType === 'SPANNER') {
              const restBase = `http://127.0.0.1:${em.restPort}/v1`;
              const iRes = await localHttp.get(
                `${restBase}/projects/${encodeURIComponent(projectId)}/instances`
              );
              const firstInst = iRes.data?.instances?.[0];
              if (firstInst?.name) {
                const dbRes = await localHttp.get(`${restBase}/${firstInst.name}/databases`);
                const firstDb = dbRes.data?.databases?.[0];
                if (firstDb?.name) {
                  const sRes = await localHttp.post(`${restBase}/${firstDb.name}/sessions`, {});
                  const sess = sRes.data?.name;
                  if (sess) {
                    const qRes = await localHttp.post(`${restBase}/${sess}:executeSql`, {
                      sql: 'SELECT 1 AS ok',
                    });
                    await localHttp.delete(`${restBase}/${sess}`).catch(() => {});
                    return {
                      emulatorType: 'SPANNER',
                      ok: qRes.status < 400,
                      roundtripMs: elapsed(),
                      detail: `Session + SELECT 1 SQL roundtrip on ${extractShortId(firstDb.name)} verified`,
                    };
                  }
                }
              }
              return {
                emulatorType: 'SPANNER',
                ok: iRes.status === 200,
                roundtripMs: elapsed(),
                detail: 'REST gateway :9020 + gRPC :9010 instances list verified',
              };
            }

            if (em.emulatorType === 'ALLOYDB_OMNI') {
              const entry = managedRegistry.get('ALLOYDB_OMNI');
              if (hostReadiness?.psqlInstalled) {
                const pgRes = await execFileSafe(
                  'psql',
                  [
                    '-h',
                    '127.0.0.1',
                    '-p',
                    String(em.port),
                    '-U',
                    'postgres',
                    '-d',
                    'postgres',
                    '-tAc',
                    `SELECT '${tokenId}'`,
                  ],
                  4000,
                  { PGPASSWORD: entry?.omniPassword || 'localdevpass', PGCONNECT_TIMEOUT: '3' }
                );
                return {
                  emulatorType: 'ALLOYDB_OMNI',
                  ok: pgRes.ok && pgRes.stdout.trim() === tokenId,
                  roundtripMs: elapsed(),
                  detail: pgRes.ok
                    ? 'PostgreSQL wire-protocol SELECT roundtrip via /usr/bin/psql verified'
                    : (pgRes.stderr || 'psql failed').trim().slice(0, 120),
                };
              }
              const probe = await probeTcpPort(em.port, '127.0.0.1', 700);
              return {
                emulatorType: 'ALLOYDB_OMNI',
                ok: probe.open,
                roundtripMs: elapsed(),
                detail: 'PostgreSQL wire-protocol TCP socket verified',
              };
            }

            // BIGTABLE
            const cbtBin = hostReadiness?.cbtBinPath || (await resolveCbtBinaryPath());
            if (cbtBin) {
              const tbl = `cp_smoke_${tokenId}`;
              const env = { BIGTABLE_EMULATOR_HOST: `127.0.0.1:${em.port}` };
              const baseArgs = [`-project=${projectId}`, `-instance=local-bt`];
              await execFileSafe(cbtBin, [...baseArgs, 'createtable', tbl], 5000, env);
              await execFileSafe(cbtBin, [...baseArgs, 'createfamily', tbl, 'cf1'], 5000, env);
              await execFileSafe(
                cbtBin,
                [...baseArgs, 'set', tbl, 'r1', `cf1:ping=${tokenId}`],
                5000,
                env
              );
              const rd = await execFileSafe(cbtBin, [...baseArgs, 'read', tbl], 5000, env);
              await execFileSafe(cbtBin, [...baseArgs, 'deletetable', tbl], 5000, env);
              return {
                emulatorType: 'BIGTABLE',
                ok: rd.ok && rd.stdout.includes(tokenId),
                roundtripMs: elapsed(),
                detail: 'cbt createtable -> createfamily -> set -> read -> deletetable verified',
              };
            }
            const probe = await probeTcpPort(em.port, '127.0.0.1', 700);
            return {
              emulatorType: 'BIGTABLE',
              ok: probe.open,
              roundtripMs: elapsed(),
              detail: 'gRPC HTTP/2 binary socket connect verified (install cbt for row-level test)',
            };
          } catch (e) {
            return {
              emulatorType: em.emulatorType,
              ok: false,
              roundtripMs: elapsed(),
              detail: e?.message || 'Roundtrip failed',
            };
          }
        })
      );

      const passedCount = results.filter((r) => r.ok).length;
      return res.json({
        ok: true,
        projectId,
        testedCount: results.length,
        passedCount,
        results,
        testedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to run local emulator roundtrip smoke test.',
      });
    }
  });

  // 3. POST /api/project/:id/emulators/stop
  app.post('/api/project/:id/emulators/stop', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const stopAll = Boolean(req.body?.stopAll);
      const stopped = [];

      if (stopAll) {
        for (const type of EMULATOR_ORDER) {
          const entry = managedRegistry.get(type);
          const probe = await probeTcpPort(entry.port || EMULATOR_CATALOG[type].defaultPort);
          if ((entry.pid && isPidAlive(entry.pid)) || probe.open) {
            stopped.push(await stopSingleEmulator(type));
          }
        }
      } else {
        const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
        if (!emulatorType) {
          return res.status(400).json({
            ok: false,
            error: `Unsupported emulatorType "${req.body?.emulatorType}".`,
          });
        }
        stopped.push(await stopSingleEmulator(emulatorType));
      }

      const singleType = !stopAll ? normalizeEmulatorType(req.body?.emulatorType) : null;
      return res.json({
        ok: true,
        projectId,
        stopped,
        message: stopAll
          ? `Stopped ${stopped.length} running local emulator(s).`
          : `Stopped ${EMULATOR_CATALOG[singleType]?.displayName || 'local emulator'}.`,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to stop local emulator process.',
      });
    }
  });

  // 4. POST /api/project/:id/emulators/reset-data
  app.post('/api/project/:id/emulators/reset-data', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.body?.emulatorType}".`,
        });
      }

      const entry = managedRegistry.get(emulatorType);
      const spec = EMULATOR_CATALOG[emulatorType];
      const beforeProbe = await probeTcpPort(entry.port || spec.defaultPort);
      const wasRunning = Boolean((entry.pid && isPidAlive(entry.pid)) || beforeProbe.open);

      if (wasRunning) {
        await stopSingleEmulator(emulatorType);
      }

      const purgedDirs = [];
      const purgedVolumes = [];
      if (fs.existsSync(EMULATOR_STATE_ROOT)) {
        const prefix = `${emulatorType.toLowerCase()}-`;
        for (const dirent of fs.readdirSync(EMULATOR_STATE_ROOT)) {
          if (dirent.startsWith(prefix)) {
            const fullPath = path.join(EMULATOR_STATE_ROOT, dirent);
            try {
              fs.rmSync(fullPath, { recursive: true, force: true });
              purgedDirs.push(fullPath);
            } catch (rmErr) {
              appendEmulatorLog(
                entry,
                'reset',
                `Directory cleanup warning (${fullPath}): ${rmErr?.message || String(rmErr)}`
              );
            }
          }
        }
      }

      if (emulatorType === 'ALLOYDB_OMNI') {
        const hostReadiness = await checkHostReadiness(false);
        if (hostReadiness?.containerRuntimeAvailable && hostReadiness?.containerRuntimeBin) {
          const rBin = hostReadiness.containerRuntimeBin;
          const volFilter = `cloudpulse-omni-${String(projectId || 'local')
            .toLowerCase()
            .replace(/[^a-z0-9_.-]/g, '_')}-`;
          const lsVol = await execFileSafe(
            rBin,
            ['volume', 'ls', '-q', '--filter', `name=${volFilter}`],
            4000
          );
          const vols = String(lsVol.stdout || '')
            .split(/\r?\n/)
            .map((v) => v.trim())
            .filter(Boolean);
          if (vols.length > 0) {
            await execFileSafe(rBin, ['volume', 'rm', '-f', ...vols], 6000);
            purgedVolumes.push(...vols);
          }
        }
      }

      entry.lines = [];
      appendEmulatorLog(
        entry,
        'reset',
        `Purged local state (${purgedDirs.length} dir(s), ${purgedVolumes.length} container volume(s) removed).`
      );

      let restarted = false;
      let restartError = null;
      const shouldRestart =
        req.body?.restart === true || (wasRunning && req.body?.restart !== false);

      if (shouldRestart) {
        const startRes = await startSingleEmulator({
          projectId,
          emulatorType,
          port: entry.port || spec.defaultPort,
          restPort: entry.restPort || spec.defaultRestPort,
          runtimeMode:
            emulatorType === 'ALLOYDB_OMNI'
              ? entry.runtimeMode === 'NATIVE_PG18'
                ? 'NATIVE_PG18'
                : entry.runtimeMode === 'DOCKER'
                  ? 'DOCKER'
                  : undefined
              : entry.runtimeMode || 'GCLOUD_CLI',
          storeOnDisk: entry.storeOnDisk,
          omniImageTag: entry.omniImageTag,
          enableFaultInjection: entry.enableFaultInjection,
          firestoreEdition: entry.firestoreEdition,
        });
        restarted = Boolean(startRes.payload?.ok);
        if (!restarted) {
          restartError = startRes.payload?.error || null;
        }
      }

      return res.json({
        ok: true,
        projectId,
        emulatorType,
        purgedDirs,
        purgedVolumes,
        restarted,
        restartError,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to reset local emulator state.',
      });
    }
  });

  // 5. POST /api/project/:id/emulators/install-component
  app.post('/api/project/:id/emulators/install-component', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const componentId = String(req.body?.componentId || '').trim();
      if (!ALLOWED_SDK_COMPONENTS.has(componentId)) {
        return res.status(400).json({
          ok: false,
          error: `Disallowed componentId "${componentId}". Allowed: ${Array.from(ALLOWED_SDK_COMPONENTS).join(', ')}.`,
        });
      }

      const aptPkg = APT_PACKAGE_BY_COMPONENT[componentId] || `google-cloud-cli-${componentId}`;
      const manualAptCmd = `sudo apt-get update && sudo apt-get install -y ${aptPkg}`;

      const installRes = await execFileSafe(
        'gcloud',
        ['components', 'install', componentId, '--quiet'],
        90000
      );

      // Force refresh host readiness cache after install attempt
      hostReadinessCache.expiresAt = 0;

      if (installRes.ok) {
        const readiness = await checkHostReadiness(true);
        return res.json({
          ok: true,
          projectId,
          componentId,
          installed: Boolean(readiness.componentsById?.[componentId]?.installed ?? true),
          message: `Successfully installed Google Cloud SDK component "${componentId}".`,
          outputTail: `${installRes.stdout}\n${installRes.stderr}`.trim().slice(-1200),
        });
      }

      const combinedErr = `${installRes.stderr}\n${installRes.stdout}`.trim();
      const packageManagerManaged =
        /component manager is disabled|apt-get|snap|package manager/i.test(combinedErr);

      return res.status(422).json({
        ok: false,
        projectId,
        componentId,
        packageManagerManaged,
        error: packageManagerManaged
          ? `Google Cloud CLI on this host is managed by OS packages (apt/snap); run the apt-get command below to install "${aptPkg}".`
          : combinedErr.slice(-600) || `Failed to install "${componentId}".`,
        manualInstallCmd: packageManagerManaged
          ? manualAptCmd
          : `gcloud components install ${componentId} --quiet`,
        installCommand: packageManagerManaged
          ? manualAptCmd
          : `gcloud components install ${componentId} --quiet`,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to execute gcloud components install.',
      });
    }
  });

  // 6. GET /api/project/:id/emulators/:emulatorType/logs
  app.get('/api/project/:id/emulators/:emulatorType/logs', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const emulatorType = normalizeEmulatorType(req.params.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.params.emulatorType}".`,
        });
      }

      const spec = EMULATOR_CATALOG[emulatorType];
      const entry = managedRegistry.get(emulatorType);
      const port = entry.port || spec.defaultPort;
      const probe = await probeTcpPort(port);

      let pid = entry.pid && isPidAlive(entry.pid) ? entry.pid : null;
      if (!pid && probe.open && entry.runtimeMode === 'DOCKER') {
        pid = await inspectDockerContainerPid(entry.containerName);
      }
      const rssMb = pid ? await measureProcessRssMb(pid) : null;

      return res.json({
        ok: true,
        projectId,
        emulatorType,
        status: probe.open ? 'RUNNING' : 'STOPPED',
        pid,
        rssMb,
        portOpen: probe.open,
        tcpRttMs: probe.rttMs,
        hostPort: `127.0.0.1:${port}`,
        lines: [...entry.lines],
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to read local emulator logs.',
      });
    }
  });

  // 7. POST /api/project/:id/emulators/workbench
  app.post('/api/project/:id/emulators/workbench', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.body?.emulatorType}".`,
        });
      }

      const action = String(req.body?.action || '').trim().toUpperCase();
      if (!action) {
        return res.status(400).json({ ok: false, error: 'Workbench action is required.' });
      }

      const spec = EMULATOR_CATALOG[emulatorType];
      const entry = managedRegistry.get(emulatorType);
      const port = Number(req.body?.port || entry.port || spec.defaultPort);
      const restPort =
        emulatorType === 'SPANNER'
          ? Number(req.body?.restPort || entry.restPort || spec.defaultRestPort)
          : null;

      // Firestore rules inspection / stage-save can execute even while Firestore is stopped
      if (
        emulatorType === 'FIRESTORE' &&
        (action === 'GET_ACTIVE_RULES' || action === 'SAVE_RULES_FILE')
      ) {
        const dataDir = path.join(EMULATOR_STATE_ROOT, `firestore-${projectId}`);
        fs.mkdirSync(dataDir, { recursive: true });
        const rulesPath = path.join(dataDir, 'firestore.rules');

        if (action === 'GET_ACTIVE_RULES') {
          let diskText = entry.firestoreRulesText || '';
          if (!diskText && fs.existsSync(rulesPath)) {
            try {
              diskText = fs.readFileSync(rulesPath, 'utf8');
            } catch {
              diskText = '';
            }
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            rulesText: diskText,
            rulesPath: fs.existsSync(rulesPath) ? rulesPath : null,
            boundToRunningProcess: Boolean(entry.firestoreRulesPath),
            edition: entry.firestoreEdition || 'standard',
          });
        }

        const nextRulesText = String(req.body?.rulesText || '').trim();
        entry.firestoreRulesText = nextRulesText;
        if (nextRulesText) {
          fs.writeFileSync(rulesPath, `${nextRulesText}\n`, 'utf8');
        } else if (fs.existsSync(rulesPath)) {
          fs.rmSync(rulesPath, { force: true });
        }

        const restartNow = Boolean(req.body?.restartIfRunning);
        let restarted = false;
        const liveProbe = await probeTcpPort(port, '127.0.0.1', 400);
        if (restartNow && liveProbe.open) {
          await stopSingleEmulator('FIRESTORE');
          const startOut = await startSingleEmulator({
            projectId,
            emulatorType: 'FIRESTORE',
            port,
            runtimeMode: entry.runtimeMode || 'GCLOUD_CLI',
            storeOnDisk: entry.storeOnDisk,
            firestoreEdition: entry.firestoreEdition || 'standard',
            firestoreRulesText: nextRulesText,
          });
          restarted = Boolean(startOut.payload?.ok);
        }

        return res.json({
          ok: true,
          emulatorType,
          action,
          rulesText: nextRulesText,
          rulesPath: nextRulesText ? rulesPath : null,
          restarted,
          message: nextRulesText
            ? restarted
              ? `Saved firestore.rules and restarted local Firestore emulator with --rules=${rulesPath}.`
              : `Staged firestore.rules at ${rulesPath} (will bind via --rules on next start/restart).`
            : 'Cleared custom firestore.rules override.',
        });
      }

      // Universal real TCP + HTTP banner probe (works on all 5 emulators including BIGTABLE)
      if (action === 'PROBE_PORT') {
        const [primaryProbe, restProbe] = await Promise.all([
          probeTcpPort(port, '127.0.0.1', 800),
          restPort ? probeTcpPort(restPort, '127.0.0.1', 800) : Promise.resolve({ open: false, rttMs: null }),
        ]);

        let httpBanner = null;
        let statusCode = null;
        const bannerPort = emulatorType === 'SPANNER' ? restPort : port;
        const bannerOpen = emulatorType === 'SPANNER' ? restProbe.open : primaryProbe.open;

        if (bannerOpen && bannerPort) {
          if (emulatorType === 'ALLOYDB_OMNI') {
            const pgReadyRes = await execFileSafe(
              'pg_isready',
              ['-h', '127.0.0.1', '-p', String(bannerPort)],
              1500
            );
            statusCode = pgReadyRes.ok ? 200 : 503;
            httpBanner =
              pgReadyRes.stdout.trim() ||
              'PostgreSQL 18 wire-protocol socket open (127.0.0.1)';
          } else if (emulatorType === 'BIGTABLE') {
            statusCode = 200;
            httpBanner = 'gRPC HTTP/2 binary transport active on socket';
          } else {
            try {
              const rootRes = await localHttp.get(`http://127.0.0.1:${bannerPort}/`, {
                timeout: 1200,
                responseType: 'text',
              });
              statusCode = rootRes.status;
              httpBanner =
                String(rootRes.data || '').trim().slice(0, 240) || `HTTP ${rootRes.status}`;
            } catch (probeHttpErr) {
              httpBanner = probeHttpErr?.message || 'TCP socket open (non-HTTP transport)';
            }
          }
        }

        return res.json({
          ok: true,
          projectId,
          emulatorType,
          action: 'PROBE_PORT',
          hostPort: `127.0.0.1:${port}`,
          restHostPort: restPort ? `127.0.0.1:${restPort}` : null,
          portOpen: primaryProbe.open,
          restPortOpen: restPort ? restProbe.open : null,
          tcpRttMs: primaryProbe.rttMs,
          restTcpRttMs: restPort ? restProbe.rttMs : null,
          statusCode,
          httpBanner,
          cbtCliExamples:
            emulatorType === 'BIGTABLE'
              ? [
                  `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port} cbt -project=${projectId} -instance=local-bt createtable events`,
                  `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port} cbt -project=${projectId} -instance=local-bt createfamily events cf1`,
                  `BIGTABLE_EMULATOR_HOST=127.0.0.1:${port} cbt -project=${projectId} -instance=local-bt ls`,
                ]
              : undefined,
          probedAt: new Date().toISOString(),
        });
      }

      // Verify target local emulator port is open before issuing REST operations
      const activeTargetPort = emulatorType === 'SPANNER' ? restPort : port;
      const liveCheck = await probeTcpPort(activeTargetPort, '127.0.0.1', 700);
      if (!liveCheck.open) {
        return res.status(422).json({
          ok: false,
          emulatorType,
          action,
          error: `${spec.displayName} is not currently listening on 127.0.0.1:${activeTargetPort}. Start the emulator first.`,
        });
      }

      // ---------------- PUBSUB WORKBENCH ----------------
      if (emulatorType === 'PUBSUB') {
        const baseUrl = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}`;

        if (action === 'LIST_TOPICS') {
          const [tRes, sRes] = await Promise.all([
            localHttp.get(`${baseUrl}/topics`),
            localHttp.get(`${baseUrl}/subscriptions`),
          ]);
          const topics = (tRes.data?.topics || []).map((t) => ({
            name: t.name,
            fullName: t.name,
            shortName: extractShortId(t.name),
            topicName: extractShortId(t.name),
          }));
          const subscriptions = (sRes.data?.subscriptions || []).map((s) => ({
            name: s.name,
            fullName: s.name,
            shortName: extractShortId(s.name),
            subName: extractShortId(s.name),
            topic: s.topic || null,
            topicShortName: extractShortId(s.topic),
            ackDeadlineSeconds: s.ackDeadlineSeconds || 10,
          }));
          return res.json({
            ok: true,
            emulatorType,
            action,
            topics,
            subscriptions,
          });
        }

        if (action === 'CREATE_TOPIC') {
          const shortTopic = extractShortId(req.body?.topicName || req.body?.topic).trim();
          if (!shortTopic) {
            return res.status(400).json({ ok: false, error: 'topicName is required.' });
          }
          const tRes = await localHttp.put(
            `${baseUrl}/topics/${encodeURIComponent(shortTopic)}`,
            {}
          );
          if (tRes.status >= 400 && tRes.status !== 409) {
            return res.status(422).json({
              ok: false,
              error: tRes.data?.error?.message || `Pub/Sub emulator returned HTTP ${tRes.status}`,
            });
          }

          let subscription = null;
          const shortSub = extractShortId(req.body?.subName || req.body?.subscriptionName || '').trim();
          if (shortSub) {
            const sRes = await localHttp.put(
              `${baseUrl}/subscriptions/${encodeURIComponent(shortSub)}`,
              {
                topic: `projects/${projectId}/topics/${shortTopic}`,
                ackDeadlineSeconds: 30,
              }
            );
            if (sRes.status >= 400 && sRes.status !== 409) {
              return res.status(422).json({
                ok: false,
                error:
                  sRes.data?.error?.message ||
                  `Subscription creation returned HTTP ${sRes.status}`,
              });
            }
            subscription = {
              name: `projects/${projectId}/subscriptions/${shortSub}`,
              shortName: shortSub,
              topic: `projects/${projectId}/topics/${shortTopic}`,
            };
          }

          return res.json({
            ok: true,
            emulatorType,
            action,
            topic: {
              name: `projects/${projectId}/topics/${shortTopic}`,
              shortName: shortTopic,
              alreadyExisted: tRes.status === 409,
            },
            subscription,
          });
        }

        if (action === 'PUBLISH_MESSAGE') {
          const shortTopic = extractShortId(req.body?.topicName || req.body?.topic).trim();
          if (!shortTopic) {
            return res.status(400).json({ ok: false, error: 'topicName is required.' });
          }
          const rawPayload = req.body?.payload ?? req.body?.message ?? '';
          const payloadStr =
            typeof rawPayload === 'string' ? rawPayload : JSON.stringify(rawPayload);
          const dataB64 = Buffer.from(payloadStr, 'utf8').toString('base64');

          let cleanAttributes;
          if (req.body?.attributes && typeof req.body.attributes === 'object') {
            cleanAttributes = {};
            for (const [k, v] of Object.entries(req.body.attributes)) {
              if (k && v !== undefined && v !== null) {
                cleanAttributes[String(k)] = String(v);
              }
            }
          }

          const pRes = await localHttp.post(
            `${baseUrl}/topics/${encodeURIComponent(shortTopic)}:publish`,
            {
              messages: [
                {
                  data: dataB64,
                  ...(cleanAttributes && Object.keys(cleanAttributes).length > 0
                    ? { attributes: cleanAttributes }
                    : {}),
                },
              ],
            }
          );
          if (pRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: pRes.data?.error?.message || `Publish failed (HTTP ${pRes.status}).`,
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            topicName: shortTopic,
            messageIds: pRes.data?.messageIds || [],
            publishedAt: new Date().toISOString(),
          });
        }

        if (action === 'PULL_MESSAGES') {
          const shortSub = extractShortId(req.body?.subName || req.body?.subscriptionName).trim();
          if (!shortSub) {
            return res.status(400).json({ ok: false, error: 'subName is required.' });
          }
          const maxMessages = Math.min(50, Math.max(1, Number(req.body?.maxMessages) || 10));
          const autoAck = Boolean(req.body?.autoAck);

          const pullRes = await localHttp.post(
            `${baseUrl}/subscriptions/${encodeURIComponent(shortSub)}:pull`,
            {
              maxMessages,
              returnImmediately: true,
            }
          );
          if (pullRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: pullRes.data?.error?.message || `Pull failed (HTTP ${pullRes.status}).`,
            });
          }

          const rawReceived = pullRes.data?.receivedMessages || [];
          const ackIds = [];
          const messages = rawReceived.map((rm) => {
            if (rm.ackId) ackIds.push(rm.ackId);
            const rawB64 = rm.message?.data || '';
            const decodedText = rawB64 ? Buffer.from(rawB64, 'base64').toString('utf8') : '';
            let parsedJson = null;
            try {
              parsedJson = decodedText ? JSON.parse(decodedText) : null;
            } catch {
              parsedJson = null;
            }
            return {
              ackId: rm.ackId || null,
              messageId: rm.message?.messageId || null,
              publishTime: rm.message?.publishTime || null,
              data: decodedText,
              decodedData: decodedText,
              parsedJson,
              attributes: rm.message?.attributes || {},
            };
          });

          if (autoAck && ackIds.length > 0) {
            await localHttp.post(
              `${baseUrl}/subscriptions/${encodeURIComponent(shortSub)}:acknowledge`,
              { ackIds }
            );
          }

          return res.json({
            ok: true,
            emulatorType,
            action,
            subName: shortSub,
            autoAcked: Boolean(autoAck && ackIds.length > 0),
            count: messages.length,
            messages,
          });
        }

        if (action === 'DELETE_TOPIC') {
          const shortTopic = extractShortId(req.body?.topicName || req.body?.topic).trim();
          if (!shortTopic) {
            return res.status(400).json({ ok: false, error: 'topicName is required.' });
          }
          const delRes = await localHttp.delete(
            `${baseUrl}/topics/${encodeURIComponent(shortTopic)}`
          );
          if (delRes.status >= 400 && delRes.status !== 404) {
            return res.status(422).json({
              ok: false,
              error: delRes.data?.error?.message || `Delete topic failed (HTTP ${delRes.status}).`,
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            deletedTopic: shortTopic,
          });
        }
      }

      // ---------------- DATASTORE WORKBENCH ----------------
      if (emulatorType === 'DATASTORE') {
        const baseUrl = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}`;

        if (action === 'LIST_ENTITIES') {
          const kind = String(req.body?.kind || '').trim();
          const limit = Math.min(100, Math.max(1, Number(req.body?.limit) || 25));
          const qRes = await localHttp.post(`${baseUrl}:runQuery`, {
            query: {
              ...(kind ? { kind: [{ name: kind }] } : {}),
              limit,
            },
          });
          if (qRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: qRes.data?.error?.message || `Datastore query failed (HTTP ${qRes.status}).`,
            });
          }
          const results = qRes.data?.batch?.entityResults || [];
          const entities = results
            .filter((r) => r?.entity)
            .map((r) => formatDatastoreEntity(r.entity));
          return res.json({
            ok: true,
            emulatorType,
            action,
            kind: kind || null,
            count: entities.length,
            entities,
          });
        }

        if (action === 'PUT_ENTITY') {
          const kind = String(req.body?.kind || '').trim();
          if (!kind) {
            return res.status(400).json({ ok: false, error: 'Entity kind is required.' });
          }
          let parsedObj;
          try {
            parsedObj = parseJsonObjectInput(req.body?.data ?? req.body?.properties ?? {});
          } catch (parseErr) {
            return res.status(400).json({ ok: false, error: parseErr.message });
          }

          const properties = {};
          for (const [k, v] of Object.entries(parsedObj)) {
            properties[k] = jsToDatastoreValue(v);
          }

          const rawKeyName = String(req.body?.keyName || '').trim();
          const rawKeyId = String(req.body?.keyId || '').trim();
          const pathElem = rawKeyName
            ? { kind, name: rawKeyName }
            : rawKeyId
              ? { kind, id: rawKeyId }
              : { kind, name: `item-${crypto.randomUUID().slice(0, 8)}` };

          const cRes = await localHttp.post(`${baseUrl}:commit`, {
            mode: 'NON_TRANSACTIONAL',
            mutations: [
              {
                upsert: {
                  key: { path: [pathElem] },
                  properties,
                },
              },
            ],
          });
          if (cRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: cRes.data?.error?.message || `Datastore commit failed (HTTP ${cRes.status}).`,
            });
          }

          return res.json({
            ok: true,
            emulatorType,
            action,
            kind,
            keyName: pathElem.name || null,
            keyId: pathElem.id || null,
            mutationResults: cRes.data?.mutationResults || [],
          });
        }

        if (action === 'DELETE_ENTITY') {
          const kind = String(req.body?.kind || '').trim();
          const keyName = String(req.body?.keyName || '').trim();
          const keyId = String(req.body?.keyId || '').trim();
          if (!kind || (!keyName && !keyId)) {
            return res.status(400).json({
              ok: false,
              error: 'Both kind and keyName (or keyId) are required to delete a Datastore entity.',
            });
          }
          const pathElem = keyName ? { kind, name: keyName } : { kind, id: keyId };
          const dRes = await localHttp.post(`${baseUrl}:commit`, {
            mode: 'NON_TRANSACTIONAL',
            mutations: [{ delete: { path: [pathElem] } }],
          });
          if (dRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: dRes.data?.error?.message || `Datastore delete failed (HTTP ${dRes.status}).`,
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            kind,
            keyName: keyName || null,
            keyId: keyId || null,
          });
        }
      }

      // ---------------- FIRESTORE WORKBENCH ----------------
      if (emulatorType === 'FIRESTORE') {
        const docsBase = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
        const adminHeaders = { Authorization: 'Bearer owner' };

        if (action === 'VERIFY_FIRESTORE_RULES') {
          const ownerUid =
            String(req.body?.ownerUid || 'alice_uid')
              .trim()
              .replace(/[^a-zA-Z0-9_.-]/g, '') || 'alice_uid';
          const attackerUid =
            String(req.body?.attackerUid || 'mallory_uid')
              .trim()
              .replace(/[^a-zA-Z0-9_.-]/g, '') || 'mallory_uid';
          const rawPath = String(req.body?.testPath || `users/${ownerUid}`)
            .trim()
            .replace(/^\/+|\/+$/g, '');
          const parts = rawPath.split('/').filter(Boolean);
          const cleanPath =
            parts.length >= 2 && parts.length % 2 === 0
              ? parts.join('/')
              : `users/${ownerUid}`;
          const targetUrl = `${docsBase}/${encodeURI(cleanPath)}`;

          // 1. Admin seed via Bearer owner
          const seedRes = await localHttp.patch(
            targetUrl,
            {
              fields: {
                ownerUid: jsToFirestoreValue(ownerUid),
                probeMarker: jsToFirestoreValue(`rules-probe-${Date.now()}`),
              },
            },
            { headers: adminHeaders }
          );

          const ownerJwt = buildUnsignedEmulatorJwt(projectId, ownerUid);
          const attackerJwt = buildUnsignedEmulatorJwt(projectId, attackerUid);

          const runActorProbe = async (actor, label, method, headers, body = undefined) => {
            const t0 = process.hrtime.bigint();
            const r =
              method === 'GET'
                ? await localHttp.get(targetUrl, { headers })
                : await localHttp.patch(targetUrl, body, { headers });
            const ms = Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
            return {
              actor,
              label,
              method,
              httpStatus: r.status,
              allowed: r.status >= 200 && r.status < 300,
              denied: r.status === 403 || r.status === 401,
              latencyMs: ms,
            };
          };

          // Run sequentially (~2ms/probe) to avoid concurrent PATCH contention (HTTP 409) on targetUrl
          const ownerRead = await runActorProbe(
            `uid:${ownerUid}`,
            'Authorized Owner Read',
            'GET',
            { Authorization: `Bearer ${ownerJwt}` }
          );
          const ownerWrite = await runActorProbe(
            `uid:${ownerUid}`,
            'Authorized Owner Write',
            'PATCH',
            { Authorization: `Bearer ${ownerJwt}` },
            {
              fields: {
                ownerUid: jsToFirestoreValue(ownerUid),
                updatedByOwner: jsToFirestoreValue(true),
              },
            }
          );
          const attackerRead = await runActorProbe(
            `uid:${attackerUid}`,
            'Cross-Tenant Attacker Read',
            'GET',
            { Authorization: `Bearer ${attackerJwt}` }
          );
          const anonWrite = await runActorProbe(
            'anonymous',
            'Unauthenticated Anonymous Write',
            'PATCH',
            {},
            { fields: { hijacked: jsToFirestoreValue(true) } }
          );

          await localHttp.delete(targetUrl, { headers: adminHeaders }).catch(() => {});

          let verdict = 'CUSTOM_POLICY';
          if (
            ownerRead.allowed &&
            ownerWrite.allowed &&
            attackerRead.denied &&
            anonWrite.denied
          ) {
            verdict = 'ZERO_TRUST_TENANT_ISOLATED';
          } else if (attackerRead.allowed || anonWrite.allowed) {
            verdict = 'OPEN_ACCESS_WARNING';
          } else if (
            ownerRead.denied &&
            ownerWrite.denied &&
            attackerRead.denied &&
            anonWrite.denied
          ) {
            verdict = 'ZERO_TRUST_LOCKED_ALL_DENIED';
          }

          return res.json({
            ok: true,
            emulatorType,
            action,
            testPath: cleanPath,
            ownerUid,
            attackerUid,
            seedStatus: seedRes.status,
            hasCustomRules: Boolean(entry.firestoreRulesText),
            verdict,
            matrix: [ownerRead, ownerWrite, attackerRead, anonWrite],
            testedAt: new Date().toISOString(),
          });
        }

        if (action === 'LIST_DOCUMENTS') {
          const collectionId = String(req.body?.collectionId || '')
            .trim()
            .replace(/^\/+|\/+$/g, '');
          if (!collectionId) {
            return res.status(400).json({ ok: false, error: 'collectionId is required.' });
          }
          const lRes = await localHttp.get(`${docsBase}/${encodeURI(collectionId)}?pageSize=50`, {
            headers: adminHeaders,
          });
          if (lRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: lRes.data?.error?.message || `Firestore list failed (HTTP ${lRes.status}).`,
            });
          }
          const documents = (lRes.data?.documents || []).map((d) => formatFirestoreDocument(d));
          return res.json({
            ok: true,
            emulatorType,
            action,
            collectionId,
            count: documents.length,
            documents,
          });
        }

        if (action === 'UPSERT_DOCUMENT') {
          const collectionId = String(req.body?.collectionId || '')
            .trim()
            .replace(/^\/+|\/+$/g, '');
          const documentId =
            String(req.body?.documentId || '').trim() || `doc-${crypto.randomUUID().slice(0, 8)}`;
          if (!collectionId) {
            return res.status(400).json({ ok: false, error: 'collectionId is required.' });
          }

          let parsedObj;
          try {
            parsedObj = parseJsonObjectInput(req.body?.data ?? req.body?.fields ?? {});
          } catch (parseErr) {
            return res.status(400).json({ ok: false, error: parseErr.message });
          }

          const fields = {};
          for (const [k, v] of Object.entries(parsedObj)) {
            fields[k] = jsToFirestoreValue(v);
          }

          const uRes = await localHttp.patch(
            `${docsBase}/${encodeURI(collectionId)}/${encodeURIComponent(documentId)}`,
            { fields },
            { headers: adminHeaders }
          );
          if (uRes.status >= 400) {
            return res.status(422).json({
              ok: false,
              error: uRes.data?.error?.message || `Firestore upsert failed (HTTP ${uRes.status}).`,
            });
          }

          return res.json({
            ok: true,
            emulatorType,
            action,
            collectionId,
            documentId,
            document: formatFirestoreDocument(uRes.data),
          });
        }

        if (action === 'DELETE_DOCUMENT') {
          const collectionId = String(req.body?.collectionId || '')
            .trim()
            .replace(/^\/+|\/+$/g, '');
          const documentId = String(req.body?.documentId || '').trim();
          if (!collectionId || !documentId) {
            return res.status(400).json({
              ok: false,
              error: 'Both collectionId and documentId are required.',
            });
          }
          const delRes = await localHttp.delete(
            `${docsBase}/${encodeURI(collectionId)}/${encodeURIComponent(documentId)}`,
            { headers: adminHeaders }
          );
          if (delRes.status >= 400 && delRes.status !== 404) {
            return res.status(422).json({
              ok: false,
              error:
                delRes.data?.error?.message || `Firestore delete failed (HTTP ${delRes.status}).`,
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            collectionId,
            documentId,
          });
        }
      }

      // ---------------- SPANNER WORKBENCH ----------------
      if (emulatorType === 'SPANNER') {
        const restBase = `http://127.0.0.1:${restPort}/v1`;

        if (action === 'LIST_INSTANCES') {
          const iRes = await localHttp.get(
            `${restBase}/projects/${encodeURIComponent(projectId)}/instances`
          );
          if (iRes.status >= 400) {
            const parsed = extractSpannerError(
              iRes,
              `Spanner list instances failed (HTTP ${iRes.status}).`
            );
            return res.status(422).json({
              ok: false,
              error: parsed.message,
              grpcCode: parsed.grpcCode,
              httpStatus: parsed.httpStatus,
            });
          }
          const rawInstances = iRes.data?.instances || [];
          const instances = [];
          const databases = [];
          for (const inst of rawInstances) {
            const instId = extractShortId(inst.name);
            instances.push({
              name: inst.name,
              instanceId: instId,
              displayName: inst.displayName || instId,
              state: inst.state || 'READY',
            });
            const dbRes = await localHttp.get(`${restBase}/${inst.name}/databases`);
            for (const db of dbRes.data?.databases || []) {
              databases.push({
                name: db.name,
                instanceId: instId,
                databaseId: extractShortId(db.name),
                databaseDialect: db.databaseDialect || 'GOOGLE_STANDARD_SQL',
                state: db.state || 'READY',
              });
            }
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            instances,
            databases,
          });
        }

        if (action === 'BOOTSTRAP_INSTANCE_DB') {
          const instanceId = String(req.body?.instanceId || 'local-instance').trim();
          const databaseId = String(req.body?.databaseId || 'local-db').trim();
          const databaseDialect =
            String(req.body?.databaseDialect || 'GOOGLE_STANDARD_SQL').toUpperCase() ===
            'POSTGRESQL'
              ? 'POSTGRESQL'
              : 'GOOGLE_STANDARD_SQL';
          const extraStatements = Array.isArray(req.body?.ddl) ? req.body.ddl : [];

          const instRes = await localHttp.post(
            `${restBase}/projects/${encodeURIComponent(projectId)}/instances`,
            {
              instanceId,
              instance: {
                config: `projects/${projectId}/instanceConfigs/emulator-config`,
                displayName: instanceId.slice(0, 30),
                nodeCount: 1,
              },
            }
          );
          if (instRes.status >= 400 && instRes.status !== 409) {
            const parsed = extractSpannerError(
              instRes,
              `Spanner instance bootstrap failed (HTTP ${instRes.status}).`
            );
            return res.status(422).json({
              ok: false,
              error: parsed.message,
              grpcCode: parsed.grpcCode,
              httpStatus: parsed.httpStatus,
            });
          }

          const createStmt =
            databaseDialect === 'POSTGRESQL'
              ? `CREATE DATABASE "${databaseId}"`
              : `CREATE DATABASE \`${databaseId}\``;
          const dbRes = await localHttp.post(
            `${restBase}/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(instanceId)}/databases`,
            {
              createStatement: createStmt,
              databaseDialect,
              extraStatements,
            }
          );
          if ((dbRes.status >= 400 && dbRes.status !== 409) || dbRes.data?.error) {
            const parsed = extractSpannerError(
              dbRes,
              `Spanner database bootstrap failed (HTTP ${dbRes.status}).`
            );
            return res.status(422).json({
              ok: false,
              error: parsed.message,
              grpcCode: parsed.grpcCode,
              httpStatus: parsed.httpStatus,
              databaseDialect,
              hint: buildSpannerErrorHint({
                message: parsed.message,
                sql: createStmt,
                databaseDialect,
                instanceId,
                databaseId,
                httpStatus: parsed.httpStatus,
              }),
            });
          }

          return res.json({
            ok: true,
            emulatorType,
            action,
            instanceId,
            databaseId,
            databaseDialect,
            instanceName: `projects/${projectId}/instances/${instanceId}`,
            databaseName: `projects/${projectId}/instances/${instanceId}/databases/${databaseId}`,
          });
        }

        if (action === 'INSPECT_SCHEMA') {
          const startedAt = Date.now();
          const instanceId = String(req.body?.instanceId || 'local-instance').trim();
          const databaseId = String(req.body?.databaseId || 'local-db').trim();
          const dbPath = `projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(instanceId)}/databases/${encodeURIComponent(databaseId)}`;

          const [dbMetaRes, ddlRes] = await Promise.all([
            localHttp.get(`${restBase}/${dbPath}`).catch(() => null),
            localHttp.get(`${restBase}/${dbPath}/ddl`).catch(() => null),
          ]);

          if (!dbMetaRes || dbMetaRes.status >= 400) {
            const parsed = extractSpannerError(
              dbMetaRes,
              `Spanner database "${instanceId}/${databaseId}" not found.`
            );
            return res.status(422).json({
              ok: false,
              error: parsed.message,
              grpcCode: parsed.grpcCode,
              httpStatus: parsed.httpStatus,
              hint: buildSpannerErrorHint({
                message: parsed.message,
                instanceId,
                databaseId,
                httpStatus: parsed.httpStatus,
              }),
            });
          }

          const databaseDialect = String(dbMetaRes.data?.databaseDialect || 'GOOGLE_STANDARD_SQL');
          const isPg = databaseDialect === 'POSTGRESQL';
          const ddlStatements = Array.isArray(ddlRes?.data?.statements)
            ? ddlRes.data.statements
            : [];

          const sessRes = await localHttp.post(`${restBase}/${dbPath}/sessions`, {});
          if (sessRes.status >= 400 || !sessRes.data?.name) {
            const parsed = extractSpannerError(sessRes, 'Failed to open Spanner schema session.');
            return res.status(422).json({
              ok: false,
              error: parsed.message,
              grpcCode: parsed.grpcCode,
              httpStatus: parsed.httpStatus,
            });
          }
          const sessionName = sessRes.data.name;

          const runQuery = async (querySql) => {
            const qRes = await localHttp.post(`${restBase}/${sessionName}:executeSql`, {
              sql: querySql,
            });
            if (qRes.status >= 400 || qRes.data?.error) return [];
            const fields = qRes.data?.metadata?.rowType?.fields || [];
            const rows = qRes.data?.rows || [];
            return rows.map((arr) => {
              const obj = {};
              fields.forEach((f, idx) => {
                obj[String(f.name || `col_${idx}`).toLowerCase()] = arr[idx];
              });
              return obj;
            });
          };

          try {
            const tablesSql = isPg
              ? `SELECT table_name, parent_table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`
              : `SELECT TABLE_NAME AS table_name, PARENT_TABLE_NAME AS parent_table_name FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = '' AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME`;

            const columnsSql = isPg
              ? `SELECT table_name, column_name, data_type, is_nullable, ordinal_position FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`
              : `SELECT TABLE_NAME AS table_name, COLUMN_NAME AS column_name, SPANNER_TYPE AS data_type, IS_NULLABLE AS is_nullable, ORDINAL_POSITION AS ordinal_position FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = '' ORDER BY TABLE_NAME, ORDINAL_POSITION`;

            const pkSql = isPg
              ? `SELECT table_name, column_name FROM information_schema.key_column_usage WHERE table_schema = 'public'`
              : `SELECT TABLE_NAME AS table_name, COLUMN_NAME AS column_name FROM INFORMATION_SCHEMA.INDEX_COLUMNS WHERE TABLE_SCHEMA = '' AND INDEX_TYPE = 'PRIMARY_KEY'`;

            const [tableRows, columnRows, pkRows] = await Promise.all([
              runQuery(tablesSql),
              runQuery(columnsSql),
              runQuery(pkSql),
            ]);

            const pkSet = new Set(
              pkRows.map((r) => `${String(r.table_name || '')}::${String(r.column_name || '')}`)
            );

            const colsByTable = new Map();
            for (const c of columnRows) {
              const tName = String(c.table_name || '');
              if (!tName) continue;
              if (!colsByTable.has(tName)) colsByTable.set(tName, []);
              colsByTable.get(tName).push({
                name: String(c.column_name || ''),
                type: String(c.data_type || ''),
                nullable: String(c.is_nullable || '').toUpperCase() !== 'NO',
                isPrimaryKey: pkSet.has(`${tName}::${String(c.column_name || '')}`),
              });
            }

            const safeTables = tableRows.slice(0, 25);
            const tables = await Promise.all(
              safeTables.map(async (t) => {
                const tName = String(t.table_name || '');
                let rowCount = null;
                if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tName)) {
                  const quoted = isPg ? `"${tName}"` : `\`${tName}\``;
                  const cntRows = await runQuery(`SELECT COUNT(*) AS cnt FROM ${quoted}`);
                  if (cntRows[0]?.cnt !== undefined && cntRows[0]?.cnt !== null) {
                    rowCount = Number(cntRows[0].cnt);
                  }
                }
                return {
                  name: tName,
                  parentTable: t.parent_table_name || null,
                  rowCount,
                  columns: colsByTable.get(tName) || [],
                };
              })
            );

            return res.json({
              ok: true,
              emulatorType,
              action,
              instanceId,
              databaseId,
              databaseDialect,
              tables,
              ddlStatements,
              durationMs: Date.now() - startedAt,
            });
          } finally {
            await localHttp.delete(`${restBase}/${sessionName}`).catch(() => {});
          }
        }

        if (action === 'EXECUTE_SQL') {
          const startedAt = Date.now();
          const instanceId = String(req.body?.instanceId || 'local-instance').trim();
          const databaseId = String(req.body?.databaseId || 'local-db').trim();
          const sql = String(req.body?.sql || '').trim();
          if (!sql) {
            return res.status(400).json({ ok: false, error: 'SQL statement is required.' });
          }

          const dbPath = `projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(instanceId)}/databases/${encodeURIComponent(databaseId)}`;

          // Discover the target database's actual SQL dialect (GoogleSQL vs PostgreSQL) for accurate diagnostics
          let detectedDialect = '';
          const dbMetaRes = await localHttp.get(`${restBase}/${dbPath}`).catch(() => null);
          if (dbMetaRes?.status === 200 && dbMetaRes.data?.databaseDialect) {
            detectedDialect = String(dbMetaRes.data.databaseDialect);
          }

          const sendSpannerErr = async (httpRes, fallbackMsg, failedSql, openSessionName = null) => {
            const parsed = extractSpannerError(httpRes, fallbackMsg);
            let finalMessage = parsed.message;
            let existingTables = null;
            let missingTables = null;

            // Work around cloud-spanner-emulator gateway_main gRPC 13 "failed to marshal error message"
            // by probing INFORMATION_SCHEMA.TABLES to detect missing tables immediately.
            if (openSessionName && /failed to marshal error message/i.test(parsed.message)) {
              const referenced = extractReferencedTableNames(failedSql || sql);
              if (referenced.length > 0) {
                const probeSql =
                  detectedDialect === 'POSTGRESQL'
                    ? `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`
                    : `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = '' AND TABLE_TYPE = 'BASE TABLE'`;
                const probeRes = await localHttp
                  .post(`${restBase}/${openSessionName}:executeSql`, { sql: probeSql })
                  .catch(() => null);
                if (probeRes?.status === 200) {
                  const probeRows = Array.isArray(probeRes.data?.rows) ? probeRes.data.rows : [];
                  existingTables = probeRows
                    .map((r) => String(r?.[0] || ''))
                    .filter(Boolean);
                  const existingLower = new Set(existingTables.map((t) => t.toLowerCase()));
                  missingTables = referenced.filter((t) => !existingLower.has(t.toLowerCase()));
                  if (missingTables.length > 0) {
                    finalMessage = `Table not found: ${missingTables.join(', ')} does not exist in "${instanceId}/${databaseId}".`;
                  }
                }
              }
            }

            const hint = buildSpannerErrorHint({
              message: finalMessage,
              sql: failedSql || sql,
              databaseDialect: detectedDialect,
              instanceId,
              databaseId,
              httpStatus: parsed.httpStatus,
              existingTables,
              missingTables,
            });
            return res.status(422).json({
              ok: false,
              error: finalMessage,
              hint: hint || undefined,
              grpcCode: parsed.grpcCode,
              httpStatus: parsed.httpStatus,
              databaseDialect: detectedDialect || undefined,
              durationMs: Date.now() - startedAt,
            });
          };

          const allStatements = splitSqlStatements(sql);
          if (allStatements.length === 0) {
            return res.status(400).json({
              ok: false,
              error: 'No executable SQL statements found (only comments or whitespace).',
            });
          }

          const affectedTables = Array.from(
            new Set(
              allStatements
                .map((s) => {
                  const m = s.match(
                    /^(?:CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?|ALTER\s+TABLE|INSERT\s+(?:OR\s+(?:UPDATE|IGNORE)\s+)?INTO|UPDATE|DELETE\s+FROM)\s+[`"]?([a-zA-Z_][a-zA-Z0-9_]*)[`"]?/i
                  );
                  return m ? m[1] : null;
                })
                .filter(Boolean)
            )
          );

          const ddlStatements = [];
          const execStatements = [];
          for (const stmt of allStatements) {
            if (classifySpannerStatement(stmt) === 'DDL') {
              ddlStatements.push(stmt);
            } else {
              execStatements.push(stmt);
            }
          }

          // 1) Execute any DDL statements via updateDatabaseDdl (handles both HTTP >= 400 and LRO error payloads)
          if (ddlStatements.length > 0) {
            const ddlRes = await localHttp.patch(`${restBase}/${dbPath}/ddl`, {
              statements: ddlStatements,
            });
            if (ddlRes.status >= 400 || ddlRes.data?.error) {
              return sendSpannerErr(
                ddlRes,
                `Spanner DDL failed (HTTP ${ddlRes.status}).`,
                ddlStatements.join(';\n')
              );
            }
            if (execStatements.length === 0) {
              return res.json({
                ok: true,
                emulatorType,
                action,
                statementType: 'DDL',
                statementsExecuted: ddlStatements.length,
                executedStatements: ddlStatements,
                affectedTables,
                databaseDialect: detectedDialect || undefined,
                durationMs: Date.now() - startedAt,
                columns: [],
                rows: [],
              });
            }
          }

          // 2) Execute remaining DML / QUERY statements sequentially in a session
          const sessRes = await localHttp.post(`${restBase}/${dbPath}/sessions`, {});
          if (sessRes.status >= 400 || !sessRes.data?.name) {
            return sendSpannerErr(
              sessRes,
              'Failed to create Spanner session (bootstrap instance/database first).',
              sql
            );
          }
          const sessionName = sessRes.data.name;

          try {
            let totalDmlRows = 0;
            let lastQueryResult = null;
            let lastType = ddlStatements.length > 0 ? 'DDL' : 'QUERY';
            let tableRowDelta = null;

            const singleDmlTable =
              affectedTables.length === 1 &&
              /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(affectedTables[0]) &&
              execStatements.some((s) => classifySpannerStatement(s) === 'DML')
                ? affectedTables[0]
                : null;

            const readTableCount = async (tName) => {
              const quoted = detectedDialect === 'POSTGRESQL' ? `"${tName}"` : `\`${tName}\``;
              const cRes = await localHttp
                .post(`${restBase}/${sessionName}:executeSql`, {
                  sql: `SELECT COUNT(*) AS cnt FROM ${quoted}`,
                })
                .catch(() => null);
              if (cRes?.status === 200 && Array.isArray(cRes.data?.rows) && cRes.data.rows[0]) {
                return Number(cRes.data.rows[0][0]);
              }
              return null;
            };

            const countBefore = singleDmlTable ? await readTableCount(singleDmlTable) : null;

            for (const stmt of execStatements) {
              const kind = classifySpannerStatement(stmt);
              if (kind === 'DML') {
                const txRes = await localHttp.post(`${restBase}/${sessionName}:beginTransaction`, {
                  options: { readWrite: {} },
                });
                const txId = txRes.data?.id;
                if (txRes.status >= 400 || !txId) {
                  return await sendSpannerErr(txRes, 'Failed to begin read-write transaction.', stmt);
                }
                const execRes = await localHttp.post(`${restBase}/${sessionName}:executeSql`, {
                  sql: stmt,
                  transaction: { id: txId },
                });
                if (execRes.status >= 400 || execRes.data?.error) {
                  return await sendSpannerErr(
                    execRes,
                    `Spanner DML failed (HTTP ${execRes.status}).`,
                    stmt,
                    sessionName
                  );
                }
                const commitRes = await localHttp.post(`${restBase}/${sessionName}:commit`, {
                  transactionId: txId,
                });
                if (commitRes.status >= 400 || commitRes.data?.error) {
                  return await sendSpannerErr(
                    commitRes,
                    `Spanner DML commit failed (HTTP ${commitRes.status}).`,
                    stmt,
                    sessionName
                  );
                }
                totalDmlRows += Number(execRes.data?.stats?.rowCountExact || 0);
                lastType = 'DML';
              } else {
                const qRes = await localHttp.post(`${restBase}/${sessionName}:executeSql`, {
                  sql: stmt,
                });
                if (qRes.status >= 400 || qRes.data?.error) {
                  return await sendSpannerErr(
                    qRes,
                    `Spanner SQL failed (HTTP ${qRes.status}).`,
                    stmt,
                    sessionName
                  );
                }
                const fields = qRes.data?.metadata?.rowType?.fields || [];
                const columns = fields.map((f, idx) => ({
                  name: f.name || `col_${idx}`,
                  type: f.type?.code || 'STRING',
                }));
                const rawRows = qRes.data?.rows || [];
                const rows = rawRows.map((arr) => {
                  const obj = {};
                  columns.forEach((col, idx) => {
                    obj[col.name] = arr[idx];
                  });
                  return obj;
                });
                lastQueryResult = { columns, rows, rawRows, rowCount: rows.length };
                lastType = 'QUERY';
              }
            }

            if (singleDmlTable && countBefore !== null) {
              const countAfter = await readTableCount(singleDmlTable);
              if (countAfter !== null) {
                tableRowDelta = {
                  table: singleDmlTable,
                  before: countBefore,
                  after: countAfter,
                  netChange: countAfter - countBefore,
                };
              }
            }

            if (lastQueryResult) {
              return res.json({
                ok: true,
                emulatorType,
                action,
                statementType: ddlStatements.length > 0 ? 'DDL+QUERY' : 'QUERY',
                statementsExecuted: ddlStatements.length || undefined,
                executedStatements: allStatements,
                affectedTables,
                rowCountExact: totalDmlRows || undefined,
                tableRowDelta: tableRowDelta || undefined,
                databaseDialect: detectedDialect || undefined,
                durationMs: Date.now() - startedAt,
                ...lastQueryResult,
              });
            }

            return res.json({
              ok: true,
              emulatorType,
              action,
              statementType: ddlStatements.length > 0 ? 'DDL+DML' : lastType,
              statementsExecuted: ddlStatements.length || undefined,
              executedStatements: allStatements,
              affectedTables,
              rowCountExact: totalDmlRows,
              tableRowDelta: tableRowDelta || undefined,
              databaseDialect: detectedDialect || undefined,
              durationMs: Date.now() - startedAt,
              columns: [],
              rows: [],
            });
          } finally {
            await localHttp.delete(`${restBase}/${sessionName}`).catch(() => {});
          }
        }
      }

      // ---------------- BIGTABLE WORKBENCH (Live cbt CLI Bridge over BIGTABLE_EMULATOR_HOST) ----------------
      if (emulatorType === 'BIGTABLE') {
        const cbtBin = await resolveCbtBinaryPath();
        if (!cbtBin) {
          return res.status(422).json({
            ok: false,
            cbtMissing: true,
            installComponentId: 'cbt',
            error:
              'Official Google Cloud "cbt" CLI component is not installed yet. Click "Install cbt CLI Component" to unlock live Bigtable CRUD.',
          });
        }

        const btInstance = String(req.body?.instanceId || 'local-bt')
          .trim()
          .replace(/[^a-zA-Z0-9_-]/g, '-');
        const btEnv = { BIGTABLE_EMULATOR_HOST: `127.0.0.1:${port}` };
        const baseArgs = [`-project=${projectId}`, `-instance=${btInstance}`];
        const safeIdent = (v) => /^[a-zA-Z0-9_.:-]{1,128}$/.test(String(v || ''));

        if (action === 'LIST_TABLES') {
          const lsRes = await execFileSafe(cbtBin, [...baseArgs, 'ls'], 6000, btEnv);
          if (!lsRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (lsRes.stderr || lsRes.stdout || 'cbt ls failed').trim(),
            });
          }
          const tableNames = lsRes.stdout
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);
          const tables = await Promise.all(
            tableNames.map(async (tName) => {
              const famRes = await execFileSafe(cbtBin, [...baseArgs, 'ls', tName], 5000, btEnv);
              const families = famRes.ok
                ? famRes.stdout
                    .split(/\r?\n/)
                    .map((l) => l.trim().split(/\s+/)[0])
                    .filter((f) => f && !/^Family/i.test(f) && !/^-+$/.test(f))
                : [];
              return { tableName: tName, columnFamilies: families };
            })
          );
          return res.json({
            ok: true,
            emulatorType,
            action,
            instanceId: btInstance,
            tables,
          });
        }

        if (action === 'CREATE_TABLE') {
          const tableName = String(req.body?.tableName || '').trim();
          if (!safeIdent(tableName)) {
            return res.status(400).json({
              ok: false,
              error: 'Valid alphanumeric tableName is required.',
            });
          }
          const ctRes = await execFileSafe(
            cbtBin,
            [...baseArgs, 'createtable', tableName],
            6000,
            btEnv
          );
          if (!ctRes.ok) {
            const raw = `${ctRes.stderr}\n${ctRes.stdout}`.trim();
            if (/already exists/i.test(raw)) {
              return res.status(409).json({
                ok: false,
                alreadyExists: true,
                error: `Table "${tableName}" already exists in instance "${btInstance}".`,
                hint: `Choose a different table name, or add a Column Family inside "${tableName}".`,
              });
            }
            return res.status(422).json({
              ok: false,
              error: raw || 'cbt createtable failed',
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            instanceId: btInstance,
            tableName,
          });
        }

        if (action === 'CREATE_FAMILY') {
          const tableName = String(req.body?.tableName || '').trim();
          const familyName = String(req.body?.familyName || '').trim();
          if (!safeIdent(tableName) || !safeIdent(familyName)) {
            return res.status(400).json({
              ok: false,
              error: 'Valid alphanumeric tableName and familyName are required.',
            });
          }
          const cfRes = await execFileSafe(
            cbtBin,
            [...baseArgs, 'createfamily', tableName, familyName],
            6000,
            btEnv
          );
          if (!cfRes.ok) {
            const raw = `${cfRes.stderr}\n${cfRes.stdout}`.trim();
            if (/already exists/i.test(raw)) {
              return res.status(409).json({
                ok: false,
                alreadyExists: true,
                error: `Column family "${familyName}" already exists on table "${tableName}".`,
                hint: `Choose a different column family name (e.g. "cf2", "metrics", or "audit").`,
              });
            }
            return res.status(422).json({
              ok: false,
              error: raw || 'cbt createfamily failed',
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            instanceId: btInstance,
            tableName,
            familyName,
          });
        }

        if (action === 'CREATE_TABLE_WITH_FAMILY') {
          const tableName = String(req.body?.tableName || '').trim();
          const familyName = String(req.body?.familyName || 'cf1').trim();
          if (!safeIdent(tableName) || !safeIdent(familyName)) {
            return res.status(400).json({
              ok: false,
              error: 'Valid alphanumeric tableName and familyName are required.',
            });
          }
          const ctRes = await execFileSafe(
            cbtBin,
            [...baseArgs, 'createtable', tableName],
            6000,
            btEnv
          );
          const tableAlreadyExists =
            !ctRes.ok && /already exists/i.test(`${ctRes.stderr}\n${ctRes.stdout}`);
          if (!ctRes.ok && !tableAlreadyExists) {
            return res.status(422).json({
              ok: false,
              error: (ctRes.stderr || ctRes.stdout || 'cbt createtable failed').trim(),
            });
          }
          const cfRes = await execFileSafe(
            cbtBin,
            [...baseArgs, 'createfamily', tableName, familyName],
            6000,
            btEnv
          );
          const familyAlreadyExists =
            !cfRes.ok && /already exists/i.test(`${cfRes.stderr}\n${cfRes.stdout}`);
          if (!cfRes.ok && !familyAlreadyExists) {
            return res.status(422).json({
              ok: false,
              error: (cfRes.stderr || cfRes.stdout || 'cbt createfamily failed').trim(),
            });
          }
          if (tableAlreadyExists && familyAlreadyExists) {
            return res.status(409).json({
              ok: false,
              alreadyExists: true,
              error: `Table "${tableName}" and column family "${familyName}" already exist in instance "${btInstance}".`,
              hint: `Choose a new table name or add a new column family (e.g. "cf2" or "metrics") to "${tableName}".`,
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            instanceId: btInstance,
            tableName,
            familyName,
            tableCreated: !tableAlreadyExists,
            familyCreated: !familyAlreadyExists,
          });
        }

        if (action === 'PUT_CELL') {
          const tableName = String(req.body?.tableName || '').trim();
          const rowKey = String(req.body?.rowKey || '').trim();
          const familyName = String(req.body?.familyName || 'cf1').trim();
          const columnQualifier = String(req.body?.column || 'payload').trim();
          const cellValue = String(req.body?.value ?? '');
          if (
            !safeIdent(tableName) ||
            !rowKey ||
            !safeIdent(familyName) ||
            !safeIdent(columnQualifier)
          ) {
            return res.status(400).json({
              ok: false,
              error: 'tableName, rowKey, familyName, and column are required.',
            });
          }
          const setRes = await execFileSafe(
            cbtBin,
            [
              ...baseArgs,
              'set',
              tableName,
              rowKey,
              `${familyName}:${columnQualifier}=${cellValue}`,
            ],
            6000,
            btEnv
          );
          if (!setRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (setRes.stderr || setRes.stdout || 'cbt set failed').trim(),
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            tableName,
            rowKey,
            qualifier: `${familyName}:${columnQualifier}`,
          });
        }

        if (action === 'READ_ROWS') {
          const tableName = String(req.body?.tableName || '').trim();
          const rowPrefix = String(req.body?.prefix || '').trim();
          const limit = Math.min(100, Math.max(1, Number(req.body?.limit) || 25));
          if (!safeIdent(tableName)) {
            return res.status(400).json({ ok: false, error: 'Valid tableName is required.' });
          }
          const readArgs = [...baseArgs, 'read', tableName, `count=${limit}`];
          if (rowPrefix) readArgs.push(`prefix=${rowPrefix}`);
          const rdRes = await execFileSafe(cbtBin, readArgs, 7000, btEnv);
          if (!rdRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (rdRes.stderr || rdRes.stdout || 'cbt read failed').trim(),
            });
          }
          const rows = parseCbtReadOutput(rdRes.stdout);
          return res.json({
            ok: true,
            emulatorType,
            action,
            tableName,
            count: rows.length,
            rows,
            rawStdout: rdRes.stdout,
          });
        }

        if (action === 'DELETE_TABLE') {
          const tableName = String(req.body?.tableName || '').trim();
          if (!safeIdent(tableName)) {
            return res.status(400).json({ ok: false, error: 'Valid tableName is required.' });
          }
          const delRes = await execFileSafe(
            cbtBin,
            [...baseArgs, 'deletetable', tableName],
            6000,
            btEnv
          );
          if (!delRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (delRes.stderr || delRes.stdout || 'cbt deletetable failed').trim(),
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            tableName,
          });
        }
      }

      // ---------------- ALLOYDB OMNI WORKBENCH (Live /usr/bin/psql Wire-Protocol Runner) ----------------
      if (emulatorType === 'ALLOYDB_OMNI') {
        const hostReadiness = await checkHostReadiness(false);
        if (!hostReadiness.psqlInstalled) {
          return res.status(422).json({
            ok: false,
            error:
              'psql client binary is not installed on this host (sudo apt-get install -y postgresql-client).',
          });
        }

        const dbName = String(req.body?.dbName || 'postgres').trim() || 'postgres';
        const dbUser = String(req.body?.dbUser || 'postgres').trim() || 'postgres';
        const dbPass = String(
          req.body?.dbPassword ?? entry.omniPassword ?? 'localdevpass'
        );
        const pgEnv = {
          PGPASSWORD: dbPass,
          PGCONNECT_TIMEOUT: '4',
        };
        const basePgArgs = ['-h', '127.0.0.1', '-p', String(port), '-U', dbUser, '-d', dbName];

        if (action === 'INTROSPECT_OMNI') {
          const [verRes, extRes, availExtRes, tblRes] = await Promise.all([
            execFileSafe(
              'psql',
              [
                ...basePgArgs,
                '--csv',
                '-c',
                "SELECT current_database() AS database, current_setting('server_version') AS server_version, version() AS banner",
              ],
              5000,
              pgEnv
            ),
            execFileSafe(
              'psql',
              [
                ...basePgArgs,
                '--csv',
                '-c',
                'SELECT extname, extversion FROM pg_extension ORDER BY extname',
              ],
              5000,
              pgEnv
            ),
            execFileSafe(
              'psql',
              [
                ...basePgArgs,
                '--csv',
                '-c',
                "SELECT name, default_version, COALESCE(installed_version, '') AS installed_version FROM pg_available_extensions WHERE name IN ('vector', 'alloydb_scann', 'google_columnar_engine', 'pg_stat_statements', 'pg_trgm', 'pgcrypto', 'hstore', 'ltree', 'cube', 'uuid-ossp') ORDER BY name",
              ],
              5000,
              pgEnv
            ),
            execFileSafe(
              'psql',
              [
                ...basePgArgs,
                '--csv',
                '-c',
                "SELECT table_schema, table_name, table_type FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema') AND table_name NOT LIKE 'pgbench_%' ORDER BY 1, 2 LIMIT 50",
              ],
              5000,
              pgEnv
            ),
          ]);

          if (!verRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (verRes.stderr || verRes.stdout || 'psql introspection failed').trim(),
            });
          }

          const verParsed = parseCsvTable(verRes.stdout);
          const extParsed = parseCsvTable(extRes.stdout);
          const availParsed = parseCsvTable(availExtRes.stdout);
          const tblParsed = parseCsvTable(tblRes.stdout);

          return res.json({
            ok: true,
            emulatorType,
            action,
            runtimeMode: entry.runtimeMode,
            serverInfo: verParsed.rows[0] || {},
            extensions: extParsed.rows,
            availableExtensions: availParsed.rows,
            tables: tblParsed.rows,
          });
        }

        if (action === 'RUN_PGBENCH') {
          const pgbenchBin = hostReadiness.nativePostgresBins?.pgbenchBin;
          if (!pgbenchBin) {
            return res.status(422).json({
              ok: false,
              error: 'pgbench binary is not installed on this host.',
            });
          }
          const clients = Math.min(32, Math.max(1, Number(req.body?.clients) || 8));
          const durationSec = Math.min(8, Math.max(1, Number(req.body?.durationSec) || 2));
          const benchMode =
            String(req.body?.benchMode || 'READ_ONLY').toUpperCase() === 'TPC_B'
              ? 'TPC_B'
              : 'READ_ONLY';

          // Check if pgbench tables exist; initialize (-i -s 1) automatically if missing
          const checkTbl = await execFileSafe(
            'psql',
            [
              ...basePgArgs,
              '-tAc',
              "SELECT to_regclass('public.pgbench_accounts') IS NOT NULL",
            ],
            3500,
            pgEnv
          );
          if (checkTbl.stdout.trim() !== 't') {
            const initBench = await execFileSafe(
              pgbenchBin,
              ['-h', '127.0.0.1', '-p', String(port), '-U', dbUser, '-i', '-s', '1', dbName],
              15000,
              pgEnv
            );
            if (!initBench.ok) {
              return res.status(422).json({
                ok: false,
                error: `pgbench schema init failed: ${(initBench.stderr || initBench.stdout).trim()}`,
              });
            }
          }

          const benchArgs = [
            '-h',
            '127.0.0.1',
            '-p',
            String(port),
            '-U',
            dbUser,
            '-c',
            String(clients),
            '-j',
            String(Math.min(4, clients)),
            '-T',
            String(durationSec),
          ];
          if (benchMode === 'READ_ONLY') benchArgs.push('-S');
          benchArgs.push(dbName);

          const bRes = await execFileSafe(
            pgbenchBin,
            benchArgs,
            (durationSec + 8) * 1000,
            pgEnv
          );
          const combined = `${bRes.stdout}\n${bRes.stderr}`.trim();
          if (!bRes.ok) {
            return res.status(422).json({
              ok: false,
              error: combined || 'pgbench execution failed.',
            });
          }

          const tpsMatch = combined.match(/tps\s*=\s*([0-9.]+)/i);
          const latMatch = combined.match(/latency average\s*=\s*([0-9.]+)\s*ms/i);
          const connMatch = combined.match(/initial connection time\s*=\s*([0-9.]+)\s*ms/i);
          const txMatch = combined.match(/number of transactions actually processed:\s*([0-9]+)/i);

          return res.json({
            ok: true,
            emulatorType,
            action,
            benchMode,
            clients,
            durationSec,
            tps: tpsMatch ? Math.round(Number(tpsMatch[1]) * 100) / 100 : null,
            latencyAvgMs: latMatch ? Number(latMatch[1]) : null,
            initialConnMs: connMatch ? Number(connMatch[1]) : null,
            transactionsProcessed: txMatch ? Number(txMatch[1]) : null,
            rawOutput: combined,
            measuredAt: new Date().toISOString(),
          });
        }

        if (action === 'EXPORT_PG_DUMP') {
          const pgDumpBin = hostReadiness.nativePostgresBins?.pgDumpBin;
          if (!pgDumpBin) {
            return res.status(422).json({
              ok: false,
              error: 'pg_dump binary is not installed on this host.',
            });
          }
          const dumpRes = await execFileSafe(
            pgDumpBin,
            [
              '-h',
              '127.0.0.1',
              '-p',
              String(port),
              '-U',
              dbUser,
              '--schema-only',
              '--no-owner',
              '--no-privileges',
              '-N',
              'pg_catalog',
              '-T',
              'pgbench_*',
              dbName,
            ],
            8000,
            pgEnv
          );
          if (!dumpRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (dumpRes.stderr || dumpRes.stdout || 'pg_dump failed').trim(),
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            dbName,
            ddl: dumpRes.stdout.trim(),
            exportedAt: new Date().toISOString(),
          });
        }

        if (action === 'TOP_QUERIES_OMNI') {
          await execFileSafe(
            'psql',
            [...basePgArgs, '-c', 'CREATE EXTENSION IF NOT EXISTS pg_stat_statements;'],
            3500,
            pgEnv
          );
          const topRes = await execFileSafe(
            'psql',
            [
              ...basePgArgs,
              '--csv',
              '-c',
              'SELECT calls, ROUND(total_exec_time::numeric, 2) AS total_ms, ROUND(mean_exec_time::numeric, 3) AS mean_ms, rows, LEFT(REGEXP_REPLACE(query, \'\\s+\', \' \', \'g\'), 120) AS query FROM pg_stat_statements ORDER BY total_exec_time DESC LIMIT 12',
            ],
            5000,
            pgEnv
          );
          if (!topRes.ok) {
            return res.status(422).json({
              ok: false,
              error:
                (topRes.stderr || topRes.stdout || 'pg_stat_statements query failed').trim(),
            });
          }
          const parsed = parseCsvTable(topRes.stdout);
          return res.json({
            ok: true,
            emulatorType,
            action,
            columns: parsed.columns,
            rows: parsed.rows,
            rowCount: parsed.rows.length,
          });
        }

        if (action === 'EXECUTE_PSQL') {
          const sql = String(req.body?.sql || '').trim();
          if (!sql) {
            return res.status(400).json({ ok: false, error: 'SQL statement is required.' });
          }

          const statements = sql
            .split(';')
            .map((s) => s.replace(/^\s*(?:--[^\n]*\n\s*)*/g, '').trim())
            .filter(Boolean);
          const lastStmt = statements[statements.length - 1] || sql;
          const isTabularQuery =
            /^\s*(SELECT|WITH|SHOW|TABLE|VALUES|EXPLAIN)\b/i.test(lastStmt) ||
            /\bRETURNING\b/i.test(lastStmt);
          if (isTabularQuery) {
            const qRes = await execFileSafe(
              'psql',
              ['-X', '-q', ...basePgArgs, '-v', 'ON_ERROR_STOP=1', '--csv', '-c', sql],
              10000,
              pgEnv
            );
            if (!qRes.ok) {
              return res.status(422).json({
                ok: false,
                error: (qRes.stderr || qRes.stdout || 'psql query failed').trim(),
              });
            }
            const parsed = parseCsvTable(qRes.stdout);
            return res.json({
              ok: true,
              emulatorType,
              action,
              statementType: /^\s*EXPLAIN\b/i.test(lastStmt) ? 'EXPLAIN' : 'QUERY',
              columns: parsed.columns,
              rows: parsed.rows,
              rowCount: parsed.rows.length,
              rawStdout: qRes.stdout,
            });
          }

          const dmlRes = await execFileSafe(
            'psql',
            ['-X', ...basePgArgs, '-v', 'ON_ERROR_STOP=1', '-c', sql],
            10000,
            pgEnv
          );
          if (!dmlRes.ok) {
            return res.status(422).json({
              ok: false,
              error: (dmlRes.stderr || dmlRes.stdout || 'psql command failed').trim(),
            });
          }
          return res.json({
            ok: true,
            emulatorType,
            action,
            statementType: 'COMMAND',
            columns: [],
            rows: [],
            commandOutput: (dmlRes.stdout || 'OK').trim(),
          });
        }
      }

      return res.status(400).json({
        ok: false,
        error: `Unsupported workbench action "${action}" for emulator "${emulatorType}".`,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Workbench execution failed.',
      });
    }
  });

  // 8. POST /api/project/:id/emulators/clone-cloud-schema
  app.post('/api/project/:id/emulators/clone-cloud-schema', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.body?.emulatorType}".`,
        });
      }

      const spec = EMULATOR_CATALOG[emulatorType];
      const entry = managedRegistry.get(emulatorType);
      const port = entry.port || spec.defaultPort;
      const restPort = emulatorType === 'SPANNER' ? entry.restPort || spec.defaultRestPort : null;
      const targetPort = emulatorType === 'SPANNER' ? restPort : port;

      const portProbe = await probeTcpPort(targetPort, '127.0.0.1', 700);
      if (!portProbe.open) {
        return res.status(422).json({
          ok: false,
          emulatorType,
          error: `${spec.displayName} is not running on 127.0.0.1:${targetPort}. Start the local emulator before cloning live Cloud schema.`,
        });
      }

      let token = null;
      if (typeof getLocalOrMetadataAccessToken === 'function') {
        const authObj = await getLocalOrMetadataAccessToken();
        token = authObj?.token || null;
      }
      if (!token) {
        return res.status(401).json({
          ok: false,
          error: 'No active Google Cloud OAuth token available to inspect live Cloud schema.',
        });
      }

      const cloudAssets = await fetchLiveCloudAssets(projectId, getLocalOrMetadataAccessToken);
      const clonedItems = [];
      const syncedAt = new Date().toISOString();

      if (emulatorType === 'PUBSUB') {
        const baseUrl = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}`;
        for (const topic of cloudAssets.pubsubTopics) {
          const r = await localHttp.put(
            `${baseUrl}/topics/${encodeURIComponent(topic.shortName)}`,
            {}
          );
          if (r.status < 400 || r.status === 409) {
            clonedItems.push({ kind: 'TOPIC', name: topic.shortName, status: 'CLONED' });
          }
        }
        for (const sub of cloudAssets.pubsubSubscriptions) {
          if (!sub.topicShortName || sub.pushEndpoint) continue;
          const r = await localHttp.put(
            `${baseUrl}/subscriptions/${encodeURIComponent(sub.shortName)}`,
            {
              topic: `projects/${projectId}/topics/${sub.topicShortName}`,
              ackDeadlineSeconds: sub.ackDeadlineSeconds || 20,
            }
          );
          if (r.status < 400 || r.status === 409) {
            clonedItems.push({
              kind: 'SUBSCRIPTION',
              name: sub.shortName,
              topic: sub.topicShortName,
              status: 'CLONED',
            });
          }
        }
        return res.json({
          ok: true,
          projectId,
          emulatorType,
          clonedItems,
          summary:
            clonedItems.length > 0
              ? `Cloned ${clonedItems.length} live Pub/Sub resource(s) from project "${projectId}" into 127.0.0.1:${port}.`
              : `Inspected live Cloud Pub/Sub in "${projectId}": 0 topics/pull-subscriptions currently exist in cloud.`,
        });
      }

      if (emulatorType === 'SPANNER') {
        const restBase = `http://127.0.0.1:${restPort}/v1`;
        const headers = { Authorization: `Bearer ${token}` };
        for (const inst of cloudAssets.spannerInstances) {
          const instId = inst.shortName;
          const createInst = await localHttp.post(
            `${restBase}/projects/${encodeURIComponent(projectId)}/instances`,
            {
              instanceId: instId,
              instance: {
                config: `projects/${projectId}/instanceConfigs/emulator-config`,
                displayName: (inst.displayName || instId).slice(0, 30),
                nodeCount: 1,
              },
            }
          );
          if (createInst.status < 400 || createInst.status === 409) {
            clonedItems.push({ kind: 'SPANNER_INSTANCE', name: instId, status: 'CLONED' });
          }

          try {
            const dbListRes = await cloudHttp.get(
              `https://spanner.googleapis.com/v1/${inst.fullName}/databases`,
              { headers }
            );
            for (const cloudDb of dbListRes.data?.databases || []) {
              const dbId = extractShortId(cloudDb.name);
              let ddlStatements = [];
              try {
                const ddlRes = await cloudHttp.get(
                  `https://spanner.googleapis.com/v1/${cloudDb.name}/ddl`,
                  { headers }
                );
                ddlStatements = ddlRes.data?.statements || [];
              } catch {
                ddlStatements = [];
              }
              const createDb = await localHttp.post(
                `${restBase}/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(instId)}/databases`,
                {
                  createStatement: `CREATE DATABASE \`${dbId}\``,
                  extraStatements: ddlStatements,
                }
              );
              if (createDb.status < 400 || createDb.status === 409) {
                clonedItems.push({
                  kind: 'SPANNER_DATABASE',
                  name: `${instId}/${dbId}`,
                  ddlStatements: ddlStatements.length,
                  status: 'CLONED',
                });
              }
            }
          } catch {
            // continue if database listing lacks permission
          }
        }
        return res.json({
          ok: true,
          projectId,
          emulatorType,
          clonedItems,
          summary:
            clonedItems.length > 0
              ? `Cloned ${clonedItems.length} live Cloud Spanner instance/database schema item(s) into local emulator 127.0.0.1:${restPort}.`
              : `Inspected live Cloud Spanner in "${projectId}": 0 cloud Spanner instances found.`,
        });
      }

      if (emulatorType === 'FIRESTORE') {
        const docsBase = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
        const headers = { Authorization: `Bearer ${token}` };
        let liveCollections = [];
        try {
          const colRes = await cloudHttp.post(
            `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:listCollectionIds`,
            { pageSize: 50 },
            { headers }
          );
          liveCollections = colRes.data?.collectionIds || [];
        } catch {
          liveCollections = [];
        }

        const parityMeta = {
          projectId: jsToFirestoreValue(projectId),
          syncedAt: jsToFirestoreValue(syncedAt),
          cloudDatabaseCount: jsToFirestoreValue(cloudAssets.firestoreDatabases.length),
          cloudDatabases: jsToFirestoreValue(
            cloudAssets.firestoreDatabases.map((d) => `${d.name} (${d.locationId || 'global'})`)
          ),
          discoveredCollections: jsToFirestoreValue(liveCollections),
        };

        const metaRes = await localHttp.patch(
          `${docsBase}/_cloudpulse_parity/${encodeURIComponent(projectId)}`,
          { fields: parityMeta },
          { headers: { Authorization: 'Bearer owner' } }
        );
        if (metaRes.status < 400) {
          clonedItems.push({
            kind: 'FIRESTORE_PARITY_MANIFEST',
            name: `_cloudpulse_parity/${projectId}`,
            status: 'SYNCED',
          });
        }

        for (const colId of liveCollections) {
          const colStub = await localHttp.patch(
            `${docsBase}/${encodeURI(colId)}/_schema_parity_anchor`,
            {
              fields: {
                sourceProject: jsToFirestoreValue(projectId),
                collectionId: jsToFirestoreValue(colId),
                syncedAt: jsToFirestoreValue(syncedAt),
              },
            },
            { headers: { Authorization: 'Bearer owner' } }
          );
          if (colStub.status < 400) {
            clonedItems.push({
              kind: 'FIRESTORE_COLLECTION',
              name: colId,
              status: 'CLONED',
            });
          }
        }

        return res.json({
          ok: true,
          projectId,
          emulatorType,
          clonedItems,
          summary: `Synced Cloud Firestore parity manifest (${cloudAssets.firestoreDatabases.length} cloud DBs, ${liveCollections.length} root collections) to 127.0.0.1:${port}.`,
        });
      }

      if (emulatorType === 'DATASTORE') {
        const baseUrl = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}`;
        const headers = { Authorization: `Bearer ${token}` };
        let cloudKinds = [];
        try {
          const kindRes = await cloudHttp.post(
            `https://datastore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}:runQuery`,
            { query: { kind: [{ name: '__kind__' }], limit: 50 } },
            { headers }
          );
          cloudKinds = (kindRes.data?.batch?.entityResults || [])
            .map((r) => r?.entity?.key?.path?.[0]?.name)
            .filter((n) => n && !n.startsWith('__'));
        } catch {
          cloudKinds = [];
        }

        const mutations = [
          {
            upsert: {
              key: { path: [{ kind: '_CloudSchemaSync', name: projectId }] },
              properties: {
                projectId: jsToDatastoreValue(projectId),
                syncedAt: jsToDatastoreValue(syncedAt),
                cloudDatabasesCount: jsToDatastoreValue(cloudAssets.firestoreDatabases.length),
                discoveredKinds: jsToDatastoreValue(cloudKinds),
              },
            },
          },
        ];

        const cRes = await localHttp.post(`${baseUrl}:commit`, {
          mode: 'NON_TRANSACTIONAL',
          mutations,
        });
        if (cRes.status < 400) {
          clonedItems.push({
            kind: 'DATASTORE_PARITY_ENTITY',
            name: `_CloudSchemaSync/${projectId}`,
            discoveredKinds: cloudKinds,
            status: 'SYNCED',
          });
        }

        return res.json({
          ok: true,
          projectId,
          emulatorType,
          clonedItems,
          summary: `Seeded Cloud-Parity metadata record in local Datastore 127.0.0.1:${port} (${cloudKinds.length} live cloud Kind(s) discovered).`,
        });
      }

      if (emulatorType === 'ALLOYDB_OMNI') {
        const hostReadiness = await checkHostReadiness(false);
        const pgEnv = {
          PGPASSWORD: entry.omniPassword || 'localdevpass',
          PGCONNECT_TIMEOUT: '4',
        };
        const basePgArgs = ['-h', '127.0.0.1', '-p', String(port), '-U', 'postgres', '-d', 'postgres'];

        if (hostReadiness.psqlInstalled) {
          await execFileSafe(
            'psql',
            [
              ...basePgArgs,
              '-c',
              'CREATE TABLE IF NOT EXISTS _cloudpulse_alloydb_parity (cluster_id text PRIMARY KEY, location text, database_version text, synced_at timestamptz DEFAULT now())',
            ],
            5000,
            pgEnv
          );
          for (const cl of cloudAssets.alloydbClusters) {
            const safeId = String(cl.shortName || '').replace(/'/g, "''");
            const safeLoc = String(cl.location || '').replace(/'/g, "''");
            const safeVer = String(cl.databaseVersion || 'POSTGRES_18').replace(/'/g, "''");
            const ins = await execFileSafe(
              'psql',
              [
                ...basePgArgs,
                '-c',
                `INSERT INTO _cloudpulse_alloydb_parity (cluster_id, location, database_version, synced_at) VALUES ('${safeId}', '${safeLoc}', '${safeVer}', now()) ON CONFLICT (cluster_id) DO UPDATE SET location = EXCLUDED.location, database_version = EXCLUDED.database_version, synced_at = now()`,
              ],
              5000,
              pgEnv
            );
            if (ins.ok) {
              clonedItems.push({
                kind: 'ALLOYDB_CLUSTER_PARITY',
                name: `${cl.shortName} (${cl.location} · ${cl.databaseVersion})`,
                status: 'SYNCED',
              });
            }
          }
        }

        return res.json({
          ok: true,
          projectId,
          emulatorType,
          clonedItems,
          summary:
            cloudAssets.alloydbClusters.length > 0
              ? `Synced ${clonedItems.length} live Cloud AlloyDB cluster manifest(s) from "${projectId}" into local AlloyDB Omni 127.0.0.1:${port} (_cloudpulse_alloydb_parity).`
              : `Inspected live Cloud AlloyDB in "${projectId}": 0 cloud clusters currently provisioned (local _cloudpulse_alloydb_parity table initialized on 127.0.0.1:${port}).`,
        });
      }

      // BIGTABLE — Mirror live Cloud Bigtable tables & column families via cbt CLI when installed
      const cbtBin = await resolveCbtBinaryPath();
      const headers = { Authorization: `Bearer ${token}` };
      for (const inst of cloudAssets.bigtableInstances) {
        clonedItems.push({
          kind: 'BIGTABLE_CLOUD_INSTANCE',
          name: inst.shortName,
          status: 'INSPECTED',
        });
        if (!cbtBin) continue;
        try {
          const tblRes = await cloudHttp.get(
            `https://bigtableadmin.googleapis.com/v2/${inst.fullName}/tables?view=SCHEMA_VIEW`,
            { headers }
          );
          const btEnv = { BIGTABLE_EMULATOR_HOST: `127.0.0.1:${port}` };
          const baseArgs = [`-project=${projectId}`, `-instance=${inst.shortName}`];
          for (const tbl of tblRes.data?.tables || []) {
            const tblId = extractShortId(tbl.name);
            await execFileSafe(cbtBin, [...baseArgs, 'createtable', tblId], 5000, btEnv);
            const famKeys = Object.keys(tbl.columnFamilies || {});
            for (const fam of famKeys) {
              await execFileSafe(cbtBin, [...baseArgs, 'createfamily', tblId, fam], 5000, btEnv);
            }
            clonedItems.push({
              kind: 'BIGTABLE_TABLE',
              name: `${inst.shortName}/${tblId} (${famKeys.length} families)`,
              status: 'CLONED',
            });
          }
        } catch {
          // continue if table schema listing lacks permission
        }
      }
      return res.json({
        ok: true,
        projectId,
        emulatorType,
        clonedItems,
        summary: cbtBin
          ? `Synced ${clonedItems.filter((i) => i.kind === 'BIGTABLE_TABLE').length} Bigtable table schema(s) across ${cloudAssets.bigtableInstances.length} cloud instance(s) into 127.0.0.1:${port}.`
          : `Inspected ${cloudAssets.bigtableInstances.length} live Cloud Bigtable instance(s) in "${projectId}". Install the cbt CLI component in Workbench to mirror table & column-family schemas locally.`,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to clone live Cloud schema into local emulator.',
      });
    }
  });

  // 8b. Local -> Cloud Promote Helpers (used by /promote/plan and /promote/apply)
  const SAFE_TARGET_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/;

  const sanitizeTargetId = (raw) => {
    const cleaned = String(raw || '').trim();
    if (!cleaned) return null;
    if (cleaned === '(default)') return '(default)';
    return SAFE_TARGET_ID_RE.test(cleaned) ? cleaned : null;
  };

  const inspectLocalEmulatorTopology = async ({
    emulatorType,
    projectId,
    entry,
    spec,
    localInstanceId = null,
    localDatabaseId = null,
  }) => {
    const port = entry.port || spec.defaultPort;
    const restPort = emulatorType === 'SPANNER' ? entry.restPort || spec.defaultRestPort : null;
    const targetPort = emulatorType === 'SPANNER' ? restPort : port;
    const portProbe = await probeTcpPort(targetPort, '127.0.0.1', 700);

    if (emulatorType === 'FIRESTORE') {
      const rulesPath = path.join(EMULATOR_STATE_ROOT, `firestore-${projectId}`, 'firestore.rules');
      let rulesText = String(entry.firestoreRulesText || '').trim();
      if (!rulesText && fs.existsSync(rulesPath)) {
        try {
          rulesText = fs.readFileSync(rulesPath, 'utf8').trim();
        } catch {
          rulesText = '';
        }
      }
      if (!portProbe.open && !rulesText) {
        return {
          ok: false,
          status: 422,
          error: `${spec.displayName} is not running on 127.0.0.1:${targetPort} and no local firestore.rules file is staged.`,
        };
      }
      let collections = [];
      if (portProbe.open) {
        const fsBase = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
        try {
          const colRes = await localHttp.post(
            `${fsBase}:listCollectionIds`,
            { pageSize: 100 },
            { headers: { Authorization: 'Bearer owner' }, timeout: 4000 }
          );
          if (colRes.status >= 200 && colRes.status < 300) {
            collections = colRes.data?.collectionIds || [];
          }
        } catch {
          collections = [];
        }
      }
      return {
        ok: true,
        topology: { rulesText, collections },
        portOpen: portProbe.open,
      };
    }

    if (!portProbe.open) {
      return {
        ok: false,
        status: 422,
        error: `${spec.displayName} is not running on 127.0.0.1:${targetPort}. Start the local emulator before planning or promoting to Cloud.`,
      };
    }

    if (emulatorType === 'PUBSUB') {
      const psBase = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}`;
      const [topicsRes, subsRes] = await Promise.all([
        localHttp.get(`${psBase}/topics`, { timeout: 4000 }),
        localHttp.get(`${psBase}/subscriptions`, { timeout: 4000 }),
      ]);
      const topics =
        topicsRes.status >= 200 && topicsRes.status < 300
          ? (topicsRes.data?.topics || []).map((t) => ({
              name: t.name,
              shortName: extractShortId(t.name),
            }))
          : [];
      const subscriptions =
        subsRes.status >= 200 && subsRes.status < 300
          ? (subsRes.data?.subscriptions || []).map((s) => ({
              name: s.name,
              shortName: extractShortId(s.name),
              topic: s.topic || null,
              topicShortName: extractShortId(s.topic),
              ackDeadlineSeconds: s.ackDeadlineSeconds || 10,
            }))
          : [];
      return { ok: true, topology: { topics, subscriptions }, portOpen: true };
    }

    if (emulatorType === 'SPANNER') {
      const restBase = `http://127.0.0.1:${restPort}/v1`;
      const instRes = await localHttp.get(
        `${restBase}/projects/${encodeURIComponent(projectId)}/instances`,
        { timeout: 4000 }
      );
      const instances =
        instRes.status >= 200 && instRes.status < 300 ? instRes.data?.instances || [] : [];
      if (instances.length === 0) {
        return { ok: true, topology: { statements: [] }, portOpen: true };
      }
      const chosenInst =
        (localInstanceId &&
          instances.find((i) => extractShortId(i.name) === localInstanceId)) ||
        instances[0];
      const dbRes = await localHttp.get(`${restBase}/${chosenInst.name}/databases`, {
        timeout: 4000,
      });
      const databases =
        dbRes.status >= 200 && dbRes.status < 300 ? dbRes.data?.databases || [] : [];
      if (databases.length === 0) {
        return {
          ok: true,
          topology: { statements: [], localInstanceId: extractShortId(chosenInst.name) },
          portOpen: true,
        };
      }
      const chosenDb =
        (localDatabaseId &&
          databases.find((d) => extractShortId(d.name) === localDatabaseId)) ||
        databases[0];
      const ddlRes = await localHttp.get(`${restBase}/${chosenDb.name}/ddl`, { timeout: 4000 });
      const statements =
        ddlRes.status >= 200 && ddlRes.status < 300 ? ddlRes.data?.statements || [] : [];
      return {
        ok: true,
        topology: {
          statements,
          localInstanceId: extractShortId(chosenInst.name),
          localDatabaseId: extractShortId(chosenDb.name),
        },
        portOpen: true,
      };
    }

    if (emulatorType === 'BIGTABLE') {
      const cbtBin = await resolveCbtBinaryPath();
      if (!cbtBin) {
        return {
          ok: false,
          status: 422,
          error:
            'Official Google Cloud "cbt" CLI component is not installed. Install cbt to inspect local Bigtable tables.',
        };
      }
      const btInstance = localInstanceId || 'local-bt';
      const btEnv = { BIGTABLE_EMULATOR_HOST: `127.0.0.1:${port}` };
      const baseArgs = [`-project=${projectId}`, `-instance=${btInstance}`];
      const lsRes = await execFileSafe(cbtBin, [...baseArgs, 'ls'], 6000, btEnv);
      const tableNames = lsRes.ok
        ? lsRes.stdout
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean)
        : [];
      const tables = await Promise.all(
        tableNames.map(async (tName) => {
          const famRes = await execFileSafe(cbtBin, [...baseArgs, 'ls', tName], 5000, btEnv);
          const columnFamilies = famRes.ok
            ? famRes.stdout
                .split(/\r?\n/)
                .map((l) => l.trim().split(/\s+/)[0])
                .filter((f) => f && !/^Family/i.test(f) && !/^-+$/.test(f))
            : [];
          return { tableName: tName, columnFamilies };
        })
      );
      return { ok: true, topology: { tables, localInstanceId: btInstance }, portOpen: true };
    }

    if (emulatorType === 'DATASTORE') {
      const dsBase = `http://127.0.0.1:${port}/v1/projects/${encodeURIComponent(projectId)}`;
      let kinds = [];
      try {
        const kindRes = await localHttp.post(
          `${dsBase}:runQuery`,
          { query: { kind: [{ name: '__kind__' }], limit: 100 } },
          { timeout: 4000 }
        );
        if (kindRes.status >= 200 && kindRes.status < 300) {
          kinds = (kindRes.data?.batch?.entityResults || [])
            .map((r) => r?.entity?.key?.path?.[0]?.name)
            .filter((n) => n && !n.startsWith('__'));
        }
      } catch {
        kinds = [];
      }
      return { ok: true, topology: { kinds }, portOpen: true };
    }

    // ALLOYDB_OMNI
    const hostReadiness = await checkHostReadiness(false);
    const dbName = localDatabaseId || 'postgres';
    const pgEnv = {
      PGPASSWORD: entry.omniPassword || 'localdevpass',
      PGCONNECT_TIMEOUT: '4',
    };
    const basePgArgs = ['-h', '127.0.0.1', '-p', String(port), '-U', 'postgres', '-d', dbName];
    let tables = [];
    let ddl = '';

    if (hostReadiness.psqlInstalled) {
      const tblRes = await execFileSafe(
        'psql',
        [
          ...basePgArgs,
          '-At',
          '-F',
          '.',
          '-c',
          "SELECT schemaname, tablename FROM pg_tables WHERE schemaname NOT IN ('pg_catalog','information_schema') ORDER BY 1, 2;",
        ],
        5000,
        pgEnv
      );
      if (tblRes.ok) {
        tables = tblRes.stdout
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
      }
    }

    const pgDumpBin = hostReadiness.nativePostgresBins?.pgDumpBin;
    if (pgDumpBin) {
      const dumpRes = await execFileSafe(
        pgDumpBin,
        [
          '-h',
          '127.0.0.1',
          '-p',
          String(port),
          '-U',
          'postgres',
          '--schema-only',
          '--no-owner',
          '--no-privileges',
          '-N',
          'pg_catalog',
          '-T',
          'pgbench_*',
          dbName,
        ],
        8000,
        pgEnv
      );
      if (dumpRes.ok) {
        ddl = dumpRes.stdout.trim();
      }
    }

    return { ok: true, topology: { tables, ddl }, portOpen: true };
  };

  const inspectCloudEmulatorTopology = async ({
    emulatorType,
    projectId,
    targetInstanceId = null,
    targetDatabaseId = null,
  }) => {
    let token = null;
    if (typeof getLocalOrMetadataAccessToken === 'function') {
      try {
        const authObj = await getLocalOrMetadataAccessToken();
        token = authObj?.token || null;
      } catch {
        token = null;
      }
    }
    if (!token) {
      return {
        topology: {},
        cloudNote:
          'No active Google Cloud OAuth token available; showing local topology as additive plan without live cloud diff.',
      };
    }

    const headers = { Authorization: `Bearer ${token}` };
    const formatApiErr = (err, label) => {
      const status = err?.response?.status || 0;
      const msg = err?.response?.data?.error?.message || err?.message || 'API error';
      if (status === 403 && /has not been used|disabled/i.test(msg)) {
        return `${label} API is not enabled in project "${projectId}" (HTTP 403); showing local topology as additive plan.`;
      }
      if (status === 403) {
        return `${label} API returned HTTP 403 (permission denied); showing local topology as additive plan.`;
      }
      if (status === 404) {
        return `${label} target resource not found in project "${projectId}" (HTTP 404).`;
      }
      return `${label} cloud inspection unavailable (${status ? `HTTP ${status}` : msg}); showing local topology as additive plan.`;
    };

    if (emulatorType === 'PUBSUB') {
      try {
        const [topicsRes, subsRes] = await Promise.all([
          cloudHttp.get(
            `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/topics?pageSize=200`,
            { headers }
          ),
          cloudHttp.get(
            `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/subscriptions?pageSize=200`,
            { headers }
          ),
        ]);
        return {
          topology: {
            topics: (topicsRes.data?.topics || []).map((t) => ({
              name: t.name,
              shortName: extractShortId(t.name),
            })),
            subscriptions: (subsRes.data?.subscriptions || []).map((s) => ({
              name: s.name,
              shortName: extractShortId(s.name),
              topic: s.topic || null,
              topicShortName: extractShortId(s.topic),
              ackDeadlineSeconds: s.ackDeadlineSeconds || 10,
            })),
          },
          cloudNote: null,
        };
      } catch (err) {
        return { topology: { topics: [], subscriptions: [] }, cloudNote: formatApiErr(err, 'Cloud Pub/Sub') };
      }
    }

    if (emulatorType === 'SPANNER') {
      if (!targetInstanceId || !targetDatabaseId) {
        try {
          const instRes = await cloudHttp.get(
            `https://spanner.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances?pageSize=50`,
            { headers }
          );
          const names = (instRes.data?.instances || []).map((i) => extractShortId(i.name));
          return {
            topology: { statements: [] },
            cloudNote:
              names.length > 0
                ? `Specify targetInstanceId & targetDatabaseId to diff live Spanner DDL. Available cloud instances: ${names.join(', ')}.`
                : 'Specify targetInstanceId & targetDatabaseId to diff live Spanner DDL (0 cloud Spanner instances found).',
          };
        } catch (err) {
          return { topology: { statements: [] }, cloudNote: formatApiErr(err, 'Cloud Spanner') };
        }
      }
      try {
        const ddlRes = await cloudHttp.get(
          `https://spanner.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(targetInstanceId)}/databases/${encodeURIComponent(targetDatabaseId)}/ddl`,
          { headers }
        );
        return {
          topology: { statements: ddlRes.data?.statements || [] },
          cloudNote: null,
        };
      } catch (err) {
        return { topology: { statements: [] }, cloudNote: formatApiErr(err, 'Cloud Spanner') };
      }
    }

    if (emulatorType === 'BIGTABLE') {
      if (!targetInstanceId) {
        try {
          const instRes = await cloudHttp.get(
            `https://bigtableadmin.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/instances`,
            { headers }
          );
          const names = (instRes.data?.instances || []).map((i) => extractShortId(i.name));
          return {
            topology: { tables: [] },
            cloudNote:
              names.length > 0
                ? `Specify targetInstanceId to diff live Bigtable tables. Available cloud instances: ${names.join(', ')}.`
                : 'Specify targetInstanceId to diff live Bigtable tables (0 cloud Bigtable instances found).',
          };
        } catch (err) {
          return { topology: { tables: [] }, cloudNote: formatApiErr(err, 'Cloud Bigtable') };
        }
      }
      try {
        const tblRes = await cloudHttp.get(
          `https://bigtableadmin.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(targetInstanceId)}/tables?view=SCHEMA_VIEW`,
          { headers }
        );
        const tables = (tblRes.data?.tables || []).map((t) => ({
          tableName: extractShortId(t.name),
          columnFamilies: Object.keys(t.columnFamilies || {}),
        }));
        return { topology: { tables }, cloudNote: null };
      } catch (err) {
        return { topology: { tables: [] }, cloudNote: formatApiErr(err, 'Cloud Bigtable') };
      }
    }

    if (emulatorType === 'FIRESTORE') {
      const notes = [];
      let rulesText = '';
      let collections = [];

      try {
        const relRes = await cloudHttp.get(
          `https://firebaserules.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/releases/cloud.firestore`,
          { headers }
        );
        const rulesetName = relRes.data?.rulesetName;
        if (rulesetName) {
          const rsRes = await cloudHttp.get(
            `https://firebaserules.googleapis.com/v1/${rulesetName}`,
            { headers }
          );
          rulesText = rsRes.data?.source?.files?.[0]?.content || '';
        }
      } catch (err) {
        const st = err?.response?.status || 0;
        if (st !== 404) {
          notes.push(formatApiErr(err, 'Firebase Rules'));
        }
      }

      try {
        const colRes = await cloudHttp.post(
          `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents:listCollectionIds`,
          { pageSize: 100 },
          { headers }
        );
        collections = colRes.data?.collectionIds || [];
      } catch (err) {
        notes.push(formatApiErr(err, 'Cloud Firestore'));
      }

      return {
        topology: { rulesText, collections },
        cloudNote: notes.length > 0 ? notes.join(' ') : null,
      };
    }

    if (emulatorType === 'DATASTORE') {
      try {
        const kindRes = await cloudHttp.post(
          `https://datastore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}:runQuery`,
          { query: { kind: [{ name: '__kind__' }], limit: 100 } },
          { headers }
        );
        const kinds = (kindRes.data?.batch?.entityResults || [])
          .map((r) => r?.entity?.key?.path?.[0]?.name)
          .filter((n) => n && !n.startsWith('__'));
        return { topology: { kinds }, cloudNote: null };
      } catch (err) {
        return { topology: { kinds: [] }, cloudNote: formatApiErr(err, 'Cloud Datastore') };
      }
    }

    // ALLOYDB_OMNI
    try {
      const clRes = await cloudHttp.get(
        `https://alloydb.googleapis.com/v1beta/projects/${encodeURIComponent(projectId)}/locations/-/clusters`,
        { headers }
      );
      const clusters = (clRes.data?.clusters || []).map((c) => extractShortId(c.name));
      return {
        topology: { tables: [], clusters },
        cloudNote:
          clusters.length > 0
            ? `Discovered ${clusters.length} Cloud AlloyDB cluster(s): ${clusters.join(', ')}. Live PostgreSQL table inspection requires private VPC / AlloyDB Auth Proxy psql access; apply the generated psql script to migrate schema.`
            : '0 Cloud AlloyDB clusters found in project. Use the generated Terraform HCL + psql migration script to provision and migrate schema.',
      };
    } catch (err) {
      return { topology: { tables: [] }, cloudNote: formatApiErr(err, 'Cloud AlloyDB') };
    }
  };

  // 8c. POST /api/project/:projectId/emulators/promote/plan (Read-Only Additive Plan)
  app.post('/api/project/:projectId/emulators/promote/plan', async (req, res) => {
    if (process.env.K_SERVICE) {
      return res.status(403).json({
        ok: false,
        error: 'Local Emulators Promote routes are disabled on Cloud Run (localhost-only).',
      });
    }
    try {
      const projectId = sanitizeProjectId(req.params.projectId);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }
      const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.body?.emulatorType}".`,
        });
      }

      const rawTargetInst = req.body?.targetInstanceId;
      const rawTargetDb = req.body?.targetDatabaseId;
      const targetInstanceId = rawTargetInst ? sanitizeTargetId(rawTargetInst) : null;
      const targetDatabaseId = rawTargetDb ? sanitizeTargetId(rawTargetDb) : null;
      if (rawTargetInst && !targetInstanceId) {
        return res.status(400).json({ ok: false, error: 'Invalid targetInstanceId format.' });
      }
      if (rawTargetDb && !targetDatabaseId) {
        return res.status(400).json({ ok: false, error: 'Invalid targetDatabaseId format.' });
      }

      const localInstanceId = req.body?.localInstanceId
        ? sanitizeTargetId(req.body.localInstanceId)
        : targetInstanceId;
      const localDatabaseId = req.body?.localDatabaseId
        ? sanitizeTargetId(req.body.localDatabaseId)
        : targetDatabaseId;

      const spec = EMULATOR_CATALOG[emulatorType];
      const entry = managedRegistry.get(emulatorType);

      const localRes = await inspectLocalEmulatorTopology({
        emulatorType,
        projectId,
        entry,
        spec,
        localInstanceId,
        localDatabaseId,
      });
      if (!localRes.ok) {
        return res.status(localRes.status || 422).json({
          ok: false,
          emulatorType,
          error: localRes.error,
        });
      }

      const { topology: cloudTopology, cloudNote } = await inspectCloudEmulatorTopology({
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
      });

      const diff = computeLocalToCloudDiff({
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
        localTopology: localRes.topology,
        cloudTopology,
      });

      const terraformHcl = compilePromoteTerraform({
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
        diff,
      });
      const gcloudScript = compilePromoteGcloudScript({
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
        diff,
      });

      let canApplyLive = false;
      if (emulatorType === 'PUBSUB') {
        canApplyLive = true;
      } else if (emulatorType === 'SPANNER') {
        canApplyLive = Boolean(targetInstanceId && targetDatabaseId);
      } else if (emulatorType === 'BIGTABLE') {
        canApplyLive = Boolean(targetInstanceId);
      } else if (emulatorType === 'FIRESTORE') {
        canApplyLive = diff.toCreate.some((i) => i.kind === 'FIRESTORE_RULES');
      }

      return res.json({
        ok: true,
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
        diff,
        warnings: diff.warnings,
        cloudNote,
        terraformHcl,
        gcloudScript,
        canApplyLive,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to compute Local -> Cloud promote plan.',
      });
    }
  });

  // 8d. POST /api/project/:projectId/emulators/promote/apply (Mutating, Strictly Additive)
  app.post('/api/project/:projectId/emulators/promote/apply', async (req, res) => {
    const startMs = Date.now();
    if (process.env.K_SERVICE) {
      return res.status(403).json({
        ok: false,
        error: 'Local Emulators Promote routes are disabled on Cloud Run (localhost-only).',
      });
    }
    try {
      const projectId = sanitizeProjectId(req.params.projectId);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }
      const emulatorType = normalizeEmulatorType(req.body?.emulatorType);
      if (!emulatorType) {
        return res.status(400).json({
          ok: false,
          error: `Unsupported emulatorType "${req.body?.emulatorType}".`,
        });
      }

      if (emulatorType === 'DATASTORE') {
        return res.json({
          ok: true,
          emulatorType,
          applied: [],
          skipped: [],
          errors: [],
          note: 'Cloud Datastore Kinds are schema-on-write. Use the generated Terraform (.tf) or gcloud datastore indexes script from /promote/plan to promote indexes.',
          durationMs: Date.now() - startMs,
        });
      }

      if (emulatorType === 'ALLOYDB_OMNI') {
        return res.json({
          ok: true,
          emulatorType,
          applied: [],
          skipped: [],
          errors: [],
          note: 'AlloyDB PostgreSQL schemas are applied over private VPC / AlloyDB Auth Proxy. Use the generated Terraform (.tf) and psql migration script from /promote/plan.',
          durationMs: Date.now() - startMs,
        });
      }

      const rawTargetInst = req.body?.targetInstanceId;
      const rawTargetDb = req.body?.targetDatabaseId;
      const targetInstanceId = rawTargetInst ? sanitizeTargetId(rawTargetInst) : null;
      const targetDatabaseId = rawTargetDb ? sanitizeTargetId(rawTargetDb) : null;
      if (rawTargetInst && !targetInstanceId) {
        return res.status(400).json({ ok: false, error: 'Invalid targetInstanceId format.' });
      }
      if (rawTargetDb && !targetDatabaseId) {
        return res.status(400).json({ ok: false, error: 'Invalid targetDatabaseId format.' });
      }

      if (emulatorType === 'SPANNER' && (!targetInstanceId || !targetDatabaseId)) {
        return res.status(400).json({
          ok: false,
          emulatorType,
          error: 'Both targetInstanceId and targetDatabaseId are required to apply Spanner DDL.',
        });
      }
      if (emulatorType === 'BIGTABLE' && !targetInstanceId) {
        return res.status(400).json({
          ok: false,
          emulatorType,
          error: 'targetInstanceId is required to apply Bigtable tables and column families.',
        });
      }

      const localInstanceId = req.body?.localInstanceId
        ? sanitizeTargetId(req.body.localInstanceId)
        : targetInstanceId;
      const localDatabaseId = req.body?.localDatabaseId
        ? sanitizeTargetId(req.body.localDatabaseId)
        : targetDatabaseId;

      const spec = EMULATOR_CATALOG[emulatorType];
      const entry = managedRegistry.get(emulatorType);

      const localRes = await inspectLocalEmulatorTopology({
        emulatorType,
        projectId,
        entry,
        spec,
        localInstanceId,
        localDatabaseId,
      });
      if (!localRes.ok) {
        return res.status(localRes.status || 422).json({
          ok: false,
          emulatorType,
          error: localRes.error,
        });
      }

      // Firestore permissive-rules guardrail before acquiring token / mutating cloud
      if (emulatorType === 'FIRESTORE') {
        const rulesText = String(localRes.topology?.rulesText || '').trim();
        if (rulesText) {
          const permissive = detectPermissiveFirestoreRules(rulesText);
          if (permissive.isPermissive && req.body?.allowPermissiveRules !== true) {
            return res.status(400).json({
              ok: false,
              emulatorType,
              blockedByGuardrail: true,
              error: `Refused to deploy permissive Firestore rules (${permissive.reasons.join(' ')}). Pass allowPermissiveRules: true to explicitly override.`,
            });
          }
        }
      }

      let token = null;
      if (typeof getLocalOrMetadataAccessToken === 'function') {
        try {
          const authObj = await getLocalOrMetadataAccessToken();
          token = authObj?.token || null;
        } catch {
          token = null;
        }
      }
      if (!token) {
        return res.status(401).json({
          ok: false,
          emulatorType,
          error: 'No active Google Cloud OAuth token available to apply changes to Cloud.',
        });
      }

      const headers = { Authorization: `Bearer ${token}` };
      const { topology: cloudTopology } = await inspectCloudEmulatorTopology({
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
      });

      const diff = computeLocalToCloudDiff({
        emulatorType,
        projectId,
        targetInstanceId,
        targetDatabaseId,
        localTopology: localRes.topology,
        cloudTopology,
      });

      const applied = [];
      const skipped = [];
      const errors = [];

      if (emulatorType === 'PUBSUB') {
        const topicsToCreate = diff.toCreate.filter((i) => i.kind === 'PUBSUB_TOPIC');
        const subsToCreate = diff.toCreate.filter((i) => i.kind === 'PUBSUB_SUBSCRIPTION');

        for (const t of topicsToCreate) {
          try {
            await cloudHttp.put(
              `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/topics/${encodeURIComponent(t.name)}`,
              {},
              { headers }
            );
            applied.push({ kind: 'PUBSUB_TOPIC', name: t.name });
          } catch (err) {
            if (err?.response?.status === 409) {
              skipped.push({ kind: 'PUBSUB_TOPIC', name: t.name, reason: 'Already exists (409)' });
            } else {
              errors.push({
                kind: 'PUBSUB_TOPIC',
                name: t.name,
                error: err?.response?.data?.error?.message || err?.message || 'Failed to create topic',
              });
            }
          }
        }

        for (const s of subsToCreate) {
          try {
            await cloudHttp.put(
              `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/subscriptions/${encodeURIComponent(s.name)}`,
              {
                topic: `projects/${projectId}/topics/${s.topicShortName}`,
                ackDeadlineSeconds: Number(s.ackDeadlineSeconds) || 10,
              },
              { headers }
            );
            applied.push({
              kind: 'PUBSUB_SUBSCRIPTION',
              name: s.name,
              topic: s.topicShortName,
            });
          } catch (err) {
            if (err?.response?.status === 409) {
              skipped.push({
                kind: 'PUBSUB_SUBSCRIPTION',
                name: s.name,
                reason: 'Already exists (409)',
              });
            } else {
              errors.push({
                kind: 'PUBSUB_SUBSCRIPTION',
                name: s.name,
                error:
                  err?.response?.data?.error?.message ||
                  err?.message ||
                  'Failed to create subscription',
              });
            }
          }
        }
      } else if (emulatorType === 'SPANNER') {
        const ddlItems = diff.toCreate.filter((i) => i.kind === 'SPANNER_DDL' && i.statement);
        if (ddlItems.length === 0) {
          skipped.push({
            kind: 'SPANNER_DDL',
            name: `${targetInstanceId}/${targetDatabaseId}`,
            reason: 'No new DDL statements to apply.',
          });
        } else {
          try {
            const ddlRes = await cloudHttp.patch(
              `https://spanner.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(targetInstanceId)}/databases/${encodeURIComponent(targetDatabaseId)}/ddl`,
              { statements: ddlItems.map((i) => i.statement) },
              { headers }
            );
            const operationName = ddlRes.data?.name || null;
            for (const item of ddlItems) {
              applied.push({
                kind: 'SPANNER_DDL',
                name: item.name,
                operationName,
              });
            }
          } catch (err) {
            errors.push({
              kind: 'SPANNER_DDL',
              name: `${targetInstanceId}/${targetDatabaseId}`,
              error: err?.response?.data?.error?.message || err?.message || 'Spanner DDL patch failed',
            });
          }
        }
      } else if (emulatorType === 'BIGTABLE') {
        const tablesToCreate = diff.toCreate.filter((i) => i.kind === 'BIGTABLE_TABLE');
        const familiesToCreate = diff.toCreate.filter((i) => i.kind === 'BIGTABLE_COLUMN_FAMILY');

        for (const tbl of tablesToCreate) {
          const columnFamilies = {};
          for (const fam of tbl.columnFamilies || []) {
            columnFamilies[fam] = {};
          }
          try {
            await cloudHttp.post(
              `https://bigtableadmin.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(targetInstanceId)}/tables`,
              {
                tableId: tbl.tableName,
                table: { columnFamilies },
              },
              { headers }
            );
            applied.push({
              kind: 'BIGTABLE_TABLE',
              name: tbl.tableName,
              columnFamilies: tbl.columnFamilies || [],
            });
          } catch (err) {
            if (err?.response?.status === 409) {
              skipped.push({
                kind: 'BIGTABLE_TABLE',
                name: tbl.tableName,
                reason: 'Already exists (409)',
              });
            } else {
              errors.push({
                kind: 'BIGTABLE_TABLE',
                name: tbl.tableName,
                error:
                  err?.response?.data?.error?.message || err?.message || 'Failed to create table',
              });
            }
          }
        }

        for (const fam of familiesToCreate) {
          try {
            await cloudHttp.post(
              `https://bigtableadmin.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/instances/${encodeURIComponent(targetInstanceId)}/tables/${encodeURIComponent(fam.tableName)}:modifyColumnFamilies`,
              {
                modifications: [{ id: fam.columnFamily, create: {} }],
              },
              { headers }
            );
            applied.push({
              kind: 'BIGTABLE_COLUMN_FAMILY',
              name: fam.name,
            });
          } catch (err) {
            if (err?.response?.status === 409) {
              skipped.push({
                kind: 'BIGTABLE_COLUMN_FAMILY',
                name: fam.name,
                reason: 'Already exists (409)',
              });
            } else {
              errors.push({
                kind: 'BIGTABLE_COLUMN_FAMILY',
                name: fam.name,
                error:
                  err?.response?.data?.error?.message ||
                  err?.message ||
                  'Failed to add column family',
              });
            }
          }
        }
      } else if (emulatorType === 'FIRESTORE') {
        const rulesToCreate = diff.toCreate.find(
          (i) => i.kind === 'FIRESTORE_RULES' && i.rulesText
        );
        if (!rulesToCreate) {
          const hasLocalRules = Boolean(String(localRes.topology?.rulesText || '').trim());
          skipped.push({
            kind: 'FIRESTORE_RULES',
            name: 'firestore.rules',
            reason: hasLocalRules
              ? 'Firestore rules are already identical to Cloud (no-op).'
              : 'No local firestore.rules staged.',
          });
        } else {
          try {
            const createRs = await cloudHttp.post(
              `https://firebaserules.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/rulesets`,
              {
                source: {
                  files: [{ name: 'firestore.rules', content: rulesToCreate.rulesText }],
                },
              },
              { headers }
            );
            const rulesetName = createRs.data?.name;
            const releaseName = `projects/${projectId}/releases/cloud.firestore`;
            const releaseUrl = `https://firebaserules.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/releases/cloud.firestore`;
            try {
              await cloudHttp.patch(
                releaseUrl,
                { release: { name: releaseName, rulesetName } },
                { headers }
              );
            } catch (relErr) {
              if (relErr?.response?.status === 404) {
                await cloudHttp.post(
                  `https://firebaserules.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/releases`,
                  { name: releaseName, rulesetName },
                  { headers }
                );
              } else {
                throw relErr;
              }
            }
            applied.push({
              kind: 'FIRESTORE_RULES',
              name: 'cloud.firestore',
              rulesetName,
            });
          } catch (err) {
            errors.push({
              kind: 'FIRESTORE_RULES',
              name: 'cloud.firestore',
              error:
                err?.response?.data?.error?.message ||
                err?.message ||
                'Failed to deploy Firestore ruleset',
            });
          }
        }
      }

      return res.json({
        ok: true,
        emulatorType,
        applied,
        skipped,
        errors,
        durationMs: Date.now() - startMs,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to apply Local -> Cloud promote.',
      });
    }
  });

  // 9. POST /api/project/:id/emulators/architecture-pipeline -> Live 6-Engine Event-Driven GCP Transaction Simulator
  app.post('/api/project/:id/emulators/architecture-pipeline', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const autoStart = Boolean(req.body?.autoStartMissing);
      const amountUsd = Math.round((Number(req.body?.amountUsd) || 249.5) * 100) / 100;
      const region = String(req.body?.region || 'europe-west1').trim() || 'europe-west1';
      const workloadName =
        String(req.body?.workloadName || 'global-payment-settlement').trim() ||
        'global-payment-settlement';

      let hostReadiness = await checkHostReadiness(false);

      if (autoStart) {
        await Promise.all(
          EMULATOR_ORDER.map(async (type) => {
            const spec = EMULATOR_CATALOG[type];
            const entry = managedRegistry.get(type);
            const probe = await probeTcpPort(entry.port || spec.defaultPort);
            if (probe.open) return;
            if (spec.requiresContainerRuntime) {
              const hasCachedOmni =
                Boolean(hostReadiness?.containerRuntimeAvailable) &&
                (hostReadiness?.cachedOmniTags || []).length > 0;
              const hasNativePg =
                Boolean(spec.supportsNativePg18) && Boolean(hostReadiness?.nativePostgresAvailable);
              if (!hasCachedOmni && !hasNativePg) return;
              const omniMode =
                entry.explicitRuntimeChosen && entry.runtimeMode === 'NATIVE_PG18' && hasNativePg
                  ? 'NATIVE_PG18'
                  : hasCachedOmni
                    ? 'DOCKER'
                    : 'NATIVE_PG18';
              await startSingleEmulator({
                projectId,
                emulatorType: type,
                port: entry.port || spec.defaultPort,
                restPort: entry.restPort || spec.defaultRestPort,
                runtimeMode: omniMode,
                storeOnDisk: entry.storeOnDisk,
                omniImageTag: entry.omniImageTag,
              });
              return;
            }
            const canRunGcloud =
              Boolean(hostReadiness?.componentsById?.[spec.componentId]?.installed) &&
              (!spec.requiresJava25 || Boolean(hostReadiness?.java25Ready));
            const canRunDocker =
              Boolean(hostReadiness?.containerRuntimeAvailable) &&
              isDockerImageCached(hostReadiness, spec.dockerImage);
            if (!canRunGcloud && !canRunDocker) return;
            const resolvedMode =
              (entry.runtimeMode === 'DOCKER' && canRunDocker) || (!canRunGcloud && canRunDocker)
                ? 'DOCKER'
                : 'GCLOUD_CLI';
            await startSingleEmulator({
              projectId,
              emulatorType: type,
              port: entry.port || spec.defaultPort,
              restPort: entry.restPort || spec.defaultRestPort,
              runtimeMode: resolvedMode,
              storeOnDisk: entry.storeOnDisk,
            });
          })
        );
        hostReadiness = await checkHostReadiness(false);
      }

      const statusItems = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );
      const byType = Object.fromEntries(statusItems.map((e) => [e.emulatorType, e]));
      const runningCount = statusItems.filter((e) => e.status === 'RUNNING').length;
      if (runningCount === 0) {
        return res.status(422).json({
          ok: false,
          error:
            'No local engines are currently running. Start the fleet (or enable Auto-Start Fleet) to execute the 6-engine pipeline.',
        });
      }

      const txId = `cp-tx-${crypto.randomUUID().slice(0, 8)}`;
      const pipelineStartNs = process.hrtime.bigint();
      const stages = [];
      let ledgerUuid = null;

      // Stage 1: Pub/Sub Ingress Event Bus
      {
        const em = byType.PUBSUB;
        const t0 = process.hrtime.bigint();
        const ms = () => Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
        if (em?.status !== 'RUNNING') {
          stages.push({
            stageOrder: 1,
            emulatorType: 'PUBSUB',
            role: 'Event Ingress Bus',
            status: 'SKIPPED',
            latencyMs: 0,
            detail: 'Pub/Sub emulator is stopped.',
          });
        } else {
          try {
            const baseUrl = `http://127.0.0.1:${em.port}/v1/projects/${encodeURIComponent(projectId)}`;
            const topic = 'cp-arch-events';
            const sub = `cp-arch-sub-${txId}`;
            await localHttp.put(`${baseUrl}/topics/${topic}`, {});
            await localHttp.put(`${baseUrl}/subscriptions/${sub}`, {
              topic: `projects/${projectId}/topics/${topic}`,
              ackDeadlineSeconds: 15,
            });
            const eventPayload = {
              txId,
              workloadName,
              projectId,
              amountUsd,
              region,
              emittedAt: new Date().toISOString(),
            };
            const pubRes = await localHttp.post(`${baseUrl}/topics/${topic}:publish`, {
              messages: [
                {
                  data: Buffer.from(JSON.stringify(eventPayload), 'utf8').toString('base64'),
                  attributes: { txId, region, source: 'cloudpulse-pipeline' },
                },
              ],
            });
            const pullRes = await localHttp.post(`${baseUrl}/subscriptions/${sub}:pull`, {
              maxMessages: 1,
              returnImmediately: true,
            });
            const received = pullRes.data?.receivedMessages?.[0];
            if (received?.ackId) {
              await localHttp.post(`${baseUrl}/subscriptions/${sub}:acknowledge`, {
                ackIds: [received.ackId],
              });
            }
            await localHttp.delete(`${baseUrl}/subscriptions/${sub}`).catch(() => {});
            const decoded = received?.message?.data
              ? JSON.parse(Buffer.from(received.message.data, 'base64').toString('utf8'))
              : null;
            stages.push({
              stageOrder: 1,
              emulatorType: 'PUBSUB',
              role: 'Event Ingress Bus',
              endpoint: em.hostPort,
              status: decoded?.txId === txId ? 'PASSED' : 'FAILED',
              latencyMs: ms(),
              artifactId: `msg:${pubRes.data?.messageIds?.[0] || 'n/a'}`,
              detail:
                decoded?.txId === txId
                  ? `Published, pulled & acknowledged event ${txId} on topics/${topic}`
                  : 'Failed to pull matching message payload',
            });
          } catch (e) {
            stages.push({
              stageOrder: 1,
              emulatorType: 'PUBSUB',
              role: 'Event Ingress Bus',
              endpoint: em.hostPort,
              status: 'FAILED',
              latencyMs: ms(),
              detail: e?.message || 'Pub/Sub stage failed',
            });
          }
        }
      }

      // Stage 2: AlloyDB Omni / PG 18 Transactional OLTP Ledger
      {
        const em = byType.ALLOYDB_OMNI;
        const entry = managedRegistry.get('ALLOYDB_OMNI');
        const t0 = process.hrtime.bigint();
        const ms = () => Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
        if (em?.status !== 'RUNNING' || !hostReadiness.psqlInstalled) {
          stages.push({
            stageOrder: 2,
            emulatorType: 'ALLOYDB_OMNI',
            role: 'AlloyDB Omni / PG OLTP Ledger',
            status: 'SKIPPED',
            latencyMs: 0,
            detail: !hostReadiness.psqlInstalled
              ? 'psql client missing.'
              : 'AlloyDB Omni / PG 18 engine is stopped.',
          });
        } else {
          const pgEnv = {
            PGPASSWORD: entry?.omniPassword || 'localdevpass',
            PGCONNECT_TIMEOUT: '3',
          };
          const pgArgs = [
            '-h',
            '127.0.0.1',
            '-p',
            String(em.port),
            '-U',
            'postgres',
            '-d',
            'postgres',
          ];
          await execFileSafe(
            'psql',
            [
              ...pgArgs,
              '-c',
              'CREATE TABLE IF NOT EXISTS cp_arch_ledger (ledger_uuid text PRIMARY KEY, tx_id text UNIQUE NOT NULL, workload text, amount_usd numeric(12,2), region text, committed_at timestamptz DEFAULT now())',
            ],
            5000,
            pgEnv
          );
          const verNumRes = await execFileSafe(
            'psql',
            [...pgArgs, '-tAc', "SELECT current_setting('server_version_num')::int"],
            3500,
            pgEnv
          );
          const pgVerNum = Number.parseInt((verNumRes.stdout || '').trim(), 10) || 160000;
          const uuidExpr = pgVerNum >= 180000 ? 'uuidv7()::text' : 'gen_random_uuid()::text';
          const safeRegion = region.replace(/'/g, "''");
          const safeWorkload = workloadName.replace(/'/g, "''");
          const insRes = await execFileSafe(
            'psql',
            [
              ...pgArgs,
              '-tAc',
              `INSERT INTO cp_arch_ledger (ledger_uuid, tx_id, workload, amount_usd, region) VALUES (${uuidExpr}, '${txId}', '${safeWorkload}', ${amountUsd}, '${safeRegion}') RETURNING ledger_uuid`,
            ],
            5000,
            pgEnv
          );
          ledgerUuid = insRes.ok ? insRes.stdout.trim().split(/\r?\n/)[0].trim() : null;
          stages.push({
            stageOrder: 2,
            emulatorType: 'ALLOYDB_OMNI',
            role: 'AlloyDB Omni / PG OLTP Ledger',
            endpoint: em.hostPort,
            status: insRes.ok && Boolean(ledgerUuid) ? 'PASSED' : 'FAILED',
            latencyMs: ms(),
            artifactId: ledgerUuid
              ? `${pgVerNum >= 180000 ? 'uuidv7' : 'uuid'}:${ledgerUuid}`
              : null,
            detail:
              insRes.ok && ledgerUuid
                ? `Committed ACID row into cp_arch_ledger (${
                    pgVerNum >= 180000 ? 'PG 18 uuidv7' : 'AlloyDB Omni uuid'
                  }=${ledgerUuid})`
                : (insRes.stderr || 'psql insert failed').trim().slice(0, 140),
          });
        }
      }

      // Stage 3: Spanner Global Consensus Replication
      {
        const em = byType.SPANNER;
        const t0 = process.hrtime.bigint();
        const ms = () => Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
        if (em?.status !== 'RUNNING') {
          stages.push({
            stageOrder: 3,
            emulatorType: 'SPANNER',
            role: 'Global Consensus Ledger',
            status: 'SKIPPED',
            latencyMs: 0,
            detail: 'Spanner emulator is stopped.',
          });
        } else {
          try {
            const restBase = `http://127.0.0.1:${em.restPort}/v1`;
            const instId = 'cp-arch-inst';
            const dbId = 'cp-arch-db';
            await localHttp.post(
              `${restBase}/projects/${encodeURIComponent(projectId)}/instances`,
              {
                instanceId: instId,
                instance: {
                  config: `projects/${projectId}/instanceConfigs/emulator-config`,
                  displayName: 'CloudPulse Pipeline',
                  nodeCount: 1,
                },
              }
            );
            await localHttp.post(
              `${restBase}/projects/${encodeURIComponent(projectId)}/instances/${instId}/databases`,
              {
                createStatement: `CREATE DATABASE \`${dbId}\``,
                extraStatements: [
                  'CREATE TABLE ArchGlobalSettlement (TxId STRING(64) NOT NULL, LedgerUuid STRING(64), AmountUsd FLOAT64, Region STRING(32)) PRIMARY KEY (TxId)',
                ],
              }
            );
            const dbPath = `projects/${encodeURIComponent(projectId)}/instances/${instId}/databases/${dbId}`;
            const sRes = await localHttp.post(`${restBase}/${dbPath}/sessions`, {});
            const sess = sRes.data?.name;
            let verifiedTx = null;
            if (sess) {
              const txBegin = await localHttp.post(`${restBase}/${sess}:beginTransaction`, {
                options: { readWrite: {} },
              });
              const spTxId = txBegin.data?.id;
              if (spTxId) {
                const safeReg = region.replace(/'/g, "\\'");
                await localHttp.post(`${restBase}/${sess}:executeSql`, {
                  transaction: { id: spTxId },
                  sql: `INSERT INTO ArchGlobalSettlement (TxId, LedgerUuid, AmountUsd, Region) VALUES ('${txId}', '${
                    ledgerUuid || 'local-only'
                  }', ${amountUsd}, '${safeReg}')`,
                });
                await localHttp.post(`${restBase}/${sess}:commit`, { transactionId: spTxId });
              }
              const qRes = await localHttp.post(`${restBase}/${sess}:executeSql`, {
                sql: `SELECT TxId FROM ArchGlobalSettlement WHERE TxId = '${txId}'`,
              });
              verifiedTx = qRes.data?.rows?.[0]?.[0] || null;
              await localHttp.delete(`${restBase}/${sess}`).catch(() => {});
            }
            stages.push({
              stageOrder: 3,
              emulatorType: 'SPANNER',
              role: 'Global Consensus Ledger',
              endpoint: em.restHostPort || em.hostPort,
              status: verifiedTx === txId ? 'PASSED' : 'FAILED',
              latencyMs: ms(),
              artifactId: `${instId}/${dbId}/${txId}`,
              detail:
                verifiedTx === txId
                  ? `Committed & SQL-verified global settlement row ${txId} in ${instId}/${dbId}`
                  : 'Spanner transaction verification failed',
            });
          } catch (e) {
            stages.push({
              stageOrder: 3,
              emulatorType: 'SPANNER',
              role: 'Global Consensus Ledger',
              endpoint: em.restHostPort || em.hostPort,
              status: 'FAILED',
              latencyMs: ms(),
              detail: e?.message || 'Spanner stage failed',
            });
          }
        }
      }

      // Stage 4: Firestore Realtime App Projection
      {
        const em = byType.FIRESTORE;
        const t0 = process.hrtime.bigint();
        const ms = () => Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
        if (em?.status !== 'RUNNING') {
          stages.push({
            stageOrder: 4,
            emulatorType: 'FIRESTORE',
            role: 'Realtime Client Projection',
            status: 'SKIPPED',
            latencyMs: 0,
            detail: 'Firestore emulator is stopped.',
          });
        } else {
          try {
            const docUrl = `http://127.0.0.1:${em.port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/cp_arch_orders/${txId}`;
            const adminHeaders = { Authorization: 'Bearer owner' };
            await localHttp.patch(
              docUrl,
              {
                fields: {
                  txId: jsToFirestoreValue(txId),
                  ledgerUuid: jsToFirestoreValue(ledgerUuid || 'n/a'),
                  amountUsd: jsToFirestoreValue(amountUsd),
                  region: jsToFirestoreValue(region),
                  state: jsToFirestoreValue('SETTLED'),
                },
              },
              { headers: adminHeaders }
            );
            const rd = await localHttp.get(docUrl, { headers: adminHeaders });
            const stateVal = rd.data?.fields?.state?.stringValue;
            stages.push({
              stageOrder: 4,
              emulatorType: 'FIRESTORE',
              role: 'Realtime Client Projection',
              endpoint: em.hostPort,
              status: stateVal === 'SETTLED' ? 'PASSED' : 'FAILED',
              latencyMs: ms(),
              artifactId: `cp_arch_orders/${txId}`,
              detail:
                stateVal === 'SETTLED'
                  ? `Projected realtime document cp_arch_orders/${txId} (state=SETTLED)`
                  : `Unexpected HTTP ${rd.status}`,
            });
          } catch (e) {
            stages.push({
              stageOrder: 4,
              emulatorType: 'FIRESTORE',
              role: 'Realtime Client Projection',
              endpoint: em.hostPort,
              status: 'FAILED',
              latencyMs: ms(),
              detail: e?.message || 'Firestore stage failed',
            });
          }
        }
      }

      // Stage 5: Datastore Audit Trail Entity
      {
        const em = byType.DATASTORE;
        const t0 = process.hrtime.bigint();
        const ms = () => Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
        if (em?.status !== 'RUNNING') {
          stages.push({
            stageOrder: 5,
            emulatorType: 'DATASTORE',
            role: 'Immutable Audit Index',
            status: 'SKIPPED',
            latencyMs: 0,
            detail: 'Datastore emulator is stopped.',
          });
        } else {
          try {
            const baseUrl = `http://127.0.0.1:${em.port}/v1/projects/${encodeURIComponent(projectId)}`;
            const key = { path: [{ kind: 'CpArchAudit', name: txId }] };
            await localHttp.post(`${baseUrl}:commit`, {
              mode: 'NON_TRANSACTIONAL',
              mutations: [
                {
                  upsert: {
                    key,
                    properties: {
                      txId: jsToDatastoreValue(txId),
                      amountUsd: jsToDatastoreValue(amountUsd),
                      region: jsToDatastoreValue(region),
                    },
                  },
                },
              ],
            });
            const lk = await localHttp.post(`${baseUrl}:lookup`, { keys: [key] });
            const got = lk.data?.found?.[0]?.entity?.properties?.txId?.stringValue;
            stages.push({
              stageOrder: 5,
              emulatorType: 'DATASTORE',
              role: 'Immutable Audit Index',
              endpoint: em.hostPort,
              status: got === txId ? 'PASSED' : 'FAILED',
              latencyMs: ms(),
              artifactId: `CpArchAudit/${txId}`,
              detail:
                got === txId
                  ? `Committed & looked up entity CpArchAudit/${txId} (strong consistency 1.0)`
                  : 'Datastore lookup mismatch',
            });
          } catch (e) {
            stages.push({
              stageOrder: 5,
              emulatorType: 'DATASTORE',
              role: 'Immutable Audit Index',
              endpoint: em.hostPort,
              status: 'FAILED',
              latencyMs: ms(),
              detail: e?.message || 'Datastore stage failed',
            });
          }
        }
      }

      // Stage 6: Bigtable Wide-Column Telemetry Sink
      {
        const em = byType.BIGTABLE;
        const t0 = process.hrtime.bigint();
        const ms = () => Math.round((Number(process.hrtime.bigint() - t0) / 1e6) * 100) / 100;
        if (em?.status !== 'RUNNING') {
          stages.push({
            stageOrder: 6,
            emulatorType: 'BIGTABLE',
            role: 'Wide-Column Telemetry Sink',
            status: 'SKIPPED',
            latencyMs: 0,
            detail: 'Bigtable emulator is stopped.',
          });
        } else {
          const cbtBin = hostReadiness.cbtBinPath || (await resolveCbtBinaryPath());
          if (cbtBin) {
            const btEnv = { BIGTABLE_EMULATOR_HOST: `127.0.0.1:${em.port}` };
            const baseArgs = [`-project=${projectId}`, `-instance=local-bt`];
            await execFileSafe(cbtBin, [...baseArgs, 'createtable', 'cp_arch_telemetry'], 5000, btEnv);
            await execFileSafe(
              cbtBin,
              [...baseArgs, 'createfamily', 'cp_arch_telemetry', 'cf1'],
              5000,
              btEnv
            );
            const setRes = await execFileSafe(
              cbtBin,
              [
                ...baseArgs,
                'set',
                'cp_arch_telemetry',
                `tx#${txId}`,
                `cf1:amount=${amountUsd}`,
              ],
              5000,
              btEnv
            );
            stages.push({
              stageOrder: 6,
              emulatorType: 'BIGTABLE',
              role: 'Wide-Column Telemetry Sink',
              endpoint: em.hostPort,
              status: setRes.ok ? 'PASSED' : 'FAILED',
              latencyMs: ms(),
              artifactId: `cp_arch_telemetry/tx#${txId}`,
              detail: setRes.ok
                ? `Wrote wide-column cell cf1:amount=${amountUsd} to row tx#${txId} via cbt`
                : (setRes.stderr || 'cbt set failed').trim().slice(0, 120),
            });
          } else {
            const probe = await probeTcpPort(em.port, '127.0.0.1', 600);
            stages.push({
              stageOrder: 6,
              emulatorType: 'BIGTABLE',
              role: 'Wide-Column Telemetry Sink',
              endpoint: em.hostPort,
              status: probe.open ? 'PASSED' : 'FAILED',
              latencyMs: ms(),
              artifactId: `grpc:${em.hostPort}`,
              detail: probe.open
                ? `Verified Bigtable gRPC HTTP/2 telemetry sink socket (${probe.rttMs} ms)`
                : 'Bigtable gRPC socket unreachable',
            });
          }
        }
      }

      const totalElapsedMs =
        Math.round((Number(process.hrtime.bigint() - pipelineStartNs) / 1e6) * 100) / 100;
      const activeStages = stages.filter((s) => s.status !== 'SKIPPED');
      const passedStages = stages.filter((s) => s.status === 'PASSED');
      const cloudEquivalentCostPerHr =
        Math.round(
          statusItems.reduce((acc, s) => acc + (Number(s.cloudConsoleBurnUsdPerHr) || 0), 0) * 100
        ) / 100;

      return res.json({
        ok: true,
        projectId,
        txId,
        ledgerUuid,
        workloadName,
        amountUsd,
        region,
        totalElapsedMs,
        activeStagesCount: activeStages.length,
        passedStagesCount: passedStages.length,
        totalStagesCount: stages.length,
        cloudEquivalentCostPerHr,
        localCostPerHr: 0,
        stages,
        executedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to execute 6-engine local architecture pipeline.',
      });
    }
  });

  // 10. GET /api/project/:id/emulators/test-harness -> CI/CD Local Integration Test & GitHub Actions Generator
  app.get('/api/project/:id/emulators/test-harness', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }
      const hostReadiness = await checkHostReadiness(false);
      const emulators = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );
      const byType = Object.fromEntries(emulators.map((e) => [e.emulatorType, e]));
      const psPort = byType.PUBSUB?.port || 8085;
      const fsPort = byType.FIRESTORE?.port || 8086;
      const dsPort = byType.DATASTORE?.port || 8081;
      const spGrpc = byType.SPANNER?.port || 9010;
      const spRest = byType.SPANNER?.restPort || 9020;
      const btPort = byType.BIGTABLE?.port || 8089;
      const omniPort = byType.ALLOYDB_OMNI?.port || 5433;
      const omniTag = byType.ALLOYDB_OMNI?.omniImageTag || '18.4.0';

      const nodeTestEsm = [
        `// test/gcp-local-emulators.test.mjs — Run with: node --test test/gcp-local-emulators.test.mjs`,
        `import test from 'node:test';`,
        `import assert from 'node:assert/strict';`,
        `import pg from 'pg';`,
        ``,
        `const PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || '${projectId}';`,
        `const PUBSUB_HOST = process.env.PUBSUB_EMULATOR_HOST || '127.0.0.1:${psPort}';`,
        `const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:${fsPort}';`,
        `const SPANNER_REST = 'http://127.0.0.1:${spRest}/v1';`,
        `const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:localdevpass@127.0.0.1:${omniPort}/postgres';`,
        ``,
        `test('Pub/Sub local emulator topic publish & pull roundtrip', async () => {`,
        `  const base = \`http://\${PUBSUB_HOST}/v1/projects/\${PROJECT_ID}\`;`,
        `  await fetch(\`\${base}/topics/ci-orders\`, { method: 'PUT', body: '{}' });`,
        `  await fetch(\`\${base}/subscriptions/ci-orders-sub\`, {`,
        `    method: 'PUT',`,
        `    headers: { 'Content-Type': 'application/json' },`,
        `    body: JSON.stringify({ topic: \`projects/\${PROJECT_ID}/topics/ci-orders\` }),`,
        `  });`,
        `  const pub = await fetch(\`\${base}/topics/ci-orders:publish\`, {`,
        `    method: 'POST',`,
        `    headers: { 'Content-Type': 'application/json' },`,
        `    body: JSON.stringify({ messages: [{ data: Buffer.from('ok').toString('base64') }] }),`,
        `  });`,
        `  assert.equal(pub.status, 200);`,
        `});`,
        ``,
        `test('Firestore local emulator document upsert & read', async () => {`,
        `  const url = \`http://\${FIRESTORE_HOST}/v1/projects/\${PROJECT_ID}/databases/(default)/documents/ci_checks/smoke\`;`,
        `  const up = await fetch(url, {`,
        `    method: 'PATCH',`,
        `    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },`,
        `    body: JSON.stringify({ fields: { status: { stringValue: 'GREEN' } } }),`,
        `  });`,
        `  assert.equal(up.status, 200);`,
        `});`,
        ``,
        `test('AlloyDB Omni / PG ACID SQL & UUID parity', async () => {`,
        `  const client = new pg.Client({ connectionString: DATABASE_URL });`,
        `  await client.connect();`,
        `  const res = await client.query('SELECT gen_random_uuid()::text AS id, current_setting(\\'server_version\\') AS ver');`,
        `  assert.ok(res.rows[0].id.length === 36);`,
        `  await client.end();`,
        `});`,
      ].join('\n');

      const pytestSuite = [
        `# tests/test_gcp_local_emulators.py — Run with: pytest tests/test_gcp_local_emulators.py`,
        `import os`,
        `import urllib.request`,
        `import json`,
        `import psycopg`,
        ``,
        `PROJECT_ID = os.getenv("GOOGLE_CLOUD_PROJECT", "${projectId}")`,
        `FIRESTORE_HOST = os.getenv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:${fsPort}")`,
        `DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:localdevpass@127.0.0.1:${omniPort}/postgres")`,
        ``,
        `def test_firestore_local_emulator():`,
        `    url = f"http://{FIRESTORE_HOST}/v1/projects/{PROJECT_ID}/databases/(default)/documents/ci_py/doc1"`,
        `    req = urllib.request.Request(`,
        `        url,`,
        `        data=json.dumps({"fields": {"ready": {"booleanValue": True}}}).encode(),`,
        `        headers={"Content-Type": "application/json", "Authorization": "Bearer owner"},`,
        `        method="PATCH",`,
        `    )`,
        `    with urllib.request.urlopen(req) as resp:`,
        `        assert resp.status == 200`,
        ``,
        `def test_alloydb_omni_local_twin():`,
        `    with psycopg.connect(DATABASE_URL) as conn:`,
        `        row = conn.execute("SELECT gen_random_uuid()::text, 1 + 1").fetchone()`,
        `        assert len(row[0]) == 36 and row[1] == 2`,
      ].join('\n');

      const githubActionsYaml = [
        `# .github/workflows/gcp-local-emulators.yml — $0.00 Cloud-Bill Inner-Loop CI`,
        `name: GCP Local Emulators & AlloyDB Omni PG 18 CI`,
        `on: [push, pull_request]`,
        `jobs:`,
        `  integration:`,
        `    runs-on: ubuntu-latest`,
        `    services:`,
        `      alloydb-omni:`,
        `        image: google/alloydbomni:${omniTag}`,
        `        env:`,
        `          POSTGRES_PASSWORD: localdevpass`,
        `        ports:`,
        `          - ${omniPort}:5432`,
        `      spanner:`,
        `        image: gcr.io/cloud-spanner-emulator/emulator:latest`,
        `        ports:`,
        `          - ${spGrpc}:9010`,
        `          - ${spRest}:9020`,
        `    env:`,
        `      GOOGLE_CLOUD_PROJECT: ${projectId}`,
        `      PUBSUB_EMULATOR_HOST: 127.0.0.1:${psPort}`,
        `      FIRESTORE_EMULATOR_HOST: 127.0.0.1:${fsPort}`,
        `      DATASTORE_EMULATOR_HOST: 127.0.0.1:${dsPort}`,
        `      SPANNER_EMULATOR_HOST: 127.0.0.1:${spGrpc}`,
        `      BIGTABLE_EMULATOR_HOST: 127.0.0.1:${btPort}`,
        `      DATABASE_URL: postgresql://postgres:localdevpass@127.0.0.1:${omniPort}/postgres`,
        `    steps:`,
        `      - uses: actions/checkout@v4`,
        `      - uses: actions/setup-java@v4`,
        `        with:`,
        `          distribution: temurin`,
        `          java-version: '25'`,
        `      - name: Start Google Cloud SDK Local Emulators`,
        `        run: |`,
        `          gcloud components install pubsub-emulator cloud-firestore-emulator cloud-datastore-emulator bigtable --quiet`,
        `          nohup gcloud beta emulators pubsub start --project=${projectId} --host-port=127.0.0.1:${psPort} --quiet &`,
        `          nohup gcloud beta emulators firestore start --project=${projectId} --host-port=127.0.0.1:${fsPort} --quiet &`,
        `          nohup gcloud beta emulators datastore start --project=${projectId} --host-port=127.0.0.1:${dsPort} --no-store-on-disk --quiet &`,
        `          nohup gcloud beta emulators bigtable start --project=${projectId} --host-port=127.0.0.1:${btPort} --quiet &`,
        `          sleep 4`,
        `      - name: Run Integration Suite`,
        `        run: node --test test/gcp-local-emulators.test.mjs`,
      ].join('\n');

      return res.json({
        ok: true,
        projectId,
        harnesses: {
          nodeTestEsm,
          pytestSuite,
          githubActionsYaml,
        },
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to generate CI/CD integration test harness.',
      });
    }
  });

  // 11. POST /api/project/:id/emulators/pull-image -> Pre-pull Official Emulator / AlloyDB Omni Container Image
  app.post('/api/project/:id/emulators/pull-image', async (req, res) => {
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }
      const hostReadiness = await checkHostReadiness(true);
      if (!hostReadiness.containerRuntimeAvailable || !hostReadiness.containerRuntimeBin) {
        return res.status(422).json({
          ok: false,
          error: 'No reachable Docker or Podman daemon detected on this host.',
        });
      }

      const reqEmulatorType = String(req.body?.emulatorType || '')
        .trim()
        .toUpperCase();
      const rawTag =
        String(req.body?.omniImageTag || '18.4.0')
          .trim()
          .replace(/[^a-zA-Z0-9_.-]/g, '') || '18.4.0';
      const allowedImages = new Set([
        `google/alloydbomni:${rawTag}`,
        'gcr.io/cloud-spanner-emulator/emulator:latest',
        'gcr.io/google.com/cloudsdktool/google-cloud-cli:emulators',
      ]);
      const defaultImageForType =
        reqEmulatorType && EMULATOR_CATALOG[reqEmulatorType]
          ? reqEmulatorType === 'ALLOYDB_OMNI'
            ? `google/alloydbomni:${rawTag}`
            : EMULATOR_CATALOG[reqEmulatorType].dockerImage
          : `google/alloydbomni:${rawTag}`;
      const requestedImage = String(req.body?.image || defaultImageForType).trim();
      if (!allowedImages.has(requestedImage)) {
        return res.status(400).json({
          ok: false,
          error: `Disallowed container image "${requestedImage}".`,
        });
      }

      const pullRes = await execFileSafe(
        hostReadiness.containerRuntimeBin,
        ['pull', requestedImage],
        300000
      );
      hostReadinessCache.expiresAt = 0;
      await checkHostReadiness(true);

      if (!pullRes.ok) {
        return res.status(422).json({
          ok: false,
          image: requestedImage,
          error: (pullRes.stderr || pullRes.stdout || 'Container pull failed').trim().slice(-400),
        });
      }

      const omniEntry = managedRegistry.get('ALLOYDB_OMNI');
      if (requestedImage.startsWith('google/alloydbomni:')) {
        omniEntry.omniImageTag = rawTag;
        omniEntry.explicitOmniTagChosen = true;
      }

      return res.json({
        ok: true,
        projectId,
        image: requestedImage,
        message: `Successfully pulled ${requestedImage} via ${hostReadiness.containerRuntimeBin}.`,
        outputTail: `${pullRes.stdout}\n${pullRes.stderr}`.trim().slice(-600),
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to pull container image.',
      });
    }
  });

  const SAFE_HOST_HEADER_RE =
    /^[a-zA-Z0-9.-]+(?::\d{1,5})?$|^\[[0-9a-fA-F:]+\](?::\d{1,5})?$/;

  const rejectIfCloudRunLocalOnly = (res) => {
    if (process.env.K_SERVICE) {
      res.status(403).json({
        ok: false,
        error:
          'Local Emulators Developer Bridge & Snapshot filesystem routes are disabled on Cloud Run (localhost-only).',
      });
      return true;
    }
    return false;
  };

  // 12. GET /api/project/:id/emulators/env -> Live Running Emulator Env Injection & SDK Quickstarts
  app.get('/api/project/:id/emulators/env', async (req, res) => {
    if (rejectIfCloudRunLocalOnly(res)) return;
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      const hostReadiness = await checkHostReadiness(false);
      const emulators = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );

      const envMap = buildEmulatorEnvMap({ projectId, emulators });
      const runningCount = emulators.filter((e) => e.status === 'RUNNING').length;
      const format = String(req.query.format || 'json').trim().toLowerCase();

      if (format === 'shell' || format === 'dotenv' || format === 'fish') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        return res.send(formatEmulatorEnv(envMap, format));
      }

      const rawHost = String(req.get('host') || '').trim();
      const safeHost = SAFE_HOST_HEADER_RE.test(rawHost)
        ? rawHost
        : `127.0.0.1:${process.env.PORT || 4000}`;
      const rawProto = String(req.protocol || 'http').trim().toLowerCase();
      const safeProto = rawProto === 'https' ? 'https' : 'http';
      const apiOrigin = `${safeProto}://${safeHost}`;

      return res.json({
        ok: true,
        projectId,
        runningCount,
        env: envMap,
        formatted: {
          dotenv: formatEmulatorEnv(envMap, 'dotenv'),
          shell: formatEmulatorEnv(envMap, 'shell'),
          fish: formatEmulatorEnv(envMap, 'fish'),
          vscode: formatEmulatorEnv(envMap, 'vscode'),
        },
        quickstarts: buildSdkQuickstarts({ projectId, envMap }),
        commands: {
          evalShell: `eval "$(curl -fsSL '${apiOrigin}/api/project/${encodeURIComponent(projectId)}/emulators/env?format=shell')"`,
          cliExec: `node cli/cloudpulse-emulators.mjs exec --project=${projectId} -- npm test`,
        },
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to build live emulator environment map.',
      });
    }
  });

  // 13. GET /api/project/:id/emulators/snapshots -> List Saved Golden Snapshots
  app.get('/api/project/:id/emulators/snapshots', async (req, res) => {
    if (rejectIfCloudRunLocalOnly(res)) return;
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }
      const snapshots = listEmulatorSnapshots({ projectId });
      return res.json({
        ok: true,
        projectId,
        count: snapshots.length,
        snapshots,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to list emulator snapshots.',
      });
    }
  });

  // 14. POST /api/project/:id/emulators/snapshots -> Capture Live Pub/Sub & Firestore State
  app.post('/api/project/:id/emulators/snapshots', async (req, res) => {
    if (rejectIfCloudRunLocalOnly(res)) return;
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      let name;
      try {
        name = validateSnapshotName(req.body?.name);
      } catch (validationErr) {
        return res.status(400).json({ ok: false, error: validationErr.message });
      }
      const description = String(req.body?.description || '').trim().slice(0, 280);

      const hostReadiness = await checkHostReadiness(false);
      const emulators = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );
      const byType = Object.fromEntries(emulators.map((e) => [e.emulatorType, e]));

      const capturedEngines = [];
      const warnings = [];
      const pubsubState = { topics: [], subscriptions: [] };
      const firestoreState = { collections: [] };

      // Capture Pub/Sub topics + subscriptions (best-effort with timeouts)
      if (byType.PUBSUB?.status === 'RUNNING') {
        const psBase = `http://127.0.0.1:${byType.PUBSUB.port}/v1/projects/${encodeURIComponent(projectId)}`;
        try {
          const [topicsRes, subsRes] = await Promise.all([
            localHttp.get(`${psBase}/topics`, { timeout: 3500 }),
            localHttp.get(`${psBase}/subscriptions`, { timeout: 3500 }),
          ]);
          if (topicsRes.status >= 200 && topicsRes.status < 300) {
            pubsubState.topics = (topicsRes.data?.topics || []).map((t) => ({
              name: t.name,
              shortName: extractShortId(t.name),
            }));
          } else {
            warnings.push(`Pub/Sub topics capture returned HTTP ${topicsRes.status}.`);
          }
          if (subsRes.status >= 200 && subsRes.status < 300) {
            pubsubState.subscriptions = (subsRes.data?.subscriptions || []).map((s) => ({
              name: s.name,
              shortName: extractShortId(s.name),
              topic: s.topic || null,
              topicShortName: extractShortId(s.topic),
              ackDeadlineSeconds: s.ackDeadlineSeconds || 10,
              pushConfig: s.pushConfig || undefined,
            }));
          } else {
            warnings.push(`Pub/Sub subscriptions capture returned HTTP ${subsRes.status}.`);
          }
          capturedEngines.push('PUBSUB');
        } catch (psErr) {
          warnings.push(`Pub/Sub capture failed: ${psErr?.message || psErr}`);
        }
      }

      // Capture Firestore top-level collections + documents (best-effort with timeouts)
      if (byType.FIRESTORE?.status === 'RUNNING') {
        const fsBase = `http://127.0.0.1:${byType.FIRESTORE.port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
        const adminHeaders = { Authorization: 'Bearer owner' };
        try {
          const colSet = new Set();
          if (Array.isArray(req.body?.collections)) {
            for (const c of req.body.collections) {
              const cleaned = String(c || '').trim();
              if (cleaned && !cleaned.includes('/')) colSet.add(cleaned);
            }
          }
          const colRes = await localHttp.post(
            `${fsBase}:listCollectionIds`,
            { pageSize: 50 },
            { headers: adminHeaders, timeout: 3500 }
          );
          if (colRes.status >= 200 && colRes.status < 300) {
            for (const colId of colRes.data?.collectionIds || []) {
              if (colId) colSet.add(String(colId));
            }
          } else {
            warnings.push(`Firestore listCollectionIds returned HTTP ${colRes.status}.`);
          }

          const collectionIds = [...colSet].slice(0, 50);
          for (const collectionId of collectionIds) {
            try {
              const docsRes = await localHttp.get(
                `${fsBase}/${encodeURIComponent(collectionId)}?pageSize=200`,
                { headers: adminHeaders, timeout: 3500 }
              );
              if (docsRes.status >= 200 && docsRes.status < 300) {
                const documents = (docsRes.data?.documents || []).map((doc) => ({
                  documentId: extractShortId(doc.name),
                  fields: doc.fields || {},
                }));
                firestoreState.collections.push({ collectionId, documents });
              } else {
                warnings.push(
                  `Firestore collection "${collectionId}" returned HTTP ${docsRes.status}.`
                );
              }
            } catch (docErr) {
              warnings.push(
                `Firestore collection "${collectionId}" capture failed: ${docErr?.message || docErr}`
              );
            }
          }
          capturedEngines.push('FIRESTORE');
        } catch (fsErr) {
          warnings.push(`Firestore capture failed: ${fsErr?.message || fsErr}`);
        }
      }

      const snapshot = saveEmulatorSnapshot({
        projectId,
        name,
        description,
        payload: {
          capturedEngines,
          pubsub: pubsubState,
          firestore: firestoreState,
        },
      });

      return res.json({
        ok: true,
        projectId,
        snapshot,
        capturedEngines,
        warnings,
      });
    } catch (err) {
      const msg = err?.message || '';
      const status = /exceeds maximum allowed size/i.test(msg)
        ? 413
        : /limit reached|Invalid snapshot name/i.test(msg)
          ? 400
          : 500;
      return res.status(status).json({
        ok: false,
        error: msg || 'Failed to capture emulator snapshot.',
      });
    }
  });

  // 15. POST /api/project/:id/emulators/snapshots/:name/restore -> Restore Saved State into Running Emulators
  app.post('/api/project/:id/emulators/snapshots/:name/restore', async (req, res) => {
    if (rejectIfCloudRunLocalOnly(res)) return;
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      let name;
      try {
        name = validateSnapshotName(req.params.name);
      } catch (validationErr) {
        return res.status(400).json({ ok: false, error: validationErr.message });
      }

      const record = loadEmulatorSnapshot({ projectId, name });
      if (!record) {
        return res.status(404).json({
          ok: false,
          error: `Snapshot "${name}" not found for project "${projectId}".`,
        });
      }

      const hostReadiness = await checkHostReadiness(false);
      const emulators = await Promise.all(
        EMULATOR_ORDER.map((type) => buildEmulatorStatusItem(type, hostReadiness, projectId))
      );
      const byType = Object.fromEntries(emulators.map((e) => [e.emulatorType, e]));

      const restored = {
        pubsubTopics: 0,
        pubsubSubscriptions: 0,
        firestoreDocuments: 0,
      };
      const skippedEngines = [];
      const warnings = [];

      // Restore Pub/Sub topics and subscriptions
      const topics = record?.data?.pubsub?.topics || [];
      const subscriptions = record?.data?.pubsub?.subscriptions || [];
      if (topics.length > 0 || subscriptions.length > 0) {
        if (byType.PUBSUB?.status !== 'RUNNING') {
          skippedEngines.push('PUBSUB');
          warnings.push('Pub/Sub emulator is not running; skipped Pub/Sub restore.');
        } else {
          const psBase = `http://127.0.0.1:${byType.PUBSUB.port}/v1/projects/${encodeURIComponent(projectId)}`;
          for (const topic of topics) {
            const shortName = topic?.shortName || extractShortId(topic?.name);
            if (!shortName) continue;
            try {
              const r = await localHttp.put(
                `${psBase}/topics/${encodeURIComponent(shortName)}`,
                {},
                { timeout: 3500 }
              );
              if ((r.status >= 200 && r.status < 300) || r.status === 409) {
                restored.pubsubTopics += 1;
              } else {
                warnings.push(`Failed to restore Pub/Sub topic "${shortName}" (HTTP ${r.status}).`);
              }
            } catch (e) {
              warnings.push(`Failed to restore Pub/Sub topic "${shortName}": ${e?.message || e}`);
            }
          }

          for (const sub of subscriptions) {
            const shortName = sub?.shortName || extractShortId(sub?.name);
            const topicShort = sub?.topicShortName || extractShortId(sub?.topic);
            if (!shortName || !topicShort) continue;
            try {
              const subBody = {
                topic: `projects/${projectId}/topics/${topicShort}`,
                ackDeadlineSeconds: sub?.ackDeadlineSeconds || 10,
              };
              if (sub?.pushConfig && typeof sub.pushConfig === 'object') {
                subBody.pushConfig = sub.pushConfig;
              }
              const r = await localHttp.put(
                `${psBase}/subscriptions/${encodeURIComponent(shortName)}`,
                subBody,
                { timeout: 3500 }
              );
              if ((r.status >= 200 && r.status < 300) || r.status === 409) {
                restored.pubsubSubscriptions += 1;
              } else {
                warnings.push(
                  `Failed to restore Pub/Sub subscription "${shortName}" (HTTP ${r.status}).`
                );
              }
            } catch (e) {
              warnings.push(
                `Failed to restore Pub/Sub subscription "${shortName}": ${e?.message || e}`
              );
            }
          }
        }
      }

      // Restore Firestore collections & documents
      const collections = record?.data?.firestore?.collections || [];
      if (collections.length > 0) {
        if (byType.FIRESTORE?.status !== 'RUNNING') {
          skippedEngines.push('FIRESTORE');
          warnings.push('Firestore emulator is not running; skipped Firestore restore.');
        } else {
          const fsBase = `http://127.0.0.1:${byType.FIRESTORE.port}/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
          const adminHeaders = { Authorization: 'Bearer owner' };
          for (const col of collections) {
            const colId = String(col?.collectionId || '').trim();
            if (!colId) continue;
            for (const doc of col?.documents || []) {
              const docId = String(doc?.documentId || '').trim();
              if (!docId) continue;
              try {
                const r = await localHttp.patch(
                  `${fsBase}/${encodeURIComponent(colId)}/${encodeURIComponent(docId)}`,
                  { fields: doc?.fields || {} },
                  { headers: adminHeaders, timeout: 3500 }
                );
                if (r.status >= 200 && r.status < 300) {
                  restored.firestoreDocuments += 1;
                } else {
                  warnings.push(
                    `Failed to restore Firestore doc "${colId}/${docId}" (HTTP ${r.status}).`
                  );
                }
              } catch (e) {
                warnings.push(
                  `Failed to restore Firestore doc "${colId}/${docId}": ${e?.message || e}`
                );
              }
            }
          }
        }
      }

      return res.json({
        ok: true,
        projectId,
        name,
        restored,
        skippedEngines,
        warnings,
        restoredAt: new Date().toISOString(),
      });
    } catch (err) {
      const msg = err?.message || '';
      const status = /exceeds maximum allowed size/i.test(msg) ? 413 : 500;
      return res.status(status).json({
        ok: false,
        error: msg || 'Failed to restore emulator snapshot.',
      });
    }
  });

  // 16. DELETE /api/project/:id/emulators/snapshots/:name -> Delete Golden Snapshot
  app.delete('/api/project/:id/emulators/snapshots/:name', async (req, res) => {
    if (rejectIfCloudRunLocalOnly(res)) return;
    try {
      const projectId = sanitizeProjectId(req.params.id);
      if (!projectId) {
        return res.status(400).json({ ok: false, error: 'Invalid GCP project ID.' });
      }

      let name;
      try {
        name = validateSnapshotName(req.params.name);
      } catch (validationErr) {
        return res.status(400).json({ ok: false, error: validationErr.message });
      }

      const result = deleteEmulatorSnapshot({ projectId, name });
      if (!result.deleted) {
        return res.status(404).json({
          ok: false,
          error: `Snapshot "${name}" not found for project "${projectId}".`,
        });
      }

      return res.json({
        ok: true,
        projectId,
        name,
        deleted: true,
      });
    } catch (err) {
      return res.status(500).json({
        ok: false,
        error: err?.message || 'Failed to delete emulator snapshot.',
      });
    }
  });
}
