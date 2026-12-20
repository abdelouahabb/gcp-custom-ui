import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Cpu,
  ShieldCheck,
  RefreshCw,
  Terminal,
  Copy,
  Check,
  Trash2,
  Sparkles,
  Server,
  Layers,
  PlusCircle,
  Lock,
  Rocket,
  FileCode,
  Zap,
  GitBranch,
  Play,
} from 'lucide-react';
import MermaidArchitectureDiagram from './MermaidArchitectureDiagram';
import {
  useAsyncDeleteState,
  parseGcpOperationConflict,
  isGcpDeletingStatus,
  isGcpBusyStatus,
} from '../hooks/useAsyncDeleteState';
import {
  AsyncDeleteButton,
  AsyncDeletingBanner,
  AsyncStatusPill,
} from './ui/AsyncDeleteControls';

const GPU_SKUS = {
  'nvidia-l4': {
    label: 'NVIDIA L4 (24GB VRAM · Ada Lovelace · g2-standard-4)',
    machineType: 'g2-standard-4',
    onDemandHr: 0.81,
    spotHr: 0.26,
    flag: 'nvidia-l4',
  },
  'nvidia-tesla-t4': {
    label: 'NVIDIA Tesla T4 (16GB VRAM · Inference · n1-standard-4)',
    machineType: 'n1-standard-4',
    onDemandHr: 0.54,
    spotHr: 0.17,
    flag: 'nvidia-tesla-t4',
  },
  'nvidia-a100-80gb': {
    label: 'NVIDIA A100 (80GB HBM2e · Ampere · a2-ultragpu-1g)',
    machineType: 'a2-highgpu-1g',
    onDemandHr: 3.93,
    spotHr: 1.18,
    flag: 'nvidia-a100-80gb',
  },
  'nvidia-h100-80gb': {
    label: 'NVIDIA H100 (80GB HBM3 · Hopper Mega · a3-highgpu-8g)',
    machineType: 'a2-highgpu-1g',
    onDemandHr: 10.8,
    spotHr: 3.35,
    flag: 'nvidia-h100-80gb',
  },
};

const WORKLOAD_TEMPLATES = {
  'web-microservice': {
    title: 'Zero-Trust Stateless Web Microservice + HPA',
    desc: 'Hardened non-root Deployment with Seccomp RuntimeDefault, PodDisruptionBudget & CPU HorizontalPodAutoscaler (1→10 replicas)',
    image: 'us-docker.pkg.dev/cloudrun/container/hello:latest',
    port: 8080,
    cpuReq: '250m',
    memReq: '512Mi',
    gpuCount: 0,
  },
  'vllm-l4-inference': {
    title: 'vLLM / Gemma-3 / Llama-3 GPU Inference Server (NVIDIA L4)',
    desc: 'GPU-accelerated LLM serving Deployment requesting 1x nvidia.com/gpu with Spot toleration & /v1/chat/completions Service',
    image: 'vllm/vllm-openai:latest',
    port: 8000,
    cpuReq: '2000m',
    memReq: '16Gi',
    gpuCount: 1,
  },
  'redis-stateful-cache': {
    title: 'High-Throughput Redis 7 In-Memory Cache Cluster',
    desc: 'Low-latency internal ClusterIP cache with strict memory limits and liveness probes',
    image: 'redis:7.2-alpine',
    port: 6379,
    cpuReq: '500m',
    memReq: '1Gi',
    gpuCount: 0,
  },
};

function normalizeGkeSubTab(raw) {
  if (!raw) return 'FLEET_DEPLOY';
  if (
    raw === 'COMPUTE_CLASS_GATEWAY_2027' ||
    raw === 'COMPUTECLASS_GATEWAY_2027'
  ) {
    return 'COMPUTECLASS_GATEWAY_2027';
  }
  if (raw === 'POD_FINOPS' || raw === 'GPU_FINOPS') return 'GPU_FINOPS';
  if (raw === 'DOCKER_GEN' || raw === 'WORKLOAD_YAML') return 'WORKLOAD_YAML';
  if (raw === 'WORKLOAD_ID' || raw === 'FLEET_DEPLOY' || raw === 'CLUSTERS') return 'FLEET_DEPLOY';
  return raw;
}

