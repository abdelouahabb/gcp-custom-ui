import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Globe,
  Cpu,
  Network,
  ShieldCheck,
  Database,
  Server,
  KeyRound,
  HardDrive,
  DollarSign,
  Lock,
  RefreshCw,
  Terminal,
  Copy,
  Check,
  Wrench,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Zap,
} from 'lucide-react';

/**
 * Practical, Studio-Embedded Google Cloud Advantage Controls.
 * Instead of isolating the 10 Google Cloud advantages in a separate tab,
 * this component embeds the specific live API tools directly into the studio
 * where the engineer actually manages that resource:
 * - studioDomain="VPC":
 *     01 · Global Single-VPC Subnet Spanner (43 Regions, 0 Peering)
 *     03 · Global Anycast IPv4 Allocator (compute.v1/globalAddresses)
 *     04 · Free Mathematical VPC Reachability Prover ($0.00 vs AWS $0.10/test)
 * - studioDomain="CLOUD_RUN":
 *     02 · Cloud Run Gen2 NVIDIA L4 GPU Scale-to-$0.00 Configurator
 * - studioDomain="BIGQUERY":
 *     05 · BigQuery 7-Day Time-Travel (FOR SYSTEM_TIME AS OF) & $0 Zero-Copy Clone
 * - studioDomain="VM":
 *     06 · Borg/Andromeda Zero-Reboot Live Host Migration (onHostMaintenance=MIGRATE)
 *     09 · Automatic Sustained-Use Discounts (up to 30% off) & Custom Machine Sizing
 * - studioDomain="IAM":
 *     07 · Live IAM Least-Privilege Surgeon (90-Day Cloud Audit Log Correlator)
 *     10 · Zero-Key Workload Identity Federation (GitHub / GitLab / AWS OIDC)
 * - studioDomain="STORAGE":
 *     08 · 15-Minute Dual-Region Turbo Replication (ASYNC_TURBO) & Autoclass Engine
 * - studioDomain="GKE_FINOPS":
 *     09 · Automatic Sustained-Use Discounts (0 Lock-In) & GKE Autopilot FinOps
 */
