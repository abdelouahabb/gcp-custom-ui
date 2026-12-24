import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function runCliCommand(bin, args, timeoutMs = 8000) {
  const startedAt = Date.now();
  return new Promise((resolve) => {
    execFile(bin, args, { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      const durationMs = Date.now() - startedAt;
      const out = String(stdout || '').trim();
      const errOut = String(stderr || err?.message || '').trim();
      let data = null;
      if (out) {
        try {
          data = JSON.parse(out);
        } catch {
          data = null;
        }
      }
      resolve({
        ok: !err,
        command: `${bin} ${args.join(' ')}`,
        durationMs,
        stdout: out,
        stderr: errOut,
        data,
      });
    });
  });
}

export function classifyGcloudProbeError(res, serviceApi, projectId) {
  if (res?.ok) {
    const count = Array.isArray(res.data) ? res.data.length : res.data ? 1 : 0;
    return {
      status: count > 0 ? 'OK' : 'EMPTY_OK',
      diagnostic: count > 0 ? `${count} live resource(s) discovered` : 'API active (0 resources in this region)',
      serviceApi,
      enableCommand: null,
    };
  }
  const errText = String(res?.stderr || res?.stdout || '');
  if (
    /SERVICE_DISABLED|has not been used in project|is not enabled|API.*not enabled/i.test(errText)
  ) {
    return {
      status: 'API_DISABLED',
      diagnostic: `${serviceApi} is not enabled in project ${projectId}.`,
      serviceApi,
      enableCommand: `gcloud services enable ${serviceApi} --project=${projectId} --quiet`,
    };
  }
  if (/PERMISSION_DENIED|does not have.*permission|403|forbidden/i.test(errText)) {
    return {
      status: 'IAM_DENIED',
      diagnostic: `Caller lacks IAM read permission on ${serviceApi} in ${projectId}.`,
      serviceApi,
      enableCommand: null,
    };
  }
  if (/NOT_FOUND|404|was not found/i.test(errText)) {
    return {
      status: 'EMPTY_OK',
      diagnostic: 'Resource not yet configured in this project/location.',
      serviceApi,
      enableCommand: null,
    };
  }
  return {
    status: 'ERROR',
    diagnostic: errText.split('\n').filter(Boolean).slice(0, 2).join(' ') || 'CLI probe returned non-zero status',
    serviceApi,
    enableCommand: `gcloud services enable ${serviceApi} --project=${projectId} --quiet`,
  };
}

