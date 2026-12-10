// Hourly base pricing lookup (USD/hr) for real-time burn-rate estimation
export const VM_HOURLY_RATES = {
  'e2-micro': 0.0084,
  'e2-small': 0.0168,
  'e2-medium': 0.0335,
  'e2-standard-2': 0.067,
  'e2-standard-4': 0.134,
  'e2-standard-8': 0.268,
  'n2-standard-2': 0.0971,
  'n2-standard-4': 0.1942,
  'n2-standard-8': 0.3884,
  'c3-standard-4': 0.2088,
  'c4-standard-4': 0.235,
  't2a-standard-1': 0.0385,
  't2a-standard-2': 0.077,
  'g2-standard-4': 0.706,
  'g2-standard-8': 0.854,
  'a2-highgpu-1g': 3.673,
};

export function calculateLiveBurnRate(overview, vms = []) {
  const resources = overview?.resources || [];
  const cloudRunServices = overview?.cloudRunServices || [];
  const vpcs = overview?.vpcs || [];

  let hourlyTotal = 0;
  let computeHourly = 0;
  let residualHourly = 0;
  const breakdown = [];

  // 1. Compute Engine VMs
  const activeVms =
    vms.length > 0
      ? vms
      : resources.filter((r) => r.type === 'Compute Engine VM');

  activeVms.forEach((vm) => {
    const rawStatus = vm.details?.status || vm.status || 'RUNNING';
    const isRunning = rawStatus === 'RUNNING' || rawStatus === 'HEALTHY';
    const mType = vm.machineType || vm.details?.machineType || 'e2-micro';
    const isSpot = Boolean(vm.spotInstance || vm.details?.spotInstance);
    const baseHr = VM_HOURLY_RATES[mType] || 0.0335;
    const spotFactor = isSpot ? 0.32 : 1.0;
    const computeHr = isRunning ? baseHr * spotFactor : 0;
    const diskGb = Number(vm.diskSizeGb || vm.details?.diskSizeGb || 20);
    const diskHr = (diskGb * 0.1) / 730; // ~$0.10/GB-month pd-balanced (still billed when VM is STOPPED)
    const hasStaticIp = Boolean(
      vm.staticExternalIp || vm.details?.staticExternalIp
    );
    // GCP charges $0.010/hr (~$7.30/mo) for a reserved static IPv4 attached to a STOPPED VM
    const parkedStaticIpHr = !isRunning && hasStaticIp ? 0.01 : 0;
    const totalVmHr = computeHr + diskHr + parkedStaticIpHr;
    hourlyTotal += totalVmHr;
    computeHourly += computeHr;
    residualHourly += diskHr + parkedStaticIpHr;
    breakdown.push({
      name: vm.name,
      category: 'Compute VM',
      detail: `${mType}${isSpot ? ' (Spot -68%)' : ''} · ${
        isRunning
          ? `RUNNING (+${diskGb}GB Disk)`
          : `STOPPED (${diskGb}GB Disk still billed${
              hasStaticIp ? ' + $0.01/hr unused Static IP' : ''
            })`
      }`,
      hourly: totalVmHr,
      monthly: totalVmHr * 730,
    });
  });

  // 2. Cloud Run Services
  cloudRunServices.forEach((srv) => {
    const minInst = Number(srv.minInstances || 0);
    const hasGpu = Number(srv.gpuCount || 0) > 0;
    const gpuHr = hasGpu
      ? srv.gpuType === 'nvidia-rtx-pro-6000'
        ? 1.85
        : 0.67
      : 0;
    const cpuHr = Number(srv.cpu || 1) * 0.024;
    const memHr = (parseFloat(srv.memory || '0.5') || 0.5) * 0.0025;
    // If minInstances === 0, idle cost is $0.00/hr
    const instHr = minInst > 0 ? minInst * (cpuHr + memHr + gpuHr) : 0;
    hourlyTotal += instHr;
    computeHourly += instHr;
    breakdown.push({
      name: srv.name,
      category: 'Cloud Run',
      detail:
        minInst === 0
          ? `Scale-to-$0 (${
              srv.cpuIdle ? 'Request-based' : 'Instance-based'
            }${hasGpu ? ` · ${srv.gpuType}` : ''})`
          : `${minInst} Warm Instance(s) (${srv.cpu} vCPU, ${srv.memory}${
              hasGpu ? `, ${srv.gpuType}` : ''
            })`,
      hourly: instHr,
      monthly: instHr * 730,
    });
  });

  // 3. GKE Clusters
  const gkeClusters = resources.filter(
    (r) => r.type && r.type.includes('GKE')
  );
  gkeClusters.forEach((c) => {
    const gkeHr = 0.1; // $0.10/hr cluster management fee
    hourlyTotal += gkeHr;
    residualHourly += gkeHr;
    breakdown.push({
      name: c.name,
      category: 'GKE Cluster',
      detail: `${c.region} · ${c.storageClass || 'Kubernetes Control Plane'}`,
      hourly: gkeHr,
      monthly: gkeHr * 730,
    });
  });

  // 4. Cloud Storage Buckets (baseline metadata/storage estimate)
  const buckets = resources.filter((r) => r.type === 'Cloud Storage Bucket');
  buckets.forEach((b) => {
    const bHr = 0.00035; // ~$0.25/mo baseline
    hourlyTotal += bHr;
    residualHourly += bHr;
    breakdown.push({
      name: b.name,
      category: 'Cloud Storage',
      detail: `${b.region} · ${b.storageClass || 'STANDARD'} Object Storage`,
      hourly: bHr,
      monthly: bHr * 730,
    });
  });

  // 5. BigQuery Datasets
  const datasets = resources.filter((r) => r.type === 'BigQuery Dataset');
  datasets.forEach((d) => {
    breakdown.push({
      name: d.name,
      category: 'BigQuery Lakehouse',
      detail: `${d.region} · Serverless On-Demand SQL ($0.00 Idle)`,
      hourly: 0,
      monthly: 0,
    });
  });

  return {
    hourly: hourlyTotal,
    daily: hourlyTotal * 24,
    monthly: hourlyTotal * 730,
    computeHourly,
    computeMonthly: computeHourly * 730,
    residualHourly,
    residualMonthly: residualHourly * 730,
    breakdown,
    vpcCount: vpcs.length,
  };
}
