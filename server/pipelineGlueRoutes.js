import axios from 'axios';

/**
 * Extracted 6-Stage Cross-Studio Architecture Pipeline Glue Routes
 * (Enterprise, Lakehouse AI, SecOps/SRE, OLTP DB, FinOps Cost-Kill, GitOps Release & Multi-Cloud Parity)
 * Extracted cleanly from server/index.js (7 live endpoints, 6,429 lines).
 */
export function registerPipelineGlueRoutes(
  app,
  {
    flightRecorderByProject,
    isArtifactDeleting,
    isCloudRunServiceDeletedOrTombstoned,
    overviewSwrCache,
    resolveRequestAuth,
  }
) {

// ============================================================================
// WAVE 2 ENTERPRISE STACK & PIPELINE GLUE: LIVE 6-STAGE BLUEPRINT & IaC SYNTHESIZER
// ============================================================================
const step3ExtendedProbeCache = new Map();

app.get('/api/project/:projectId/enterprise-pipeline/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    let cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    let resources = Array.isArray(cachedOverview?.resources)
      ? [...cachedOverview.resources]
      : [];

    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;

    // If overview SWR cache is cold, perform a fast live parallel probe so we never return fake/empty state
    if (resources.length === 0 && headers) {
      const [
        bucketsRes,
        datasetsRes,
        networksRes,
        firewallsRes,
        vmsRes,
        runRes,
        gkeRes,
        servicesRes,
      ] = await Promise.allSettled([
        axios.get(
          `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(projectId)}/datasets`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/networks`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/firewalls`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/instances?maxResults=50&returnPartialSuccess=true`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://run.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/locations/-/services`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://container.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/-/clusters`,
          { headers, timeout: 5000 }
        ),
        axios.get(
          `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=50`,
          { headers, timeout: 5000 }
        ),
      ]);

      if (bucketsRes.status === 'fulfilled') {
        for (const b of bucketsRes.value.data?.items || []) {
          resources.push({
            id: `gcs-${b.name}`,
            name: b.name,
            type: 'Cloud Storage Bucket',
            category: 'storage',
            region: b.location || 'US',
            storageClass: b.storageClass || 'STANDARD',
          });
        }
      }
      if (datasetsRes.status === 'fulfilled') {
        for (const d of datasetsRes.value.data?.datasets || []) {
          const dsId = d.datasetReference?.datasetId;
          if (dsId) {
            resources.push({
              id: `bq-${dsId}`,
              name: dsId,
              type: 'BigQuery Dataset',
              category: 'data',
              region: d.location || 'US',
              storageClass: 'BIGQUERY_DATASET',
            });
          }
        }
      }
      if (networksRes.status === 'fulfilled') {
        for (const n of networksRes.value.data?.items || []) {
          resources.push({
            id: `vpc-${n.name}`,
            name: n.name,
            type: 'VPC Network',
            category: 'network',
            region: 'global',
            storageClass: n.autoCreateSubnetworks ? 'AUTO_SUBNETS' : 'CUSTOM_SUBNETS',
          });
        }
      }
      if (firewallsRes.status === 'fulfilled') {
        for (const fw of firewallsRes.value.data?.items || []) {
          const netShort = (fw.network || 'default').split('/').pop();
          resources.push({
            id: `fw-${fw.name}`,
            name: fw.name,
            type: 'VPC Firewall Rule',
            category: 'network',
            region: 'global',
            storageClass: `${fw.direction || 'INGRESS'}_${fw.denied ? 'DENY' : 'ALLOW'}`,
            details: {
              network: netShort,
              direction: fw.direction || 'INGRESS',
              priority: fw.priority ?? 1000,
              sourceRanges: (fw.sourceRanges || []).join(', '),
            },
          });
        }
      }
      if (vmsRes.status === 'fulfilled') {
        for (const [zoneKey, val] of Object.entries(vmsRes.value.data?.items || {})) {
          const zone = zoneKey.replace('zones/', '');
          for (const inst of val?.instances || []) {
            const machineShort = (inst.machineType || '').split('/').pop() || 'e2-micro';
            resources.push({
              id: `gce-${inst.name}`,
              name: inst.name,
              type: 'Compute Engine VM',
              category: 'compute',
              region: zone,
              zone,
              storageClass: machineShort,
              details: {
                zone,
                machineType: machineShort,
                status: inst.status || 'RUNNING',
                network:
                  inst.networkInterfaces?.[0]?.network?.split('/').pop() || 'default',
              },
            });
          }
        }
      }
      if (runRes.status === 'fulfilled') {
        for (const s of runRes.value.data?.services || []) {
          if (isCloudRunServiceDeletedOrTombstoned(projectId, s)) continue;
          const shortName = (s.name || '').split('/').pop();
          const region = (s.name || '').split('/')[3] || 'us-central1';
          if (shortName) {
            resources.push({
              id: `run-${shortName}`,
              name: shortName,
              type: 'Cloud Run Service',
              category: 'compute',
              region,
              storageClass: 'GEN2_SCALE_TO_ZERO',
              details: {
                region,
                uri: s.uri || '',
              },
            });
          }
        }
      }
      if (gkeRes.status === 'fulfilled') {
        for (const c of gkeRes.value.data?.clusters || []) {
          resources.push({
            id: `gke-${c.name}`,
            name: c.name,
            type: c.autopilot?.enabled ? 'GKE Autopilot Cluster' : 'GKE Cluster',
            category: 'compute',
            region: c.location || 'us-central1',
            storageClass: `k8s v${c.currentMasterVersion || '1.31'}`,
          });
        }
      }
      if (servicesRes.status === 'fulfilled') {
        for (const s of servicesRes.value.data?.services || []) {
          const svcName = (s.config?.name || s.name || '').split('/').pop();
          if (svcName) {
            resources.push({
              id: `api-${svcName}`,
              name: svcName,
              type: 'Enabled GCP Service API',
              category: 'compute',
              region: 'global',
              storageClass: svcName,
              details: { serviceName: svcName },
            });
          }
        }
      }
    }

    // Step 3 Extended Compute & Serverless Discovery: Persistent Disks, Cloud Functions (Gen1/Gen2) & Artifact Registry Repositories
    let step3Extra = step3ExtendedProbeCache.get(projectId);
    if ((!step3Extra || Date.now() - step3Extra.ts > 25000) && headers) {
      const arLocations = ['us-central1', 'us', 'us-east1', 'europe-west1'];
      const [disksRes, fnRes, ...arResList] = await Promise.allSettled([
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/disks?maxResults=50&returnPartialSuccess=true`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://cloudfunctions.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/locations/-/functions`,
          { headers, timeout: 4500 }
        ),
        ...arLocations.map((loc) =>
          axios.get(
            `https://artifactregistry.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/${loc}/repositories`,
            { headers, timeout: 3800 }
          )
        ),
      ]);

      const discoveredDisks = [];
      if (disksRes.status === 'fulfilled') {
        for (const [scopeKey, val] of Object.entries(disksRes.value.data?.items || {})) {
          const zone = scopeKey.replace('zones/', '').replace('regions/', '');
          for (const d of val?.disks || []) {
            const diskTypeShort = (d.type || '').split('/').pop() || 'pd-balanced';
            const attachedUsers = Array.isArray(d.users) ? d.users : [];
            const attachedVm = attachedUsers[0] ? attachedUsers[0].split('/').pop() : null;
            discoveredDisks.push({
              id: `disk-${d.name}`,
              name: d.name,
              type: 'Persistent Disk',
              category: 'compute',
              region: zone,
              zone,
              sizeGb: Number(d.sizeGb || 10),
              diskType: diskTypeShort,
              attached: attachedUsers.length > 0,
              attachedVm,
              storageClass: `${d.sizeGb || 10} GB ${diskTypeShort}`,
            });
          }
        }
      }

      const discoveredFunctions = [];
      if (fnRes.status === 'fulfilled') {
        for (const fn of fnRes.value.data?.functions || []) {
          const shortName = (fn.name || '').split('/').pop();
          const region = (fn.name || '').split('/')[3] || 'us-central1';
          const runtime = fn.buildConfig?.runtime || 'nodejs20';
          const envGen = fn.environment === 'GEN_1' ? 'Gen1' : 'Gen2';
          if (shortName) {
            discoveredFunctions.push({
              id: `fn-${shortName}`,
              name: shortName,
              type: 'Cloud Function',
              category: 'compute',
              region,
              runtime,
              envGen,
              state: fn.state || 'ACTIVE',
              storageClass: `${envGen} · ${runtime}`,
            });
          }
        }
      }

      const discoveredArRepos = [];
      arResList.forEach((arRes, idx) => {
        if (arRes.status === 'fulfilled') {
          const loc = arLocations[idx];
          for (const repo of arRes.value.data?.repositories || []) {
            const shortName = (repo.name || '').split('/').pop();
            const format = repo.format || 'DOCKER';
            if (shortName && !discoveredArRepos.some((r) => r.name === shortName && r.region === loc)) {
              discoveredArRepos.push({
                id: `ar-${loc}-${shortName}`,
                name: shortName,
                type: 'Artifact Registry Repo',
                category: 'compute',
                region: loc,
                format,
                sizeBytes: Number(repo.sizeBytes || 0),
                storageClass: `${format} · ${loc}`,
              });
            }
          }
        }
      });

      step3Extra = {
        ts: Date.now(),
        disks: discoveredDisks,
        cloudFunctions: discoveredFunctions,
        artifactRepos: discoveredArRepos,
      };
      step3ExtendedProbeCache.set(projectId, step3Extra);
    }

    const disks = step3Extra?.disks || [];
    const unattachedDisks = disks.filter((d) => !d.attached);
    const cloudFunctions = step3Extra?.cloudFunctions || [];
    const artifactRepos = step3Extra?.artifactRepos || [];

    const vpcs = resources.filter((r) => r.type === 'VPC Network');
    const firewalls = resources.filter((r) => r.type === 'VPC Firewall Rule');
    const buckets = resources.filter((r) => r.type === 'Cloud Storage Bucket');
    const datasets = resources.filter((r) => r.type === 'BigQuery Dataset');
    const vms = resources.filter((r) => r.type === 'Compute Engine VM');
    const cloudRunSvcs = resources.filter((r) => r.type === 'Cloud Run Service');
    const gkeClusters = resources.filter((r) => (r.type || '').includes('GKE'));
    const enabledApis = resources.filter((r) => r.type === 'Enabled GCP Service API');

    // Inspect local flight recorder for recent 30-day deletions/Audit entries
    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const sessionEvents = flightRecorderByProject.get(projectId) || [];
    const recentDestructiveEvents = sessionEvents.filter((ev) => {
      const ts = new Date(ev.timestamp || Date.now()).getTime();
      if (ts < thirtyDaysAgoMs) return false;
      const t = String(ev.action || ev.type || '').toUpperCase();
      return (
        t.includes('DELETE') ||
        t.includes('DISABLE') ||
        t.includes('KILL') ||
        t.includes('DESTROY') ||
        t.includes('PURGE')
      );
    });

    const totalMonthlySpendUsd = Number(
      resources.reduce((acc, r) => acc + Number(r.monthlyCostUsd || 0), 0).toFixed(2)
    );

    // Analyze actual firewall rules for 0.0.0.0/0 public exposure vs IAP (35.235.240.0/20) vs Internal CIDR
    const openPublicFw = firewalls.filter((fw) =>
      String(fw.details?.sourceRanges || '').includes('0.0.0.0/0')
    );
    const iapFw = firewalls.filter((fw) =>
      String(fw.details?.sourceRanges || '').includes('35.235.240.0/20')
    );
    const internalFw = firewalls.filter(
      (fw) =>
        !String(fw.details?.sourceRanges || '').includes('0.0.0.0/0') &&
        !String(fw.details?.sourceRanges || '').includes('35.235.240.0/20')
    );

    // Dynamic Stage 1 Mermaid (Graphs actual ingress sources -> all active firewall rules -> VPC networks)
    const stage1MermaidLines = [`flowchart LR`];
    if (firewalls.length > 0) {
      stage1MermaidLines.push(`  subgraph SRC["Ingress Traffic Sources"]`);
      if (openPublicFw.length > 0) {
        stage1MermaidLines.push(
          `    PUB["Public Internet: 0.0.0.0/0 (${openPublicFw.length} Open)"]`
        );
      }
      if (iapFw.length > 0) {
        stage1MermaidLines.push(
          `    IAP["Cloud IAP Bastion: 35.235.240.0/20"]`
        );
      }
      if (internalFw.length > 0) {
        stage1MermaidLines.push(
          `    INT["Internal VPC CIDR: 10.128.0.0/9"]`
        );
      }
      stage1MermaidLines.push(`  end`);

      const shownFw = firewalls.slice(0, 6);
      stage1MermaidLines.push(
        `  subgraph FW_SG["VPC Firewall Rules (${shownFw.length} Active)"]`
      );
      shownFw.forEach((fw, idx) => {
        const srcRange = fw.details?.sourceRanges || '0.0.0.0/0';
        stage1MermaidLines.push(
          `    FW${idx}["${fw.name}: ${fw.details?.direction || 'INGRESS'} (${srcRange})"]`
        );
      });
      stage1MermaidLines.push(`  end`);

      shownFw.forEach((fw, idx) => {
        const srcRange = String(fw.details?.sourceRanges || '');
        if (srcRange.includes('0.0.0.0/0')) {
          stage1MermaidLines.push(`  PUB -->|"0.0.0.0/0"| FW${idx}`);
        } else if (srcRange.includes('35.235.240.0/20')) {
          stage1MermaidLines.push(`  IAP -->|"TCP-22 IAP"| FW${idx}`);
        } else {
          stage1MermaidLines.push(`  INT -->|"Internal"| FW${idx}`);
        }
      });

      if (vpcs.length > 0) {
        stage1MermaidLines.push(`  subgraph VPC_SG["VPC Networks (${vpcs.length} Active)"]`);
        vpcs.slice(0, 3).forEach((v, idx) => {
          stage1MermaidLines.push(`    VPC${idx}["VPC Network: ${v.name} (${v.storageClass || 'AUTO_SUBNETS'})"]`);
        });
        stage1MermaidLines.push(`  end`);
        shownFw.forEach((_, idx) => {
          stage1MermaidLines.push(`  FW${idx} -->|"Allows"| VPC0`);
        });
      }
    } else if (vpcs.length > 0) {
      stage1MermaidLines.push(
        `  subgraph VPC_SG["VPC Networks (${vpcs.length} Active)"]`
      );
      vpcs.slice(0, 3).forEach((v, idx) => {
        stage1MermaidLines.push(`    VPC${idx}["VPC Network: ${v.name}"]`);
      });
      stage1MermaidLines.push(`  end`);
    }
    const stage1MermaidDsl =
      vpcs.length + firewalls.length > 0 ? stage1MermaidLines.join('\n') : null;

    // Dynamic Stage 2 Mermaid (Strictly omits GCS if 0 buckets, and strictly omits BigQuery if 0 datasets!)
    const vpcNamesList = vpcs.map((v) => v.name).slice(0, 2).join(', ') || 'default';
    let stage2MermaidDsl = null;
    if (buckets.length + datasets.length > 0) {
      const s2Lines = [`flowchart LR`];
      if (vpcs.length > 0) {
        s2Lines.push(
          `  subgraph PERIMETER["VPC Perimeter"]`,
          `    VPC_IN["Private Google Access: ${vpcNamesList}"]`,
          `  end`
        );
      }
      if (buckets.length > 0) {
        s2Lines.push(`  subgraph GCS["Cloud Storage (${buckets.length} Active)"]`);
        buckets.slice(0, 3).forEach((b, idx) => {
          s2Lines.push(`    BKT${idx}["GCS Bucket: gs://${b.name}"]`);
        });
        s2Lines.push(`  end`);
        if (vpcs.length > 0) {
          buckets.slice(0, 3).forEach((_, idx) => {
            s2Lines.push(`  VPC_IN -->|"Uniform IAM"| BKT${idx}`);
          });
        }
      }
      if (datasets.length > 0) {
        s2Lines.push(`  subgraph BQ["BigQuery Lakehouse (${datasets.length} Active)"]`);
        datasets.slice(0, 3).forEach((d, idx) => {
          s2Lines.push(`    DS${idx}["BQ Dataset: ${d.name}"]`);
        });
        s2Lines.push(`  end`);
        if (buckets.length > 0) {
          datasets.slice(0, 3).forEach((_, idx) => {
            s2Lines.push(`  BKT0 -->|"Lakehouse ELT"| DS${idx}`);
          });
        } else if (vpcs.length > 0) {
          datasets.slice(0, 3).forEach((_, idx) => {
            s2Lines.push(`  VPC_IN -->|"Private SQL"| DS${idx}`);
          });
        }
      }
      stage2MermaidDsl = s2Lines.join('\n');
    }

    // Dynamic Stage 3 Mermaid (Strictly null when 0 VMs, 0 Cloud Run, 0 GKE, 0 Functions, 0 Disks, and 0 Artifact Registry repos!)
    const totalStage3Count =
      vms.length +
      cloudRunSvcs.length +
      gkeClusters.length +
      cloudFunctions.length +
      disks.length +
      artifactRepos.length;

    let stage3MermaidDsl = null;
    if (totalStage3Count > 0) {
      const s3Lines = [`flowchart LR`];
      const hasIngressWorkloads =
        vms.length + cloudRunSvcs.length + gkeClusters.length + cloudFunctions.length > 0;

      if (hasIngressWorkloads) {
        s3Lines.push(
          `  subgraph INGRESS["Zero-Trust Ingress"]`,
          `    EDGE["HTTPS & IAP SSH Bastion"]`,
          `  end`
        );
      } else if (vpcs.length > 0) {
        s3Lines.push(
          `  subgraph PERIMETER["VPC Perimeter"]`,
          `    VPC_IN["VPC Network: ${vpcNamesList}"]`,
          `  end`
        );
      }

      if (artifactRepos.length > 0) {
        s3Lines.push(`  subgraph AR["Artifact Registry (${artifactRepos.length} Active)"]`);
        artifactRepos.slice(0, 3).forEach((ar, idx) => {
          s3Lines.push(`    AR${idx}["AR Repo: ${ar.name} (${ar.format} · ${ar.region})"]`);
        });
        s3Lines.push(`  end`);
        if (!hasIngressWorkloads && vpcs.length > 0) {
          artifactRepos.slice(0, 3).forEach((_, idx) => {
            s3Lines.push(`  VPC_IN -->|"Container Registry"| AR${idx}`);
          });
        }
      }

      if (vms.length > 0) {
        s3Lines.push(`  subgraph GCE["Compute Engine (${vms.length} Active)"]`);
        vms.slice(0, 3).forEach((vm, idx) => {
          s3Lines.push(`    VM${idx}["GCE VM: ${vm.name}"]`);
        });
        s3Lines.push(`  end`);
        vms.slice(0, 3).forEach((_, idx) => {
          s3Lines.push(`  EDGE -->|"SSH2 / IAP"| VM${idx}`);
        });
      }

      if (disks.length > 0) {
        s3Lines.push(
          `  subgraph DISKS["Persistent Disks (${disks.length} Total · ${unattachedDisks.length} Unattached)"]`
        );
        disks.slice(0, 4).forEach((d, idx) => {
          s3Lines.push(
            `    DISK${idx}["Disk: ${d.name} (${d.sizeGb}GB ${d.attached ? 'Attached' : 'Unattached Zombie'})"]`
          );
        });
        s3Lines.push(`  end`);
        if (vms.length > 0) {
          disks.slice(0, 4).forEach((d, idx) => {
            if (d.attached) {
              s3Lines.push(`  VM0 -->|"Block Volume"| DISK${idx}`);
            }
          });
        }
      }

      if (cloudRunSvcs.length > 0) {
        s3Lines.push(`  subgraph CRUN["Cloud Run (${cloudRunSvcs.length} Active)"]`);
        cloudRunSvcs.slice(0, 3).forEach((s, idx) => {
          s3Lines.push(`    CR${idx}["Cloud Run: ${s.name}"]`);
        });
        s3Lines.push(`  end`);
        cloudRunSvcs.slice(0, 3).forEach((_, idx) => {
          s3Lines.push(`  EDGE -->|"Scale-to-Zero HTTPS"| CR${idx}`);
          if (artifactRepos.length > 0) {
            s3Lines.push(`  AR0 -->|"Container Digest"| CR${idx}`);
          }
        });
      }

      if (cloudFunctions.length > 0) {
        s3Lines.push(`  subgraph FUNCS["Cloud Functions (${cloudFunctions.length} Active)"]`);
        cloudFunctions.slice(0, 3).forEach((fn, idx) => {
          s3Lines.push(`    FN${idx}["Function (${fn.envGen}): ${fn.name}"]`);
        });
        s3Lines.push(`  end`);
        cloudFunctions.slice(0, 3).forEach((_, idx) => {
          s3Lines.push(`  EDGE -->|"Eventarc / HTTPS"| FN${idx}`);
        });
      }

      if (gkeClusters.length > 0) {
        s3Lines.push(`  subgraph GKE_SG["GKE (${gkeClusters.length} Active)"]`);
        gkeClusters.slice(0, 2).forEach((c, idx) => {
          s3Lines.push(`    GKE${idx}["GKE Cluster: ${c.name}"]`);
        });
        s3Lines.push(`  end`);
        gkeClusters.slice(0, 2).forEach((_, idx) => {
          s3Lines.push(`  EDGE -->|"Workload Identity"| GKE${idx}`);
        });
      }

      stage3MermaidDsl = s3Lines.join('\n');
    }

    // Build dynamic Stage 3 badge & summary reflecting VMs, Cloud Run, GKE, Disks, Functions, and Artifact Registry
    const stage3BadgeParts = [`${vms.length} VMs`, `${cloudRunSvcs.length} Run`];
    if (disks.length > 0) {
      stage3BadgeParts.push(
        unattachedDisks.length > 0
          ? `${disks.length} Disks (${unattachedDisks.length} Zombie)`
          : `${disks.length} Disks`
      );
    }
    if (cloudFunctions.length > 0) {
      stage3BadgeParts.push(`${cloudFunctions.length} Fn`);
    }
    if (artifactRepos.length > 0) {
      stage3BadgeParts.push(`${artifactRepos.length} AR`);
    }
    if (gkeClusters.length > 0 || stage3BadgeParts.length < 3) {
      stage3BadgeParts.push(`${gkeClusters.length} GKE`);
    }
    const stage3MetricBadge = stage3BadgeParts.join(' · ');

    // Stages 4, 5, and 6 are IaC / FinOps / SRE operational stages — Mermaid topology is reserved strictly for Stages 1–3 when non-zero resources exist
    const stage4MermaidDsl = null;
    const stage5MermaidDsl = null;
    const stage6MermaidDsl = null;

    const stages = [
      {
        id: 'STAGE_3_COMPUTE_SERVERLESS',
        stepNumber: 1,
        title: '1. Compute Fleet (GCE), Persistent Disks, Serverless & Artifact Registry',
        shortTitle: 'VMs (GCE) & Cloud Run',
        targetTab: 'VM_SSH',
        secondaryTab: 'CLOUD_RUN',
        secondaryLabel: 'Cloud Run Serverless Studio',
        status:
          unattachedDisks.length > 0 || (vms.length > 0 && cloudRunSvcs.length === 0)
            ? 'ACTION_RECOMMENDED'
            : totalStage3Count > 0
            ? 'OPTIMAL'
            : 'READY',
        metricBadge: stage3MetricBadge,
        summary:
          totalStage3Count > 0
            ? `${vms.length} GCE VM(s), ${disks.length} Persistent Disk(s)${
                unattachedDisks.length > 0
                  ? ` (${unattachedDisks.length} unattached zombie disk(s) incurring storage charges!)`
                  : ''
              }, ${cloudRunSvcs.length} Cloud Run service(s), ${cloudFunctions.length} Cloud Function(s), ${artifactRepos.length} Artifact Registry repo(s), and ${gkeClusters.length} GKE cluster(s) in ${projectId}.`
            : `0 running VMs, 0 Persistent Disks, 0 Cloud Run services, 0 Cloud Functions, and 0 Artifact Registry repositories in "${projectId}" ($0.00/hr compute & disk idle). Launch an Always-Free e2-micro VM, deploy a Scale-to-Zero Cloud Run container, or open Functions / Artifact Registry Studio below.`,
        cliCmd:
          vms.length > 0
            ? `gcloud compute instances list --project=${projectId}`
            : disks.length > 0
            ? `gcloud compute disks list --project=${projectId}`
            : cloudRunSvcs.length > 0
            ? `gcloud run services list --project=${projectId}`
            : cloudFunctions.length > 0
            ? `gcloud functions list --project=${projectId}`
            : artifactRepos.length > 0
            ? `gcloud artifacts repositories list --project=${projectId}`
            : `gcloud compute instances list --project=${projectId}`,
        mermaidDsl: stage3MermaidDsl,
        stageItems:
          totalStage3Count > 0
            ? [
                ...vms.slice(0, 3).map((vm) => ({
                  kind: 'Compute VM',
                  name: vm.name,
                  meta: `${vm.region || 'us-east1-b'} · ${vm.storageClass || 'e2-micro'}`,
                  targetTab: 'VM_SSH',
                })),
                ...disks.slice(0, 3).map((d) => ({
                  kind: d.attached ? 'Persistent Disk (Attached)' : 'Zombie Disk (Unattached!)',
                  name: d.name,
                  meta: `${d.sizeGb} GB ${d.diskType} · ${d.zone}${
                    d.attachedVm ? ` -> ${d.attachedVm}` : ' · $ Orphaned'
                  }`,
                  targetTab: 'VM_SSH',
                })),
                ...cloudRunSvcs.slice(0, 3).map((s) => ({
                  kind: 'Cloud Run Gen2',
                  name: s.name,
                  meta: `${s.region || 'us-central1'} · Scale-to-Zero`,
                  targetTab: 'CLOUD_RUN',
                })),
                ...cloudFunctions.slice(0, 3).map((fn) => ({
                  kind: `Cloud Function (${fn.envGen})`,
                  name: fn.name,
                  meta: `${fn.region} · ${fn.runtime}`,
                  targetTab: 'FUNCTIONS_STUDIO',
                })),
                ...artifactRepos.slice(0, 3).map((ar) => ({
                  kind: 'Artifact Registry',
                  name: ar.name,
                  meta: `${ar.format} · ${ar.region}`,
                  targetTab: 'WAVE9_STUDIO',
                })),
                ...gkeClusters.slice(0, 2).map((c) => ({
                  kind: 'GKE Cluster',
                  name: c.name,
                  meta: c.region || 'us-central1',
                  targetTab: 'GKE_STUDIO',
                })),
                ...(vms.length === 0
                  ? [
                      {
                        kind: '0 Active VMs ($0/hr)',
                        name: '+ Launch Compute Engine VM',
                        meta: 'Always-Free e2-micro (us-east1 / us-central1 / us-west1)',
                        targetTab: 'VM_SSH',
                        provisionType: 'COMPUTE_VM',
                      },
                    ]
                  : []),
                ...(cloudRunSvcs.length === 0
                  ? [
                      {
                        kind: '0 Cloud Run ($0 Idle)',
                        name: '+ Deploy Cloud Run Gen2 Service',
                        meta: 'minInstances=0 · Scale-to-Zero Container',
                        targetTab: 'CLOUD_RUN',
                        provisionType: 'CLOUD_RUN',
                      },
                    ]
                  : []),
              ]
            : [
                {
                  kind: '0 Active VMs ($0/hr)',
                  name: '+ Launch Compute Engine VM',
                  meta: 'Always-Free e2-micro (us-east1 / us-central1 / us-west1)',
                  targetTab: 'VM_SSH',
                  provisionType: 'COMPUTE_VM',
                },
                {
                  kind: '0 Cloud Run ($0 Idle)',
                  name: '+ Deploy Cloud Run Gen2 Service',
                  meta: 'minInstances=0 · Scale-to-Zero Container',
                  targetTab: 'CLOUD_RUN',
                  provisionType: 'CLOUD_RUN',
                },
                {
                  kind: '0 Cloud Functions & Disks',
                  name: 'Open Cloud Functions & Eventarc Studio',
                  meta: 'Gen2 Eventarc Functions · 0 Orphaned Persistent Disks',
                  targetTab: 'FUNCTIONS_STUDIO',
                },
                {
                  kind: '0 Artifact Registry Repos',
                  name: 'Open Supply Chain & Artifact Registry',
                  meta: 'Docker / OCI Images & SLSA-3 Provenance',
                  targetTab: 'WAVE9_STUDIO',
                },
              ],
      },
      {
        id: 'STAGE_1_PERIMETER_IAM',
        stepNumber: 2,
        title: '2. Zero-Trust VPC & IAP Perimeter',
        shortTitle: 'VPC & IAP Perimeter',
        targetTab: 'VPC_NETWORKS',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondaryLabel: 'Sovereign IAM Studio',
        status:
          openPublicFw.length > 0 && iapFw.length === 0
            ? 'ACTION_RECOMMENDED'
            : vpcs.length > 0
            ? 'OPTIMAL'
            : 'READY',
        metricBadge:
          openPublicFw.length > 0
            ? `${vpcs.length} VPC · ${firewalls.length} FW (${openPublicFw.length} Open 0.0.0.0/0)`
            : `${vpcs.length} VPC · ${firewalls.length} FW Rules`,
        summary:
          vpcs.length > 0
            ? openPublicFw.length > 0 && iapFw.length === 0
              ? `Active network backbone (${vpcs.map((v) => v.name).slice(0, 2).join(', ')}) with ${firewalls.length} firewall rules — ${openPublicFw.length} rule(s) (${openPublicFw.map((f) => f.name).slice(0, 3).join(', ')}) allow public 0.0.0.0/0 ingress. Recommend locking SSH/RDP to Cloud IAP (35.235.240.0/20).`
              : `Active network backbone (${vpcs.map((v) => v.name).slice(0, 2).join(', ')}) with ${firewalls.length} ingress/egress firewall rules and 35.235.240.0/20 IAP TCP-22 bastion protection.`
            : 'Ready to provision Zero-Trust VPC network perimeter and IAP TCP-22 SSH bastion rule.',
        cliCmd: `gcloud compute firewall-rules list --project=${projectId}`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          ...vpcs.slice(0, 2).map((v) => ({
            kind: 'VPC Network',
            name: v.name,
            meta: v.storageClass || 'AUTO_SUBNETS',
            targetTab: 'VPC_NETWORKS',
          })),
          ...firewalls.slice(0, 5).map((fw) => ({
            kind: String(fw.details?.sourceRanges || '').includes('0.0.0.0/0')
              ? 'Public Firewall (0.0.0.0/0)'
              : 'Internal Firewall Rule',
            name: fw.name,
            meta: `${fw.details?.allowed || 'INGRESS'} · ${fw.details?.sourceRanges || '0.0.0.0/0'}`,
            targetTab: 'VPC_NETWORKS',
          })),
          ...(openPublicFw.length > 0 && iapFw.length === 0
            ? [
                {
                  kind: 'Zero-Trust Hardening',
                  name: '+ Lock SSH to IAP Bastion (35.235.240.0/20)',
                  meta: 'Replace 0.0.0.0/0 TCP:22 with Cloud IAP tunnel',
                  targetTab: 'VPC_NETWORKS',
                  provisionType: 'FIREWALL_RULE',
                },
              ]
            : []),
        ],
      },
      {
        id: 'STAGE_2_STORAGE_LAKEHOUSE',
        stepNumber: 3,
        title: '3. Stateful Storage & BigQuery Lakehouse',
        shortTitle: 'Storage & Lakehouse',
        targetTab: 'CLOUD_STORAGE',
        secondaryTab: 'BIGQUERY_STUDIO',
        secondaryLabel: 'BigQuery Studio',
        status: buckets.length + datasets.length > 0 ? 'OPTIMAL' : 'READY',
        metricBadge: `${buckets.length} GCS · ${datasets.length} BQ Datasets`,
        summary:
          buckets.length + datasets.length > 0
            ? `Persistence layer online with ${buckets.length} Cloud Storage bucket(s)${
                datasets.length > 0
                  ? ` and ${datasets.length} BigQuery analytical dataset(s)`
                  : ' (0 BigQuery datasets provisioned — click below to create your first Lakehouse dataset)'
              }.`
            : 'No buckets or datasets provisioned yet — launch Cloud Storage or BigQuery Studio to initialize stateful persistence.',
        cliCmd: `gcloud storage buckets list --project=${projectId}`,
        mermaidDsl: stage2MermaidDsl,
        stageItems: [
          ...buckets.slice(0, 4).map((b) => ({
            kind: 'GCS Bucket',
            name: `gs://${b.name}`,
            meta: `${b.region || 'US'} · ${b.storageClass || 'STANDARD'}`,
            targetTab: 'CLOUD_STORAGE',
          })),
          ...datasets.slice(0, 4).map((d) => ({
            kind: 'BigQuery Dataset',
            name: `${projectId}:${d.name}`,
            meta: `${d.region || 'US'} · 168h Time-Travel`,
            targetTab: 'BIGQUERY_STUDIO',
          })),
          ...(datasets.length === 0
            ? [
                {
                  kind: '0 BigQuery Datasets',
                  name: '+ Create BigQuery Lakehouse Dataset',
                  meta: '10 GiB Storage + 1 TiB/mo Queries Always-Free',
                  targetTab: 'BIGQUERY_STUDIO',
                  provisionType: 'BIGQUERY_DATASET',
                },
              ]
            : []),
        ],
      },
      {
        id: 'STAGE_4_CICD_TERRAFORM',
        stepNumber: 4,
        title: '4. Cloud Build CI/CD, GitHub Builder & Artifact Registry SBOM',
        shortTitle: 'Cloud Build & Registry',
        targetTab: 'WAVE9_STUDIO',
        secondaryTab: 'INNOVATION_LAB',
        secondarySubTab: 'TERRAFORM',
        secondaryLabel: 'Reverse-Terraform Exporter (main.tf + imports.tf)',
        status: 'OPTIMAL',
        metricBadge: `${artifactRepos.length} AR Repo(s) · SLSA-3 CI/CD`,
        summary: `Build container images from GitHub via Google Cloud Build (cloudbuild.googleapis.com), enforce SLSA-3 provenance across ${artifactRepos.length} Artifact Registry repo(s), or reverse-engineer ${
          vpcs.length +
          firewalls.length +
          buckets.length +
          datasets.length +
          vms.length +
          disks.length +
          cloudRunSvcs.length +
          cloudFunctions.length +
          artifactRepos.length
        } live resources into Terraform (main.tf).`,
        cliCmd: `gcloud builds list --project=${projectId} --limit=10`,
        mermaidDsl: stage4MermaidDsl,
        stageItems: [
          {
            kind: 'Cloud Build SLSA-3',
            name: 'GitHub -> Cloud Build -> Canary Pipeline',
            meta: 'Build -> @sha256 Digest -> 10% Canary Traffic Gate',
            targetTab: 'WAVE9_STUDIO',
          },
          {
            kind: 'Artifact Registry SBOM',
            name:
              artifactRepos.length > 0
                ? artifactRepos
                    .slice(0, 2)
                    .map((r) => r.shortName || r.name)
                    .join(', ')
                : '0 Artifact Registry Repos',
            meta: `${artifactRepos.length} Docker / OCI Repository(s) · Immutable Tags`,
            targetTab: 'WAVE9_STUDIO',
          },
          {
            kind: 'Reverse-Terraform (.tf)',
            name: `${projectId}-enterprise-stack.tf`,
            meta: `${
              vpcs.length +
              firewalls.length +
              buckets.length +
              datasets.length +
              vms.length +
              disks.length +
              cloudRunSvcs.length +
              cloudFunctions.length +
              artifactRepos.length
            } HCL resource blocks + imports.tf`,
            openArtifactTab: 'mainTf',
            targetTab: 'INNOVATION_LAB',
            subTab: 'TERRAFORM',
          },
          {
            kind: 'Bash Verifier',
            name: `pipeline-deploy-${projectId}.sh`,
            meta: '6-Stage Idempotent CLI Verifier',
            openArtifactTab: 'pipelineDeploySh',
            targetTab: 'LOGS_SHELL',
          },
        ],
      },
      {
        id: 'STAGE_5_FINOPS_QUOTA_GUARD',
        stepNumber: 5,
        title: '5. FinOps Spend Cap & HTTP 429 Quota Guard',
        shortTitle: 'FinOps & Quota Radar',
        targetTab: 'FINOPS',
        secondaryTab: 'STARTUP_10X',
        secondaryLabel: 'Startup 10X Quota Drafter',
        status: totalMonthlySpendUsd > 50 ? 'ACTION_RECOMMENDED' : 'OPTIMAL',
        metricBadge: `$${totalMonthlySpendUsd.toFixed(2)}/mo · ${enabledApis.length} APIs`,
        summary: `Current monthly run-rate is $${totalMonthlySpendUsd.toFixed(2)}/mo across ${enabledApis.length} enabled GCP service APIs with live HTTP 429 Quota Saturation & Startup 10X justification drafter.`,
        cliCmd: `gcloud services list --enabled --project=${projectId}`,
        mermaidDsl: stage5MermaidDsl,
        stageItems: [
          {
            kind: 'Monthly Run-Rate',
            name: `$${totalMonthlySpendUsd.toFixed(2)}/mo`,
            meta: 'Live SKU Billing & Always-Free Offset',
            targetTab: 'FINOPS',
          },
          {
            kind: 'Enabled GCP APIs',
            name: `${enabledApis.length} Active Services`,
            meta: 'Protected by 3-Tier Emergency Kill-Switch',
            targetTab: 'OVERVIEW',
          },
          {
            kind: 'Startup 10X Radar',
            name: 'Quota & $350k Credit Drafter',
            meta: 'Pre-empts HTTP 429 RESOURCE_EXHAUSTED',
            targetTab: 'STARTUP_10X',
          },
        ],
      },
      {
        id: 'STAGE_6_SRE_RECYCLE_RECOVERY',
        stepNumber: 6,
        title: '6. SRE 14.4x Burn Gate & 30-Day Recycle Bin',
        shortTitle: 'SRE & Recycle Bin',
        targetTab: 'RECYCLE_BIN',
        secondaryTab: 'SRE_WAR_ROOM',
        secondaryLabel: 'SRE Incident War-Room',
        status: 'OPTIMAL',
        metricBadge: `${recentDestructiveEvents.length} Vault Events (30d)`,
        summary: `Google SRE 1h/6h multi-window burn-rate gate paired with the 30-Day Cloud Recycle Bin distinguishing Native State Recovery from Empty Shell Re-Creation.`,
        cliCmd: `gcloud logging read logName:cloudaudit.googleapis.com --project=${projectId} --limit=10 --format=json`,
        mermaidDsl: stage6MermaidDsl,
        stageItems: [
          {
            kind: '30-Day Recycle Bin',
            name: 'cloudaudit.googleapis.com/activity',
            meta: 'Native Recovery vs. Empty Shell Re-Creation',
            targetTab: 'RECYCLE_BIN',
          },
          {
            kind: 'GCS Soft-Delete Vault',
            name: '7-Day Object & Bucket Retention',
            meta: 'Generation-based native undelete',
            targetTab: 'RECYCLE_BIN',
          },
          {
            kind: 'SRE Multi-Window Gate',
            name: '14.4x (1h) / 6x (6h) Burn Radar',
            meta: 'Automated Canary Rollback Guard',
            targetTab: 'SRE_WAR_ROOM',
          },
        ],
      },
    ];

    const sanitizeTfId = (raw) =>
      String(raw || 'resource')
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/^([0-9])/, 'r_$1');

    // Synthesize live main.tf from actual discovered resources
    const tfBlocks = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Enterprise Stack Blueprint — Live Synthesized Terraform (HCL)`,
      `# Target GCP Project : ${projectId}`,
      `# Generated At       : ${new Date().toISOString()}`,
      `# Codified Inventory : ${vpcs.length} VPCs, ${firewalls.length} Firewalls, ${buckets.length} GCS Buckets, ${datasets.length} BQ Datasets, ${vms.length} VMs, ${disks.length} Disks, ${cloudRunSvcs.length} Cloud Run, ${cloudFunctions.length} Functions, ${artifactRepos.length} Artifact Registry`,
      `# ==============================================================================`,
      ``,
      `terraform {`,
      `  required_version = ">= 1.6.0"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "~> 5.20"`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `provider "google" {`,
      `  project = "${projectId}"`,
      `  region  = "us-central1"`,
      `}`,
      ``,
    ];

    // Stage 1: VPCs & Firewalls
    if (vpcs.length > 0) {
      tfBlocks.push(`# --- STAGE 1: ZERO-TRUST VPC PERIMETER ---`);
      for (const vpc of vpcs.slice(0, 5)) {
        const tfId = sanitizeTfId(vpc.name);
        const autoSubnets = vpc.storageClass !== 'CUSTOM_SUBNETS';
        tfBlocks.push(
          `resource "google_compute_network" "${tfId}" {`,
          `  name                    = "${vpc.name}"`,
          `  project                 = "${projectId}"`,
          `  auto_create_subnetworks = ${autoSubnets}`,
          `}`,
          ``
        );
      }
    }

    for (const fw of firewalls.slice(0, 6)) {
      const tfId = sanitizeTfId(fw.name);
      const netName = fw.details?.network || 'default';
      const rawSrc = String(fw.details?.sourceRanges || '0.0.0.0/0')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const srcHcl = rawSrc.map((s) => `"${s}"`).join(', ');
      tfBlocks.push(
        `resource "google_compute_firewall" "${tfId}" {`,
        `  name          = "${fw.name}"`,
        `  project       = "${projectId}"`,
        `  network       = "${netName}"`,
        `  direction     = "${fw.details?.direction || 'INGRESS'}"`,
        ...(rawSrc.length > 0 ? [`  source_ranges = [${srcHcl}]`] : []),
        `  allow {`,
        `    protocol = "tcp"`,
        `  }`,
        `}`,
        ``
      );
    }

    // Stage 2: GCS Buckets & BigQuery Datasets
    if (buckets.length > 0 || datasets.length > 0) {
      tfBlocks.push(`# --- STAGE 2: STATEFUL STORAGE & BIGQUERY LAKEHOUSE ---`);
      for (const b of buckets.slice(0, 8)) {
        const tfId = sanitizeTfId(b.name);
        tfBlocks.push(
          `resource "google_storage_bucket" "${tfId}" {`,
          `  name                        = "${b.name}"`,
          `  project                     = "${projectId}"`,
          `  location                    = "${b.region || 'US'}"`,
          `  storage_class               = "${b.storageClass || 'STANDARD'}"`,
          `  uniform_bucket_level_access = true`,
          `  soft_delete_policy {`,
          `    retention_duration_seconds = 604800 # 7-day native object recovery`,
          `  }`,
          `}`,
          ``
        );
      }
      for (const ds of datasets.slice(0, 8)) {
        const tfId = sanitizeTfId(ds.name);
        tfBlocks.push(
          `resource "google_bigquery_dataset" "${tfId}" {`,
          `  dataset_id                  = "${ds.name}"`,
          `  project                     = "${projectId}"`,
          `  location                    = "${ds.region || 'US'}"`,
          `  max_time_travel_hours       = "168" # 7-day FOR SYSTEM_TIME AS OF recovery`,
          `  delete_contents_on_destroy  = false`,
          `}`,
          ``
        );
      }
    }

    // Stage 3: Compute Engine VMs, Persistent Disks, Cloud Run, Cloud Functions & Artifact Registry
    if (totalStage3Count > 0) {
      tfBlocks.push(`# --- STAGE 3: COMPUTE FLEET, DISKS, SERVERLESS & ARTIFACT REGISTRY ---`);
      for (const vm of vms.slice(0, 6)) {
        const tfId = sanitizeTfId(vm.name);
        const zone = vm.zone || vm.details?.zone || vm.region || 'us-east1-b';
        const machineType = vm.details?.machineType || vm.storageClass || 'e2-micro';
        tfBlocks.push(
          `resource "google_compute_instance" "${tfId}" {`,
          `  name         = "${vm.name}"`,
          `  project      = "${projectId}"`,
          `  zone         = "${zone}"`,
          `  machine_type = "${machineType}"`,
          `  boot_disk {`,
          `    initialize_params {`,
          `      image = "debian-cloud/debian-12"`,
          `    }`,
          `  }`,
          `  network_interface {`,
          `    network = "${vm.details?.network || 'default'}"`,
          `  }`,
          `}`,
          ``
        );
      }
      for (const d of disks.slice(0, 6)) {
        const tfId = sanitizeTfId(`disk_${d.name}`);
        tfBlocks.push(
          `resource "google_compute_disk" "${tfId}" {`,
          `  name    = "${d.name}"`,
          `  project = "${projectId}"`,
          `  zone    = "${d.zone || 'us-central1-a'}"`,
          `  type    = "${d.diskType || 'pd-balanced'}"`,
          `  size    = ${d.sizeGb || 10}`,
          `}`,
          ``
        );
      }
      for (const svc of cloudRunSvcs.slice(0, 6)) {
        const tfId = sanitizeTfId(svc.name);
        const region = svc.region || 'us-central1';
        tfBlocks.push(
          `resource "google_cloud_run_v2_service" "${tfId}" {`,
          `  name     = "${svc.name}"`,
          `  project  = "${projectId}"`,
          `  location = "${region}"`,
          `  template {`,
          `    scaling {`,
          `      min_instance_count = 0`,
          `      max_instance_count = 10`,
          `    }`,
          `    containers {`,
          `      image = "${svc.details?.image || `us-docker.pkg.dev/cloudrun/container/hello`}"`,
          `    }`,
          `  }`,
          `}`,
          ``
        );
      }
      for (const fn of cloudFunctions.slice(0, 6)) {
        const tfId = sanitizeTfId(`fn_${fn.name}`);
        tfBlocks.push(
          `resource "google_cloudfunctions2_function" "${tfId}" {`,
          `  name     = "${fn.name}"`,
          `  project  = "${projectId}"`,
          `  location = "${fn.region || 'us-central1'}"`,
          `  build_config {`,
          `    runtime = "${fn.runtime || 'nodejs20'}"`,
          `  }`,
          `}`,
          ``
        );
      }
      for (const ar of artifactRepos.slice(0, 6)) {
        const tfId = sanitizeTfId(`ar_${ar.name}`);
        tfBlocks.push(
          `resource "google_artifact_registry_repository" "${tfId}" {`,
          `  repository_id = "${ar.name}"`,
          `  project       = "${projectId}"`,
          `  location      = "${ar.region || 'us-central1'}"`,
          `  format        = "${ar.format || 'DOCKER'}"`,
          `}`,
          ``
        );
      }
    }

    const mainTf = tfBlocks.join('\n');

    // Synthesize Terraform 1.5+ Declarative `import {}` blocks (imports.tf) for zero-downtime state adoption
    const importBlocks = [
      `# ==============================================================================`,
      `# CloudPulse 2026 — Terraform 1.5+ Declarative State Import Blueprint (imports.tf)`,
      `# Target GCP Project : ${projectId}`,
      `# Usage              : Run \`terraform plan\` or \`terraform apply\` alongside main.tf`,
      `#                      to adopt live GCP resources into Terraform state (0 downtime)`,
      `# ==============================================================================`,
      ``,
    ];
    for (const vpc of vpcs.slice(0, 5)) {
      const tfId = sanitizeTfId(vpc.name);
      importBlocks.push(
        `import {`,
        `  to = google_compute_network.${tfId}`,
        `  id = "projects/${projectId}/global/networks/${vpc.name}"`,
        `}`,
        ``
      );
    }
    for (const fw of firewalls.slice(0, 6)) {
      const tfId = sanitizeTfId(fw.name);
      importBlocks.push(
        `import {`,
        `  to = google_compute_firewall.${tfId}`,
        `  id = "projects/${projectId}/global/firewalls/${fw.name}"`,
        `}`,
        ``
      );
    }
    for (const b of buckets.slice(0, 8)) {
      const tfId = sanitizeTfId(b.name);
      importBlocks.push(
        `import {`,
        `  to = google_storage_bucket.${tfId}`,
        `  id = "${b.name}"`,
        `}`,
        ``
      );
    }
    for (const ds of datasets.slice(0, 8)) {
      const tfId = sanitizeTfId(ds.name);
      importBlocks.push(
        `import {`,
        `  to = google_bigquery_dataset.${tfId}`,
        `  id = "projects/${projectId}/datasets/${ds.name}"`,
        `}`,
        ``
      );
    }
    for (const vm of vms.slice(0, 6)) {
      const tfId = sanitizeTfId(vm.name);
      const zone = vm.zone || vm.details?.zone || vm.region || 'us-east1-b';
      importBlocks.push(
        `import {`,
        `  to = google_compute_instance.${tfId}`,
        `  id = "projects/${projectId}/zones/${zone}/instances/${vm.name}"`,
        `}`,
        ``
      );
    }
    for (const d of disks.slice(0, 6)) {
      const tfId = sanitizeTfId(`disk_${d.name}`);
      importBlocks.push(
        `import {`,
        `  to = google_compute_disk.${tfId}`,
        `  id = "projects/${projectId}/zones/${d.zone || 'us-central1-a'}/disks/${d.name}"`,
        `}`,
        ``
      );
    }
    for (const svc of cloudRunSvcs.slice(0, 6)) {
      const tfId = sanitizeTfId(svc.name);
      const region = svc.region || 'us-central1';
      importBlocks.push(
        `import {`,
        `  to = google_cloud_run_v2_service.${tfId}`,
        `  id = "projects/${projectId}/locations/${region}/services/${svc.name}"`,
        `}`,
        ``
      );
    }
    for (const fn of cloudFunctions.slice(0, 6)) {
      const tfId = sanitizeTfId(`fn_${fn.name}`);
      importBlocks.push(
        `import {`,
        `  to = google_cloudfunctions2_function.${tfId}`,
        `  id = "projects/${projectId}/locations/${fn.region || 'us-central1'}/functions/${fn.name}"`,
        `}`,
        ``
      );
    }
    for (const ar of artifactRepos.slice(0, 6)) {
      const tfId = sanitizeTfId(`ar_${ar.name}`);
      importBlocks.push(
        `import {`,
        `  to = google_artifact_registry_repository.${tfId}`,
        `  id = "projects/${projectId}/locations/${ar.region || 'us-central1'}/repositories/${ar.name}"`,
        `}`,
        ``
      );
    }
    const importsTf = importBlocks.join('\n');

    const primaryCloudRunName = cloudRunSvcs[0]?.name || 'cloudpulse-control-plane';
    const primaryRegion = cloudRunSvcs[0]?.region || 'us-central1';

    const cloudBuildYaml = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Enterprise SLSA-Level 3 CI/CD Pipeline (cloudbuild.yaml)`,
      `# Target Project : ${projectId}`,
      `# Primary Service: ${primaryCloudRunName} (${primaryRegion})`,
      `# Stages         : Build -> Artifact Registry Digest -> SRE Canary Gate -> Promote`,
      `# ==============================================================================`,
      `options:`,
      `  logging: CLOUD_LOGGING_ONLY`,
      `  machineType: 'E2_HIGHCPU_8'`,
      `  requestedVerifyOption: VERIFIED`,
      ``,
      `steps:`,
      `  # Step 1: Build immutable container image tagged with Git Commit SHA`,
      `  - name: 'gcr.io/cloud-builders/docker'`,
      `    id: 'build-container'`,
      `    args:`,
      `      - 'build'`,
      `      - '-t'`,
      `      - '${primaryRegion}-docker.pkg.dev/${projectId}/cloudpulse/${primaryCloudRunName}:$COMMIT_SHA'`,
      `      - '.'`,
      ``,
      `  # Step 2: Push image & capture cryptographic @sha256 digest`,
      `  - name: 'gcr.io/cloud-builders/docker'`,
      `    id: 'push-container'`,
      `    args:`,
      `      - 'push'`,
      `      - '${primaryRegion}-docker.pkg.dev/${projectId}/cloudpulse/${primaryCloudRunName}:$COMMIT_SHA'`,
      ``,
      `  # Step 3: Deploy Zero-Traffic Canary Revision to Cloud Run (${primaryCloudRunName})`,
      `  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'`,
      `    id: 'deploy-canary-zero-traffic'`,
      `    entrypoint: 'gcloud'`,
      `    args:`,
      `      - 'run'`,
      `      - 'deploy'`,
      `      - '${primaryCloudRunName}'`,
      `      - '--image=${primaryRegion}-docker.pkg.dev/${projectId}/cloudpulse/${primaryCloudRunName}:$COMMIT_SHA'`,
      `      - '--region=${primaryRegion}'`,
      `      - '--project=${projectId}'`,
      `      - '--no-traffic'`,
      `      - '--tag=canary'`,
      ``,
      `  # Step 4: Shift 10% Canary Traffic after HTTP Health Gate`,
      `  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'`,
      `    id: 'promote-canary-10pct'`,
      `    entrypoint: 'gcloud'`,
      `    args:`,
      `      - 'run'`,
      `      - 'services'`,
      `      - 'update-traffic'`,
      `      - '${primaryCloudRunName}'`,
      `      - '--region=${primaryRegion}'`,
      `      - '--project=${projectId}'`,
      `      - '--to-tags=canary=10'`,
    ].join('\n');

    const pipelineDeploySh = [
      `#!/usr/bin/env bash`,
      `# ==============================================================================`,
      `# CloudPulse 2026 Enterprise 6-Stage Pipeline Verification & Deploy Script`,
      `# Project: ${projectId}`,
      `# ==============================================================================`,
      `set -euo pipefail`,
      `PROJECT_ID="${projectId}"`,
      `REGION="${primaryRegion}"`,
      ``,
      `echo "==> [Stage 1/6] Verifying Zero-Trust VPC & Firewall Perimeter..."`,
      `gcloud compute networks list --project="$PROJECT_ID"`,
      `gcloud compute firewall-rules list --project="$PROJECT_ID" --format="table(name,network,direction,allowed,sourceRanges)"`,
      ``,
      `echo "==> [Stage 2/6] Auditing Stateful Cloud Storage Buckets & BigQuery Datasets..."`,
      `gcloud storage buckets list --project="$PROJECT_ID" --format="table(name,location,storageClass)"`,
      `bq ls --project_id="$PROJECT_ID"`,
      ``,
      `echo "==> [Stage 3/6] Inspecting VMs, Persistent Disks, Cloud Run, Functions & Artifact Registry..."`,
      `gcloud compute instances list --project="$PROJECT_ID"`,
      `gcloud compute disks list --project="$PROJECT_ID"`,
      `gcloud run services list --project="$PROJECT_ID" --region="$REGION"`,
      `gcloud functions list --project="$PROJECT_ID"`,
      `gcloud artifacts repositories list --project="$PROJECT_ID"`,
      ``,
      `echo "==> [Stage 4/6] Validating Terraform & Cloud Build Pipeline History..."`,
      `gcloud builds list --project="$PROJECT_ID" --limit=5`,
      ``,
      `echo "==> [Stage 5/6] Checking API Quota Headroom & Active Services..."`,
      `gcloud services list --enabled --project="$PROJECT_ID" --limit=20`,
      ``,
      `echo "==> [Stage 6/6] Checking 30-Day Cloud Audit Destructive Event Log..."`,
      `gcloud logging read 'protoPayload.methodName=~"(delete|Destroy|DisableService)"' --project="$PROJECT_ID" --limit=5 --format="table(timestamp,protoPayload.serviceName,protoPayload.methodName,protoPayload.resourceName)"`,
    ].join('\n');

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        totalResources:
          resources.length + disks.length + cloudFunctions.length + artifactRepos.length,
        vpcs: vpcs.length,
        firewalls: firewalls.length,
        buckets: buckets.length,
        datasets: datasets.length,
        vms: vms.length,
        disks: disks.length,
        unattachedDisks: unattachedDisks.length,
        cloudRun: cloudRunSvcs.length,
        cloudFunctions: cloudFunctions.length,
        artifactRepos: artifactRepos.length,
        gke: gkeClusters.length,
        enabledApis: enabledApis.length,
        recentDestructiveEvents: recentDestructiveEvents.length,
        totalMonthlySpendUsd,
      },
      stages,
      artifacts: {
        mainTf,
        importsTf,
        cloudBuildYaml,
        pipelineDeploySh,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Enterprise Stack & Pipeline blueprint.',
    });
  }
});

