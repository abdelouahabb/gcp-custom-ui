#!/usr/bin/env node
/**
 * CloudPulse 2026 — Local Emulators Developer Bridge CLI
 * Pure Node ESM, zero external dependencies.
 *
 * Subcommands:
 *   env  [--project=<id>] [--format=shell|dotenv|fish|json|vscode] [--api=http://127.0.0.1:4000]
 *   exec [--project=<id>] [--snapshot=<name>] [--api=http://127.0.0.1:4000] -- <cmd> [args...]
 *   --help
 */

import { spawn } from 'node:child_process';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const DEFAULT_API_BASE = 'http://127.0.0.1:4000';
const ALLOWED_FORMATS = new Set(['shell', 'dotenv', 'fish', 'json', 'vscode']);
const LOCALHOST_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export const ALLOWED_EMULATOR_ENV_KEYS = new Set([
  'GOOGLE_CLOUD_PROJECT',
  'GCLOUD_PROJECT',
  'FIRESTORE_EMULATOR_HOST',
  'PUBSUB_EMULATOR_HOST',
  'DATASTORE_EMULATOR_HOST',
  'SPANNER_EMULATOR_HOST',
  'BIGTABLE_EMULATOR_HOST',
  'DATABASE_URL',
]);

/**
 * Validates the CloudPulse API base URL against SSRF / arbitrary host access.
 * Only http(s) loopback URLs are permitted unless `allowRemote` is explicitly enabled.
 */
export function validateApiBaseUrl(rawUrl, { allowRemote = false } = {}) {
  const trimmed = String(rawUrl || DEFAULT_API_BASE).trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid --api URL "${trimmed}". Expected an http:// or https:// URL.`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(
      `Unsupported --api URL protocol "${parsed.protocol}". Only http: and https: are allowed.`
    );
  }
  if (parsed.username || parsed.password) {
    throw new Error('Invalid --api URL: embedded credentials are not allowed.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (!allowRemote && !LOCALHOST_HOSTNAMES.has(hostname)) {
    throw new Error(
      `Refusing non-loopback --api host "${parsed.hostname}". Use 127.0.0.1, localhost, or ::1 (or pass --allow-remote-api to opt in).`
    );
  }
  const cleanPath = parsed.pathname.replace(/\/+$/, '');
  return `${parsed.origin}${cleanPath}`;
}

/**
 * Restricts environment variables injected into `exec` child processes to the
 * known Google Cloud emulator allowlist.
 */
export function filterEmulatorEnvMap(rawEnv) {
  const safeEnv = {};
  if (!rawEnv || typeof rawEnv !== 'object') return safeEnv;
  for (const [key, value] of Object.entries(rawEnv)) {
    if (ALLOWED_EMULATOR_ENV_KEYS.has(key) && typeof value === 'string') {
      safeEnv[key] = value;
    }
  }
  return safeEnv;
}

export function getHelpText() {
  return [
    'CloudPulse Local Emulators Developer Bridge CLI',
    '',
    'Usage:',
    '  cloudpulse-emulators env  [--project=<id>] [--format=shell|dotenv|fish|json|vscode] [--api=<url>]',
    '  cloudpulse-emulators exec [--project=<id>] [--snapshot=<name>] [--api=<url>] -- <cmd> [args...]',
    '  cloudpulse-emulators --help',
    '',
    'Options:',
    '  --project=<id>       GCP project ID (defaults to GOOGLE_CLOUD_PROJECT / GCLOUD_PROJECT)',
    '  --format=<fmt>       Output format for `env`: shell | dotenv | fish | json | vscode (default: dotenv)',
    '  --snapshot=<name>    Restore named golden snapshot before running <cmd> in `exec`',
    `  --api=<url>          CloudPulse backend base URL (default: ${DEFAULT_API_BASE}; localhost only)`,
    '  --allow-remote-api   Explicitly opt in to a non-loopback --api URL',
    '  -h, --help           Show this help message',
    '',
    'Examples:',
    '  # Inject live running emulator vars into your current bash/zsh shell:',
    '  eval "$(node cli/cloudpulse-emulators.mjs env --project=my-gcp-project --format=shell)"',
    '',
    '  # Write a .env.emulators file:',
    '  node cli/cloudpulse-emulators.mjs env --project=my-gcp-project --format=dotenv > .env.emulators',
    '',
    '  # Run your test suite against live emulators with zero config:',
    '  node cli/cloudpulse-emulators.mjs exec --project=my-gcp-project -- npm test',
    '',
    '  # Restore a golden snapshot first, then run pytest:',
    '  node cli/cloudpulse-emulators.mjs exec --project=my-gcp-project --snapshot=seed-v1 -- pytest',
    '',
  ].join('\n');
}

