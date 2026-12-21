import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import net from 'node:net';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

function cloudpulseBackendWatchdogPlugin({ backendHost, backendPort, enabled }) {
  let backendProc = null;
  let terminatingPromise = null;
  let checking = false;
  let restartTimer = null;
  let restartSeq = 0;
  let viteServerRef = null;
  const serverDir = path.resolve(process.cwd(), 'server');
  const serverScript = path.join(serverDir, 'index.js');

  const isPortInUse = () =>
    new Promise((resolve) => {
      const sock = new net.Socket();
      sock.setTimeout(350);
      sock.once('connect', () => {
        sock.destroy();
        resolve(true);
      });
      const onFree = () => {
        sock.destroy();
        resolve(false);
      };
      sock.once('error', onFree);
      sock.once('timeout', onFree);
      sock.connect(backendPort, backendHost);
    });

  const terminateBackendProcess = (graceMs = 1500) => {
    if (terminatingPromise) {
      return terminatingPromise;
    }
    const proc = backendProc;
    backendProc = null;
    if (!proc || proc.exitCode !== null) {
      return Promise.resolve();
    }
    terminatingPromise = new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(killTimer);
        resolve();
      };
      const killTimer = setTimeout(() => {
        try {
          if (proc.exitCode === null) {
            proc.kill('SIGKILL');
          }
        } catch {
          // ignore
        }
        done();
      }, graceMs);
      killTimer.unref?.();

      proc.once('exit', done);
      try {
        proc.kill('SIGTERM');
      } catch {
        done();
      }
    }).finally(() => {
      terminatingPromise = null;
    });
    return terminatingPromise;
  };

  const waitForBackendReadyAndReload = (expectedProc, attemptsLeft = 25) => {
    if (attemptsLeft <= 0) return;
    if (expectedProc && expectedProc.exitCode !== null) return;
    const sock = new net.Socket();
    sock.setTimeout(350);
    sock.once('connect', () => {
      sock.destroy();
      if (expectedProc && expectedProc.exitCode !== null) return;
      if (viteServerRef?.ws) {
        console.log(
          ` [CloudPulse Auto-Heal] Backend ready on ${backendHost}:${backendPort} — reloading browser...`
        );
        viteServerRef.ws.send({ type: 'full-reload', path: '*' });
      }
    });
    const retry = () => {
      sock.destroy();
      setTimeout(() => waitForBackendReadyAndReload(expectedProc, attemptsLeft - 1), 250);
    };
    sock.once('error', retry);
    sock.once('timeout', retry);
    sock.connect(backendPort, backendHost);
  };

  const startBackendProcess = (notifyBrowser = false) => {
    if (backendProc && backendProc.exitCode === null) return;
    console.log(
      ` [CloudPulse Auto-Heal] Starting server/index.js on ${backendHost}:${backendPort}...`
    );
    const startedAt = Date.now();
    const proc = spawn(process.execPath, [serverScript], {
      cwd: process.cwd(),
      stdio: 'inherit',
      env: {
        ...process.env,
        PORT: String(backendPort),
        BACKEND_HOST: String(backendHost),
      },
    });
    backendProc = proc;
    proc.on('exit', (code) => {
      if (backendProc === proc) {
        backendProc = null;
      }
      if (code && code !== 0 && Date.now() - startedAt < 2500) {
        isPortInUse().then((inUse) => {
          if (inUse) {
            console.warn(
              ` [CloudPulse Auto-Heal] WARNING: server/index.js exited (code ${code}) while ${backendHost}:${backendPort} is already open. An external/orphan process owns port ${backendPort} and may be serving stale code — stop it to restore managed hot-reload.`
            );
          }
        });
      }
    });
    if (notifyBrowser) {
      setTimeout(() => waitForBackendReadyAndReload(proc, 25), 300);
    }
  };

  const restartBackendProcess = async (reason = 'startup', notifyBrowser = false) => {
    const seq = ++restartSeq;
    console.log(
      ` [CloudPulse Auto-Heal] Restarting Express backend (${reason})...`
    );
    await terminateBackendProcess(1500);
    if (seq !== restartSeq) return;
    if (await isPortInUse()) {
      console.warn(
        ` [CloudPulse Auto-Heal] WARNING: ${backendHost}:${backendPort} is already owned by an external/orphan process (skipped spawn during "${reason}"). Stop the external process if you want Vite to hot-reload server/index.js.`
      );
      return;
    }
    startBackendProcess(notifyBrowser);
  };

  const scheduleRestart = (changedFile) => {
    if (restartTimer) clearTimeout(restartTimer);
    restartTimer = setTimeout(() => {
      restartTimer = null;
      restartBackendProcess(`changed server/${changedFile}`, true);
    }, 400);
  };

  const ensureBackendRunning = () => {
    if (!enabled || checking || restartTimer) return;
    checking = true;
    const socket = new net.Socket();
    socket.setTimeout(600);
    socket.once('connect', () => {
      socket.destroy();
      checking = false;
    });
    const spawnIfDown = () => {
      socket.destroy();
      checking = false;
      startBackendProcess(false);
    };
    socket.once('error', spawnIfDown);
    socket.once('timeout', spawnIfDown);
    socket.connect(backendPort, backendHost);
  };

  return {
    name: 'cloudpulse-backend-watchdog',
    configureServer(server) {
      if (!enabled) return;
      viteServerRef = server;
      try {
        const staleDist = path.resolve(process.cwd(), 'dist');
        if (fs.existsSync(staleDist)) {
          fs.rmSync(staleDist, { recursive: true, force: true });
        }
      } catch {
        // ignore
      }
      restartBackendProcess('vite startup', true);
      const timer = setInterval(ensureBackendRunning, 4000);
      let dirWatcher = null;
      try {
        dirWatcher = fs.watch(serverDir, (_eventType, filename) => {
          if (filename && /\.m?js$/i.test(String(filename))) {
            scheduleRestart(String(filename));
          }
        });
      } catch {
        fs.watchFile(serverScript, { interval: 1000 }, (curr, prev) => {
          if (curr.mtimeMs !== prev.mtimeMs) {
            scheduleRestart('index.js');
          }
        });
      }
      server.httpServer?.once('close', () => {
        clearInterval(timer);
        if (restartTimer) clearTimeout(restartTimer);
        if (dirWatcher) dirWatcher.close();
        fs.unwatchFile(serverScript);
        void terminateBackendProcess(1500);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendHost = env.BACKEND_HOST || process.env.BACKEND_HOST || '127.0.0.1';
  const backendPort = Number(
    env.BACKEND_PORT || process.env.BACKEND_PORT || env.PORT || process.env.PORT || 4000
  );
  const proxyTarget =
    env.VITE_API_PROXY_TARGET ||
    process.env.VITE_API_PROXY_TARGET ||
    `http://${backendHost}:${backendPort}`;
  const frontendPort = Number(env.VITE_PORT || process.env.VITE_PORT || 5173);
  const frontendHost = env.VITE_HOST || process.env.VITE_HOST || '0.0.0.0';
  const autoStartBackend =
    String(env.VITE_AUTO_START_BACKEND ?? process.env.VITE_AUTO_START_BACKEND ?? 'true') !==
    'false';

  return {
    plugins: [
      react(),
      cloudpulseBackendWatchdogPlugin({
        backendHost,
        backendPort,
        enabled: autoStartBackend,
      }),
    ],
    server: {
      port: frontendPort,
      host: frontendHost,
      watch: {
        ignored: ['**/dist/**', '**/.git/**'],
      },
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          ws: true,
        },
      },
    },
    build: {
      chunkSizeWarningLimit: 1100,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('zrender')) {
                return 'vendor-zrender';
              }
              if (id.includes('echarts')) {
                return 'vendor-echarts';
              }
              if (id.includes('@xterm')) {
                return 'vendor-xterm';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-lucide';
              }
              if (
                id.includes('/react/') ||
                id.includes('/react-dom/') ||
                id.includes('/scheduler/')
              ) {
                return 'vendor-react';
              }
              return 'vendor-core';
            }
            if (id.includes('src/utils/destructiveGatekeeper')) {
              return 'core-gatekeeper';
            }
            if (
              id.includes('src/components/AutonomousCloudSocStudio') ||
              id.includes('src/components/GoogleCloudRemoteMcpStudio') ||
              id.includes('src/components/McpSwaggerOpenApiStudio') ||
              id.includes('src/components/McpGeminiArchitectPanel') ||
              id.includes('src/components/SreWarRoomPerimeterStudio')
            ) {
              return 'studio-soc-mcp';
            }
            const hoverPartMatch = id.match(/src\/data\/hoverExplainers\/(part[^/.]+)/);
            if (hoverPartMatch) {
              return `hover-explainers-${hoverPartMatch[1].toLowerCase()}`;
            }
            if (
              id.includes('src/components/InnovationHoverExplainer') ||
              id.includes('src/data/hoverExplainers')
            ) {
              return 'core-hover-explainers';
            }
            if (
              id.includes('src/components/GcloudAlphaBetaStudio') ||
              id.includes('src/components/Sdk596FrontierPanels')
            ) {
              return 'studio-gcloud-cli-lab';
            }
            if (
              id.includes('src/components/FivePersonaCommandCenter') ||
              id.includes('src/components/Startup10xMentorStudio')
            ) {
              return 'studio-persona-frontier';
            }
            if (id.includes('src/components/AwsAzureEnvySuiteStudio')) {
              return 'studio-multi-cloud-parity';
            }
            if (id.includes('vite/preload-helper')) {
              return 'vendor-core';
            }
            if (
              id.includes('src/context/') ||
              id.includes('src/utils/burnRate') ||
              id.includes('src/utils/urlRouter') ||
              id.includes('src/data/studioRegistry') ||
              id.includes('src/components/GcpProductIcons') ||
              id.includes('src/components/OrbitalControlPlaneDrawer') ||
              id.includes('src/components/GdeStreamerPrivacyShield') ||
              id.includes('src/components/LiveSpendingRadarPopover') ||
              id.includes('src/components/StudioWorkspaceTabs') ||
              id.includes('src/components/StudioErrorBoundary') ||
              id.includes('src/components/ZeroSniffingWebCryptoEnclaveBar') ||
              id.includes('src/components/MermaidArchitectureDiagram') ||
              id.includes('src/components/ui/StudioPrimitives')
            ) {
              return 'core-shared-widgets';
            }
            if (
              id.includes('src/components/GlobalNetworkWorldMap') ||
              id.includes('src/data/worldMapGeoPaths')
            ) {
              return 'studio-global-map';
            }
            if (
              id.includes('src/components/AlloyDbMasteryStudio') ||
              id.includes('src/components/AlloyDbCloudRunBridgePanel') ||
              id.includes('src/components/AlloyDbDbaasWorkbench') ||
              id.includes('src/components/AlloyDbBigQueryBridgePanel')
            ) {
              return 'studio-alloydb';
            }
            if (
              id.includes('src/components/XtermWebSshTerminal') ||
              id.includes('src/components/GcsObjectWorkbench')
            ) {
              return 'studio-xterm-gcs';
            }
            if (
              id.includes('src/components/LocalCloudEmulatorsStudio') ||
              id.includes('src/components/CloudFlightDeckNexusStudio') ||
              id.includes('src/components/OpsFrontierPanels') ||
              id.includes('src/components/CloudRecycleBinStudio')
            ) {
              return 'studio-nexus-emulators';
            }
            if (
              id.includes('src/components/IcebergLakehousePlaybookMatrix') ||
              id.includes('src/components/DataFabricMeshBridge') ||
              id.includes('src/components/BigQueryPropertyGraphWorkbench') ||
              id.includes('src/components/BigQueryDataLineagePanel')
            ) {
              return 'studio-lakehouse-fabric';
            }
            if (
              id.includes('src/components/SccVulnerabilityMissionControl') ||
              id.includes('src/components/AgenticIncidentCommanderPanel') ||
              id.includes('src/components/SovereignComplianceBlueprintCompiler') ||
              id.includes('src/components/AutonomousFinOpsAutopilotMatrix') ||
              id.includes('src/components/LoggingFinOpsAuditorPanel') ||
              id.includes('src/components/FinOpsZombieExecutorPanel') ||
              id.includes('src/components/IamPamGovernancePanel') ||
              id.includes('src/components/SreSliSloCockpitPanel')
            ) {
              return 'studio-wave27-governance';
            }
            if (
              id.includes('src/components/EnterpriseStackPipelineBar') ||
              id.includes('src/components/DataLakehouseAiPipelineBar') ||
              id.includes('src/components/MultiCloudGlobalParityPipelineBar') ||
              id.includes('src/components/GitOpsReleaseFactoryPipelineBar') ||
              id.includes('src/components/SecOpsSreForensicsPipelineBar') ||
              id.includes('src/components/FinOpsCostKillPipelineBar') ||
              id.includes('src/components/OltpDatabaseContinuityBar') ||
              id.includes('src/components/StudioGcpAdvantageBar') ||
              id.includes('src/components/PersonaContextualHelper')
            ) {
              return 'studio-pipeline-bars';
            }
            if (id.includes('src/components/ResourceProvisionModal')) {
              return 'studio-provision-modal';
            }
            if (id.includes('src/components/CloudRunFleetManager')) {
              return 'studio-cloudrun';
            }
            if (
              id.includes('src/components/DataEngineeringStudio') ||
              id.includes('src/components/ManagedSparkStudio')
            ) {
              return 'studio-data-engineering';
            }
            if (
              id.includes('src/components/BigQueryStudio') ||
              id.includes('src/components/BigLakeIcebergStudio')
            ) {
              return 'studio-bigquery-biglake';
            }
            if (
              id.includes('src/components/CloudFunctionsEventarcStudio') ||
              id.includes('src/components/SovereignTimeMachineIamStudio')
            ) {
              return 'studio-functions-iam';
            }
            if (
              id.includes('src/components/BillingAccountCreditGuardian') ||
              id.includes('src/components/EmergencyApiKillSwitch')
            ) {
              return 'studio-billing-finops';
            }
            if (
              id.includes('src/components/LogStreamerAndShell') ||
              id.includes('src/components/InteractiveDocsGuide')
            ) {
              return 'studio-logs-docs';
            }
            if (
              id.includes('src/components/VpcNetworksAndFirewalls') ||
              id.includes('src/components/CloudStorageStudio') ||
              id.includes('src/components/VmFleetAndSsh')
            ) {
              return 'studio-core-infra';
            }
            if (
              id.includes('src/components/GkeFleetStudio') ||
              id.includes('src/components/CloudSqlAndAlloyDbStudio') ||
              id.includes('src/components/Wave9AiGkeSqlSupplyChainStudio') ||
              id.includes('src/components/Wave10Frontier2026Studio')
            ) {
              return 'studio-gke-sql-frontier';
            }
            if (
              id.includes('src/components/EngineerMoonshotsWave3') ||
              id.includes('src/components/Revolutionary2026Suite') ||
              id.includes('src/components/EngineerWishlistWave2') ||
              id.includes('src/components/AutonomousCloudBrain') ||
              id.includes('src/components/Wave11MoonshotStudio') ||
              id.includes('src/components/Wave12RoadsterFlightDeckStudio') ||
              id.includes('src/components/Wave13StarlinkNeuralinkStudio') ||
              id.includes('src/components/Wave14QuantumTimeTravelDoctorStudio') ||
              id.includes('src/components/Wave15DysonSupplyLoggingTlsStudio') ||
              id.includes('src/components/Wave16EnterpriseMoonshotStudio')
            ) {
              return 'studio-innovation-lab';
            }
          },
        },
      },
    },
  };
});