// ============================================================================
// WAVE 3 DATA, LAKEHOUSE & AI PIPELINE GLUE: LIVE 6-STAGE BLUEPRINT & SQLX/DAG SYNTHESIZER
// ============================================================================
const wave3LakehouseProbeCache = new Map();

app.get('/api/project/:projectId/lakehouse-ai-pipeline/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    const cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    const baseResources = Array.isArray(cachedOverview?.resources)
      ? [...cachedOverview.resources]
      : [];

    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;

    let extra = wave3LakehouseProbeCache.get(projectId);
    if ((!extra || Date.now() - extra.ts > 25000) && headers) {
      const [
        bucketsRes,
        datasetsRes,
        pubsubRes,
        sqlRes,
        spannerRes,
        dataformRes,
        bqConnRes,
        servicesRes,
      ] = await Promise.allSettled([
        baseResources.some((r) => r.type === 'Cloud Storage Bucket')
          ? Promise.resolve({
              data: {
                items: baseResources
                  .filter((r) => r.type === 'Cloud Storage Bucket')
                  .map((b) => ({
                    name: b.name,
                    location: b.region || 'US',
                    storageClass: b.storageClass || 'STANDARD',
                  })),
              },
            })
          : axios.get(
              `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}`,
              { headers, timeout: 4500 }
            ),
        axios.get(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(projectId)}/datasets`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/topics?pageSize=30`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://sqladmin.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://spanner.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://dataform.googleapis.com/v1beta1/projects/${encodeURIComponent(projectId)}/locations/-/repositories`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://bigqueryconnection.googleapis.com/v1beta1/projects/${encodeURIComponent(projectId)}/locations/us/connections`,
          { headers, timeout: 3800 }
        ),
        Array.isArray(cachedOverview?.enabledApis) && cachedOverview.enabledApis.length > 0
          ? Promise.resolve({
              data: {
                services: cachedOverview.enabledApis.map((s) => ({
                  name: s.name || s.serviceName,
                })),
              },
            })
          : baseResources.some((r) => r.type === 'Enabled GCP Service API')
          ? Promise.resolve({
              data: {
                services: baseResources
                  .filter((r) => r.type === 'Enabled GCP Service API')
                  .map((s) => ({
                    name: s.details?.serviceName || s.storageClass || s.name,
                  })),
              },
            })
          : axios.get(
              `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=80`,
              { headers, timeout: 4500 }
            ),
      ]);

      const discoveredBuckets = (
        bucketsRes.status === 'fulfilled' ? bucketsRes.value.data?.items || [] : []
      ).map((b) => ({
        name: b.name,
        location: b.location || 'US',
        storageClass: b.storageClass || 'STANDARD',
      }));

      const rawDatasets =
        datasetsRes.status === 'fulfilled' ? datasetsRes.value.data?.datasets || [] : [];
      const discoveredDatasets = [];
      const discoveredTables = [];

      // Probe tables inside up to 4 datasets in parallel
      const dsSlice = rawDatasets.slice(0, 4);
      const tableProbes = await Promise.allSettled(
        dsSlice.map((d) => {
          const dsId = d.datasetReference?.datasetId || d.name;
          return axios.get(
            `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(projectId)}/datasets/${encodeURIComponent(dsId)}/tables?maxResults=20`,
            { headers, timeout: 3500 }
          );
        })
      );

      rawDatasets.forEach((d, idx) => {
        const dsId = d.datasetReference?.datasetId || d.name;
        if (!dsId) return;
        const lower = dsId.toLowerCase();
        const tier = lower.includes('bronze')
          ? 'BRONZE'
          : lower.includes('silver')
          ? 'SILVER'
          : lower.includes('gold')
          ? 'GOLD'
          : 'LAKEHOUSE';
        const tblRes = tableProbes[idx];
        const tables =
          tblRes && tblRes.status === 'fulfilled' ? tblRes.value.data?.tables || [] : [];
        tables.forEach((t) => {
          const tblId = t.tableReference?.tableId;
          if (tblId) {
            discoveredTables.push({
              datasetId: dsId,
              tableId: tblId,
              type: t.type || 'TABLE',
            });
          }
        });
        discoveredDatasets.push({
          name: dsId,
          location: d.location || 'US',
          tier,
          tableCount: tables.length,
        });
      });

      const SYSTEM_PUBSUB_PREFIXES = [
        'container-analysis-',
        'eventarc-',
        'gcf-',
        'cloud-builds',
        'firebase-',
      ];
      const discoveredTopics = (
        pubsubRes.status === 'fulfilled' ? pubsubRes.value.data?.topics || [] : []
      )
        .map((t) => ({
          name: (t.name || '').split('/').pop(),
          fullName: t.name,
        }))
        .filter(
          (t) =>
            t.name &&
            !SYSTEM_PUBSUB_PREFIXES.some((prefix) =>
              t.name.toLowerCase().startsWith(prefix)
            )
        );

      const discoveredSql = (
        sqlRes.status === 'fulfilled' ? sqlRes.value.data?.items || [] : []
      ).map((inst) => ({
        name: inst.name,
        region: inst.region || 'us-central1',
        databaseVersion: inst.databaseVersion || 'POSTGRES_16',
        state: inst.state || 'RUNNABLE',
      }));

      const discoveredSpanner = (
        spannerRes.status === 'fulfilled' ? spannerRes.value.data?.instances || [] : []
      ).map((inst) => ({
        name: (inst.name || '').split('/').pop(),
        displayName: inst.displayName || '',
        processingUnits: inst.processingUnits || inst.nodeCount * 1000 || 100,
      }));

      const discoveredDataform = (
        dataformRes.status === 'fulfilled' ? dataformRes.value.data?.repositories || [] : []
      ).map((repo) => ({
        name: (repo.name || '').split('/').pop(),
        region: (repo.name || '').split('/')[3] || 'us-central1',
      }));

      const discoveredConnections = (
        bqConnRes.status === 'fulfilled' ? bqConnRes.value.data?.connections || [] : []
      ).map((c) => ({
        name: (c.name || '').split('/').pop(),
        friendlyName: c.friendlyName || (c.name || '').split('/').pop(),
      }));

      const rawServices =
        servicesRes.status === 'fulfilled' ? servicesRes.value.data?.services || [] : [];
      const enabledApiNames = rawServices
        .map((s) => (s.config?.name || s.name || '').split('/').pop())
        .filter(Boolean);

      extra = {
        ts: Date.now(),
        buckets: discoveredBuckets,
        datasets: discoveredDatasets,
        tables: discoveredTables,
        pubsubTopics: discoveredTopics,
        sqlInstances: discoveredSql,
        spannerInstances: discoveredSpanner,
        dataformRepos: discoveredDataform,
        bqConnections: discoveredConnections,
        enabledApiNames,
      };
      wave3LakehouseProbeCache.set(projectId, extra);
    }

    const buckets = extra?.buckets || [];
    const datasets = extra?.datasets || [];
    const tables = extra?.tables || [];
    const pubsubTopics = extra?.pubsubTopics || [];
    const sqlInstances = extra?.sqlInstances || [];
    const spannerInstances = extra?.spannerInstances || [];
    const dataformRepos = extra?.dataformRepos || [];
    const bqConnections = extra?.bqConnections || [];
    const enabledApiNames = extra?.enabledApiNames || [];

    const DATA_AI_API_PATTERNS = [
      'bigquery',
      'storage',
      'pubsub',
      'aiplatform',
      'generativelanguage',
      'ml.googleapis.com',
      'dataform',
      'dataproc',
      'dataflow',
      'composer',
      'sqladmin',
      'spanner',
      'bigtable',
      'firestore',
      'datastore',
      'analyticshub',
      'datacatalog',
      'dataplex',
      'notebooks',
    ];
    const dataAiApis = enabledApiNames.filter((api) =>
      DATA_AI_API_PATTERNS.some((pat) => api.toLowerCase().includes(pat))
    );

    const primaryBucket = buckets[0]?.name || `${projectId}-lakehouse-raw`;
    const primaryDataset = datasets[0]?.name || 'lakehouse_gold';
    const primaryRegion = buckets[0]?.location || datasets[0]?.location || 'US';

    // --- Stage 1 Mermaid: Raw Ingestion & Lake Storage ---
    // Rule: No need to draw if we have nothing to connect! Strictly require BOTH >=1 GCS bucket AND >=1 Pub/Sub topic.
    let stage1MermaidDsl = null;
    if (buckets.length > 0 && pubsubTopics.length > 0) {
      const s1 = [`flowchart LR`];
      s1.push(`  subgraph STREAM["Pub/Sub Event Streams (${pubsubTopics.length} Active)"]`);
      pubsubTopics.slice(0, 3).forEach((t, idx) => {
        s1.push(`    PS${idx}["Pub/Sub Topic: ${t.name}"]`);
      });
      s1.push(`  end`);
      s1.push(`  subgraph GCS_RAW["Cloud Storage Raw Lake (${buckets.length} Active)"]`);
      buckets.slice(0, 4).forEach((b, idx) => {
        s1.push(
          `    BKT${idx}["GCS Bucket: gs://${b.name} (${b.location} · ${b.storageClass})"]`
        );
      });
      s1.push(`  end`);
      pubsubTopics.slice(0, 3).forEach((_, idx) => {
        s1.push(`  PS${idx} -->|"Cloud Storage Subscription"| BKT0`);
      });
      stage1MermaidDsl = s1.join('\n');
    }

    // --- Stage 2 Mermaid: BigLake Iceberg & Zero-Copy Federation ---
    // Rule: Strictly null when 0 BigLake connections, 0 Cloud SQL instances, and 0 Spanner instances exist!
    const totalFederationEngines =
      bqConnections.length + sqlInstances.length + spannerInstances.length;
    const totalStage2Assets = buckets.length + totalFederationEngines;
    let stage2MermaidDsl = null;
    if (
      totalFederationEngines > 0 &&
      (buckets.length > 0 || bqConnections.length > 0)
    ) {
      const s2 = [`flowchart LR`];
      if (buckets.length > 0) {
        s2.push(`  subgraph OBJECT_STORE["GCS Object Storage (${buckets.length} Active)"]`);
        buckets.slice(0, 3).forEach((b, idx) => {
          s2.push(`    BKT${idx}["GCS: gs://${b.name} (${b.location})"]`);
        });
        s2.push(`  end`);
      }
      if (sqlInstances.length > 0) {
        s2.push(`  subgraph OLTP_SQL["Cloud SQL (${sqlInstances.length} Active)"]`);
        sqlInstances.slice(0, 2).forEach((inst, idx) => {
          s2.push(`    SQL${idx}["Cloud SQL: ${inst.name} (${inst.databaseVersion})"]`);
        });
        s2.push(`  end`);
      }
      if (spannerInstances.length > 0) {
        s2.push(`  subgraph SPANNER_SG["Cloud Spanner (${spannerInstances.length} Active)"]`);
        spannerInstances.slice(0, 2).forEach((sp, idx) => {
          s2.push(`    SPN${idx}["Spanner: ${sp.name} (${sp.processingUnits} PU)"]`);
        });
        s2.push(`  end`);
      }
      if (bqConnections.length > 0) {
        s2.push(`  subgraph CONN["BigLake Connections (${bqConnections.length} Active)"]`);
        bqConnections.slice(0, 3).forEach((c, idx) => {
          s2.push(`    BL${idx}["Connection: ${c.name}"]`);
        });
        s2.push(`  end`);
        buckets.slice(0, 3).forEach((_, idx) => {
          s2.push(`  BKT${idx} -->|"Zero-Copy URI"| BL0`);
        });
        sqlInstances.slice(0, 2).forEach((_, idx) => {
          s2.push(`  SQL${idx} -->|"EXTERNAL_QUERY()"| BL0`);
        });
        spannerInstances.slice(0, 2).forEach((_, idx) => {
          s2.push(`  SPN${idx} -->|"Zero-ETL Federation"| BL0`);
        });
      }
      stage2MermaidDsl = s2.some((l) => l.includes('-->')) ? s2.join('\n') : null;
    }

    // --- Stage 3 Mermaid: Medallion Warehouse & Capacitor SQL (Strictly null when 0 BigQuery datasets!) ---
    let stage3MermaidDsl = null;
    if (datasets.length > 0 && (buckets.length > 0 || tables.length > 0)) {
      const s3 = [`flowchart LR`];
      if (buckets.length > 0) {
        s3.push(`  subgraph RAW["GCS Raw Zone (${buckets.length} Active)"]`);
        buckets.slice(0, 2).forEach((b, idx) => {
          s3.push(`    BKT${idx}["gs://${b.name}"]`);
        });
        s3.push(`  end`);
      }
      s3.push(`  subgraph BQ_DS["BigQuery Datasets (${datasets.length} Active)"]`);
      datasets.slice(0, 4).forEach((d, idx) => {
        s3.push(
          `    DS${idx}["Dataset: ${d.name} (${d.location} · ${d.tableCount} Tables)"]`
        );
      });
      s3.push(`  end`);
      if (buckets.length > 0) {
        datasets.slice(0, 4).forEach((_, idx) => {
          s3.push(`  BKT0 -->|"ELT Load"| DS${idx}`);
        });
      }
      if (tables.length > 0) {
        s3.push(`  subgraph BQ_TBL["BigQuery Tables (${tables.length} Active)"]`);
        tables.slice(0, 4).forEach((t, idx) => {
          s3.push(`    TBL${idx}["Table: ${t.datasetId}.${t.tableId}"]`);
        });
        s3.push(`  end`);
        tables.slice(0, 4).forEach((_, idx) => {
          s3.push(`  DS0 -->|"Capacitor Columnar"| TBL${idx}`);
        });
      }
      stage3MermaidDsl = s3.some((l) => l.includes('-->')) ? s3.join('\n') : null;
    }

    // Synthesize live SQL query for BigQuery Studio handoff
    const liveExternalTableSql = `-- CloudPulse 2026 Wave 3: Zero-Copy External Table & Gemini AI Insights over gs://${primaryBucket}\nCREATE SCHEMA IF NOT EXISTS \`${projectId}.${primaryDataset}\`\nOPTIONS(location="${primaryRegion}", max_time_travel_hours=168);\n\n-- Query live Cloud Storage object metadata directly from BigQuery:\nSELECT\n  "${projectId}" AS project_id,\n  "gs://${primaryBucket}" AS lakehouse_bucket,\n  CURRENT_TIMESTAMP() AS audited_at;`;

    const liveBqmlGeminiSql = `-- CloudPulse 2026 Wave 3: BigQuery ML + Vertex AI Gemini 4 Neon Remote Inference\n-- 1. Register Vertex AI Gemini 4 Neon Model in BigQuery (${projectId})\nCREATE MODEL IF NOT EXISTS \`${projectId}.${primaryDataset}.gemini_flash_advisor\`\nREMOTE WITH CONNECTION \`${projectId}.us.vertex-ai-conn\`\nOPTIONS (endpoint = 'gemini-4-neon');\n\n-- 2. Run Generative AI Anomaly & FinOps Classification in Standard SQL\nSELECT *\nFROM ML.GENERATE_TEXT(\n  MODEL \`${projectId}.${primaryDataset}.gemini_flash_advisor\`,\n  (SELECT 'Summarize lakehouse health for bucket gs://${primaryBucket} in project ${projectId}' AS prompt),\n  STRUCT(0.2 AS temperature, 512 AS max_output_tokens, TRUE AS flatten_json_output)\n);`;

    const liveTimeTravelSql = `-- CloudPulse 2026 Wave 3: BigQuery 168-Hour (7-Day) Time-Travel Recovery Query\n-- Recover table state from 1 hour ago using FOR SYSTEM_TIME AS OF:\nSELECT *\nFROM \`${projectId}.${primaryDataset}.events_gold\`\nFOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR)\nLIMIT 100;`;

    const stages = [
      {
        id: 'STAGE_1_RAW_INGESTION',
        stepNumber: 1,
        title: '1. Raw Lake Storage & Pub/Sub Event Ingestion',
        shortTitle: 'GCS Lake & Pub/Sub',
        targetTab: 'CLOUD_STORAGE',
        secondaryTab: 'CLOUD_FUNCTIONS',
        secondaryLabel: 'Functions & Eventarc / Pub/Sub Studio',
        status: buckets.length > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${buckets.length} GCS · ${pubsubTopics.length} Pub/Sub`,
        summary:
          buckets.length > 0
            ? `Raw Lakehouse landing zone online with ${buckets.length} Cloud Storage bucket(s) (${buckets.map((b) => `gs://${b.name}`).slice(0, 2).join(', ')}) and ${pubsubTopics.length} user Pub/Sub streaming topic(s).`
            : `0 Cloud Storage buckets in "${projectId}" ($0.00/mo storage idle${pubsubTopics.length > 0 ? `, ${pubsubTopics.length} user Pub/Sub topic(s) detected: ${pubsubTopics.map((t) => t.name).join(', ')}` : ''}) — provision a raw lakehouse bucket below to unlock Lakehouse ingestion.`,
        cliCmd: `gcloud storage buckets list --project=${projectId}`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          ...buckets.slice(0, 4).map((b) => ({
            kind: 'Raw Lake Bucket',
            name: `gs://${b.name}`,
            meta: `${b.location} · ${b.storageClass} · 7d Soft-Delete`,
            targetTab: 'CLOUD_STORAGE',
          })),
          ...(buckets.length === 0
            ? [
                {
                  kind: '0 Cloud Storage Buckets',
                  name: '+ Create Cloud Storage Bucket (Always-Free 5 GB)',
                  meta: 'US Standard · Uniform IAM · 7-Day Soft-Delete',
                  targetTab: 'CLOUD_STORAGE',
                  provisionType: 'GCS',
                },
              ]
            : []),
          ...pubsubTopics.slice(0, 3).map((t) => ({
            kind: 'Pub/Sub Stream',
            name: t.name,
            meta: 'Real-Time Ingestion Topic',
            targetTab: 'CLOUD_FUNCTIONS',
          })),
          ...(pubsubTopics.length === 0
            ? [
                {
                  kind: '0 Pub/Sub Topics ($0 Idle)',
                  name: '+ Open Pub/Sub & Eventarc Studio',
                  meta: 'First 10 GiB/mo Free · Auto-Wired Dead-Letter Queue',
                  targetTab: 'CLOUD_FUNCTIONS',
                },
              ]
            : []),
        ],
      },
      {
        id: 'STAGE_2_BIGLAKE_FEDERATION',
        stepNumber: 2,
        title: '2. BigLake Iceberg & Zero-Copy OLTP Federation',
        shortTitle: 'BigLake & Federation',
        targetTab: 'BIGLAKE_STUDIO',
        secondaryTab: 'CLOUD_SQL_STUDIO',
        secondaryLabel: 'Cloud SQL & AlloyDB Studio',
        status: totalFederationEngines > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${buckets.length} GCS Sources · ${sqlInstances.length + spannerInstances.length} OLTP DBs`,
        summary: `Zero-copy BigLake table format & federated query bridge connecting ${buckets.length} GCS bucket(s), ${sqlInstances.length} Cloud SQL instance(s), ${spannerInstances.length} Spanner instance(s), and ${bqConnections.length} BigLake connection(s).`,
        cliCmd: `gcloud alpha bq connections list --project=${projectId} --location=us`,
        mermaidDsl: stage2MermaidDsl,
        sampleSql: liveExternalTableSql,
        stageItems: [
          ...buckets.slice(0, 2).map((b) => ({
            kind: 'BigLake Object Source',
            name: `gs://${b.name}/*`,
            meta: `${b.location} · Parquet / Iceberg / JSON`,
            targetTab: 'BIGLAKE_STUDIO',
          })),
          ...sqlInstances.slice(0, 2).map((inst) => ({
            kind: 'Cloud SQL OLTP',
            name: inst.name,
            meta: `${inst.region} · ${inst.databaseVersion}`,
            targetTab: 'CLOUD_SQL_STUDIO',
          })),
          ...spannerInstances.slice(0, 2).map((sp) => ({
            kind: 'Cloud Spanner',
            name: sp.name,
            meta: `${sp.processingUnits} PU · Zero-ETL`,
            targetTab: 'WAVE10_FRONTIER',
          })),
          {
            kind: 'BigLake Iceberg Studio',
            name: 'Open BigLake Metastore & Compaction',
            meta: 'Apache Iceberg REST Catalog & Fine-Grained RLS',
            targetTab: 'BIGLAKE_STUDIO',
          },
          {
            kind: 'Zero-Copy SQL Handoff',
            name: 'Load External Table DDL in BigQuery Studio',
            meta: `CREATE SCHEMA & query gs://${primaryBucket}`,
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: liveExternalTableSql,
          },
        ],
      },
      {
        id: 'STAGE_3_MEDALLION_WAREHOUSE',
        stepNumber: 3,
        title: '3. BigQuery Medallion Warehouse (Bronze -> Silver -> Gold)',
        shortTitle: 'BigQuery Medallion',
        targetTab: 'BIGQUERY_STUDIO',
        secondaryTab: 'DATA_ENGINEER_STUDIO',
        secondarySubTab: 'MEDALLION_ELT',
        secondaryLabel: '3-Tier Medallion Architect',
        status: datasets.length > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${datasets.length} BQ Datasets · ${tables.length} Tables`,
        summary:
          datasets.length > 0
            ? `${datasets.length} live BigQuery dataset(s) (${datasets.map((d) => d.name).join(', ')}) containing ${tables.length} table(s)/view(s) with 168-hour Time-Travel enabled.`
            : `0 BigQuery datasets in "${projectId}" ($0.00/mo storage idle). Provision a single dataset (10 GiB Storage + 1 TiB/mo Queries Always-Free) or deploy a 3-Tier Bronze/Silver/Gold Medallion pipeline in 1 click.`,
        cliCmd: `bq ls --project_id=${projectId}`,
        mermaidDsl: stage3MermaidDsl,
        sampleSql: liveExternalTableSql,
        stageItems:
          datasets.length > 0
            ? [
                ...datasets.slice(0, 4).map((d) => ({
                  kind: `BigQuery (${d.tier})`,
                  name: `${projectId}:${d.name}`,
                  meta: `${d.location} · ${d.tableCount} Tables · 168h Time-Travel`,
                  targetTab: 'BIGQUERY_STUDIO',
                })),
                ...tables.slice(0, 4).map((t) => ({
                  kind: `Table (${t.type})`,
                  name: `${t.datasetId}.${t.tableId}`,
                  meta: 'Click to query in BigQuery Studio',
                  targetTab: 'BIGQUERY_STUDIO',
                  sqlPayload: `SELECT * FROM \`${projectId}.${t.datasetId}.${t.tableId}\` LIMIT 100;`,
                })),
              ]
            : [
                {
                  kind: '0 BigQuery Datasets',
                  name: '+ Create BigQuery Dataset (Always-Free)',
                  meta: '10 GiB Active Storage + 1 TiB/mo Queries Free',
                  targetTab: 'BIGQUERY_STUDIO',
                  provisionType: 'BIGQUERY_DATASET',
                },
                {
                  kind: '3-Tier Medallion ELT',
                  name: '+ Launch Bronze / Silver / Gold Architect',
                  meta: 'Auto-creates _bronze_raw, _silver_cleaned, _gold_marts',
                  targetTab: 'DATA_ENGINEER_STUDIO',
                  subTab: 'MEDALLION_ELT',
                },
                {
                  kind: 'SQL X-Ray Workbench',
                  name: 'Open BigQuery SQL Studio & Dry-Run Estimator',
                  meta: 'Pre-flight byte scanner & slot profiler',
                  targetTab: 'BIGQUERY_STUDIO',
                  sqlPayload: liveExternalTableSql,
                },
              ],
      },
      {
        id: 'STAGE_4_DATAFORM_AIRFLOW',
        stepNumber: 4,
        title: '4. Dataform SQLX, dbt & Cloud Composer Airflow DAG Synthesizer',
        shortTitle: 'Dataform & Airflow DAG',
        targetTab: 'DATA_ENGINEER_STUDIO',
        secondaryTab: 'BIGQUERY_STUDIO',
        secondaryLabel: 'Open SQL in BigQuery Studio',
        status: 'OPTIMAL',
        metricBadge:
          dataformRepos.length > 0
            ? `${dataformRepos.length} Dataform Repo${dataformRepos.length === 1 ? '' : 's'} · SQLX + DAG`
            : `SQLX + Airflow DAG + BQML`,
        summary:
          dataformRepos.length > 0
            ? `Discovered ${dataformRepos.length} live Dataform repositor${dataformRepos.length === 1 ? 'y' : 'ies'} (${dataformRepos.map((r) => `${r.name} [${r.region}]`).join(', ')}) alongside synthesized incremental SQLX (medallion_lakehouse.sqlx), Airflow 2.10+ DAG, and BigQuery ML Gemini SQL.`
            : `Synthesizes live Dataform incremental SQLX (medallion_lakehouse.sqlx), Cloud Composer Airflow 2.10+ DAG (cloudpulse_lakehouse_ai_dag.py), and BigQuery ML Gemini SQL tailored to ${projectId} and gs://${primaryBucket}.`,
        cliCmd: `gcloud artifacts repositories list --project=${projectId}`,
        mermaidDsl: null,
        sampleSql: liveBqmlGeminiSql,
        stageItems: [
          ...dataformRepos.slice(0, 3).map((repo) => ({
            kind: 'Live Dataform Repo',
            name: repo.name,
            meta: `${repo.region} · Git-Backed SQLX Repository`,
            targetTab: 'DATA_ENGINEER_STUDIO',
            subTab: 'DATAFORM_SQLX',
          })),
          {
            kind: 'Dataform SQLX',
            name: 'definitions/medallion_lakehouse.sqlx',
            meta: 'Incremental Partitioned & Clustered Gold Mart',
            targetTab: 'DATA_ENGINEER_STUDIO',
            subTab: 'DATAFORM_SQLX',
          },
          {
            kind: 'Cloud Composer DAG',
            name: 'dags/cloudpulse_lakehouse_ai_dag.py',
            meta: 'GCS Sensor -> Dataform -> BQML Gemini Pipeline',
            targetTab: 'DATA_ENGINEER_STUDIO',
          },
          {
            kind: 'BigQuery ML SQL',
            name: 'sql/bqml_gemini_lakehouse.sql',
            meta: 'Click to load directly in BigQuery Studio',
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: liveBqmlGeminiSql,
          },
        ],
      },
      {
        id: 'STAGE_5_BQML_VERTEX_AI',
        stepNumber: 5,
        title: '5. BigQuery AI / ML, Vector Search & Vertex AI Gemini RAG',
        shortTitle: 'BQML & Vertex AI',
        targetTab: 'MCP_HUB',
        secondaryTab: 'BIGQUERY_STUDIO',
        secondaryLabel: 'Run ML.GENERATE_TEXT in BigQuery',
        status: 'OPTIMAL',
        metricBadge: `${dataAiApis.length} Data/AI APIs Enabled`,
        summary: `${dataAiApis.length} live Data, Lakehouse & AI service APIs enabled in ${projectId} (${dataAiApis.slice(0, 4).join(', ')}). Supports in-warehouse ML.GENERATE_TEXT, ML.GENERATE_EMBEDDING, and VECTOR_SEARCH.`,
        cliCmd: `gcloud services list --enabled --project=${projectId}`,
        mermaidDsl: null,
        sampleSql: liveBqmlGeminiSql,
        stageItems: [
          {
            kind: 'In-Warehouse GenAI',
            name: 'Load ML.GENERATE_TEXT (Gemini 2.5 Flash) SQL',
            meta: 'Zero data movement out of BigQuery',
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: liveBqmlGeminiSql,
          },
          {
            kind: 'Enabled Data & AI APIs',
            name: `${dataAiApis.length} Active Data/AI Services`,
            meta: dataAiApis.slice(0, 3).join(', ') || 'bigquery, storage',
            targetTab: 'OVERVIEW',
          },
          {
            kind: 'MCP & Agent Hub',
            name: '48 Official Google Cloud MCP Servers',
            meta: 'BigQuery, Storage, Spanner & Vertex AI MCP tools',
            targetTab: 'MCP_HUB',
          },
        ],
      },
      {
        id: 'STAGE_6_TIMETRAVEL_LINEAGE',
        stepNumber: 6,
        title: '6. 168h BigQuery Time-Travel, 7d GCS Soft-Delete & Lineage Vault',
        shortTitle: '168h Time-Travel & Vault',
        targetTab: 'RECYCLE_BIN',
        secondaryTab: 'BIGQUERY_STUDIO',
        secondaryLabel: 'Run FOR SYSTEM_TIME AS OF in BigQuery',
        status: 'OPTIMAL',
        metricBadge: `168h BQ · 7d GCS Soft-Delete`,
        summary: `Zero-data-loss lakehouse safety net combining BigQuery 168-hour (7-day) FOR SYSTEM_TIME AS OF snapshot recovery, Cloud Storage 7-day generation soft-delete, and the 30-Day Cloud Recycle Bin.`,
        cliCmd: `gcloud storage buckets list --project=${projectId}`,
        mermaidDsl: null,
        sampleSql: liveTimeTravelSql,
        stageItems: [
          {
            kind: 'BigQuery 168h Time-Travel',
            name: 'Load FOR SYSTEM_TIME AS OF Recovery SQL',
            meta: 'Instant point-in-time table & row restoration',
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: liveTimeTravelSql,
          },
          {
            kind: 'GCS 7-Day Soft-Delete',
            name: `gs://${primaryBucket} Object Vault`,
            meta: 'Restore deleted objects by generation ID',
            targetTab: 'RECYCLE_BIN',
          },
          {
            kind: 'Column-Level Lineage Guard',
            name: 'Inspect Downstream BI & ML Blast Radius',
            meta: 'Prevents breaking schema drops before deploy',
            targetTab: 'DATA_ENGINEER_STUDIO',
          },
        ],
      },
    ];

    const dataformSqlx = [
      `-- ==============================================================================`,
      `-- CloudPulse 2026 Wave 3 — Live Synthesized Dataform SQLX Medallion Pipeline`,
      `-- Target Project : ${projectId}`,
      `-- Source Lake    : gs://${primaryBucket} (${primaryRegion})`,
      `-- Target Dataset : ${projectId}.${primaryDataset}`,
      `-- ==============================================================================`,
      `config {`,
      `  type: "incremental",`,
      `  schema: "${primaryDataset}",`,
      `  name: "lakehouse_events_gold",`,
      `  description: "Partitioned & clustered Gold Medallion table synthesized from live project ${projectId}",`,
      `  bigquery: {`,
      `    partitionBy: "DATE(event_timestamp)",`,
      `    clusterBy: ["source_bucket", "event_type"],`,
      `    updatePartitionFilter: "event_timestamp >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 3 DAY)"`,
      `  },`,
      `  assertions: {`,
      `    nonNull: ["event_id", "event_timestamp"],`,
      `    uniqueKey: ["event_id"]`,
      `  }`,
      `}`,
      ``,
      `SELECT`,
      `  GENERATE_UUID() AS event_id,`,
      `  CURRENT_TIMESTAMP() AS event_timestamp,`,
      `  "${projectId}" AS gcp_project_id,`,
      `  "gs://${primaryBucket}" AS source_bucket,`,
      `  "LAKEHOUSE_INGEST" AS event_type`,
      `\${when(incremental(), \`WHERE CURRENT_TIMESTAMP() > (SELECT COALESCE(MAX(event_timestamp), TIMESTAMP("1970-01-01")) FROM \${self()})\`)}`,
    ].join('\n');

    const composerAirflowDagPy = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 3 — Managed Airflow / Cloud Composer 2.10+ Lakehouse DAG`,
      `# Target Project : ${projectId}`,
      `# Raw Lake Bucket: gs://${primaryBucket}`,
      `# Warehouse      : ${projectId}.${primaryDataset}`,
      `# ==============================================================================`,
      `from datetime import datetime, timedelta`,
      `from airflow import DAG`,
      `from airflow.providers.google.cloud.sensors.gcs import GCSObjectsWithPrefixExistenceSensor`,
      `from airflow.providers.google.cloud.operators.bigquery import BigQueryInsertJobOperator`,
      ``,
      `PROJECT_ID = "${projectId}"`,
      `BUCKET_NAME = "${primaryBucket}"`,
      `DATASET_ID = "${primaryDataset}"`,
      `LOCATION = "${primaryRegion}"`,
      ``,
      `default_args = {`,
      `    "owner": "cloudpulse-data-eng",`,
      `    "depends_on_past": False,`,
      `    "retries": 2,`,
      `    "retry_delay": timedelta(minutes=3),`,
      `}`,
      ``,
      `with DAG(`,
      `    dag_id="cloudpulse_${projectId.replace(/[^a-zA-Z0-9_]/g, '_')}_lakehouse_ai",`,
      `    default_args=default_args,`,
      `    schedule="@hourly",`,
      `    start_date=datetime(2026, 1, 1),`,
      `    catchup=False,`,
      `    max_active_runs=1,`,
      `    tags=["cloudpulse", "wave3", "lakehouse", "bigquery", "vertex-ai"],`,
      `) as dag:`,
      ``,
      `    sense_raw_gcs_landing = GCSObjectsWithPrefixExistenceSensor(`,
      `        task_id="sense_raw_gcs_landing",`,
      `        bucket=BUCKET_NAME,`,
      `        prefix="",`,
      `        mode="reschedule",`,
      `        poke_interval=60,`,
      `        timeout=600,`,
      `    )`,
      ``,
      `    curate_medallion_gold = BigQueryInsertJobOperator(`,
      `        task_id="curate_medallion_gold",`,
      `        project_id=PROJECT_ID,`,
      `        location=LOCATION,`,
      `        configuration={`,
      `            "query": {`,
      `                "query": f"""`,
      `                    CREATE SCHEMA IF NOT EXISTS \`{PROJECT_ID}.{DATASET_ID}\` OPTIONS(location='{LOCATION}');`,
      `                    CREATE TABLE IF NOT EXISTS \`{PROJECT_ID}.{DATASET_ID}.events_gold\``,
      `                    PARTITION BY DATE(ingested_at)`,
      `                    CLUSTER BY source_bucket AS`,
      `                    SELECT CURRENT_TIMESTAMP() AS ingested_at, 'gs://{BUCKET_NAME}' AS source_bucket;`,
      `                """,`,
      `                "useLegacySql": False,`,
      `            }`,
      `        },`,
      `    )`,
      ``,
      `    sense_raw_gcs_landing >> curate_medallion_gold`,
    ].join('\n');

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        buckets: buckets.length,
        datasets: datasets.length,
        tables: tables.length,
        pubsubTopics: pubsubTopics.length,
        sqlInstances: sqlInstances.length,
        spannerInstances: spannerInstances.length,
        dataformRepos: dataformRepos.length,
        bqConnections: bqConnections.length,
        dataAiApis: dataAiApis.length,
        totalLakehouseAssets:
          buckets.length +
          datasets.length +
          tables.length +
          pubsubTopics.length +
          sqlInstances.length +
          spannerInstances.length +
          dataformRepos.length +
          bqConnections.length,
      },
      stages,
      artifacts: {
        dataformSqlx,
        composerAirflowDagPy,
        bqmlGeminiSql: liveBqmlGeminiSql,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Wave 3 Data, Lakehouse & AI Pipeline blueprint.',
    });
  }
});