export function parseCliArgs(argv = []) {
  const args = Array.isArray(argv) ? [...argv] : [];
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h' || args[0] === 'help') {
    return { command: 'help', flags: {}, execCmd: [] };
  }

  const command = args[0];
  const rest = args.slice(1);
  const sepIdx = rest.indexOf('--');
  const flagTokens = sepIdx >= 0 ? rest.slice(0, sepIdx) : rest;
  const execCmd = sepIdx >= 0 ? rest.slice(sepIdx + 1) : [];

  const flags = {
    project: process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || '',
    format: 'dotenv',
    snapshot: '',
    api: process.env.CLOUDPULSE_API_URL || DEFAULT_API_BASE,
    allowRemoteApi: false,
    help: false,
  };

  for (let i = 0; i < flagTokens.length; i += 1) {
    const token = flagTokens[i];
    if (token === '--help' || token === '-h') {
      flags.help = true;
      continue;
    }
    if (token === '--allow-remote-api') {
      flags.allowRemoteApi = true;
      continue;
    }
    if (token.startsWith('--project=')) {
      flags.project = token.slice('--project='.length).trim();
    } else if (token === '--project' && flagTokens[i + 1]) {
      flags.project = flagTokens[++i].trim();
    } else if (token.startsWith('--format=')) {
      flags.format = token.slice('--format='.length).trim().toLowerCase();
    } else if (token === '--format' && flagTokens[i + 1]) {
      flags.format = flagTokens[++i].trim().toLowerCase();
    } else if (token.startsWith('--snapshot=')) {
      flags.snapshot = token.slice('--snapshot='.length).trim();
    } else if (token === '--snapshot' && flagTokens[i + 1]) {
      flags.snapshot = flagTokens[++i].trim();
    } else if (token.startsWith('--api=')) {
      flags.api = token.slice('--api='.length).trim();
    } else if (token === '--api' && flagTokens[i + 1]) {
      flags.api = flagTokens[++i].trim();
    }
  }

  flags.api = String(flags.api || DEFAULT_API_BASE).replace(/\/+$/, '');
  return { command, flags, execCmd };
}

async function resolveProjectId(flags) {
  if (flags.project) return flags.project;
  // Best-effort lookup from CloudPulse backend active projects list
  try {
    const resp = await fetch(`${flags.api}/api/projects`, {
      signal: AbortSignal.timeout(3000),
    });
    if (resp.ok) {
      const data = await resp.json();
      const first =
        data?.activeProject ||
        data?.defaultProject ||
        (Array.isArray(data?.projects) && (data.projects[0]?.projectId || data.projects[0])) ||
        '';
      if (typeof first === 'string' && first.trim()) {
        return first.trim();
      }
    }
  } catch {
    // fallback to explicit error below
  }
  throw new Error(
    'Missing --project=<id> (and GOOGLE_CLOUD_PROJECT is not set). Pass --project=<your-gcp-project>.'
  );
}