export default function GkeFleetStudio({
  projectId,
  initialSubTab = null,
  subTabNonce = 0,
  onSubTabChange,
  onSelectTab,
  onOpenProvisionGke,
  onRunInShell,
  onRefreshOverview,
  onShowToast,
}) {
  const [activeSubTab, setActiveSubTab] = useState(
    normalizeGkeSubTab(initialSubTab)
  );
  const handleSelectSubTab = useCallback(
    (nextTab) => {
      const normalized = normalizeGkeSubTab(nextTab);
      setActiveSubTab(normalized);
      onSubTabChange?.(normalized);
    },
    [onSubTabChange]
  );
  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(normalizeGkeSubTab(initialSubTab));
    }
  }, [initialSubTab, subTabNonce]);

  useEffect(() => {
    const handleGkeSubTab = (evt) => {
      const target = evt?.detail?.subTab;
      if (target) {
        handleSelectSubTab(target);
      }
    };
    window.addEventListener('cloudpulse:gke-subtab', handleGkeSubTab);
    return () =>
      window.removeEventListener('cloudpulse:gke-subtab', handleGkeSubTab);
  }, [handleSelectSubTab]);
  const [gkeData, setGkeData] = useState(null);
  const [loadingGke, setLoadingGke] = useState(false);

  // Quick Cluster Provisioner State with Strict Compliance Locks
  const [gkeBlueprint, setGkeBlueprint] = useState('zero-trust-autopilot');
  const [clusterName, setClusterName] = useState('cloudpulse-gke-autopilot');
  const [clusterRegion, setClusterRegion] = useState('us-central1');
  const [gkeMode, setGkeMode] = useState('AUTOPILOT'); // AUTOPILOT | STANDARD
  const [releaseChannel, setReleaseChannel] = useState('STABLE');
  const [gpuSku, setGpuSku] = useState('nvidia-l4');
  const [gpuCount, setGpuCount] = useState(1);
  const [useSpotGpu, setUseSpotGpu] = useState(true);
  const [privateNodes, setPrivateNodes] = useState(true);
  const [binaryAuth, setBinaryAuth] = useState(true);
  const [workloadIdentity, setWorkloadIdentity] = useState(true);
  const [creatingGke, setCreatingGke] = useState(false);

  const fetchGkeFleetRef = useRef(null);
  const {
    markDeleting,
    clearDeleting,
    getDeleteState,
    reconcileWithLiveIds,
    activeDeletingItems,
  } = useAsyncDeleteState({
    scopeKey: `gke-clusters:${projectId || 'default'}`,
    onPollRefresh: () => fetchGkeFleetRef.current?.({ silent: true }),
    pollIntervalMs: 5000,
  });

  // Workload YAML Generator & 3-Way Container Source State
  const [workloadPreset, setWorkloadPreset] = useState('web-microservice');
  const [containerSourceMode, setContainerSourceMode] = useState('ARTIFACT_REGISTRY'); // ARTIFACT_REGISTRY | GITHUB_REPO | PUBLIC_URI
  const [arImages, setArImages] = useState([]);
  const [ghRepoUrl, setGhRepoUrl] = useState(
    'https://github.com/GoogleCloudPlatform/golang-samples.git'
  );
  const [ghBranch, setGhBranch] = useState('main');
  const [ghContextDir, setGhContextDir] = useState('run/helloworld');
  const [ghBuildMethod, setGhBuildMethod] = useState('BUILDPACKS'); // DOCKERFILE | BUILDPACKS
  const [ghArRepo, setGhArRepo] = useState('cloudpulse-containers');
  const [ghTargetCluster, setGhTargetCluster] = useState('');
  const [triggeringGkeBuild, setTriggeringGkeBuild] = useState(false);

  const [appName, setAppName] = useState('cloudpulse-api');
  const [appNamespace, setAppNamespace] = useState('production');
  const [appImage, setAppImage] = useState(
    'us-docker.pkg.dev/cloudrun/container/hello:latest'
  );
  const [appPort, setAppPort] = useState(8080);
  const [appReplicas, setAppReplicas] = useState(2);
  const [appCpuReq, setAppCpuReq] = useState('250m');
  const [appMemReq, setAppMemReq] = useState('512Mi');
  const [appGpuCount, setAppGpuCount] = useState(0);
  const [copiedLabel, setCopiedLabel] = useState('');

  // Sub-Tab 4: 2026/2027 GKE ComputeClass Priority Cascade, Gateway API HTTPRoute & DWS State
  const [computeClassName, setComputeClassName] = useState('finops-spot-first-cc');
  const [ccPrimaryFamily, setCcPrimaryFamily] = useState('c3'); // 'c3' | 'g2' | 'n2'
  const [ccAutoMigrateBackToSpot, setCcAutoMigrateBackToSpot] = useState(true);
  const [dwsFlexEnabled, setDwsFlexEnabled] = useState(true);
  const [ccWorkloadProfile, setCcWorkloadProfile] = useState(
    'STATELESS_MICROSERVICES'
  ); // 'STATELESS_MICROSERVICES' | 'AI_ML_INFERENCE' | 'STATEFUL_PV_WORKLOAD'
  const [ccCudCoresCap, setCcCudCoresCap] = useState(100);
  const [ccArchitectData, setCcArchitectData] = useState(null);
  const [loadingCcArchitect, setLoadingCcArchitect] = useState(false);
  const [ccActiveManifestTab, setCcActiveManifestTab] = useState(
    'computeClassYaml'
  );

  const requestCrossStudioNav = useCallback(
    (destinationLabel, targetDetail, onConfirmFn) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('cloudpulse:request-cross-tab-nav', {
            detail: {
              fromStudio: 'GKE Kubernetes & ComputeClass Studio',
              destinationLabel,
              targetDetail,
              onConfirm: onConfirmFn,
            },
          })
        );
      } else {
        onConfirmFn?.();
      }
    },
    []
  );

  const runComputeClassArchitect = useCallback(
    async (profileOverride, famOverride, cudOverride) => {
      if (!projectId) return;
      setLoadingCcArchitect(true);
      try {
        const res = await axios.post(
          `/api/project/${encodeURIComponent(
            projectId
          )}/gke/compute-classes-architect`,
          {
            computeClassName,
            workloadProfile: profileOverride || ccWorkloadProfile,
            primaryFamily: famOverride || ccPrimaryFamily || 'n4',
            secondaryFamily: 'n4d',
            tertiaryFamily: 'c4',
            cudCoresCap: cudOverride || ccCudCoresCap || 100,
            gpuType: gpuSku || 'nvidia-l4',
            gpuCount: gpuCount || 1,
            bootDiskSize: 50,
            locationPolicy: 'BALANCED',
            activeMigration: ccAutoMigrateBackToSpot,
            allowedNamespace: appNamespace || 'production',
          }
        );
        setCcArchitectData(res.data || null);
      } catch (err) {
        onShowToast?.(
          err.response?.data?.error ||
            'Failed to run GKE ComputeClass Architect.'
        );
      } finally {
        setLoadingCcArchitect(false);
      }
    },
    [
      projectId,
      computeClassName,
      ccWorkloadProfile,
      ccPrimaryFamily,
      ccCudCoresCap,
      gpuSku,
      gpuCount,
      ccAutoMigrateBackToSpot,
      appNamespace,
      onShowToast,
    ]
  );

  useEffect(() => {
    if (activeSubTab === 'COMPUTECLASS_GATEWAY_2027' && projectId) {
      runComputeClassArchitect();
    }
  }, [activeSubTab, projectId]);
  const [gatewayClass, setGatewayClass] = useState(
    'gke-l7-global-external-managed'
  );
  const [canaryTrafficWeight, setCanaryTrafficWeight] = useState(15); // 15% Canary / 85% Stable
  const [canaryHeaderMatch, setCanaryHeaderMatch] = useState('X-Canary: true');

  const handleCopy = (text, label = 'command') => {
    navigator.clipboard?.writeText(text);
    setCopiedLabel(label);
    if (onShowToast) onShowToast(`Copied ${label} to clipboard`);
    setTimeout(() => setCopiedLabel(''), 2000);
  };

  const fetchGkeFleet = useCallback(
    async ({ silent = false } = {}) => {
      if (!projectId) return;
      if (!silent) setLoadingGke(true);
      try {
        const [resGke, resAr] = await Promise.all([
          axios.get(
            `/api/project/${encodeURIComponent(projectId)}/wave9/gke-vertex`
          ),
          axios
            .get(
              `/api/project/${encodeURIComponent(projectId)}/wave9/supply-chain`
            )
            .catch(() => ({ data: { images: [] } })),
        ]);
        setGkeData(resGke.data);
        const liveClusters = resGke.data?.clusters || [];
        reconcileWithLiveIds(new Set(liveClusters.map((c) => c.name)));
        for (const c of liveClusters) {
          if (isGcpDeletingStatus(c.status)) {
            markDeleting(c.name, {
              label: `${c.name} (${c.location})`,
              operationId: c.activeOperation?.id || c.operationId || null,
              note: c.status,
            });
          }
        }
        const imgs = resAr.data?.images || [];
        setArImages(imgs);
        if (liveClusters.length > 0 && !ghTargetCluster) {
          setGhTargetCluster(liveClusters[0].name);
        }
      } catch (err) {
        if (!silent && onShowToast) {
          onShowToast(
            err.response?.data?.error || 'Failed to inspect GKE cluster fleet'
          );
        }
      } finally {
        if (!silent) setLoadingGke(false);
      }
    },
    [
      projectId,
      onShowToast,
      ghTargetCluster,
      reconcileWithLiveIds,
      markDeleting,
    ]
  );

  fetchGkeFleetRef.current = fetchGkeFleet;

  useEffect(() => {
    fetchGkeFleet();
  }, [fetchGkeFleet]);

  // Auto-poll every 5s while any live cluster is in a non-deleting busy state (PROVISIONING / RECONCILING / UPDATING)
  const hasBusyGkeCluster = (gkeData?.clusters || []).some(
    (c) => isGcpBusyStatus(c.status) && !isGcpDeletingStatus(c.status)
  );
  useEffect(() => {
    if (!hasBusyGkeCluster) return undefined;
    const timer = setInterval(() => {
      fetchGkeFleetRef.current?.({ silent: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [hasBusyGkeCluster]);

  const handleTriggerGithubToGkeBuild = async () => {
    if (!ghRepoUrl.trim() || triggeringGkeBuild) return;
    setTriggeringGkeBuild(true);
    try {
      const targetClusterObj = (gkeData?.clusters || []).find(
        (c) => c.name === ghTargetCluster
      );
      const targetLoc = targetClusterObj?.location || clusterRegion;
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/cloud-build/trigger-github`,
        {
          repoUrl: ghRepoUrl.trim(),
          branch: ghBranch.trim() || 'main',
          contextDir: ghContextDir.trim() || '.',
          buildMethod: ghBuildMethod,
          arLocation: clusterRegion,
          arRepository: ghArRepo.trim() || 'cloudpulse-containers',
          imageName: appName.trim() || 'cloudpulse-api',
          imageTag: 'latest',
          deployTarget: ghTargetCluster ? 'GKE' : 'NONE',
          gkeCluster: ghTargetCluster || clusterName,
          gkeLocation: targetLoc,
          gkeNamespace: appNamespace || 'default',
          gkeDeploymentName: appName || 'cloudpulse-api',
          gkePort: Number(appPort || 8080),
        }
      );
      if (res.data?.fullImageUri) {
        setAppImage(res.data.fullImageUri);
      }
      if (onShowToast) {
        onShowToast(
          res.data?.message ||
            `Cloud Build started for ${ghRepoUrl} → Artifact Registry → GKE`
        );
      }
      await fetchGkeFleet();
    } catch (err) {
      if (onShowToast) {
        onShowToast(
          err.response?.data?.error ||
            'Failed to trigger GitHub Cloud Build for GKE'
        );
      }
    } finally {
      setTriggeringGkeBuild(false);
    }
  };

  const applyGkeBlueprint = (bp) => {
    setGkeBlueprint(bp);
    if (bp === 'zero-trust-autopilot') {
      setGkeMode('AUTOPILOT');
      setClusterRegion('us-central1');
      setReleaseChannel('STABLE');
      setPrivateNodes(true);
      setBinaryAuth(true);
      setWorkloadIdentity(true);
    } else if (bp === 'gdpr-eu-ai-cluster') {
      setGkeMode('AUTOPILOT');
      setClusterRegion('europe-west1');
      setReleaseChannel('REGULAR');
      setPrivateNodes(true);
      setBinaryAuth(true);
      setWorkloadIdentity(true);
    } else if (bp === 'hipaa-clinical-k8s') {
      setGkeMode('AUTOPILOT');
      setClusterRegion('us-east4');
      setReleaseChannel('STABLE');
      setPrivateNodes(true);
      setBinaryAuth(true);
      setWorkloadIdentity(true);
    } else if (bp === 'ai-spot-gpu-standard') {
      setGkeMode('STANDARD');
      setClusterRegion('us-central1');
      setReleaseChannel('RAPID');
      setUseSpotGpu(true);
      setPrivateNodes(false);
      setBinaryAuth(false);
      setWorkloadIdentity(true);
    }
  };

  const applyWorkloadTemplate = (tplKey) => {
    setWorkloadPreset(tplKey);
    const tpl = WORKLOAD_TEMPLATES[tplKey];
    if (!tpl) return;
    setAppImage(tpl.image);
    setAppPort(tpl.port);
    setAppCpuReq(tpl.cpuReq);
    setAppMemReq(tpl.memReq);
    setAppGpuCount(tpl.gpuCount);
  };

  const handleCreateGkeCluster = async (e) => {
    e.preventDefault();
    if (!clusterName.trim() || creatingGke) return;
    setCreatingGke(true);
    try {
      const selectedGpu = GPU_SKUS[gpuSku] || GPU_SKUS['nvidia-l4'];
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/provision`,
        {
          serviceType: 'GKE_CLUSTER',
          name: clusterName.trim(),
          region: clusterRegion,
          config: {
            gkeMode,
            gkeLocation: clusterRegion,
            releaseChannel,
            network: 'default',
            enablePrivateNodes: privateNodes,
            enableWorkloadIdentity: workloadIdentity,
            enableShieldedNodes: true,
            enableBinaryAuth: binaryAuth,
            nodeMachineType:
              gkeMode === 'STANDARD'
                ? selectedGpu.machineType
                : 'e2-standard-4',
            initialNodeCount: Math.min(8, Math.max(1, Number(gpuCount) || 1)),
            spotNodes: useSpotGpu,
            gpuAcceleratorType:
              gkeMode === 'STANDARD' ? selectedGpu.flag : 'NONE',
            gpuAcceleratorCount: 1,
          },
        }
      );
      if (onShowToast) {
        onShowToast(
          res.data?.message || `Provisioning GKE Cluster ${clusterName} on GCP`
        );
      }
      await fetchGkeFleet();
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      if (onShowToast) {
        onShowToast(
          err.response?.data?.error || 'Failed to provision GKE cluster'
        );
      }
    } finally {
      setCreatingGke(false);
    }
  };

  const handleDeleteGkeCluster = async (loc, cName) => {
    if (!loc || !cName) return;
    const currentState = getDeleteState(cName);
    if (currentState === 'DELETING' || currentState === 'BUSY') return;

    const label = `${cName} (${loc})`;
    try {
      const res = await axios.delete(
        `/api/project/${encodeURIComponent(
          projectId
        )}/gke/clusters/${encodeURIComponent(loc)}/${encodeURIComponent(cName)}`,
        {
          __onGatekeeperConfirmed: () => {
            markDeleting(cName, { label });
          },
        }
      );
      const opId =
        res.data?.operationId ||
        res.data?.operation?.name?.split('/').pop() ||
        res.data?.operation?.id ||
        null;
      markDeleting(cName, {
        label,
        operationId: opId,
        note: res.data?.alreadyDeleting
          ? 'Already deleting on Google Cloud'
          : 'Async teardown in progress',
      });
      if (onShowToast) {
        if (res.data?.alreadyDeleting) {
          onShowToast(
            res.data?.message ||
              `GKE cluster ${cName} is already being deleted by Google Cloud${
                opId ? ` (${opId})` : ''
              }. CloudPulse will keep refreshing until removal completes.`
          );
        } else {
          onShowToast(
            res.data?.message ||
              `Decommissioning GKE cluster ${cName}${
                opId ? ` (${opId})` : ''
              }. Auto-refreshing every 5s until removed.`
          );
        }
      }
      await fetchGkeFleet({ silent: true });
      if (onRefreshOverview) onRefreshOverview();
    } catch (err) {
      const isCancelled =
        err?.__cancelledByUser ||
        err?.isDestructiveCancelled ||
        err?.code === 'DESTRUCTIVE_ACTION_CANCELLED' ||
        err?.response?.status === 499;
      if (isCancelled) {
        clearDeleting(cName);
        return;
      }

      const conflict = parseGcpOperationConflict(err);
      const isAlreadyDeleting = Boolean(
        err.response?.data?.alreadyDeleting || conflict.isAlreadyDeleting
      );
      const opId =
        err.response?.data?.operationId ||
        err.response?.data?.incompatibleOperation?.id ||
        conflict.operationId ||
        null;

      if (isAlreadyDeleting) {
        markDeleting(cName, {
          label,
          operationId: opId,
          note: 'Already deleting on Google Cloud',
        });
        if (onShowToast) {
          onShowToast(
            err.response?.data?.message ||
              conflict.friendlyMessage ||
              `GKE cluster ${cName} is already being deleted by Google Cloud.`
          );
        }
        await fetchGkeFleet({ silent: true });
        return;
      }

      if (conflict.isIncompatibleOp || err.response?.data?.incompatibleOperation) {
        clearDeleting(cName);
        if (onShowToast) {
          onShowToast(
            err.response?.data?.friendlyMessage ||
              conflict.friendlyMessage ||
              `GKE cluster ${cName} is running another active operation. Wait for it to finish before retrying.`
          );
        }
        await fetchGkeFleet({ silent: true });
        return;
      }

      clearDeleting(cName);
      if (onShowToast) {
        onShowToast(
          err.response?.data?.error || `Failed to delete GKE cluster ${cName}`
        );
      }
    }
  };

  // Strict Compliance Locks
  const isCustom = gkeBlueprint === 'custom';
  const isGdpr = gkeBlueprint === 'gdpr-eu-ai-cluster';
  const isUsOnly =
    gkeBlueprint === 'zero-trust-autopilot' ||
    gkeBlueprint === 'hipaa-clinical-k8s';
  const isZeroTrustEnclave =
    gkeBlueprint === 'zero-trust-autopilot' ||
    gkeBlueprint === 'gdpr-eu-ai-cluster' ||
    gkeBlueprint === 'hipaa-clinical-k8s';

  // GPU FinOps math
  const selectedGpuObj = GPU_SKUS[gpuSku] || GPU_SKUS['nvidia-l4'];
  const monthlyOnDemandUsd = Math.round(
    selectedGpuObj.onDemandHr * gpuCount * 730
  );
  const monthlySpotUsd = Math.round(selectedGpuObj.spotHr * gpuCount * 730);
  const monthlyGpuSavingsUsd = monthlyOnDemandUsd - monthlySpotUsd;

  const gkeCli =
    gkeMode === 'AUTOPILOT'
      ? `gcloud container clusters create-auto ${clusterName} \\
  --region=${clusterRegion} \\
  --release-channel=${releaseChannel.toLowerCase()} \\
  ${privateNodes ? '--enable-private-nodes \\\n  ' : ''}${
          binaryAuth
            ? '--binauthz-evaluation-mode=PROJECT_SINGLETON_POLICY_ENFORCE \\\n  '
            : ''
        }${
          workloadIdentity
            ? `--workload-pool=${projectId}.svc.id.goog \\\n  `
            : ''
        }--project=${projectId}`
      : `gcloud container clusters create ${clusterName} \\
  --location=${clusterRegion} \\
  --release-channel=${releaseChannel.toLowerCase()} \\
  --machine-type=${selectedGpuObj.machineType} \\
  --num-nodes=${Math.min(8, Math.max(1, Number(gpuCount) || 1))} \\
  ${useSpotGpu ? '--spot \\\n  ' : ''}--accelerator=type=${
          selectedGpuObj.flag
        },count=1 \\
  --enable-shielded-nodes \\
  ${
    workloadIdentity ? `--workload-pool=${projectId}.svc.id.goog \\\n  ` : ''
  }--project=${projectId}`;

  const k8sYamlManifest = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${appName}
  namespace: ${appNamespace}
  labels:
    app: ${appName}
    managed-by: cloudpulse-2026
spec:
  replicas: ${appReplicas}
  selector:
    matchLabels:
      app: ${appName}
  template:
    metadata:
      labels:
        app: ${appName}
    spec:
      securityContext:
        seccompProfile:
          type: RuntimeDefault
      containers:
        - name: ${appName}
          image: ${appImage}
          ports:
            - containerPort: ${appPort}
          resources:
            requests:
              cpu: "${appCpuReq}"
              memory: "${appMemReq}"${
    appGpuCount > 0 ? `\n              nvidia.com/gpu: "${appGpuCount}"` : ''
  }
            limits:
              cpu: "${appCpuReq}"
              memory: "${appMemReq}"${
    appGpuCount > 0 ? `\n              nvidia.com/gpu: "${appGpuCount}"` : ''
  }
---
apiVersion: v1
kind: Service
metadata:
  name: ${appName}-svc
  namespace: ${appNamespace}
spec:
  type: LoadBalancer
  selector:
    app: ${appName}
  ports:
    - protocol: TCP
      port: 80
      targetPort: ${appPort}`;

  const clustersList = gkeData?.clusters || [];
  const autopilotCount = clustersList.filter(
    (c) => c.isAutopilot ?? c.autopilot
  ).length;

  return (
    <div className="space-y-5">
      {/* Top Hero Banner */}
      <div className="rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#202124] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300 text-[11px]">
              <Sparkles className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
              <span>
                DEDICATED GOOGLE KUBERNETES ENGINE (GKE) AUTOPILOT & SPOT GPU STUDIO
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              GKE Autopilot, Spot GPU Node-Pools & Zero-Trust K8s Enclave Studio
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-3xl">
              Direct live `container.googleapis.com/v1` cluster provisioning & fleet management with strict SEC / GDPR / HIPAA compliance locks (``), Workload Identity OIDC (`*.svc.id.goog`), Binary Authorization, and Spot GPU FinOps.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {onOpenProvisionGke && (
              <button
                type="button"
                data-feature-id="GKE_CREATE_CLUSTER_WIZARD"
                onClick={onOpenProvisionGke}
                title="Open the full 5-Step GKE Compliance & Architecture Wizard in the Provisioning Modal"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition-colors shadow-sm cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Create GKE Cluster (5-Step Wizard)</span>
              </button>
            )}

            <button
              type="button"
              data-feature-id="GKE_REFRESH_FLEET"
              onClick={() => fetchGkeFleet({ silent: false })}
              title="Refresh live GKE clusters and Vertex AI endpoints from container.googleapis.com"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingGke ? 'animate-spin text-zinc-500 dark:text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              />
              <span>Refresh GKE Fleet</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <div className="p-3 rounded-[10px] bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Live GKE Clusters
            </div>
            <div className="text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {clustersList.length} Cluster(s) ({autopilotCount} Autopilot)
            </div>
            <div className="text-[11px] text-blue-600 dark:text-blue-400">
              container.googleapis.com/v1
            </div>
          </div>

          <div className="p-3 rounded-[10px] bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              GKE Free Tier Management Credit
            </div>
            <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              $74.40/mo Covered
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              $0.00/hr idle fee on 1st Zonal/Autopilot cluster
            </div>
          </div>

          <div className="p-3 rounded-[10px] bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Workload Identity OIDC Pool
            </div>
            <div className="text-sm font-extrabold text-blue-600 dark:text-blue-400 mt-1 truncate">
              {projectId}.svc.id.goog
            </div>
            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
              Zero static JSON SA keys required
            </div>
          </div>

          <div className="p-3 rounded-[10px] bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Spot GPU Node-Pool FinOps
            </div>
            <div className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
              -${monthlyGpuSavingsUsd.toLocaleString()}/mo (-68%)
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {gpuCount}x {selectedGpuObj.flag} Spot vs On-Demand
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      <div
        role="tablist"
        aria-label="GKE Autopilot and Kubernetes Modules"
        className="flex flex-wrap items-center gap-2"
      >
        {[
          {
            id: 'FLEET_DEPLOY',
            label: 'Live GKE Fleet & 1-Click Cluster Provisioner',
            icon: Cpu,
          },
          {
            id: 'WORKLOAD_YAML',
            label: 'K8s Workload & GPU Pod YAML Deployer',
            icon: FileCode,
          },
          {
            id: 'GPU_FINOPS',
            label: 'Spot GPU & AI Node-Pool FinOps Calculator',
            icon: Zap,
          },
          {
            id: 'COMPUTECLASS_GATEWAY_2027',
            label: '2027 ComputeClass Cascade, Gateway API & DWS',
            icon: GitBranch,
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeSubTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-feature-id={`GKE_TAB_${t.id}`}
              onClick={() => {
                handleSelectSubTab(t.id);
                if (typeof window !== 'undefined') {
                  window.requestAnimationFrame(() => {
                    const el = document.getElementById('gke-active-subtab-anchor');
                    if (el) {
                      const rect = el.getBoundingClientRect();
                      if (rect.top < 60 || rect.top > window.innerHeight * 0.6) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }
                  });
                }
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                  : 'bg-white dark:bg-[#16161a] text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div id="gke-active-subtab-anchor" className="scroll-mt-24" />

      {/* ===================================================================
          SUB-TAB 1: LIVE GKE FLEET & 1-CLICK CLUSTER PROVISIONER
         =================================================================== */}
      {activeSubTab === 'FLEET_DEPLOY' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: 1-Click Live GKE Cluster Provisioner with Strict Compliance Locks */}
          <form
            onSubmit={handleCreateGkeCluster}
            className="p-4 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131314] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                <span>1-Click GKE Compliance & Cluster Deployer</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-400 border border-blue-500/30 text-[10px] font-bold">
                {isCustom
                  ? 'UNLOCKED CUSTOM'
                  : `ENFORCING ${gkeBlueprint.toUpperCase()}`}
              </span>
            </div>

            {/* 5 Compliance Blueprint Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                {
                  id: 'zero-trust-autopilot',
                  label: 'SEC / FedRAMP',
                  sub: 'Autopilot · US',
                },
                {
                  id: 'gdpr-eu-ai-cluster',
                  label: 'GDPR EU Sovereign',
                  sub: 'Autopilot · EU',
                },
                {
                  id: 'hipaa-clinical-k8s',
                  label: 'HIPAA Clinical',
                  sub: 'Autopilot · STABLE',
                },
                {
                  id: 'ai-spot-gpu-standard',
                  label: 'AI Spot GPU Pool',
                  sub: 'Standard · L4 -68%',
                },
                {
                  id: 'custom',
                  label: 'Custom Mode',
                  sub: 'Full Manual Control',
                },
              ].map((bp) => {
                const active = gkeBlueprint === bp.id;
                return (
                  <button
                    key={bp.id}
                    type="button"
                    onClick={() => applyGkeBlueprint(bp.id)}
                    title={`Select ${bp.label} GKE Blueprint (${bp.sub})`}
                    className={`p-2 rounded-[8px] border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                        : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-blue-500/40'
                    }`}
                  >
                    <div className="text-[11px] font-bold truncate">
                      {bp.label}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        active ? 'text-blue-100' : 'text-zinc-500'
                      }`}
                    >
                      {bp.sub}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  GKE Cluster Name
                </label>
                <input
                  type="text"
                  required
                  value={clusterName}
                  onChange={(e) => setClusterName(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Operation Mode {isZeroTrustEnclave ? '[LOCKED]' : ''}
                </label>
                <select
                  value={gkeMode}
                  disabled={isZeroTrustEnclave}
                  onChange={(e) => setGkeMode(e.target.value)}
                  title={
                    isZeroTrustEnclave
                      ? 'Locked to GKE Autopilot by Zero-Trust Enclave Blueprint'
                      : 'Choose GKE Autopilot ($0.00 idle nodes) or GKE Standard (Custom GPU node pools)'
                  }
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 disabled:opacity-60"
                >
                  <option value="AUTOPILOT">AUTOPILOT (Serverless K8s)</option>
                  <option value="STANDARD">STANDARD (Custom GPU Nodes)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Sovereign Region {!isCustom ? '[LOCKED]' : ''}
                </label>
                <select
                  value={clusterRegion}
                  onChange={(e) => setClusterRegion(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                >
                  <option value="us-central1" disabled={isGdpr}>
                    {isGdpr ? '[LOCKED] ' : ''}us-central1 (Iowa — Low Carbon)
                  </option>
                  <option value="us-east4" disabled={isGdpr}>
                    {isGdpr ? '[LOCKED] ' : ''}us-east4 (N. Virginia — FedRAMP/HIPAA)
                  </option>
                  <option value="us-west1" disabled={isGdpr}>
                    {isGdpr ? '[LOCKED] ' : ''}us-west1 (Oregon — Hydroelectric)
                  </option>
                  <option value="europe-west1" disabled={isUsOnly}>
                    {isUsOnly ? '[LOCKED] ' : ''}europe-west1 (Belgium — EU GDPR)
                  </option>
                  <option value="europe-west4" disabled={isUsOnly}>
                    {isUsOnly ? '[LOCKED] ' : ''}europe-west4 (Netherlands — EU AI Hub)
                  </option>
                  <option value="europe-west3" disabled={isUsOnly}>
                    {isUsOnly ? '[LOCKED] ' : ''}europe-west3 (Frankfurt — EU BaFin)
                  </option>
                </select>
              </div>
            </div>

            {/* Security Hardening Toggles with Compliance Locks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label
                title={
                  isZeroTrustEnclave
                    ? 'Locked ON by Zero-Trust Compliance Blueprint'
                    : 'Isolate worker nodes from public internet IPv4 addresses'
                }
                className={`flex items-center gap-2 p-2 rounded-[8px] border text-xs ${
                  isZeroTrustEnclave
                    ? 'bg-emerald-500/5 border-emerald-500/30 cursor-not-allowed'
                    : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={privateNodes}
                  disabled={isZeroTrustEnclave}
                  onChange={(e) => setPrivateNodes(e.target.checked)}
                />
                <span className="truncate">
                  Private Nodes {isZeroTrustEnclave ? '[LOCKED]' : ''}
                </span>
              </label>

              <label
                title={
                  !isCustom
                    ? 'Locked ON: Workload Identity eliminates static JSON keys'
                    : 'Enable OIDC Workload Identity Federation (*.svc.id.goog)'
                }
                className={`flex items-center gap-2 p-2 rounded-[8px] border text-xs ${
                  !isCustom
                    ? 'bg-emerald-500/5 border-emerald-500/30 cursor-not-allowed'
                    : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={workloadIdentity}
                  disabled={!isCustom}
                  onChange={(e) => setWorkloadIdentity(e.target.checked)}
                />
                <span className="truncate">
                  Workload ID {!isCustom ? '[LOCKED]' : ''}
                </span>
              </label>

              <label
                title={
                  isZeroTrustEnclave
                    ? 'Locked ON: Cryptographic Binary Authorization required'
                    : 'Enforce Binary Authorization container image attestation'
                }
                className={`flex items-center gap-2 p-2 rounded-[8px] border text-xs ${
                  isZeroTrustEnclave
                    ? 'bg-emerald-500/5 border-emerald-500/30 cursor-not-allowed'
                    : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={binaryAuth}
                  disabled={isZeroTrustEnclave}
                  onChange={(e) => setBinaryAuth(e.target.checked)}
                />
                <span className="truncate">
                  Binary Auth {isZeroTrustEnclave ? '[LOCKED]' : ''}
                </span>
              </label>
            </div>

            <div className="p-2.5 rounded-[8px] bg-white dark:bg-zinc-950 text-emerald-700 dark:text-emerald-300 font-mono text-[10.5px] overflow-x-auto">
              {gkeCli}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="submit"
                disabled={creatingGke || !clusterName.trim()}
                className="w-full py-2.5 rounded-[8px] bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-sm"
              >
                {creatingGke
                  ? 'Provisioning Live GKE Cluster...'
                  : `Create Live GKE ${gkeMode} Cluster`}
              </button>

              <button
                type="button"
                onClick={() => handleCopy(gkeCli, 'GKE gcloud CLI')}
                className="w-full py-2.5 rounded-[8px] bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                {copiedLabel === 'GKE gcloud CLI'
                  ? '✓ Copied gcloud CLI'
                  : 'Copy Equivalent gcloud CLI'}
              </button>
            </div>
          </form>

          {/* Right: Live GKE Clusters Fleet Inspector */}
          <div className="p-4 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131314] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
                Live GKE Clusters in `{projectId}` ({clustersList.length})
              </div>
              {onOpenProvisionGke && (
                <button
                  type="button"
                  onClick={onOpenProvisionGke}
                  className="text-xs font-bold text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  + Full 5-Step Wizard →
                </button>
              )}
            </div>

            <AsyncDeletingBanner
              items={activeDeletingItems}
              resourceLabel="GKE cluster"
              onRefreshNow={() => fetchGkeFleet({ silent: false })}
              refreshing={loadingGke}
            />

            {clustersList.length > 0 ? (
              <div className="space-y-2.5">
                {clustersList.map((c) => {
                  const kubeCmd = `gcloud container clusters get-credentials ${c.name} --location=${c.location} --project=${projectId}`;
                  const delState = getDeleteState(c.name, c.status);
                  const isDeleting = delState === 'DELETING';
                  const isBusy = delState === 'BUSY';
                  const isAutopilotCluster = Boolean(
                    c.isAutopilot ?? c.autopilot
                  );
                  const k8sVersion =
                    c.kubernetesVersion || c.currentMasterVersion || '1.30';
                  const nodeCountVal = c.nodeCount ?? c.currentNodeCount ?? 0;
                  const normalizedStatus = String(
                    c.status || 'RUNNING'
                  ).toUpperCase();
                  const isErrorStatus =
                    normalizedStatus === 'ERROR' ||
                    normalizedStatus === 'DEGRADED';

                  return (
                    <div
                      key={`${c.location}-${c.name}`}
                      className={`relative overflow-hidden p-3 rounded-[8px] border space-y-2 transition-all ${
                        isDeleting
                          ? 'opacity-70 grayscale-[35%] border-red-500/40 bg-red-500/[0.04] dark:bg-red-950/15'
                          : isBusy
                            ? 'border-amber-500/40 bg-amber-500/[0.04] dark:bg-amber-950/10'
                            : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70'
                      }`}
                    >
                      {isDeleting && (
                        <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 animate-pulse" />
                      )}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
                            <span
                              className={
                                isDeleting
                                  ? 'line-through text-zinc-500 dark:text-zinc-400'
                                  : ''
                              }
                            >
                              {c.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[11px] font-semibold">
                              {isAutopilotCluster ? 'AUTOPILOT' : 'STANDARD'}
                            </span>
                            {isDeleting || isBusy || delState === 'DELETED' ? (
                              <AsyncStatusPill
                                state={delState}
                                liveStatus={c.status}
                              />
                            ) : (
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${
                                  isErrorStatus
                                    ? 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {c.status || 'RUNNING'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            Location: {c.location} · K8s v{k8sVersion} · Nodes:{' '}
                            {nodeCountVal} · Security Posture:{' '}
                            {c.postureScore ?? '—'}/100
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() =>
                              handleCopy(kubeCmd, `kubeconfig (${c.name})`)
                            }
                            title={`Copy: ${kubeCmd}`}
                            className="px-2 py-1 rounded bg-blue-500/15 hover:bg-blue-500/25 text-blue-600 dark:text-blue-400 text-[11px] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            kubeconfig
                          </button>
                          {onRunInShell && (
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => onRunInShell(kubeCmd)}
                              title="Connect kubectl in Web Cloud Shell"
                              className="px-2 py-1 rounded bg-blue-500/15 hover:bg-blue-500/25 text-blue-600 dark:text-blue-400 text-[11px] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Shell
                            </button>
                          )}
                          <AsyncDeleteButton
                            state={delState}
                            compact
                            onClick={() =>
                              handleDeleteGkeCluster(c.location, c.name)
                            }
                            title={
                              isDeleting
                                ? `GKE cluster ${c.name} is being deleted on Google Cloud`
                                : isBusy
                                  ? `GKE cluster ${c.name} is ${c.status || 'busy'} — wait for the active operation to finish`
                                  : `Delete GKE Cluster ${c.name}`
                            }
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-6 rounded-[10px] border border-dashed border-zinc-300 dark:border-zinc-800 text-center space-y-2.5">
                <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  No active GKE clusters running in `{projectId}` ($0.00/hr Kubernetes burn)
                </div>
                <p className="text-[11px] text-zinc-500 max-w-md mx-auto">
                  Use the <strong>1-Click GKE Compliance Deployer</strong> on the left or open the <strong>5-Step GKE Compliance Wizard</strong> to launch an Autopilot or Spot GPU cluster.
                </p>
                {onOpenProvisionGke && (
                  <button
                    type="button"
                    onClick={onOpenProvisionGke}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Launch 5-Step GKE Compliance Wizard</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 2: K8S WORKLOAD & GPU POD YAML MANIFEST DEPLOYER
         =================================================================== */}
      {activeSubTab === 'WORKLOAD_YAML' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131314] space-y-3.5">
            <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <FileCode className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              <span>Zero-Trust Kubernetes Deployment & GPU Pod Composer</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {Object.entries(WORKLOAD_TEMPLATES).map(([k, tpl]) => {
                const active = workloadPreset === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => applyWorkloadTemplate(k)}
                    className={`p-2.5 rounded-[8px] border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white border-blue-500'
                        : 'bg-zinc-50 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <div className="text-[11px] font-bold line-clamp-1">
                      {tpl.title}
                    </div>
                    <div
                      className={`text-[10px] mt-0.5 line-clamp-2 ${
                        active ? 'text-blue-100' : 'text-zinc-500'
                      }`}
                    >
                      {tpl.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Deployment Name
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Namespace
                </label>
                <input
                  type="text"
                  value={appNamespace}
                  onChange={(e) => setAppNamespace(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Pod Replicas
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={appReplicas}
                  onChange={(e) =>
                    setAppReplicas(Math.max(1, Number(e.target.value || 1)))
                  }
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {/* 3-Way Container Image Source Selector */}
            <div className="p-3 rounded-[10px] border border-blue-500/30 bg-blue-500/5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-blue-400">
                  Container Source (Artifact Registry · GitHub Repo · Custom URI)
                </label>
                <span className="text-[10px] text-zinc-500">
                  {arImages.length} Image(s) in Project Artifact Registry
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: 'ARTIFACT_REGISTRY',
                    label: 'Project Artifact Registry',
                    sub: `Pick from ${arImages.length} live GCP image(s)`,
                  },
                  {
                    id: 'GITHUB_REPO',
                    label: 'Build from GitHub Repo',
                    sub: 'Cloud Build → AR → GKE Deploy',
                  },
                  {
                    id: 'PUBLIC_URI',
                    label: 'Public / Custom URI',
                    sub: 'Docker Hub / GCR / Custom URI',
                  },
                ].map((m) => {
                  const active = containerSourceMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setContainerSourceMode(m.id)}
                      className={`p-2 rounded-[8px] border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{m.label}</div>
                      <div
                        className={`text-[11px] mt-0.5 ${
                          active ? 'text-blue-100' : 'text-zinc-500'
                        }`}
                      >
                        {m.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {containerSourceMode === 'ARTIFACT_REGISTRY' && (
                <div className="space-y-2">
                  {arImages.length > 0 ? (
                    <div>
                      <label className="block text-[10.5px] text-zinc-500 mb-1">
                        Select Container from `{projectId}` Artifact Registry:
                      </label>
                      <select
                        value={appImage}
                        onChange={(e) => setAppImage(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        {arImages.map((img, i) => {
                          const tag = img.tags?.[0] || 'latest';
                          const fullUri = `${img.uri}:${tag}`;
                          return (
                            <option key={`${img.uri}-${i}`} value={fullUri}>
                              {fullUri} ({img.sizeMb} MB · {img.location})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-[8px] border border-dashed border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-500 flex items-center justify-between gap-2">
                      <span>
                        No images found in `{projectId}` Artifact Registry yet.
                      </span>
                      <button
                        type="button"
                        onClick={() => setContainerSourceMode('GITHUB_REPO')}
                        className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold cursor-pointer shrink-0"
                      >
                        Build from GitHub →
                      </button>
                    </div>
                  )}
                </div>
              )}

              {containerSourceMode === 'GITHUB_REPO' && (
                <div className="space-y-2.5 pt-1 border-t border-blue-500/20">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-zinc-500 mb-1">
                        GitHub Repository HTTPS URL
                      </label>
                      <input
                        type="text"
                        value={ghRepoUrl}
                        onChange={(e) => setGhRepoUrl(e.target.value)}
                        placeholder="https://github.com/owner/repo.git"
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-500 mb-1">
                        Branch & Context Dir
                      </label>
                      <div className="grid grid-cols-2 gap-1">
                        <input
                          type="text"
                          value={ghBranch}
                          onChange={(e) => setGhBranch(e.target.value)}
                          placeholder="main"
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                        />
                        <input
                          type="text"
                          value={ghContextDir}
                          onChange={(e) => setGhContextDir(e.target.value)}
                          placeholder="."
                          className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] text-zinc-500 mb-1">
                        Cloud Build Method
                      </label>
                      <select
                        value={ghBuildMethod}
                        onChange={(e) => setGhBuildMethod(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="BUILDPACKS">
                          Zero-Dockerfile Buildpacks
                        </option>
                        <option value="DOCKERFILE">Standard Dockerfile</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-500 mb-1">
                        Target Artifact Registry Repo
                      </label>
                      <input
                        type="text"
                        value={ghArRepo}
                        onChange={(e) => setGhArRepo(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-zinc-500 mb-1">
                        Auto-Deploy to GKE Cluster
                      </label>
                      <select
                        value={ghTargetCluster}
                        onChange={(e) => setGhTargetCluster(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="">Build Image Only (No Auto-Rollout)</option>
                        {clustersList.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name} ({c.location})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={triggeringGkeBuild || !ghRepoUrl.trim()}
                    onClick={handleTriggerGithubToGkeBuild}
                    className="w-full py-2 rounded-[8px] bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {triggeringGkeBuild
                      ? 'Submitting Cloud Build Pipeline...'
                      : `Trigger Cloud Build (${ghBuildMethod}) → Push to Artifact Registry${
                          ghTargetCluster
                            ? ` → Rollout to GKE (${ghTargetCluster})`
                            : ''
                        }`}
                  </button>
                </div>
              )}

              <div>
                <label className="block text-[10.5px] text-zinc-500 mb-1">
                  Active Container Image URI (Injected into K8s `deployment.yaml`)
                </label>
                <input
                  type="text"
                  value={appImage}
                  onChange={(e) => setAppImage(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  CPU Request
                </label>
                <input
                  type="text"
                  value={appCpuReq}
                  onChange={(e) => setAppCpuReq(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  Memory Request
                </label>
                <input
                  type="text"
                  value={appMemReq}
                  onChange={(e) => setAppMemReq(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">
                  GPU (`nvidia.com/gpu`)
                </label>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={appGpuCount}
                  onChange={(e) =>
                    setAppGpuCount(Math.max(0, Number(e.target.value || 0)))
                  }
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131314] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-500">
                Generated Seccomp-Hardened K8s Manifest (`deployment.yaml`)
              </span>
              <button
                type="button"
                onClick={() => handleCopy(k8sYamlManifest, 'K8s Manifest YAML')}
                className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
              >
                Copy YAML Manifest
              </button>
            </div>
            <pre className="p-3 rounded-[8px] bg-white dark:bg-zinc-950 text-emerald-700 dark:text-emerald-300 font-mono text-[10.5px] overflow-x-auto max-h-80">
              {k8sYamlManifest}
            </pre>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 3: SPOT GPU & AI NODE-POOL FINOPS CALCULATOR
         =================================================================== */}
      {activeSubTab === 'GPU_FINOPS' && (
        <div className="p-4 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131314] space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Zap className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              <span>GKE Spot GPU vs. On-Demand Node-Pool FinOps Calculator</span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
              Spot GPU Savings: -${monthlyGpuSavingsUsd.toLocaleString()}/month
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">
                Select NVIDIA GPU Accelerator SKU
              </label>
              <select
                value={gpuSku}
                onChange={(e) => setGpuSku(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
              >
                {Object.entries(GPU_SKUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">
                GPU Node Count (`1–16 Nodes`)
              </label>
              <input
                type="number"
                min={1}
                max={16}
                value={gpuCount}
                onChange={(e) =>
                  setGpuCount(
                    Math.max(1, Math.min(16, Number(e.target.value || 1)))
                  )
                }
                className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[8px] px-2.5 py-2 text-xs text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70">
            <div>
              <div className="text-xs text-zinc-500">On-Demand 24/7 Burn</div>
              <div className="text-lg font-extrabold text-red-400 mt-0.5">
                ${monthlyOnDemandUsd.toLocaleString()}/mo
              </div>
              <div className="text-[11px] text-zinc-500">
                ${(selectedGpuObj.onDemandHr * gpuCount).toFixed(2)}/hr
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500">Spot Preemptible GPU (-68%)</div>
              <div className="text-lg font-extrabold text-emerald-400 mt-0.5">
                ${monthlySpotUsd.toLocaleString()}/mo
              </div>
              <div className="text-[11px] text-zinc-500">
                ${(selectedGpuObj.spotHr * gpuCount).toFixed(2)}/hr
              </div>
            </div>

            <div>
              <div className="text-xs text-zinc-500">Net Monthly FinOps Savings</div>
              <div className="text-lg font-extrabold text-blue-400 mt-0.5">
                -${monthlyGpuSavingsUsd.toLocaleString()}/mo
              </div>
              <div className="text-[11px] text-emerald-400">
                -${(monthlyGpuSavingsUsd * 12).toLocaleString()}/yr saved
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          SUB-TAB 4: 2026/2027 GKE COMPUTECLASS CASCADE, GATEWAY API & DWS
         =================================================================== */}
      {activeSubTab === 'COMPUTECLASS_GATEWAY_2027' && (() => {
        const stableWeight = 100 - canaryTrafficWeight;
        const computeClassAndGatewayYaml = `# ============================================================================
# 1. GKE 2026/2027 Autopilot Custom ComputeClass (Zero-Pending Spot->OnDemand Cascade)
# Automatically provisions Spot (-68%) first, falls back to On-Demand during stockouts,
# and live-migrates pods back to Spot when capacity returns!
# ============================================================================
apiVersion: cloud.google.com/v1
kind: ComputeClass
metadata:
  name: ${computeClassName}
spec:
  priorities:
    # Priority 1: Preferred Spot ${ccPrimaryFamily.toUpperCase()} Compute (-68% FinOps Discount)
    - machineFamily: ${ccPrimaryFamily}
      spot: true
      minCores: 4
    # Priority 2: Secondary Spot N2 Fallback (Cross-Family Spot Resilience)
    - machineFamily: n2
      spot: true
      minCores: 4
    # Priority 3: Guaranteed On-Demand Floor (Prevents Pods Stalling in Pending)
    - machineFamily: ${ccPrimaryFamily}
      spot: false
${
  dwsFlexEnabled
    ? `    # Priority 4: Dynamic Workload Scheduler (DWS Flex-Start for Atomic GPU/AI Queuing)
    - machineFamily: g2
      flexStart:
        enabled: true
        maxRunDurationSeconds: 604800\n`
    : ''
}  nodePoolAutoCreation:
    enabled: true
  whenUnsatisfiable: ScaleUpAnyway
  activeMigration:
    optimizeRulePriority: ${ccAutoMigrateBackToSpot}
---
# ============================================================================
# 2. Kubernetes Gateway API (${gatewayClass}) + Weighted Canary HTTPRoute
# Replaces legacy Ingress with native multi-cluster/multi-revision traffic splitting
# ============================================================================
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: ${appName}-global-gateway
  namespace: ${appNamespace}
spec:
  gatewayClassName: ${gatewayClass}
  listeners:
    - name: https-listener
      protocol: HTTP
      port: 80
---
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: ${appName}-canary-route
  namespace: ${appNamespace}
spec:
  parentRefs:
    - name: ${appName}-global-gateway
  rules:
    # Rule A: Header-Pinned Canary Traffic (${canaryHeaderMatch}) -> 100% Canary Service
    - matches:
        - headers:
            - name: ${canaryHeaderMatch.split(':')[0]?.trim() || 'X-Canary'}
              value: "${canaryHeaderMatch.split(':')[1]?.trim() || 'true'}"
      backendRefs:
        - name: ${appName}-canary-svc
          port: ${appPort}
          weight: 100
    # Rule B: Production Weighted Canary Split (${stableWeight}% Stable / ${canaryTrafficWeight}% Canary)
    - backendRefs:
        - name: ${appName}-stable-svc
          port: ${appPort}
          weight: ${stableWeight}
        - name: ${appName}-canary-svc
          port: ${appPort}
          weight: ${canaryTrafficWeight}`;

        const applyCliCmd = `gcloud container clusters get-credentials ${clusterName} --region=${clusterRegion} --project=${projectId} && cat << 'EOF' | kubectl apply -f -\n${computeClassAndGatewayYaml}\nEOF`;

        return (
          <div className="space-y-4">
            <div className="p-4 rounded-[12px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#131314] space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <GitBranch className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-100">
                      GKE 2027 `ComputeClass` Priority Fallback Cascade, Gateway API (`HTTPRoute`) &amp; Dynamic Workload Scheduler
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      ZERO PENDING PODS · AUTO SPOT RE-MIGRATION · NATIVE CANARY
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Eliminate Spot VM stockout downtime with declarative **`ComputeClass` hardware fallback priorities** (`Spot Primary → Spot Secondary → On-Demand Guaranteed`) plus **`activeMigration.optimizeRulePriority`** and Kubernetes **Gateway API (`HTTPRoute`)** canary splitting:
                  </p>
                </div>
              </div>

              {/* 5 Interactive Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-zinc-50 dark:bg-zinc-900/80 p-3.5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 text-xs">
                <div>
                  <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                    ComputeClass CRD Name
                  </label>
                  <input
                    type="text"
                    value={computeClassName}
                    onChange={(e) => setComputeClassName(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                    Priority-1 Spot Machine Family
                  </label>
                  <select
                    value={ccPrimaryFamily}
                    onChange={(e) => setCcPrimaryFamily(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="c3">c3 (Intel Sapphire Rapids · Gen3)</option>
                    <option value="g2">g2 (NVIDIA L4 AI Inference GPU)</option>
                    <option value="n2">n2 (Balanced Production General)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                    K8s Gateway API Class
                  </label>
                  <select
                    value={gatewayClass}
                    onChange={(e) => setGatewayClass(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="gke-l7-global-external-managed">
                      gke-l7-global-external-managed (Anycast Global)
                    </option>
                    <option value="gke-l7-regional-external-managed">
                      gke-l7-regional-external-managed (Regional L7)
                    </option>
                    <option value="gke-l7-rilb">
                      gke-l7-rilb (Internal Zero-Trust VPC L7)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-zinc-500 mb-1">
                    HTTPRoute Split:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {stableWeight}% Stable
                    </strong>{' '}
                    /{' '}
                    <strong className="text-blue-600 dark:text-blue-400">
                      {canaryTrafficWeight}% Canary
                    </strong>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={canaryTrafficWeight}
                    onChange={(e) =>
                      setCanaryTrafficWeight(Number(e.target.value))
                    }
                    className="w-full accent-blue-600 cursor-pointer mt-1.5"
                  />
                </div>

                <div className="flex flex-col justify-between gap-1.5">
                  <label className="flex items-center gap-1.5 cursor-pointer text-[10.5px]">
                    <input
                      type="checkbox"
                      checked={ccAutoMigrateBackToSpot}
                      onChange={(e) =>
                        setCcAutoMigrateBackToSpot(e.target.checked)
                      }
                      className="accent-emerald-600"
                    />
                    <span>Auto-Reclaim Spot (`activeMigration`)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[10.5px]">
                    <input
                      type="checkbox"
                      checked={dwsFlexEnabled}
                      onChange={(e) => setDwsFlexEnabled(e.target.checked)}
                      className="accent-blue-600"
                    />
                    <span>Enable DWS Flex-Start GPUs</span>
                  </label>
                </div>
              </div>

              {/* 3-Priority Fallback Cards + YAML Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-5 space-y-2.5">
                  <div className="text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                    Declarative 3-Tier Autopilot Hardware Fallback Chain
                  </div>
                  {[
                    {
                      step: 'Priority 1 (Preferred)',
                      title: `Spot ${ccPrimaryFamily.toUpperCase()} Node Pool (-68% FinOps)`,
                      desc: `GKE Autopilot first attempts to schedule pods onto Spot ${ccPrimaryFamily.toUpperCase()} VMs for maximum cost savings.`,
                      badge: '-68% COST',
                      color: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
                    },
                    {
                      step: 'Priority 2 (Secondary Spot)',
                      title: 'Cross-Family Spot N2 Fallback (-68% FinOps)',
                      desc: `If ${ccPrimaryFamily.toUpperCase()} Spot is temporarily out of stock in ${clusterRegion}, Autopilot seamlessly falls back to N2 Spot.`,
                      badge: 'CROSS-SKU',
                      color: 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-300',
                    },
                    {
                      step: 'Priority 3 (SLA Floor)',
                      title: `Guaranteed On-Demand ${ccPrimaryFamily.toUpperCase()} + Auto-Return to Spot`,
                      desc: ccAutoMigrateBackToSpot
                        ? 'Guarantees 0 Pending pods during regional Spot exhaustion, and automatically drains back to Priority-1 Spot once capacity returns!'
                        : 'Guarantees 0 Pending pods by falling back to On-Demand compute.',
                      badge: ccAutoMigrateBackToSpot ? 'AUTO-RECLAIM ON' : 'SLA FLOOR',
                      color: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
                    },
                  ].map((p, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border space-y-1 ${p.color}`}
                    >
                      <div className="flex items-center justify-between text-xs font-extrabold">
                        <span>
                          {p.step}: {p.title}
                        </span>
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-black/15">
                          {p.badge}
                        </span>
                      </div>
                      <p className="text-[10.5px] opacity-90 font-sans leading-relaxed">
                        {p.desc}
                      </p>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          computeClassAndGatewayYaml,
                          'ComputeClass + Gateway YAML'
                        )
                      }
                      className="px-3 py-1.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedLabel === 'ComputeClass + Gateway YAML' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copy 2027 Bundle YAML</span>
                    </button>

                    {onRunInShell && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(applyCliCmd)}
                        className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Terminal className="w-3.5 h-3.5" />
                        <span>Apply via `kubectl` in Cloud Shell →</span>
                      </button>
                    )}

                    {onSelectTab && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            requestCrossStudioNav(
                              'Cloud Run Serverless Fleet Studio',
                              `Transpile Cloud Run -> GKE ComputeClass (${computeClassName})`,
                              () => onSelectTab('CLOUD_RUN', 'CLOUDRUN_TO_GKE')
                            )
                          }
                          className="px-3 py-1.5 rounded-md bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Rocket className="w-3.5 h-3.5" />
                          <span>Transpile Cloud Run → K8s Bundle →</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestCrossStudioNav(
                              'Cloud Functions & Eventarc 3-Engine Studio',
                              `Compare ComputeClass (${computeClassName}) in 3-Engine TCO Sizer`,
                              () =>
                                onSelectTab(
                                  'FUNCTIONS_STUDIO',
                                  'EVENTARC_BUS_3ENGINE_2027'
                                )
                            )
                          }
                          className="px-3 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Compare in 3-Engine TCO Sizer →</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-2.5">
                  {/* Live @skill:gke-compute-classes Profile & 4-Manifest Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-[11px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        {
                          id: 'STATELESS_MICROSERVICES',
                          label: 'Stateless + CUD Spillover',
                        },
                        {
                          id: 'AI_ML_INFERENCE',
                          label: 'AI/ML GPU Inference (No Spot-1st)',
                        },
                        {
                          id: 'STATEFUL_PV_WORKLOAD',
                          label: 'Stateful PV (`dynamic-rwo`)',
                        },
                      ].map((prof) => (
                        <button
                          key={prof.id}
                          type="button"
                          onClick={() => {
                            setCcWorkloadProfile(prof.id);
                            runComputeClassArchitect(
                              prof.id,
                              ccPrimaryFamily,
                              ccCudCoresCap
                            );
                          }}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            ccWorkloadProfile === prof.id
                              ? 'bg-blue-600 text-white'
                              : 'bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {prof.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      {[
                        { id: 'computeClassYaml', label: 'ComputeClass' },
                        { id: 'capacityQuotaYaml', label: 'CapacityQuota' },
                        { id: 'workloadAndStatefulYaml', label: 'Pod + PDB' },
                        { id: 'governanceBundleYaml', label: 'RBAC + VAP' },
                      ].map((mt) => (
                        <button
                          key={mt.id}
                          type="button"
                          onClick={() => setCcActiveManifestTab(mt.id)}
                          className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                            ccActiveManifestTab === mt.id
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                          }`}
                        >
                          {mt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <pre className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-[10.5px] font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto max-h-96 leading-relaxed">
                    {ccArchitectData?.manifests?.[ccActiveManifestTab] ||
                      computeClassAndGatewayYaml}
                  </pre>

                  {(ccArchitectData?.guardrailsVerified || []).length > 0 && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[10px] text-emerald-700 dark:text-emerald-300 space-y-1">
                      <div className="font-bold">
                        ✓ Verified `@skill:gke-compute-classes` Guardrails ({loadingCcArchitect ? 'Refreshing...' : `${ccArchitectData?.clusters?.length || 0} Live Clusters · ${ccArchitectData?.commitmentsCount || 0} CUDs`}):
                      </div>
                      {ccArchitectData.guardrailsVerified.map((g, i) => (
                        <div key={i}>• {g}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <MermaidArchitectureDiagram
                title={`Mermaid GKE Gateway API (${gatewayClass}) & ComputeClass (${computeClassName}) Topology`}
                subtitle={`Interactive K8s L7 HTTPRoute (${stableWeight}% Stable / ${canaryTrafficWeight}% Canary) + 3-Priority Spot/On-Demand ComputeClass Hardware Cascade in ${clusterRegion}`}
                mermaidDsl={`flowchart TB
  CLIENT["Global HTTPS Client / Header (${canaryHeaderMatch})"]
  GW["K8s Gateway (${gatewayClass})"]
  ROUTE["HTTPRoute (${appName}-canary-route)"]
  STABLE_SVC["${appName}-stable-svc (Weight: ${stableWeight}%)"]
  CANARY_SVC["${appName}-canary-svc (Weight: ${canaryTrafficWeight}%)"]
  CC["ComputeClass (${computeClassName})"]
  P1["Priority 1: Spot ${ccPrimaryFamily.toUpperCase()} (-68% FinOps)"]
  P2["Priority 2: Spot N2 Cross-SKU Fallback"]
  P3["Priority 3: On-Demand ${ccPrimaryFamily.toUpperCase()} (0 Pending Pods)"]
  CLIENT --> GW
  GW --> ROUTE
  ROUTE -->|"${stableWeight}% Traffic"| STABLE_SVC
  ROUTE -->|"${canaryTrafficWeight}% + Header"| CANARY_SVC
  STABLE_SVC --> CC
  CANARY_SVC --> CC
  CC -->|"1st Choice"| P1
  CC -->|"If Stockout"| P2
  CC -->|"SLA Guarantee"| P3
  P3 -->|"activeMigration=${ccAutoMigrateBackToSpot}"| P1`}
              />
            </div>
          </div>
        );
      })()}
    </div>
  );
}
