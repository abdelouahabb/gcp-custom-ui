import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  HelpCircle,
  Key,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

const SAMPLE_RISKY_HCL = `terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
  cloud {
    organization = "example-org"
    workspaces { name = "prod-gcp" }
  }
}

resource "google_storage_bucket" "app_data" {
  name                        = "example-unhardened-bucket"
  location                    = "US"
  uniform_bucket_level_access = false
}

resource "google_compute_firewall" "open_ssh" {
  name          = "allow-all-ssh"
  network       = "default"
  direction     = "INGRESS"
  source_ranges = ["0.0.0.0/0"]
}

resource "google_project_iam_member" "ci_owner" {
  project = "my-project"
  role    = "roles/owner"
  member  = "serviceAccount:ci-runner@my-project.iam.gserviceaccount.com"
}`;

const SAMPLE_LOCKFILE = `provider "registry.terraform.io/hashicorp/google" {
  version     = "6.14.0"
  constraints = "~> 6.0"
  hashes = [
    "h1:exampleSha256HashForLinuxAmd64=",
  ]
}`;

function downloadText(filename, content, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function TerraformZeroTrustShield({
  projectId,
  initialHclText = '',
  initialView = 'LIVE_AUDIT',
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [hclInput, setHclInput] = useState(initialHclText || '');
  const [lockfileInput, setLockfileInput] = useState('');
  const [showHardenedPreview, setShowHardenedPreview] = useState(false);
  const [activeView, setActiveView] = useState(initialView || 'LIVE_AUDIT'); // LIVE_AUDIT | HCL_SCANNER | SOVEREIGN_BLUEPRINT
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    setData(null);
    setShowHardenedPreview(false);
  }, [projectId]);

  useEffect(() => {
    if (initialHclText && projectId) {
      setHclInput(initialHclText);
      setActiveView('HCL_SCANNER');
      runScan(initialHclText, '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHclText, projectId]);

  const runScan = async (overrideHcl = null, overrideLock = null) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const payloadHcl = overrideHcl !== null ? overrideHcl : hclInput;
      const payloadLock = overrideLock !== null ? overrideLock : lockfileInput;
      const { data: resp } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/innovation/terraform-zero-trust`,
        { hclText: payloadHcl, lockfileText: payloadLock }
      );
      setData(resp);
      setShowHardenedPreview(false);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Terraform Zero-Trust Audit complete (${resp?.zeroTrustScore || 0}/100 · ${resp?.summary?.hclFindingsCount || 0} HCL findings · ${resp?.summary?.staticSaKeysCount || 0} static SA keys)`
        );
      }
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Terraform Zero-Trust audit failed.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  const exportAuditDossier = () => {
    if (!data) return;
    const s = data.summary || {};
    const lines = [
      `# CloudPulse HCSEC-2026-64 Terraform Zero-Trust Audit Dossier`,
      '',
      `- **Project**: \`${projectId}\``,
      `- **Scanned At**: ${data.scannedAt}`,
      `- **Zero-Trust Score**: **${data.zeroTrustScore}/100**`,
      `- **Active Static SA JSON Keys**: ${s.staticSaKeysCount || 0}`,
      `- **Workload Identity Pools (Keyless WIF)**: ${s.wifPoolsCount || 0}`,
      `- **GCS State Buckets**: ${s.stateBucketsCount || 0} (${s.riskyStateBucketsCount || 0} needing hardening)`,
      `- **30-Day Terraform Runners in Audit Logs**: ${s.terraformRunners30d || 0}`,
      `- **Shift-Left HCL Findings**: ${s.hclFindingsCount || 0} (${s.hclCriticalCount || 0} CRITICAL)`,
      '',
      '## HCL Supply-Chain & Security Findings',
      ...((data.hclFindings || []).length
        ? data.hclFindings.map(
            (f) => `- **[${f.severity}] ${f.title}** (${f.category}): ${f.detail} — *Fix*: ${f.fixHint}`
          )
        : ['- None detected.']),
      '',
      '## Sovereign GCS Backend (`backend.tf`)',
      '```hcl',
      data.artifacts?.sovereignBackendTf || '',
      '```',
    ];
    downloadText(`cloudpulse-hcsec-2026-64-${projectId}.md`, lines.join('\n'), 'text/markdown');
    if (typeof onShowToast === 'function') onShowToast('Exported HCSEC-2026-64 Audit Dossier (.md)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Terraform Zero-Trust &amp; Sovereign State Shield (HCSEC-2026-64)
          </h3>
          <button
            type="button"
            data-feature-id="INNOV_TF_SHIELD_TOGGLE_GUIDE"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <button
              type="button"
              onClick={exportAuditDossier}
              data-feature-id="INNOV_TF_SHIELD_EXPORT_MD"
              className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-500" />
              <span>Dossier .md</span>
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => runScan()}
            data-feature-id="INNOV_TF_SHIELD_RUN_BTN"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{busy ? 'Auditing Live State & HCL...' : 'Run Live Terraform Zero-Trust Audit'}</span>
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            Why this exists: Answering the December 2026 HCSEC-2026-64 HashiCorp CI &amp; HCP Terraform SaaS incident.
          </div>
          <p className="leading-relaxed">
            Self-hosted Terraform is safe when operated with Zero-Trust hygiene: <strong>no hosted SaaS state lock-in</strong>,{' '}
            <strong>no static Service Account JSON keys</strong> (use keyless Workload Identity Federation),{' '}
            <strong>exact-pinned provider versions</strong> (<code className="font-mono">= 6.14.0</code> +{' '}
            <code className="font-mono">terraform init -lockfile=readonly</code>), and a{' '}
            <strong>hardened Sovereign GCS state bucket</strong> (UBLA + PAP + Versioning + CMEK). This studio audits your real GCP project AND scans any <code className="font-mono">.tf</code> file before apply.
          </p>
        </div>
      )}

      {/* 3-Mode Workspace Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2.5 text-xs">
        {[
          { id: 'LIVE_AUDIT', label: '1. Live GCP State, SA Keys & Runners' },
          { id: 'HCL_SCANNER', label: '2. Shift-Left HCL Supply-Chain Scanner' },
          { id: 'SOVEREIGN_BLUEPRINT', label: '3. Sovereign GCS + WIF + SCC CI Blueprint' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveView(tab.id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
              activeView === tab.id
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* KPI Strip when data loaded */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10">
            <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
              Terraform Zero-Trust Score
            </div>
            <div className="text-xl font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">
              {data.zeroTrustScore}/100
            </div>
            <div className="text-[10px] text-zinc-500">Advisory: {data.advisoryId}</div>
          </div>
          <div className="p-3 rounded-xl border border-red-500/35 bg-red-500/10">
            <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
              Active Static SA JSON Keys
            </div>
            <div className="text-xl font-extrabold text-red-600 dark:text-red-400 mt-0.5">
              {data.summary?.staticSaKeysCount || 0}
            </div>
            <div className="text-[10px] text-zinc-500">
              WIF Pools: {data.summary?.wifPoolsCount || 0} (Keyless OIDC)
            </div>
          </div>
          <div className="p-3 rounded-xl border border-blue-500/35 bg-blue-500/10">
            <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
              GCS State Buckets Found
            </div>
            <div className="text-xl font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">
              {data.summary?.stateBucketsCount || 0} / {data.summary?.totalBuckets || 0}
            </div>
            <div className="text-[10px] text-zinc-500">
              {data.summary?.riskyStateBucketsCount || 0} need UBLA/PAP/Versioning
            </div>
          </div>
          <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10">
            <div className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
              30d Terraform Runners / HCL Findings
            </div>
            <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
              {data.summary?.terraformRunners30d || 0} runs · {data.summary?.hclFindingsCount || 0} flags
            </div>
            <div className="text-[10px] text-zinc-500">
              {data.summary?.hclCriticalCount || 0} CRITICAL in scanned HCL
            </div>
          </div>
        </div>
      )}

      {/* VIEW 1: LIVE GCP STATE, SA KEYS & RUNNERS */}
      {activeView === 'LIVE_AUDIT' && (
        <div className="space-y-4 text-xs">
          {!data ? (
            <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 text-zinc-600 dark:text-zinc-400">
              Click <strong>Run Live Terraform Zero-Trust Audit</strong> above to inspect your real GCS state buckets, static Service Account JSON keys, Workload Identity Pools, and 30-day Cloud Audit Log Terraform runner activity.
            </div>
          ) : (
            <>
              {/* Static SA JSON Keys */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-red-500" />
                    <span>User-Managed Static Service Account Keys ({data.staticSaKeys?.length || 0})</span>
                  </div>
                  <span className="text-[10px] text-zinc-500">
                    Rotate &amp; migrate to Workload Identity Federation (WIF)
                  </span>
                </div>
                {(!data.staticSaKeys || data.staticSaKeys.length === 0) ? (
                  <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Zero user-managed static SA JSON keys detected in this project.</span>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {data.staticSaKeys.map((k) => (
                      <div
                        key={k.keyId}
                        className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border border-red-500/30 bg-red-500/[0.04]"
                      >
                        <div>
                          <div className="font-bold text-zinc-900 dark:text-zinc-100">{k.serviceAccount}</div>
                          <div className="text-[10.5px] text-zinc-500">
                            Key <code className="font-mono">{k.keyId.slice(0, 14)}...</code> · Age: <strong>{k.ageDays}d</strong> · {k.disabled ? 'DISABLED' : 'ACTIVE'}
                          </div>
                        </div>
                        {typeof onRunInShell === 'function' && !k.disabled && (
                          <button
                            type="button"
                            onClick={() => onRunInShell(k.disableCli)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>Disable Key in Shell</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* GCS Buckets & State Hygiene */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  GCS Storage &amp; Terraform State Bucket Hygiene ({data.buckets?.length || 0} buckets scanned)
                </div>
                {(!data.buckets || data.buckets.length === 0) ? (
                  <div className="text-zinc-500">No GCS buckets found in this project. Use Tab 3 to provision a hardened Sovereign GCS state bucket.</div>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {data.buckets.map((b) => (
                      <div
                        key={b.name}
                        className={`flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border ${
                          b.isStateBucket
                            ? 'border-amber-500/45 bg-amber-500/[0.07]'
                            : 'border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
                            <span>gs://{b.name}</span>
                            {b.isStateBucket && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 text-[9px] font-extrabold">
                                TFSTATE BUCKET
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-zinc-500">
                            {b.location} · UBLA: <strong>{b.ubla ? 'ON' : 'OFF'}</strong> · PAP: <strong>{b.pap}</strong> · Versioning: <strong>{b.versioning ? 'ON' : 'OFF'}</strong> · CMEK: <strong>{b.cmek ? 'YES' : 'NO'}</strong>
                          </div>
                        </div>
                        {b.gaps.length > 0 && typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            onClick={() => onRunInShell(b.hardenCli)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-bold cursor-pointer"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>Harden Bucket</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 30-Day Terraform Runner Activity */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  30-Day Live Cloud Audit Log: Terraform / OpenTofu Runners ({data.terraformRunners?.length || 0} events)
                </div>
                {(!data.terraformRunners || data.terraformRunners.length === 0) ? (
                  <div className="text-zinc-500">
                    No Terraform / OpenTofu User-Agent mutations detected in the last 30 days of Cloud Audit Logs for this project.
                  </div>
                ) : (
                  <div className="space-y-1 max-h-44 overflow-y-auto">
                    {data.terraformRunners.slice(0, 12).map((r, idx) => (
                      <div key={idx} className="text-[11px] text-zinc-700 dark:text-zinc-300">
                        <span className="text-zinc-500">{String(r.timestamp).slice(0, 19).replace('T', ' ')}</span> ·{' '}
                        <strong className="text-amber-700 dark:text-amber-300">{r.principal}</strong> ·{' '}
                        <code className="font-mono">{r.methodName}</code> ({r.userAgent.slice(0, 42)})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* VIEW 2: SHIFT-LEFT HCL SUPPLY-CHAIN SCANNER */}
      {activeView === 'HCL_SCANNER' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              Paste Any Terraform <code className="font-mono">.tf</code> File (or Leave Blank to Auto-Scan Your Live Project)
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setHclInput(SAMPLE_RISKY_HCL);
                  setLockfileInput(SAMPLE_LOCKFILE);
                  runScan(SAMPLE_RISKY_HCL, SAMPLE_LOCKFILE);
                }}
                className="px-2.5 py-1 rounded border border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-bold cursor-pointer"
              >
                Load &amp; Scan Risky HCP + Lockfile Sample
              </button>
              <button
                type="button"
                onClick={() => {
                  setHclInput('');
                  runScan('');
                }}
                className="px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-bold cursor-pointer"
              >
                Scan Live Project .tf
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 space-y-1">
              <label className="block text-[10px] font-bold text-zinc-500">
                Terraform HCL (<code className="font-mono">main.tf</code>)
              </label>
              <textarea
                rows={7}
                value={hclInput}
                onChange={(e) => setHclInput(e.target.value)}
                placeholder="Paste Terraform HCL (.tf) here to check for HCSEC-2026-64 floating providers, HCP cloud{} lock-in, static credentials = file(...), hardcoded secrets, 0.0.0.0/0 firewalls, roles/owner, or missing UBLA..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-950 text-emerald-300 font-mono text-[11px] p-3"
              />
            </div>
            <div className="lg:col-span-5 space-y-1">
              <label className="block text-[10px] font-bold text-zinc-500">
                Optional Lockfile (<code className="font-mono">.terraform.lock.hcl</code> SHA-256 Verifier)
              </label>
              <textarea
                rows={7}
                value={lockfileInput}
                onChange={(e) => setLockfileInput(e.target.value)}
                placeholder="Paste .terraform.lock.hcl to verify exact provider pinning, h1:/zh: SHA-256 hashes, and HCSEC-2026-64 advisory providers..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-950 text-amber-200 font-mono text-[11px] p-3"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[10.5px] text-zinc-500">
              {hclInput.trim()
                ? `${hclInput.split('\n').length} HCL lines ready`
                : 'Leave HCL empty to auto-synthesize & scan your live GCP project resources'}
              {lockfileInput.trim() ? ' · Lockfile attached' : ''}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {data?.hclAnalyzed && !hclInput.trim() && (
                <button
                  type="button"
                  onClick={() => setHclInput(data.hclAnalyzed)}
                  className="px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-bold cursor-pointer"
                >
                  Load Synthesized .tf Into Editor
                </button>
              )}
              {data?.appliedPatches?.length > 0 && (
                <button
                  type="button"
                  data-feature-id="INNOV_TF_SHIELD_AUTOHARDEN_BTN"
                  onClick={() => setShowHardenedPreview((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/45 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 text-[11px] font-extrabold cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {showHardenedPreview
                      ? 'Hide Auto-Hardened .tf'
                      : `Auto-Harden HCL (${data.appliedPatches.length} Fixes)`}
                  </span>
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => runScan(hclInput, lockfileInput)}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3 h-3" />
                <span>{busy ? 'Scanning HCL...' : 'Scan HCL & Lockfile Now'}</span>
              </button>
            </div>
          </div>

          {/* Auto-Hardened HCL Patch Preview & Re-Scan */}
          {showHardenedPreview && data?.hardenedHcl && (
            <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.06] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-emerald-800 dark:text-emerald-300">
                  Deterministic Zero-Trust HCL Patch ({data.appliedPatches.length} Auto-Remediations Applied)
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setHclInput(data.hardenedHcl);
                      runScan(data.hardenedHcl, lockfileInput);
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-extrabold cursor-pointer"
                  >
                    Apply &amp; Re-Scan Hardened .tf
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadText(`${projectId}-hardened-main.tf`, data.hardenedHcl)
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download .tf</span>
                  </button>
                </div>
              </div>
              <ul className="text-[11px] text-emerald-700 dark:text-emerald-300 space-y-0.5 pl-4 list-disc">
                {data.appliedPatches.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
              <pre className="p-2.5 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10.5px] overflow-x-auto max-h-56">
                {data.hardenedHcl}
              </pre>
            </div>
          )}

          {/* Lockfile Verification Results */}
          {data?.lockfileProviders?.length > 0 && (
            <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.05] space-y-2">
              <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Lockfile Supply-Chain Verification ({data.lockfileProviders.length} providers parsed)
              </div>
              {data.lockfileProviders.map((lp) => (
                <div
                  key={lp.provider}
                  className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      <code className="font-mono">{lp.provider}</code> · v{lp.version}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {lp.hcsecAdvisoryProvider && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[9.5px] font-extrabold">
                          HCSEC-2026-64 MONITORED
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                          lp.verified
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-500/15 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {lp.verified ? 'LOCKED & VERIFIED' : `${lp.issues.length} LOCKFILE ISSUES`}
                      </span>
                    </div>
                  </div>
                  <div className="text-[10.5px] text-zinc-500">
                    Hashes: <strong>{lp.h1Count}</strong> h1: · <strong>{lp.zhCount}</strong> zh: · Constraints:{' '}
                    <code className="font-mono">{lp.constraints || '(none)'}</code>
                  </div>
                  {lp.issues.map((iss, idx) => (
                    <div key={idx} className="text-[11px] text-red-600 dark:text-red-400">
                      • {iss}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {data && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-zinc-600 dark:text-zinc-400">
                <span>
                  HCL Source: <strong>{data.hclSource}</strong> · {data.hclFindings?.length || 0} Security &amp; Supply-Chain Findings
                </span>
              </div>
              {(!data.hclFindings || data.hclFindings.length === 0) ? (
                <div className="p-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Zero HCSEC-2026-64 supply-chain or GCP security violations detected in scanned HCL!</span>
                </div>
              ) : (
                data.hclFindings.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-xl border border-red-500/35 bg-red-500/[0.04] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                        <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                        <span>{f.title}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 text-[10px] font-extrabold">
                        {f.severity} · {f.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-600 dark:text-zinc-400">{f.detail}</div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                      Fix: {f.fixHint}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW 3: SOVEREIGN GCS + WIF + SCC CI BLUEPRINT */}
      {activeView === 'SOVEREIGN_BLUEPRINT' && (
        <div className="space-y-4 text-xs">
          {!data ? (
            <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 text-zinc-600 dark:text-zinc-400">
              Click <strong>Run Live Terraform Zero-Trust Audit</strong> to compile your project-specific Sovereign GCS Backend (<code className="font-mono">backend.tf</code>), WIF Hardening Script (<code className="font-mono">.sh</code>), and GitHub Actions SCC IaC Validation YAML.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {[
                {
                  title: '1. Sovereign backend.tf (Exact-Pinned)',
                  filename: `${projectId}-sovereign-backend.tf`,
                  content: data.artifacts?.sovereignBackendTf || '',
                },
                {
                  title: '2. WIF + GCS State Hardening (.sh)',
                  filename: `harden-tf-${projectId}.sh`,
                  content: data.artifacts?.hardeningScriptSh || '',
                },
                {
                  title: '3. Keyless GitHub Actions + SCC IaC Gate',
                  filename: 'terraform-zero-trust-scc.yml',
                  content: data.artifacts?.githubActionsYaml || '',
                },
                {
                  title: '4. Sovereign Cloud Build + SCC IaC Gate (Zero 3rd-Party CI)',
                  filename: 'cloudbuild-terraform-zero-trust.yaml',
                  content: data.artifacts?.cloudBuildYaml || '',
                },
              ].map((art) => (
                <div
                  key={art.filename}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3 flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <FileCode2 className="w-3.5 h-3.5 text-amber-500" />
                        <span>{art.title}</span>
                      </span>
                    </div>
                    <pre className="p-2.5 rounded-lg bg-zinc-950 text-amber-200 font-mono text-[10px] overflow-x-auto max-h-64">
                      {art.content}
                    </pre>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => copyText(art.content, art.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadText(art.filename, art.content)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