async function handleEnvCommand(flags) {
  const format = flags.format || 'dotenv';
  if (!ALLOWED_FORMATS.has(format)) {
    throw new Error(
      `Unsupported --format="${format}". Expected one of: shell, dotenv, fish, json, vscode.`
    );
  }
  const projectId = await resolveProjectId(flags);
  const queryFormat = format === 'vscode' ? 'json' : format;
  const url = `${flags.api}/api/project/${encodeURIComponent(projectId)}/emulators/env?format=${encodeURIComponent(queryFormat)}`;

  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Failed to fetch emulator env (HTTP ${resp.status}): ${errText.slice(0, 300)}`);
  }

  if (format === 'shell' || format === 'dotenv' || format === 'fish') {
    const text = await resp.text();
    process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
    return 0;
  }

  const data = await resp.json();
  if (format === 'vscode') {
    const out = data?.formatted?.vscode || `"env": ${JSON.stringify(data?.env || {}, null, 2)}`;
    process.stdout.write(`${out}\n`);
    return 0;
  }

  process.stdout.write(`${JSON.stringify(data?.env || {}, null, 2)}\n`);
  return 0;
}

async function handleExecCommand(flags, execCmd) {
  if (!Array.isArray(execCmd) || execCmd.length === 0) {
    throw new Error(
      'Missing command after "--". Example: node cli/cloudpulse-emulators.mjs exec --project=<id> -- npm test'
    );
  }

  const projectId = await resolveProjectId(flags);
  const envUrl = `${flags.api}/api/project/${encodeURIComponent(projectId)}/emulators/env?format=json`;
  const envResp = await fetch(envUrl, { signal: AbortSignal.timeout(8000) });
  if (!envResp.ok) {
    const errText = await envResp.text().catch(() => '');
    throw new Error(
      `Failed to fetch emulator env (HTTP ${envResp.status}): ${errText.slice(0, 300)}`
    );
  }
  const envData = await envResp.json();
  const emulatorEnv = filterEmulatorEnvMap(envData?.env);

  if (flags.snapshot) {
    const restoreUrl = `${flags.api}/api/project/${encodeURIComponent(projectId)}/emulators/snapshots/${encodeURIComponent(flags.snapshot)}/restore`;
    const restoreResp = await fetch(restoreUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(15000),
    });
    if (!restoreResp.ok) {
      const errText = await restoreResp.text().catch(() => '');
      throw new Error(
        `Failed to restore snapshot "${flags.snapshot}" (HTTP ${restoreResp.status}): ${errText.slice(0, 300)}`
      );
    }
  }

  const [cmd, ...cmdArgs] = execCmd;
  return await new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, {
      stdio: 'inherit',
      env: {
        ...process.env,
        ...emulatorEnv,
      },
    });

    const onSigInt = () => child.kill('SIGINT');
    const onSigTerm = () => child.kill('SIGTERM');
    process.on('SIGINT', onSigInt);
    process.on('SIGTERM', onSigTerm);

    const cleanup = () => {
      process.off('SIGINT', onSigInt);
      process.off('SIGTERM', onSigTerm);
    };

    child.on('error', (err) => {
      cleanup();
      process.stderr.write(`[cloudpulse-emulators] Failed to spawn "${cmd}": ${err.message}\n`);
      resolve(127);
    });

    child.on('exit', (code, signal) => {
      cleanup();
      if (typeof code === 'number') {
        resolve(code);
      } else if (signal) {
        resolve(128);
      } else {
        resolve(1);
      }
    });
  });
}

export async function runCli(argv = process.argv.slice(2)) {
  const { command, flags, execCmd } = parseCliArgs(argv);

  if (command === 'help' || flags.help) {
    process.stdout.write(getHelpText());
    return 0;
  }

  if (command === 'env') {
    flags.api = validateApiBaseUrl(flags.api, { allowRemote: flags.allowRemoteApi });
    return await handleEnvCommand(flags);
  }

  if (command === 'exec') {
    flags.api = validateApiBaseUrl(flags.api, { allowRemote: flags.allowRemoteApi });
    return await handleExecCommand(flags, execCmd);
  }

  process.stderr.write(
    `[cloudpulse-emulators] Unknown command "${command}". Run with --help for usage.\n`
  );
  return 2;
}

let isDirectEntry = false;
if (process.argv[1]) {
  try {
    isDirectEntry =
      realpathSync(fileURLToPath(import.meta.url)) ===
      realpathSync(path.resolve(process.argv[1]));
  } catch {
    isDirectEntry =
      fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
  }
}

if (isDirectEntry) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exit(code);
    })
    .catch((err) => {
      process.stderr.write(`[cloudpulse-emulators] Error: ${err?.message || err}\n`);
      process.exit(1);
    });
}
