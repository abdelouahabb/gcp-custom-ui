import { redactSecretsDeep } from './lib/securityGuards.js';

export const TRACKED_RESOURCE_TYPES = Object.freeze([
  'google_compute_instance',
  'google_storage_bucket',
  'google_cloud_run_v2_service',
  'google_sql_database_instance',
  'google_container_cluster',
  'google_compute_firewall',
]);

const TRACKED_TYPE_SET = new Set(TRACKED_RESOURCE_TYPES);

const RESOURCE_TYPE_LABELS = Object.freeze({
  google_compute_instance: 'Compute VM',
  google_storage_bucket: 'Cloud Storage Bucket',
  google_cloud_run_v2_service: 'Cloud Run Service',
  google_sql_database_instance: 'Cloud SQL Instance',
  google_container_cluster: 'GKE Cluster',
  google_compute_firewall: 'VPC Firewall Rule',
});

function shortTail(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const parts = s.split('/');
  return parts[parts.length - 1] || s;
}

function normalizeStringList(arr) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map((v) => String(v || '').trim()).filter(Boolean))].sort();
}

function normalizeIngress(val) {
  const raw = String(val || '').trim().toUpperCase();
  if (!raw) return 'INGRESS_TRAFFIC_ALL';
  if (raw.startsWith('INGRESS_TRAFFIC_')) return raw;
  if (raw === 'ALL') return 'INGRESS_TRAFFIC_ALL';
  if (raw === 'INTERNAL') return 'INGRESS_TRAFFIC_INTERNAL_ONLY';
  if (raw === 'INTERNAL_LOAD_BALANCER') return 'INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER';
  return raw;
}

function sanitizeHclIdentifier(name) {
  const cleaned = String(name || 'resource')
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return 'imported_resource';
  return /^[0-9]/.test(cleaned) ? `r_${cleaned}` : cleaned;
}