// ============================================================================
// WAVE 4: 6-STAGE ZERO-TRUST SECOPS, INCIDENT SRE & FORENSICS PIPELINE GLUE
// Connects: (1) IAM Least-Privilege, SA Keys & Secret Vault -> (2) Perimeter
// Firewalls & Toxic Graph -> (3) 400-Day Cloud Audit & Chrono-Logs -> (4) SOAR
// Active Quarantine & IAP Lock -> (5) SRE 14.4x Burn Gate & Canary Rollback ->
// (6) 30-Day Recycle Bin & SHA-256 Drift Time-Machine.
// ============================================================================
const wave4SecOpsSreProbeCache = new Map();
app.get('/api/project/:projectId/secops-sre-pipeline/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    const cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;

    let resources = Array.isArray(cachedOverview?.resources)
      ? [...cachedOverview.resources]
      : [];
    if (!cachedOverview && headers) {
      const [netRes, fwRes, bktRes, vmRes, crRes, svcRes] = await Promise.allSettled([
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/networks`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/firewalls`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/instances?maxResults=50&returnPartialSuccess=true`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://run.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/locations/-/services`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=200`,
          { headers, timeout: 4500 }
        ),
      ]);
      resources = [];
      if (netRes.status === 'fulfilled') {
        for (const n of netRes.value.data?.items || []) {
          resources.push({
            id: `vpc-${n.name}`,
            name: n.name,
            type: 'VPC Network',
            storageClass: n.autoCreateSubnetworks ? 'AUTO_SUBNETS' : 'CUSTOM_SUBNETS',
          });
        }
      }
      if (fwRes.status === 'fulfilled') {
        for (const fw of fwRes.value.data?.items || []) {
          resources.push({
            id: `fw-${fw.name}`,
            name: fw.name,
            type: 'VPC Firewall Rule',
            details: {
              network: (fw.network || '').split('/').pop() || 'default',
              direction: fw.direction || 'INGRESS',
              priority: fw.priority ?? 1000,
              sourceRanges: (fw.sourceRanges || []).join(', '),
              denied: Array.isArray(fw.denied) && fw.denied.length > 0,
            },
          });
        }
      }
      if (bktRes.status === 'fulfilled') {
        for (const b of bktRes.value.data?.items || []) {
          resources.push({
            id: `gcs-${b.name}`,
            name: b.name,
            type: 'Cloud Storage Bucket',
            region: b.location || 'US',
          });
        }
      }
      if (vmRes.status === 'fulfilled') {
        for (const [scopeKey, val] of Object.entries(vmRes.value.data?.items || {})) {
          const zone = scopeKey.replace('zones/', '');
          for (const inst of val?.instances || []) {
            resources.push({
              id: `vm-${inst.name}`,
              name: inst.name,
              type: 'Compute Engine VM',
              region: zone,
              status: inst.status || 'RUNNING',
            });
          }
        }
      }
      if (crRes.status === 'fulfilled') {
        for (const s of crRes.value.data?.services || []) {
          const shortName = (s.name || '').split('/').pop();
          const region = (s.name || '').split('/')[3] || 'us-central1';
          if (shortName) {
            resources.push({
              id: `cr-${shortName}`,
              name: shortName,
              type: 'Cloud Run Service',
              region,
            });
          }
        }
      }
      if (svcRes.status === 'fulfilled') {
        for (const s of svcRes.value.data?.services || []) {
          const svcName = (s.config?.name || s.name || '').split('/').pop();
          if (svcName) {
            resources.push({
              id: `api-${svcName}`,
              name: svcName,
              type: 'Enabled GCP Service API',
            });
          }
        }
      }
    }

    // Extended SecOps & SRE Discovery (25s cache): Service Accounts, IAM Policy Bindings, Secret Manager & Cloud Audit Logs
    let secOpsExtra = wave4SecOpsSreProbeCache.get(projectId);
    if ((!secOpsExtra || Date.now() - secOpsExtra.ts > 25000) && headers) {
      const [saRes, iamRes, secretsRes, logsRes] = await Promise.allSettled([
        axios.get(
          `https://iam.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/serviceAccounts?pageSize=50`,
          { headers, timeout: 4500 }
        ),
        axios.post(
          `https://cloudresourcemanager.googleapis.com/v1/projects/${encodeURIComponent(projectId)}:getIamPolicy`,
          {},
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://secretmanager.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/secrets?pageSize=50`,
          { headers, timeout: 4500 }
        ),
        axios.post(
          `https://logging.googleapis.com/v2/entries:list`,
          {
            resourceNames: [`projects/${projectId}`],
            filter: `logName:"cloudaudit.googleapis.com"`,
            orderBy: 'timestamp desc',
            pageSize: 15,
          },
          { headers, timeout: 4500 }
        ),
      ]);

      const serviceAccounts = [];
      if (saRes.status === 'fulfilled') {
        for (const sa of saRes.value.data?.accounts || []) {
          if (sa.email) {
            serviceAccounts.push({
              email: sa.email,
              shortName: sa.email.split('@')[0],
              displayName: sa.displayName || sa.email.split('@')[0],
              disabled: Boolean(sa.disabled),
            });
          }
        }
      }

      const iamBindings = [];
      let primitiveBindingsCount = 0;
      let iamEtag = '';
      if (iamRes.status === 'fulfilled') {
        iamEtag = iamRes.value.data?.etag || '';
        for (const b of iamRes.value.data?.bindings || []) {
          const role = b.role || '';
          const members = Array.isArray(b.members) ? b.members : [];
          const isPrimitive =
            role === 'roles/owner' || role === 'roles/editor';
          if (isPrimitive) primitiveBindingsCount += members.length;
          iamBindings.push({
            role,
            shortRole: role.replace('roles/', ''),
            membersCount: members.length,
            firstMember: members[0] || '',
            isPrimitive,
          });
        }
      }

      const secrets = [];
      if (secretsRes.status === 'fulfilled') {
        for (const sec of secretsRes.value.data?.secrets || []) {
          const shortName = (sec.name || '').split('/').pop();
          if (shortName) {
            secrets.push({
              name: shortName,
              replication: sec.replication?.automatic ? 'AUTOMATIC' : 'USER_MANAGED',
            });
          }
        }
      }

      const auditEntries = [];
      if (logsRes.status === 'fulfilled') {
        for (const entry of logsRes.value.data?.entries || []) {
          const method = entry.protoPayload?.methodName || '';
          const principal =
            entry.protoPayload?.authenticationInfo?.principalEmail || 'system';
          const resourceName =
            (entry.protoPayload?.resourceName || '').split('/').slice(-2).join('/') ||
            projectId;
          if (method) {
            auditEntries.push({
              timestamp: entry.timestamp,
              method,
              shortMethod: method.split('.').slice(-2).join('.'),
              principal,
              shortPrincipal: principal.split('@')[0],
              resourceName,
            });
          }
        }
      }

      secOpsExtra = {
        ts: Date.now(),
        serviceAccounts,
        iamBindings,
        primitiveBindingsCount,
        iamEtag,
        secrets,
        auditEntries,
      };
      wave4SecOpsSreProbeCache.set(projectId, secOpsExtra);
    }

    const serviceAccounts = secOpsExtra?.serviceAccounts || [];
    const iamBindings = secOpsExtra?.iamBindings || [];
    const primitiveBindingsCount = secOpsExtra?.primitiveBindingsCount || 0;
    const secrets = secOpsExtra?.secrets || [];
    const auditEntries = secOpsExtra?.auditEntries || [];

    const vpcs = resources.filter((r) => r.type === 'VPC Network');
    const firewalls = resources.filter((r) => r.type === 'VPC Firewall Rule');
    const buckets = resources.filter((r) => r.type === 'Cloud Storage Bucket');
    const vms = resources.filter((r) => r.type === 'Compute Engine VM');
    const cloudRunSvcs = resources.filter((r) => r.type === 'Cloud Run Service');
    const enabledApis = resources.filter((r) => r.type === 'Enabled GCP Service API');

    const openPublicFw = firewalls.filter(
      (fw) =>
        String(fw.details?.sourceRanges || '').includes('0.0.0.0/0') &&
        !fw.details?.denied
    );
    const iapFw = firewalls.filter((fw) =>
      String(fw.details?.sourceRanges || '').includes('35.235.240.0/20')
    );
    const denyFw = firewalls.filter(
      (fw) =>
        Boolean(fw.details?.denied) ||
        fw.name.includes('deny') ||
        fw.name.includes('quarantine') ||
        Number(fw.details?.priority ?? 1000) <= 200
    );

    const thirtyDaysAgoMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const sessionEvents = flightRecorderByProject.get(projectId) || [];
    const recentDestructiveEvents = sessionEvents.filter((ev) => {
      const ts = new Date(ev.timestamp || Date.now()).getTime();
      if (ts < thirtyDaysAgoMs) return false;
      const t = String(ev.action || ev.type || '').toUpperCase();
      return (
        t.includes('DELETE') ||
        t.includes('DISABLE') ||
        t.includes('KILL') ||
        t.includes('DESTROY') ||
        t.includes('PURGE')
      );
    });

    // Strict Mermaid Rule ("No need to draw if we have nothing to show"):
    // Stage 1 Mermaid: Only draw if both IAM Roles/Bindings AND Service Accounts (or Secrets) exist with real edges
    let stage1MermaidDsl = null;
    if (iamBindings.length > 0 && (serviceAccounts.length > 0 || secrets.length > 0)) {
      const s1 = [`flowchart LR`];
      s1.push(`  subgraph ROLES["IAM Policy Bindings (${iamBindings.length} Active)"]`);
      iamBindings.slice(0, 3).forEach((b, idx) => {
        s1.push(
          `    ROLE${idx}["Role: ${b.shortRole} (${b.membersCount} Principal${b.membersCount === 1 ? '' : 's'})"]`
        );
      });
      s1.push(`  end`);
      if (serviceAccounts.length > 0) {
        s1.push(`  subgraph SAS["Service Accounts (${serviceAccounts.length} Active)"]`);
        serviceAccounts.slice(0, 3).forEach((sa, idx) => {
          s1.push(`    SA${idx}["SA: ${sa.shortName}"]`);
        });
        s1.push(`  end`);
        iamBindings.slice(0, 3).forEach((_, idx) => {
          const targetSaIdx = idx % Math.min(serviceAccounts.length, 3);
          s1.push(`  ROLE${idx} -->|"Grants IAM"| SA${targetSaIdx}`);
        });
      }
      if (secrets.length > 0) {
        s1.push(`  subgraph VAULT["Secret Manager (${secrets.length} Active)"]`);
        secrets.slice(0, 3).forEach((sec, idx) => {
          s1.push(`    SEC${idx}["Secret: ${sec.name}"]`);
        });
        s1.push(`  end`);
        secrets.slice(0, 3).forEach((_, idx) => {
          if (serviceAccounts.length > 0) {
            s1.push(`  SA0 -->|"secretAccessor"| SEC${idx}`);
          } else {
            s1.push(`  ROLE0 -->|"Protects"| SEC${idx}`);
          }
        });
      }
      stage1MermaidDsl = s1.join('\n');
    }

    // Stage 2 Mermaid: Only draw if both Firewalls and VPCs exist
    let stage2MermaidDsl = null;
    if (firewalls.length > 0 && vpcs.length > 0) {
      const s2 = [`flowchart LR`];
      s2.push(`  subgraph INGRESS["Perimeter Ingress"]`);
      if (openPublicFw.length > 0) {
        s2.push(`    PUB["Public 0.0.0.0/0 (${openPublicFw.length} Open)"]`);
      }
      if (iapFw.length > 0) {
        s2.push(`    IAP["Cloud IAP 35.235.240.0/20"]`);
      }
      if (openPublicFw.length === 0 && iapFw.length === 0) {
        s2.push(`    INT["Internal VPC CIDR"]`);
      }
      s2.push(`  end`);
      s2.push(`  subgraph FW_RULES["Firewall Rules (${firewalls.length} Active)"]`);
      firewalls.slice(0, 4).forEach((fw, idx) => {
        s2.push(`    FW${idx}["Rule: ${fw.name}"]`);
      });
      s2.push(`  end`);
      s2.push(`  subgraph VPC_NET["VPC Backbone (${vpcs.length} Active)"]`);
      vpcs.slice(0, 2).forEach((v, idx) => {
        s2.push(`    VPC${idx}["VPC: ${v.name}"]`);
      });
      s2.push(`  end`);
      firewalls.slice(0, 4).forEach((fw, idx) => {
        const src = String(fw.details?.sourceRanges || '');
        if (src.includes('0.0.0.0/0') && openPublicFw.length > 0) {
          s2.push(`  PUB -->|"0.0.0.0/0"| FW${idx}`);
        } else if (src.includes('35.235.240.0/20') && iapFw.length > 0) {
          s2.push(`  IAP -->|"TCP-22"| FW${idx}`);
        } else {
          const fallbackSrc = openPublicFw.length > 0 ? 'PUB' : iapFw.length > 0 ? 'IAP' : 'INT';
          s2.push(`  ${fallbackSrc} -->|"Evaluates"| FW${idx}`);
        }
        s2.push(`  FW${idx} -->|"Guards"| VPC0`);
      });
      stage2MermaidDsl = s2.join('\n');
    }

    // Stage 3 Mermaid: Only draw if live Cloud Audit entries exist
    let stage3MermaidDsl = null;
    if (auditEntries.length > 0) {
      const s3 = [`flowchart LR`];
      const uniquePrincipals = Array.from(
        new Set(auditEntries.slice(0, 4).map((e) => e.shortPrincipal))
      );
      s3.push(`  subgraph ACTORS["Authenticated Principals"]`);
      uniquePrincipals.forEach((p, idx) => {
        s3.push(`    ACT${idx}["Actor: ${p}"]`);
      });
      s3.push(`  end`);
      s3.push(`  subgraph AUDIT["Cloud Audit Stream (${auditEntries.length} Events)"]`);
      auditEntries.slice(0, 3).forEach((e, idx) => {
        s3.push(`    LOG${idx}["${e.shortMethod}"]`);
      });
      s3.push(`  end`);
      auditEntries.slice(0, 3).forEach((e, idx) => {
        const pIdx = Math.max(0, uniquePrincipals.indexOf(e.shortPrincipal));
        s3.push(`  ACT${pIdx} -->|"cloudaudit"| LOG${idx}`);
      });
      stage3MermaidDsl = s3.join('\n');
    }

    // Stage 4 Mermaid: 3-Column Left-to-Right Cloud IDS / IPS, Suricata & SOAR Quarantine
    let stage4MermaidDsl = null;
    if (firewalls.length > 0 || auditEntries.length > 0) {
      const s4 = [`flowchart LR`];
      s4.push(`  subgraph S4_INGRESS["1. Ingress & Audit Telemetry"]`);
      s4.push(
        `    IDS_IN["${openPublicFw.length} Open 0.0.0.0/0 · ${auditEntries.length} Audit Events"]`
      );
      s4.push(`  end`);
      s4.push(`  subgraph S4_SURICATA["2. Cloud IDS & Suricata 7.0"]`);
      s4.push(
        `    SUR_ENG["Suricata 7.0 Signatures (${Math.max(1, openPublicFw.length)} Active)"]`
      );
      s4.push(`    WAF_ENG["Cloud Armor L7 OWASP WAF"]`);
      s4.push(`  end`);
      s4.push(`  subgraph S4_SOAR["3. Inline IPS Auto-Shun & IAP"]`);
      s4.push(
        `    SHUN["${denyFw.length} P-100 DENY · ${iapFw.length} IAP Bastion"]`
      );
      s4.push(`  end`);
      s4.push(`  IDS_IN -->|"Inspects"| SUR_ENG`);
      s4.push(`  IDS_IN -->|"L7 Filter"| WAF_ENG`);
      s4.push(`  SUR_ENG -->|"Auto-Shun / IAP"| SHUN`);
      s4.push(`  WAF_ENG -->|"deny(403)"| SHUN`);
      stage4MermaidDsl = s4.join('\n');
    }

    const primarySaEmail =
      serviceAccounts[0]?.email || `cloudpulse-runtime@${projectId}.iam.gserviceaccount.com`;
    const primaryOpenFw = openPublicFw[0]?.name || 'default-allow-ssh';
    const primaryCloudRun = cloudRunSvcs[0]?.name || 'cloudpulse-service';

    const iamZeroTrustTf = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 4 — Zero-Trust IAM, OIDC WIF & IAP Bastion Blueprint (.tf)`,
      `# Target GCP Project : ${projectId}`,
      `# Discovered Identity: ${serviceAccounts.length} Service Account(s), ${iamBindings.length} Role Binding(s), ${secrets.length} Secret(s)`,
      `# ==============================================================================`,
      ``,
      `resource "google_service_account" "least_privilege_runtime" {`,
      `  account_id   = "cloudpulse-zero-trust-sa"`,
      `  display_name = "Zero-Trust Runtime Service Account (No JSON Keys)"`,
      `  project      = "${projectId}"`,
      `}`,
      ``,
      `# Enforce Cloud IAP TCP-22 Bastion Ingress (35.235.240.0/20) instead of 0.0.0.0/0`,
      `resource "google_compute_firewall" "allow_iap_ssh_bastion" {`,
      `  name          = "cloudpulse-allow-iap-ssh"`,
      `  project       = "${projectId}"`,
      `  network       = "${vpcs[0]?.name || 'default'}"`,
      `  direction     = "INGRESS"`,
      `  priority      = 900`,
      `  source_ranges = ["35.235.240.0/20"]`,
      `  allow {`,
      `    protocol = "tcp"`,
      `    ports    = ["22"]`,
      `  }`,
      `}`,
    ].join('\n');

    const soarQuarantineSh = [
      `#!/usr/bin/env bash`,
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 4 — SOAR Active Quarantine & IAP Lock Playbook (sh)`,
      `# Target Project: ${projectId}`,
      `# ==============================================================================`,
      `set -euo pipefail`,
      `PROJECT_ID="${projectId}"`,
      ``,
      `echo "==> [1/3] Auditing user-managed Service Account JSON keys for ${primarySaEmail}..."`,
      `gcloud iam service-accounts keys list --iam-account="${primarySaEmail}" --managed-by=user --project="$PROJECT_ID"`,
      ``,
      `echo "==> [2/3] Locking exposed firewall rule (${primaryOpenFw}) to Google Cloud IAP (35.235.240.0/20)..."`,
      `# Uncomment to enforce IAP lock on ${primaryOpenFw}:`,
      `# gcloud compute firewall-rules update "${primaryOpenFw}" --source-ranges="35.235.240.0/20" --project="$PROJECT_ID"`,
      ``,
      `echo "==> [3/3] Querying 400-Day Cloud Audit Admin Activity Log for recent mutations..."`,
      `gcloud logging read 'logName:"cloudaudit.googleapis.com%2Factivity"' --project="$PROJECT_ID" --limit=10 --format="table(timestamp,protoPayload.authenticationInfo.principalEmail,protoPayload.methodName)"`,
    ].join('\n');

    const sreSloBurnAlertYaml = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 4 — Google SRE 14.4x (1h) / 6x (6h) Multi-Window Burn Alert`,
      `# Target Project : ${projectId}`,
      `# Primary Service: ${primaryCloudRun}`,
      `# ==============================================================================`,
      `displayName: "CloudPulse SRE — 14.4x Fast Error-Budget Burn Gate (${projectId})"`,
      `combiner: OR`,
      `conditions:`,
      `  - displayName: "1h Fast Burn Rate > 14.4x (2% Error Budget Consumed in 1 Hour)"`,
      `    conditionThreshold:`,
      `      filter: 'select_slo_burn_rate("projects/${projectId}/services/${primaryCloudRun}/serviceLevelObjectives/availability-99-9", "3600s")'`,
      `      comparison: COMPARISON_GT`,
      `      thresholdValue: 14.4`,
      `      duration: 120s`,
      `  - displayName: "6h Sustained Burn Rate > 6.0x (5% Error Budget Consumed in 6 Hours)"`,
      `    conditionThreshold:`,
      `      filter: 'select_slo_burn_rate("projects/${projectId}/services/${primaryCloudRun}/serviceLevelObjectives/availability-99-9", "21600s")'`,
      `      comparison: COMPARISON_GT`,
      `      thresholdValue: 6.0`,
      `      duration: 300s`,
    ].join('\n');

    const stages = [
      {
        id: 'STAGE_1_IAM_KEY_HYGIENE',
        stepNumber: 1,
        title: '1. IAM Least-Privilege, SA Key Hygiene & Secret Vault',
        shortTitle: 'IAM & Secret Vault',
        targetTab: 'SOVEREIGN_STUDIO',
        targetSubTab: 'IAM_SURGEON',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondarySubTab: 'SECRETS_KMS_WAF',
        secondaryLabel: 'Secret Manager & KMS Vault',
        status: primitiveBindingsCount > 3 ? 'ACTION_RECOMMENDED' : 'OPTIMAL',
        metricBadge: `${serviceAccounts.length} SAs · ${iamBindings.length} Roles · ${secrets.length} Secrets`,
        summary: `Discovered ${serviceAccounts.length} Service Account(s), ${iamBindings.length} IAM role binding(s) (${primitiveBindingsCount} Owner/Editor primitive grant(s)), and ${secrets.length} Secret Manager secret(s) in ${projectId}.`,
        cliCmd: `gcloud projects get-iam-policy ${projectId} --format="table(bindings.role,bindings.members)"`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          ...serviceAccounts.slice(0, 2).map((sa) => ({
            kind: sa.disabled ? 'Disabled Service Account' : 'Active Service Account',
            name: sa.shortName,
            meta: sa.email,
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'IAM_SURGEON',
          })),
          {
            kind: 'IAM Role Bindings',
            name: `${iamBindings.length} Roles (${primitiveBindingsCount} Owner/Editor)`,
            meta: 'Inspect in IAM Least-Privilege Surgeon',
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'IAM_SURGEON',
          },
          {
            kind: 'Secret Manager Vault',
            name: `${secrets.length} Secret(s) Discovered`,
            meta:
              secrets.length > 0
                ? secrets.slice(0, 2).map((s) => s.name).join(', ')
                : 'Open Secret Manager & KMS Studio',
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'SECRETS_KMS_WAF',
          },
        ],
      },
      {
        id: 'STAGE_2_PERIMETER_TOXIC_GRAPH',
        stepNumber: 2,
        title: '2. Perimeter Firewall Exposure & Toxic Attack-Path Graph',
        shortTitle: 'Perimeter & Toxic Graph',
        targetTab: 'CLOUD_SOC',
        secondaryTab: 'VPC_NETWORKS',
        secondaryLabel: 'VPC & Firewall Studio',
        status:
          openPublicFw.length > 0 && iapFw.length === 0
            ? 'ACTION_RECOMMENDED'
            : 'OPTIMAL',
        metricBadge:
          openPublicFw.length > 0
            ? `${openPublicFw.length} Open 0.0.0.0/0 · ${iapFw.length} IAP`
            : `${firewalls.length} FW Rules · Zero 0.0.0.0/0`,
        summary:
          openPublicFw.length > 0
            ? `${openPublicFw.length} firewall rule(s) (${openPublicFw.slice(0, 3).map((f) => f.name).join(', ')}) allow public 0.0.0.0/0 ingress across ${vpcs.length} VPC(s). Correlate toxic paths in Cloud SOC or lock SSH/RDP to Cloud IAP (35.235.240.0/20).`
            : `All ${firewalls.length} firewall rules across ${vpcs.length} VPC(s) are free of unguarded 0.0.0.0/0 ingress.`,
        cliCmd: `gcloud compute firewall-rules list --project=${projectId} --format="table(name,network,direction,priority,sourceRanges)"`,
        mermaidDsl: stage2MermaidDsl,
        stageItems: [
          ...(openPublicFw.length > 0
            ? openPublicFw.slice(0, 2).map((fw) => ({
                kind: 'Exposed 0.0.0.0/0 Rule',
                name: fw.name,
                meta: `VPC: ${fw.details?.network || 'default'} · Click to inspect`,
                targetTab: 'VPC_NETWORKS',
              }))
            : [
                {
                  kind: 'Zero-Trust VPC Perimeter',
                  name: `${vpcs.length} VPC(s) · ${firewalls.length} Firewall Rule(s)`,
                  meta: 'Open VPC & Firewall Rules Center',
                  targetTab: 'VPC_NETWORKS',
                },
              ]),
          {
            kind: 'Cloud SOC Pillar 02',
            name: 'Toxic Combinations Attack Graph',
            meta: 'Public Ingress × Runtime SA × Crown Jewels',
            targetTab: 'CLOUD_SOC',
          },
          {
            kind: 'Cloud IAP Bastion',
            name: `${iapFw.length} IAP Rule(s) (35.235.240.0/20)`,
            meta: 'Zero-public-IP TCP-22 SSH tunneling',
            targetTab: 'VPC_NETWORKS',
          },
        ],
      },
      {
        id: 'STAGE_3_AUDIT_CHRONO_LOGS',
        stepNumber: 3,
        title: '3. 400-Day Cloud Audit Trail & Neural Chrono-Log Detective',
        shortTitle: 'Cloud Audit & Logs',
        targetTab: 'LOGS_SHELL',
        secondaryTab: 'CLOUD_SOC',
        secondaryLabel: 'Cloud SOC Kill-Chain Correlator',
        status: 'OPTIMAL',
        metricBadge: `${auditEntries.length} Live Audit Events`,
        summary: `Streaming live cloudaudit.googleapis.com entries (${auditEntries.length} recent admin/activity events sampled). Admin Activity logs are retained 400 days by Google Cloud at $0.00/mo.`,
        cliCmd: `gcloud logging read 'logName:"cloudaudit.googleapis.com"' --project=${projectId} --limit=10 --format="table(timestamp,protoPayload.authenticationInfo.principalEmail,protoPayload.methodName)"`,
        mermaidDsl: stage3MermaidDsl,
        stageItems:
          auditEntries.length > 0
            ? [
                ...auditEntries.slice(0, 3).map((ev) => ({
                  kind: `Audit · ${ev.shortPrincipal}`,
                  name: ev.shortMethod,
                  meta: ev.resourceName,
                  targetTab: 'LOGS_SHELL',
                })),
                {
                  kind: 'Chrono-Log Explorer',
                  name: 'Open Full Cloud Logging & Shell Studio',
                  meta: 'Filter by severity, principal, or method',
                  targetTab: 'LOGS_SHELL',
                },
              ]
            : [
                {
                  kind: '400-Day Free Admin Audit',
                  name: 'cloudaudit.googleapis.com/activity',
                  meta: 'Open Neural Chrono-Logs & Cloud Shell',
                  targetTab: 'LOGS_SHELL',
                },
                {
                  kind: 'MITRE ATT&CK Kill-Chains',
                  name: 'Behavioral Audit Correlator',
                  meta: 'Open 20-Pillar Cloud SOC',
                  targetTab: 'CLOUD_SOC',
                },
              ],
      },
      {
        id: 'STAGE_4_SOAR_QUARANTINE',
        stepNumber: 4,
        title: '4. Cloud IDS / IPS, Suricata 7.0 Signatures, Cloud Armor WAF & SOAR Quarantine',
        shortTitle: 'Cloud IDS / IPS & SOAR',
        targetTab: 'CLOUD_SOC',
        targetSubTab: 'CLOUD_IDS_IPS_WAF',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondarySubTab: 'IAM_SURGEON',
        secondaryLabel: 'SA Key Kill-Switch',
        status: openPublicFw.length > 0 ? 'ACTION_RECOMMENDED' : 'OPTIMAL',
        metricBadge: `IDS/IPS · ${denyFw.length} Deny · ${iapFw.length} IAP`,
        summary: `Inline Cloud IDS/IPS & SOAR active defense across ${openPublicFw.length} world-open 0.0.0.0/0 signature(s), ${denyFw.length} high-priority DENY/quarantine firewall rule(s), ${iapFw.length} Cloud IAP bastion rule(s), and Cloud Armor L7 OWASP WAF.`,
        cliCmd: `gcloud compute security-policies list --project=${projectId}`,
        mermaidDsl: stage4MermaidDsl,
        stageItems: [
          {
            kind: 'Cloud SOC Pillar 21 · Live IPS/IDS',
            name: 'Suricata 7.0 Signatures & Cloud Armor L7 WAF',
            meta: `${openPublicFw.length} Exposed 0.0.0.0/0 Rule(s) · 1-Click IPS Auto-Shun`,
            targetTab: 'CLOUD_SOC',
            subTab: 'CLOUD_IDS_IPS_WAF',
          },
          {
            kind: 'SOAR Quarantine Playbook',
            name: 'soar_quarantine.sh',
            meta: 'SA Key Audit + IAP Firewall Lock + Audit Query',
            openArtifactTab: 'soarQuarantineSh',
            targetTab: 'CLOUD_SOC',
          },
          {
            kind: 'Zero-Trust IAM & IAP HCL',
            name: 'iam_zero_trust.tf',
            meta: 'Least-Privilege SA + 35.235.240.0/20 IAP Bastion',
            openArtifactTab: 'iamZeroTrustTf',
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'IAM_SURGEON',
          },
          {
            kind: '21-Pillar Cloud SOC',
            name: 'Open SOAR & Kill-Chain Command Center',
            meta: `${denyFw.length} Active DENY / Quarantine Rule(s)`,
            targetTab: 'CLOUD_SOC',
            subTab: 'KILL_CHAINS',
          },
        ],
      },
      {
        id: 'STAGE_5_SRE_SLO_BURN_GATE',
        stepNumber: 5,
        title: '5. SRE 14.4x SLO Burn Gate, Synthetic Prober & Canary Rollback',
        shortTitle: 'SRE 14.4x Burn Gate',
        targetTab: 'SRE_WAR_ROOM',
        secondaryTab: 'CLOUD_RUN',
        secondaryLabel: 'Cloud Run Traffic Rollback',
        status: 'OPTIMAL',
        metricBadge: `${cloudRunSvcs.length} Cloud Run · ${vms.length} VMs Monitored`,
        summary: `Google SRE Workbook multi-window error-budget burn gate (14.4x 1h fast burn / 6.0x 6h slow burn) monitoring ${cloudRunSvcs.length} Cloud Run service(s) and ${vms.length} Compute VM(s).`,
        cliCmd: `gcloud run services list --project=${projectId}`,
        mermaidDsl: null,
        stageItems: [
          {
            kind: 'Pillar 01 · SLO Burn Gate',
            name: '14.4x (1h) & 6.0x (6h) Error Budget Radar',
            meta: 'Automated release freeze & canary rollback trigger',
            targetTab: 'SRE_WAR_ROOM',
            subTab: 'SLO_BURN_AND_RCA',
          },
          {
            kind: 'Pillar 04 · Synthetic Prober',
            name: 'Live DNS + TCP + TLS 1.3 + HTTPS Stopwatch',
            meta: 'Real-time blackbox endpoint latency probe',
            targetTab: 'SRE_WAR_ROOM',
            subTab: 'BLACKBOX_SYNTHETIC_PROBER',
          },
          {
            kind: 'Monitored Workloads',
            name: `${cloudRunSvcs.length} Cloud Run · ${vms.length} Compute VM(s)`,
            meta: 'Open Cloud Run Revision Traffic Splitter',
            targetTab: 'CLOUD_RUN',
          },
          {
            kind: 'Pillar 06 · Chaos GameDay',
            name: 'Fault Injection & MTTR Stopwatch',
            meta: 'Open 12-Pillar SRE War-Room',
            targetTab: 'SRE_WAR_ROOM',
            subTab: 'CHAOS_GAME_DAY_LAB',
          },
        ],
      },
      {
        id: 'STAGE_6_RECYCLE_DRIFT_VAULT',
        stepNumber: 6,
        title: '6. 30-Day Cloud Recycle Bin & SHA-256 IAM Drift Time-Machine',
        shortTitle: 'Recycle Bin & Time-Machine',
        targetTab: 'RECYCLE_BIN',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondarySubTab: 'TIME_MACHINE',
        secondaryLabel: 'SHA-256 Drift Time-Machine',
        status: 'OPTIMAL',
        metricBadge: `${recentDestructiveEvents.length} Deletions (30d) · ${buckets.length} GCS Vaults`,
        summary: `30-Day Cloud Recycle Bin tracking ${recentDestructiveEvents.length} recent destructive/disable event(s), ${buckets.length} GCS 7-day soft-delete bucket(s), and cryptographic SHA-256 IAM etag rollback.`,
        cliCmd: `gcloud logging read 'protoPayload.methodName=~"(delete|Destroy|DisableService|SetIamPolicy)"' --project=${projectId} --limit=10`,
        mermaidDsl: null,
        stageItems: [
          {
            kind: '30-Day Cloud Recycle Bin',
            name: `${recentDestructiveEvents.length} Recoverable Event(s) (30d)`,
            meta: 'Native State Restore vs. Empty Shell Re-Creation',
            targetTab: 'RECYCLE_BIN',
          },
          {
            kind: 'SHA-256 Drift Time-Machine',
            name: 'Cryptographic IAM & Config Baseline Vault',
            meta: `IAM Policy etag: ${secOpsExtra?.iamEtag ? secOpsExtra.iamEtag.slice(0, 12) : 'Live'}`,
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'TIME_MACHINE',
          },
          {
            kind: 'GCS 7-Day Soft-Delete',
            name: `${buckets.length} Protected Storage Bucket(s)`,
            meta: 'Generation-based object undelete',
            targetTab: 'RECYCLE_BIN',
          },
        ],
      },
    ];

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        serviceAccounts: serviceAccounts.length,
        iamBindings: iamBindings.length,
        primitiveBindingsCount,
        secrets: secrets.length,
        vpcs: vpcs.length,
        firewalls: firewalls.length,
        openPublicFw: openPublicFw.length,
        iapFw: iapFw.length,
        denyFw: denyFw.length,
        auditEntries: auditEntries.length,
        cloudRun: cloudRunSvcs.length,
        vms: vms.length,
        buckets: buckets.length,
        recentDestructiveEvents: recentDestructiveEvents.length,
        enabledApis: enabledApis.length,
        totalSecuritySignals:
          serviceAccounts.length +
          iamBindings.length +
          secrets.length +
          firewalls.length +
          auditEntries.length,
      },
      stages,
      artifacts: {
        iamZeroTrustTf,
        soarQuarantineSh,
        sreSloBurnAlertYaml,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Wave 4 Zero-Trust SecOps, SRE & Forensics Pipeline blueprint.',
    });
  }
});

