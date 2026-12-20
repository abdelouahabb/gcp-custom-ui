/**
 * Pure, deterministic GCP IAM "Why Did This Fail?" Error Parser
 * & Least-Privilege Role Recommender (zero I/O, 100% unit-testable).
 */

const LEAST_PRIVILEGE_MAP = [
  {
    match: /^storage\.objects\.(get|list)$/i,
    role: 'roles/storage.objectViewer',
    reason: 'Read-only access to Cloud Storage objects without bucket admin or delete rights.',
  },
  {
    match: /^storage\.objects\.(create|update|delete)$/i,
    role: 'roles/storage.objectUser',
    reason: 'Create, read, update, and delete objects without bucket IAM or retention admin rights.',
  },
  {
    match: /^storage\.buckets\./i,
    role: 'roles/storage.admin',
    reason: 'Required for bucket-level metadata/IAM operations; prefer scoping to a single bucket.',
  },
  {
    match: /^bigquery\.jobs\.create$/i,
    role: 'roles/bigquery.jobUser',
    reason: 'Allows running BigQuery queries/jobs in this project without granting access to datasets.',
  },
  {
    match: /^bigquery\.(tables|datasets)\.(get|list|getData)$/i,
    role: 'roles/bigquery.dataViewer',
    reason: 'Read-only access to BigQuery table data and metadata (no write/drop privileges).',
  },
  {
    match: /^bigquery\.(tables|datasets)\.(create|update|delete|updateData)$/i,
    role: 'roles/bigquery.dataEditor',
    reason: 'Read/write table data without project-wide BigQuery Admin privileges.',
  },
  {
    match: /^secretmanager\.versions\.access$/i,
    role: 'roles/secretmanager.secretAccessor',
    reason: 'Reads secret payload versions only — cannot modify, delete, or alter secret IAM.',
  },
  {
    match: /^aiplatform\.endpoints\.predict$/i,
    role: 'roles/aiplatform.user',
    reason: 'Invokes Vertex AI / Gemini models and endpoints without model/IAM administration.',
  },
  {
    match: /^run\.services\.(get|list)$/i,
    role: 'roles/run.viewer',
    reason: 'Read-only visibility into Cloud Run services and revisions.',
  },
  {
    match: /^run\.routes\.invoke$/i,
    role: 'roles/run.invoker',
    reason: 'Invokes private Cloud Run endpoints without deploy or configuration permissions.',
  },
  {
    match: /^run\.services\.(create|update|setIamPolicy)$/i,
    role: 'roles/run.developer',
    reason: 'Deploys and updates Cloud Run services without full IAM admin rights.',
  },
  {
    match: /^compute\.instances\.(get|list)$/i,
    role: 'roles/compute.viewer',
    reason: 'Read-only Compute Engine VM visibility.',
  },
  {
    match: /^compute\.instances\.(start|stop|reset|setMetadata|osLogin)/i,
    role: 'roles/compute.instanceAdmin.v1',
    reason: 'Manages Compute Engine VM lifecycle without VPC firewall or org-wide admin rights.',
  },
  {
    match: /^iam\.serviceAccounts\.actAs$/i,
    role: 'roles/iam.serviceAccountUser',
    reason: 'Allows attaching a Service Account to a workload (prefer binding on the specific SA, not project-wide).',
  },
  {
    match: /^iam\.serviceAccounts\.getAccessToken$/i,
    role: 'roles/iam.serviceAccountTokenCreator',
    reason: 'Allows short-lived OAuth2 token impersonation (prefer binding on the target SA).',
  },
  {
    match: /^cloudsql\.instances\.(connect|get|list)$/i,
    role: 'roles/cloudsql.client',
    reason: 'Connects via Cloud SQL Auth Proxy / PSC without instance mutation or delete rights.',
  },
  {
    match: /^pubsub\.topics\.publish$/i,
    role: 'roles/pubsub.publisher',
    reason: 'Publishes messages to Pub/Sub topics without subscription or admin rights.',
  },
  {
    match: /^pubsub\.subscriptions\.consume$/i,
    role: 'roles/pubsub.subscriber',
    reason: 'Pulls/consumes Pub/Sub messages without publish or topic-admin privileges.',
  },
  {
    match: /^logging\.logEntries\.(list|create)$/i,
    role: 'roles/logging.viewer',
    reason: 'Reads Cloud Logging entries without log-sink or bucket deletion rights.',
  },
  {
    match: /^artifactregistry\.repositories\.downloadArtifacts$/i,
    role: 'roles/artifactregistry.reader',
    reason: 'Pulls container images/packages without push or repository-admin rights.',
  },
  {
    match: /^cloudkms\.cryptoKeyVersions\.useTo(Encrypt|Decrypt)$/i,
    role: 'roles/cloudkms.cryptoKeyEncrypterDecrypter',
    reason: 'Encrypts/decrypts with CMEK without key rotation or destruction rights.',
  },
];

