import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FileCode2,
  GitPullRequest,
  Lock,
  Pin,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Terminal,
  Webhook,
} from 'lucide-react';
import {
  StudioShell,
  StudioHeader,
  StudioCard,
  SegmentedToggle,
  CollapsibleStrip,
  KpiStrip,
  KpiTile,
  ActionFooter,
  PrimaryButton,
  SecondaryButton,
} from './ui/StudioPrimitives';

const SAMPLE_INSECURE_HCL = `terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }
  cloud {
    organization = "acme-platform"
    workspaces {
      name = "prod-gcp-core"
    }
  }
}

provider "google" {
  project     = "prod-workload"
  region      = "us-central1"
  credentials = file("sa-key.json")
}

resource "google_storage_bucket" "app_state" {
  name                        = "acme-unhardened-bucket"
  location                    = "US"
  uniform_bucket_level_access = false
}

resource "google_compute_firewall" "allow_ssh_all" {
  name          = "allow-ssh-public"
  network       = "default"
  direction     = "INGRESS"
  source_ranges = ["0.0.0.0/0"]
}

resource "google_project_iam_member" "ci_owner" {
  project = "prod-workload"
  role    = "roles/owner"
  member  = "serviceAccount:ci-deploy@prod-workload.iam.gserviceaccount.com"
}`;

const SAMPLE_INSECURE_LOCKFILE = `provider "registry.terraform.io/hashicorp/google" {
  version     = "6.14.0"
  constraints = "~> 6.0"
  hashes = [
    "h1:sampleLinuxAmd64HashOnly=",
  ]
}`;

const SAMPLE_HARDENED_HCL = `terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "= 6.14.0"
    }
  }
  backend "gcs" {
    bucket = "sovereign-tfstate-vault"
    prefix = "terraform/state"
  }
}

provider "google" {
  project = "sovereign-workload"
  region  = "europe-west1"
}

resource "google_storage_bucket" "app_state" {
  name                        = "sovereign-hardened-bucket"
  location                    = "EU"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
}

resource "google_compute_firewall" "allow_iap_ssh" {
  name          = "allow-iap-ssh"
  network       = "prod-vpc"
  direction     = "INGRESS"
  source_ranges = ["35.235.240.0/20"]
}

resource "google_project_iam_member" "ci_viewer" {
  project = "sovereign-workload"
  role    = "roles/viewer"
  member  = "serviceAccount:ci-deploy@sovereign-workload.iam.gserviceaccount.com"
}`;

const SAMPLE_HARDENED_LOCKFILE = `provider "registry.terraform.io/hashicorp/google" {
  version     = "6.14.0"
  constraints = "= 6.14.0"
  hashes = [
    "h1:sampleVerifiedLinuxAmd64Hash=",
    "zh:8b1a9953c4611296a827abf8c47804d7e6c49c6b1a2f0e9d8c7b6a5f4e3d2c1b",
    "zh:2c1b3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c",
  ]
}`;