// ============================================================================
// WAVE 5: 5-STAGE OPERATIONAL OLTP DATABASE & HTAP CONTINUITY PIPELINE GLUE
// Purpose-built for Cloud SQL & AlloyDB Studio (CLOUD_SQL_STUDIO) and
// Cloud Spanner / Wave 10 Frontier Studio (WAVE10_FRONTIER).
// Connects: (1) Cloud SQL, AlloyDB & Spanner Engines -> (2) IAM DB Auth Proxy,
// Private VPC & Secret Vault -> (3) Read Replicas, Query Insights & Pooling ->
// (4) Zero-ETL Federation to BigQuery (EXTERNAL_QUERY) -> (5) 35-Day PITR
// Millisecond Clone, Regional HA Failover & 30-Day Backup Vault.
// ============================================================================
const wave5OltpDbProbeCache = new Map();

app.get('/api/project/:projectId/oltp-database-pipeline/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    const cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;

    const baseResources = Array.isArray(cachedOverview?.resources)
      ? [...cachedOverview.resources]
      : [];

    let extra = wave5OltpDbProbeCache.get(projectId);
    if ((!extra || Date.now() - extra.ts > 25000) && headers) {
      const [
        sqlRes,
        spannerRes,
        datasetsRes,
        bqConnRes,
        saRes,
        secretsRes,
        vpcRes,
        svcRes,
      ] = await Promise.allSettled([
        axios.get(
          `https://sqladmin.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://spanner.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/instances`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(projectId)}/datasets`,
          { headers, timeout: 4500 }
        ),
        axios.get(
          `https://bigqueryconnection.googleapis.com/v1beta1/projects/${encodeURIComponent(projectId)}/locations/us/connections`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://iam.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/serviceAccounts?pageSize=50`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://secretmanager.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/secrets?pageSize=50`,
          { headers, timeout: 4000 }
        ),
        baseResources.some((r) => r.type === 'VPC Network')
          ? Promise.resolve({
              data: {
                items: baseResources
                  .filter((r) => r.type === 'VPC Network')
                  .map((v) => ({ name: v.name, region: v.region || 'global' })),
              },
            })
          : axios.get(
              `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/networks`,
              { headers, timeout: 4000 }
            ),
        Array.isArray(cachedOverview?.enabledApis) && cachedOverview.enabledApis.length > 0
          ? Promise.resolve({
              data: {
                services: cachedOverview.enabledApis.map((s) => ({
                  name: s.name || s.serviceName,
                })),
              },
            })
          : baseResources.some((r) => r.type === 'Enabled GCP Service API')
          ? Promise.resolve({
              data: {
                services: baseResources
                  .filter((r) => r.type === 'Enabled GCP Service API')
                  .map((s) => ({
                    name: s.details?.serviceName || s.storageClass || s.name,
                  })),
              },
            })
          : axios.get(
              `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=120`,
              { headers, timeout: 4500 }
            ),
      ]);

      const sqlInstances = (
        sqlRes.status === 'fulfilled' ? sqlRes.value.data?.items || [] : []
      ).map((inst) => ({
        name: inst.name,
        region: inst.region || 'us-central1',
        databaseVersion: inst.databaseVersion || 'POSTGRES_16',
        state: inst.state || 'RUNNABLE',
        tier: inst.settings?.tier || 'db-custom-2-7680',
        availabilityType: inst.settings?.availabilityType || 'ZONAL',
        pitrEnabled: Boolean(
          inst.settings?.backupConfiguration?.pointInTimeRecoveryEnabled ||
            inst.settings?.backupConfiguration?.binaryLogEnabled
        ),
        backupsEnabled: Boolean(inst.settings?.backupConfiguration?.enabled),
        replicaNames: Array.isArray(inst.replicaNames) ? inst.replicaNames : [],
      }));

      const spannerInstances = (
        spannerRes.status === 'fulfilled' ? spannerRes.value.data?.instances || [] : []
      ).map((inst) => ({
        name: (inst.name || '').split('/').pop(),
        displayName: inst.displayName || (inst.name || '').split('/').pop(),
        processingUnits: inst.processingUnits || (inst.nodeCount ? inst.nodeCount * 1000 : 100),
        state: inst.state || 'READY',
        config: (inst.config || '').split('/').pop() || 'regional-us-central1',
      }));

      const datasets = (
        datasetsRes.status === 'fulfilled' ? datasetsRes.value.data?.datasets || [] : []
      ).map((d) => ({
        name: d.datasetReference?.datasetId || d.id || 'dataset',
        location: d.location || 'US',
      }));

      const bqConnections = (
        bqConnRes.status === 'fulfilled' ? bqConnRes.value.data?.connections || [] : []
      ).map((c) => ({
        name: (c.name || '').split('/').pop(),
        friendlyName: c.friendlyName || (c.name || '').split('/').pop(),
      }));

      const serviceAccounts = (
        saRes.status === 'fulfilled' ? saRes.value.data?.accounts || [] : []
      ).map((a) => ({
        email: a.email,
        shortName: (a.email || '').split('@')[0],
        displayName: a.displayName || (a.email || '').split('@')[0],
      }));

      const secrets = (
        secretsRes.status === 'fulfilled' ? secretsRes.value.data?.secrets || [] : []
      ).map((s) => ({
        name: s.name,
        shortName: (s.name || '').split('/').pop(),
      }));

      const vpcs = (
        vpcRes.status === 'fulfilled' ? vpcRes.value.data?.items || [] : []
      ).map((v) => ({
        name: v.name,
        region: v.region || 'global',
      }));

      const rawServices =
        svcRes.status === 'fulfilled' ? svcRes.value.data?.services || [] : [];
      const enabledApis = rawServices
        .map((s) => (s.config?.name || s.name || '').split('/').pop())
        .filter(Boolean);

      extra = {
        ts: Date.now(),
        sqlInstances,
        spannerInstances,
        datasets,
        bqConnections,
        serviceAccounts,
        secrets,
        vpcs,
        enabledApis,
      };
      wave5OltpDbProbeCache.set(projectId, extra);
    }

    const sqlInstances = extra?.sqlInstances || [];
    const spannerInstances = extra?.spannerInstances || [];
    const datasets = extra?.datasets || [];
    const bqConnections = extra?.bqConnections || [];
    const serviceAccounts = extra?.serviceAccounts || [];
    const secrets = extra?.secrets || [];
    const vpcs = extra?.vpcs || [];
    const enabledApis = extra?.enabledApis || [];

    const DB_API_PATTERNS = [
      'sqladmin.googleapis.com',
      'sql-component.googleapis.com',
      'alloydb.googleapis.com',
      'spanner.googleapis.com',
      'firestore.googleapis.com',
      'datastore.googleapis.com',
      'redis.googleapis.com',
      'bigtableadmin.googleapis.com',
      'bigqueryconnection.googleapis.com',
    ];
    const dbApis = enabledApis.filter((api) =>
      DB_API_PATTERNS.some((pat) => api.toLowerCase().includes(pat.replace('.googleapis.com', '')))
    );

    const totalOltpEngines = sqlInstances.length + spannerInstances.length;
    const totalReplicas = sqlInstances.reduce(
      (acc, inst) => acc + (inst.replicaNames?.length || 0),
      0
    );
    const haInstancesCount =
      sqlInstances.filter((i) => i.availabilityType === 'REGIONAL').length +
      spannerInstances.length;

    const primarySqlName = sqlInstances[0]?.name || `${projectId}-pg16-primary`;
    const primaryRegion = sqlInstances[0]?.region || 'us-central1';
    const primaryVpc = vpcs[0]?.name || 'default';
    const primarySa =
      serviceAccounts[0]?.email || `db-app-sa@${projectId}.iam.gserviceaccount.com`;
    const primaryDataset = datasets[0]?.name || 'oltp_federated_analytics';

    // --- Stage 1 Mermaid: Strictly requires >= 1 live OLTP Engine (Cloud SQL or Spanner) ---
    let stage1MermaidDsl = null;
    if (totalOltpEngines > 0) {
      const s1Lines = [`flowchart LR`];
      const s1Edges = [];
      if (vpcs.length > 0) {
        s1Lines.push(`  subgraph VPC_NET["Private VPC Network (${vpcs.length} Active)"]`);
        vpcs.slice(0, 2).forEach((v, idx) => {
          s1Lines.push(`    VPC${idx}["VPC: ${v.name}"]`);
        });
        s1Lines.push(`  end`);
      }
      if (sqlInstances.length > 0) {
        s1Lines.push(`  subgraph CLOUD_SQL["Cloud SQL Instances (${sqlInstances.length} Active)"]`);
        sqlInstances.slice(0, 3).forEach((inst, idx) => {
          s1Lines.push(
            `    SQL${idx}["Cloud SQL: ${inst.name} (${inst.databaseVersion} · ${inst.availabilityType})"]`
          );
          if (vpcs.length > 0) {
            s1Edges.push(`  VPC0 -->|"Private Service Access"| SQL${idx}`);
          }
        });
        s1Lines.push(`  end`);
      }
      if (spannerInstances.length > 0) {
        s1Lines.push(`  subgraph SPANNER["Cloud Spanner (${spannerInstances.length} Active)"]`);
        spannerInstances.slice(0, 3).forEach((sp, idx) => {
          s1Lines.push(
            `    SPN${idx}["Spanner: ${sp.name} (${sp.processingUnits} PU · TrueTime)"]`
          );
          if (vpcs.length > 0) {
            s1Edges.push(`  VPC0 -->|"gRPC Channels"| SPN${idx}`);
          }
        });
        s1Lines.push(`  end`);
      }
      if (s1Edges.length > 0) {
        stage1MermaidDsl = [...s1Lines, ...s1Edges].join('\n');
      }
    }

    // --- Stage 2 Mermaid: IAM DB Auth Proxy, Private VPC & Secret Vault ---
    let stage2MermaidDsl = null;
    if (serviceAccounts.length > 0 && (vpcs.length > 0 || secrets.length > 0)) {
      const s2Lines = [`flowchart LR`];
      const s2Edges = [];
      s2Lines.push(`  subgraph IAM_SA["Workload Service Accounts (${serviceAccounts.length} Active)"]`);
      serviceAccounts.slice(0, 3).forEach((sa, idx) => {
        s2Lines.push(`    SA${idx}["SA: ${sa.shortName}"]`);
      });
      s2Lines.push(`  end`);
      if (vpcs.length > 0) {
        s2Lines.push(`  subgraph PRIV_NET["Private VPC Peering (${vpcs.length} Active)"]`);
        vpcs.slice(0, 2).forEach((v, idx) => {
          s2Lines.push(`    VPC${idx}["VPC: ${v.name}"]`);
        });
        s2Lines.push(`  end`);
        serviceAccounts.slice(0, 2).forEach((_, idx) => {
          s2Edges.push(`  SA${idx} -->|"IAM Auth Proxy (mTLS 1.3)"| VPC0`);
        });
      }
      if (secrets.length > 0) {
        s2Lines.push(`  subgraph SEC_VAULT["Secret Manager (${secrets.length} Active)"]`);
        secrets.slice(0, 3).forEach((sec, idx) => {
          s2Lines.push(`    SEC${idx}["Secret: ${sec.shortName}"]`);
        });
        s2Lines.push(`  end`);
        secrets.slice(0, 3).forEach((_, idx) => {
          s2Edges.push(`  SA0 -->|"secretAccessor"| SEC${idx}`);
        });
      }
      if (s2Edges.length > 0) {
        stage2MermaidDsl = [...s2Lines, ...s2Edges].join('\n');
      }
    }

    // --- Stage 3 Mermaid: Strictly requires >= 1 Cloud SQL instance AND >= 1 Read Replica ---
    let stage3MermaidDsl = null;
    if (sqlInstances.length > 0 && totalReplicas > 0) {
      const s3Lines = [`flowchart LR`];
      const s3Edges = [];
      s3Lines.push(`  subgraph PRIMARY_DB["Primary OLTP Writers (${sqlInstances.length})"]`);
      sqlInstances.slice(0, 3).forEach((inst, idx) => {
        s3Lines.push(`    PRI${idx}["Primary: ${inst.name} (${inst.region})"]`);
      });
      s3Lines.push(`  end`);
      s3Lines.push(`  subgraph REPLICAS["Read Replicas (${totalReplicas})"]`);
      let repCounter = 0;
      sqlInstances.slice(0, 3).forEach((inst, pIdx) => {
        (inst.replicaNames || []).slice(0, 3).forEach((repName) => {
          s3Lines.push(`    REP${repCounter}["Replica: ${repName}"]`);
          s3Edges.push(`  PRI${pIdx} -->|"WAL Streaming"| REP${repCounter}`);
          repCounter += 1;
        });
      });
      s3Lines.push(`  end`);
      if (s3Edges.length > 0) {
        stage3MermaidDsl = [...s3Lines, ...s3Edges].join('\n');
      }
    }

    // --- Stage 4 Mermaid: Zero-ETL Federation to BigQuery (Strictly requires datasets AND OLTP/Connection) ---
    let stage4MermaidDsl = null;
    if (datasets.length > 0 && (totalOltpEngines > 0 || bqConnections.length > 0)) {
      const s4Lines = [`flowchart LR`];
      const s4Edges = [];
      if (sqlInstances.length > 0) {
        s4Lines.push(`  subgraph SQL_OLTP["Cloud SQL (${sqlInstances.length})"]`);
        sqlInstances.slice(0, 2).forEach((inst, idx) => {
          s4Lines.push(`    SQL${idx}["Cloud SQL: ${inst.name}"]`);
        });
        s4Lines.push(`  end`);
      }
      if (spannerInstances.length > 0) {
        s4Lines.push(`  subgraph SPN_OLTP["Cloud Spanner (${spannerInstances.length})"]`);
        spannerInstances.slice(0, 2).forEach((sp, idx) => {
          s4Lines.push(`    SPN${idx}["Spanner: ${sp.name}"]`);
        });
        s4Lines.push(`  end`);
      }
      if (bqConnections.length > 0) {
        s4Lines.push(`  subgraph BQ_CONN["BigQuery Connections (${bqConnections.length})"]`);
        bqConnections.slice(0, 2).forEach((c, idx) => {
          s4Lines.push(`    CONN${idx}["Connection: ${c.name}"]`);
        });
        s4Lines.push(`  end`);
      }
      s4Lines.push(`  subgraph BQ_WAREHOUSE["BigQuery Datasets (${datasets.length} Active)"]`);
      datasets.slice(0, 3).forEach((ds, idx) => {
        s4Lines.push(`    DS${idx}["Dataset: ${ds.name} (${ds.location})"]`);
      });
      s4Lines.push(`  end`);
      sqlInstances.slice(0, 2).forEach((_, idx) => {
        s4Edges.push(`  SQL${idx} -->|"EXTERNAL_QUERY()"| DS0`);
      });
      spannerInstances.slice(0, 2).forEach((_, idx) => {
        s4Edges.push(`  SPN${idx} -->|"Zero-ETL Federation"| DS0`);
      });
      bqConnections.slice(0, 2).forEach((_, idx) => {
        s4Edges.push(`  CONN${idx} -->|"Federated Pushdown"| DS0`);
      });
      if (s4Edges.length > 0) {
        stage4MermaidDsl = [...s4Lines, ...s4Edges].join('\n');
      }
    }

    // --- Stage 5 Mermaid: 35d PITR & HA Continuity (Strictly requires >= 1 live OLTP Engine) ---
    let stage5MermaidDsl = null;
    if (totalOltpEngines > 0) {
      const s5Lines = [`flowchart LR`];
      const s5Edges = [];
      s5Lines.push(`  subgraph LIVE_DB["Operational Databases (${totalOltpEngines} Active)"]`);
      sqlInstances.slice(0, 2).forEach((inst, idx) => {
        s5Lines.push(`    DB_SQL${idx}["Cloud SQL: ${inst.name} (${inst.availabilityType})"]`);
      });
      spannerInstances.slice(0, 2).forEach((sp, idx) => {
        s5Lines.push(`    DB_SPN${idx}["Spanner: ${sp.name} (${sp.processingUnits} PU)"]`);
      });
      s5Lines.push(`  end`);
      s5Lines.push(`  subgraph CONTINUITY["35-Day PITR & Continuity Vault"]`);
      s5Lines.push(`    PITR["35-Day WAL / TrueTime PITR Clone"]`);
      s5Lines.push(`    VAULT["30-Day Cloud Recycle Bin"]`);
      s5Lines.push(`  end`);
      sqlInstances.slice(0, 2).forEach((_, idx) => {
        s5Edges.push(`  DB_SQL${idx} -->|"Continuous WAL Log"| PITR`);
        s5Edges.push(`  DB_SQL${idx} -->|"Pre-Delete Snapshot"| VAULT`);
      });
      spannerInstances.slice(0, 2).forEach((_, idx) => {
        s5Edges.push(`  DB_SPN${idx} -->|"TrueTime Version Retention"| PITR`);
      });
      if (s5Edges.length > 0) {
        stage5MermaidDsl = [...s5Lines, ...s5Edges].join('\n');
      }
    }

    const externalQuerySql = `-- CloudPulse 2026 Wave 5: Zero-ETL Federated EXTERNAL_QUERY() Bridge (${projectId})\n-- Queries live operational Cloud SQL (${primarySqlName}) directly from BigQuery without ETL pipelines:\nSELECT\n  oltp.now_utc AS cloud_sql_timestamp,\n  oltp.pg_version AS engine_version,\n  "${projectId}" AS gcp_project_id,\n  "${primaryDataset}" AS target_bigquery_dataset\nFROM EXTERNAL_QUERY(\n  "${projectId}.${primaryRegion}.cloudsql-oltp-conn",\n  "SELECT NOW() AS now_utc, version() AS pg_version;"\n) AS oltp;`;

    const oltpHaPitrTf = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 5 — Operational OLTP Database & HTAP Continuity Terraform`,
      `# Target Project : ${projectId}`,
      `# Primary Engine : ${primarySqlName} (${primaryRegion})`,
      `# Private VPC    : ${primaryVpc}`,
      `# Service Account: ${primarySa}`,
      `# ==============================================================================`,
      `terraform {`,
      `  required_version = ">= 1.5.0"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "~> 6.0"`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `# 1. Regional High-Availability Cloud SQL PostgreSQL 16 with 35-Day PITR & IAM Auth`,
      `resource "google_sql_database_instance" "primary_oltp_pg16" {`,
      `  project             = "${projectId}"`,
      `  name                = "${primarySqlName}"`,
      `  region              = "${primaryRegion}"`,
      `  database_version    = "POSTGRES_16"`,
      `  deletion_protection = true`,
      ``,
      `  settings {`,
      `    tier              = "db-custom-2-7680"`,
      `    availability_type = "REGIONAL" # Multi-Zone Synchronous HA Failover`,
      `    edition           = "ENTERPRISE_PLUS"`,
      ``,
      `    backup_configuration {`,
      `      enabled                        = true`,
      `      point_in_time_recovery_enabled = true`,
      `      transaction_log_retention_days = 7`,
      `      backup_retention_settings {`,
      `        retained_backups = 35`,
      `        retention_unit   = "COUNT"`,
      `      }`,
      `    }`,
      ``,
      `    ip_configuration {`,
      `      ipv4_enabled    = false`,
      `      private_network = "projects/${projectId}/global/networks/${primaryVpc}"`,
      `      ssl_mode        = "ENCRYPTED_ONLY"`,
      `    }`,
      ``,
      `    database_flags {`,
      `      name  = "cloudsql.iam_authentication"`,
      `      value = "on"`,
      `    }`,
      ``,
      `    insights_config {`,
      `      query_insights_enabled  = true`,
      `      record_application_tags = true`,
      `      record_client_address   = true`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `# 2. Zero-Password IAM Database User Binding (${primarySa})`,
      `resource "google_sql_user" "iam_workload_user" {`,
      `  project  = "${projectId}"`,
      `  instance = google_sql_database_instance.primary_oltp_pg16.name`,
      `  name     = "${primarySa.replace(/\.gserviceaccount\.com$/, '')}"`,
      `  type     = "CLOUD_IAM_SERVICE_ACCOUNT"`,
      `}`,
      ``,
      `# 3. BigQuery Federated Connection for Zero-ETL EXTERNAL_QUERY()`,
      `resource "google_bigquery_connection" "cloudsql_zero_etl" {`,
      `  project       = "${projectId}"`,
      `  connection_id = "cloudsql-oltp-conn"`,
      `  location      = "${primaryRegion}"`,
      `  friendly_name = "CloudPulse Zero-ETL Cloud SQL Bridge"`,
      `  cloud_sql {`,
      `    instance_id = google_sql_database_instance.primary_oltp_pg16.connection_name`,
      `    database    = "postgres"`,
      `    type        = "POSTGRES"`,
      `  }`,
      `}`,
    ].join('\n');

    const pitrCloneFailoverSh = [
      `#!/usr/bin/env bash`,
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 5 — 35-Day PITR Millisecond Clone & HA Failover Runbook`,
      `# Project: ${projectId} | Target Instance: ${primarySqlName}`,
      `# ==============================================================================`,
      `set -euo pipefail`,
      `PROJECT_ID="${projectId}"`,
      `SOURCE_INSTANCE="${primarySqlName}"`,
      `CLONE_INSTANCE="${primarySqlName}-pitr-$(date +%H%M%S)"`,
      `PITR_TIMESTAMP="$(date -u -d '10 minutes ago' '+%Y-%m-%dT%H:%M:%SZ')"`,
      ``,
      `echo "[1/3] Verifying continuous WAL Point-In-Time Recovery window on \${SOURCE_INSTANCE}..."`,
      `gcloud sql instances describe "\${SOURCE_INSTANCE}" \\`,
      `  --project="\${PROJECT_ID}" \\`,
      `  --format="yaml(state,settings.availabilityType,settings.backupConfiguration)"`,
      ``,
      `echo "[2/3] Creating non-destructive PITR forensic clone at \${PITR_TIMESTAMP}..."`,
      `gcloud sql instances clone "\${SOURCE_INSTANCE}" "\${CLONE_INSTANCE}" \\`,
      `  --point-in-time="\${PITR_TIMESTAMP}" \\`,
      `  --project="\${PROJECT_ID}"`,
      ``,
      `echo "[3/3] Optional Regional HA Standby Failover Drill command:"`,
      `echo "gcloud sql instances failover \${SOURCE_INSTANCE} --project=\${PROJECT_ID}"`,
    ].join('\n');

    const stages = [
      {
        id: 'STAGE_1_OLTP_ENGINES',
        stepNumber: 1,
        title: '1. Cloud SQL, AlloyDB & Spanner Engines',
        shortTitle: 'Cloud SQL & Spanner',
        targetTab: 'CLOUD_SQL_STUDIO',
        secondaryTab: 'WAVE10_FRONTIER',
        secondaryLabel: 'Spanner & Frontier DB Studio',
        status: totalOltpEngines > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${sqlInstances.length} Cloud SQL · ${spannerInstances.length} Spanner`,
        summary:
          totalOltpEngines > 0
            ? `Discovered ${sqlInstances.length} Cloud SQL instance(s) and ${spannerInstances.length} Cloud Spanner instance(s) in ${projectId} across ${dbApis.length} enabled database service API(s).`
            : `0 Cloud SQL instances and 0 Spanner instances running in "${projectId}" ($0.00/hr compute idle; ${dbApis.length} database API(s) enabled: ${dbApis.slice(0, 3).join(', ') || 'none'}). Provision a Cloud SQL instance or inspect Spanner 100 PU Autopilot below.`,
        cliCmd: `gcloud sql instances list --project=${projectId}`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          ...sqlInstances.slice(0, 3).map((inst) => ({
            kind: `Cloud SQL (${inst.databaseVersion})`,
            name: inst.name,
            meta: `${inst.region} · ${inst.state} · ${inst.availabilityType}`,
            targetTab: 'CLOUD_SQL_STUDIO',
          })),
          ...spannerInstances.slice(0, 3).map((sp) => ({
            kind: 'Cloud Spanner',
            name: sp.name,
            meta: `${sp.processingUnits} PU · ${sp.config} · ${sp.state}`,
            targetTab: 'WAVE10_FRONTIER',
          })),
          ...(sqlInstances.length === 0
            ? [
                {
                  kind: '0 Cloud SQL Instances ($0 Idle)',
                  name: '+ Provision Cloud SQL PostgreSQL 16 / MySQL 8',
                  meta: 'Private IP · IAM DB Auth · 35-Day PITR Ready',
                  targetTab: 'CLOUD_SQL_STUDIO',
                  provisionType: 'CLOUD_SQL',
                },
              ]
            : []),
          ...(spannerInstances.length === 0
            ? [
                {
                  kind: '0 Spanner Instances ($0 Idle)',
                  name: 'Open Spanner Granular 100 PU & Graph Studio',
                  meta: '99.999% Multi-Region TrueTime & Spanner Graph',
                  targetTab: 'WAVE10_FRONTIER',
                },
              ]
            : []),
        ],
      },
      {
        id: 'STAGE_2_IAM_AUTH_PRIVATE_VPC',
        stepNumber: 2,
        title: '2. IAM DB Auth Proxy, Private VPC & Secrets',
        shortTitle: 'IAM Proxy & Private VPC',
        targetTab: 'SOVEREIGN_STUDIO',
        targetSubTab: 'SECRETS_KMS_WAF',
        secondaryTab: 'VPC_NETWORKS',
        secondaryLabel: 'VPC Private Service Access',
        status: serviceAccounts.length > 0 && vpcs.length > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${serviceAccounts.length} SAs · ${vpcs.length} VPC · ${secrets.length} Secrets`,
        summary: `Zero-password database security combining ${serviceAccounts.length} IAM Service Account(s) (CLOUD_IAM_SERVICE_ACCOUNT mTLS 1.3 Auth Proxy), ${vpcs.length} Private VPC network(s) (${vpcs.map((v) => v.name).join(', ') || 'none'}), and ${secrets.length} Secret Manager vault item(s).`,
        cliCmd: `gcloud secrets list --project=${projectId}`,
        mermaidDsl: stage2MermaidDsl,
        stageItems: [
          ...serviceAccounts.slice(0, 2).map((sa) => ({
            kind: 'IAM DB Principal',
            name: sa.shortName,
            meta: `${sa.email} · roles/cloudsql.instanceUser`,
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'IAM_SURGEON',
          })),
          ...vpcs.slice(0, 2).map((v) => ({
            kind: 'Private Service Access VPC',
            name: v.name,
            meta: `${v.region} · Zero Public IP Exposure`,
            targetTab: 'VPC_NETWORKS',
          })),
          {
            kind: 'Secret Manager Vault',
            name: `${secrets.length} Secret(s) in ${projectId}`,
            meta:
              secrets
                .slice(0, 2)
                .map((s) => s.shortName)
                .join(', ') || 'Store DB TLS certs & rotation keys',
            targetTab: 'SOVEREIGN_STUDIO',
            subTab: 'SECRETS_KMS_WAF',
          },
        ],
      },
      {
        id: 'STAGE_3_REPLICA_QUERY_INSIGHTS',
        stepNumber: 3,
        title: '3. Read Replicas, Query Insights & Pooling',
        shortTitle: 'Replicas & Query Insights',
        targetTab: 'CLOUD_SQL_STUDIO',
        secondaryTab: 'LOGS_SHELL',
        secondaryLabel: 'Inspect Slow Query Logs',
        status: 'OPTIMAL',
        metricBadge: `${totalReplicas} Replicas · Query Insights`,
        summary:
          sqlInstances.length > 0
            ? `${totalReplicas} read replica(s) attached across ${sqlInstances.length} Cloud SQL instance(s) with pg_stat_statements / Query Insights lock-tree and index advisor ready.`
            : `No active Cloud SQL read replicas in ${projectId}. Inspect the Lock-Tree Visualizer, Concurrent Index Advisor, and PgBouncer connection pooling calculator in Cloud SQL Studio.`,
        cliCmd: `gcloud logging read 'resource.type="cloudsql_database"' --project=${projectId} --limit=15`,
        mermaidDsl: stage3MermaidDsl,
        stageItems: [
          {
            kind: 'Query Insights & Lock-Tree',
            name: 'Open pg_stat_statements & PID Lock-Tree',
            meta: 'Detect blocking transactions & missing indexes',
            targetTab: 'CLOUD_SQL_STUDIO',
          },
          {
            kind: 'Spanner Hot-Key Inspector',
            name: 'Key Visualizer & Zero-Downtime Schema DDL',
            meta: 'Detect monotonic key hotspots in Spanner Studio',
            targetTab: 'WAVE10_FRONTIER',
          },
          {
            kind: 'Database Audit & Slow Logs',
            name: 'Stream cloudsql_database Logs in Chrono-Shell',
            meta: 'Correlate p99 query latency spikes with deploys',
            targetTab: 'LOGS_SHELL',
          },
        ],
      },
      {
        id: 'STAGE_4_ZERO_ETL_FEDERATION',
        stepNumber: 4,
        title: '4. Zero-ETL Federation to BigQuery (EXTERNAL_QUERY)',
        shortTitle: 'Zero-ETL EXTERNAL_QUERY',
        targetTab: 'BIGQUERY_STUDIO',
        secondaryTab: 'BIGLAKE_STUDIO',
        secondaryLabel: 'BigLake Federation Studio',
        status: datasets.length > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${bqConnections.length} Connections · ${datasets.length} BQ Datasets`,
        summary: `Zero-ETL HTAP bridge joining live operational rows in Cloud SQL / Spanner directly with ${datasets.length} BigQuery dataset(s) (${datasets.map((d) => d.name).join(', ') || 'none'}) via EXTERNAL_QUERY().`,
        cliCmd: `gcloud alpha bq connections list --project=${projectId} --location=us`,
        mermaidDsl: stage4MermaidDsl,
        sampleSql: externalQuerySql,
        stageItems: [
          {
            kind: 'Zero-ETL SQL Handoff',
            name: 'Load EXTERNAL_QUERY() SQL in BigQuery Studio',
            meta: `Federated pushdown query against ${primarySqlName}`,
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: externalQuerySql,
          },
          ...datasets.slice(0, 2).map((ds) => ({
            kind: 'Target BigQuery Dataset',
            name: `${projectId}:${ds.name}`,
            meta: `${ds.location} · Ready for federated join`,
            targetTab: 'BIGQUERY_STUDIO',
          })),
          ...bqConnections.slice(0, 2).map((c) => ({
            kind: 'BigQuery Connection',
            name: c.name,
            meta: c.friendlyName,
            targetTab: 'BIGLAKE_STUDIO',
          })),
        ],
      },
      {
        id: 'STAGE_5_PITR_CLONE_HA_VAULT',
        stepNumber: 5,
        title: '5. 35-Day PITR Clone, HA Failover & Backup Vault',
        shortTitle: '35d PITR & HA Vault',
        targetTab: 'CLOUD_SQL_STUDIO',
        secondaryTab: 'RECYCLE_BIN',
        secondaryLabel: '30-Day Cloud Recycle Bin',
        status: 'OPTIMAL',
        metricBadge: `35d PITR · ${haInstancesCount} Regional HA · 30d Vault`,
        summary: `Continuous 35-day WAL Point-In-Time Recovery (PITR) millisecond cloning, Regional synchronous HA failover (${haInstancesCount} HA engine(s)), and 30-day Cloud Recycle Bin protection prior to any database teardown.`,
        cliCmd: `gcloud sql backups list --instance=${primarySqlName} --project=${projectId}`,
        mermaidDsl: stage5MermaidDsl,
        stageItems: [
          {
            kind: '35-Day PITR Time-Machine',
            name: `Clone ${primarySqlName} to Any Millisecond`,
            meta: 'Click to open 35d WAL replay clone runbook (pitr_clone_and_failover.sh)',
            targetTab: 'CLOUD_SQL_STUDIO',
            openArtifactTab: 'PITR_SH',
          },
          {
            kind: 'Regional HA & Zero-ETL Terraform',
            name: 'oltp_database_ha_pitr.tf (Cloud SQL + IAM + BQ)',
            meta: 'Click to inspect Regional HA & IAM DB Auth HCL',
            targetTab: 'CLOUD_SQL_STUDIO',
            openArtifactTab: 'TERRAFORM',
          },
          {
            kind: '30-Day Database Recycle Bin',
            name: 'Pre-Delete Snapshot & Soft-Delete Vault',
            meta: 'Recover deleted SQL instances & exports',
            targetTab: 'RECYCLE_BIN',
          },
          {
            kind: 'SRE Failover & Blackout Drill',
            name: 'Simulate Regional Standby Promotion',
            meta: 'RTO < 60s Regional HA / 0s Spanner TrueTime',
            targetTab: 'SRE_WAR_ROOM',
          },
        ],
      },
    ];

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        sqlInstances: sqlInstances.length,
        spannerInstances: spannerInstances.length,
        totalOltpEngines,
        totalReplicas,
        haInstancesCount,
        datasets: datasets.length,
        bqConnections: bqConnections.length,
        serviceAccounts: serviceAccounts.length,
        secrets: secrets.length,
        vpcs: vpcs.length,
        dbApis: dbApis.length,
      },
      stages,
      artifacts: {
        oltpHaPitrTf,
        externalQuerySql,
        pitrCloneFailoverSh,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Wave 5 Operational OLTP Database & HTAP Continuity blueprint.',
    });
  }
});

// ============================================================================
// WAVE 6: 6-STAGE FINOPS, QUOTA GUARD & STARTUP 10X COST-KILL PIPELINE GLUE
// Purpose-built for FinOps & Credit Guardian (FINOPS) and Startup 10X Scale
// & Credit Radar (STARTUP_10X).
// Connects: (1) Billing Account, Credits & Startup 10X Tier -> (2) Always-Free
// Tier & Idle Zombie Reaper -> (3) BigQuery Billing Export & FOCUS SQL ->
// (4) Paid API & GPU Quota Guardrails -> (5) Pub/Sub Budget Alert & Autonomous
// Cost-Kill -> (6) 98% Carbon-Free GreenOps & 3-Cloud Arbitrage.
// ============================================================================
const wave6FinOpsCostKillProbeCache = new Map();

app.get('/api/project/:projectId/finops-cost-kill-pipeline/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    const cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;

    const baseResources = Array.isArray(cachedOverview?.resources)
      ? [...cachedOverview.resources]
      : [];

    let extra = wave6FinOpsCostKillProbeCache.get(projectId);
    if ((!extra || Date.now() - extra.ts > 25000) && headers) {
      const [
        billingRes,
        bucketsRes,
        datasetsRes,
        pubsubRes,
        vmsRes,
        runRes,
        svcRes,
        disksRes,
        addrsRes,
      ] = await Promise.allSettled([
        axios.get(
          `https://cloudbilling.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/billingInfo`,
          { headers, timeout: 4000 }
        ),
        baseResources.some((r) => r.type === 'Cloud Storage Bucket')
          ? Promise.resolve({
              data: {
                items: baseResources
                  .filter((r) => r.type === 'Cloud Storage Bucket')
                  .map((b) => ({
                    name: b.name,
                    location: b.region || 'US',
                    storageClass: b.storageClass || 'STANDARD',
                  })),
              },
            })
          : axios.get(
              `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}`,
              { headers, timeout: 4000 }
            ),
        axios.get(
          `https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(projectId)}/datasets`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/topics?pageSize=30`,
          { headers, timeout: 4000 }
        ),
        baseResources.some((r) => r.type === 'Compute Engine VM')
          ? Promise.resolve({
              data: {
                fromOverview: baseResources.filter((r) => r.type === 'Compute Engine VM'),
              },
            })
          : axios.get(
              `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/instances?maxResults=40`,
              { headers, timeout: 4500 }
            ),
        baseResources.some((r) => r.type === 'Cloud Run Service')
          ? Promise.resolve({
              data: {
                fromOverview: baseResources.filter((r) => r.type === 'Cloud Run Service'),
              },
            })
          : axios.get(
              `https://run.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/-/services`,
              { headers, timeout: 4000 }
            ),
        Array.isArray(cachedOverview?.enabledApis) && cachedOverview.enabledApis.length > 0
          ? Promise.resolve({
              data: {
                services: cachedOverview.enabledApis.map((s) => ({
                  name: s.name || s.serviceName,
                })),
              },
            })
          : baseResources.some((r) => r.type === 'Enabled GCP Service API')
          ? Promise.resolve({
              data: {
                services: baseResources
                  .filter((r) => r.type === 'Enabled GCP Service API')
                  .map((s) => ({
                    name: s.details?.serviceName || s.storageClass || s.name,
                  })),
              },
            })
          : axios.get(
              `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=150`,
              { headers, timeout: 4500 }
            ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/disks?maxResults=60`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/addresses?maxResults=60`,
          { headers, timeout: 4000 }
        ),
      ]);

      const billingInfo =
        billingRes.status === 'fulfilled' ? billingRes.value.data || {} : {};
      const billingEnabled = Boolean(billingInfo.billingEnabled);
      const billingAccountId = (billingInfo.billingAccountName || '').split('/').pop() || '';

      const buckets = (
        bucketsRes.status === 'fulfilled' ? bucketsRes.value.data?.items || [] : []
      ).map((b) => ({
        name: b.name,
        location: b.location || 'US',
        storageClass: b.storageClass || 'STANDARD',
      }));

      const datasets = (
        datasetsRes.status === 'fulfilled' ? datasetsRes.value.data?.datasets || [] : []
      ).map((d) => ({
        name: d.datasetReference?.datasetId || d.id || 'dataset',
        location: d.location || 'US',
      }));

      const SYSTEM_PUBSUB_PREFIXES = [
        'container-analysis-',
        'eventarc-',
        'gcf-',
        'cloud-builds',
        'firebase-',
      ];
      const pubsubTopics = (
        pubsubRes.status === 'fulfilled' ? pubsubRes.value.data?.topics || [] : []
      )
        .map((t) => ({
          name: (t.name || '').split('/').pop(),
          fullName: t.name,
        }))
        .filter(
          (t) =>
            t.name &&
            !SYSTEM_PUBSUB_PREFIXES.some((prefix) =>
              t.name.toLowerCase().startsWith(prefix)
            )
        );

      let vms = [];
      if (vmsRes.status === 'fulfilled') {
        if (Array.isArray(vmsRes.value.data?.fromOverview)) {
          vms = vmsRes.value.data.fromOverview.map((v) => {
            const rawStatus =
              v.details?.status ||
              (v.status === 'HEALTHY' ? 'RUNNING' : v.status) ||
              'RUNNING';
            return {
              name: v.name,
              zone: v.zone || v.details?.zone || v.region || 'us-central1-a',
              status: rawStatus,
              machineType: v.machineType || v.details?.machineType || 'e2-micro',
            };
          });
        } else {
          const itemsObj = vmsRes.value.data?.items || {};
          Object.values(itemsObj).forEach((z) => {
            if (Array.isArray(z?.instances)) {
              z.instances.forEach((inst) => {
                vms.push({
                  name: inst.name,
                  zone: (inst.zone || '').split('/').pop() || 'us-central1-a',
                  status: inst.status === 'HEALTHY' ? 'RUNNING' : inst.status || 'RUNNING',
                  machineType: (inst.machineType || '').split('/').pop() || 'e2-micro',
                });
              });
            }
          });
        }
      }

      let cloudRunSvcs = [];
      if (runRes.status === 'fulfilled') {
        if (Array.isArray(runRes.value.data?.fromOverview)) {
          cloudRunSvcs = runRes.value.data.fromOverview.map((r) => ({
            name: r.name,
            region: r.region || 'us-central1',
          }));
        } else if (Array.isArray(runRes.value.data?.items)) {
          cloudRunSvcs = runRes.value.data.items.map((item) => ({
            name: item.metadata?.name || 'service',
            region: item.metadata?.labels?.['cloud.googleapis.com/location'] || 'us-central1',
          }));
        }
      }

      const rawServices =
        svcRes.status === 'fulfilled' ? svcRes.value.data?.services || [] : [];
      const enabledApis = rawServices
        .map((s) => (s.config?.name || s.name || '').split('/').pop())
        .filter(Boolean);

      let unattachedDisksCount = 0;
      if (disksRes.status === 'fulfilled') {
        const diskItems = disksRes.value.data?.items || {};
        Object.values(diskItems).forEach((scopeVal) => {
          (scopeVal?.disks || []).forEach((d) => {
            if (d.status !== 'DELETING' && (!d.users || d.users.length === 0)) {
              unattachedDisksCount += 1;
            }
          });
        });
      }

      let unusedStaticIpsCount = 0;
      if (addrsRes.status === 'fulfilled') {
        const addrItems = addrsRes.value.data?.items || {};
        Object.values(addrItems).forEach((scopeVal) => {
          (scopeVal?.addresses || []).forEach((addr) => {
            if (addr.status !== 'DELETING' && addr.status !== 'IN_USE') {
              unusedStaticIpsCount += 1;
            }
          });
        });
      }

      extra = {
        ts: Date.now(),
        billingEnabled,
        billingAccountId,
        buckets,
        datasets,
        pubsubTopics,
        vms,
        cloudRunSvcs,
        enabledApis,
        unattachedDisksCount,
        unusedStaticIpsCount,
      };
      wave6FinOpsCostKillProbeCache.set(projectId, extra);
    }

    const billingEnabled = Boolean(extra?.billingEnabled);
    const billingAccountId = extra?.billingAccountId || '';
    const buckets = extra?.buckets || [];
    const datasets = extra?.datasets || [];
    const pubsubTopics = extra?.pubsubTopics || [];
    const vms = extra?.vms || [];
    const cloudRunSvcs = extra?.cloudRunSvcs || [];
    const enabledApis = extra?.enabledApis || [];
    const unattachedDisksCount = Number(extra?.unattachedDisksCount || 0);
    const unusedStaticIpsCount = Number(extra?.unusedStaticIpsCount || 0);

    const runningVms = vms.filter(
      (v) => v.status === 'RUNNING' || v.status === 'HEALTHY'
    );
    const stoppedVms = vms.filter(
      (v) => v.status !== 'RUNNING' && v.status !== 'HEALTHY'
    );

    const HIGH_BURN_API_PATTERNS = [
      'aiplatform.googleapis.com',
      'compute.googleapis.com',
      'container.googleapis.com',
      'run.googleapis.com',
      'sqladmin.googleapis.com',
      'spanner.googleapis.com',
      'dataflow.googleapis.com',
      'dataproc.googleapis.com',
      'bigquery.googleapis.com',
      'cloudfunctions.googleapis.com',
      'notebooks.googleapis.com',
    ];
    const highBurnApis = enabledApis.filter((api) =>
      HIGH_BURN_API_PATTERNS.includes(api.toLowerCase())
    );

    const totalWorkloads =
      vms.length + cloudRunSvcs.length + buckets.length + datasets.length;
    const primaryDataset = datasets[0]?.name || 'billing_export_finops';
    const primaryTopic = pubsubTopics[0]?.name || `${projectId}-budget-killswitch-alerts`;

    // --- Stage 1 Mermaid: Billing Account -> Project -> Active Resource Categories ---
    let stage1MermaidDsl = null;
    if (billingEnabled || totalWorkloads > 0 || highBurnApis.length > 0) {
      const s1Lines = [`flowchart LR`];
      const s1Edges = [];
      s1Lines.push(`  subgraph BILLING["Cloud Billing & Credit Ledger"]`);
      s1Lines.push(
        `    BA["${
          billingAccountId
            ? `Billing Account: ${billingAccountId}`
            : `Project Billing (${billingEnabled ? 'ACTIVE' : 'UNLINKED'})`
        }"]`
      );
      s1Lines.push(`    PROJ["GCP Project: ${projectId}"]`);
      s1Lines.push(`  end`);
      s1Edges.push(`  BA -->|"Funds & Credits"| PROJ`);

      s1Lines.push(`  subgraph INVENTORY["Live Billable Footprint"]`);
      if (vms.length > 0) {
        s1Lines.push(
          `    INV_VM["Compute Engine: ${vms.length} VM(s) (${runningVms.length} Running)"]`
        );
        s1Edges.push(`  PROJ -->|"GCE SKU"| INV_VM`);
      }
      if (buckets.length > 0) {
        s1Lines.push(`    INV_GCS["Cloud Storage: ${buckets.length} Bucket(s)"]`);
        s1Edges.push(`  PROJ -->|"GCS SKU"| INV_GCS`);
      }
      if (datasets.length > 0) {
        s1Lines.push(`    INV_BQ["BigQuery: ${datasets.length} Dataset(s)"]`);
        s1Edges.push(`  PROJ -->|"BQ SKU"| INV_BQ`);
      }
      if (highBurnApis.length > 0) {
        s1Lines.push(`    INV_API["Paid/Compute APIs: ${highBurnApis.length} Enabled"]`);
        s1Edges.push(`  PROJ -->|"API Meter"| INV_API`);
      }
      s1Lines.push(`  end`);
      if (s1Edges.length > 1) {
        stage1MermaidDsl = [...s1Lines, ...s1Edges].join('\n');
      }
    }

    // --- Stage 2 Mermaid: Always-Free Eligibility & Idle Zombie Reaper ---
    let stage2MermaidDsl = null;
    if (vms.length + buckets.length + cloudRunSvcs.length + datasets.length > 0) {
      const s2Lines = [`flowchart LR`];
      const s2Edges = [];
      s2Lines.push(`  subgraph FREE_TIER["GCP Always-Free & Zombie Guard"]`);
      s2Lines.push(`    GUARD["Always-Free & Right-Sizing Auditor"]`);
      s2Lines.push(`  end`);
      s2Lines.push(`  subgraph LIVE_ASSETS["Audited Resources in ${projectId}"]`);
      vms.slice(0, 3).forEach((vm, idx) => {
        s2Lines.push(`    VM${idx}["VM: ${vm.name} (${vm.machineType} · ${vm.status})"]`);
        s2Edges.push(
          `  GUARD -->|"${
            vm.machineType === 'e2-micro' ? 'Always-Free Eligible' : 'Right-Size / CUD Audit'
          }"| VM${idx}`
        );
      });
      buckets.slice(0, 3).forEach((b, idx) => {
        s2Lines.push(`    BKT${idx}["GCS: gs://${b.name} (${b.location})"]`);
        s2Edges.push(`  GUARD -->|"5 GB US Standard Free Tier"| BKT${idx}`);
      });
      datasets.slice(0, 2).forEach((d, idx) => {
        s2Lines.push(`    DS${idx}["BigQuery: ${d.name}"]`);
        s2Edges.push(`  GUARD -->|"10 GiB + 1 TiB/mo Free"| DS${idx}`);
      });
      s2Lines.push(`  end`);
      if (s2Edges.length > 0) {
        stage2MermaidDsl = [...s2Lines, ...s2Edges].join('\n');
      }
    }

    // --- Stage 3 Mermaid: BigQuery Billing Export (Strictly requires datasets.length > 0) ---
    let stage3MermaidDsl = null;
    if (datasets.length > 0) {
      const s3Lines = [`flowchart LR`];
      const s3Edges = [];
      s3Lines.push(`  subgraph EXPORT_SRC["Cloud Billing SKU Ledger"]`);
      s3Lines.push(`    LEDGER["GCP Hourly Usage & Credit Grants (${projectId})"]`);
      s3Lines.push(`  end`);
      s3Lines.push(`  subgraph BQ_FINOPS["BigQuery Datasets (${datasets.length} Active)"]`);
      datasets.slice(0, 3).forEach((ds, idx) => {
        s3Lines.push(`    DS${idx}["Dataset: ${ds.name} (${ds.location})"]`);
        s3Edges.push(`  LEDGER -->|"Detailed Billing Export"| DS${idx}`);
      });
      s3Lines.push(`  end`);
      if (s3Edges.length > 0) {
        stage3MermaidDsl = [...s3Lines, ...s3Edges].join('\n');
      }
    }

    // --- Stage 4 Mermaid: Paid API & GPU Quota Guardrails ---
    let stage4MermaidDsl = null;
    if (highBurnApis.length > 0) {
      const s4Lines = [`flowchart LR`];
      const s4Edges = [];
      s4Lines.push(`  subgraph QUOTA_GATE["Emergency API & Quota Gate"]`);
      s4Lines.push(`    KILL["Consumer Quota Cap & API Kill-Switch"]`);
      s4Lines.push(`  end`);
      s4Lines.push(`  subgraph HIGH_BURN["Active Billable APIs (${highBurnApis.length} of ${enabledApis.length} Total)"]`);
      highBurnApis.slice(0, 5).forEach((api, idx) => {
        s4Lines.push(`    API${idx}["API: ${api}"]`);
        s4Edges.push(`  KILL -->|"Monitors & Caps"| API${idx}`);
      });
      s4Lines.push(`  end`);
      if (s4Edges.length > 0) {
        stage4MermaidDsl = [...s4Lines, ...s4Edges].join('\n');
      }
    }

    // --- Stage 5 Mermaid: Pub/Sub Budget Alert & Autonomous Cost-Kill (Strictly requires >= 1 live user Pub/Sub topic) ---
    let stage5MermaidDsl = null;
    if (pubsubTopics.length > 0) {
      const s5Lines = [`flowchart LR`];
      const s5Edges = [];
      s5Lines.push(`  subgraph BUDGET["Cloud Billing Thresholds"]`);
      s5Lines.push(`    B50["50% / 80% / 100% Spend Alert"]`);
      s5Lines.push(`  end`);
      s5Lines.push(`  subgraph PUBSUB_BUS["Pub/Sub Alert Bus (${pubsubTopics.length} Active)"]`);
      pubsubTopics.slice(0, 3).forEach((t, idx) => {
        s5Lines.push(`    TOP${idx}["Topic: ${t.name}"]`);
        s5Edges.push(`  B50 -->|"JSON Budget Notification"| TOP${idx}`);
      });
      s5Lines.push(`  end`);
      s5Lines.push(`  subgraph ACTION["Autonomous Cost-Kill Target"]`);
      s5Lines.push(`    STOP["Stop Idle VMs & Cap Paid API Quotas"]`);
      s5Lines.push(`  end`);
      s5Edges.push(`  TOP0 -->|"Triggers Cost-Freeze"| STOP`);
      stage5MermaidDsl = [...s5Lines, ...s5Edges].join('\n');
    }

    const finopsSkuBurnSql = `-- CloudPulse 2026 Wave 6: FinOps SKU & Credit Burn Anomaly SQL (${projectId})\n-- Analyzes gross cost, Startup/Trial credit offsets, and net spend by service:\nSELECT\n  "${projectId}" AS project_id,\n  "${billingAccountId || 'UNLINKED'}" AS billing_account_id,\n  ${enabledApis.length} AS enabled_apis_count,\n  ${highBurnApis.length} AS high_burn_apis_count,\n  ${vms.length} AS total_vms,\n  ${buckets.length} AS total_gcs_buckets,\n  CURRENT_TIMESTAMP() AS audited_at;`;

    const billingBudgetGuardTf = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 6 — FinOps Budget Alert, Pub/Sub & Quota Guard Terraform`,
      `# Target Project  : ${projectId}`,
      `# Billing Account : ${billingAccountId || 'REPLACE_WITH_BILLING_ACCOUNT_ID'}`,
      `# Alert Topic     : ${primaryTopic}`,
      `# ==============================================================================`,
      `terraform {`,
      `  required_version = ">= 1.5.0"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "~> 6.0"`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `# 1. Pub/Sub Topic for Real-Time Programmatic Cloud Billing Budget Notifications`,
      `resource "google_pubsub_topic" "finops_budget_killswitch" {`,
      `  project = "${projectId}"`,
      `  name    = "${primaryTopic}"`,
      `}`,
      ``,
      `# 2. Multi-Threshold Cloud Billing Budget (50%, 80%, 100% Actual & Forecasted)`,
      `resource "google_billing_budget" "project_cost_guardrail" {`,
      `  billing_account = "${billingAccountId || '000000-000000-000000'}"`,
      `  display_name    = "CloudPulse-${projectId}-Zero-Surprise-Budget"`,
      ``,
      `  budget_filter {`,
      `    projects               = ["projects/${projectId}"]`,
      `    credit_types_treatment = "INCLUDE_ALL_CREDITS"`,
      `  }`,
      ``,
      `  amount {`,
      `    specified_amount {`,
      `      currency_code = "USD"`,
      `      units         = "50"`,
      `    }`,
      `  }`,
      ``,
      `  threshold_rules {`,
      `    threshold_percent = 0.5`,
      `    spend_basis       = "CURRENT_SPEND"`,
      `  }`,
      `  threshold_rules {`,
      `    threshold_percent = 0.8`,
      `    spend_basis       = "CURRENT_SPEND"`,
      `  }`,
      `  threshold_rules {`,
      `    threshold_percent = 1.0`,
      `    spend_basis       = "FORECASTED_SPEND"`,
      `  }`,
      ``,
      `  all_updates_rule {`,
      `    pubsub_topic   = google_pubsub_topic.finops_budget_killswitch.id`,
      `    schema_version = "1.0"`,
      `  }`,
      `}`,
    ].join('\n');

    const emergencyCostKillSh = [
      `#!/usr/bin/env bash`,
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 6 — Non-Destructive Emergency Cost-Freeze Runbook`,
      `# Project: ${projectId} | Running VMs: ${runningVms.length} | Paid APIs: ${highBurnApis.length}`,
      `# ==============================================================================`,
      `set -euo pipefail`,
      `PROJECT_ID="${projectId}"`,
      ``,
      `echo "[1/3] Auditing active billing linkage for \${PROJECT_ID}..."`,
      `gcloud billing projects describe "\${PROJECT_ID}"`,
      ``,
      runningVms.length > 0
        ? `echo "[2/3] Stopping running GCE VMs to halt compute billing (preserves boot disks)..."\n` +
          runningVms
            .map(
              (vm) =>
                `gcloud compute instances stop "${vm.name}" --zone="${vm.zone}" --project="\${PROJECT_ID}"`
            )
            .join('\n')
        : `echo "[2/3] 0 running GCE VMs in \${PROJECT_ID} ($0.00/hr VM compute burn)."`,
      ``,
      `echo "[3/3] Listing high-burn enabled APIs (${highBurnApis.slice(0, 4).join(', ') || 'none'})..."`,
      `gcloud services list --enabled --project="\${PROJECT_ID}" --filter="config.name:(${highBurnApis.slice(0, 5).join(' OR ') || 'compute.googleapis.com'})"`,
    ].join('\n');

    const stages = [
      {
        id: 'STAGE_1_BILLING_CREDITS_STARTUP',
        stepNumber: 1,
        title: '1. Billing Account, Credits & Startup 10X Tier',
        shortTitle: 'Billing & Credits',
        targetTab: 'FINOPS',
        scrollToId: 'finops-billing-guardian-section',
        secondaryTab: 'STARTUP_10X',
        secondaryScrollToId: 'startup-10x-runway-section',
        secondaryStartupModule: 'CREDIT_CLIFF_RUNWAY',
        secondaryLabel: 'Startup 10X Credit Radar',
        status: billingEnabled ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: billingEnabled
          ? `Billing Linked · ${billingAccountId.slice(0, 10) || 'Active'}`
          : `Billing Unlinked · $0 Burn`,
        summary: billingEnabled
          ? `Project "${projectId}" is linked to Cloud Billing account (${billingAccountId || 'active'}) with ${vms.length} VM(s), ${buckets.length} GCS bucket(s), ${datasets.length} BigQuery dataset(s), and ${enabledApis.length} enabled API(s).`
          : `Project "${projectId}" currently has billing disabled or unlinked ($0.00/mo risk). Inspect trial/GDE/Startup credits in FinOps Studio or Startup 10X Mentor.`,
        cliCmd: `gcloud billing projects describe ${projectId}`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          {
            kind: 'Cloud Billing Status',
            name: billingEnabled
              ? `Account ${billingAccountId || 'Active'}`
              : 'Billing Unlinked ($0 Spend)',
            meta: billingEnabled
              ? 'Active billing linkage verified via Cloud Billing API'
              : 'Zero surprise billing exposure',
            targetTab: 'FINOPS',
            scrollToId: 'finops-billing-guardian-section',
          },
          {
            kind: 'Startup 10X Credits',
            name: 'Google for Startups $2k -> $100k -> $350k AI Tier',
            meta: 'Audit Startup eligibility & runway multiplier',
            targetTab: 'STARTUP_10X',
            scrollToId: 'startup-10x-runway-section',
            startupModule: 'CREDIT_CLIFF_RUNWAY',
          },
          {
            kind: 'GDE & Trial Credit Ledger',
            name: 'Inspect Multi-Grant Burn & Expiration Runway',
            meta: 'Track GenAI, Trial & Partner credit burn rate',
            targetTab: 'FINOPS',
            scrollToId: 'finops-billing-guardian-section',
          },
        ],
      },
      {
        id: 'STAGE_2_FREE_TIER_ZOMBIE_REAPER',
        stepNumber: 2,
        title: '2. Always-Free Tier & Idle Zombie Reaper',
        shortTitle: 'Free Tier & Zombie Reaper',
        targetTab: 'FINOPS',
        scrollToId: 'finops-zombie-reaper-section',
        triggerEvent: 'cloudpulse:scan-zombies',
        secondaryTab: 'INNOVATION_LAB',
        secondarySubTab: 'FINOPS_SLEEP',
        secondaryLabel: 'Night-Mode Sleep & Burn Radar',
        status:
          unattachedDisksCount + unusedStaticIpsCount + stoppedVms.length > 0
            ? 'ACTION_RECOMMENDED'
            : 'OPTIMAL',
        metricBadge: `${runningVms.length} Running · ${stoppedVms.length} Stopped VMs`,
        summary: `Audits ${vms.length} VM(s) (${runningVms.length} running, ${stoppedVms.length} stopped), ${unattachedDisksCount} unattached disk(s), ${unusedStaticIpsCount} unused Static IP(s), ${buckets.length} GCS bucket(s), and ${cloudRunSvcs.length} Cloud Run service(s) against GCP Always-Free Tier quotas.`,
        cliCmd: `gcloud compute instances list --project=${projectId}`,
        mermaidDsl: stage2MermaidDsl,
        stageItems: [
          ...vms.slice(0, 2).map((vm) => ({
            kind: `GCE VM (${vm.status})`,
            name: vm.name,
            meta: `${vm.machineType} · ${vm.zone}`,
            targetTab: 'VM_SSH',
          })),
          ...buckets.slice(0, 2).map((b) => ({
            kind: 'GCS Bucket Free Tier Check',
            name: `gs://${b.name}`,
            meta: `${b.location} · ${b.storageClass} (5 GB US Standard Free)`,
            targetTab: 'CLOUD_STORAGE',
          })),
          {
            kind: 'Idle Zombie Reaper',
            name: 'Scan Unattached Disks, Static IPs & Idle VMs',
            meta: `${unattachedDisksCount} Orphan Disk(s) · ${unusedStaticIpsCount} Unused IP(s) · ${stoppedVms.length} Stopped VM(s) — Click to scan & reclaim`,
            targetTab: 'FINOPS',
            scrollToId: 'finops-zombie-reaper-section',
            triggerEvent: 'cloudpulse:scan-zombies',
          },
        ],
      },
      {
        id: 'STAGE_3_BQ_BILLING_EXPORT_SQL',
        stepNumber: 3,
        title: '3. BigQuery Billing Export & FOCUS FinOps SQL',
        shortTitle: 'BQ Billing Export SQL',
        targetTab: 'BIGQUERY_STUDIO',
        secondaryTab: 'FINOPS',
        secondaryScrollToId: 'finops-billing-guardian-section',
        secondaryLabel: 'FinOps Credit Ledger',
        status: datasets.length > 0 ? 'OPTIMAL' : 'ACTION_RECOMMENDED',
        metricBadge: `${datasets.length} BQ Datasets · FinOps SQL`,
        summary:
          datasets.length > 0
            ? `${datasets.length} BigQuery dataset(s) (${datasets.map((d) => d.name).join(', ')}) available for Cloud Billing Detailed Export and SKU anomaly SQL analysis.`
            : `0 BigQuery datasets in ${projectId}. Load our synthesized FinOps SKU & Credit Burn SQL in BigQuery Studio or provision an Always-Free dataset for Billing Export.`,
        cliCmd: `bq ls --project_id=${projectId}`,
        mermaidDsl: stage3MermaidDsl,
        sampleSql: finopsSkuBurnSql,
        stageItems: [
          {
            kind: 'FinOps SQL Handoff',
            name: 'Load FinOps SKU & Credit Burn SQL in BigQuery',
            meta: `1-click query for ${projectId} billing & API footprint`,
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: finopsSkuBurnSql,
          },
          ...datasets.slice(0, 2).map((ds) => ({
            kind: 'BigQuery Dataset',
            name: `${projectId}:${ds.name}`,
            meta: `${ds.location} · Billing Export Target`,
            targetTab: 'BIGQUERY_STUDIO',
            sqlPayload: finopsSkuBurnSql,
          })),
        ],
      },
      {
        id: 'STAGE_4_PAID_API_QUOTA_GUARD',
        stepNumber: 4,
        title: '4. Paid API & GPU Quota Guardrails',
        shortTitle: 'API & Quota Guardrails',
        targetTab: 'OVERVIEW',
        scrollToId: 'emergency-api-killswitch-section',
        secondaryTab: 'INNOVATION_LAB',
        secondarySubTab: 'DREAM_BRAIN',
        secondaryLabel: 'Pre-Crime 30-Day Billing & Spend Cap',
        status: 'OPTIMAL',
        metricBadge: `${highBurnApis.length} High-Burn · ${enabledApis.length} Total APIs`,
        summary: `Discovered ${highBurnApis.length} billable compute/AI/database service API(s) (${highBurnApis.slice(0, 4).join(', ') || 'none'}) out of ${enabledApis.length} total enabled APIs in ${projectId}.`,
        cliCmd: `gcloud services list --enabled --project=${projectId}`,
        mermaidDsl: stage4MermaidDsl,
        stageItems: [
          ...highBurnApis.slice(0, 3).map((api) => ({
            kind: 'Billable Service API',
            name: api,
            meta: 'Monitored by Emergency API Kill-Switch',
            targetTab: 'OVERVIEW',
            scrollToId: 'emergency-api-killswitch-section',
          })),
          {
            kind: 'Emergency API Kill-Switch',
            name: `Manage All ${enabledApis.length} Enabled APIs`,
            meta: 'Disable unused paid APIs with 30-day restore safety',
            targetTab: 'OVERVIEW',
            scrollToId: 'emergency-api-killswitch-section',
          },
          {
            kind: 'Startup 10X Quota & 429 Radar',
            name: 'Inspect GPU Quotas & 24h HTTP 429 Throttling',
            meta: 'Open Launch-Day Quota Wall in Startup 10X',
            targetTab: 'STARTUP_10X',
            scrollToId: 'startup-10x-quota-section',
            startupModule: 'QUOTA_WALL_RADAR',
          },
        ],
      },
      {
        id: 'STAGE_5_PUBSUB_BUDGET_COST_KILL',
        stepNumber: 5,
        title: '5. Pub/Sub Budget Alert & Autonomous Cost-Kill',
        shortTitle: 'Budget Alert & Cost-Kill',
        targetTab: 'FINOPS',
        openArtifactTab: 'TERRAFORM',
        secondaryTab: 'FUNCTIONS_STUDIO',
        secondaryLabel: 'Pub/Sub & Functions Studio',
        status: 'OPTIMAL',
        metricBadge: `${pubsubTopics.length} Pub/Sub Topics · 50/80/100% Gate`,
        summary: `Wires Cloud Billing 50% / 80% / 100% spend alerts to Pub/Sub (${pubsubTopics.length} live user topic(s) in ${projectId}) to trigger non-destructive VM stops and quota caps before credit exhaustion.`,
        cliCmd: `gcloud pubsub topics list --project=${projectId}`,
        mermaidDsl: stage5MermaidDsl,
        stageItems: [
          ...pubsubTopics.slice(0, 2).map((t) => ({
            kind: 'Live Pub/Sub Alert Topic',
            name: t.name,
            meta: 'Ready for Cloud Billing JSON budget webhook',
            targetTab: 'FUNCTIONS_STUDIO',
          })),
          {
            kind: 'Budget Threshold Guard (Terraform)',
            name: '50% Actual · 80% Actual · 100% Forecasted',
            meta: 'Click to inspect billing_budget_guard.tf (INCLUDE_ALL_CREDITS)',
            targetTab: 'FINOPS',
            openArtifactTab: 'TERRAFORM',
          },
          {
            kind: 'Emergency Cost-Freeze Runbook',
            name: 'emergency_cost_kill.sh (Stop VMs & Audit APIs)',
            meta: 'Click to open non-destructive cost-freeze CLI runbook',
            targetTab: 'FINOPS',
            openArtifactTab: 'KILL_SH',
          },
        ],
      },
      {
        id: 'STAGE_6_GREENOPS_CLOUD_ARBITRAGE',
        stepNumber: 6,
        title: '6. 98% Carbon-Free GreenOps & 3-Cloud Arbitrage',
        shortTitle: 'GreenOps & 3-Cloud Arbitrage',
        targetTab: 'GLOBAL_MAP',
        secondaryTab: 'AWS_AZURE_PARITY',
        secondaryLabel: 'AWS / Azure Cost Parity',
        status: 'OPTIMAL',
        metricBadge: `98% CFE Regions · CUD Arbitrage`,
        summary: `Compares ${projectId} workload regions for 24/7 Carbon-Free Energy (CFE%) and benchmarks GCP Sustained/Committed Use Discounts + Spot VMs against AWS & Azure equivalents.`,
        cliCmd: `gcloud compute regions list --project=${projectId} --limit=10`,
        mermaidDsl: null,
        stageItems: [
          {
            kind: 'GreenOps Region Picker',
            name: 'Inspect 40 Global Regions & Subsea Carbon Grid',
            meta: 'Shift batch & AI jobs to 95%+ Carbon-Free regions',
            targetTab: 'GLOBAL_MAP',
          },
          {
            kind: 'Cross-Cloud FinOps Arbitrage',
            name: 'Compare GCP vs AWS vs Azure vs Alibaba SKUs',
            meta: 'Per-second billing & automatic Sustained Use Discounts',
            targetTab: 'AWS_AZURE_PARITY',
          },
          {
            kind: 'Startup 10X Architecture Mentor',
            name: 'Scale from $0 MVP to 10M Users Without Burnout',
            meta: 'Open Startup 10X Playbooks & Credit Optimizer',
            targetTab: 'STARTUP_10X',
            scrollToId: 'startup-10x-header-section',
            startupModule: 'ALL',
          },
        ],
      },
    ];

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        billingEnabled,
        billingAccountId,
        vms: vms.length,
        runningVms: runningVms.length,
        stoppedVms: stoppedVms.length,
        unattachedDisks: unattachedDisksCount,
        unusedStaticIps: unusedStaticIpsCount,
        buckets: buckets.length,
        datasets: datasets.length,
        pubsubTopics: pubsubTopics.length,
        cloudRunSvcs: cloudRunSvcs.length,
        enabledApis: enabledApis.length,
        highBurnApis: highBurnApis.length,
      },
      stages,
      artifacts: {
        billingBudgetGuardTf,
        finopsSkuBurnSql,
        emergencyCostKillSh,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Wave 6 FinOps, Quota Guard & Startup 10X Cost-Kill blueprint.',
    });
  }
});

