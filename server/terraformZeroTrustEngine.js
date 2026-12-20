/**
 * Pure, deterministic HCSEC-2026-64 Terraform HCL & Lockfile Supply-Chain Engine.
 * Zero I/O, zero network, 100% unit-testable.
 */

export function analyzeTerraformHclAndLockfile({
  projectId,
  hclText = '',
  lockfileText = '',
}) {
  const sovereignBucketName = `${projectId}-tfstate-sovereign`;
  const hclFindings = [];
  const addFinding = (id, severity, category, title, detail, fixHint) => {
    hclFindings.push({ id, severity, category, title, detail, fixHint });
  };

  if (/\bcloud\s*\{/.test(hclText) || /backend\s+"remote"/.test(hclText)) {
    addFinding(
      'HCSEC_HCP_CLOUD_BLOCK',
      'CRITICAL',
      'SUPPLY_CHAIN_HCSEC_2026_64',
      'Hosted HCP Terraform SaaS Block Detected (cloud {} / backend "remote")',
      'Centralizes plaintext .tfstate and cloud credentials in a hosted SaaS platform (direct HCSEC-2026-64 blast-radius vector).',
      'Migrate to a Sovereign self-hosted GCS backend with UBLA + PAP + Versioning + CMEK and keyless Workload Identity Federation.'
    );
  }
  const floatingProviders = hclText.match(/version\s*=\s*"\s*(~>|>=|>)\s*[0-9][^"]*"/g) || [];
  if (floatingProviders.length > 0) {
    addFinding(
      'HCSEC_FLOATING_PROVIDER_VERSION',
      'HIGH',
      'SUPPLY_CHAIN_HCSEC_2026_64',
      `Floating Provider Constraint Detected (${floatingProviders[0]})`,
      'Floating version constraints (~>, >=) can automatically pull unverified upstream provider releases during terraform init.',
      'Pin exact provider versions (e.g. version = "= 6.14.0") and commit .terraform.lock.hcl with terraform init -lockfile=readonly in CI.'
    );
  }
  if (/backend\s+"local"/.test(hclText)) {
    addFinding(
      'HCSEC_LOCAL_STATE_BACKEND',
      'HIGH',
      'STATE_AND_STORAGE',
      'Local Terraform State Backend Detected (backend "local")',
      'Stores plaintext .tfstate on developer workstations without locking, versioning, or centralized audit logging.',
      'Migrate state to a hardened Sovereign GCS backend (UBLA + PAP + Versioning + CMEK).'
    );
  }
  if (/credentials\s*=\s*(file\(|"[^"]*\.json")/i.test(hclText)) {
    addFinding(
      'HCSEC_STATIC_CREDENTIALS_FILE',
      'CRITICAL',
      'SUPPLY_CHAIN_HCSEC_2026_64',
      'Static Service Account JSON Key File Referenced in Provider Block',
      'Referencing local JSON key files in provider "google" is a primary credential-exfiltration vector in CI/CD compromises.',
      'Remove credentials = file(...) and authenticate via keyless Workload Identity Federation (WIF) or ADC.'
    );
  }
  if (/(private_key|AIza[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|-----BEGIN (RSA |EC )?PRIVATE KEY-----)/i.test(hclText)) {
    addFinding(
      'HCSEC_HARDCODED_SECRET',
      'CRITICAL',
      'SECRET_HYGIENE',
      'Hardcoded Secret, API Key, or Private Key Material in HCL',
      'Plaintext credentials in .tf files are persisted directly into .tfstate and Git history.',
      'Move credentials to Google Cloud Secret Manager and reference them ephemerally via data "google_secret_manager_secret_version" or WIF.'
    );
  }
  if (/google_compute_firewall/.test(hclText) && /0\.0\.0\.0\/0/.test(hclText)) {
    addFinding(
      'GCP_OPEN_FIREWALL_0000',
      'CRITICAL',
      'NETWORK_PERIMETER',
      'Unrestricted 0.0.0.0/0 VPC Ingress Rule in Terraform',
      'Exposes compute workloads directly to the public internet.',
      'Restrict source_ranges to Identity-Aware Proxy (35.235.240.0/20) or private VPC CIDRs.'
    );
  }
  if (/roles\/(owner|editor)/.test(hclText)) {
    addFinding(
      'GCP_STANDING_OWNER_EDITOR',
      'HIGH',
      'IAM_ZERO_TRUST',
      'Standing Primitive Role (roles/owner or roles/editor) Declared in HCL',
      'Primitive roles grant broad mutation rights across the project and amplify IaC runner compromise.',
      'Replace with least-privilege predefined roles or Privileged Access Manager (PAM) JIT grants.'
    );
  }
  if (/allUsers|allAuthenticatedUsers/.test(hclText)) {
    addFinding(
      'GCP_PUBLIC_ALLUSERS_IAM',
      'CRITICAL',
      'IAM_ZERO_TRUST',
      'Public IAM Principal (allUsers / allAuthenticatedUsers) in HCL',
      'Makes the target resource publicly accessible on the internet.',
      'Remove allUsers/allAuthenticatedUsers and gate access via Identity-Aware Proxy or specific principals.'
    );
  }
  if (/google_storage_bucket/.test(hclText) && !/uniform_bucket_level_access\s*=\s*true/.test(hclText)) {
    addFinding(
      'GCP_GCS_NO_UBLA',
      'HIGH',
      'STATE_AND_STORAGE',
      'GCS Bucket Missing uniform_bucket_level_access = true',
      'Disabled or omitted Uniform Bucket-Level Access allows legacy object ACLs to bypass centralized IAM policies.',
      'Explicitly set uniform_bucket_level_access = true on every google_storage_bucket resource.'
    );
  }
  if (/google_storage_bucket/.test(hclText) && !/public_access_prevention\s*=\s*"enforced"/.test(hclText)) {
    addFinding(
      'GCP_GCS_NO_PAP',
      'MEDIUM',
      'STATE_AND_STORAGE',
      'GCS Bucket Missing public_access_prevention = "enforced"',
      'Without enforced Public Access Prevention, accidental allUsers grants can expose bucket objects.',
      'Add public_access_prevention = "enforced" to your google_storage_bucket block.'
    );
  }
  if (/google_sql_database_instance/.test(hclText) && /ipv4_enabled\s*=\s*true/.test(hclText)) {
    addFinding(
      'GCP_SQL_PUBLIC_IP',
      'HIGH',
      'DATA_PERIMETER',
      'Cloud SQL Instance Configured with Public IPv4',
      'Publicly addressable databases increase brute-force and credential-stuffing exposure.',
      'Set ipv4_enabled = false and connect via Private Service Connect / Cloud SQL Auth Proxy.'
    );
  }
  if (/INGRESS_TRAFFIC_ALL/.test(hclText)) {
    addFinding(
      'GCP_CLOUD_RUN_PUBLIC_INGRESS',
      'LOW',
      'RUNTIME_PERIMETER',
      'Cloud Run Service Allows All Public Ingress (INGRESS_TRAFFIC_ALL)',
      'Verify whether this service requires unauthenticated public traffic or should be internal-only.',
      'Use INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER or INGRESS_TRAFFIC_INTERNAL_ONLY for internal APIs.'
    );
  }

  // .terraform.lock.hcl Supply-Chain Lockfile Verifier
  const trimmedLock = String(lockfileText || '').trim();
  const lockfileProviders = [];
  if (trimmedLock) {
    const blockRegex = /provider\s+"([^"]+)"\s*\{([\s\S]*?)\n\}/g;
    let match;
    while ((match = blockRegex.exec(trimmedLock)) !== null) {
      const providerAddr = match[1];
      const body = match[2];
      const version = (body.match(/version\s*=\s*"([^"]+)"/) || [])[1] || 'unknown';
      const constraints = (body.match(/constraints\s*=\s*"([^"]+)"/) || [])[1] || '';
      const h1Count = (body.match(/"h1:[^"]+"/g) || []).length;
      const zhCount = (body.match(/"zh:[^"]+"/g) || []).length;
      const floatingConstraint = /(~>|>=|>)/.test(constraints);
      const hcsecAdvisoryProvider = /hashicorp\/(google|google-beta|vault|aws|azurerm|kubernetes)$/i.test(
        providerAddr
      );
      const issues = [];
      if (floatingConstraint) issues.push(`Floating constraint (${constraints}) — pin exact "= ${version}"`);
      if (h1Count === 0 && zhCount === 0) issues.push('Missing cryptographic h1:/zh: SHA-256 hashes');
      if (zhCount < 2) {
        issues.push(
          'Single-platform lockfile (<2 zh: hashes) — run terraform providers lock for linux_amd64 + darwin_arm64'
        );
      }
      lockfileProviders.push({
        provider: providerAddr,
        version,
        constraints,
        h1Count,
        zhCount,
        hcsecAdvisoryProvider,
        verified: issues.length === 0,
        issues,
      });
    }
  }

  // Deterministic Auto-Hardened HCL Synthesizer
  let hardenedHcl = hclText;
  const appliedPatches = [];
  if (/\bcloud\s*\{[\s\S]*?\n\s*\}/.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(
      /\bcloud\s*\{[\s\S]*?\n\s*\}/g,
      `backend "gcs" {\n    bucket = "${sovereignBucketName}"\n    prefix = "terraform/state"\n  }`
    );
    appliedPatches.push('Replaced hosted HCP cloud {} block with Sovereign GCS backend');
  }
  if (/backend\s+"(remote|local)"\s*\{[\s\S]*?\}/.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(
      /backend\s+"(remote|local)"\s*\{[\s\S]*?\}/g,
      `backend "gcs" {\n    bucket = "${sovereignBucketName}"\n    prefix = "terraform/state"\n  }`
    );
    appliedPatches.push('Migrated remote/local backend to Sovereign GCS backend');
  }
  if (/version\s*=\s*"\s*(~>|>=|>)\s*[0-9][^"]*"/.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(
      /version\s*=\s*"\s*(~>|>=|>)\s*([0-9]+(?:\.[0-9]+)?)(?:\.[0-9]+)?"/g,
      (_, _op, majMin) => `version = "= ${majMin.includes('.') ? `${majMin}.0` : `${majMin}.14.0`}"`
    );
    appliedPatches.push('Pinned floating provider versions (~>, >=) to exact versions');
  }
  if (/^\s*credentials\s*=\s*(file\(|"[^"]*\.json").*$/im.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(
      /^\s*credentials\s*=\s*(file\(|"[^"]*\.json").*$/gim,
      '  # Removed static JSON key file — authenticate via keyless Workload Identity Federation (WIF)'
    );
    appliedPatches.push('Removed static credentials = file(...) JSON key reference');
  }
  if (/uniform_bucket_level_access\s*=\s*false/.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(
      /uniform_bucket_level_access\s*=\s*false/g,
      'uniform_bucket_level_access = true\n  public_access_prevention    = "enforced"'
    );
    appliedPatches.push('Enabled uniform_bucket_level_access = true + public_access_prevention = "enforced"');
  }
  if (/google_compute_firewall/.test(hardenedHcl) && /"0\.0\.0\.0\/0"/.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(/"0\.0\.0\.0\/0"/g, '"35.235.240.0/20"');
    appliedPatches.push('Restricted 0.0.0.0/0 firewall ingress to Identity-Aware Proxy (35.235.240.0/20)');
  }
  if (/roles\/(owner|editor)/.test(hardenedHcl)) {
    hardenedHcl = hardenedHcl.replace(/roles\/(owner|editor)/g, 'roles/viewer');
    appliedPatches.push('Downgraded standing roles/owner|editor to least-privilege roles/viewer (use PAM JIT for elevation)');
  }

  return {
    hclFindings,
    lockfileProviders,
    hardenedHcl,
    appliedPatches,
  };
}