export function parseGcpPermissionError(rawError = '', fallbackProjectId = '') {
  const text = String(rawError || '').trim();
  if (!text) {
    return {
      permission: '',
      resource: fallbackProjectId
        ? `//cloudresourcemanager.googleapis.com/projects/${fallbackProjectId}`
        : '',
      principal: '',
      service: '',
      parsedFromError: false,
    };
  }

  // Extract permission like storage.objects.get, bigquery.jobs.create, iam.serviceAccounts.actAs
  const permPatterns = [
    /Permission\s+['"`]?([a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)['"`]?\s+denied/i,
    /Required\s+['"`]?([a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)['"`]?\s+permission/i,
    /does not have\s+['"`]?([a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)['"`]?\s+access/i,
    /\b([a-z][a-z0-9]{1,24}\.[a-zA-Z][a-zA-Z0-9_]{1,36}\.[a-zA-Z][a-zA-Z0-9_]{1,36})\b/,
  ];
  let permission = '';
  for (const re of permPatterns) {
    const m = text.match(re);
    if (m && m[1] && !/googleapis\.com|gserviceaccount\.com/i.test(m[1])) {
      permission = m[1];
      break;
    }
  }

  // Extract full resource name (e.g. //storage.googleapis.com/projects/_/buckets/foo or projects/p/...)
  let resource = '';
  const fullResMatch = text.match(/(\/\/[a-z0-9-]+\.googleapis\.com\/[^\s'"`,)]+)/i);
  if (fullResMatch) {
    resource = fullResMatch[1];
  } else {
    const relResMatch = text.match(/\b(projects\/[a-z0-9-]+\/[a-zA-Z0-9_./-]+)\b/);
    if (relResMatch) {
      const svcPrefix = permission ? permission.split('.')[0] : 'cloudresourcemanager';
      resource = `//${svcPrefix}.googleapis.com/${relResMatch[1]}`;
    } else if (fallbackProjectId) {
      resource = `//cloudresourcemanager.googleapis.com/projects/${fallbackProjectId}`;
    }
  }

  // Extract principal email if present in the error text
  let principal = '';
  const emailMatch = text.match(
    /(?:(user|serviceAccount):)?([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
  );
  if (emailMatch) {
    const prefix =
      emailMatch[1] ||
      (emailMatch[2].endsWith('.gserviceaccount.com') ? 'serviceAccount' : 'user');
    principal = `${prefix}:${emailMatch[2]}`;
  }

  const service = permission ? permission.split('.')[0] : '';

  return {
    permission,
    resource,
    principal,
    service,
    parsedFromError: Boolean(permission),
  };
}

export function recommendLeastPrivilegeRole(permission = '') {
  const perm = String(permission || '').trim();
  if (!perm) {
    return {
      role: 'roles/viewer',
      exactMatch: false,
      reason: 'Specify an exact GCP permission (e.g. storage.objects.get) for a surgical least-privilege role.',
    };
  }
  for (const entry of LEAST_PRIVILEGE_MAP) {
    if (entry.match.test(perm)) {
      return {
        role: entry.role,
        exactMatch: true,
        reason: entry.reason,
      };
    }
  }
  const svc = perm.split('.')[0] || 'viewer';
  return {
    role: `roles/${svc}.viewer`,
    exactMatch: false,
    reason: `Derived service-scoped role for "${perm}" — inspect exact role permissions with gcloud iam roles describe before binding.`,
  };
}

export const WORKLOAD_PREFLIGHT_BUNDLES = [
  {
    id: 'CLOUD_RUN_CICD',
    label: 'Cloud Run CI/CD Deploy',
    permissions: [
      'run.services.update',
      'iam.serviceAccounts.actAs',
      'artifactregistry.repositories.downloadArtifacts',
      'storage.objects.get',
    ],
  },
  {
    id: 'BQ_GCS_ANALYTICS',
    label: 'BigQuery + GCS Pipeline',
    permissions: [
      'bigquery.jobs.create',
      'bigquery.tables.getData',
      'storage.objects.get',
      'storage.objects.create',
    ],
  },
  {
    id: 'VERTEX_AI_AGENT',
    label: 'Vertex AI Gemini Agent',
    permissions: [
      'aiplatform.endpoints.predict',
      'secretmanager.versions.access',
      'logging.logEntries.create',
      'storage.objects.get',
    ],
  },
  {
    id: 'TERRAFORM_SOVEREIGN',
    label: 'Terraform Sovereign Runner',
    permissions: [
      'storage.objects.get',
      'storage.objects.create',
      'compute.instances.get',
      'iam.serviceAccounts.actAs',
    ],
  },
  {
    id: 'GCE_OPS_SECRETS',
    label: 'GCE Lifecycle & Secrets',
    permissions: [
      'compute.instances.get',
      'compute.instances.start',
      'secretmanager.versions.access',
      'logging.logEntries.list',
    ],
  },
];

export function buildRemediationArtifacts({
  projectId,
  principal,
  permission,
  recommendedRole,
  ttlMinutes = 120,
}) {
  const safeTtl = Math.min(Math.max(Number(ttlMinutes) || 120, 15), 1440);
  const ttlLabel = safeTtl >= 60 ? `${Math.round(safeTtl / 60)}h` : `${safeTtl}m`;
  const member = principal || `serviceAccount:YOUR_SA@${projectId}.iam.gserviceaccount.com`;
  const role = recommendedRole || 'roles/viewer';
  const expiryIso = new Date(Date.now() + safeTtl * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const safeTfId = `iam_${member}_${role}`
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)
    .replace(/_+$/, '');

  const permanentCli = `gcloud projects add-iam-policy-binding ${projectId} --member="${member}" --role="${role}" --quiet`;

  const tempCelCli = `gcloud projects add-iam-policy-binding ${projectId} --member="${member}" --role="${role}" --condition="expression=request.time < timestamp('${expiryIso}'),title=cloudpulse-temp-${ttlLabel}-grant,description=Auto-expiring least-privilege grant for ${permission || role}" --quiet`;

  const pamJitCli = `gcloud pam grants create --entitlement=YOUR_PAM_ENTITLEMENT --location=global --project=${projectId} --requested-duration=${safeTtl * 60}s --justification="JIT access for ${permission || role}" --quiet`;

  const verifyCli = `gcloud projects get-iam-policy ${projectId} --flatten="bindings[].members" --filter="bindings.members:${member}" --format="table(bindings.role,bindings.condition.title)" --quiet`;

  const terraformHcl = [
    `# Least-Privilege IAM Binding (Never use roles/owner or roles/editor)`,
    `resource "google_project_iam_member" "${safeTfId}" {`,
    `  project = "${projectId}"`,
    `  role    = "${role}"`,
    `  member  = "${member}"`,
    `  condition {`,
    `    title       = "temp_${ttlLabel}_debug_grant"`,
    `    description = "Auto-expires at ${expiryIso}"`,
    `    expression  = "request.time < timestamp('${expiryIso}')"`,
    `  }`,
    `}`,
  ].join('\n');

  return {
    permanentCli,
    tempCelCli,
    pamJitCli,
    verifyCli,
    terraformHcl,
    expiryIso,
    ttlMinutes: safeTtl,
    ttlLabel,
  };
}

/**
 * Generates an executable CI/CD Pre-Flight Gatekeeper script (Bash) that fails fast (exit 1)
 * if any required GCP permission is missing BEFORE `terraform apply` or `gcloud run deploy`.
 */
export function buildCiPreflightGateScript({
  projectId,
  principal = '',
  permissions = [],
}) {
  const cleanPerms = [
    ...new Set(
      (Array.isArray(permissions) ? permissions : [])
        .map((p) => String(p || '').trim())
        .filter((p) => /^[a-zA-Z0-9._-]+$/.test(p))
    ),
  ].slice(0, 12);
  const permsJson = JSON.stringify(cleanPerms);
  return [
    `#!/usr/bin/env bash`,
    `# CloudPulse IAM CI/CD Pre-Flight Gatekeeper`,
    `# Exits 1 BEFORE deploy if any required GCP permission is missing.`,
    `set -euo pipefail`,
    `PROJECT_ID="\${GCP_PROJECT_ID:-${projectId}}"`,
    `# Target principal context: ${principal || '(active gcloud / WIF runner identity)'}`,
    `ACCESS_TOKEN="$(gcloud auth print-access-token)"`,
    `REQUIRED_JSON='${permsJson}'`,
    `RESPONSE="$(curl -sS -X POST \\`,
    `  -H "Authorization: Bearer \${ACCESS_TOKEN}" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -d "{\\"permissions\\": \${REQUIRED_JSON}}" \\`,
    `  "https://cloudresourcemanager.googleapis.com/v1/projects/\${PROJECT_ID}:testIamPermissions")"`,
    `MISSING="$(node -e 'const req = JSON.parse(process.argv[1]); const res = JSON.parse(process.argv[2] || "{}"); if (res.error) { console.error("GCP API Error:", res.error.message || JSON.stringify(res.error)); process.exit(2); } const got = new Set(res.permissions || []); const miss = req.filter(p => !got.has(p)); console.log(miss.join("\\n"));' "\${REQUIRED_JSON}" "\${RESPONSE}")"`,
    `if [ -n "\${MISSING}" ]; then`,
    `  echo "IAM PRE-FLIGHT FAILED in \${PROJECT_ID}. Missing permissions:"`,
    `  echo "\${MISSING}"`,
    `  exit 1`,
    `fi`,
    `echo "IAM PRE-FLIGHT PASSED: All ${cleanPerms.length} required permissions verified in \${PROJECT_ID}."`,
  ].join('\n');
}

/**
 * Computes Before -> After Least-Privilege Blast-Radius comparison vs anti-pattern roles/editor (~6,800 perms).
 */
export function computeBlastRadiusComparison({
  currentRoleCount = 0,
  missingRoles = [],
  totalBundlePermissions = 0,
}) {
  const EDITOR_APPROX_PERMS = 6800;
  const addedRoleCount = Array.isArray(missingRoles) ? missingRoles.length : 0;
  // Average narrow predefined role grants ~12-35 permissions; estimate conservatively at 25/role
  const estimatedAddedPerms = Math.max(totalBundlePermissions, addedRoleCount * 25);
  const avoidedPerms = Math.max(0, EDITOR_APPROX_PERMS - estimatedAddedPerms);
  const reductionPct = Math.round((avoidedPerms / EDITOR_APPROX_PERMS) * 1000) / 10;
  return {
    currentRoleCount,
    addedRoleCount,
    afterRoleCount: currentRoleCount + addedRoleCount,
    estimatedAddedPerms,
    editorAntiPatternPerms: EDITOR_APPROX_PERMS,
    avoidedPerms,
    reductionPct,
  };
}