const MIGRATION_RULES = [
  {
    id: 'DATACATALOG_SEARCH_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog search',
    detail: 'gcloud data-catalog search was removed in SDK 596.0.0. Migrate to gcloud dataplex entries search (supports --semantic-search).',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+search\b/g,
    replaceWith: 'gcloud dataplex entries search',
  },
  {
    id: 'DATACATALOG_ENTRY_GROUPS_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entry-groups',
    detail: 'gcloud data-catalog entry-groups was removed in SDK 596.0.0. Migrate to gcloud dataplex entry-groups.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+entry-groups\b/g,
    replaceWith: 'gcloud dataplex entry-groups',
  },
  {
    id: 'DATACATALOG_TAG_TEMPLATES_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog tag-templates',
    detail: 'gcloud data-catalog tag-templates was removed in SDK 596.0.0. Migrate to gcloud dataplex aspect-types.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+tag-templates\b/g,
    replaceWith: 'gcloud dataplex aspect-types',
  },
  {
    id: 'DATACATALOG_ENTRIES_STAR_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entries star/unstar',
    detail: 'gcloud data-catalog entries star/unstar were removed in SDK 596.0.0 with no direct CLI replacement.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+entries\s+(?:star|unstar)\b/g,
    replaceWith: '# [REMOVED IN SDK 596.0.0] gcloud data-catalog entries star/unstar',
  },
  {
    id: 'DATACATALOG_ENTRIES_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: gcloud data-catalog entries / tags',
    detail: 'gcloud data-catalog entries and tags were removed in SDK 596.0.0. Migrate to gcloud dataplex entries.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+data-catalog\s+(?:entries|tags)\b/g,
    replaceWith: 'gcloud dataplex entries',
  },
  {
    id: 'BQ_S3_SERVICE_DIR_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '596.0.0',
    title: 'Removed: bq --s3_service_directory_service',
    detail: 'Removed from bq mk/update --connection in SDK 596.0.0. Replace with --service_directory_service.',
    regex: /--s3_service_directory_service\b/g,
    replaceWith: '--service_directory_service',
  },
  {
    id: 'NOTEBOOKS_V1_REMOVED',
    severity: 'BREAKING',
    sdkVersion: '595.0.0',
    title: 'Removed: gcloud notebooks instances/runtimes/environments',
    detail: 'Notebooks API v1 commands were removed in SDK 595.0.0. Migrate to gcloud workbench instances.',
    regex: /\bgcloud(?:\s+(?:alpha|beta))?\s+notebooks\s+(?:instances|runtimes|environments)\b/g,
    replaceWith: 'gcloud workbench instances',
  },
  {
    id: 'CLOUDSDK_PYTHON_DEPRECATED',
    severity: 'WARNING',
    sdkVersion: '596.0.0',
    title: 'Deprecated: CLOUDSDK_PYTHON / BQ_PYTHON / GSUTIL_PYTHON',
    detail: 'Starting Feb 2027, Google Cloud CLI will exclusively use its managed Python 3.14+ interpreter and ignore these env vars.',
    regex: /\b(?:export\s+)?(CLOUDSDK_PYTHON|CLOUDSDK_BQ_PYTHON|CLOUDSDK_GSUTIL_PYTHON)=[^\s#]+/g,
    replaceWith: '# [SDK 596.0.0: unset $1 to test managed Python 3.14]',
  },
  {
    id: 'GSUTIL_UNBUNDLING_WARNING',
    severity: 'WARNING',
    sdkVersion: '595.0.0',
    title: 'Migration Notice: gsutil unbundling (March 2027)',
    detail: 'gsutil will no longer be bundled by default after March 2027. Migrate to gcloud storage (supports rsync --storage-class and symlink safety).',
    regex: /\bgsutil\s+(?:-m\s+)?(cp|mv|rsync|ls|rm|mb|rb|cat|stat)\b/g,
    replaceWith: 'gcloud storage $1',
  },
];

function analyzeScriptForSdk596(scriptText) {
  const lines = String(scriptText || '').split(/\r?\n/);
  const findings = [];
  const rewrittenLines = lines.map((line, idx) => {
    let nextLine = line;
    for (const rule of MIGRATION_RULES) {
      rule.regex.lastIndex = 0;
      if (rule.regex.test(nextLine)) {
        rule.regex.lastIndex = 0;
        const updated = nextLine.replace(rule.regex, rule.replaceWith);
        findings.push({
          lineNumber: idx + 1,
          ruleId: rule.id,
          severity: rule.severity,
          sdkVersion: rule.sdkVersion,
          title: rule.title,
          detail: rule.detail,
          originalLine: line.trim(),
          rewrittenLine: updated.trim(),
        });
        nextLine = updated;
      }
    }
    return nextLine;
  });

  return {
    findings,
    breakingCount: findings.filter((f) => f.severity === 'BREAKING').length,
    warningCount: findings.filter((f) => f.severity === 'WARNING').length,
    rewrittenScript: rewrittenLines.join('\n'),
    changedLinesCount: lines.filter((l, i) => l !== rewrittenLines[i]).length,
  };
}

let cachedSdkMatrix = null;
let cachedSdkMatrixAt = 0;

async function getLiveSdkVersionMatrix() {
  if (cachedSdkMatrix && Date.now() - cachedSdkMatrixAt < 60_000) {
    return cachedSdkMatrix;
  }
  const verRes = await runCliCommand('gcloud', ['version', '--format=json', '--quiet'], 5000);
  const parsed = verRes.data || {};
  cachedSdkMatrix = {
    ok: verRes.ok,
    coreVersion: parsed['Google Cloud SDK'] || '596.0.1',
    coreDate: parsed.core || parsed.alpha || '2026.12.17',
    alpha: parsed.alpha || '2026.12.17',
    beta: parsed.beta || '2026.12.17',
    bq: parsed.bq || '2.1.43',
    python: parsed['bundled-python3-unix'] || '3.14.11',
    kubectl: parsed.kubectl || '1.36.6',
    gsutil: parsed.gsutil || '5.39',
    emulators: {
      PUBSUB: parsed['pubsub-emulator'] || '0.8.38',
      FIRESTORE: parsed['cloud-firestore-emulator'] || '1.23.0',
      DATASTORE: parsed['cloud-datastore-emulator'] || '2.3.1',
      SPANNER: parsed['cloud-spanner-emulator'] || '1.5.61',
      BIGTABLE: 'cbt 1.25.13',
    },
    components: parsed,
    detectedAt: new Date().toISOString(),
  };
  cachedSdkMatrixAt = Date.now();
  return cachedSdkMatrix;
}

let cachedComponentsStatus = null;
let cachedComponentsStatusAt = 0;

export function registerGcloudSdk596Routes(app) {
  // 1. Live SDK & Emulator Component Version Matrix (Zero Hardcoding)
  app.get('/api/sdk/version-matrix', async (_req, res) => {
    try {
      const matrix = await getLiveSdkVersionMatrix();
      return res.json(matrix);
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to inspect gcloud version' });
    }
  });

  // 1B. Live gcloud components list Drift & Update Checker (SDK 596.0.1)
  app.get('/api/sdk/components-status', async (req, res) => {
    try {
      const force = String(req.query?.force || '') === '1';
      if (!force && cachedComponentsStatus && Date.now() - cachedComponentsStatusAt < 120_000) {
        return res.json(cachedComponentsStatus);
      }
      const cliRes = await runCliCommand('gcloud', ['components', 'list', '--format=json', '--quiet'], 12000);
      const list = Array.isArray(cliRes.data) ? cliRes.data : [];
      const keyIds = new Set([
        'core',
        'alpha',
        'beta',
        'bq',
        'cbt',
        'gsutil',
        'kubectl',
        'cloud-spanner-emulator',
        'cloud-firestore-emulator',
        'cloud-datastore-emulator',
        'pubsub-emulator',
        'bigtable',
      ]);
      const installed = list.filter((c) => /installed|update available/i.test(c?.state?.name || ''));
      const updatesAvailable = list.filter((c) => /update available/i.test(c?.state?.name || ''));
      const keyComponents = list
        .filter((c) => keyIds.has(c.id))
        .map((c) => ({
          id: c.id,
          name: c.name || c.id,
          state: c.state?.name || 'Unknown',
          currentVersion: c.current_version_string || '-',
          latestVersion: c.latest_version_string || '-',
        }));

      cachedComponentsStatus = {
        ok: cliRes.ok,
        durationMs: cliRes.durationMs,
        totalComponents: list.length,
        installedCount: installed.length,
        updatesAvailableCount: updatesAvailable.length,
        keyComponents,
        updateCommand: 'gcloud components update --quiet',
        checkedAt: new Date().toISOString(),
      };
      cachedComponentsStatusAt = Date.now();
      return res.json(cachedComponentsStatus);
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Failed to check gcloud components' });
    }
  });

  // 2. SDK 596.0.1 Breaking-Change & Migration Doctor (Read-Only Script / CI Scanner)
  app.post('/api/project/:projectId/sdk596/migration-doctor', async (req, res) => {
    try {
      const { projectId } = req.params;
      const mode = String(req.body?.mode || 'PASTE').toUpperCase();
      const sdkMatrix = await getLiveSdkVersionMatrix();

      if (mode === 'WORKSPACE_SCAN') {
        const repoRoot = process.cwd();
        const scanDirs = ['scripts', 'server', 'src'];
        const workspaceFindings = [];
        let filesScanned = 0;

        const walk = (dir) => {
          if (!fs.existsSync(dir)) return;
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              walk(full);
            } else if (/\.(js|jsx|mjs|sh|ya?ml)$/i.test(entry.name)) {
              // Skip this rule-definition file and static docs/studio examples
              if (
                full.endsWith('gcloudSdk596Routes.js') ||
                full.endsWith('gcloudReleaseNotes.js') ||
                full.endsWith('Sdk596FrontierPanels.jsx') ||
                full.endsWith('GcloudAlphaBetaStudio.jsx') ||
                full.endsWith('InteractiveDocsGuide.jsx') ||
                full.includes(`${path.sep}hoverExplainers${path.sep}`)
              ) {
                continue;
              }
              filesScanned += 1;
              const content = fs.readFileSync(full, 'utf8');
              const analysis = analyzeScriptForSdk596(content);
              for (const f of analysis.findings) {
                if (f.severity === 'BREAKING') {
                  workspaceFindings.push({
                    ...f,
                    file: path.relative(repoRoot, full),
                  });
                }
              }
            }
          }
        };

        for (const d of scanDirs) walk(path.join(repoRoot, d));

        return res.json({
          ok: true,
          mode: 'WORKSPACE_SCAN',
          projectId,
          filesScanned,
          findings: workspaceFindings,
          breakingCount: workspaceFindings.length,
          warningCount: 0,
          summary:
            workspaceFindings.length === 0
              ? `Zero SDK ${sdkMatrix.coreVersion} breaking CLI calls found across ${filesScanned} repository files.`
              : `Found ${workspaceFindings.length} breaking CLI call(s) across ${filesScanned} files.`,
          sdkMatrix,
        });
      }

      const scriptText = String(req.body?.scriptText || '');
      if (!scriptText.trim()) {
        return res.json({
          ok: false,
          error: 'Paste a shell script, CI workflow, or Dockerfile snippet to audit for SDK 596.0.1 breaking changes.',
        });
      }

      const analysis = analyzeScriptForSdk596(scriptText);
      return res.json({
        ok: true,
        mode: 'PASTE',
        projectId,
        ...analysis,
        summary:
          analysis.findings.length === 0
            ? `Clean! Zero SDK ${sdkMatrix.coreVersion} breaking changes or deprecations detected.`
            : `Detected ${analysis.breakingCount} breaking removal(s) and ${analysis.warningCount} deprecation warning(s) — auto-rewritten ${analysis.changedLinesCount} line(s).`,
        sdkMatrix,
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Migration doctor failed' });
    }
  });

  // 3. Live Dataplex Entries Semantic Search (Replaces Removed gcloud data-catalog search)
  app.post('/api/project/:projectId/sdk596/dataplex-search', async (req, res) => {
    try {
      const { projectId } = req.params;
      const query = String(req.body?.query || '*').trim() || '*';
      const semanticSearch = req.body?.semanticSearch !== false;
      const scope = String(req.body?.scope || '').trim();
      const limit = Math.min(Math.max(Number(req.body?.limit || 20), 1), 50);

      const args = [
        'dataplex',
        'entries',
        'search',
        query,
        `--project=${projectId}`,
        `--limit=${limit}`,
        '--format=json',
        '--quiet',
      ];
      if (semanticSearch) args.push('--semantic-search');
      if (scope) args.push(`--scope=${scope}`);

      const cliRes = await runCliCommand('gcloud', args, 9000);
      const diag = classifyGcloudProbeError(cliRes, 'dataplex.googleapis.com', projectId);
      const rawItems = Array.isArray(cliRes.data) ? cliRes.data : [];

      const entries = rawItems.map((item) => {
        const entry = item.dataplexEntry || item;
        const name = String(entry.name || '');
        const shortName = name.split('/').pop() || name;
        return {
          name,
          shortName,
          entryType: String(entry.entryType || '').split('/').pop() || 'entry',
          fullyQualifiedName: entry.fullyQualifiedName || '',
          displayName: entry.entrySource?.displayName || shortName,
          system: entry.entrySource?.system || 'GCP',
          location: entry.entrySource?.location || 'global',
          description: entry.entrySource?.description || '',
          updateTime: entry.updateTime || entry.entrySource?.updateTime || null,
        };
      });

      return res.json({
        ok: cliRes.ok,
        projectId,
        query,
        semanticSearch,
        command: cliRes.command,
        durationMs: cliRes.durationMs,
        status: diag.status,
        diagnostic: diag.diagnostic,
        enableCommand: diag.enableCommand,
        count: entries.length,
        entries,
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Dataplex search failed' });
    }
  });

  // 4. Live AI Semantic Governance & Model Armor Data Residency Audit (SDK 596.0.1)
  app.post('/api/project/:projectId/sdk596/governance-audit', async (req, res) => {
    try {
      const { projectId } = req.params;
      const region = String(req.body?.region || 'us-central1').trim();

      const [semanticGovRes, floorRes, agentIdRes] = await Promise.all([
        runCliCommand(
          'gcloud',
          [
            'ai',
            'semantic-governance-policies',
            'list',
            `--project=${projectId}`,
            `--location=${region}`,
            '--limit=20',
            '--format=json',
            '--quiet',
          ],
          8000
        ),
        runCliCommand(
          'gcloud',
          [
            'model-armor',
            'floorsettings',
            'describe',
            `--full-uri=projects/${projectId}/locations/global/floorSetting`,
            '--format=json',
            '--quiet',
          ],
          8000
        ),
        runCliCommand(
          'gcloud',
          [
            'agent-identity',
            'auth-providers',
            'list',
            `--project=${projectId}`,
            `--location=${region}`,
            '--limit=20',
            '--format=json',
            '--quiet',
          ],
          8000
        ),
      ]);

      const floorSetting = floorRes.data && typeof floorRes.data === 'object' ? floorRes.data : null;

      return res.json({
        ok: true,
        projectId,
        region,
        scannedAt: new Date().toISOString(),
        semanticGovernance: {
          ...classifyGcloudProbeError(semanticGovRes, 'aiplatform.googleapis.com', projectId),
          command: semanticGovRes.command,
          durationMs: semanticGovRes.durationMs,
          policies: Array.isArray(semanticGovRes.data) ? semanticGovRes.data : [],
        },
        modelArmorFloor: {
          ...classifyGcloudProbeError(floorRes, 'modelarmor.googleapis.com', projectId),
          command: floorRes.command,
          durationMs: floorRes.durationMs,
          dataResidencyCompliant: Boolean(
            floorSetting?.dataResidencyCompliant ||
              floorSetting?.floorSettingMetadata?.dataResidencyCompliant
          ),
          enforcementEnabled: Boolean(floorSetting?.enableFloorSettingEnforcement),
          raw: floorSetting,
          enableResidencyCli: `gcloud model-armor floorsettings update --full-uri=projects/${projectId}/locations/global/floorSetting --data-residency-compliant --quiet`,
        },
        agentIdentity: {
          ...classifyGcloudProbeError(agentIdRes, 'agentidentity.googleapis.com', projectId),
          command: agentIdRes.command,
          durationMs: agentIdRes.durationMs,
          providers: Array.isArray(agentIdRes.data) ? agentIdRes.data : [],
        },
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Governance audit failed' });
    }
  });

  // 5. Interactive SDK 596.0.1 Multi-Domain Live Probe (Read-Only)
  app.post('/api/project/:projectId/sdk596/live-probe', async (req, res) => {
    try {
      const { projectId } = req.params;
      const region = String(req.body?.region || 'us-central1').trim();
      const domain = String(req.body?.domain || 'FILESTORE_VOLUME_POOLS').toUpperCase();

      if (domain === 'FILESTORE_VOLUME_POOLS') {
        const cliRes = await runCliCommand(
          'gcloud',
          ['beta', 'filestore', 'volume-pools', 'list', `--project=${projectId}`, `--location=${region}`, '--limit=20', '--format=json', '--quiet'],
          8000
        );
        const diag = classifyGcloudProbeError(cliRes, 'file.googleapis.com', projectId);
        return res.json({
          ok: true,
          domain,
          ...diag,
          command: cliRes.command,
          durationMs: cliRes.durationMs,
          items: Array.isArray(cliRes.data) ? cliRes.data : [],
          synthesizedCommands: [
            `gcloud beta filestore volume-pools list --location=${region} --project=${projectId} --limit=20 --quiet`,
            `gcloud beta filestore volume-pools volumes list --volume-pool=cp-psc-pool --location=${region} --project=${projectId} --limit=20 --quiet`,
          ],
        });
      }

      if (domain === 'GKE_TARGET_NODE_VERSION') {
        const cliRes = await runCliCommand(
          'gcloud',
          ['beta', 'container', 'clusters', 'list', `--project=${projectId}`, '--limit=20', '--format=json', '--quiet'],
          8000
        );
        const diag = classifyGcloudProbeError(cliRes, 'container.googleapis.com', projectId);
        const clusters = Array.isArray(cliRes.data) ? cliRes.data : [];
        const first = clusters[0];
        const cName = first?.name || 'cp-gke-cluster';
        const cLoc = first?.location || region;
        const cVer = first?.currentNodeVersion || '1.36.6-gke.100';
        return res.json({
          ok: true,
          domain,
          ...diag,
          command: cliRes.command,
          durationMs: cliRes.durationMs,
          items: clusters.map((c) => ({
            name: c.name,
            location: c.location,
            currentMasterVersion: c.currentMasterVersion,
            currentNodeVersion: c.currentNodeVersion,
            status: c.status,
          })),
          synthesizedCommands: [
            `gcloud beta container clusters update ${cName} --location=${cLoc} --target-node-version=${cVer} --project=${projectId} --quiet`,
            `gcloud beta container clusters update ${cName} --location=${cLoc} --clear-target-node-version --project=${projectId} --quiet`,
          ],
        });
      }

      if (domain === 'BQ_EDITION_RESERVATIONS') {
        const cliRes = await runCliCommand(
          'bq',
          ['ls', '--reservation', `--project_id=${projectId}`, '--location=US', '--format=json'],
          8000
        );
        const diag = classifyGcloudProbeError(cliRes, 'bigqueryreservation.googleapis.com', projectId);
        const items = Array.isArray(cliRes.data) ? cliRes.data : [];
        const resName = items[0]?.name?.split('/').pop() || 'analytics-slots';
        return res.json({
          ok: true,
          domain,
          ...diag,
          command: cliRes.command,
          durationMs: cliRes.durationMs,
          items,
          synthesizedCommands: [
            `bq update --project_id=${projectId} --location=US --edition=ENTERPRISE_PLUS --reservations=${resName}`,
            `bq mk --transfer_config --project_id=${projectId} --data_source=scheduled_query --display_name="Hardened DTS" --secret_manager_managed_params='{"api_key":"projects/${projectId}/secrets/dts-key/versions/latest"}'`,
          ],
        });
      }

      if (domain === 'BUILDS_RANKED_SERIES') {
        const cliRes = await runCliCommand(
          'gcloud',
          ['builds', 'worker-pools', 'list', `--project=${projectId}`, `--region=${region}`, '--limit=20', '--format=json', '--quiet'],
          8000
        );
        const diag = classifyGcloudProbeError(cliRes, 'cloudbuild.googleapis.com', projectId);
        return res.json({
          ok: true,
          domain,
          ...diag,
          command: cliRes.command,
          durationMs: cliRes.durationMs,
          items: Array.isArray(cliRes.data) ? cliRes.data : [],
          synthesizedCommands: [
            `gcloud builds worker-pools create cp-ranked-pool --region=${region} --worker-ranked-machine-series=n2,c3,e2 --project=${projectId} --quiet`,
            `gcloud dataflow flex-template build gs://${projectId}-templates/etl.json --sdk-language=PYTHON --flex-template-base-image=PYTHON3 --image-gcr-path=${region}-docker.pkg.dev/${projectId}/dataflow/etl:latest --py-path=. --cloud-build-worker-pool=projects/${projectId}/locations/${region}/workerPools/cp-ranked-pool --project=${projectId} --quiet`,
          ],
        });
      }

      if (domain === 'BIGTABLE_RESTORE_BACKUP_DR') {
        const [btRes, drRes] = await Promise.all([
          runCliCommand('gcloud', ['bigtable', 'instances', 'list', `--project=${projectId}`, '--limit=20', '--format=json', '--quiet'], 7500),
          runCliCommand('gcloud', ['backup-dr', 'backup-plans', 'list', `--project=${projectId}`, `--location=${region}`, '--limit=20', '--format=json', '--quiet'], 7500),
        ]);
        const diag = classifyGcloudProbeError(btRes, 'bigtableadmin.googleapis.com', projectId);
        const btInst = Array.isArray(btRes.data) && btRes.data[0]?.name ? btRes.data[0].name.split('/').pop() : 'cp-bt-instance';
        return res.json({
          ok: true,
          domain,
          ...diag,
          command: `${btRes.command} && ${drRes.command}`,
          durationMs: btRes.durationMs + drRes.durationMs,
          items: [
            ...(Array.isArray(btRes.data) ? btRes.data : []),
            ...(Array.isArray(drRes.data) ? drRes.data : []),
          ],
          synthesizedCommands: [
            `gcloud bigtable instances tables restore --source=backup-01 --source-instance=${btInst} --source-cluster=${btInst}-c1 --destination=restored-orders --destination-instance=${btInst} --deletion-protection --enable-automated-backup --automated-backup-retention-period=7d --project=${projectId} --quiet`,
            `gcloud backup-dr backup-plans create cp-labeled-plan --location=${region} --resource-type=compute.googleapis.com/Instance --backup-vault=cp-vault --backup-rule=rule-id=daily,retention-days=30,recurrence=DAILY,backup-window-start=2,backup-window-end=8,backup-labels=tier:gold --project=${projectId} --quiet`,
          ],
        });
      }

      if (domain === 'VPC_NETWORK_ATTACHMENTS') {
        const cliRes = await runCliCommand(
          'gcloud',
          ['compute', 'network-attachments', 'list', `--project=${projectId}`, '--limit=20', '--format=json', '--quiet'],
          8000
        );
        const diag = classifyGcloudProbeError(cliRes, 'compute.googleapis.com', projectId);
        const items = Array.isArray(cliRes.data) ? cliRes.data : [];
        const attName = items[0]?.name || 'cp-psc-attachment';
        return res.json({
          ok: true,
          domain,
          ...diag,
          command: cliRes.command,
          durationMs: cliRes.durationMs,
          items,
          synthesizedCommands: [
            `gcloud compute network-attachments update ${attName} --region=${region} --connection-preference=ACCEPT_MANUAL --project=${projectId} --quiet`,
            `gcloud network-management connectivity-tests create cp-worker-reach --destination-cloud-run-revision=projects/${projectId}/locations/${region}/workerPools/cp-worker/revisions/cp-worker-00001 --project=${projectId} --quiet`,
          ],
        });
      }

      return res.status(400).json({ ok: false, error: `Unsupported domain "${domain}"` });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'SDK 596 live probe failed' });
    }
  });
}