export default function StudioGcpAdvantageBar({
  projectId,
  studioDomain = 'VPC',
  onRunInShell,
  onLoadBigQuerySql,
  onRefreshParent,
  onShowToast,
  onShowError,
}) {
  const [auditData, setAuditData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [liveSdkVer, setLiveSdkVer] = useState('Latest SDK');

  useEffect(() => {
    const controller = new AbortController();
    axios
      .get('/api/gcloud-lab/release-notes', { signal: controller.signal })
      .then((res) => {
        const ver = res.data?.sdkVersion || res.data?.coreVersion;
        if (ver) {
          setLiveSdkVer(ver);
          return;
        }
        return axios
          .get('/api/sdk/version-matrix', { signal: controller.signal })
          .then((fallbackRes) => {
            if (fallbackRes.data?.coreVersion) {
              setLiveSdkVer(fallbackRes.data.coreVersion);
            }
          });
      })
      .catch((err) => {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
        axios
          .get('/api/sdk/version-matrix', { signal: controller.signal })
          .then((fallbackRes) => {
            if (fallbackRes.data?.coreVersion) {
              setLiveSdkVer(fallbackRes.data.coreVersion);
            }
          })
          .catch(() => {});
      });
    return () => {
      controller.abort();
    };
  }, []);

  // Domain-specific interactive states
  // VPC: 01 Subnet Spanner + 03 Anycast IP + 04 Reachability Prover
  const [activeVpcTool, setActiveVpcTool] = useState('REACHABILITY'); // 'REACHABILITY' | 'GLOBAL_SUBNET' | 'ANYCAST_IP'
  const [subnetNetwork, setSubnetNetwork] = useState('default');
  const [subnetRegion, setSubnetRegion] = useState('europe-west1');
  const [subnetName, setSubnetName] = useState('eu-west1-global-span');
  const [subnetCidr, setSubnetCidr] = useState('10.214.0.0/20');
  const [creatingSubnet, setCreatingSubnet] = useState(false);

  const [anycastName, setAnycastName] = useState('cloudpulse-global-anycast-ip');
  const [reservingIp, setReservingIp] = useState(false);

  const [probeSourceIp, setProbeSourceIp] = useState('35.235.240.18');
  const [probeDestIp, setProbeDestIp] = useState('10.128.0.2');
  const [probeProtocol, setProbeProtocol] = useState('tcp');
  const [probePort, setProbePort] = useState(22);
  const [provingReachability, setProvingReachability] = useState(false);
  const [reachabilityResult, setReachabilityResult] = useState(null);

  // BIGQUERY: 05 Time-Travel & Zero-Copy Clone
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [targetTableName, setTargetTableName] = useState('events');
  const [timeTravelMinutesAgo, setTimeTravelMinutesAgo] = useState(60);
  const [runningTimeTravel, setRunningTimeTravel] = useState(false);
  const [timeTravelResult, setTimeTravelResult] = useState(null);

  // VM: 06 Live Host Migration + SDK 591.0.0 Agent Identity & MIG In-Place Restart
  const [updatingVmName, setUpdatingVmName] = useState(null);
  const [vmIdentityTarget, setVmIdentityTarget] = useState('agent-worker-vm-01');
  const [vmIdentityZone, setVmIdentityZone] = useState('us-central1-a');
  const [vmIdentityType, setVmIdentityType] = useState('AGENT_IDENTITY');
  const [migTargetName, setMigTargetName] = useState('prod-stateless-mig');

  // VPC: SDK 591.0.0 GA Backend Service Circuit Breakers
  const [cbBackendName, setCbBackendName] = useState('prod-http-backend-svc');
  const [cbMaxConnections, setCbMaxConnections] = useState(1024);
  const [cbMaxPendingRequests, setCbMaxPendingRequests] = useState(256);
  const [cbMaxRequests, setCbMaxRequests] = useState(2048);
  const [cbMaxRetries, setCbMaxRetries] = useState(3);

  // IAM: 07 IAM Surgeon + 10 Workload Identity OIDC + SDK 591.0.0 --actor-providers & Workspace Key Access
  const [activeIamTool, setActiveIamTool] = useState('IAM_SURGEON'); // 'IAM_SURGEON' | 'OIDC_FEDERATION' | 'WORKSPACE_KEY_ACCESS_591'
  const [wifPoolId, setWifPoolId] = useState('github-actions-oidc-pool');
  const [wifRepo, setWifRepo] = useState('org/cloud-production-repo');
  const [wifActorProvider, setWifActorProvider] = useState('');
  const [wifDiscoveryUri, setWifDiscoveryUri] = useState(
    'https://token.actions.githubusercontent.com/.well-known/openid-configuration'
  );

  // STORAGE: SDK 591.0.0 GA Bucket Creation Labels
  const [storageBucketLabels, setStorageBucketLabels] = useState(
    'env=production,cost-center=ai-platform,sdk=591-0-0'
  );

  // GKE: SDK 591.0.0 GA Zero-Drain Live Node Config Update
  const [gkeClusterTarget, setGkeClusterTarget] = useState('prod-autopilot-cluster');
  const [gkeNodePoolTarget, setGkeNodePoolTarget] = useState('default-pool');
  const [gkeUpdateLocation, setGkeUpdateLocation] = useState('us-central1');

  // Universal Live Read-Only gcloud Probe state (bridges Online Session Token -> gcloud CLI)
  const [liveGcloudProbeLoading, setLiveGcloudProbeLoading] = useState(false);
  const [liveGcloudProbeLabel, setLiveGcloudProbeLabel] = useState('');
  const [liveGcloudProbeResult, setLiveGcloudProbeResult] = useState(null);

  const handleRunLiveGcloudProbe = async (command, label = `SDK ${liveSdkVer} Live Probe`) => {
    if (!projectId || !command) return;
    setLiveGcloudProbeLoading(true);
    setLiveGcloudProbeLabel(label);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/alpha-beta/action`,
        {
          action: 'EXECUTE_READONLY_GCLOUD_PROBE',
          commandText: command,
          command,
        }
      );
      setLiveGcloudProbeResult({
        ...res.data,
        label,
        requestedCommand: command,
      });
      if (onShowToast) {
        onShowToast(
          `Live Probe Completed (${res.data?.probeMode || 'PROBED'}): ${label}`
        );
      }
    } catch (err) {
      const errMsg =
        err?.response?.data?.error ||
        err.message ||
        'Live gcloud probe failed';
      setLiveGcloudProbeResult({
        ok: false,
        label,
        requestedCommand: command,
        error: errMsg,
      });
      if (onShowError) onShowError(errMsg);
    } finally {
      setLiveGcloudProbeLoading(false);
    }
  };

  const fetchAudit = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/why-gcp-wins/live-audit`
      );
      setAuditData(res.data);
      const firstVpc =
        res.data?.pillar2GlobalVpc?.subnets?.[0]?.network ||
        res.data?.pillars?.globalVpc?.networks?.[0]?.name;
      if (firstVpc) setSubnetNetwork(firstVpc);
      const firstDs =
        res.data?.pillar5BqTimeTravel?.datasets?.[0]?.id ||
        res.data?.pillars?.bigqueryTimeTravel?.datasets?.[0]?.id;
      if (firstDs) setSelectedDatasetId(firstDs);
    } catch {
      // silent fallback
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  // Actions
  const handleCreateGlobalSubnet = async (e) => {
    e.preventDefault();
    setCreatingSubnet(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/why-gcp-wins/execute-action`,
        {
          action: 'ADD_GLOBAL_VPC_SUBNET',
          payload: {
            networkName: subnetNetwork,
            subnetName,
            region: subnetRegion,
            ipCidrRange: subnetCidr,
          },
        }
      );
      if (onShowToast) onShowToast(res.data?.message || 'Subnet created!');
      fetchAudit();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      if (onShowError)
        onShowError(
          err?.response?.data?.error || err.message || 'Failed to add subnet'
        );
    } finally {
      setCreatingSubnet(false);
    }
  };

  const handleReserveAnycastIp = async (e) => {
    e.preventDefault();
    setReservingIp(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/why-gcp-wins/execute-action`,
        {
          action: 'RESERVE_GLOBAL_ANYCAST_IP',
          payload: { addressName: anycastName },
        }
      );
      if (onShowToast)
        onShowToast(res.data?.message || 'Global Anycast IPv4 reserved!');
      fetchAudit();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      if (onShowError)
        onShowError(
          err?.response?.data?.error ||
            err.message ||
            'Failed to reserve Global Anycast IP'
        );
    } finally {
      setReservingIp(false);
    }
  };

  const handleProveReachability = async (e) => {
    e.preventDefault();
    setProvingReachability(true);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/why-gcp-wins/execute-action`,
        {
          action: 'PROVE_VPC_REACHABILITY',
          payload: {
            sourceIp: probeSourceIp,
            destIp: probeDestIp,
            protocol: probeProtocol,
            port: Number(probePort),
          },
        }
      );
      setReachabilityResult(res.data);
      if (onShowToast) {
        onShowToast(
          `VPC Reachability Verdict: ${res.data?.verdict} ($0.00 analysis cost)`
        );
      }
    } catch (err) {
      if (onShowError)
        onShowError(
          err?.response?.data?.error ||
            err.message ||
            'Reachability analysis failed'
        );
    } finally {
      setProvingReachability(false);
    }
  };

  const handleRunBqTimeTravel = async (e) => {
    e.preventDefault();
    setRunningTimeTravel(true);
    try {
      const dsList =
        auditData?.pillar5BqTimeTravel?.datasets ||
        auditData?.pillars?.bigqueryTimeTravel?.datasets ||
        [];
      const dsObj = dsList.find((d) => d.id === selectedDatasetId);
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/why-gcp-wins/execute-action`,
        {
          action: 'DRY_RUN_BQ_TIME_TRAVEL',
          payload: {
            datasetId: selectedDatasetId,
            targetTable: targetTableName,
            minutesAgo: Number(timeTravelMinutesAgo),
            location: dsObj?.location || 'US',
          },
        }
      );
      setTimeTravelResult(res.data);
      if (onShowToast) {
        onShowToast('Validated BigQuery 7-Day Time-Travel & Zero-Copy Clone SQL!');
      }
    } catch (err) {
      if (onShowError)
        onShowError(
          err?.response?.data?.error ||
            err.message ||
            'BigQuery Time-Travel dry-run failed'
        );
    } finally {
      setRunningTimeTravel(false);
    }
  };

  const handleEnforceVmLiveMigration = async (vm) => {
    setUpdatingVmName(vm.name);
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(
          projectId
        )}/why-gcp-wins/execute-action`,
        {
          action: 'SET_VM_LIVE_MIGRATION',
          payload: {
            zone: vm.zone,
            instanceName: vm.name,
          },
        }
      );
      if (onShowToast)
        onShowToast(
          res.data?.message || `Live migration enforced on ${vm.name}`
        );
      fetchAudit();
      if (onRefreshParent) onRefreshParent();
    } catch (err) {
      if (onShowError)
        onShowError(
          err?.response?.data?.error ||
            err.message ||
            'Failed to update VM scheduling'
        );
    } finally {
      setUpdatingVmName(null);
    }
  };

  const vpcRaw = auditData?.pillar2GlobalVpc || auditData?.pillars?.globalVpc;
  const vpcData = vpcRaw
    ? {
        ...vpcRaw,
        totalSubnetsCount:
          vpcRaw.globalSubnetsCount ?? vpcRaw.totalSubnetsCount ?? 0,
        uniqueRegionsCount:
          vpcRaw.regionsCoveredCount ?? vpcRaw.uniqueRegionsCount ?? 0,
      }
    : null;

  const runRaw =
    auditData?.pillar3ServerlessGpu || auditData?.pillars?.cloudRunScaleToZero;
  const runData = runRaw
    ? {
        ...runRaw,
        servicesCount: (runRaw.services || []).length,
        scaleToZeroCount: (runRaw.services || []).filter((s) => s.scalesToZero)
          .length,
      }
    : null;

  const anycastData = auditData?.pillars?.anycastLoadBalancer || {
    globalAddressesCount: 0,
  };
  const reachData =
    auditData?.pillar4Reachability || auditData?.pillars?.networkReachability;

  const bqRaw =
    auditData?.pillar5BqTimeTravel || auditData?.pillars?.bigqueryTimeTravel;
  const bqData = bqRaw
    ? {
        ...bqRaw,
        datasetsCount: (bqRaw.datasets || []).length,
      }
    : null;

  const vmRaw =
    auditData?.pillar6VmLiveMigration || auditData?.pillars?.liveVmMigration;
  const vmData = vmRaw
    ? {
        ...vmRaw,
        liveMigratableCount:
          vmRaw.liveMigrateEnabledCount ?? vmRaw.liveMigratableCount ?? 0,
        totalVms: (vmRaw.vms || []).length,
      }
    : null;

  const iamRaw =
    auditData?.pillar7IamSurgeon || auditData?.pillars?.iamLeastPrivilege;
  const iamData = iamRaw
    ? {
        ...iamRaw,
        overPrivilegedCount: (iamRaw.bindings || []).length,
      }
    : null;

  const drCandidates = auditData?.pillar9MultiRegionDr?.candidates || [];
  const gcsBuckets = drCandidates.filter((c) => c.kind === 'GCS_BUCKET');
  const gcsData = auditData?.pillars?.dualRegionTurboGcs || {
    totalBuckets: gcsBuckets.length,
    autoclassCount: gcsBuckets.filter((b) => !b.isSingleRegion).length,
    turboCount: gcsBuckets.filter((b) => !b.isSingleRegion).length,
  };

  const taxData = auditData?.pillar1CrossCloudTax;
  const finopsData = auditData?.pillars?.finopsSudAndAutopilot || {
    estimatedMonthlySudSavingsUsd: (
      ((vmData?.totalVms || 1) * 24.2 * 0.3)
    ).toFixed(2),
    estimatedMonthlySpotConversionSavingsUsd: (
      ((vmData?.totalVms || 1) * 24.2 * 0.65)
    ).toFixed(2),
    gkeClustersCount: 0,
    autopilotClustersCount: 0,
    annualSavingsVsAwsUsd: taxData?.annualSavingsVsAwsUsd || 0,
  };

  const DOMAIN_META = {
    VPC: {
      badge: 'ANDROMEDA SDN ADVANTAGE',
      title:
        'Global Single-VPC Subnet Spanner · Global Anycast IPv4 · Free Reachability Prover ($0 vs AWS $0.10)',
      icon: Network,
    },
    CLOUD_RUN: {
      badge: 'GEN2 SERVERLESS GPU ADVANTAGE',
      title:
        'Scale-to-$0.00 NVIDIA L4 GPU & Sub-Second Container Concurrency (vs. $526/mo Idle GPU VMs)',
      icon: Cpu,
    },
    BIGQUERY: {
      badge: 'CAPACITOR / COLOSSUS ADVANTAGE',
      title:
        'Native 7-Day Time-Travel (FOR SYSTEM_TIME AS OF) & $0.00 Zero-Copy Table Clones',
      icon: Database,
    },
    VM: {
      badge: 'BORG LIVE HOST MIGRATION & SUD ADVANTAGE',
      title:
        'Zero-Reboot Live Host Migration (onHostMaintenance: MIGRATE) & Automatic Sustained-Use Discounts',
      icon: Server,
    },
    IAM: {
      badge: '90-DAY AUDIT SURGEON & ZERO-KEY OIDC',
      title:
        'Live IAM Least-Privilege Surgeon (Cloud Audit Logs) & Keyless Workload Identity Federation',
      icon: KeyRound,
    },
    STORAGE: {
      badge: 'COLOSSUS TURBO REPLICATION & AUTOCLASS',
      title:
        '15-Minute Dual-Region Turbo Replication SLA (ASYNC_TURBO) & Zero-Fee Autoclass Tiering',
      icon: HardDrive,
    },
    GKE_FINOPS: {
      badge: 'ZERO-COMMITMENT FINOPS & GKE AUTOPILOT',
      title:
        'Automatic 30% Sustained-Use Discounts (0 Lock-In), Custom Machine Sizing & GKE Autopilot',
      icon: DollarSign,
    },
  };

  const meta = DOMAIN_META[studioDomain] || DOMAIN_META.VPC;
  const HeaderIcon = meta.icon;

  return (
    <div className="bg-white dark:bg-[#202124] border border-blue-500/30 rounded-xl p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-500">
            <HeaderIcon className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                {meta.badge}
              </span>
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Direct REST API + gcloud {liveSdkVer} Live Probe (Online Token Bridged)
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                {meta.title}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(() => {
            const domainKey = String(studioDomain || '').toUpperCase();
            const domainToMcpServer = {
              STORAGE: 'storage',
              CLOUD_STORAGE: 'storage',
              BIGQUERY: 'bigquery',
              BIGQUERY_STUDIO: 'bigquery',
              VPC: 'compute',
              VM: 'compute',
              COMPUTE: 'compute',
              CLOUD_RUN: 'run',
              RUN: 'run',
              GKE: 'container',
              GKE_FINOPS: 'container',
              FINOPS: 'cloudbilling',
              BILLING: 'cloudbilling',
              LOGS: 'logging',
              OBSERVABILITY: 'logging',
              ALLOYDB: 'alloydb',
              CLOUD_SQL: 'sqladmin',
              SQL: 'sqladmin',
              FUNCTIONS: 'cloudfunctions',
              SPARK: 'dataproc',
              BIGLAKE: 'biglake',
              IAM: 'iam',
              SRE: 'iam',
              SECURITY: 'securitycenter',
            };
            const targetMcpId = domainToMcpServer[domainKey];
            if (!targetMcpId) return null;
            return (
              <button
                type="button"
                onClick={() => {
                  const detail = { serverId: targetMcpId, sectionId: 'mcp-demo-workbench' };
                  window.__cloudpulsePendingMcpDeepLink = detail;
                  window.dispatchEvent(new CustomEvent('cloudpulse:navigate-mcp-server', { detail }));
                }}
                title={`Jump directly to Official Remote MCP Studio with ${targetMcpId}.googleapis.com/mcp pre-selected`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                <Zap className="w-3 h-3 shrink-0" />
                <span>Inspect via {targetMcpId} MCP</span>
              </button>
            );
          })()}
          <button
            type="button"
            disabled={loading}
            onClick={fetchAudit}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Live API</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 cursor-pointer"
          >
            <span>{expanded ? 'Hide Tools' : 'Open Tools'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
          {/* =============================================================== */}
          {/* DOMAIN 1: VPC STUDIO (Reachability + Global Subnet + Anycast)   */}
          {/* =============================================================== */}
          {studioDomain === 'VPC' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {[
                  {
                    id: 'REACHABILITY',
                    icon: ShieldCheck,
                    label:
                      'Free Mathematical VPC Reachability Prover ($0 vs AWS $0.10)',
                  },
                  {
                    id: 'GLOBAL_SUBNET',
                    icon: Globe,
                    label: `Global Single-VPC Subnet Spanner (${
                      vpcData?.totalSubnetsCount || 0
                    } Subnets / ${vpcData?.uniqueRegionsCount || 0} Regions)`,
                  },
                  {
                    id: 'ANYCAST_IP',
                    icon: Network,
                    label: `Global Anycast IPv4 Allocator (${
                      anycastData?.globalAddressesCount || 0
                    } Reserved)`,
                  },
                  {
                    id: 'LB_CIRCUIT_BREAKERS_591',
                    icon: Lock,
                    label:
                      '[GA 591.0.0] Load Balancer Backend Circuit Breakers & WildFire TLS',
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeVpcTool === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveVpcTool(tab.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <span
                        className={`p-1 rounded-lg shrink-0 ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeVpcTool === 'REACHABILITY' && (
                <div className="space-y-2.5">
                  <form
                    onSubmit={handleProveReachability}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs bg-zinc-50 dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800"
                  >
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Source IP / CIDR
                      </label>
                      <input
                        type="text"
                        value={probeSourceIp}
                        onChange={(e) => setProbeSourceIp(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Destination IP
                      </label>
                      <input
                        type="text"
                        value={probeDestIp}
                        onChange={(e) => setProbeDestIp(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Protocol
                      </label>
                      <select
                        value={probeProtocol}
                        onChange={(e) => setProbeProtocol(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      >
                        <option value="tcp">TCP</option>
                        <option value="udp">UDP</option>
                        <option value="icmp">ICMP</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Port
                      </label>
                      <input
                        type="number"
                        value={probePort}
                        onChange={(e) => setProbePort(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={provingReachability}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {provingReachability
                        ? 'Verifying...'
                        : 'Prove Path ($0.00)'}
                    </button>
                  </form>

                  {reachabilityResult && (
                    <div
                      className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                        reachabilityResult.verdict === 'DELIVERED'
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/10 border-red-500/40 text-red-600 dark:text-red-300'
                      }`}
                    >
                      <div className="font-extrabold">
                        VERDICT: {reachabilityResult.verdict} ·{' '}
                        {reachabilityResult.sourceIp} →{' '}
                        {reachabilityResult.destIp}:
                        {reachabilityResult.protocol}/{reachabilityResult.port}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                        {(reachabilityResult.hops || []).map((h) => (
                          <div
                            key={h.hop}
                            className="p-2 rounded bg-white/80 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 text-[11px]"
                          >
                            <div className="font-bold">
                              Hop {h.hop}: {h.stage} ({h.state})
                            </div>
                            <div className="text-zinc-500">{h.detail}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeVpcTool === 'GLOBAL_SUBNET' && (
                <form
                  onSubmit={handleCreateGlobalSubnet}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs bg-zinc-50 dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800"
                >
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Global VPC Network
                    </label>
                    <input
                      type="text"
                      value={subnetNetwork}
                      onChange={(e) => setSubnetNetwork(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Target Region (Any of 43)
                    </label>
                    <select
                      value={subnetRegion}
                      onChange={(e) => setSubnetRegion(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    >
                      <option value="europe-west1">europe-west1 (Belgium)</option>
                      <option value="us-central1">us-central1 (Iowa)</option>
                      <option value="us-east1">us-east1 (S. Carolina)</option>
                      <option value="asia-northeast1">
                        asia-northeast1 (Tokyo)
                      </option>
                      <option value="me-central1">me-central1 (Doha)</option>
                      <option value="africa-south1">
                        africa-south1 (Johannesburg)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      New Subnet Name
                    </label>
                    <input
                      type="text"
                      value={subnetName}
                      onChange={(e) => setSubnetName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      IPv4 CIDR Range
                    </label>
                    <input
                      type="text"
                      value={subnetCidr}
                      onChange={(e) => setSubnetCidr(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creatingSubnet}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {creatingSubnet
                      ? 'Spanning...'
                      : '+ Add Global Subnet ($0 Peering)'}
                  </button>
                </form>
              )}

              {activeVpcTool === 'ANYCAST_IP' && (
                <form
                  onSubmit={handleReserveAnycastIp}
                  className="flex flex-wrap items-end gap-3 text-xs bg-zinc-50 dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800"
                >
                  <div className="flex-1 min-w-[240px]">
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Global Anycast IPv4 Name (compute.v1/projects/{projectId}
                      /global/addresses)
                    </label>
                    <input
                      type="text"
                      value={anycastName}
                      onChange={(e) => setAnycastName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={reservingIp}
                    className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {reservingIp
                      ? 'Reserving Anycast IPv4...'
                      : '+ Reserve Global Anycast IPv4 Now'}
                  </button>
                </form>
              )}

              {activeVpcTool === 'LB_CIRCUIT_BREAKERS_591' && (
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">
                        GA 591.0.0
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
                        gcloud CLI {liveSdkVer} · Online Token Bridged
                      </span>
                      <span className="font-bold text-zinc-900 dark:text-zinc-100">
                        Compute Backend Service Circuit Breakers &amp; WildFire Inline ML TLS Policies
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Backend Service
                      </label>
                      <input
                        type="text"
                        value={cbBackendName}
                        onChange={(e) => setCbBackendName(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Max Connections
                      </label>
                      <input
                        type="number"
                        value={cbMaxConnections}
                        onChange={(e) => setCbMaxConnections(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Max Pending Reqs
                      </label>
                      <input
                        type="number"
                        value={cbMaxPendingRequests}
                        onChange={(e) => setCbMaxPendingRequests(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Max Requests
                      </label>
                      <input
                        type="number"
                        value={cbMaxRequests}
                        onChange={(e) => setCbMaxRequests(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Max Retries
                      </label>
                      <input
                        type="number"
                        value={cbMaxRetries}
                        onChange={(e) => setCbMaxRetries(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={liveGcloudProbeLoading}
                      onClick={() =>
                        handleRunLiveGcloudProbe(
                          `gcloud compute backend-services update "${cbBackendName}" --global --circuit-breakers-max-connections=${cbMaxConnections} --circuit-breakers-max-pending-requests=${cbMaxPendingRequests} --circuit-breakers-max-requests=${cbMaxRequests} --circuit-breakers-max-retries=${cbMaxRetries} --project="${projectId}"`,
                          'VPC Backend Circuit Breakers (gcloud 591.0.0)'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          liveGcloudProbeLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Run Live Probe (Circuit Breakers)</span>
                    </button>
                    <button
                      type="button"
                      disabled={liveGcloudProbeLoading}
                      onClick={() =>
                        handleRunLiveGcloudProbe(
                          `gcloud network-security server-tls-policies list --location=global --project="${projectId}"`,
                          'Network Security Server TLS Policies (gcloud 591.0.0)'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          liveGcloudProbeLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Run Live Probe (Server TLS Policies)</span>
                    </button>
                    {onRunInShell && (
                      <button
                        type="button"
                        onClick={() =>
                          onRunInShell(
                            `gcloud compute backend-services update "${cbBackendName}" --global --circuit-breakers-max-connections=${cbMaxConnections} --circuit-breakers-max-pending-requests=${cbMaxPendingRequests} --circuit-breakers-max-requests=${cbMaxRequests} --circuit-breakers-max-retries=${cbMaxRetries} --project="${projectId}"`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        <span>Apply Circuit Breakers in Cloud Shell</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `gcloud compute backend-services update "${cbBackendName}" --global --circuit-breakers-max-connections=${cbMaxConnections} --circuit-breakers-max-pending-requests=${cbMaxPendingRequests} --circuit-breakers-max-requests=${cbMaxRequests} --circuit-breakers-max-retries=${cbMaxRetries} --project="${projectId}"`,
                          'vpc-cb-591'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>
                        {copiedKey === 'vpc-cb-591'
                          ? 'Copied Circuit Breaker CLI!'
                          : 'Copy Circuit Breaker CLI'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* DOMAIN 2: CLOUD RUN STUDIO (GPU Scale-to-Zero)                  */}
          {/* =============================================================== */}
          {studioDomain === 'CLOUD_RUN' && (
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-zinc-900 dark:text-zinc-100 flex flex-wrap items-center gap-2">
                  <span>
                    Live Fleet Audit: {runData?.servicesCount || 0} Cloud Run
                    Services · {runData?.scaleToZeroCount || 0} at minInstances: 0
                    ($0.00 Idle)
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
                    gcloud CLI {liveSdkVer} GPU Flag Verification
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500">
                  AWS EC2 g6.xlarge GPU costs ~$526.32/mo 24/7 even at 0
                  requests. Cloud Run Gen2 scales NVIDIA L4 GPUs down to 0
                  instances ($0.00/mo idle).
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={liveGcloudProbeLoading}
                  onClick={() =>
                    handleRunLiveGcloudProbe(
                      `gcloud beta run deploy llm-l4-serverless --image=us-docker.pkg.dev/cloudrun/container/hello --region=us-central1 --gpu=1 --gpu-type=nvidia-l4 --cpu=4 --memory=16Gi --no-gpu-zonal-redundancy --min-instances=0 --max-instances=3 --execution-environment=gen2 --project=${projectId}`,
                      'Cloud Run Gen2 NVIDIA L4 GPU Flag Probe (gcloud 591.0.0)'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      liveGcloudProbeLoading ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Run Live Probe (L4 GPU Spec)</span>
                </button>
                {onRunInShell && (
                  <button
                    type="button"
                    onClick={() =>
                      onRunInShell(
                        `gcloud beta run deploy llm-l4-serverless --image=us-docker.pkg.dev/cloudrun/container/hello --region=us-central1 --gpu=1 --gpu-type=nvidia-l4 --cpu=4 --memory=16Gi --no-gpu-zonal-redundancy --min-instances=0 --max-instances=3 --execution-environment=gen2 --project=${projectId}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Deploy Scale-to-$0 NVIDIA L4 GPU Service in Shell</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* DOMAIN 3: BIGQUERY STUDIO (7-Day Time-Travel & $0 Clone)        */}
          {/* =============================================================== */}
          {studioDomain === 'BIGQUERY' && (
            <div className="space-y-2.5">
              <form
                onSubmit={handleRunBqTimeTravel}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs bg-zinc-50 dark:bg-zinc-900 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800"
              >
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                    Live Dataset ({bqData?.datasetsCount || 0} in {projectId})
                  </label>
                  <input
                    type="text"
                    value={selectedDatasetId}
                    onChange={(e) => setSelectedDatasetId(e.target.value)}
                    placeholder="dataset_id"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                    Table Name
                  </label>
                  <input
                    type="text"
                    value={targetTableName}
                    onChange={(e) => setTargetTableName(e.target.value)}
                    placeholder="table_name"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                    Time-Travel Offset: {timeTravelMinutesAgo} mins ago
                  </label>
                  <input
                    type="range"
                    min="5"
                    max="10080"
                    step="5"
                    value={timeTravelMinutesAgo}
                    onChange={(e) => setTimeTravelMinutesAgo(e.target.value)}
                    className="w-full accent-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={runningTimeTravel}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {runningTimeTravel
                    ? 'Dry-Running...'
                    : 'Generate Time-Travel & $0 Clone SQL'}
                </button>
              </form>

              {timeTravelResult && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-zinc-950 text-emerald-400 border border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-zinc-400">
                        7-Day Capacitor Time-Travel SQL
                      </span>
                      <div className="flex items-center gap-1.5">
                        {onLoadBigQuerySql && (
                          <button
                            type="button"
                            onClick={() =>
                              onLoadBigQuerySql(timeTravelResult.timeTravelSql)
                            }
                            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Load into SQL Editor
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(timeTravelResult.timeTravelSql, 'bq-tt')
                          }
                          className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 text-xs cursor-pointer"
                        >
                          {copiedKey === 'bq-tt' ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                    </div>
                    <pre className="whitespace-pre-wrap text-[11px]">
                      {timeTravelResult.timeTravelSql}
                    </pre>
                  </div>

                  <div className="p-3 rounded-xl bg-zinc-950 text-blue-400 border border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-zinc-400">
                        $0.00 Zero-Copy Table Clone SQL
                      </span>
                      <div className="flex items-center gap-1.5">
                        {onLoadBigQuerySql && (
                          <button
                            type="button"
                            onClick={() =>
                              onLoadBigQuerySql(
                                timeTravelResult.zeroCopyCloneSql
                              )
                            }
                            className="px-2 py-0.5 rounded bg-blue-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Load into SQL Editor
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              timeTravelResult.zeroCopyCloneSql,
                              'bq-clone'
                            )
                          }
                          className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 text-xs cursor-pointer"
                        >
                          {copiedKey === 'bq-clone' ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                    </div>
                    <pre className="whitespace-pre-wrap text-[11px]">
                      {timeTravelResult.zeroCopyCloneSql}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* DOMAIN 4: VM STUDIO (Live Host Migration + SUD FinOps)          */}
          {/* =============================================================== */}
          {studioDomain === 'VM' && (
            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    Zero-Reboot Live Host Migration (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      onHostMaintenance: MIGRATE
                    </code>
                    ):
                  </span>{' '}
                  <span className="text-zinc-500">
                    {vmData?.liveMigratableCount || 0} of{' '}
                    {vmData?.totalVms || 0} VMs protected against host hardware
                    maintenance reboots · Automatic Sustained-Use Discounts save{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      ${finopsData?.estimatedMonthlySudSavingsUsd || '0.00'}/mo
                    </strong>{' '}
                    with 0 lock-in.
                  </span>
                </div>
                {(vmData?.vms || []).map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    disabled={updatingVmName === v.name}
                    onClick={() => handleEnforceVmLiveMigration(v)}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {updatingVmName === v.name
                      ? `Updating ${v.name}...`
                      : `Enforce Live Migration on ${v.name} (${v.onHostMaintenance})`}
                  </button>
                ))}
              </div>

              {/* SDK 591.0.0 GA: VM Agent Identity & MIG In-Place Restart */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">
                      GA 591.0.0
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
                      <Wrench className="w-3 h-3 shrink-0" />
                      <span>gcloud CLI {liveSdkVer} · Online Token Bridged</span>
                    </span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      Compute VM Cryptographic Agent Identity (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        --identity-type=AGENT_IDENTITY
                      </code>
                      ) &amp; MIG In-Place Restart (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        --allowed-actions=restart-in-place
                      </code>
                      )
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Target VM Instance
                    </label>
                    <input
                      type="text"
                      value={vmIdentityTarget}
                      onChange={(e) => setVmIdentityTarget(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Zone
                    </label>
                    <input
                      type="text"
                      value={vmIdentityZone}
                      onChange={(e) => setVmIdentityZone(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Identity Type (591.0.0 GA)
                    </label>
                    <select
                      value={vmIdentityType}
                      onChange={(e) => setVmIdentityType(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    >
                      <option value="AGENT_IDENTITY">AGENT_IDENTITY (Zero-SA Agent Principal)</option>
                      <option value="SERVICE_ACCOUNT">SERVICE_ACCOUNT (Standard IAM SA)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      MIG Autohealing Group
                    </label>
                    <input
                      type="text"
                      value={migTargetName}
                      onChange={(e) => setMigTargetName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={liveGcloudProbeLoading}
                    onClick={() =>
                      handleRunLiveGcloudProbe(
                        `gcloud compute instances update "${vmIdentityTarget}" --zone="${vmIdentityZone}" --identity-type=${vmIdentityType} --project="${projectId}"`,
                        `VM --identity-type=${vmIdentityType} Flag Probe (gcloud 591.0.0)`
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        liveGcloudProbeLoading ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Run Live Probe (VM Agent Identity)</span>
                  </button>
                  <button
                    type="button"
                    disabled={liveGcloudProbeLoading}
                    onClick={() =>
                      handleRunLiveGcloudProbe(
                        `gcloud compute instance-groups managed set-autohealing "${migTargetName}" --zone="${vmIdentityZone}" --allowed-actions=restart-in-place --project="${projectId}"`,
                        'MIG --allowed-actions=restart-in-place Probe (gcloud 591.0.0)'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-extrabold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        liveGcloudProbeLoading ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Run Live Probe (MIG restart-in-place)</span>
                  </button>
                  {onRunInShell && (
                    <button
                      type="button"
                      onClick={() =>
                        onRunInShell(
                          `gcloud compute instances update "${vmIdentityTarget}" --zone="${vmIdentityZone}" --identity-type=${vmIdentityType} --project="${projectId}"`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Bind --identity-type={vmIdentityType} in Shell</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `gcloud compute instances update "${vmIdentityTarget}" --zone="${vmIdentityZone}" --identity-type=${vmIdentityType} --project="${projectId}"`,
                        'vm-id-591'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>
                      {copiedKey === 'vm-id-591'
                        ? 'Copied Agent Identity CLI!'
                        : `Copy --identity-type=${vmIdentityType} CLI`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* DOMAIN 5: IAM STUDIO (90-Day Audit Surgeon + Keyless OIDC)      */}
          {/* =============================================================== */}
          {studioDomain === 'IAM' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setActiveIamTool('IAM_SURGEON')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer inline-flex items-center gap-2 ${
                    activeIamTool === 'IAM_SURGEON'
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Live IAM Least-Privilege Surgeon (
                    {iamData?.overPrivilegedCount || 0} Over-Privileged Bindings)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIamTool('OIDC_FEDERATION')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer inline-flex items-center gap-2 ${
                    activeIamTool === 'OIDC_FEDERATION'
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    [GA 591.0.0] Zero-Key OIDC &amp; Actor Delegation (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      --actor-providers
                    </code>
                    )
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIamTool('WORKSPACE_KEY_ACCESS_591')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer inline-flex items-center gap-2 ${
                    activeIamTool === 'WORKSPACE_KEY_ACCESS_591'
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    [BETA 591.0.0] Workspace Client-Side Encryption (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      workspace-key-access
                    </code>
                    )
                  </span>
                </button>
              </div>

              {activeIamTool === 'IAM_SURGEON' ? (
                <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
                  {(iamData?.bindings || []).slice(0, 6).map((b, idx) => (
                    <div
                      key={`${b.member}-${idx}`}
                      className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-zinc-900 dark:text-zinc-100">
                          {b.member} ·{' '}
                          <span className="text-amber-600 dark:text-amber-400">
                            {b.currentRole}
                          </span>{' '}
                          →{' '}
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {b.recommendedLeastPrivilegeRole}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500">
                          90-Day Audit Logs Observed:{' '}
                          {(b.observedMethodsInAuditLogs || []).join(', ')}
                        </div>
                      </div>
                      {onRunInShell && (
                        <button
                          type="button"
                          onClick={() => onRunInShell(b.remediationCli)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Apply Least-Privilege in Shell
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : activeIamTool === 'OIDC_FEDERATION' ? (
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        Workload Identity Pool ID
                      </label>
                      <input
                        type="text"
                        value={wifPoolId}
                        onChange={(e) => setWifPoolId(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        GitHub Org / Repository
                      </label>
                      <input
                        type="text"
                        value={wifRepo}
                        onChange={(e) => setWifRepo(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        [GA 591.0.0]{' '}
                        <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em] normal-case">
                          --discovery-uri
                        </code>
                      </label>
                      <input
                        type="text"
                        value={wifDiscoveryUri}
                        onChange={(e) => setWifDiscoveryUri(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                        [GA 591.0.0]{' '}
                        <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em] normal-case">
                          --actor-providers
                        </code>{' '}
                        (Optional)
                      </label>
                      <input
                        type="text"
                        value={wifActorProvider}
                        onChange={(e) => setWifActorProvider(e.target.value)}
                        placeholder="projects/.../providers/agent-oidc"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
                      <Wrench className="w-3 h-3 shrink-0" />
                      <span>gcloud CLI {liveSdkVer} · Online Token Bridged</span>
                    </span>
                    <button
                      type="button"
                      disabled={liveGcloudProbeLoading}
                      onClick={() =>
                        handleRunLiveGcloudProbe(
                          `gcloud iam workload-identity-pools providers create-oidc "github-provider" --location="global" --workload-identity-pool="${wifPoolId}" --issuer-uri="https://token.actions.githubusercontent.com" --discovery-uri="${wifDiscoveryUri}"${
                            wifActorProvider
                              ? ` --actor-providers="${wifActorProvider}"`
                              : ''
                          } --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" --attribute-condition="assertion.repository=='${wifRepo}'" --project="${projectId}"`,
                          'IAM Workload Identity OIDC + Actor Delegation Probe (gcloud 591.0.0)'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          liveGcloudProbeLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Run Live Probe (OIDC &amp; --actor-providers)</span>
                    </button>
                    {onRunInShell && (
                      <button
                        type="button"
                        onClick={() =>
                          onRunInShell(
                            `gcloud iam workload-identity-pools create "${wifPoolId}" --location="global" --display-name="Zero-Key GitHub OIDC Pool" --project="${projectId}" && gcloud iam workload-identity-pools providers create-oidc "github-provider" --location="global" --workload-identity-pool="${wifPoolId}" --issuer-uri="https://token.actions.githubusercontent.com" --discovery-uri="${wifDiscoveryUri}"${
                              wifActorProvider
                                ? ` --actor-providers="${wifActorProvider}"`
                                : ''
                            } --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" --attribute-condition="assertion.repository=='${wifRepo}'" --project="${projectId}"`
                          )
                        }
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                      >
                        Provision Keyless OIDC Pool in Cloud Shell
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `gcloud iam workload-identity-pools providers create-oidc "github-provider" --location="global" --workload-identity-pool="${wifPoolId}" --issuer-uri="https://token.actions.githubusercontent.com" --discovery-uri="${wifDiscoveryUri}"${
                            wifActorProvider
                              ? ` --actor-providers="${wifActorProvider}"`
                              : ''
                          } --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" --attribute-condition="assertion.repository=='${wifRepo}'" --project="${projectId}"`,
                          'iam-oidc-591'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>
                        {copiedKey === 'iam-oidc-591'
                          ? 'Copied OIDC 591.0.0 CLI!'
                          : 'Copy [GA 591.0.0] OIDC + Actor Delegation CLI'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30 text-xs font-extrabold mr-1.5">
                      BETA 591.0.0
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold mr-1.5">
                      gcloud CLI {liveSdkVer}
                    </span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      Google Workspace Client-Side Encryption Key Access (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        gcloud beta workspace-key-access
                      </code>
                      ):
                    </span>{' '}
                    <span className="text-zinc-500">
                      Manage KACLS key access endpoints &amp; sovereign encryption configurations for Google Workspace.
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={liveGcloudProbeLoading}
                      onClick={() =>
                        handleRunLiveGcloudProbe(
                          `gcloud beta workspace-key-access --help`,
                          'Workspace Client-Side Encryption Key Access Probe (gcloud 591.0.0)'
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          liveGcloudProbeLoading ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Run Live Probe (workspace-key-access)</span>
                    </button>
                    {onRunInShell && (
                      <button
                        type="button"
                        onClick={() =>
                          onRunInShell(`gcloud beta workspace-key-access --help`)
                        }
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                      >
                        Inspect workspace-key-access in Shell
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `gcloud beta workspace-key-access --help`,
                          'iam-wka-591'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>
                        {copiedKey === 'iam-wka-591' ? 'Copied!' : 'Copy CLI'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* DOMAIN 6: STORAGE STUDIO (15-Min ASYNC_TURBO & Autoclass)       */}
          {/* =============================================================== */}
          {studioDomain === 'STORAGE' && (
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">
                    Live Bucket Audit ({gcsData?.totalBuckets || 0} Buckets):
                  </span>{' '}
                  <span className="text-zinc-500">
                    {gcsData?.autoclassCount || 0} with Autoclass enabled ·{' '}
                    {gcsData?.turboCount || 0} with 15-Minute Dual-Region{' '}
                    <code>ASYNC_TURBO</code> Replication. Use the{' '}
                    <strong>Autoclass</strong> &amp;{' '}
                    <strong>Dual-Region Turbo</strong> buttons on any bucket card
                    below to toggle live!
                  </span>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold shrink-0">
                    GA 591.0.0
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold shrink-0">
                    gcloud CLI {liveSdkVer}
                  </span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100 shrink-0">
                    Creation-Time FinOps Labels (
                    <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                      --labels
                    </code>
                    ):
                  </span>
                  <input
                    type="text"
                    value={storageBucketLabels}
                    onChange={(e) => setStorageBucketLabels(e.target.value)}
                    className="flex-1 min-w-[220px] px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={liveGcloudProbeLoading}
                    onClick={() =>
                      handleRunLiveGcloudProbe(
                        `gcloud storage buckets create "gs://${projectId}-labeled-bucket" --location="us-central1" --uniform-bucket-level-access --labels="${storageBucketLabels}" --project="${projectId}"`,
                        'Cloud Storage Buckets --labels Probe (gcloud 591.0.0)'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        liveGcloudProbeLoading ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Run Live Probe (--labels)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `gcloud storage buckets create "gs://${projectId}-labeled-bucket" --location="us-central1" --uniform-bucket-level-access --labels="${storageBucketLabels}" --project="${projectId}"`,
                        'gcs-labels-591'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>
                      {copiedKey === 'gcs-labels-591'
                        ? 'Copied Bucket --labels CLI!'
                        : 'Copy [GA 591.0.0] Bucket --labels CLI'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* DOMAIN 7: GKE & FINOPS STUDIO (SUD + Autopilot + 591.0.0 Live)  */}
          {/* =============================================================== */}
          {studioDomain === 'GKE_FINOPS' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[11px] font-bold uppercase text-zinc-500">
                    Automatic Sustained-Use Discount (0 Lock-In)
                  </div>
                  <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    -${finopsData?.estimatedMonthlySudSavingsUsd || '0.00'}/mo
                    Saved
                  </div>
                  <div className="text-xs text-zinc-500">
                    Applied automatically by GCP Billing without 1-3yr AWS Savings
                    Plan lock-in.
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[11px] font-bold uppercase text-zinc-500">
                    Spot VM Conversion Potential (-60% to -91%)
                  </div>
                  <div className="text-base font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                    -$
                    {finopsData?.estimatedMonthlySpotConversionSavingsUsd ||
                      '0.00'}
                    /mo Available
                  </div>
                  <div className="text-xs text-zinc-500">
                    Convert non-production VMs to Spot instances with 1 click.
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  <div className="text-[11px] font-bold uppercase text-zinc-500">
                    GKE Autopilot Clusters ({finopsData?.gkeClustersCount || 0}{' '}
                    Total)
                  </div>
                  <div className="text-base font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                    {finopsData?.autopilotClustersCount || 0} Autopilot Active
                  </div>
                  <div className="text-xs text-zinc-500">
                    Zero node-tax &amp; free control-plane tier vs. AWS EKS
                    $73/mo/cluster fee.
                  </div>
                </div>
              </div>

              {/* SDK 591.0.0 + 592.0.0 GA: Zero-Drain Live Node Updates, Ambient Service Mesh & Dataplane V2 */}
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">
                      GA 592.0.0
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-extrabold">
                      gcloud CLI {liveSdkVer} · Online Token Bridged
                    </span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      GKE Ambient Mesh (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        --enable-ambient-networking
                      </code>
                      ), Dataplane V2 (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        --enable-dataplane-v2
                      </code>
                      ) &amp; Zero-Drain Live Node Update (
                      <code className="px-1 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[0.92em]">
                        LIVE_UPDATE_WITHOUT_DRAIN
                      </code>
                      )
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      GKE Cluster
                    </label>
                    <input
                      type="text"
                      value={gkeClusterTarget}
                      onChange={(e) => setGkeClusterTarget(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Node Pool
                    </label>
                    <input
                      type="text"
                      value={gkeNodePoolTarget}
                      onChange={(e) => setGkeNodePoolTarget(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      Location / Region
                    </label>
                    <input
                      type="text"
                      value={gkeUpdateLocation}
                      onChange={(e) => setGkeUpdateLocation(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    disabled={liveGcloudProbeLoading}
                    onClick={() =>
                      handleRunLiveGcloudProbe(
                        `gcloud container clusters update "${gkeClusterTarget}" --location="${gkeUpdateLocation}" --enable-ambient-networking --enable-dataplane-v2 --project="${projectId}"`,
                        'GKE Ambient Mesh & Dataplane V2 Probe (gcloud 592.0.0)'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        liveGcloudProbeLoading ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Run Probe ([GA 592.0.0] --enable-ambient-networking &amp; --enable-dataplane-v2)</span>
                  </button>
                  <button
                    type="button"
                    disabled={liveGcloudProbeLoading}
                    onClick={() =>
                      handleRunLiveGcloudProbe(
                        `gcloud container node-pools update "${gkeNodePoolTarget}" --cluster="${gkeClusterTarget}" --location="${gkeUpdateLocation}" --node-config-update-mode=LIVE_UPDATE_WITHOUT_DRAIN --project="${projectId}"`,
                        'GKE LIVE_UPDATE_WITHOUT_DRAIN Probe (gcloud 592.0.0)'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        liveGcloudProbeLoading ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Run Probe (LIVE_UPDATE_WITHOUT_DRAIN)</span>
                  </button>
                  {onRunInShell && (
                    <button
                      type="button"
                      onClick={() =>
                        onRunInShell(
                          `gcloud container clusters update "${gkeClusterTarget}" --location="${gkeUpdateLocation}" --enable-ambient-networking --enable-dataplane-v2 --project="${projectId}"`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>Run Ambient Mesh + Dataplane V2 in Cloud Shell</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `gcloud container clusters update "${gkeClusterTarget}" --location="${gkeUpdateLocation}" --enable-ambient-networking --enable-dataplane-v2 --project="${projectId}"`,
                        'gke-ambient-592'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>
                      {copiedKey === 'gke-ambient-592'
                        ? 'Copied Ambient Mesh + Dataplane V2 CLI!'
                        : 'Copy [GA 592.0.0] Ambient Mesh CLI'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Universal Inline Live gcloud Probe Receipt Drawer */}
          {(liveGcloudProbeLoading || liveGcloudProbeResult) && (
            <div className="p-3 rounded-xl bg-zinc-950 text-zinc-100 border border-blue-500/40 space-y-2.5 font-mono text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 text-[11px] font-extrabold">
                    GCLOUD CLI 592.0.0 LIVE PROBE RECEIPT
                  </span>
                  {liveGcloudProbeResult?.probeMode && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-extrabold">
                      {liveGcloudProbeResult.probeMode}
                    </span>
                  )}
                  {liveGcloudProbeResult?.authBridgeMode && (
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[11px] font-bold">
                      {liveGcloudProbeResult.authBridgeMode === 'OAUTH_ACCESS_TOKEN_HEADER'
                        ? 'Online Session OAuth Bridge'
                        : 'Local ADC / gcloud Auth'}
                    </span>
                  )}
                  {typeof liveGcloudProbeResult?.durationMs === 'number' && (
                    <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 text-[11px]">
                      {liveGcloudProbeResult.durationMs} ms
                    </span>
                  )}
                  <span className="font-bold text-white">
                    {liveGcloudProbeLabel || liveGcloudProbeResult?.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveGcloudProbeResult(null)}
                  className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              {liveGcloudProbeLoading ? (
                <div className="text-blue-300 text-[11px] flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    Executing safe read-only gcloud probe with Online Session OAuth Token bridge...
                  </span>
                </div>
              ) : liveGcloudProbeResult?.error ? (
                <div className="text-red-400 text-[11px]">
                  {liveGcloudProbeResult.error}
                </div>
              ) : (
                (() => {
                  const rawStructured =
                    liveGcloudProbeResult?.parsedJson ??
                    liveGcloudProbeResult?.companionProbe?.parsedJson ??
                    (typeof liveGcloudProbeResult?.output === 'object'
                      ? liveGcloudProbeResult.output
                      : null);
                  const rows = Array.isArray(rawStructured)
                    ? rawStructured
                    : rawStructured && typeof rawStructured === 'object'
                    ? [rawStructured]
                    : null;
                  return (
                    <div className="space-y-2 text-[11px]">
                      {liveGcloudProbeResult?.explanation && (
                        <div className="text-emerald-300 leading-relaxed">
                          {liveGcloudProbeResult.explanation}
                        </div>
                      )}
                      <div className="text-zinc-400">
                        Executed Probe Command:{' '}
                        <code className="text-blue-300">
                          {liveGcloudProbeResult?.executedCommand ||
                            liveGcloudProbeResult?.requestedCommand}
                        </code>
                      </div>
                      {Array.isArray(rows) && (
                        <div className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-4 space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-zinc-400">
                            <span className="font-bold uppercase text-blue-300">
                              Structured Live Inventory Breakdown
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">
                              {rows.length} {rows.length === 1 ? 'Item' : 'Items'} Discovered
                            </span>
                          </div>
                          {rows.length === 0 ? (
                            <div className="text-[11px] text-zinc-300 py-1 flex items-center gap-1.5 flex-wrap">
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>
                                Probe succeeded with 0 matching resources in project{' '}
                                <span className="text-blue-300 font-bold">{projectId}</span> (clean state verified).
                              </span>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-40 overflow-auto">
                              {rows.slice(0, 8).map((item, idx) => {
                                const itemName =
                                  item?.name ||
                                  item?.id ||
                                  item?.serviceId ||
                                  item?.catalogId ||
                                  item?.displayName ||
                                  `Resource #${idx + 1}`;
                                const itemState =
                                  item?.state ||
                                  item?.status ||
                                  item?.stage ||
                                  item?.lifecycleState ||
                                  'ACTIVE';
                                const itemLoc =
                                  item?.region ||
                                  item?.zone ||
                                  item?.location ||
                                  'global';
                                return (
                                  <div
                                    key={idx}
                                    className="p-2 rounded bg-black/50 border border-zinc-800 flex items-center justify-between gap-2"
                                  >
                                    <div className="truncate">
                                      <div className="font-bold text-white truncate">
                                        {String(itemName).split('/').pop()}
                                      </div>
                                      <div className="text-xs text-zinc-400 truncate">
                                        {String(itemLoc).split('/').pop()} · {Object.keys(item || {}).slice(0, 4).join(', ')}
                                      </div>
                                    </div>
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-xs font-bold shrink-0">
                                      {String(itemState)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                      {liveGcloudProbeResult?.output !== undefined && (
                        <details className="rounded-lg bg-black/60 border border-zinc-800">
                          <summary className="px-2.5 py-1.5 cursor-pointer text-xs font-bold text-zinc-300 hover:text-white select-none">
                            Inspect CLI Output / Manpage Verification ({typeof liveGcloudProbeResult.output === 'string' ? `${liveGcloudProbeResult.output.length} chars` : 'JSON'})
                          </summary>
                          <pre className="p-2.5 border-t border-zinc-800 text-emerald-400 max-h-44 overflow-auto whitespace-pre-wrap text-xs">
                            {typeof liveGcloudProbeResult.output === 'string'
                              ? liveGcloudProbeResult.output
                              : JSON.stringify(liveGcloudProbeResult.output, null, 2)}
                          </pre>
                        </details>
                      )}
                    </div>
                  );
                })()
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