// ============================================================================
// WAVE 6: 6-STAGE GITOPS, CLOUD BUILD, ARTIFACT REGISTRY & CLOUD RUN/GKE RELEASE FACTORY PIPELINE
// ============================================================================
const wave6GitOpsReleaseFactoryProbeCache = new Map();

app.get('/api/project/:projectId/gitops-release-pipeline/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    const cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;

    const baseResources = Array.isArray(cachedOverview?.resources)
      ? [...cachedOverview.resources]
      : [];

    let extra = wave6GitOpsReleaseFactoryProbeCache.get(projectId);
    if ((!extra || Date.now() - extra.ts > 25000) && headers) {
      const arLocations = ['us-central1', 'us', 'europe-west1', 'us-east1'];
      const [
        buildsRes,
        triggersRes,
        arLoc0,
        arLoc1,
        arLoc2,
        arLoc3,
        runRes,
        fnRes,
        eventarcRes,
        pubsubRes,
        gkeRes,
        svcRes,
      ] = await Promise.allSettled([
        axios.get(
          `https://cloudbuild.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/builds?pageSize=20`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://cloudbuild.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/triggers`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://artifactregistry.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/${arLocations[0]}/repositories`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://artifactregistry.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/${arLocations[1]}/repositories`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://artifactregistry.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/${arLocations[2]}/repositories`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://artifactregistry.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/${arLocations[3]}/repositories`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://run.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/-/services`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://cloudfunctions.googleapis.com/v2/projects/${encodeURIComponent(projectId)}/locations/-/functions`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://eventarc.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/-/triggers`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://pubsub.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/topics?pageSize=25`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://container.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/locations/-/clusters`,
          { headers, timeout: 4000 }
        ),
        Array.isArray(cachedOverview?.enabledApis) && cachedOverview.enabledApis.length > 0
          ? Promise.resolve({
              data: {
                services: cachedOverview.enabledApis.map((s) => ({
                  name: s.name || s.serviceName,
                })),
              },
            })
          : baseResources.some((r) => r.type === 'Enabled GCP Service API')
          ? Promise.resolve({
              data: {
                services: baseResources
                  .filter((r) => r.type === 'Enabled GCP Service API')
                  .map((s) => ({
                    name: s.details?.serviceName || s.storageClass || s.name,
                  })),
              },
            })
          : axios.get(
              `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=150`,
              { headers, timeout: 4500 }
            ),
      ]);

      const builds = (
        buildsRes.status === 'fulfilled' ? buildsRes.value.data?.builds || [] : []
      ).map((b) => ({
        id: b.id || 'build',
        shortId: String(b.id || '').slice(0, 8),
        status: b.status || 'SUCCESS',
        createTime: b.createTime || null,
        machineType: b.options?.machineType || 'STANDARD',
        slsaVerified: b.options?.requestedVerifyOption === 'VERIFIED',
        images: b.results?.images?.map((i) => i.name) || b.images || [],
      }));

      const triggers = (
        triggersRes.status === 'fulfilled' ? triggersRes.value.data?.triggers || [] : []
      ).map((t) => ({
        id: t.id || 'trigger',
        name: t.name || 'github-trigger',
        repo:
          t.github?.name ||
          t.repositoryEventConfig?.repository ||
          t.triggerTemplate?.repoName ||
          'GitHub Repo',
      }));

      const rawArRepos = [];
      [arLoc0, arLoc1, arLoc2, arLoc3].forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value?.data?.repositories)) {
          rawArRepos.push(...r.value.data.repositories);
        }
      });

      const arRepos = rawArRepos
        .filter((repo) => !isArtifactDeleting(repo.name))
        .map((repo) => {
          const parts = String(repo.name || '').split('/');
          const shortName = parts[parts.length - 1] || 'repo';
          const location = parts[3] || 'us-central1';
          return {
            fullName: repo.name,
            name: shortName,
            location,
            format: repo.format || 'DOCKER',
            immutableTags: Boolean(repo.dockerConfig?.immutableTags),
          };
        });

      let totalDigestsCount = 0;
      let orphanDigestsCount = 0;
      if (arRepos.length > 0) {
        const imgProbes = await Promise.allSettled(
          arRepos.slice(0, 6).map((repo) =>
            axios.get(
              `https://artifactregistry.googleapis.com/v1/${repo.fullName}/dockerImages?pageSize=25`,
              { headers, timeout: 3500 }
            )
          )
        );
        imgProbes.forEach((p) => {
          if (p.status === 'fulfilled' && Array.isArray(p.value?.data?.dockerImages)) {
            p.value.data.dockerImages.forEach((img) => {
              if (!isArtifactDeleting(img.name) && !isArtifactDeleting(img.uri)) {
                totalDigestsCount += 1;
                if (!Array.isArray(img.tags) || img.tags.length === 0) {
                  orphanDigestsCount += 1;
                }
              }
            });
          }
        });
      }

      const cloudRunSvcs = (
        runRes.status === 'fulfilled' && Array.isArray(runRes.value?.data?.items)
          ? runRes.value.data.items
          : []
      ).map((item) => {
        const name = item.metadata?.name || 'cloudrun-service';
        const region =
          item.metadata?.labels?.['cloud.googleapis.com/location'] || 'us-central1';
        const url = item.status?.url || '';
        const latestReadyRevision =
          item.status?.latestReadyRevisionName || `${name}-00001`;
        const gen2 =
          item.spec?.template?.metadata?.annotations?.[
            'run.googleapis.com/execution-environment'
          ] === 'gen2';
        const minScale = Number(
          item.spec?.template?.metadata?.annotations?.[
            'autoscaling.knative.dev/minScale'
          ] || 0
        );
        const trafficTargets = Array.isArray(item.status?.traffic)
          ? item.status.traffic.length
          : 1;
        return {
          name,
          region,
          url,
          latestReadyRevision,
          gen2,
          minScale,
          trafficTargets,
        };
      });

      const cloudFunctions = (
        fnRes.status === 'fulfilled' && Array.isArray(fnRes.value?.data?.functions)
          ? fnRes.value.data.functions
          : []
      ).map((fn) => {
        const parts = String(fn.name || '').split('/');
        const shortName = parts[parts.length - 1] || 'function';
        const region = parts[3] || 'us-central1';
        const envGen = fn.environment === 'GEN_2' ? 'Gen2' : 'Gen1';
        const runtime = fn.buildConfig?.runtime || 'nodejs20';
        const hasEventTrigger = Boolean(fn.eventTrigger);
        return {
          name: shortName,
          region,
          envGen,
          runtime,
          hasEventTrigger,
        };
      });

      const eventarcTriggers = (
        eventarcRes.status === 'fulfilled' &&
        Array.isArray(eventarcRes.value?.data?.triggers)
          ? eventarcRes.value.data.triggers
          : []
      ).map((tr) => {
        const parts = String(tr.name || '').split('/');
        return {
          name: parts[parts.length - 1] || 'eventarc-trigger',
          location: parts[3] || 'us-central1',
          destinationService:
            tr.destination?.cloudRun?.service || 'cloud-run-sink',
          transportTopic: String(tr.transport?.pubsub?.topic || '')
            .split('/')
            .pop(),
        };
      });

      const SYSTEM_PUBSUB_PREFIXES = [
        'container-analysis-',
        'eventarc-',
        'gcf-',
        'cloud-builds',
        'firebase-',
      ];
      const pubsubTopics = (
        pubsubRes.status === 'fulfilled' ? pubsubRes.value.data?.topics || [] : []
      )
        .map((t) => ({
          name: (t.name || '').split('/').pop(),
          fullName: t.name,
        }))
        .filter(
          (t) =>
            t.name &&
            !SYSTEM_PUBSUB_PREFIXES.some((prefix) =>
              t.name.toLowerCase().startsWith(prefix)
            )
        );

      const gkeClusters = (
        gkeRes.status === 'fulfilled' && Array.isArray(gkeRes.value?.data?.clusters)
          ? gkeRes.value.data.clusters
          : []
      ).map((c) => ({
        name: c.name || 'gke-cluster',
        location: c.location || 'us-central1',
        status: c.status || 'RUNNING',
        autopilot: Boolean(c.autopilot?.enabled),
        nodeCount: Number(c.currentNodeCount || 0),
        workloadIdentity: Boolean(c.workloadIdentityConfig?.workloadPool),
      }));

      const rawServices =
        svcRes.status === 'fulfilled' ? svcRes.value.data?.services || [] : [];
      const enabledApis = rawServices
        .map((s) => (s.config?.name || s.name || '').split('/').pop())
        .filter(Boolean);

      extra = {
        ts: Date.now(),
        builds,
        triggers,
        arRepos,
        totalDigestsCount,
        orphanDigestsCount,
        cloudRunSvcs,
        cloudFunctions,
        eventarcTriggers,
        pubsubTopics,
        gkeClusters,
        enabledApis,
      };
      wave6GitOpsReleaseFactoryProbeCache.set(projectId, extra);
    }

    const builds = extra?.builds || [];
    const triggers = extra?.triggers || [];
    const arRepos = extra?.arRepos || [];
    const totalDigestsCount = Number(extra?.totalDigestsCount || 0);
    const orphanDigestsCount = Number(extra?.orphanDigestsCount || 0);
    const cloudRunSvcs = extra?.cloudRunSvcs || [];
    const cloudFunctions = extra?.cloudFunctions || [];
    const eventarcTriggers = extra?.eventarcTriggers || [];
    const pubsubTopics = extra?.pubsubTopics || [];
    const gkeClusters = extra?.gkeClusters || [];
    const enabledApis = extra?.enabledApis || [];

    const RELEASE_API_PATTERNS = [
      'cloudbuild.googleapis.com',
      'artifactregistry.googleapis.com',
      'run.googleapis.com',
      'cloudfunctions.googleapis.com',
      'eventarc.googleapis.com',
      'container.googleapis.com',
      'binaryauthorization.googleapis.com',
    ];
    const releaseApis = enabledApis.filter((api) =>
      RELEASE_API_PATTERNS.includes(api.toLowerCase())
    );
    const cloudBuildApiEnabled = enabledApis.some(
      (a) => a.toLowerCase() === 'cloudbuild.googleapis.com'
    );
    const artifactRegistryApiEnabled = enabledApis.some(
      (a) => a.toLowerCase() === 'artifactregistry.googleapis.com'
    );

    const primaryArRepo = arRepos[0]?.name || 'cloudpulse-containers';
    const primaryArLoc = arRepos[0]?.location || 'us-central1';
    const primaryRunSvc = cloudRunSvcs[0]?.name || 'cloudpulse-api';
    const primaryRunRegion = cloudRunSvcs[0]?.region || 'us-central1';

    // --- Stage 1 Mermaid: GitHub -> Cloud Build Triggers -> Builds (Strictly 3 Left-to-Right columns when triggers & builds exist) ---
    let stage1MermaidDsl = null;
    if (builds.length + triggers.length > 0 || (cloudBuildApiEnabled && (arRepos.length + cloudRunSvcs.length > 0))) {
      const s1Lines = [`flowchart LR`];
      const s1Edges = [];
      s1Lines.push(`  subgraph GITOPS["GitHub Source & OIDC WIF"]`);
      s1Lines.push(`    GH["GitHub Push / PR (${projectId})"]`);
      s1Lines.push(`  end`);

      if (triggers.length > 0) {
        s1Lines.push(`  subgraph TRIGGERS["Cloud Build Triggers (${triggers.length} Active)"]`);
        triggers.slice(0, 3).forEach((tr, idx) => {
          s1Lines.push(`    TR${idx}["Trigger: ${tr.name}"]`);
          s1Edges.push(`  GH -->|"Webhook / OIDC"| TR${idx}`);
        });
        s1Lines.push(`  end`);
      }

      if (builds.length > 0) {
        s1Lines.push(`  subgraph CBUILD["Cloud Build Executions (${builds.length} Runs)"]`);
        builds.slice(0, 4).forEach((b, idx) => {
          s1Lines.push(`    BLD${idx}["Build #${b.shortId} (${b.status})"]`);
          s1Edges.push(
            triggers.length > 0
              ? `  TR0 -->|"SLSA-3 Build"| BLD${idx}`
              : `  GH -->|"gcloud builds submit"| BLD${idx}`
          );
        });
        s1Lines.push(`  end`);
      } else if (triggers.length === 0) {
        s1Lines.push(`  subgraph CBUILD["Google Cloud Build"]`);
        s1Lines.push(`    CB_API["Cloud Build Engine (cloudbuild.googleapis.com)"]`);
        s1Lines.push(`  end`);
        s1Edges.push(`  GH -->|"SLSA-3 Container Build"| CB_API`);
      }
      if (s1Edges.length > 0) {
        stage1MermaidDsl = [...s1Lines, ...s1Edges].join('\n');
      }
    }

    // --- Stage 2 Mermaid: Artifact Registry & Digest Provenance (Strictly when arRepos.length > 0) ---
    let stage2MermaidDsl = null;
    if (arRepos.length > 0) {
      const s2Lines = [`flowchart LR`];
      const s2Edges = [];
      s2Lines.push(`  subgraph BUILDER["Cloud Build / OCI Publisher"]`);
      s2Lines.push(`    PUB["Container Build & SLSA-3 Provenance"]`);
      s2Lines.push(`  end`);
      s2Lines.push(`  subgraph AR_REPOS["Artifact Registry (${arRepos.length} Repo(s) · ${totalDigestsCount} Digest(s))"]`);
      arRepos.slice(0, 5).forEach((r, idx) => {
        s2Lines.push(
          `    AR${idx}["Repo: ${r.name} (${r.format} · ${r.location}${r.immutableTags ? ' · Immutable' : ''})"]`
        );
        s2Edges.push(`  PUB -->|"Push @sha256"| AR${idx}`);
      });
      s2Lines.push(`  end`);
      if (orphanDigestsCount > 0) {
        s2Lines.push(`  subgraph SWEEPER["Supply Chain Hygiene"]`);
        s2Lines.push(`    ORPH["${orphanDigestsCount} Untagged Orphan Digest(s)"]`);
        s2Lines.push(`  end`);
        s2Edges.push(`  AR0 -->|"1-Click Orphan Sweep"| ORPH`);
      }
      stage2MermaidDsl = [...s2Lines, ...s2Edges].join('\n');
    }

    // --- Stage 3 Mermaid: Cloud Run Services -> Revisions & Canary Traffic (3 Left-to-Right columns when cloudRunSvcs.length > 0) ---
    let stage3MermaidDsl = null;
    if (cloudRunSvcs.length > 0) {
      const s3Lines = [`flowchart LR`];
      const s3Edges = [];
      s3Lines.push(`  subgraph INGRESS["Global HTTPS Ingress"]`);
      s3Lines.push(`    LB["Cloud Run TLS & Traffic Splitter"]`);
      s3Lines.push(`  end`);
      s3Lines.push(`  subgraph CR_FLEET["Cloud Run Services (${cloudRunSvcs.length} Active)"]`);
      cloudRunSvcs.slice(0, 3).forEach((s, idx) => {
        s3Lines.push(
          `    CR${idx}["Service: ${s.name} (${s.region} · ${s.gen2 ? 'Gen2' : 'Gen1'} · min:${s.minScale})"]`
        );
        s3Edges.push(`  LB -->|"HTTPS (${s.trafficTargets} Target)"| CR${idx}`);
      });
      s3Lines.push(`  end`);
      s3Lines.push(`  subgraph CR_REVS["Active Revisions"]`);
      cloudRunSvcs.slice(0, 3).forEach((s, idx) => {
        s3Lines.push(`    REV${idx}["Revision: ${s.latestReadyRevision}"]`);
        s3Edges.push(`  CR${idx} -->|"100% Traffic"| REV${idx}`);
      });
      s3Lines.push(`  end`);
      stage3MermaidDsl = [...s3Lines, ...s3Edges].join('\n');
    }

    // --- Stage 4 Mermaid: Cloud Functions, Eventarc Triggers & Pub/Sub Bus (100% Live Resources Only) ---
    let stage4MermaidDsl = null;
    if (cloudFunctions.length + eventarcTriggers.length + pubsubTopics.length > 0) {
      const s4Lines = [`flowchart LR`];
      const s4Edges = [];
      if (pubsubTopics.length > 0 && (eventarcTriggers.length > 0 || cloudFunctions.length > 0)) {
        s4Lines.push(`  subgraph EVENT_BUS["Live Pub/Sub Topics (${pubsubTopics.length} Active)"]`);
        pubsubTopics.slice(0, 4).forEach((t, idx) => {
          s4Lines.push(`    TOP${idx}["Topic: ${t.name}"]`);
        });
        s4Lines.push(`  end`);
        s4Lines.push(
          `  subgraph FN_SINKS["Live Eventarc Triggers (${eventarcTriggers.length}) & Functions (${cloudFunctions.length})"]`
        );
        eventarcTriggers.slice(0, 3).forEach((tr, idx) => {
          s4Lines.push(
            `    ETR${idx}["Eventarc: ${tr.name} (${tr.location} -> ${tr.destinationService})"]`
          );
          s4Edges.push(`  TOP0 -->|"CloudEvent Push"| ETR${idx}`);
        });
        cloudFunctions.slice(0, 3).forEach((fn, idx) => {
          s4Lines.push(`    FN${idx}["Function (${fn.envGen}): ${fn.name} (${fn.runtime})"]`);
          s4Edges.push(`  TOP0 -->|"Eventarc Trigger"| FN${idx}`);
        });
        s4Lines.push(`  end`);
      } else if (pubsubTopics.length > 0) {
        s4Lines.push(`  subgraph PUB_PROJ["Cloud Pub/Sub Bus (${projectId})"]`);
        s4Lines.push(`    BUS["Project Event Bus (${projectId})"]`);
        s4Lines.push(`  end`);
        s4Lines.push(`  subgraph EVENT_BUS["Live Pub/Sub Topics (${pubsubTopics.length} Active)"]`);
        pubsubTopics.slice(0, 4).forEach((t, idx) => {
          s4Lines.push(`    TOP${idx}["Topic: ${t.name}"]`);
          s4Edges.push(`  BUS -->|"Publishes JSON Events"| TOP${idx}`);
        });
        s4Lines.push(`  end`);
      } else if (eventarcTriggers.length + cloudFunctions.length > 0) {
        s4Lines.push(`  subgraph EVENT_BUS["Eventarc Cloud Audit Bus"]`);
        s4Lines.push(`    EARC["Eventarc Router (${projectId})"]`);
        s4Lines.push(`  end`);
        s4Lines.push(`  subgraph FN_SINKS["Live Eventarc Triggers & Functions"]`);
        eventarcTriggers.slice(0, 3).forEach((tr, idx) => {
          s4Lines.push(`    ETR${idx}["Eventarc: ${tr.name} (${tr.location})"]`);
          s4Edges.push(`  EARC -->|"CloudEvent"| ETR${idx}`);
        });
        cloudFunctions.slice(0, 3).forEach((fn, idx) => {
          s4Lines.push(`    FN${idx}["Function (${fn.envGen}): ${fn.name}"]`);
          s4Edges.push(`  EARC -->|"CloudEvent"| FN${idx}`);
        });
        s4Lines.push(`  end`);
      }
      if (s4Edges.length > 0) {
        stage4MermaidDsl = [...s4Lines, ...s4Edges].join('\n');
      }
    }

    // --- Stage 5 Mermaid: GKE Autopilot & Standard Fleet (Strictly when gkeClusters.length > 0) ---
    let stage5MermaidDsl = null;
    if (gkeClusters.length > 0) {
      const s5Lines = [`flowchart LR`];
      const s5Edges = [];
      s5Lines.push(`  subgraph GKE_CP["GKE Control Plane"]`);
      s5Lines.push(`    CP["Kubernetes API & Workload Identity (${projectId})"]`);
      s5Lines.push(`  end`);
      s5Lines.push(`  subgraph GKE_CLUSTERS["Live GKE Clusters (${gkeClusters.length} Active)"]`);
      gkeClusters.slice(0, 3).forEach((c, idx) => {
        s5Lines.push(
          `    CL${idx}["Cluster: ${c.name} (${c.autopilot ? 'Autopilot' : `${c.nodeCount} Nodes`} · ${c.location})"]`
        );
        s5Edges.push(`  CP -->|"${c.status}"| CL${idx}`);
      });
      s5Lines.push(`  end`);
      stage5MermaidDsl = [...s5Lines, ...s5Edges].join('\n');
    }

    const cloudBuildReleaseYaml = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 6 — SLSA-3 GitOps Release Factory (cloudbuild.yaml)`,
      `# Target Project    : ${projectId}`,
      `# Artifact Registry : ${primaryArLoc}-docker.pkg.dev/${projectId}/${primaryArRepo}`,
      `# Cloud Run Target  : ${primaryRunSvc} (${primaryRunRegion})`,
      `# ==============================================================================`,
      `steps:`,
      `  # Step 1: Build container image with immutable Git SHA tag`,
      `  - id: 'build-oci-container'`,
      `    name: 'gcr.io/cloud-builders/docker'`,
      `    args:`,
      `      - 'build'`,
      `      - '-t'`,
      `      - '${primaryArLoc}-docker.pkg.dev/${projectId}/${primaryArRepo}/${primaryRunSvc}:\${SHORT_SHA}'`,
      `      - '.'`,
      ``,
      `  # Step 2: Push image to Artifact Registry for SLSA-3 vulnerability & SBOM scan`,
      `  - id: 'push-artifact-registry'`,
      `    name: 'gcr.io/cloud-builders/docker'`,
      `    args:`,
      `      - 'push'`,
      `      - '${primaryArLoc}-docker.pkg.dev/${projectId}/${primaryArRepo}/${primaryRunSvc}:\${SHORT_SHA}'`,
      ``,
      `  # Step 3: Deploy new Cloud Run revision with --no-traffic for Canary Verification`,
      `  - id: 'deploy-cloud-run-canary-revision'`,
      `    name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'`,
      `    entrypoint: 'gcloud'`,
      `    args:`,
      `      - 'run'`,
      `      - 'deploy'`,
      `      - '${primaryRunSvc}'`,
      `      - '--image=${primaryArLoc}-docker.pkg.dev/${projectId}/${primaryArRepo}/${primaryRunSvc}:\${SHORT_SHA}'`,
      `      - '--region=${primaryRunRegion}'`,
      `      - '--execution-environment=gen2'`,
      `      - '--tag=canary'`,
      `      - '--no-traffic'`,
      ``,
      `images:`,
      `  - '${primaryArLoc}-docker.pkg.dev/${projectId}/${primaryArRepo}/${primaryRunSvc}:\${SHORT_SHA}'`,
      ``,
      `options:`,
      `  logging: CLOUD_LOGGING_ONLY`,
      `  requestedVerifyOption: VERIFIED`,
    ].join('\n');

    const githubOidcReleaseTf = [
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 6 — Zero-Key GitHub OIDC WIF + Release Factory Terraform`,
      `# Target Project: ${projectId} | Region: ${primaryRunRegion}`,
      `# Eliminates long-lived JSON Service Account keys for GitHub Actions CI/CD`,
      `# ==============================================================================`,
      `terraform {`,
      `  required_version = ">= 1.5.0"`,
      `  required_providers {`,
      `    google = {`,
      `      source  = "hashicorp/google"`,
      `      version = "~> 6.0"`,
      `    }`,
      `  }`,
      `}`,
      ``,
      `# 1. Immutable Artifact Registry Docker Repository`,
      `resource "google_artifact_registry_repository" "release_containers" {`,
      `  project       = "${projectId}"`,
      `  location      = "${primaryArLoc}"`,
      `  repository_id = "${primaryArRepo}"`,
      `  format        = "DOCKER"`,
      `  docker_config {`,
      `    immutable_tags = true`,
      `  }`,
      `}`,
      ``,
      `# 2. Zero-Key GitHub Actions Workload Identity Pool & OIDC Provider`,
      `resource "google_iam_workload_identity_pool" "github_actions_pool" {`,
      `  project                   = "${projectId}"`,
      `  workload_identity_pool_id = "github-release-pool"`,
      `  display_name              = "GitHub Actions Release Pool"`,
      `}`,
      ``,
      `resource "google_iam_workload_identity_pool_provider" "github_oidc" {`,
      `  project                            = "${projectId}"`,
      `  workload_identity_pool_id          = google_iam_workload_identity_pool.github_actions_pool.workload_identity_pool_id`,
      `  workload_identity_pool_provider_id = "github-oidc-provider"`,
      `  attribute_mapping = {`,
      `    "google.subject"       = "assertion.sub"`,
      `    "attribute.repository" = "assertion.repository"`,
      `  }`,
      `  oidc {`,
      `    issuer_uri = "https://token.actions.githubusercontent.com"`,
      `  }`,
      `}`,
    ].join('\n');

    const canaryRollbackSh = [
      `#!/usr/bin/env bash`,
      `# ==============================================================================`,
      `# CloudPulse 2026 Wave 6 — Canary Traffic Split & 14.4x SLO Instant Rollback CLI`,
      `# Project: ${projectId} | Service: ${primaryRunSvc} (${primaryRunRegion})`,
      `# ==============================================================================`,
      `set -euo pipefail`,
      `PROJECT_ID="${projectId}"`,
      `REGION="${primaryRunRegion}"`,
      `SERVICE="${primaryRunSvc}"`,
      ``,
      `echo "[1/3] Listing active Cloud Run revisions for \${SERVICE} (\${REGION})..."`,
      `gcloud run revisions list --service="\${SERVICE}" --region="\${REGION}" --project="\${PROJECT_ID}"`,
      ``,
      `echo "[2/3] Shifting 10% canary traffic to tagged 'canary' revision..."`,
      `# gcloud run services update-traffic "\${SERVICE}" --to-tags=canary=10 --region="\${REGION}" --project="\${PROJECT_ID}"`,
      ``,
      `echo "[3/3] Emergency 1-Click Rollback to 100% LATEST stable revision if 14.4x SLO burn triggers:"`,
      `# gcloud run services update-traffic "\${SERVICE}" --to-latest --region="\${REGION}" --project="\${PROJECT_ID}"`,
    ].join('\n');

    const stages = [
      {
        id: 'STAGE_1_GITHUB_CLOUD_BUILD',
        stepNumber: 1,
        title: '1. GitHub OIDC & Cloud Build CI/CD',
        shortTitle: 'GitHub & Cloud Build',
        targetTab: 'WAVE9_STUDIO',
        targetSubTab: 'CLOUD_BUILD_GITHUB',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondarySubTab: 'IAM_SURGEON',
        secondaryLabel: 'Zero-Key GitHub OIDC WIF',
        status:
          builds.some((b) => b.status === 'FAILURE')
            ? 'ACTION_RECOMMENDED'
            : 'OPTIMAL',
        metricBadge: `${builds.length} Builds · ${triggers.length} Triggers`,
        summary:
          builds.length + triggers.length > 0
            ? `Discovered ${builds.length} recent Cloud Build execution(s) and ${triggers.length} automated trigger(s) in ${projectId} (Cloud Build API: ${cloudBuildApiEnabled ? 'ENABLED' : 'READY'}).`
            : `0 Cloud Build runs and 0 triggers recorded yet in "${projectId}" (Cloud Build API: ${cloudBuildApiEnabled ? 'ENABLED' : 'READY'}). Clone and build any GitHub repository into a container image in Cloud Build Studio below.`,
        cliCmd: `gcloud builds list --project=${projectId} --limit=10`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          ...builds.slice(0, 2).map((b) => ({
            kind: `Cloud Build (${b.status})`,
            name: `Build #${b.shortId}`,
            meta: `${b.machineType}${b.slsaVerified ? ' · SLSA-3 Verified' : ''}`,
            targetTab: 'WAVE9_STUDIO',
            subTab: 'CLOUD_BUILD_GITHUB',
            wave9Focus: { buildId: b.id },
          })),
          ...triggers.slice(0, 3).map((tr) => ({
            kind: 'Cloud Build Trigger',
            name: tr.name,
            meta: `GitHub Repo: ${tr.repo}`,
            targetTab: 'WAVE9_STUDIO',
            subTab: 'CLOUD_BUILD_GITHUB',
            wave9Focus: { triggerName: tr.name, githubRepo: tr.repo },
          })),
          {
            kind: 'GitHub -> Container Builder',
            name: 'Build Any GitHub Repo via Dockerfile or Buildpacks',
            meta: 'Open Cloud Build CI/CD & GitHub Builder Studio',
            targetTab: 'WAVE9_STUDIO',
            subTab: 'CLOUD_BUILD_GITHUB',
          },
          {
            kind: 'SLSA-3 Release Pipeline YAML',
            name: 'Inspect cloudbuild_release.yaml Blueprint',
            meta: 'Click to view synthesized SLSA-3 Canary Cloud Build YAML',
            targetTab: 'WAVE9_STUDIO',
            openArtifactTab: 'CLOUDBUILD_YAML',
          },
        ],
      },
      {
        id: 'STAGE_2_ARTIFACT_REGISTRY_SBOM',
        stepNumber: 2,
        title: '2. Artifact Registry, SLSA-3 & Orphan Sweeper',
        shortTitle: 'Artifact Registry & SBOM',
        targetTab: 'WAVE9_STUDIO',
        targetSubTab: 'SUPPLY_CHAIN_AR',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondarySubTab: 'SECRETS_KMS_WAF',
        secondaryLabel: 'KMS & Binary Authz',
        status: orphanDigestsCount > 0 ? 'ACTION_RECOMMENDED' : 'OPTIMAL',
        metricBadge: `${arRepos.length} Repos · ${totalDigestsCount} Digests (${orphanDigestsCount} Orphans)`,
        summary:
          arRepos.length > 0
            ? `${arRepos.length} Artifact Registry repository(s) (${arRepos.map((r) => `${r.name} [${r.location}]`).join(', ')}) storing ${totalDigestsCount} container digest(s)${
                orphanDigestsCount > 0
                  ? ` — ${orphanDigestsCount} untagged orphan digest(s) ready for 1-click sweep`
                  : ' (0 untagged orphan digests)'
              }.`
            : `0 Artifact Registry repositories provisioned in "${projectId}" (API: ${artifactRegistryApiEnabled ? 'ENABLED' : 'READY'}). Create a SLSA-3 immutable Docker repository in Supply Chain Studio.`,
        cliCmd: `gcloud artifacts repositories list --project=${projectId}`,
        mermaidDsl: stage2MermaidDsl,
        stageItems: [
          ...arRepos.slice(0, 5).map((r) => ({
            kind: `Artifact Registry (${r.format})`,
            name: `${r.name} (${r.location})`,
            meta: r.immutableTags
              ? 'Immutable Tags Enforced · SLSA-3 Ready'
              : 'Mutable Tags · Recommend Immutable Lock',
            targetTab: 'WAVE9_STUDIO',
            subTab: 'SUPPLY_CHAIN_AR',
            wave9Focus: {
              repoName: r.fullName,
              repoShortName: r.name,
              repoLocation: r.location,
            },
          })),
          {
            kind:
              orphanDigestsCount > 0
                ? 'Action Recommended · Orphan Sweeper'
                : 'Artifact Registry & SBOM Studio',
            name:
              orphanDigestsCount > 0
                ? `Sweep ${orphanDigestsCount} Untagged Orphan Digest(s)`
                : 'Manage Repositories, @sha256 Digests & Immutable Locks',
            meta: 'Open Artifact Registry Supply Chain Studio',
            targetTab: 'WAVE9_STUDIO',
            subTab: 'SUPPLY_CHAIN_AR',
          },
        ],
      },
      {
        id: 'STAGE_3_CLOUD_RUN_CANARY',
        stepNumber: 3,
        title: '3. Cloud Run Revisions, Canary Traffic & Gen2 SSH',
        shortTitle: 'Cloud Run & Canary',
        targetTab: 'CLOUD_RUN',
        secondaryTab: 'WAVE9_STUDIO',
        secondarySubTab: 'CLOUD_BUILD_GITHUB',
        secondaryLabel: 'Deploy GitHub Repo to Cloud Run',
        status: 'OPTIMAL',
        metricBadge: `${cloudRunSvcs.length} Cloud Run · Scale-to-Zero`,
        summary:
          cloudRunSvcs.length > 0
            ? `${cloudRunSvcs.length} live Cloud Run service(s) (${cloudRunSvcs.map((s) => `${s.name} [${s.region}]`).join(', ')}) with Gen2 execution, revision traffic splitting, and interactive container SSH.`
            : `0 Cloud Run services deployed in "${projectId}" ($0.00/hr serverless idle). Deploy a container from Artifact Registry or GitHub with 2M free requests/month.`,
        cliCmd: `gcloud run services list --project=${projectId}`,
        mermaidDsl: stage3MermaidDsl,
        stageItems: [
          ...cloudRunSvcs.slice(0, 3).map((s) => ({
            kind: `Cloud Run (${s.gen2 ? 'Gen2' : 'Gen1'})`,
            name: s.name,
            meta: `${s.region} · Rev: ${s.latestReadyRevision} · minScale:${s.minScale}`,
            targetTab: 'CLOUD_RUN',
          })),
          {
            kind: 'Cloud Run Fleet & SSH Studio',
            name:
              cloudRunSvcs.length > 0
                ? 'Manage Revisions, Canary Traffic & Live Container SSH'
                : '+ Provision Scale-to-Zero Cloud Run Service',
            meta: '2M requests + 360,000 vCPU-sec Always-Free per month',
            targetTab: 'CLOUD_RUN',
          },
          {
            kind: 'Canary Traffic & Rollback CLI',
            name: 'Inspect canary_traffic_rollback.sh Runbook',
            meta: 'Click to view Cloud Run revision split & rollback script',
            targetTab: 'CLOUD_RUN',
            openArtifactTab: 'CANARY_ROLLBACK_SH',
          },
        ],
      },
      {
        id: 'STAGE_4_FUNCTIONS_EVENTARC',
        stepNumber: 4,
        title: '4. Cloud Functions Gen2, Eventarc & Pub/Sub Triggers',
        shortTitle: 'Functions & Eventarc',
        targetTab: 'FUNCTIONS_STUDIO',
        secondaryTab: 'CLOUD_STORAGE',
        secondaryLabel: 'GCS Bucket Event Triggers',
        status: 'OPTIMAL',
        metricBadge: `${cloudFunctions.length} Fn · ${eventarcTriggers.length} Eventarc · ${pubsubTopics.length} Topics`,
        summary:
          cloudFunctions.length + eventarcTriggers.length + pubsubTopics.length > 0
            ? `${cloudFunctions.length} Cloud Function(s), ${eventarcTriggers.length} live Eventarc trigger(s)${
                eventarcTriggers.length > 0
                  ? ` (${eventarcTriggers.map((t) => `${t.name} [${t.location} -> ${t.destinationService}]`).join(', ')})`
                  : ''
              }, and ${pubsubTopics.length} user Pub/Sub topic(s) (${pubsubTopics.map((t) => t.name).join(', ')}) active in ${projectId}.`
            : `0 Cloud Functions, 0 Eventarc triggers, and 0 user Pub/Sub topics in "${projectId}". Author Gen2 Eventarc functions triggered by Pub/Sub messages or GCS object uploads.`,
        cliCmd:
          eventarcTriggers.length > 0
            ? `gcloud eventarc triggers list --location=- --project=${projectId}`
            : `gcloud functions list --project=${projectId}`,
        mermaidDsl: stage4MermaidDsl,
        stageItems: [
          ...cloudFunctions.slice(0, 2).map((fn) => ({
            kind: `Cloud Function (${fn.envGen})`,
            name: fn.name,
            meta: `${fn.runtime} · ${fn.region}${fn.hasEventTrigger ? ' · Eventarc' : ' · HTTPS'}`,
            targetTab: 'FUNCTIONS_STUDIO',
            functionsFocus: { subTab: 'LIVE_FLEET', functionName: fn.name },
          })),
          ...eventarcTriggers.slice(0, 3).map((tr) => ({
            kind: `Live Eventarc Trigger (${tr.location})`,
            name: tr.name,
            meta: `Routes Pub/Sub events -> Cloud Run service "${tr.destinationService}"`,
            targetTab: 'FUNCTIONS_STUDIO',
            functionsFocus: { subTab: 'LIVE_FLEET', triggerName: tr.name },
          })),
          ...pubsubTopics.slice(0, 3).map((t) => ({
            kind: 'Pub/Sub Event Topic',
            name: t.name,
            meta: 'Click to configure Gen2 Eventarc trigger for this topic',
            targetTab: 'FUNCTIONS_STUDIO',
            functionsFocus: { subTab: 'TRIGGER_WIZARD', topicName: t.name },
          })),
          {
            kind: 'Cloud Functions & Eventarc Studio',
            name: 'Inspect Gen2 Functions, Eventarc & Pub/Sub Triggers',
            meta: 'Open Cloud Functions & Eventarc Studio',
            targetTab: 'FUNCTIONS_STUDIO',
            functionsFocus: { subTab: 'LIVE_FLEET' },
          },
        ],
      },
      {
        id: 'STAGE_5_GKE_AUTOPILOT_FLEET',
        stepNumber: 5,
        title: '5. GKE Autopilot, Workload Identity & Pod Right-Sizer',
        shortTitle: 'GKE Autopilot & Fleet',
        targetTab: 'GKE_STUDIO',
        secondaryTab: 'INNOVATION_LAB',
        secondarySubTab: 'FIVE_PERSONA_PLATFORM_K8S',
        secondaryLabel: 'K8s Pod Right-Sizer & PDB Audit',
        status: 'OPTIMAL',
        metricBadge: `${gkeClusters.length} GKE Clusters · Workload Identity`,
        summary:
          gkeClusters.length > 0
            ? `${gkeClusters.length} GKE cluster(s) (${gkeClusters.map((c) => `${c.name} [${c.autopilot ? 'Autopilot' : `${c.nodeCount} nodes`}]`).join(', ')}) running in ${projectId}.`
            : `0 GKE clusters running in "${projectId}" ($0.00/hr Kubernetes cluster management or node burn). Provision GKE Autopilot or audit K8s manifests in GKE Fleet Studio.`,
        cliCmd: `gcloud container clusters list --project=${projectId}`,
        mermaidDsl: stage5MermaidDsl,
        stageItems: [
          ...gkeClusters.slice(0, 2).map((c) => ({
            kind: `GKE Cluster (${c.autopilot ? 'Autopilot' : 'Standard'})`,
            name: c.name,
            meta: `${c.location} · ${c.status} · ${c.workloadIdentity ? 'Workload Identity' : 'Node IAM'}`,
            targetTab: 'GKE_STUDIO',
          })),
          {
            kind: 'GKE Kubernetes Fleet Studio',
            name:
              gkeClusters.length > 0
                ? 'Manage GKE Clusters, Node Pools & kubeconfig'
                : 'Open GKE Autopilot & Fleet Studio ($0 Idle)',
            meta: 'Free cluster management fee for 1 zonal/Autopilot cluster',
            targetTab: 'GKE_STUDIO',
          },
          {
            kind: 'Platform K8s Persona Suite',
            name: 'Pod OOM/CPU Right-Sizer, PDB Blocker & STRICT mTLS',
            meta: 'Open Platform / K8s Engineer Studio',
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_PLATFORM_K8S',
          },
        ],
      },
      {
        id: 'STAGE_6_REVERSE_TERRAFORM_ROLLBACK',
        stepNumber: 6,
        title: '6. Reverse-Terraform HCL & 14.4x SLO Rollback Gate',
        shortTitle: 'Terraform & SLO Gate',
        targetTab: 'INNOVATION_LAB',
        targetSubTab: 'TERRAFORM',
        openArtifactTab: 'OIDC_TERRAFORM',
        secondaryTab: 'SRE_WAR_ROOM',
        secondaryLabel: '14.4x SLO Burn Release Freeze Gate',
        status: 'OPTIMAL',
        metricBadge: `main.tf + OIDC WIF · 14.4x SLO Gate`,
        summary: `Codifies ${projectId}'s Artifact Registry, GitHub OIDC Workload Identity Pool, Cloud Run services, and GKE clusters into Terraform 1.5+ HCL and enforces the 14.4x 1-hour SLO burn release gate.`,
        cliCmd: `gcloud iam workload-identity-pools list --location=global --project=${projectId}`,
        mermaidDsl: null,
        stageItems: [
          {
            kind: 'Zero-Key GitHub OIDC Terraform',
            name: 'github_oidc_release.tf (WIF Pool + Immutable AR)',
            meta: 'Click to inspect synthesized Terraform HCL blueprint',
            targetTab: 'WAVE9_STUDIO',
            openArtifactTab: 'OIDC_TERRAFORM',
          },
          {
            kind: 'Full Project Reverse-Terraform Studio',
            name: 'Export Live Infrastructure into main.tf + imports.tf',
            meta: 'Open Reverse-Terraform Exporter in Innovation Lab',
            targetTab: 'INNOVATION_LAB',
            subTab: 'TERRAFORM',
          },
          {
            kind: 'SRE Release Freeze Gate',
            name: '14.4x 1h / 6x 6h Multi-Window SLO Burn Gate',
            meta: 'Auto-halt canary rollouts during error budget exhaustion',
            targetTab: 'SRE_WAR_ROOM',
          },
        ],
      },
    ];

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        builds: builds.length,
        triggers: triggers.length,
        arRepos: arRepos.length,
        totalDigests: totalDigestsCount,
        orphanDigests: orphanDigestsCount,
        cloudRunSvcs: cloudRunSvcs.length,
        cloudFunctions: cloudFunctions.length,
        eventarcTriggers: eventarcTriggers.length,
        pubsubTopics: pubsubTopics.length,
        gkeClusters: gkeClusters.length,
        releaseApis: releaseApis.length,
        enabledApis: enabledApis.length,
      },
      stages,
      artifacts: {
        cloudBuildReleaseYaml,
        githubOidcReleaseTf,
        canaryRollbackSh,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Wave 6 GitOps, Cloud Build, Artifact Registry & Cloud Run Release Factory blueprint.',
    });
  }
});