function escapeHclString(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\$\{/g, '$${')
    .replace(/%\{/g, '%%{');
}

function escapeShellSingleArg(str) {
  return `'${String(str ?? '').replace(/'/g, "'\\''")}'`;
}

function escapeShellDoubleArg(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`')
    .replace(/\r/g, '')
    .replace(/\n/g, '');
}

function formatIndexKey(indexKey) {
  if (indexKey === undefined || indexKey === null) return '';
  if (typeof indexKey === 'number') return `[${indexKey}]`;
  return `["${String(indexKey).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`;
}

function extractStateLocation(tfType, attrs) {
  switch (tfType) {
    case 'google_compute_instance':
      return shortTail(attrs.zone);
    case 'google_storage_bucket':
      return String(attrs.location || '').trim().toUpperCase();
    case 'google_cloud_run_v2_service':
      return shortTail(attrs.location);
    case 'google_sql_database_instance':
      return shortTail(attrs.region);
    case 'google_container_cluster':
      return shortTail(attrs.location);
    case 'google_compute_firewall':
      return 'global';
    default:
      return shortTail(attrs.location || attrs.region || attrs.zone);
  }
}

function extractStateTrackedAttributes(tfType, attrs) {
  switch (tfType) {
    case 'google_compute_instance':
      return {
        machineType: shortTail(attrs.machine_type),
        status: String(attrs.current_status || attrs.desired_status || 'RUNNING').toUpperCase(),
        location: shortTail(attrs.zone),
        deletionProtection: Boolean(attrs.deletion_protection),
      };
    case 'google_storage_bucket':
      return {
        location: String(attrs.location || '').trim().toUpperCase(),
        storageClass: String(attrs.storage_class || 'STANDARD').trim().toUpperCase(),
        uniformBucketLevelAccess: Boolean(attrs.uniform_bucket_level_access),
        publicAccessPrevention: String(attrs.public_access_prevention || 'inherited').trim().toLowerCase(),
      };
    case 'google_cloud_run_v2_service':
      return {
        location: shortTail(attrs.location),
        ingress: normalizeIngress(attrs.ingress),
      };
    case 'google_sql_database_instance': {
      const settingsObj = Array.isArray(attrs.settings) ? attrs.settings[0] || {} : attrs.settings || {};
      return {
        location: shortTail(attrs.region),
        databaseVersion: String(attrs.database_version || '').trim().toUpperCase(),
        tier: String(settingsObj.tier || '').trim(),
        deletionProtection: Boolean(attrs.deletion_protection),
      };
    }
    case 'google_container_cluster': {
      const rcObj = Array.isArray(attrs.release_channel)
        ? attrs.release_channel[0] || {}
        : attrs.release_channel || {};
      return {
        location: shortTail(attrs.location),
        releaseChannel: String(rcObj.channel || '').trim().toUpperCase(),
        network: shortTail(attrs.network || 'default'),
      };
    }
    case 'google_compute_firewall':
      return {
        location: 'global',
        network: shortTail(attrs.network || 'default'),
        direction: String(attrs.direction || 'INGRESS').trim().toUpperCase(),
        priority: Number.isFinite(Number(attrs.priority)) ? Number(attrs.priority) : 1000,
        disabled: Boolean(attrs.disabled),
        sourceRanges: normalizeStringList(attrs.source_ranges),
      };
    default:
      return {};
  }
}

/**
 * Parse a Terraform State v4 JSON payload (string or object) and extract
 * tracked managed GCP resources with secret/password attributes sanitized via redactSecretsDeep.
 */
export function parseTerraformStateV4(stateJson) {
  let parsed = stateJson;
  if (typeof stateJson === 'string') {
    const trimmed = stateJson.trim();
    if (!trimmed) {
      return {
        ok: false,
        error: 'Terraform state JSON is empty.',
        version: null,
        terraformVersion: null,
        serial: null,
        lineage: null,
        resources: [],
        totalManagedCount: 0,
        unsupportedCount: 0,
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (err) {
      return {
        ok: false,
        error: `Invalid Terraform state JSON: ${err.message}`,
        version: null,
        terraformVersion: null,
        serial: null,
        lineage: null,
        resources: [],
        totalManagedCount: 0,
        unsupportedCount: 0,
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Terraform state must be a JSON object.',
      version: null,
      terraformVersion: null,
      serial: null,
      lineage: null,
      resources: [],
      totalManagedCount: 0,
      unsupportedCount: 0,
    };
  }

  const version = Number.isFinite(Number(parsed.version)) ? Number(parsed.version) : null;
  const terraformVersion = parsed.terraform_version ? String(parsed.terraform_version) : null;
  const serial = Number.isFinite(Number(parsed.serial)) ? Number(parsed.serial) : null;
  const lineage = parsed.lineage ? String(parsed.lineage) : null;

  const rawResources = Array.isArray(parsed.resources) ? parsed.resources : [];
  const resources = [];
  let totalManagedCount = 0;
  let unsupportedCount = 0;

  for (const res of rawResources) {
    if (!res || typeof res !== 'object') continue;
    const mode = String(res.mode || 'managed').toLowerCase();
    if (mode !== 'managed') continue;
    totalManagedCount += 1;

    const tfType = String(res.type || '').trim();
    const tfName = String(res.name || '').trim();
    const modulePath = res.module ? String(res.module).trim() : null;

    if (!TRACKED_TYPE_SET.has(tfType)) {
      unsupportedCount += 1;
      continue;
    }

    const instances = Array.isArray(res.instances) ? res.instances : [];
    for (const inst of instances) {
      if (!inst || typeof inst !== 'object') continue;
      const rawAttrs =
        inst.attributes && typeof inst.attributes === 'object'
          ? inst.attributes
          : inst.attributes_flat && typeof inst.attributes_flat === 'object'
            ? inst.attributes_flat
            : {};

      // Sanitize every attribute deeply before storing or returning
      const sanitizedAttributes = redactSecretsDeep(rawAttrs);
      const resourceName =
        String(sanitizedAttributes.name || '').trim() ||
        shortTail(sanitizedAttributes.id);

      if (!resourceName) continue;

      const modPrefix = modulePath ? `${modulePath}.` : '';
      const idxSuffix = formatIndexKey(inst.index_key);
      const tfAddress = `${modPrefix}${tfType}.${tfName}${idxSuffix}`;
      const location = extractStateLocation(tfType, sanitizedAttributes);
      const trackedAttributes = redactSecretsDeep(
        extractStateTrackedAttributes(tfType, sanitizedAttributes)
      );

      resources.push({
        tfAddress,
        tfType,
        tfName,
        module: modulePath,
        resourceTypeLabel: RESOURCE_TYPE_LABELS[tfType] || tfType,
        resourceName,
        project: sanitizedAttributes.project ? String(sanitizedAttributes.project) : null,
        location,
        trackedAttributes,
        sanitizedAttributes,
      });
    }
  }

  return {
    ok: true,
    version,
    terraformVersion,
    serial,
    lineage,
    resources,
    totalManagedCount,
    unsupportedCount,
  };
}

/**
 * Parse a Terraform remote state `.tflock` JSON object/string.
 * Computes lock age in minutes, flags stale locks (>30m by default),
 * and generates a safe `terraform force-unlock <ID>` CLI command.
 */
export function parseTerraformLock(lockJson, { nowMs = Date.now(), staleThresholdMinutes = 30 } = {}) {
  if (!lockJson) {
    return {
      locked: false,
      id: null,
      operation: null,
      info: null,
      who: null,
      version: null,
      created: null,
      path: null,
      ageMinutes: null,
      isStale: false,
      staleThresholdMinutes,
      forceUnlockCli: null,
    };
  }

  let parsed = lockJson;
  if (typeof lockJson === 'string') {
    const trimmed = lockJson.trim();
    if (!trimmed) {
      return {
        locked: false,
        id: null,
        operation: null,
        info: null,
        who: null,
        version: null,
        created: null,
        path: null,
        ageMinutes: null,
        isStale: false,
        staleThresholdMinutes,
        forceUnlockCli: null,
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return {
        locked: false,
        parseError: 'Malformed .tflock JSON payload',
        id: null,
        operation: null,
        info: null,
        who: null,
        version: null,
        created: null,
        path: null,
        ageMinutes: null,
        isStale: false,
        staleThresholdMinutes,
        forceUnlockCli: null,
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      locked: false,
      id: null,
      operation: null,
      info: null,
      who: null,
      version: null,
      created: null,
      path: null,
      ageMinutes: null,
      isStale: false,
      staleThresholdMinutes,
      forceUnlockCli: null,
    };
  }

  const rawId = String(parsed.ID ?? parsed.id ?? '').trim();
  if (!rawId) {
    return {
      locked: false,
      id: null,
      operation: null,
      info: null,
      who: null,
      version: null,
      created: null,
      path: null,
      ageMinutes: null,
      isStale: false,
      staleThresholdMinutes,
      forceUnlockCli: null,
    };
  }

  const safeId = rawId.replace(/[^a-zA-Z0-9._:-]/g, '');
  const created = parsed.Created ? String(parsed.Created).trim() : null;
  let ageMinutes = null;
  if (created) {
    const createdMs = Date.parse(created);
    if (Number.isFinite(createdMs)) {
      ageMinutes = Math.max(0, Math.round(((nowMs - createdMs) / 60000) * 10) / 10);
    }
  }

  const isStale = ageMinutes !== null && ageMinutes > staleThresholdMinutes;
  const forceUnlockCli = safeId ? `terraform force-unlock ${safeId}` : null;

  return {
    locked: true,
    id: safeId || rawId,
    operation: parsed.Operation ? String(parsed.Operation) : 'OperationTypeApply',
    info: parsed.Info ? String(parsed.Info) : '',
    who: parsed.Who ? String(parsed.Who) : 'unknown',
    version: parsed.Version ? String(parsed.Version) : null,
    created,
    path: parsed.Path ? String(parsed.Path) : null,
    ageMinutes,
    isStale,
    staleThresholdMinutes,
    forceUnlockCli,
  };
}

/**
 * Normalize raw live Google Cloud REST API responses into the same canonical
 * shape as `parseTerraformStateV4` so `computeClickOpsDrift` can diff them cleanly.
 */
export function normalizeLiveGcpResources({
  vms = [],
  buckets = [],
  cloudRunServices = [],
  sqlInstances = [],
  gkeClusters = [],
  firewalls = [],
  projectId = '',
} = {}) {
  const out = [];

  // 1. Compute Engine VMs
  for (const vm of Array.isArray(vms) ? vms : []) {
    if (!vm || !vm.name) continue;
    const zone = shortTail(vm.zone);
    out.push({
      tfType: 'google_compute_instance',
      resourceTypeLabel: RESOURCE_TYPE_LABELS.google_compute_instance,
      resourceName: String(vm.name),
      project: projectId || null,
      location: zone,
      trackedAttributes: {
        machineType: shortTail(vm.machineType),
        status: String(vm.status || 'RUNNING').toUpperCase(),
        location: zone,
        deletionProtection: Boolean(vm.deletionProtection),
      },
    });
  }

  // 2. Cloud Storage Buckets
  for (const b of Array.isArray(buckets) ? buckets : []) {
    if (!b || !b.name) continue;
    const loc = String(b.location || '').trim().toUpperCase();
    const ubla = Boolean(
      b.iamConfiguration?.uniformBucketLevelAccess?.enabled ??
        b.uniformBucketLevelAccess
    );
    const pap = String(
      b.iamConfiguration?.publicAccessPrevention ||
        b.publicAccessPrevention ||
        'inherited'
    )
      .trim()
      .toLowerCase();
    out.push({
      tfType: 'google_storage_bucket',
      resourceTypeLabel: RESOURCE_TYPE_LABELS.google_storage_bucket,
      resourceName: String(b.name),
      project: projectId || null,
      location: loc,
      trackedAttributes: {
        location: loc,
        storageClass: String(b.storageClass || 'STANDARD').trim().toUpperCase(),
        uniformBucketLevelAccess: ubla,
        publicAccessPrevention: pap,
      },
    });
  }

  // 3. Cloud Run v2 Services
  for (const svc of Array.isArray(cloudRunServices) ? cloudRunServices : []) {
    if (!svc || !svc.name) continue;
    // Cloud Run v2 name format: projects/{project}/locations/{location}/services/{service}
    const nameStr = String(svc.name);
    const parts = nameStr.split('/');
    const shortName = parts[parts.length - 1] || nameStr;
    const locIdx = parts.indexOf('locations');
    const loc = locIdx >= 0 && parts[locIdx + 1] ? parts[locIdx + 1] : shortTail(svc.location);
    out.push({
      tfType: 'google_cloud_run_v2_service',
      resourceTypeLabel: RESOURCE_TYPE_LABELS.google_cloud_run_v2_service,
      resourceName: shortName,
      project: projectId || null,
      location: loc,
      trackedAttributes: {
        location: loc,
        ingress: normalizeIngress(svc.ingress),
      },
    });
  }

  // 4. Cloud SQL Instances
  for (const sql of Array.isArray(sqlInstances) ? sqlInstances : []) {
    if (!sql || !sql.name) continue;
    const region = shortTail(sql.region);
    out.push({
      tfType: 'google_sql_database_instance',
      resourceTypeLabel: RESOURCE_TYPE_LABELS.google_sql_database_instance,
      resourceName: String(sql.name),
      project: projectId || null,
      location: region,
      trackedAttributes: {
        location: region,
        databaseVersion: String(sql.databaseVersion || '').trim().toUpperCase(),
        tier: String(sql.settings?.tier || '').trim(),
        deletionProtection: Boolean(sql.settings?.deletionProtectionEnabled),
      },
    });
  }

  // 5. GKE Clusters
  for (const cluster of Array.isArray(gkeClusters) ? gkeClusters : []) {
    if (!cluster || !cluster.name) continue;
    const loc = shortTail(cluster.location || cluster.zone);
    out.push({
      tfType: 'google_container_cluster',
      resourceTypeLabel: RESOURCE_TYPE_LABELS.google_container_cluster,
      resourceName: String(cluster.name),
      project: projectId || null,
      location: loc,
      trackedAttributes: {
        location: loc,
        releaseChannel: String(cluster.releaseChannel?.channel || '').trim().toUpperCase(),
        network: shortTail(cluster.network || 'default'),
      },
    });
  }

  // 6. VPC Firewalls
  for (const fw of Array.isArray(firewalls) ? firewalls : []) {
    if (!fw || !fw.name) continue;
    out.push({
      tfType: 'google_compute_firewall',
      resourceTypeLabel: RESOURCE_TYPE_LABELS.google_compute_firewall,
      resourceName: String(fw.name),
      project: projectId || null,
      location: 'global',
      trackedAttributes: {
        location: 'global',
        network: shortTail(fw.network || 'default'),
        direction: String(fw.direction || 'INGRESS').trim().toUpperCase(),
        priority: Number.isFinite(Number(fw.priority)) ? Number(fw.priority) : 1000,
        disabled: Boolean(fw.disabled),
        sourceRanges: normalizeStringList(fw.sourceRanges),
      },
    });
  }

  return out;
}

function buildImportId(tfType, resourceName, location, projectId) {
  const proj = projectId || '<PROJECT_ID>';
  const loc = location || 'us-central1';
  switch (tfType) {
    case 'google_compute_instance':
      return `projects/${proj}/zones/${loc}/instances/${resourceName}`;
    case 'google_storage_bucket':
      return `${proj}/${resourceName}`;
    case 'google_cloud_run_v2_service':
      return `projects/${proj}/locations/${loc}/services/${resourceName}`;
    case 'google_sql_database_instance':
      return `projects/${proj}/instances/${resourceName}`;
    case 'google_container_cluster':
      return `projects/${proj}/locations/${loc}/clusters/${resourceName}`;
    case 'google_compute_firewall':
      return `projects/${proj}/global/firewalls/${resourceName}`;
    default:
      return `${proj}/${resourceName}`;
  }
}

function valuesEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, idx) => String(v) === String(b[idx]));
  }
  if (typeof a === 'boolean' || typeof b === 'boolean') {
    return Boolean(a) === Boolean(b);
  }
  if (typeof a === 'number' || typeof b === 'number') {
    return Number(a) === Number(b);
  }
  return String(a ?? '').trim().toUpperCase() === String(b ?? '').trim().toUpperCase();
}

function diffAttributes(stateAttrs = {}, liveAttrs = {}) {
  const diffs = [];
  const keys = new Set([...Object.keys(stateAttrs || {}), ...Object.keys(liveAttrs || {})]);
  for (const key of keys) {
    const sv = stateAttrs[key];
    const lv = liveAttrs[key];
    // Skip empty/unset optional attributes when both are empty
    const sEmpty = sv === undefined || sv === null || sv === '' || (Array.isArray(sv) && sv.length === 0);
    const lEmpty = lv === undefined || lv === null || lv === '' || (Array.isArray(lv) && lv.length === 0);
    if (sEmpty && lEmpty) continue;
    // Skip when state didn't track a field that's empty in state unless boolean
    if (typeof sv !== 'boolean' && sEmpty && !lEmpty && key === 'releaseChannel') continue;
    if (!valuesEqual(sv, lv)) {
      diffs.push({
        attribute: key,
        stateValue: sv,
        liveValue: lv,
      });
    }
  }
  return diffs;
}

function formatAttrValue(v) {
  if (Array.isArray(v)) return v.length ? v.join(', ') : '[]';
  if (v === null || v === undefined || v === '') return '—';
  return String(v);
}

function buildMatchKey(tfType, resourceName) {
  return `${String(tfType || '').trim()}::${String(resourceName || '').trim().toLowerCase()}`;
}

/**
 * Diff Terraform `.tfstate` resources against live GCP resources into:
 *  - CLICK_OPS_DRIFT
 *  - UNMANAGED_SHADOW (with Terraform 1.5+ `import {}` HCL + CLI)
 *  - ORPHANED_STATE (with `terraform state rm` + `terraform plan -refresh-only` CLI)
 *  - IN_SYNC
 *
 * Also computes `driftScorePct` (IaC coverage %) and compiles
 * `reconciliationTf` and `prDriftReportMd`.
 */
export function computeClickOpsDrift({
  stateResources = [],
  liveResources = [],
  projectId = '',
  stateMeta = null,
  lockInfo = null,
} = {}) {
  const liveByKey = new Map();
  for (const live of Array.isArray(liveResources) ? liveResources : []) {
    if (!live?.tfType || !live?.resourceName) continue;
    const key = buildMatchKey(live.tfType, live.resourceName);
    liveByKey.set(key, live);
  }

  const matchedLiveKeys = new Set();
  const items = [];
  const usedImportAddresses = new Set();
  for (const st of Array.isArray(stateResources) ? stateResources : []) {
    if (st?.tfAddress) usedImportAddresses.add(st.tfAddress);
  }

  // 1. Evaluate every resource in .tfstate against live GCP
  for (const st of Array.isArray(stateResources) ? stateResources : []) {
    if (!st?.tfType || !st?.resourceName) continue;
    const key = buildMatchKey(st.tfType, st.resourceName);
    const live = liveByKey.get(key);

    if (!live) {
      const orphanAddr = st.tfAddress || `${st.tfType}.${st.resourceName}`;
      items.push({
        id: `orphan::${st.tfAddress || key}`,
        category: 'ORPHANED_STATE',
        severity: 'HIGH',
        tfType: st.tfType,
        resourceTypeLabel: st.resourceTypeLabel || RESOURCE_TYPE_LABELS[st.tfType] || st.tfType,
        resourceName: st.resourceName,
        location: st.location || 'global',
        tfAddress: st.tfAddress || `${st.tfType}.${sanitizeHclIdentifier(st.resourceName)}`,
        stateAttributes: st.trackedAttributes || {},
        liveAttributes: null,
        diffs: [],
        remediation: {
          summary: 'Resource exists in .tfstate but was deleted out-of-band in GCP.',
          stateRmCli: `terraform state rm ${escapeShellSingleArg(orphanAddr)}`,
          refreshOnlyCli: 'terraform plan -refresh-only',
        },
      });
      continue;
    }

    matchedLiveKeys.add(key);
    const diffs = diffAttributes(st.trackedAttributes, live.trackedAttributes);

    if (diffs.length > 0) {
      const driftAddr = st.tfAddress || `${st.tfType}.${sanitizeHclIdentifier(st.resourceName)}`;
      items.push({
        id: `drift::${st.tfAddress || key}`,
        category: 'CLICK_OPS_DRIFT',
        severity: diffs.some((d) =>
          ['uniformBucketLevelAccess', 'publicAccessPrevention', 'ingress', 'sourceRanges', 'disabled'].includes(
            d.attribute
          )
        )
          ? 'CRITICAL'
          : 'HIGH',
        tfType: st.tfType,
        resourceTypeLabel: st.resourceTypeLabel || RESOURCE_TYPE_LABELS[st.tfType] || st.tfType,
        resourceName: st.resourceName,
        location: live.location || st.location || 'global',
        tfAddress: driftAddr,
        stateAttributes: st.trackedAttributes || {},
        liveAttributes: live.trackedAttributes || {},
        diffs,
        remediation: {
          summary: `${diffs.length} live attribute(s) drifted from .tfstate via Console/CLI click-ops.`,
          refreshOnlyCli: `terraform plan -target=${escapeShellSingleArg(driftAddr)} -refresh-only`,
          applyCli: `terraform apply -target=${escapeShellSingleArg(driftAddr)}`,
        },
      });
    } else {
      items.push({
        id: `sync::${st.tfAddress || key}`,
        category: 'IN_SYNC',
        severity: 'INFO',
        tfType: st.tfType,
        resourceTypeLabel: st.resourceTypeLabel || RESOURCE_TYPE_LABELS[st.tfType] || st.tfType,
        resourceName: st.resourceName,
        location: live.location || st.location || 'global',
        tfAddress: st.tfAddress || `${st.tfType}.${sanitizeHclIdentifier(st.resourceName)}`,
        stateAttributes: st.trackedAttributes || {},
        liveAttributes: live.trackedAttributes || {},
        diffs: [],
        remediation: {
          summary: 'Live GCP resource matches .tfstate cleanly.',
        },
      });
    }
  }

  // 2. Any live resource not in .tfstate is UNMANAGED_SHADOW
  for (const live of Array.isArray(liveResources) ? liveResources : []) {
    if (!live?.tfType || !live?.resourceName) continue;
    const key = buildMatchKey(live.tfType, live.resourceName);
    if (matchedLiveKeys.has(key)) continue;

    let baseIdent = sanitizeHclIdentifier(live.resourceName);
    let suggestedTfAddress = `${live.tfType}.${baseIdent}`;
    let suffix = 2;
    while (usedImportAddresses.has(suggestedTfAddress)) {
      suggestedTfAddress = `${live.tfType}.${baseIdent}_${suffix}`;
      suffix += 1;
    }
    usedImportAddresses.add(suggestedTfAddress);

    const importId = buildImportId(live.tfType, live.resourceName, live.location, projectId);
    const importBlockHcl = [
      'import {',
      `  to = ${suggestedTfAddress}`,
      `  id = "${escapeHclString(importId)}"`,
      '}',
    ].join('\n');
    const importCli = `terraform import ${suggestedTfAddress} "${escapeShellDoubleArg(importId)}"`;

    items.push({
      id: `shadow::${key}`,
      category: 'UNMANAGED_SHADOW',
      severity: 'MEDIUM',
      tfType: live.tfType,
      resourceTypeLabel: live.resourceTypeLabel || RESOURCE_TYPE_LABELS[live.tfType] || live.tfType,
      resourceName: live.resourceName,
      location: live.location || 'global',
      tfAddress: null,
      suggestedTfAddress,
      importId,
      importBlockHcl,
      importCli,
      stateAttributes: null,
      liveAttributes: live.trackedAttributes || {},
      diffs: [],
      remediation: {
        summary: 'Live GCP resource exists outside Terraform state (created via Console/gcloud click-ops).',
        importBlockHcl,
        importCli,
      },
    });
  }

  // Order: CLICK_OPS_DRIFT -> UNMANAGED_SHADOW -> ORPHANED_STATE -> IN_SYNC
  const categoryRank = {
    CLICK_OPS_DRIFT: 0,
    UNMANAGED_SHADOW: 1,
    ORPHANED_STATE: 2,
    IN_SYNC: 3,
  };
  items.sort((a, b) => {
    const r = (categoryRank[a.category] ?? 9) - (categoryRank[b.category] ?? 9);
    if (r !== 0) return r;
    return `${a.tfType}.${a.resourceName}`.localeCompare(`${b.tfType}.${b.resourceName}`);
  });

  const driftedItems = items.filter((i) => i.category === 'CLICK_OPS_DRIFT');
  const shadowItems = items.filter((i) => i.category === 'UNMANAGED_SHADOW');
  const orphanedItems = items.filter((i) => i.category === 'ORPHANED_STATE');
  const inSyncItems = items.filter((i) => i.category === 'IN_SYNC');

  const totalLiveCount = (Array.isArray(liveResources) ? liveResources : []).length;
  const totalStateCount = (Array.isArray(stateResources) ? stateResources : []).length;
  const denominator = totalLiveCount + orphanedItems.length;
  const driftScorePct =
    denominator === 0 ? 100 : Math.round((inSyncItems.length / denominator) * 100);

  // Compile reconciliation.tf (Terraform 1.5+ declarative import blocks)
  const tfLines = [
    '# ============================================================================',
    `# CloudPulse Terraform Click-Ops Reconciliation Plan (Project: ${projectId || 'unknown'})`,
    `# IaC Coverage: ${driftScorePct}% | Drifted: ${driftedItems.length} | Shadow: ${shadowItems.length} | Orphaned: ${orphanedItems.length}`,
    '# Apply workflow: terraform plan -generate-config-out=generated_resources.tf',
    '# ============================================================================',
    '',
  ];

  if (shadowItems.length > 0) {
    tfLines.push('# --- Unmanaged Shadow Resources (Terraform 1.5+ import {} blocks) ---');
    for (const s of shadowItems) {
      tfLines.push(s.importBlockHcl);
      tfLines.push('');
    }
  } else {
    tfLines.push('# No unmanaged shadow resources detected — no import {} blocks required.');
    tfLines.push('');
  }

  if (orphanedItems.length > 0) {
    tfLines.push('# --- Orphaned State Cleanup Commands (run in terminal) ---');
    for (const o of orphanedItems) {
      tfLines.push(`# ${o.remediation.stateRmCli}`);
    }
    tfLines.push('');
  }

  if (driftedItems.length > 0) {
    tfLines.push('# --- Click-Ops Drifted Resources (review before terraform apply) ---');
    for (const d of driftedItems) {
      const diffSummary = d.diffs
        .map((df) => `${df.attribute}: ${formatAttrValue(df.stateValue)} -> ${formatAttrValue(df.liveValue)}`)
        .join('; ');
      tfLines.push(`# ${d.tfAddress} (${diffSummary})`);
      tfLines.push(`#   ${d.remediation.refreshOnlyCli}`);
    }
    tfLines.push('');
  }

  const reconciliationTf = tfLines.join('\n');

  // Compile GitHub PR Markdown Drift Report
  const mdLines = [
    `# Terraform Remote State & Click-Ops Drift Report`,
    '',
    `- **Project**: \`${projectId || 'unknown'}\``,
    ...(stateMeta?.bucket && stateMeta?.object
      ? [`- **State Source**: \`gs://${stateMeta.bucket}/${stateMeta.object}\``]
      : ['- **State Source**: Uploaded / Pasted `.tfstate`']),
    ...(stateMeta?.terraformVersion ? [`- **Terraform Version**: \`${stateMeta.terraformVersion}\` (Serial \`${stateMeta.serial ?? 'n/a'}\`)`] : []),
    `- **IaC Coverage Score**: **${driftScorePct}%**`,
    '',
    '| Metric | Count |',
    '| :--- | ---: |',
    `| In Sync | ${inSyncItems.length} |`,
    `| Click-Ops Drifted | ${driftedItems.length} |`,
    `| Unmanaged Shadow Resources | ${shadowItems.length} |`,
    `| Orphaned State Entries | ${orphanedItems.length} |`,
    '',
  ];

  if (lockInfo?.locked) {
    mdLines.push(
      `> **WARNING: Active \`.tflock\` Detected${lockInfo.isStale ? ' (STALE >30m)' : ''}**`,
      `> - **Holder**: \`${lockInfo.who}\` (\`${lockInfo.operation}\`)`,
      `> - **Lock ID**: \`${lockInfo.id}\`${lockInfo.ageMinutes !== null ? ` · Age: ${lockInfo.ageMinutes}m` : ''}`,
      ...(lockInfo.forceUnlockCli ? [`> - **Force Unlock**: \`${lockInfo.forceUnlockCli}\``] : []),
      ''
    );
  }

  if (driftedItems.length > 0) {
    mdLines.push('## Click-Ops Drifted Resources', '');
    mdLines.push('| Terraform Address | Resource | Drifted Attributes (State -> Live GCP) |');
    mdLines.push('| :--- | :--- | :--- |');
    for (const d of driftedItems) {
      const diffStr = d.diffs
        .map((df) => `\`${df.attribute}\`: \`${formatAttrValue(df.stateValue)}\` -> \`${formatAttrValue(df.liveValue)}\``)
        .join('<br/>');
      mdLines.push(`| \`${d.tfAddress}\` | \`${d.resourceName}\` (${d.location}) | ${diffStr} |`);
    }
    mdLines.push('');
  }

  if (shadowItems.length > 0) {
    mdLines.push('## Unmanaged Shadow Resources (Click-Ops Created)', '');
    mdLines.push('| Type | Live Resource | Location | `terraform import` CLI |');
    mdLines.push('| :--- | :--- | :--- | :--- |');
    for (const s of shadowItems) {
      mdLines.push(`| \`${s.tfType}\` | \`${s.resourceName}\` | \`${s.location}\` | \`${s.importCli}\` |`);
    }
    mdLines.push('');
  }

  if (orphanedItems.length > 0) {
    mdLines.push('## Orphaned State Entries (Deleted Out-of-Band)', '');
    for (const o of orphanedItems) {
      mdLines.push(`- \`${o.tfAddress}\` (\`${o.resourceName}\`) — run \`${o.remediation.stateRmCli}\` or \`${o.remediation.refreshOnlyCli}\``);
    }
    mdLines.push('');
  }

  const prDriftReportMd = mdLines.join('\n');

  return {
    projectId,
    driftScorePct,
    summary: {
      inSyncCount: inSyncItems.length,
      driftedCount: driftedItems.length,
      shadowCount: shadowItems.length,
      orphanedCount: orphanedItems.length,
      totalLiveCount,
      totalStateCount,
      totalEvaluated: items.length,
    },
    items,
    reconciliationTf,
    prDriftReportMd,
  };
}
