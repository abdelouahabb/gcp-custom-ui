/**
 * CloudPulse 2026 — M4 Org-Level Policy Inheritance & BigQuery Billing Export Engine
 * Pure, zero-I/O deterministic logic for:
 *  1. Strict BigQuery Billing Export table reference validation (zero SQL injection)
 *  2. Google Cloud Org Policy v2 inheritance & 8-constraint guardrail scoring
 *  3. Multi-project BigQuery Billing Export (gcp_billing_export_v1) CUD/SUD/SKU rollup
 */

const BILLING_TABLE_REF_RE =
  /^[a-zA-Z0-9_-]{1,128}\.[a-zA-Z0-9_]{1,128}\.[a-zA-Z0-9_]{1,127}\*?$/;

const FORBIDDEN_SQL_TOKENS_RE = /(\s|['"`;]|--|\/\*|\*\/|\\)/;

export const CRITICAL_ORG_CONSTRAINTS = [
  {
    id: 'iam.disableServiceAccountKeyCreation',
    title: 'Disable Service Account Key Creation',
    category: 'IAM',
    type: 'BOOLEAN',
    severity: 'CRITICAL',
    canTriggerDeployBlock: false,
    canTriggerIamBlock: true,
    blockReason:
      'Blocks creating new long-lived JSON service account keys; workloads must use Workload Identity Federation or attached SAs.',
    recommendedSummary: 'Enforce boolean constraint to eliminate static JSON key exfiltration risk.',
  },
  {
    id: 'compute.vmExternalIpAccess',
    title: 'Restrict VM External IP Access',
    category: 'NETWORK',
    type: 'LIST',
    severity: 'HIGH',
    canTriggerDeployBlock: true,
    canTriggerIamBlock: false,
    blockReason:
      'Blocks provisioning GCE VMs or GKE nodes with public external IPs unless explicitly allow-listed.',
    recommendedSummary: 'Deny external IPs by default (denyAll) and route egress through Cloud NAT.',
  },
  {
    id: 'storage.uniformBucketLevelAccess',
    title: 'Enforce Uniform Bucket-Level Access (UBLA)',
    category: 'STORAGE',
    type: 'BOOLEAN',
    severity: 'HIGH',
    canTriggerDeployBlock: true,
    canTriggerIamBlock: false,
    blockReason:
      'Blocks creating Cloud Storage buckets with legacy fine-grained ACLs; requires IAM-only Uniform Bucket-Level Access.',
    recommendedSummary: 'Enforce UBLA on all new buckets to prevent accidental public object ACLs.',
  },
  {
    id: 'sql.restrictPublicIp',
    title: 'Restrict Cloud SQL Public IP',
    category: 'DATABASE',
    type: 'BOOLEAN',
    severity: 'HIGH',
    canTriggerDeployBlock: true,
    canTriggerIamBlock: false,
    blockReason:
      'Blocks creating Cloud SQL instances with public IPv4 addresses; requires Private Service Connect or VPC peering.',
    recommendedSummary: 'Enforce private-only Cloud SQL networking across all environments.',
  },
  {
    id: 'gcp.resourceLocations',
    title: 'Restrict Resource Locations (Data Residency)',
    category: 'SOVEREIGNTY',
    type: 'LIST',
    severity: 'MEDIUM',
    canTriggerDeployBlock: true,
    canTriggerIamBlock: false,
    blockReason:
      'Blocks deploying GCP resources outside approved sovereign regions or multi-regions.',
    recommendedSummary: 'Restrict resource creation to approved regional value groups (e.g., in:eu-locations or in:us-locations).',
  },
  {
    id: 'compute.requireShieldedVm',
    title: 'Require Shielded VMs',
    category: 'COMPUTE',
    type: 'BOOLEAN',
    severity: 'MEDIUM',
    canTriggerDeployBlock: true,
    canTriggerIamBlock: false,
    blockReason:
      'Blocks launching GCE instances without Shielded VM (vTPM + Integrity Monitoring) enabled.',
    recommendedSummary: 'Enforce Shielded VMs to protect against rootkits and boot-level persistence.',
  },
  {
    id: 'iam.allowedPolicyMemberDomains',
    title: 'Domain-Restricted IAM Sharing',
    category: 'IAM',
    type: 'LIST',
    severity: 'CRITICAL',
    canTriggerDeployBlock: false,
    canTriggerIamBlock: true,
    blockReason:
      'Blocks granting IAM roles to principals outside approved Cloud Identity / Workspace customer IDs (including allUsers).',
    recommendedSummary: 'Allow only organization customer IDs in IAM policy bindings.',
  },
  {
    id: 'run.allowedIngress',
    title: 'Restrict Cloud Run Public Ingress',
    category: 'SERVERLESS',
    type: 'LIST',
    severity: 'HIGH',
    canTriggerDeployBlock: true,
    canTriggerIamBlock: false,
    blockReason:
      'Blocks deploying Cloud Run services with disallowed ingress settings (e.g. unrestricted public "all" ingress).',
    recommendedSummary: 'Restrict Cloud Run ingress to internal or internal-and-cloud-load-balancing.',
  },
];

function round2(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

function round1(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 10) / 10;
}

function sanitizeId(raw, fallback = 'YOUR_PROJECT_ID') {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '');
  return cleaned || fallback;
}

/**
 * Strictly validates a BigQuery billing export table reference:
 * `<project>.<dataset>.<table>` (wildcard `*` allowed in table suffix only).
 * Rejects spaces, quotes, semicolons, backticks, `--`, `/*`, and any SQL injection payloads.
 */
export function validateBillingTableRef(rawRef) {
  if (typeof rawRef !== 'string') {
    return {
      valid: false,
      tableRef: '',
      error: 'Billing table reference must be a non-empty string (project.dataset.table).',
    };
  }
  const trimmed = rawRef.trim();
  if (!trimmed) {
    return {
      valid: false,
      tableRef: '',
      error: 'Billing table reference is required (e.g. billing-proj.billing_export.gcp_billing_export_v1_*).',
    };
  }
  if (FORBIDDEN_SQL_TOKENS_RE.test(trimmed)) {
    return {
      valid: false,
      tableRef: '',
      error:
        'Invalid billing table reference: spaces, quotes, backticks, semicolons, and SQL comment tokens are forbidden.',
    };
  }
  if (!BILLING_TABLE_REF_RE.test(trimmed)) {
    return {
      valid: false,
      tableRef: '',
      error:
        'Billing table reference must strictly match <project>.<dataset>.<table> (alphanumeric, _, -, and * in table name only).',
    };
  }
  const [projectId, datasetId, tableId] = trimmed.split('.');
  return {
    valid: true,
    tableRef: trimmed,
    projectId,
    datasetId,
    tableId,
  };
}

function normalizeConstraintId(rawName) {
  const s = String(rawName || '').trim();
  if (!s) return '';
  const policyIdx = s.lastIndexOf('/policies/');
  const afterPolicy = policyIdx >= 0 ? s.slice(policyIdx + '/policies/'.length) : s;
  return afterPolicy.replace(/^constraints\//, '');
}

function normalizeAncestry(ancestry = [], projectId = '') {
  const items = Array.isArray(ancestry) ? ancestry : [];
  const normalized = items
    .map((entry) => {
      const res = entry?.resourceId || entry || {};
      const type = String(res.type || '').toLowerCase();
      const id = String(res.id || '').trim();
      if (!type || !id) return null;
      return { type, id };
    })
    .filter(Boolean);

  // Cloud Resource Manager v1 getAncestry returns leaf-to-root (project -> folder -> org).
  // Normalize to root-to-leaf: organization -> folder(s) -> project.
  const orgs = normalized.filter((n) => n.type === 'organization');
  const folders = normalized.filter((n) => n.type === 'folder').reverse();
  const projects = normalized.filter((n) => n.type === 'project');

  if (projects.length === 0 && projectId) {
    projects.push({ type: 'project', id: projectId });
  }

  const ordered = [...orgs, ...folders, ...projects];
  return {
    chain: ordered,
    organizationId: orgs[0]?.id || null,
    folderIds: folders.map((f) => f.id),
    hasOrganization: orgs.length > 0,
  };
}

function evaluateSingleConstraint(constraintDef, policy) {
  if (!policy) {
    return {
      status: 'UNPROTECTED',
      inheritedFromParent: false,
      ruleCount: 0,
      summary: 'No project or inherited Org Policy found for this constraint.',
    };
  }

  const spec = policy.spec || {};
  const rules = Array.isArray(spec.rules) ? spec.rules : [];
  const inheritedFromParent = Boolean(spec.inheritFromParent);

  if (spec.reset === true) {
    return {
      status: 'UNPROTECTED',
      inheritedFromParent: false,
      ruleCount: rules.length,
      summary: 'Policy spec is explicitly reset (reverts to Google default).',
    };
  }

  // Handle Org Policy v1 fallback shape if present
  if (rules.length === 0) {
    if (policy.booleanPolicy?.enforced === true) {
      return {
        status: 'ENFORCED',
        inheritedFromParent,
        ruleCount: 1,
        summary: 'Enforced via booleanPolicy.',
      };
    }
    if (policy.listPolicy) {
      const lp = policy.listPolicy;
      if (lp.allValues === 'DENY') {
        return {
          status: 'ENFORCED',
          inheritedFromParent,
          ruleCount: 1,
          summary: 'Enforced via listPolicy (DENY all).',
        };
      }
      if (
        (Array.isArray(lp.allowedValues) && lp.allowedValues.length > 0) ||
        (Array.isArray(lp.deniedValues) && lp.deniedValues.length > 0)
      ) {
        return {
          status: 'ENFORCED',
          inheritedFromParent,
          ruleCount: 1,
          summary: `Enforced via listPolicy (${(lp.allowedValues || []).length} allowed / ${(lp.deniedValues || []).length} denied).`,
        };
      }
    }
    return {
      status: 'UNPROTECTED',
      inheritedFromParent,
      ruleCount: 0,
      summary: 'Policy exists with zero active enforcement rules.',
    };
  }

  if (constraintDef.type === 'BOOLEAN') {
    const unconditionalEnforced = rules.some((r) => r?.enforce === true && !r?.condition);
    const unconditionalDisabled = rules.some((r) => r?.enforce === false && !r?.condition);
    const conditionalEnforced = rules.some((r) => r?.enforce === true && Boolean(r?.condition));

    if (unconditionalEnforced && !unconditionalDisabled) {
      return {
        status: 'ENFORCED',
        inheritedFromParent,
        ruleCount: rules.length,
        summary: `Enforced unconditionally (${rules.length} rule${rules.length === 1 ? '' : 's'}).`,
      };
    }
    if (conditionalEnforced || (unconditionalEnforced && unconditionalDisabled)) {
      return {
        status: 'PARTIAL_RULES',
        inheritedFromParent,
        ruleCount: rules.length,
        summary: `Conditionally enforced via CEL tag/resource rule (${rules.length} rule${rules.length === 1 ? '' : 's'}).`,
      };
    }
    return {
      status: 'UNPROTECTED',
      inheritedFromParent,
      ruleCount: rules.length,
      summary: 'Constraint is explicitly set to enforce=false.',
    };
  }

  // LIST constraint evaluation
  let hasUnconditionalDenyAll = false;
  let hasUnconditionalAllowAll = false;
  let hasUnconditionalValues = false;
  let hasConditionalRestriction = false;
  let allowedCount = 0;
  let deniedCount = 0;

  for (const r of rules) {
    const isConditional = Boolean(r?.condition);
    const allowed = Array.isArray(r?.values?.allowedValues) ? r.values.allowedValues : [];
    const denied = Array.isArray(r?.values?.deniedValues) ? r.values.deniedValues : [];
    allowedCount += allowed.length;
    deniedCount += denied.length;

    if (r?.denyAll === true) {
      if (isConditional) hasConditionalRestriction = true;
      else hasUnconditionalDenyAll = true;
    } else if (r?.allowAll === true) {
      if (!isConditional) hasUnconditionalAllowAll = true;
    } else if (allowed.length > 0 || denied.length > 0) {
      if (isConditional) hasConditionalRestriction = true;
      else hasUnconditionalValues = true;
    }
  }

  if ((hasUnconditionalDenyAll || hasUnconditionalValues) && !hasUnconditionalAllowAll) {
    const detail = hasUnconditionalDenyAll
      ? 'denyAll enabled unconditionally'
      : `${allowedCount} allowed / ${deniedCount} denied value(s)`;
    return {
      status: 'ENFORCED',
      inheritedFromParent,
      ruleCount: rules.length,
      summary: `Enforced (${detail}).`,
    };
  }

  if (hasConditionalRestriction || (hasUnconditionalAllowAll && (hasUnconditionalDenyAll || hasUnconditionalValues))) {
    return {
      status: 'PARTIAL_RULES',
      inheritedFromParent,
      ruleCount: rules.length,
      summary: `Partially enforced via conditional or mixed rules (${rules.length} rule${rules.length === 1 ? '' : 's'}).`,
    };
  }

  return {
    status: 'UNPROTECTED',
    inheritedFromParent,
    ruleCount: rules.length,
    summary: hasUnconditionalAllowAll
      ? 'Policy allows all values (allowAll=true).'
      : 'No restricting list rules configured.',
  };
}

function buildRemediationSnippets(constraintDef, projectId, organizationId) {
  const safeProject = sanitizeId(projectId, 'YOUR_PROJECT_ID');
  const parentResource = organizationId
    ? `organizations/${sanitizeId(organizationId, 'YOUR_ORG_ID')}`
    : `projects/${safeProject}`;
  const policyName = `${parentResource}/policies/${constraintDef.id}`;
  const tfSlug = constraintDef.id.replace(/[^a-zA-Z0-9]+/g, '_').toLowerCase();

  if (constraintDef.type === 'BOOLEAN') {
    const gcloudCli = [
      `gcloud org-policies set-policy /dev/stdin <<'EOF'`,
      `name: ${policyName}`,
      `spec:`,
      `  rules:`,
      `    - enforce: true`,
      `EOF`,
    ].join('\n');

    const terraformHcl = [
      `resource "google_org_policy_policy" "${tfSlug}" {`,
      `  name   = "${policyName}"`,
      `  parent = "${parentResource}"`,
      ``,
      `  spec {`,
      `    rules {`,
      `      enforce = "TRUE"`,
      `    }`,
      `  }`,
      `}`,
    ].join('\n');

    return { gcloudCli, terraformHcl };
  }

  // LIST constraint default recommended policy snippet
  const listHints = {
    'compute.vmExternalIpAccess': { yaml: '      denyAll: true', tf: '      deny_all = "TRUE"' },
    'gcp.resourceLocations': {
      yaml: '      values:\n        allowedValues:\n          - "in:eu-locations"\n          - "in:us-locations"',
      tf: '      values {\n        allowed_values = ["in:eu-locations", "in:us-locations"]\n      }',
    },
    'iam.allowedPolicyMemberDomains': {
      yaml: '      values:\n        allowedValues:\n          - "C0xxxxxxx"',
      tf: '      values {\n        allowed_values = ["C0xxxxxxx"]\n      }',
    },
    'run.allowedIngress': {
      yaml: '      values:\n        allowedValues:\n          - "is:internal"\n          - "is:internal-and-cloud-load-balancing"',
      tf: '      values {\n        allowed_values = ["is:internal", "is:internal-and-cloud-load-balancing"]\n      }',
    },
  };

  const hint = listHints[constraintDef.id] || {
    yaml: '      denyAll: true',
    tf: '      deny_all = "TRUE"',
  };

  const gcloudCli = [
    `gcloud org-policies set-policy /dev/stdin <<'EOF'`,
    `name: ${policyName}`,
    `spec:`,
    `  rules:`,
    `    -`,
    hint.yaml,
    `EOF`,
  ].join('\n');

  const terraformHcl = [
    `resource "google_org_policy_policy" "${tfSlug}" {`,
    `  name   = "${policyName}"`,
    `  parent = "${parentResource}"`,
    ``,
    `  spec {`,
    `    rules {`,
    hint.tf,
    `    }`,
    `  }`,
    `}`,
  ].join('\n');

  return { gcloudCli, terraformHcl };
}

/**
 * Evaluates 8 critical GCP Org Policy constraints against live Org Policy v2 data
 * and project ancestry, returning compliance score, blocker analysis, and CLI/TF remediations.
 */
export function analyzeOrgPolicies({ policies = [], ancestry = [], projectId = '' } = {}) {
  const safeProject = sanitizeId(projectId, 'unknown-project');
  const ancestryInfo = normalizeAncestry(ancestry, safeProject);
  const policyList = Array.isArray(policies) ? policies : [];

  const policyMap = new Map();
  for (const p of policyList) {
    const cid = normalizeConstraintId(p?.name || p?.constraint);
    if (cid) policyMap.set(cid, p);
  }

  const criticalIds = new Set(CRITICAL_ORG_CONSTRAINTS.map((c) => c.id));
  let enforcedCount = 0;
  let partialCount = 0;
  let unprotectedCount = 0;

  const constraints = CRITICAL_ORG_CONSTRAINTS.map((def) => {
    const matchedPolicy = policyMap.get(def.id) || null;
    const evaluation = evaluateSingleConstraint(def, matchedPolicy);

    if (evaluation.status === 'ENFORCED') enforcedCount += 1;
    else if (evaluation.status === 'PARTIAL_RULES') partialCount += 1;
    else unprotectedCount += 1;

    const activeGuardrail = evaluation.status === 'ENFORCED' || evaluation.status === 'PARTIAL_RULES';
    const { gcloudCli, terraformHcl } = buildRemediationSnippets(
      def,
      safeProject,
      ancestryInfo.organizationId
    );

    return {
      ...def,
      status: evaluation.status,
      inheritedFromParent: evaluation.inheritedFromParent,
      ruleCount: evaluation.ruleCount,
      summary: evaluation.summary,
      activeDeployBlocker: activeGuardrail && def.canTriggerDeployBlock,
      activeIamBlocker: activeGuardrail && def.canTriggerIamBlock,
      policyName: matchedPolicy?.name || null,
      updateTime: matchedPolicy?.spec?.updateTime || null,
      gcloudCli,
      terraformHcl,
    };
  });

  const totalConstraints = constraints.length;
  const complianceScore =
    totalConstraints > 0
      ? Math.round(((enforcedCount + partialCount * 0.5) / totalConstraints) * 100)
      : 0;

  const deployBlockers = constraints
    .filter((c) => c.activeDeployBlocker)
    .map((c) => ({ id: c.id, title: c.title, status: c.status, reason: c.blockReason }));

  const iamBlockers = constraints
    .filter((c) => c.activeIamBlocker)
    .map((c) => ({ id: c.id, title: c.title, status: c.status, reason: c.blockReason }));

  const extraPoliciesCount = [...policyMap.keys()].filter((k) => !criticalIds.has(k)).length;

  return {
    projectId: safeProject,
    ancestry: ancestryInfo.chain,
    organizationId: ancestryInfo.organizationId,
    folderIds: ancestryInfo.folderIds,
    hasOrganization: ancestryInfo.hasOrganization,
    complianceScore,
    counts: {
      total: totalConstraints,
      enforced: enforcedCount,
      partial: partialCount,
      unprotected: unprotectedCount,
      activeBlockers: deployBlockers.length + iamBlockers.length,
    },
    deployBlockers,
    iamBlockers,
    constraints,
    rawPolicyCount: policyList.length,
    extraPoliciesCount,
  };
}

/**
 * Converts BigQuery REST `queries` response (`schema.fields` + `rows[].f[].v`)
 * into an array of plain objects keyed by column name.
 */
export function parseBigQueryQueryRows(bqResponse) {
  const fields = Array.isArray(bqResponse?.schema?.fields) ? bqResponse.schema.fields : [];
  const rawRows = Array.isArray(bqResponse?.rows) ? bqResponse.rows : [];
  if (fields.length === 0 || rawRows.length === 0) return [];

  return rawRows.map((row) => {
    const cells = Array.isArray(row?.f) ? row.f : [];
    const obj = {};
    for (let i = 0; i < fields.length; i += 1) {
      const name = fields[i]?.name || `col_${i}`;
      const type = String(fields[i]?.type || '').toUpperCase();
      const val = cells[i]?.v ?? null;
      if (val === null || val === undefined) {
        obj[name] = null;
      } else if (type === 'FLOAT' || type === 'FLOAT64' || type === 'NUMERIC' || type === 'BIGNUMERIC') {
        obj[name] = Number(val);
      } else if (type === 'INTEGER' || type === 'INT64') {
        obj[name] = Number(val);
      } else {
        obj[name] = val;
      }
    }
    return obj;
  });
}

function toSignedCredit(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n === 0) return 0;
  // GCP billing credits are negative; if caller passes positive credit magnitude, negate it
  return n > 0 ? -n : n;
}

/**
 * Aggregates real BigQuery Billing Export rows (`gcp_billing_export_v1`) into
 * gross spend, CUD/SUD/Promo credits, net spend, credit savings %, multi-project
 * rollup, service breakdown, top SKUs, and daily spend trend.
 */
export function summarizeBillingExportRows({ rows = [], billingTable = '' } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  let totalGross = 0;
  let totalCredits = 0;
  let totalCud = 0;
  let totalSud = 0;
  let totalPromo = 0;
  let currency = 'USD';

  const projectMap = new Map();
  const serviceMap = new Map();
  const skuMap = new Map();
  const dayMap = new Map();

  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    if (row.currency && typeof row.currency === 'string') {
      currency = row.currency;
    }

    const projectId = String(
      row.project_id ?? row.projectId ?? row.project?.id ?? '(unattributed)'
    ).trim() || '(unattributed)';
    const projectName = String(
      row.project_name ?? row.projectName ?? row.project?.name ?? projectId
    ).trim() || projectId;
    const service = String(
      row.service_description ?? row.service ?? row.service?.description ?? 'Unknown Service'
    ).trim() || 'Unknown Service';
    const sku = String(
      row.sku_description ?? row.sku ?? row.sku?.description ?? 'Unknown SKU'
    ).trim() || 'Unknown SKU';
    const usageDate = String(
      row.usage_date ?? row.usageDate ?? row.date ?? ''
    )
      .trim()
      .slice(0, 10);

    const gross = Number(row.gross_cost ?? row.grossCost ?? row.cost ?? 0) || 0;
    const cud = toSignedCredit(row.cud_credits ?? row.cudCredits ?? 0);
    const sud = toSignedCredit(row.sud_credits ?? row.sudCredits ?? 0);
    const promo = toSignedCredit(row.promo_credits ?? row.promoCredits ?? 0);

    const hasExplicitCreditsTotal =
      row.credits_total !== undefined || row.creditsTotal !== undefined || row.credits !== undefined;
    const credits = hasExplicitCreditsTotal
      ? toSignedCredit(row.credits_total ?? row.creditsTotal ?? row.credits ?? 0)
      : cud + sud + promo;

    const net = gross + credits;

    totalGross += gross;
    totalCredits += credits;
    totalCud += cud;
    totalSud += sud;
    totalPromo += promo;

    // Project rollup
    if (!projectMap.has(projectId)) {
      projectMap.set(projectId, {
        projectId,
        projectName,
        grossCost: 0,
        credits: 0,
        netCost: 0,
        cudCredits: 0,
        sudCredits: 0,
        promoCredits: 0,
      });
    }
    const pAgg = projectMap.get(projectId);
    pAgg.grossCost += gross;
    pAgg.credits += credits;
    pAgg.netCost += net;
    pAgg.cudCredits += cud;
    pAgg.sudCredits += sud;
    pAgg.promoCredits += promo;

    // Service rollup
    if (!serviceMap.has(service)) {
      serviceMap.set(service, { service, grossCost: 0, credits: 0, netCost: 0 });
    }
    const sAgg = serviceMap.get(service);
    sAgg.grossCost += gross;
    sAgg.credits += credits;
    sAgg.netCost += net;

    // SKU rollup
    const skuKey = `${service}::${sku}`;
    if (!skuMap.has(skuKey)) {
      skuMap.set(skuKey, { sku, service, grossCost: 0, credits: 0, netCost: 0 });
    }
    const kAgg = skuMap.get(skuKey);
    kAgg.grossCost += gross;
    kAgg.credits += credits;
    kAgg.netCost += net;

    // Daily trend
    if (usageDate) {
      if (!dayMap.has(usageDate)) {
        dayMap.set(usageDate, { date: usageDate, grossCost: 0, credits: 0, netCost: 0 });
      }
      const dAgg = dayMap.get(usageDate);
      dAgg.grossCost += gross;
      dAgg.credits += credits;
      dAgg.netCost += net;
    }
  }

  const totalGrossCost = round2(totalGross);
  const roundedCredits = round2(totalCredits);
  const totalNetCost = round2(totalGross + totalCredits);
  const creditSavingsMagnitude = Math.abs(roundedCredits);
  const creditSavingsPct =
    totalGrossCost > 0 ? round1((creditSavingsMagnitude / totalGrossCost) * 100) : 0;

  const byProject = [...projectMap.values()]
    .map((p) => {
      const g = round2(p.grossCost);
      const c = round2(p.credits);
      const n = round2(p.netCost);
      return {
        projectId: p.projectId,
        projectName: p.projectName,
        grossCost: g,
        credits: c,
        netCost: n,
        cudCredits: round2(p.cudCredits),
        sudCredits: round2(p.sudCredits),
        promoCredits: round2(p.promoCredits),
        savingsPct: g > 0 ? round1((Math.abs(c) / g) * 100) : 0,
        sharePct: totalNetCost > 0 ? round1((n / totalNetCost) * 100) : 0,
      };
    })
    .sort((a, b) => b.netCost - a.netCost || b.grossCost - a.grossCost);

  const byService = [...serviceMap.values()]
    .map((s) => {
      const n = round2(s.netCost);
      return {
        service: s.service,
        grossCost: round2(s.grossCost),
        credits: round2(s.credits),
        netCost: n,
        sharePct: totalNetCost > 0 ? round1((n / totalNetCost) * 100) : 0,
      };
    })
    .sort((a, b) => b.netCost - a.netCost || b.grossCost - a.grossCost);

  const topSkus = [...skuMap.values()]
    .map((k) => ({
      sku: k.sku,
      service: k.service,
      grossCost: round2(k.grossCost),
      credits: round2(k.credits),
      netCost: round2(k.netCost),
    }))
    .sort((a, b) => b.netCost - a.netCost || b.grossCost - a.grossCost)
    .slice(0, 20);

  const dailyTrend = [...dayMap.values()]
    .map((d) => ({
      date: d.date,
      grossCost: round2(d.grossCost),
      credits: round2(d.credits),
      netCost: round2(d.netCost),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    billingTable: String(billingTable || ''),
    currency,
    rowCount: list.length,
    projectCount: byProject.length,
    totalGrossCost,
    totalCredits: roundedCredits,
    totalNetCost,
    creditSavingsPct,
    creditBreakdown: {
      cud: round2(totalCud),
      sud: round2(totalSud),
      promo: round2(totalPromo),
      other: round2(totalCredits - (totalCud + totalSud + totalPromo)),
    },
    byProject,
    byService,
    topSkus,
    dailyTrend,
  };
}