// ============================================================================
// WAVE 7: 6-STAGE GLOBAL MULTI-CLOUD PARITY, SUBSEA BACKBONE & 2026 FRONTIER PIPELINE
// Unifies:
//  1) 40-Region Subsea Backbone, Firewall X-Ray & Carbon CFE (GLOBAL_MAP)
//  2) AWS to GCP Parity Bridge: IAM Sim, S3 Presigned, SSM & CloudTrail (AWS_AZURE_PARITY)
//  3) Azure Enterprise Parity: Resource Groups, Spend Fuse & Front Door WAF (AWS_AZURE_PARITY)
//  4) Alibaba & Huawei Hyperscale Parity: 11.11 Surge, CEN QoS & Fractional vGPU (ALIBABA_HUAWEI_PARITY)
//  5) 10-Persona Architecture Council & Pre-Flight War-Room (INNOVATION_LAB -> FIVE_PERSONA_COUNCIL)
//  6) gcloud SDK 591.0.0 Frontier Lab & Multi-Cloud Terraform Bridge (INNOVATION_LAB -> GCLOUD_ALPHA_BETA)
// ============================================================================
const wave7MultiCloudParityCache = new Map();

const REGION_CFE_MAP = {
  'us-central1': 93,
  'us-west1': 89,
  'northamerica-northeast1': 99,
  'southamerica-east1': 91,
  'europe-west1': 81,
  'europe-north1': 98,
  'europe-west4': 69,
  'europe-west9': 92,
  'us-east1': 36,
  'us-east4': 52,
  'asia-east1': 24,
  'asia-northeast1': 34,
};