function downloadTextFile(filename, content, mime = 'text/plain;charset=utf-8') {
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

function severityBadgeClass(severity) {
  switch (String(severity || '').toUpperCase()) {
    case 'CRITICAL':
      return 'border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300';
    case 'HIGH':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300';
    case 'MEDIUM':
      return 'border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-300';
    default:
      return 'border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300';
  }
}

export default function CiCdPreflightBotStudio({
  projectId,
  onShowToast,
  onShowError,
}) {
  const [hclInput, setHclInput] = useState(SAMPLE_INSECURE_HCL);
  const [lockfileInput, setLockfileInput] = useState(SAMPLE_INSECURE_LOCKFILE);
  const [failOn, setFailOn] = useState('CRITICAL');
  const [includeQuotaCheck, setIncludeQuotaCheck] = useState(false);
  const [quotaRegion, setQuotaRegion] = useState('us-central1');
  const [quotaVcpus, setQuotaVcpus] = useState(16);
  const [quotaVcpuLimit, setQuotaVcpuLimit] = useState(24);
  const [quotaVcpuUsage, setQuotaVcpuUsage] = useState(12);

  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [previewMode, setPreviewMode] = useState('RENDERED'); // RENDERED | RAW_MD
  const [workflowTab, setWorkflowTab] = useState('GITHUB_ACTIONS'); // GITHUB_ACTIONS | CLOUD_BUILD | SLACK_WEBHOOK
  const [copiedKey, setCopiedKey] = useState('');

  const activeProjectRef = useRef(projectId);
  const abortRef = useRef(null);

  useEffect(() => {
    activeProjectRef.current = projectId;
    abortRef.current?.abort();
    setResult(null);
    setBusy(false);
    return () => {
      abortRef.current?.abort();
    };
  }, [projectId]);

  const copyText = useCallback(
    async (text, key, label) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
        if (typeof onShowToast === 'function') {
          onShowToast(`Copied ${label} to clipboard.`);
        }
      } catch {
        if (typeof onShowError === 'function') {
          onShowError(`Unable to copy ${label} to clipboard.`);
        }
      }
    },
    [onShowToast, onShowError]
  );

  const loadSample = (kind) => {
    if (kind === 'INSECURE') {
      setHclInput(SAMPLE_INSECURE_HCL);
      setLockfileInput(SAMPLE_INSECURE_LOCKFILE);
      if (typeof onShowToast === 'function') {
        onShowToast('Loaded Insecure HCSEC-2026-64 PR sample.');
      }
    } else {
      setHclInput(SAMPLE_HARDENED_HCL);
      setLockfileInput(SAMPLE_HARDENED_LOCKFILE);
      if (typeof onShowToast === 'function') {
        onShowToast('Loaded Hardened Sovereign PR sample.');
      }
    }
  };

  const runHeadlessSimulation = async () => {
    const reqProjectId = activeProjectRef.current;
    const activeProject = reqProjectId || 'gcp-project';

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setBusy(true);
    try {
      const checks = includeQuotaCheck ? ['terraform', 'quota'] : ['terraform'];
      const quotaPlan = includeQuotaCheck
        ? {
            region: quotaRegion,
            plan: { vcpus: Number(quotaVcpus || 0) },
            limits: {
              CPUS: {
                usage: Number(quotaVcpuUsage || 0),
                limit: Number(quotaVcpuLimit || 0),
              },
            },
          }
        : null;

      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(activeProject)}/ci-gate/simulate`,
        {
          tfContent: hclInput,
          lockfileContent: lockfileInput,
          failOn,
          checks,
          quotaPlan,
        },
        { signal: controller.signal }
      );

      if (activeProjectRef.current !== reqProjectId) return;
      setResult(data);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `PR Gate ${data.verdict} (Exit Code ${data.exitCode}) · ${data.summary?.totalFindings || 0} finding(s)`
        );
      }
    } catch (err) {
      if (axios.isCancel(err) || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      if (activeProjectRef.current !== reqProjectId) return;
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Headless CI/CD PR Gate simulation failed.';
      if (typeof onShowError === 'function') {
        onShowError(msg);
      }
    } finally {
      if (activeProjectRef.current === reqProjectId) {
        setBusy(false);
      }
    }
  };

  const pinToIncident = () => {
    if (!result) return;
    const isBlocked = result.verdict === 'BLOCKED';
    const topRules = (result.blockingFindings || result.findings || [])
      .slice(0, 4)
      .map((f) => `${f.id} (${f.severity})`)
      .join(', ');

    window.dispatchEvent(
      new CustomEvent('cloudpulse:pin-incident-evidence', {
        detail: {
          sourceStudio: 'CI_CD_PREFLIGHT_BOT',
          projectId: projectId || result.projectId,
          pinnedAt: new Date().toISOString(),
          title: `CI/CD PR Gate ${result.verdict} (Exit Code ${result.exitCode})`,
          severity: isBlocked ? 'CRITICAL' : 'INFO',
          summary: `${result.summary?.blockingCount || 0} blocking finding(s) at ${result.failOn} threshold (${result.summary?.criticalCount || 0} CRITICAL, ${result.summary?.highCount || 0} HIGH). ${topRules ? `Rules: ${topRules}` : 'Zero policy violations.'}`,
          resource: `ci-gate/${projectId || result.projectId}`,
          command: `node cli/cloudpulse-gate.mjs --tf=./infra --check=${(result.checks || ['terraform']).join(',')} --fail-on=${result.failOn} --format=markdown`,
          meta: {
            verdict: result.verdict,
            exitCode: result.exitCode,
            failOn: result.failOn,
            totalFindings: result.summary?.totalFindings || 0,
          },
        },
      })
    );

    if (typeof onShowToast === 'function') {
      onShowToast('Pinned CI/CD PR Gate verdict to Incident Case Evidence.');
    }
  };

  const activeWorkflowContent = result?.workflows
    ? workflowTab === 'GITHUB_ACTIONS'
      ? {
          filename: 'cloudpulse-pr-gate.yml',
          label: 'GitHub Actions YAML',
          pathHint: '.github/workflows/cloudpulse-pr-gate.yml',
          content: result.workflows.githubActionsYaml,
        }
      : workflowTab === 'CLOUD_BUILD'
        ? {
            filename: 'cloudbuild-pr-gate.yaml',
            label: 'Cloud Build YAML',
            pathHint: 'cloudbuild-pr-gate.yaml',
            content: result.workflows.cloudBuildYaml,
          }
        : {
            filename: 'slack-pagerduty-webhook.json',
            label: 'Slack / PagerDuty Webhook JSON',
            pathHint: 'webhook-payload.json',
            content:
              typeof result.workflows.slackBlockKitJson === 'string'
                ? result.workflows.slackBlockKitJson
                : JSON.stringify(result.workflows.slackBlockKitJson, null, 2),
          }
    : null;

  const isBlocked = result?.verdict === 'BLOCKED';

  return (
    <StudioShell>
      <StudioHeader
        icon={GitPullRequest}
        title="Headless CI/CD Pre-Flight CLI & PR Bot"
        badge="Zero-Dep Node ESM CLI"
        subtitle="Block insecure Terraform HCSEC-2026-64 PRs and quota-exceeding deploys automatically in GitHub Actions or Cloud Build."
        guideTitle="How the Headless PR Gate Works"
        guide={
          <div className="space-y-1.5">
            <p>
              CloudPulse compiles its deterministic Terraform Supply-Chain (HCSEC-2026-64) and Quota
              Pre-Flight engines into a standalone, zero-dependency CLI (
              <span className="font-mono text-zinc-900 dark:text-zinc-100">
                cli/cloudpulse-gate.mjs
              </span>
              ) that exits with code <span className="font-mono">0</span> on PASS and{' '}
              <span className="font-mono">1</span> on BLOCKED.
            </p>
            <p>
              Test any Pull Request HCL &amp; lockfile below, preview the exact GitHub PR Bot
              Markdown comment, and export ready-to-commit GitHub Actions, Cloud Build, or Slack /
              PagerDuty webhook configurations.
            </p>
          </div>
        }
        actions={
          <>
            <SecondaryButton
              icon={Pin}
              disabled={!result}
              onClick={pinToIncident}
            >
              Pin to Incident
            </SecondaryButton>
          </>
        }
      />

      {/* Input Form Card */}
      <StudioCard
        icon={FileCode2}
        title="PR Payload & Policy Threshold"
        subtitle="Paste Terraform HCL and optional .terraform.lock.hcl, or load a verified sample PR to simulate the headless CLI gate."
        actions={
          <>
            <SecondaryButton
              size="sm"
              icon={ShieldAlert}
              onClick={() => loadSample('INSECURE')}
            >
              Insecure HCSEC-2026-64 PR
            </SecondaryButton>
            <SecondaryButton
              size="sm"
              icon={ShieldCheck}
              onClick={() => loadSample('HARDENED')}
            >
              Hardened Sovereign PR
            </SecondaryButton>
          </>
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedToggle
            ariaLabel="Fail-on severity threshold"
            value={failOn}
            onChange={setFailOn}
            options={[
              { value: 'CRITICAL', label: 'Fail On: CRITICAL', icon: ShieldAlert },
              { value: 'HIGH', label: 'Fail On: HIGH + CRITICAL', icon: AlertTriangle },
            ]}
            hint="Determines when CLI exits with status code 1."
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ci-gate-hcl-input"
              className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              <span>Terraform HCL (main.tf)</span>
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                {hclInput.length.toLocaleString()} chars · max 256 KB
              </span>
            </label>
            <textarea
              id="ci-gate-hcl-input"
              rows={12}
              value={hclInput}
              onChange={(e) => setHclInput(e.target.value)}
              placeholder='resource "google_storage_bucket" "example" { ... }'
              spellCheck={false}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ci-gate-lockfile-input"
              className="flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              <span>Provider Lockfile (.terraform.lock.hcl — Optional)</span>
              <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                SHA-256 h1:/zh: verifier
              </span>
            </label>
            <textarea
              id="ci-gate-lockfile-input"
              rows={12}
              value={lockfileInput}
              onChange={(e) => setLockfileInput(e.target.value)}
              placeholder='provider "registry.terraform.io/hashicorp/google" { ... }'
              spellCheck={false}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-3 py-2.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
            />
          </div>
        </div>

        <CollapsibleStrip
          icon={Sliders}
          label="Optional Quota Pre-Flight Gate (--check=terraform,quota)"
          badge={includeQuotaCheck ? 'ENABLED' : 'OFF'}
          summary="Simulate regional vCPU headroom alongside Terraform HCL checks"
          defaultOpen={false}
        >
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={includeQuotaCheck}
                onChange={(e) => setIncludeQuotaCheck(e.target.checked)}
                className="rounded border-zinc-300 dark:border-zinc-700 text-amber-500 focus:ring-amber-500"
              />
              <span>Include Regional Quota Check in PR Gate</span>
            </label>
          </div>
          {includeQuotaCheck && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Region
                </label>
                <input
                  type="text"
                  value={quotaRegion}
                  onChange={(e) => setQuotaRegion(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  PR Delta vCPUs
                </label>
                <input
                  type="number"
                  min={0}
                  value={quotaVcpus}
                  onChange={(e) => setQuotaVcpus(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Current Usage
                </label>
                <input
                  type="number"
                  min={0}
                  value={quotaVcpuUsage}
                  onChange={(e) => setQuotaVcpuUsage(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Regional Limit
                </label>
                <input
                  type="number"
                  min={1}
                  value={quotaVcpuLimit}
                  onChange={(e) => setQuotaVcpuLimit(Number(e.target.value))}
                  className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          )}
        </CollapsibleStrip>

        <ActionFooter
          hint={
            <span className="font-mono text-xs">
              node cli/cloudpulse-gate.mjs --tf=./infra --check=
              {includeQuotaCheck ? 'terraform,quota' : 'terraform'} --fail-on={failOn} --format=markdown
            </span>
          }
          primaryAction={
            <PrimaryButton
              icon={Play}
              loading={busy}
              disabled={!hclInput.trim() && !includeQuotaCheck}
              onClick={runHeadlessSimulation}
            >
              Run Headless PR Gate
            </PrimaryButton>
          }
        />
      </StudioCard>

      {/* Live Verdict & Findings */}
      {result && (
        <>
          <div
            role="status"
            className={`rounded-lg border px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 ${
              isBlocked
                ? 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {isBlocked ? (
                <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight">
                  {isBlocked
                    ? `PR BLOCKED · Exit Code ${result.exitCode}`
                    : `PR PASSED · Exit Code ${result.exitCode}`}
                </div>
                <p className="text-xs opacity-90">
                  {isBlocked
                    ? `${result.summary?.blockingCount || 0} finding(s) met or exceeded the ${result.failOn} threshold. CI pipeline will fail merge.`
                    : `Zero blocking findings at or above ${result.failOn}. Safe to proceed to terraform plan/apply.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <SecondaryButton
                size="sm"
                icon={copiedKey === 'markdown' ? Check : Copy}
                onClick={() => copyText(result.markdownComment, 'markdown', 'PR Comment Markdown')}
              >
                {copiedKey === 'markdown' ? 'Copied Markdown' : 'Copy Markdown'}
              </SecondaryButton>
              <SecondaryButton size="sm" icon={Pin} onClick={pinToIncident}>
                Pin to Incident
              </SecondaryButton>
            </div>
          </div>

          <KpiStrip columns={4}>
            <KpiTile
              label="Gate Verdict"
              value={result.verdict}
              sublabel={`Threshold: ${result.failOn}`}
              icon={isBlocked ? ShieldAlert : CheckCircle2}
              tone={isBlocked ? 'danger' : 'success'}
            />
            <KpiTile
              label="Process Exit Code"
              value={String(result.exitCode)}
              sublabel={isBlocked ? 'Non-zero fails CI job' : 'Zero passes CI job'}
              icon={Terminal}
              tone={isBlocked ? 'danger' : 'success'}
            />
            <KpiTile
              label="Critical / High"
              value={`${result.summary?.criticalCount || 0} / ${result.summary?.highCount || 0}`}
              sublabel={`${result.summary?.blockingCount || 0} blocking`}
              icon={AlertTriangle}
              tone={(result.summary?.criticalCount || 0) > 0 ? 'danger' : (result.summary?.highCount || 0) > 0 ? 'warning' : 'success'}
            />
            <KpiTile
              label="Lockfile Providers"
              value={String(result.summary?.lockfileProvidersChecked || 0)}
              sublabel={`${result.summary?.appliedPatchesCount || 0} auto-patches ready`}
              icon={Lock}
              tone="info"
            />
          </KpiStrip>

          {/* Rendered GitHub PR Comment Preview */}
          <StudioCard
            icon={Bot}
            title="GitHub PR Bot Comment Preview"
            subtitle="Exact Markdown output emitted by cli/cloudpulse-gate.mjs --format=markdown."
            actions={
              <>
                <SegmentedToggle
                  size="sm"
                  ariaLabel="PR Comment Preview Mode"
                  value={previewMode}
                  onChange={setPreviewMode}
                  options={[
                    { value: 'RENDERED', label: 'Rendered Preview', icon: Bot },
                    { value: 'RAW_MD', label: 'Raw Markdown', icon: Code2 },
                  ]}
                />
                <SecondaryButton
                  size="sm"
                  icon={copiedKey === 'markdown' ? Check : Copy}
                  onClick={() => copyText(result.markdownComment, 'markdown', 'PR Comment Markdown')}
                >
                  Copy Markdown
                </SecondaryButton>
              </>
            }
          >
            {previewMode === 'RAW_MD' ? (
              <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#07090d] p-4 font-mono text-xs text-zinc-800 dark:text-zinc-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                {result.markdownComment}
              </pre>
            ) : (
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0b0f17] overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#131823]">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      cloudpulse-gate-bot
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                      bot
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      commented just now
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-bold font-mono ${
                      isBlocked
                        ? 'border-red-500/40 bg-red-500/15 text-red-700 dark:text-red-300'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {result.verdict} · EXIT {result.exitCode}
                  </span>
                </div>

                <div className="p-4 space-y-4">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      CloudPulse Headless PR Gate — {result.verdict}
                    </h4>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      Project <span className="font-mono">{result.projectId}</span> · Checks:{' '}
                      <span className="font-mono">{(result.checks || []).join(', ')}</span> ·
                      Fail-On: <span className="font-mono">{result.failOn}</span>
                    </p>
                  </div>

                  {Array.isArray(result.findings) && result.findings.length > 0 ? (
                    <div className="overflow-x-auto rounded-md border border-zinc-200 dark:border-zinc-800">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#131823]">
                            <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              Severity
                            </th>
                            <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              Rule ID
                            </th>
                            <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              Finding
                            </th>
                            <th className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                              Remediation
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
                          {result.findings.map((f, idx) => (
                            <tr key={`${f.id}-${idx}`} className="align-top">
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold font-mono ${severityBadgeClass(
                                    f.severity
                                  )}`}
                                >
                                  {f.severity}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-xs text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
                                {f.id}
                              </td>
                              <td className="px-3 py-2.5 space-y-0.5">
                                <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                                  {f.title}
                                </div>
                                <div className="text-zinc-600 dark:text-zinc-400">{f.detail}</div>
                              </td>
                              <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300">
                                {f.fixHint}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-3.5 py-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        All HCSEC-2026-64 supply-chain, IAM, network, and storage checks passed with
                        zero violations.
                      </span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-800 text-[11px] text-zinc-500 dark:text-zinc-400 italic">
                    Generated by CloudPulse Headless PR Gate
                  </div>
                </div>
              </div>
            )}
          </StudioCard>

          {/* 3-Tab CI/CD Config Compiler */}
          <StudioCard
            icon={Terminal}
            title="3-Tab CI/CD Config Compiler"
            subtitle="Commit these workflows to enforce CloudPulse Headless PR Gate automatically on every Pull Request."
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedToggle
                ariaLabel="CI/CD Config Compiler Tabs"
                value={workflowTab}
                onChange={setWorkflowTab}
                options={[
                  { value: 'GITHUB_ACTIONS', label: 'GitHub Actions YAML', icon: GitPullRequest },
                  { value: 'CLOUD_BUILD', label: 'Cloud Build YAML', icon: Terminal },
                  { value: 'SLACK_WEBHOOK', label: 'Slack / PagerDuty Webhook', icon: Webhook },
                ]}
              />

              {activeWorkflowContent && (
                <div className="flex flex-wrap items-center gap-2">
                  <SecondaryButton
                    size="sm"
                    icon={copiedKey === workflowTab ? Check : Copy}
                    onClick={() =>
                      copyText(
                        activeWorkflowContent.content,
                        workflowTab,
                        activeWorkflowContent.label
                      )
                    }
                  >
                    {copiedKey === workflowTab ? 'Copied' : 'Copy'}
                  </SecondaryButton>
                  <SecondaryButton
                    size="sm"
                    icon={Download}
                    onClick={() =>
                      downloadTextFile(
                        activeWorkflowContent.filename,
                        activeWorkflowContent.content
                      )
                    }
                  >
                    Download {activeWorkflowContent.filename}
                  </SecondaryButton>
                </div>
              )}
            </div>

            {activeWorkflowContent && (
              <div className="space-y-2">
                <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  Target Path: {activeWorkflowContent.pathHint}
                </div>
                <pre className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#07090d] p-4 font-mono text-xs text-zinc-800 dark:text-zinc-200 overflow-x-auto leading-relaxed">
                  {activeWorkflowContent.content}
                </pre>
              </div>
            )}
          </StudioCard>
        </>
      )}
    </StudioShell>
  );
}