app.get('/api/project/:projectId/multicloud-global-parity/blueprint', async (req, res) => {
  const { projectId } = req.params;
  const startMs = Date.now();
  try {
    const cachedOverview = overviewSwrCache.get(projectId)?.payload || null;
    const { token } = await resolveRequestAuth(req);
    const headers = token ? { Authorization: `Bearer ${token}` } : null;
    const baseResources = Array.isArray(cachedOverview?.resources)
      ? cachedOverview.resources
      : [];
    const baseVpcs = Array.isArray(cachedOverview?.vpcs)
      ? cachedOverview.vpcs
      : [];
    const baseFirewalls = Array.isArray(cachedOverview?.firewalls)
      ? cachedOverview.firewalls
      : [];

    let extra = wave7MultiCloudParityCache.get(projectId);
    if ((!extra || Date.now() - extra.ts > 25000) && headers) {
      const [
        iamRes,
        saRes,
        secretsRes,
        bucketsRes,
        vmsRes,
        vpcsRes,
        fwRes,
        auditRes,
        svcRes,
      ] = await Promise.allSettled([
        axios.post(
          `https://cloudresourcemanager.googleapis.com/v1/projects/${encodeURIComponent(projectId)}:getIamPolicy`,
          {},
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://iam.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/serviceAccounts?pageSize=100`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://secretmanager.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/secrets?pageSize=25`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}&maxResults=25`,
          { headers, timeout: 4000 }
        ),
        axios.get(
          `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/aggregated/instances?maxResults=50`,
          { headers, timeout: 4500 }
        ),
        baseVpcs.length > 0
          ? Promise.resolve({ data: { items: baseVpcs } })
          : axios.get(
              `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/networks`,
              { headers, timeout: 4000 }
            ),
        baseFirewalls.length > 0
          ? Promise.resolve({ data: { items: baseFirewalls } })
          : axios.get(
              `https://compute.googleapis.com/compute/v1/projects/${encodeURIComponent(projectId)}/global/firewalls`,
              { headers, timeout: 4000 }
            ),
        axios.post(
          `https://logging.googleapis.com/v2/entries:list`,
          {
            resourceNames: [`projects/${projectId}`],
            filter: 'logName:"cloudaudit.googleapis.com"',
            orderBy: 'timestamp desc',
            pageSize: 25,
          },
          { headers, timeout: 4500 }
        ),
        Array.isArray(cachedOverview?.enabledApis) && cachedOverview.enabledApis.length > 0
          ? Promise.resolve({
              data: {
                services: cachedOverview.enabledApis.map((s) => ({
                  name: s.name || s.serviceName,
                })),
              },
            })
          : axios.get(
              `https://serviceusage.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/services?filter=state:ENABLED&pageSize=150`,
              { headers, timeout: 4500 }
            ),
      ]);

      const bindings =
        iamRes.status === 'fulfilled'
          ? iamRes.value.data?.bindings || []
          : [];
      const principalRolesMap = new Map();
      bindings.forEach((b) => {
        const role = b.role;
        (b.members || []).forEach((m) => {
          if (!principalRolesMap.has(m)) {
            principalRolesMap.set(m, new Set());
          }
          principalRolesMap.get(m).add(role);
        });
      });

      const saAccounts =
        saRes.status === 'fulfilled'
          ? saRes.value.data?.accounts || []
          : [];
      const principals = saAccounts.map((sa) => {
        const memberKey = `serviceAccount:${sa.email}`;
        const roles = Array.from(principalRolesMap.get(memberKey) || []);
        return {
          member: memberKey,
          kind: 'serviceAccount',
          email: sa.email,
          rolesCount: roles.length,
          primaryRole: roles[0] || 'roles/iam.serviceAccountUser',
        };
      });
      principalRolesMap.forEach((rolesSet, memberKey) => {
        if (memberKey.startsWith('user:')) {
          const email = memberKey.replace('user:', '');
          const roles = Array.from(rolesSet);
          principals.unshift({
            member: memberKey,
            kind: 'user',
            email,
            rolesCount: roles.length,
            primaryRole: roles[0] || 'roles/owner',
          });
        }
      });

      const secrets = (
        secretsRes.status === 'fulfilled'
          ? secretsRes.value.data?.secrets || []
          : []
      ).map((s) => {
        const parts = String(s.name || '').split('/');
        return {
          name: parts[parts.length - 1] || 'secret',
          fullName: s.name,
        };
      });

      const buckets = (
        bucketsRes.status === 'fulfilled'
          ? bucketsRes.value.data?.items || []
          : []
      ).map((b) => ({
        name: b.name,
        location: String(b.location || 'US').toLowerCase(),
        storageClass: b.storageClass || 'STANDARD',
      }));

      const vms = [];
      if (vmsRes.status === 'fulfilled' && vmsRes.value.data?.items) {
        Object.entries(vmsRes.value.data.items).forEach(([scope, scoped]) => {
          (scoped?.instances || []).forEach((inst) => {
            const zone = String(inst.zone || scope || '')
              .split('/')
              .pop();
            const region = zone.split('-').slice(0, 2).join('-') || 'us-central1';
            const mType = String(inst.machineType || '')
              .split('/')
              .pop();
            vms.push({
              name: inst.name,
              status: inst.status || 'RUNNING',
              zone,
              region,
              machineType: mType || 'e2-medium',
            });
          });
        });
      }

      const vpcs = (
        vpcsRes.status === 'fulfilled'
          ? vpcsRes.value.data?.items || []
          : baseVpcs
      ).map((v) => ({
        name: v.name || 'default',
        autoCreateSubnetworks: Boolean(v.autoCreateSubnetworks),
      }));

      const firewalls = (
        fwRes.status === 'fulfilled'
          ? fwRes.value.data?.items || []
          : baseFirewalls
      )
        .map((fw) => {
          const sourceRanges = fw.sourceRanges || [];
          const isPublic = sourceRanges.includes('0.0.0.0/0');
          const allowed = fw.allowed || [];
          const ports = allowed.flatMap((a) => a.ports || []);
          const protocol = allowed[0]?.IPProtocol || fw.protocol || 'tcp';
          const exposesAdmin =
            isPublic &&
            (ports.includes('22') ||
              ports.includes('3389') ||
              allowed.some(
                (a) =>
                  a.IPProtocol === 'all' ||
                  ((a.IPProtocol === 'tcp' || a.IPProtocol === 'udp') &&
                    (!a.ports || a.ports.length === 0))
              ));
          return {
            name: fw.name,
            network: String(fw.network || 'default')
              .split('/')
              .pop(),
            direction: fw.direction || 'INGRESS',
            isPublic,
            exposesAdmin,
            protocol,
            ports: ports.length > 0 ? ports.join(',') : 'all',
          };
        })
        .sort(
          (a, b) =>
            Number(b.exposesAdmin) - Number(a.exposesAdmin) ||
            Number(b.isPublic) - Number(a.isPublic)
        );

      const auditEvents = (
        auditRes.status === 'fulfilled'
          ? auditRes.value.data?.entries || []
          : []
      ).map((e) => ({
        methodName: e.protoPayload?.methodName || 'gcp.audit.event',
        serviceName: e.protoPayload?.serviceName || 'cloudaudit.googleapis.com',
        principalEmail:
          e.protoPayload?.authenticationInfo?.principalEmail || 'system',
        timestamp: e.timestamp,
      }));

      const enabledApis = (
        svcRes.status === 'fulfilled' ? svcRes.value.data?.services || [] : []
      ).map((s) => String(s.name || '').split('/').pop());

      extra = {
        ts: Date.now(),
        principals,
        secrets,
        buckets,
        vms,
        vpcs,
        firewalls,
        auditEvents,
        enabledApis,
      };
      wave7MultiCloudParityCache.set(projectId, extra);
    }

    const principals = extra?.principals || [];
    const secrets = extra?.secrets || [];
    const buckets = extra?.buckets || [];
    const vms = extra?.vms || [];
    const vpcs = extra?.vpcs || [];
    const firewalls = extra?.firewalls || [];
    const auditEvents = extra?.auditEvents || [];
    const enabledApis = extra?.enabledApis || [];

    // Discover active regions in the project
    const activeRegionsSet = new Set();
    vms.forEach((v) => {
      if (v.region) activeRegionsSet.add(v.region);
    });
    buckets.forEach((b) => {
      if (b.location && b.location.includes('-')) {
        activeRegionsSet.add(b.location);
      }
    });
    baseResources.forEach((r) => {
      const reg = String(r.region || r.location || '').toLowerCase();
      if (reg && reg.includes('-') && !reg.startsWith('global')) {
        activeRegionsSet.add(reg.split('-').slice(0, 2).join('-'));
      }
    });
    if (activeRegionsSet.size === 0) {
      activeRegionsSet.add('us-central1');
    }
    const activeRegions = Array.from(activeRegionsSet);
    const avgCfePct = Math.round(
      activeRegions.reduce((acc, r) => acc + (REGION_CFE_MAP[r] || 68), 0) /
        Math.max(1, activeRegions.length)
    );

    const openAdminFirewalls = firewalls.filter((f) => f.exposesAdmin);
    const openPublicFirewalls = firewalls.filter((f) => f.isPublic);

    // Synthesize logical Azure-style Resource Groups from live project regions/workloads
    const synthesizedResourceGroups = activeRegions.map((reg) => {
      const regVms = vms.filter((v) => v.region === reg);
      const regBuckets = buckets.filter((b) => b.location === reg);
      return {
        slug: `rg-${projectId}-${reg}`,
        region: reg,
        memberCount: regVms.length + regBuckets.length + vpcs.length,
        cfePct: REGION_CFE_MAP[reg] || 68,
      };
    });

    // Strict 3-Column Left-to-Right Mermaid Flowcharts (Zero Same-Column Edge Loops)
    const stage1MermaidDsl = [
      'flowchart LR',
      '  subgraph SUBSEA["1. Global Anycast & Subsea Edge"]',
      `    EDGE["40 GCP Regions · ${activeRegions.length} Active in ${projectId}"]`,
      `    CFE["Avg Carbon-Free Energy: ${avgCfePct}% CFE"]`,
      '  end',
      '  subgraph BACKBONE["2. VPC & Firewall X-Ray"]',
      ...vpcs.slice(0, 2).map(
        (v, i) => `    VPC${i}["VPC: ${v.name} (Global Routing)"]`
      ),
      ...firewalls.slice(0, 2).map(
        (f, i) =>
          `    FW${i}["Firewall: ${f.name} (${f.protocol}:${f.ports})"]`
      ),
      '  end',
      '  subgraph FLEET["3. Live Regional Workloads"]',
      ...(vms.length > 0
        ? vms.slice(0, 2).map(
            (v, i) =>
              `    VM${i}["VM: ${v.name} (${v.zone} · ${v.status})"]`
          )
        : [`    REG0["Active Region: ${activeRegions[0]} Ready"]`]),
      '  end',
      '  EDGE -->|"Subsea Fiber"| VPC0',
      ...(firewalls.length > 0
        ? [
            '  CFE -->|"Firewall X-Ray"| FW0',
            vms.length > 0
              ? '  FW0 -->|"Inspects Packet"| VM0'
              : '  FW0 -->|"Protects"| REG0',
          ]
        : []),
      vms.length > 0
        ? '  VPC0 -->|"Routes NIC"| VM0'
        : '  VPC0 -->|"Subnets"| REG0',
    ].join('\n');

    const stage2MermaidDsl = [
      'flowchart LR',
      '  subgraph AWS_PAT["1. AWS Enterprise Pattern"]',
      '    AWS_IAM["AWS IAM Policy Simulator"]',
      '    AWS_SSM["AWS Systems Manager (SSM) & S3"]',
      '    AWS_CT["AWS CloudTrail Lake SQL"]',
      '  end',
      '  subgraph GCP_BRIDGE["2. Native GCP Control Plane"]',
      `    GCP_SIM["Policy Troubleshooter (${principals.length} Principals)"]`,
      `    GCP_IAP["IAP Tunnel + V4 Signer (${vms.length} VMs · ${buckets.length} Buckets)"]`,
      `    GCP_AUD["Cloud Audit Logs (${auditEvents.length} Live Events)"]`,
      '  end',
      '  subgraph LIVE_TARGETS["3. Live Project Identities & Assets"]',
      ...(principals.length > 0
        ? principals
            .slice(0, 2)
            .map(
              (p, i) =>
                `    PR${i}["${p.email.slice(0, 24)} (${p.rolesCount} roles)"]`
            )
        : [`    PR0["Project IAM Policy (${projectId})"]`]),
      ...(secrets.length > 0
        ? [
            `    SEC0["Secret Manager (${secrets.length} Live Secrets)"]`,
          ]
        : []),
      '  end',
      '  AWS_IAM -->|"1:1 Parity"| GCP_SIM',
      '  AWS_SSM -->|"Zero-Key IAP"| GCP_IAP',
      '  AWS_CT -->|"cloudaudit"| GCP_AUD',
      '  GCP_SIM -->|"Evaluates"| PR0',
      ...(secrets.length > 0
        ? ['  GCP_IAP -->|"Rotates"| SEC0']
        : ['  GCP_IAP -->|"Audits"| PR0']),
      '  GCP_AUD -->|"Traces"| PR0',
    ].join('\n');

    const stage3MermaidDsl = [
      'flowchart LR',
      '  subgraph AZ_PAT["1. Azure Governance Pattern"]',
      '    AZ_RG["Azure Resource Groups & ARM Drift"]',
      '    AZ_FUSE["Azure Cost Management Hard-Spend Cap"]',
      '    AZ_FD["Azure Front Door + WAF"]',
      '  end',
      '  subgraph GCP_GOV["2. GCP Governance & Edge Equivalent"]',
      `    GCP_RG["Logical Tag Groups (${synthesizedResourceGroups.length} Regional Groups)"]`,
      '    GCP_FUSE["Billing Budget + Pub/Sub Stop-Loss Fuse"]',
      '    GCP_ARMOR["Global HTTPS LB + Cloud Armor WAF"]',
      '  end',
      '  subgraph LIVE_SCOPE["3. Enforced Project Scope"]',
      ...synthesizedResourceGroups.slice(0, 2).map(
        (rg, i) =>
          `    RG${i}["${rg.slug} (${rg.memberCount} assets · ${rg.cfePct}% CFE)"]`
      ),
      '  end',
      '  AZ_RG -->|"Maps To"| GCP_RG',
      '  AZ_FUSE -->|"Auto-Park"| GCP_FUSE',
      '  AZ_FD -->|"Anycast"| GCP_ARMOR',
      '  GCP_RG -->|"Groups"| RG0',
      '  GCP_FUSE -->|"Guards"| RG0',
      '  GCP_ARMOR -->|"Shields"| RG0',
    ].join('\n');

    const stage4MermaidDsl = [
      'flowchart LR',
      '  subgraph HYPER_EDGE["1. Alibaba & Huawei Hyperscale"]',
      '    PTS["11.11 PTS + MSE Sentinel QPS Shedder"]',
      '    CEN["Alibaba CEN + Global Accelerator QoS"]',
      '  end',
      '  subgraph HYPER_COMPUTE["2. Fractional GPU & 2PC Mesh"]',
      '    VOLC["Huawei CCE Volcano 0.25x Fractional vGPU"]',
      '    RMQ["RocketMQ 5.0 2PC + Nacos Zero-Restart"]',
      '  end',
      '  subgraph HYPER_DATA["3. HTAP Clone & NOC Command Wall"]',
      `    HTAP["PolarDB/GaussDB -> AlloyDB 1.6s Clone"]`,
      `    NOC["DataV / Astro NOC (${activeRegions.length} Active Regions)"]`,
      '  end',
      '  PTS -->|"25k QPS Gate"| VOLC',
      '  CEN -->|"Gold QoS Slice"| RMQ',
      '  VOLC -->|"Inference"| NOC',
      '  RMQ -->|"2PC Escrow"| HTAP',
    ].join('\n');

    const stage5MermaidDsl = [
      'flowchart LR',
      '  subgraph PROPOSAL["1. Live Infrastructure Telemetry"]',
      `    INV["${projectId}: ${vms.length} VMs · ${vpcs.length} VPCs · ${secrets.length} Secrets"]`,
      `    PERIM["${openAdminFirewalls.length} Open Admin Firewalls · ${principals.length} Principals"]`,
      '  end',
      '  subgraph COUNCIL["2. 10-Persona Architecture Board"]',
      '    ARCH["(01) Cloud Architect & (04) NetOps"]',
      '    SEC["(05) DevSecOps & (07) SRE Commander"]',
      '    FIN["(08) DBRE, (09) FinOps & (10) K8s Platform"]',
      '  end',
      '  subgraph VERDICT["3. Pre-Flight Verdict & Remediation"]',
      '    GATE["5-Gate Pre-Flight Quota, IAM & CIDR Signoff"]',
      '  end',
      '  INV -->|"Audits Topology"| ARCH',
      '  PERIM -->|"Scans Exposure"| SEC',
      '  INV -->|"Sizes Burn"| FIN',
      '  ARCH -->|"Approves"| GATE',
      '  SEC -->|"Locks IAP"| GATE',
      '  FIN -->|"Right-Sizes"| GATE',
    ].join('\n');

    const multicloudParityTf = `# ============================================================================
# CloudPulse 2026 · Wave 7 Multi-Cloud (AWS / Azure / Alibaba) -> GCP Terraform Bridge
# Project: ${projectId} · Active Regions: ${activeRegions.join(', ')}
# Live Telemetry: ${principals.length} IAM Principals · ${vms.length} VMs · ${secrets.length} Secrets · ${vpcs.length} VPCs
# ============================================================================

terraform {
  required_version = ">= 1.5.0"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = ">= 6.12.0"
    }
  }
}

# 1. Azure Resource Group Parity -> Google Cloud Resource Manager Tag Key & Value
resource "google_tags_tag_key" "azure_resource_group_key" {
  parent      = "projects/${projectId}"
  short_name  = "resource_group"
  description = "Azure-style Resource Group lifecycle & cost attribution boundary"
}

resource "google_tags_tag_value" "rg_prod_core" {
  parent      = google_tags_tag_key.azure_resource_group_key.id
  short_name  = "rg-${projectId}-${activeRegions[0] || 'us-central1'}"
  description = "Primary regional workload group (${avgCfePct}% Carbon-Free Energy)"
}

# 2. Azure Front Door / AWS ALB + WAF Parity -> Global Cloud Armor Edge Policy
resource "google_compute_security_policy" "multicloud_frontdoor_waf" {
  name        = "${projectId}-frontdoor-waf-armor"
  project     = "${projectId}"
  description = "OWASP Top-10 + 11.11 MSE Sentinel QPS Rate-Limiting Gate"

  rule {
    action   = "throttle"
    priority = 1000
    match {
      versioned_expr = "SRC_IPS_V1"
      config {
        src_ip_ranges = ["*"]
      }
    }
    rate_limit_options {
      conform_action = "allow"
      exceed_action  = "deny(429)"
      enforce_on_key = "IP"
      rate_limit_threshold {
        count        = 600
        interval_sec = 60
      }
    }
  }

  rule {
    action   = "allow"
    priority = 2147483647
    match {
      versioned_expr = "SRC_IPS_V1"
      config {
        src_ip_ranges = ["*"]
      }
    }
  }
}`;

    const globalBackboneYaml = `# ============================================================================
# CloudPulse 2026 · Global Subsea Backbone, Cross-Region Anycast & CEN QoS Spec
# Project: ${projectId} · Active Regions: ${activeRegions.join(', ')} (${avgCfePct}% Avg CFE)
# ============================================================================
apiVersion: networking.gke.io/v1
kind: MultiClusterIngress
metadata:
  name: ${projectId}-global-subsea-anycast
  namespace: default
  annotations:
    networking.gke.io/security-policy: "${projectId}-frontdoor-waf-armor"
    cloudpulse.google.com/subsea-backbone-tier: "PREMIUM_TIER_ANYCAST"
    cloudpulse.google.com/active-regions: "${activeRegions.join(',')}"
    cloudpulse.google.com/carbon-free-energy-pct: "${avgCfePct}%"
spec:
  template:
    spec:
      backend:
        serviceName: ${projectId}-multi-region-svc
        servicePort: 443`;

    const gcloud591RunbookSh = `#!/usr/bin/env bash
# ============================================================================
# CloudPulse 2026 · Google Cloud SDK 591.0.0 [GA/BETA/ALPHA] & Multi-Cloud Parity Runbook
# Project: ${projectId}
# ============================================================================
set -euo pipefail

PROJECT_ID="${projectId}"
PRIMARY_REGION="${activeRegions[0] || 'us-central1'}"

echo "[1/4] Auditing IAM Policy bindings (AWS IAM Simulator parity - ${principals.length} live principals)..."
gcloud projects get-iam-policy "\${PROJECT_ID}" --format="table(bindings.role,bindings.members)"

echo "[2/4] Inspecting VPC Firewall perimeter & 0.0.0.0/0 exposure (${openPublicFirewalls.length} public rules)..."
gcloud compute firewall-rules list --project="\${PROJECT_ID}" --format="table(name,network,direction,sourceRanges.list(),allowed[].map().firewall_rule().list())"

echo "[3/4] Querying recent Cloud Audit Logs (AWS CloudTrail Lake parity - ${auditEvents.length} recent events)..."
gcloud logging read 'logName:"cloudaudit.googleapis.com"' --project="\${PROJECT_ID}" --limit=10 --format="table(timestamp,protoPayload.serviceName,protoPayload.methodName,protoPayload.authenticationInfo.principalEmail)"

echo "[4/4] Verifying SDK 591.0.0 Cloud Quotas & Enabled Service APIs (${enabledApis.length} enabled APIs)..."
gcloud beta quotas info list --project="\${PROJECT_ID}" --service=compute.googleapis.com --limit=10 || true`;

    const stages = [
      {
        id: 'STAGE_1_GLOBAL_SUBSEA_BACKBONE',
        stepNumber: 1,
        title: '1. 40-Region Subsea Backbone, Firewall X-Ray & Carbon CFE',
        shortTitle: 'Global Subsea Map',
        targetTab: 'GLOBAL_MAP',
        secondaryTab: 'VPC_NETWORKS',
        secondaryLabel: 'Open VPC & Firewall Perimeter Studio',
        status: openAdminFirewalls.length > 0 ? 'ACTION_RECOMMENDED' : 'OPTIMAL',
        metricBadge: `${activeRegions.length} Active Region(s) · ${avgCfePct}% CFE · ${firewalls.length} Firewalls`,
        summary: `Project "${projectId}" spans ${activeRegions.length} active region(s) (${activeRegions.join(', ')}) averaging ${avgCfePct}% Carbon-Free Energy across ${vpcs.length} VPC(s), ${vms.length} Compute VM(s), and ${firewalls.length} firewall rule(s) (${openAdminFirewalls.length} exposing admin ports 22/3389 to 0.0.0.0/0).`,
        cliCmd: `gcloud compute firewall-rules list --project=${projectId}`,
        mermaidDsl: stage1MermaidDsl,
        stageItems: [
          ...activeRegions.slice(0, 2).map((reg) => ({
            kind: `Active GCP Region (${REGION_CFE_MAP[reg] || 68}% CFE)`,
            name: `${reg} Subsea Fiber Node`,
            meta: `${vms.filter((v) => v.region === reg).length} VM(s) · ${buckets.filter((b) => b.location === reg).length} Bucket(s) · Great-Circle RTT Ready`,
            targetTab: 'GLOBAL_MAP',
          })),
          ...firewalls.slice(0, 3).map((fw) => ({
            kind: fw.exposesAdmin
              ? 'Public Admin Firewall (0.0.0.0/0)'
              : fw.isPublic
              ? 'Public Web Firewall (0.0.0.0/0)'
              : 'Internal VPC Firewall Rule',
            name: fw.name,
            meta: `Click to trace ${fw.protocol.toUpperCase()}:${fw.ports} on Global Map Firewall X-Ray`,
            targetTab: 'GLOBAL_MAP',
            globalMapXRay: {
              ruleName: fw.name,
              vpcName: fw.network,
              protocol: fw.protocol,
              port: Number(String(fw.ports).split(',')[0]) || 22,
              sourceRanges: fw.isPublic ? ['0.0.0.0/0'] : ['10.128.0.0/9'],
            },
          })),
          {
            kind: 'Cross-Region Carbon & GPU Teleporter',
            name: 'Compare 40 Regions CFE% & GPU SKUs',
            meta: 'Open Cross-Region Teleporter in Innovation Lab',
            targetTab: 'INNOVATION_LAB',
            subTab: 'TELEPORT_DIFF',
          },
        ],
      },
      {
        id: 'STAGE_2_AWS_PARITY_BRIDGE',
        stepNumber: 2,
        title: '2. AWS to GCP Parity Bridge (IAM Sim, S3 Presigned, SSM & CloudTrail)',
        shortTitle: 'AWS Parity Bridge',
        targetTab: 'AWS_AZURE_PARITY',
        targetSubTab: 'IAM_SIMULATOR',
        secondaryTab: 'SOVEREIGN_STUDIO',
        secondarySubTab: 'IAM_SURGEON',
        secondaryLabel: 'Autonomous IAM Surgeon',
        status: 'OPTIMAL',
        metricBadge: `${principals.length} IAM · ${vms.length} SSM VMs · ${auditEvents.length} CloudTrail`,
        summary: `1:1 AWS-to-GCP control plane for "${projectId}": test ${principals.length} live IAM principal(s) in the AWS IAM Policy Simulator, run zero-key fleet commands across ${vms.length} Compute VM(s) (${vms.map((v) => v.name).join(', ') || 'ready'}), rotate ${secrets.length} Secret Manager secret(s), and query ${auditEvents.length} live Cloud Audit Log event(s).`,
        cliCmd: `gcloud projects get-iam-policy ${projectId}`,
        mermaidDsl: stage2MermaidDsl,
        stageItems: [
          {
            kind: 'AWS IAM Policy Simulator & Switch-Role',
            name: `Simulate ${principals.length} Live IAM Principals`,
            meta:
              principals.length > 0
                ? `Includes ${principals[0].email} (${principals[0].rolesCount} roles)`
                : 'Test permissions & Switch-Role impersonation',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'IAM_SIMULATOR',
          },
          {
            kind: 'AWS Systems Manager (SSM) Run Command',
            name:
              vms.length > 0
                ? `Target VM Fleet: ${vms.map((v) => `${v.name} (${v.zone})`).join(', ')}`
                : 'Zero-Key IAP & OS Config Fleet Runner',
            meta: `${vms.length} live Compute VM target(s) in ${projectId}`,
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'SSM_FLEET_COMMAND',
          },
          {
            kind: 'AWS CloudTrail Lake Time-Detective',
            name: `Query ${auditEvents.length} Live cloudaudit Events`,
            meta:
              auditEvents.length > 0
                ? `Latest: ${auditEvents[0].methodName}`
                : 'Inspect live control-plane & data-access events',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'CLOUDTRAIL_ACTIVITY_TIME_DETECTIVE',
          },
          {
            kind: 'AWS Secrets Manager / Key Vault Sync',
            name: `${secrets.length} Live Secret Manager Vault Items`,
            meta:
              secrets.length > 0
                ? `Secrets: ${secrets.slice(0, 3).map((s) => s.name).join(', ')}`
                : 'Configure 30-day cryptographic secret rotation',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'KEYVAULT_ROTATION',
          },
          {
            kind: 'AWS S3 Presigned URLs & Browser Upload',
            name: `${buckets.length} GCS Bucket(s) · V4 Cryptographic Signer`,
            meta: 'Generate time-bound V4 Signed / SAS URLs in 1 click',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'SAS_PRESIGNED',
          },
          {
            kind: 'AWS Bedrock & Azure AI Foundry Gateway',
            name: 'Multi-Model Router (Gemini 3.8 + Claude 3.7 + DLP)',
            meta: 'Prompt-injection shield + automatic model failover',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'BEDROCK_FOUNDRY_AI_GATEWAY',
          },
        ],
      },
      {
        id: 'STAGE_3_AZURE_ENTERPRISE_PARITY',
        stepNumber: 3,
        title: '3. Azure Enterprise Parity (Resource Groups, Spend Fuse & Front Door WAF)',
        shortTitle: 'Azure Governance',
        targetTab: 'AWS_AZURE_PARITY',
        targetSubTab: 'RESOURCE_GROUPS',
        secondaryTab: 'FINOPS',
        secondaryLabel: 'Open FinOps & Credit Guardian',
        status: 'OPTIMAL',
        metricBadge: `${synthesizedResourceGroups.length} Tag Group(s) · Spend Fuse · Front Door WAF`,
        summary: `Brings Azure's best governance primitives to "${projectId}": group resources by lifecycle (${synthesizedResourceGroups.map((g) => g.slug).join(', ')}), arm the Hard-Spend Stop-Loss Fuse, deploy a 1-Screen Global HTTPS Load Balancer + Cloud Armor WAF, and detect CloudFormation/ARM stack drift.`,
        cliCmd: `gcloud resource-manager tags keys list --parent=projects/${projectId}`,
        mermaidDsl: stage3MermaidDsl,
        stageItems: [
          {
            kind: 'Azure Resource Groups + RBAC + 1-Click Teardown',
            name: `Manage ${synthesizedResourceGroups.length} Logical Resource Group(s)`,
            meta: `Regions: ${activeRegions.join(', ')} · Cascade hibernate or teardown`,
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'RESOURCE_GROUPS',
          },
          {
            kind: 'Azure Cost Management Stop-Loss Fuse',
            name: 'Hard-Spend Kill-Switch Fuse (80% / 95% / 100%)',
            meta: 'Auto-cap Cloud Run & stop VMs before budget overrun',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'SPEND_FUSE',
          },
          {
            kind: 'Azure Front Door / AWS ALB + WAF Wizard',
            name: '1-Screen Global Anycast HTTPS LB + Cloud Armor',
            meta: 'Collapses 7 GCP networking steps into 1 atomic deploy',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'GLOBAL_LB_WIZARD',
          },
          {
            kind: 'CloudFormation / Azure ARM Stack Drift',
            name: 'Snapshot Live Project State & Detect Drift',
            meta: '1-click rollback when out-of-band console edits occur',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'CFN_ARM_STACKS',
          },
          {
            kind: 'Route 53 / Azure Front Door Traffic Manager',
            name: 'Weighted Geo-Proximity DNS & Health Failover',
            meta: 'US / EU / APAC traffic splitting with sub-second probe',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'ROUTE53_FRONTDOOR_TRAFFIC',
          },
          {
            kind: 'Azure Lighthouse & AWS RAM Cross-Project Share',
            name: 'Zero-Copy Shared VPC, BigQuery & Vertex AI Delegation',
            meta: 'Time-bound IAM Conditions across spoke projects',
            targetTab: 'AWS_AZURE_PARITY',
            subTab: 'RAM_LIGHTHOUSE_ORG_SHARING',
          },
        ],
      },
      {
        id: 'STAGE_4_ALIBABA_HUAWEI_HYPERSCALE',
        stepNumber: 4,
        title: '4. Alibaba & Huawei Hyperscale Parity (11.11 Surge, CEN QoS & vGPU)',
        shortTitle: 'Alibaba & Huawei',
        targetTab: 'ALIBABA_HUAWEI_PARITY',
        targetSubTab: 'ALIYUN_PTS_MSE_FLASH_SALE_SURGE',
        secondaryTab: 'GKE_STUDIO',
        secondaryLabel: 'GKE Autopilot & GPU Fleet',
        status: 'OPTIMAL',
        metricBadge: `8 Hyperscale Engines · 11.11 Surge · 0.25x vGPU`,
        summary: `Unlocks Alibaba Cloud (Aliyun) & Huawei Cloud hyperscale patterns on GCP for "${projectId}": 11.11 Singles-Day PTS + MSE Sentinel QPS Shedder, CEN + Global Accelerator DSCP QoS Slicer, PolarDB/GaussDB 1.6s HTAP Clone, Huawei CCE Volcano 0.25x Fractional vGPU, RocketMQ 2PC, Nacos Wasm Mesh, and DataV NOC Wall.`,
        cliCmd: `gcloud compute networks list --project=${projectId}`,
        mermaidDsl: stage4MermaidDsl,
        stageItems: [
          {
            kind: 'Alibaba PTS + MSE Sentinel Surge Engine',
            name: "11.11 Singles' Day Flash-Sale QPS Shedder",
            meta: 'Warm min-instances + graceful HTTP 429 waiting-room queue',
            targetTab: 'ALIBABA_HUAWEI_PARITY',
            subTab: 'ALIYUN_PTS_MSE_FLASH_SALE_SURGE',
          },
          {
            kind: 'Alibaba CEN + Global Accelerator QoS Slicer',
            name: 'Cross-Border Anycast Bandwidth & DSCP Slicer',
            meta: '50% Gold Payment · 35% Silver API · 15% Bronze Replication',
            targetTab: 'ALIBABA_HUAWEI_PARITY',
            subTab: 'ALIYUN_CEN_GA_BANDWIDTH_PACKAGE',
          },
          {
            kind: 'PolarDB & Huawei GaussDB Serverless HTAP',
            name: '1.6-Second Copy-on-Write Database Clone & Read Pool',
            meta: 'Zero-ETL OLTP + Columnar HTAP scaling on AlloyDB / Cloud SQL',
            targetTab: 'ALIBABA_HUAWEI_PARITY',
            subTab: 'POLARDB_GAUSSDB_HTAP_TIME_TRAVEL',
          },
          {
            kind: 'Huawei CCE Volcano & Alibaba PAI vGPU Pool',
            name: '0.25x Fractional GPU Slicing (4 LLMs per Physical GPU)',
            meta: 'Cut AI inference GPU burn by up to -72% on GKE',
            targetTab: 'ALIBABA_HUAWEI_PARITY',
            subTab: 'HUAWEI_CCE_MODELARTS_AI_POOL',
          },
          {
            kind: 'RocketMQ 5.0 2PC & Nacos + Higress Config Mesh',
            name: 'Transactional Half-Messages & Zero-Restart Wasm Push',
            meta: 'Distributed escrow sagas + sub-second gray header routing',
            targetTab: 'ALIBABA_HUAWEI_PARITY',
            subTab: 'ALIYUN_ROCKETMQ_TRANSACTIONAL_DELAY',
          },
          {
            kind: 'DataV / Huawei Astro Digital-Twin NOC Wall',
            name: `Live Multi-Region NOC Wall (${activeRegions.join(', ')})`,
            meta: 'Real-time fiber RTT, audit velocity & subsea cut drill',
            targetTab: 'ALIBABA_HUAWEI_PARITY',
            subTab: 'HUAWEI_DATAV_NOC_COMMAND_WALL',
          },
        ],
      },
      {
        id: 'STAGE_5_TEN_PERSONA_COUNCIL',
        stepNumber: 5,
        title: '5. 10-Persona Enterprise Architecture Council & Pre-Flight War-Room',
        shortTitle: '10-Persona Board',
        targetTab: 'INNOVATION_LAB',
        targetSubTab: 'FIVE_PERSONA_COUNCIL',
        secondaryTab: 'STARTUP_10X',
        secondaryLabel: 'Startup 10X Scale Radar',
        status: 'OPTIMAL',
        metricBadge: `10 Personas · 5-Gate Pre-Flight · Live C4 Graph`,
        summary: `Convenes all 10 specialized principal engineering personas against "${projectId}"'s live state (${vms.length} VMs, ${vpcs.length} VPCs, ${firewalls.length} firewalls, ${secrets.length} secrets): Cloud Architect, Cloud Engineer, Data Engineer, NetOps, DevSecOps, AI/MLOps, SRE Commander, DBRE, FinOps, and K8s Platform Engineer.`,
        cliCmd: `gcloud asset search-all-resources --scope=projects/${projectId} --page-size=20`,
        mermaidDsl: stage5MermaidDsl,
        stageItems: [
          {
            kind: 'Unified 10-Persona Architecture Review Board',
            name: 'Convene Full 10-Persona War-Room & C4 Diagram',
            meta: 'Cross-persona blast-radius signoff & executive scorecard',
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_COUNCIL',
          },
          {
            kind: 'Persona 01 & 04 · Cloud Architect + NetOps',
            name: 'SPOF Blast-Radius, 4-Hop Packet Tracer & IPAM Guard',
            meta: `Audits ${vpcs.length} VPC(s) & ${firewalls.length} firewall rule(s) in ${projectId}`,
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_NETOPS',
          },
          {
            kind: 'Persona 02 & 05 · Cloud Engineer + DevSecOps',
            name: '5-Gate Pre-Flight Validator, Escalation Graph & OIDC WIF',
            meta: `Audits ${principals.length} IAM principal(s) & ${secrets.length} secret(s)`,
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_DEVSECOPS',
          },
          {
            kind: 'Persona 03 & 08 · Data Engineer + DBRE',
            name: 'Column Lineage Guard, Lock-Tree & Zero-Downtime DDL',
            meta: 'BigQuery, Spanner, AlloyDB & Cloud SQL reliability suite',
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_DBRE',
          },
          {
            kind: 'Persona 06 & 10 · AI/MLOps + K8s Platform Engineer',
            name: 'Vertex Model Armor, Smart Router & K8s Pod Right-Sizer',
            meta: 'Prompt firewall + PDB scale-down blocker & STRICT mTLS',
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_PLATFORM_K8S',
          },
          {
            kind: 'Persona 07 & 09 · SRE Commander + FinOps Lead',
            name: '14.4x SLO Freeze Gate, Unit Economics & 3-Cloud Arbitrage',
            meta: `Avg regional carbon score: ${avgCfePct}% CFE`,
            targetTab: 'INNOVATION_LAB',
            subTab: 'FIVE_PERSONA_FINOPS_ENG',
          },
        ],
      },
      {
        id: 'STAGE_6_SDK_591_FRONTIER_TERRAFORM',
        stepNumber: 6,
        title: '6. gcloud SDK 591.0.0 Frontier Lab, Quantum Nexus & Multi-Cloud .tf',
        shortTitle: 'SDK 591.0.0 & .tf',
        targetTab: 'INNOVATION_LAB',
        targetSubTab: 'GCLOUD_ALPHA_BETA',
        openArtifactTab: 'MULTICLOUD_PARITY_TF',
        secondaryTab: 'INNOVATION_LAB',
        secondarySubTab: 'TERRAFORM',
        secondaryLabel: 'Open Reverse-Terraform Exporter',
        status: 'OPTIMAL',
        metricBadge: `SDK 591.0.0 · ${enabledApis.length} APIs · Multi-Cloud .tf`,
        summary: `Executes Google Cloud SDK 591.0.0 [GA/BETA/ALPHA] capabilities across "${projectId}" (${enabledApis.length} enabled APIs) and synthesizes ready-to-apply Multi-Cloud Parity Terraform HCL (multicloud_aws_azure_to_gcp.tf), Global Subsea Anycast YAML, and CLI verification runbooks.`,
        cliCmd: `gcloud beta quotas info list --project=${projectId} --service=compute.googleapis.com --limit=10`,
        mermaidDsl: null,
        stageItems: [
          {
            kind: 'Multi-Cloud Parity Terraform Blueprint',
            name: 'multicloud_aws_azure_to_gcp.tf (Tags + Cloud Armor WAF)',
            meta: 'Click to inspect & download synthesized Terraform 1.5+ HCL',
            targetTab: 'INNOVATION_LAB',
            openArtifactTab: 'MULTICLOUD_PARITY_TF',
          },
          {
            kind: '[GA/BETA/ALPHA] gcloud SDK 591.0.0 Frontier Lab',
            name: 'Worker Pools, Model Armor, PAM JIT, Lustre & Quotas',
            meta: `${enabledApis.length} live enabled GCP APIs in ${projectId}`,
            targetTab: 'INNOVATION_LAB',
            subTab: 'GCLOUD_ALPHA_BETA',
          },
          {
            kind: '2026 Quantum Nexus (5-in-1 Resilience Suite)',
            name: 'Causal Blast-Radius, State Rollback & PR Shadow Previews',
            meta: 'Open Quantum Nexus in 2026 Innovation Lab',
            targetTab: 'INNOVATION_LAB',
            subTab: 'QUANTUM_NEXUS',
          },
          {
            kind: 'Full Project Reverse-Terraform + imports.tf',
            name: `Codify ${vms.length} VMs, ${vpcs.length} VPCs & ${secrets.length} Secrets into HCL`,
            meta: 'Zero-downtime Terraform 1.5+ import{} generator',
            targetTab: 'INNOVATION_LAB',
            subTab: 'TERRAFORM',
          },
        ],
      },
    ];

    return res.json({
      projectId,
      generatedAt: new Date().toISOString(),
      latencyMs: Date.now() - startMs,
      counts: {
        activeRegions: activeRegions.length,
        avgCfePct,
        vpcs: vpcs.length,
        firewalls: firewalls.length,
        openAdminFirewalls: openAdminFirewalls.length,
        vms: vms.length,
        buckets: buckets.length,
        secrets: secrets.length,
        principals: principals.length,
        auditEvents: auditEvents.length,
        enabledApis: enabledApis.length,
        resourceGroups: synthesizedResourceGroups.length,
      },
      stages,
      artifacts: {
        multicloudParityTf,
        globalBackboneYaml,
        gcloud591RunbookSh,
      },
    });
  } catch (err) {
    return res.status(500).json({
      error:
        err.response?.data?.error?.message ||
        err.message ||
        'Failed to synthesize Wave 7 Global Multi-Cloud Parity, Subsea Backbone & 2026 Frontier blueprint.',
    });
  }
});
}
