import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCode2,
  HelpCircle,
  Key,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import ZeroSniffingWebCryptoEnclaveBar from './ZeroSniffingWebCryptoEnclaveBar';

const REAL_403_PRESETS = [
  {
    id: 'GCS_READ',
    label: 'GCS 403 Object Read',
    permission: 'storage.objects.get',
    errorText:
      "Error 403: Permission 'storage.objects.get' denied on resource '//storage.googleapis.com/projects/_/buckets/prod-data'",
  },
  {
    id: 'BQ_JOB',
    label: 'BigQuery Job Create',
    permission: 'bigquery.jobs.create',
    errorText:
      "Access Denied: Project: User does not have bigquery.jobs.create permission in project.",
  },
  {
    id: 'SECRET_ACCESS',
    label: 'Secret Manager Access',
    permission: 'secretmanager.versions.access',
    errorText:
      "PERMISSION_DENIED: Permission 'secretmanager.versions.access' denied for resource 'projects/demo/secrets/db-pass/versions/latest'",
  },
  {
    id: 'VERTEX_PREDICT',
    label: 'Vertex AI / Gemini Predict',
    permission: 'aiplatform.endpoints.predict',
    errorText:
      "403 PERMISSION_DENIED: Permission 'aiplatform.endpoints.predict' denied on resource",
  },
  {
    id: 'CLOUD_RUN_INVOKE',
    label: 'Private Cloud Run Invoke',
    permission: 'run.routes.invoke',
    errorText:
      "Error 403: Permission 'run.routes.invoke' denied on Cloud Run service",
  },
  {
    id: 'SA_ACT_AS',
    label: 'Service Account actAs',
    permission: 'iam.serviceAccounts.actAs',
    errorText:
      "Required 'iam.serviceAccounts.actAs' permission for 'projects/-/serviceAccounts/runtime-sa'",
  },
];

const WORKLOAD_BUNDLES = [
  {
    id: 'CLOUD_RUN_CICD',
    label: 'Cloud Run CI/CD',
    permissions: [
      'run.services.update',
      'iam.serviceAccounts.actAs',
      'artifactregistry.repositories.downloadArtifacts',
      'storage.objects.get',
    ],
  },
  {
    id: 'BQ_GCS_ANALYTICS',
    label: 'BigQuery + GCS',
    permissions: [
      'bigquery.jobs.create',
      'bigquery.tables.getData',
      'storage.objects.get',
      'storage.objects.create',
    ],
  },
  {
    id: 'VERTEX_AI_AGENT',
    label: 'Vertex AI Agent',
    permissions: [
      'aiplatform.endpoints.predict',
      'secretmanager.versions.access',
      'logging.logEntries.create',
      'storage.objects.get',
    ],
  },
  {
    id: 'TERRAFORM_SOVEREIGN',
    label: 'Terraform Runner',
    permissions: [
      'storage.objects.get',
      'storage.objects.create',
      'compute.instances.get',
      'iam.serviceAccounts.actAs',
    ],
  },
  {
    id: 'GCE_OPS_SECRETS',
    label: 'GCE + Secrets',
    permissions: [
      'compute.instances.get',
      'compute.instances.start',
      'secretmanager.versions.access',
      'logging.logEntries.list',
    ],
  },
];

function quickExtractPermission(text) {
  const m =
    String(text || '').match(
      /Permission\s+['"`]?([a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)['"`]?\s+denied/i
    ) ||
    String(text || '').match(
      /Required\s+['"`]?([a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+)['"`]?\s+permission/i
    ) ||
    String(text || '').match(
      /\b([a-z][a-z0-9]{1,24}\.[a-zA-Z][a-zA-Z0-9_]{1,36}\.[a-zA-Z][a-zA-Z0-9_]{1,36})\b/
    );
  if (m && m[1] && !/googleapis\.com|gserviceaccount\.com/i.test(m[1])) {
    return m[1];
  }
  return '';
}

function downloadText(filename, content, mime = 'text/markdown') {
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

export default function IamWhyDidThisFailDebugger({
  projectId,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [principals, setPrincipals] = useState([]);
  const [loadingPrincipals, setLoadingPrincipals] = useState(false);
  const [selectedPrincipal, setSelectedPrincipal] = useState('');
  const [errorText, setErrorText] = useState('');
  const [permission, setPermission] = useState('storage.objects.get');
  const [resource, setResource] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [showGuide, setShowGuide] = useState(false);
  const [ttlMinutes, setTtlMinutes] = useState(120);
  const [activeBundleId, setActiveBundleId] = useState('');
  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [customPermsText, setCustomPermsText] = useState(
    'storage.objects.get, bigquery.jobs.create, secretmanager.versions.access, pubsub.topics.publish'
  );
  const [compareBusy, setCompareBusy] = useState(false);
  const [saMatrix, setSaMatrix] = useState(null);
  const [denialsBusy, setDenialsBusy] = useState(false);
  const [recentDenials, setRecentDenials] = useState(null);
  const [analysisEngine, setAnalysisEngine] = useState('REGEX'); // REGEX | GEMINI_4
  const [aiModel, setAiModel] = useState('gemini-4-helium');
  const [preferredProvider, setPreferredProvider] = useState('AUTO');
  const [handoffSource, setHandoffSource] = useState('');
  const [activePipelineStage, setActivePipelineStage] = useState(null);
  const [showAllRoles, setShowAllRoles] = useState(false);

  const applyTtlLocally = (nextMinutes) => {
    const safeTtl = Math.min(Math.max(Number(nextMinutes) || 120, 15), 1440);
    const nextLabel = safeTtl >= 60 ? `${Math.round(safeTtl / 60)}h` : `${safeTtl}m`;
    const nextIso = new Date(Date.now() + safeTtl * 60 * 1000)
      .toISOString()
      .replace(/\.\d{3}Z$/, 'Z');
    const rewriteCel = (str = '') =>
      String(str || '')
        .replace(/timestamp\('[^']+'\)/g, `timestamp('${nextIso}')`)
        .replace(/cloudpulse-temp-[0-9]+[mh]-grant/g, `cloudpulse-temp-${nextLabel}-grant`)
        .replace(/temp_[0-9]+[mh]_debug_grant/g, `temp_${nextLabel}_debug_grant`)
        .replace(/Auto-expires at [0-9T:.-]+Z/g, `Auto-expires at ${nextIso}`);

    setTtlMinutes(safeTtl);
    setResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        remediation: prev.remediation
          ? {
              ...prev.remediation,
              ttlMinutes: safeTtl,
              ttlLabel: nextLabel,
              expiryIso: nextIso,
              tempCelCli: rewriteCel(prev.remediation.tempCelCli),
              terraformHcl: rewriteCel(prev.remediation.terraformHcl),
            }
          : prev.remediation,
        batchResults: prev.batchResults
          ? {
              ...prev.batchResults,
              consolidatedFixScript: rewriteCel(prev.batchResults.consolidatedFixScript),
              consolidatedTerraformHcl: rewriteCel(prev.batchResults.consolidatedTerraformHcl),
            }
          : prev.batchResults,
      };
    });
  };

  const loadPrincipals = useCallback(async () => {
    if (!projectId) return;
    setLoadingPrincipals(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/iam-debugger/principals`
      );
      const list = Array.isArray(data?.principals) ? data.principals : [];
      setPrincipals(list);
      if (list.length > 0) {
        const preferred =
          list.find((p) => p.kind === 'SERVICE_ACCOUNT') || list[0];
        setSelectedPrincipal((prev) => prev || preferred.member);
      }
    } catch {
      setPrincipals([]);
    } finally {
      setLoadingPrincipals(false);
    }
  }, [projectId]);

  useEffect(() => {
    // Reset project-scoped results when switching GCP projects (unless a Cloud Logs handoff is pending)
    let hasPendingHandoff = false;
    try {
      hasPendingHandoff = Boolean(sessionStorage.getItem('cloudpulse_iam_debugger_handoff'));
    } catch {
      // ignore
    }
    if (!hasPendingHandoff) {
      setResult(null);
      setSaMatrix(null);
      setRecentDenials(null);
      setSelectedPrincipal('');
    }
    loadPrincipals();
  }, [loadPrincipals]);

  // Consume 1-click 403 log handoff from Cloud Logs & Shell (/logs)
  useEffect(() => {
    if (!projectId) return;
    try {
      const raw = sessionStorage.getItem('cloudpulse_iam_debugger_handoff');
      if (!raw) return;
      const payload = JSON.parse(raw);
      const errTxt = String(payload?.errorText || '').trim();
      const extractedPerm =
        String(payload?.permission || '').trim() || quickExtractPermission(errTxt);
      if (errTxt) setErrorText(errTxt);
      setPermission(extractedPerm || '');
      if (payload?.resource) setResource(payload.resource);
      if (payload?.principal) setSelectedPrincipal(payload.principal);
      setHandoffSource(payload?.source || 'CLOUD_LOGS');
      const needsLlm = !extractedPerm && Boolean(errTxt);
      if (needsLlm) setAnalysisEngine('GEMINI_4');
      // Defer removal by 250ms so React 18 StrictMode double-mount preserves state,
      // while deduping the network POST via window.__cpLastIamHandoffId.
      const handoffId = payload?.id || errTxt;
      setTimeout(() => {
        try {
          sessionStorage.removeItem('cloudpulse_iam_debugger_handoff');
        } catch {
          // ignore
        }
      }, 250);
      if (window.__cpLastIamHandoffId === handoffId) return;
      window.__cpLastIamHandoffId = handoffId;
      runTroubleshoot({
        errorText: errTxt,
        permission: extractedPerm || '',
        resource: payload?.resource || '',
        principal: payload?.principal || selectedPrincipal,
        useAiAnalysis: needsLlm,
      });
    } catch {
      // ignore storage parse errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const harvestRecentDenials = async () => {
    if (!projectId) return;
    setDenialsBusy(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/iam-debugger/recent-denials`
      );
      setRecentDenials(data);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Harvested ${data?.count || 0} real 403 PERMISSION_DENIED audit log events (7d)`
        );
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Failed to harvest 403 denials.');
      }
    } finally {
      setDenialsBusy(false);
    }
  };

  const parseCustomPerms = (raw = customPermsText) => [
    ...new Set(
      String(raw || '')
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter((s) => /^[a-z][a-z0-9]+\.[a-zA-Z0-9_]+\.[a-zA-Z0-9_]+$/.test(s))
    ),
  ].slice(0, 12);

  const getActiveBundlePermissions = () => {
    if (activeBundleId === 'CUSTOM') return parseCustomPerms();
    const b = WORKLOAD_BUNDLES.find((x) => x.id === activeBundleId);
    return b ? b.permissions : [];
  };

  const runCompareAllSas = async (overridePerms = null) => {
    if (!projectId) return;
    const perms =
      Array.isArray(overridePerms) && overridePerms.length > 0
        ? overridePerms
        : getActiveBundlePermissions();
    if (perms.length === 0) {
      if (typeof onShowError === 'function') {
        onShowError('Select a Workload Preflight Bundle or enter custom permissions first.');
      }
      return;
    }
    setCompareBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/iam-debugger/compare-sas`,
        { permissions: perms }
      );
      setSaMatrix(data);
      if (typeof onShowToast === 'function') {
        onShowToast(
          `Scored ${data?.totalServiceAccounts || 0} live Service Accounts (${data?.readyCount || 0} fully ready)`
        );
      }
    } catch (err) {
      if (typeof onShowError === 'function') {
        onShowError(err?.response?.data?.error || err?.message || 'Failed to compare project Service Accounts.');
      }
    } finally {
      setCompareBusy(false);
    }
  };

  const runTroubleshoot = async (overrides = {}) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const bundlePerms = getActiveBundlePermissions();
      const effectiveBatchPermissions =
        overrides.batchPermissions !== undefined
          ? overrides.batchPermissions
          : bundlePerms.length > 0
            ? bundlePerms
            : undefined;
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/iam-debugger/troubleshoot`,
        {
          principal: overrides.principal !== undefined ? overrides.principal : selectedPrincipal,
          permission: overrides.permission !== undefined ? overrides.permission : permission,
          resource: overrides.resource !== undefined ? overrides.resource : resource,
          errorText: overrides.errorText !== undefined ? overrides.errorText : errorText,
          ttlMinutes: overrides.ttlMinutes !== undefined ? overrides.ttlMinutes : ttlMinutes,
          batchPermissions: effectiveBatchPermissions,
          useAiAnalysis:
            overrides.useAiAnalysis !== undefined
              ? Boolean(overrides.useAiAnalysis)
              : analysisEngine === 'GEMINI_4',
          model: aiModel,
          preferredProvider,
        }
      );
      setResult(data);
      if (data?.input?.permission && !overrides.permission) {
        setPermission(data.input.permission);
      }
      if (typeof onShowToast === 'function') {
        onShowToast(
          `IAM Trace complete: ${data?.verdict?.access || 'DONE'} (${data?.input?.permission || permission})`
        );
      }
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'IAM troubleshoot request failed.';
      if (typeof onShowError === 'function') onShowError(msg);
    } finally {
      setBusy(false);
    }
  };

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text || '').catch(() => {});
    if (typeof onShowToast === 'function') onShowToast(`Copied ${label} to clipboard`);
  };

  const exportDossier = () => {
    if (!result) return;
    const lines = [
      `# CloudPulse IAM "Why Did This Fail?" Debug Dossier`,
      '',
      `- **Project**: \`${projectId}\``,
      `- **Principal**: \`${result.input?.principal}\``,
      `- **Permission**: \`${result.input?.permission}\``,
      `- **Resource**: \`${result.input?.fullResourceName}\``,
      `- **Verdict**: **${result.verdict?.access}** — ${result.verdict?.summary}`,
      `- **Recommended Least-Privilege Role**: \`${result.recommendation?.role}\` (${result.recommendation?.reason})`,
      '',
      `## Option 1: Time-Bound ${result.remediation?.ttlLabel || '2h'} Auto-Expiring CEL Grant (Recommended)`,
      '```bash',
      result.remediation?.tempCelCli || '',
      '```',
      '',
      '## Option 2: Permanent Least-Privilege Grant',
      '```bash',
      result.remediation?.permanentCli || '',
      '```',
      '',
      '## Option 3: Terraform HCL',
      '```hcl',
      result.remediation?.terraformHcl || '',
      '```',
    ];
    downloadText(`cloudpulse-iam-debug-${projectId}.md`, lines.join('\n'));
    if (typeof onShowToast === 'function') onShowToast('Exported IAM Debug Dossier (.md)');
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Key className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Live IAM &ldquo;Why Did This Fail?&rdquo; Debugger &amp; Least-Privilege Simulator
          </h3>
          {handoffSource && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
              Handed Off From Cloud Logs
            </span>
          )}
          <button
            type="button"
            data-feature-id="IAM_DEBUGGER_TOGGLE_GUIDE"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50 cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>{showGuide ? 'Hide Guide' : 'What is this?'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={denialsBusy}
            onClick={harvestRecentDenials}
            data-feature-id="IAM_DEBUGGER_HARVEST_BTN"
            className="inline-flex items-center gap-1 rounded-md border border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${denialsBusy ? 'animate-spin' : ''}`} />
            <span>{denialsBusy ? 'Harvesting 403s...' : 'Harvest Live 403 Denials (7d)'}</span>
          </button>
          {result && (
            <button
              type="button"
              data-feature-id="IAM_DEBUGGER_EXPORT_MD"
              onClick={exportDossier}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-amber-500/50 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-500" />
              <span>Dossier .md</span>
            </button>
          )}
        </div>
      </div>

      {showGuide && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-[11.5px] text-zinc-600 dark:text-zinc-400 space-y-1.5">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
            Stop guessing 403 PERMISSION_DENIED errors or over-granting roles/editor.
          </div>
          <p className="leading-relaxed">
            Paste any real Google Cloud <code className="font-mono">403 PERMISSION_DENIED</code> stack trace (or pick a live Service Account + permission). CloudPulse queries <strong>Google Policy Troubleshooter API</strong>, expands your principal&apos;s <strong>live assigned IAM roles</strong> via <code className="font-mono">iam.googleapis.com/v1/roles/*</code>, checks <code className="font-mono">testIamPermissions</code>, and compiles a <strong>Time-Bound 2h Auto-Expiring CEL Grant</strong>, <strong>PAM JIT</strong>, and <strong>Terraform HCL</strong> for the exact narrowest predefined role.
          </p>
        </div>
      )}

      {/* Clean 2-Engine Choice: Free Deterministic Regex vs. Gemini 4 LLM (API Key or Vertex AI) */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAnalysisEngine('REGEX')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              analysisEngine === 'REGEX'
                ? 'border-amber-500 bg-amber-500/10 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-amber-500/40'
            }`}
          >
            <div>
              <div
                className={`text-xs font-extrabold flex items-center gap-1.5 ${
                  analysisEngine === 'REGEX'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                <Play className="w-3.5 h-3.5 text-amber-500" />
                <span>Engine 1: Deterministic Regex &amp; Live IAM</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Instant &lt;1ms error parsing + live GCP role expansion · Zero LLM cost
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0">
              $0.00 FREE
            </span>
          </button>

          <button
            type="button"
            data-feature-id="IAM_DEBUGGER_AI_ANALYZE_BTN"
            onClick={() => setAnalysisEngine('GEMINI_4')}
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left cursor-pointer transition-all ${
              analysisEngine === 'GEMINI_4'
                ? 'border-amber-500 bg-amber-500/10 shadow-xs'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-amber-500/40'
            }`}
          >
            <div>
              <div
                className={`text-xs font-extrabold flex items-center gap-1.5 ${
                  analysisEngine === 'GEMINI_4'
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Engine 2: Gemini 4 LLM Deep Stack-Trace Analyzer</span>
              </div>
              <div className="text-[10.5px] text-zinc-500 mt-0.5">
                Decodes messy Terraform/gRPC/VPC-SC/Org-Policy traces · Choose Vertex AI or API Key
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold shrink-0">
              LLM MODE
            </span>
          </button>
        </div>

        {/* Only reveal the Vertex AI / API Key Dual-Engine Bar when Engine 2 (LLM) is chosen */}
        {analysisEngine === 'GEMINI_4' && (
          <ZeroSniffingWebCryptoEnclaveBar
            projectId={projectId}
            compact
            selectedModel={aiModel}
            onChangeModel={setAiModel}
            preferredProvider={preferredProvider}
            onChangePreferredProvider={setPreferredProvider}
            onShowToast={onShowToast}
          />
        )}
      </div>

      {/* 6 One-Click Real 403 Error Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-bold text-zinc-500 mr-1">Common 403 Scenarios:</span>
        {REAL_403_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setActiveBundleId('');
              setErrorText(p.errorText);
              setPermission(p.permission);
              runTroubleshoot({
                errorText: p.errorText,
                permission: p.permission,
                batchPermissions: [],
              });
            }}
            className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-colors ${
              permission === p.permission
                ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* 5 Multi-Permission Workload Preflight Bundles */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-bold text-zinc-500 mr-1">Workload Preflight Bundles:</span>
        {WORKLOAD_BUNDLES.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setActiveBundleId(b.id);
              setSaMatrix(null);
              setPermission(b.permissions[0]);
              runTroubleshoot({
                permission: b.permissions[0],
                batchPermissions: b.permissions,
              });
            }}
            className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-colors ${
              activeBundleId === b.id
                ? 'border-amber-500 bg-amber-500 text-zinc-950'
                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/40'
            }`}
          >
            {b.label} ({b.permissions.length} perms)
          </button>
        ))}
        <button
          type="button"
          data-feature-id="IAM_DEBUGGER_CUSTOM_PERMS_BTN"
          onClick={() => setShowCustomBuilder((v) => !v)}
          className={`px-2.5 py-1 rounded-full border text-[10.5px] font-bold cursor-pointer transition-colors ${
            activeBundleId === 'CUSTOM' || showCustomBuilder
              ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-300'
              : 'border-dashed border-zinc-400 dark:border-zinc-600 text-zinc-600 dark:text-zinc-300 hover:border-amber-500/50'
          }`}
        >
          + Custom Permissions (1–12)
        </button>
        {activeBundleId && (
          <button
            type="button"
            onClick={() => {
              setActiveBundleId('');
              setSaMatrix(null);
            }}
            className="px-2 py-1 rounded-full border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            Clear Bundle
          </button>
        )}
      </div>

      {/* Custom Multi-Permission Preflight Builder */}
      {showCustomBuilder && (
        <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.04] space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              Custom Workload Permission List (Paste 1–12 comma or newline-separated GCP permissions)
            </span>
            <span className="text-[10.5px] font-bold text-zinc-500">
              {parseCustomPerms().length} valid permission(s) detected
            </span>
          </div>
          <textarea
            rows={2}
            value={customPermsText}
            onChange={(e) => setCustomPermsText(e.target.value)}
            placeholder="storage.objects.get, bigquery.jobs.create, secretmanager.versions.access"
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 font-mono text-[11px] p-2"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || parseCustomPerms().length === 0}
              onClick={() => {
                const perms = parseCustomPerms();
                setActiveBundleId('CUSTOM');
                setSaMatrix(null);
                setPermission(perms[0]);
                runTroubleshoot({ permission: perms[0], batchPermissions: perms });
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3 h-3" />
              <span>Run Custom Preflight ({parseCustomPerms().length} perms)</span>
            </button>
            <button
              type="button"
              disabled={compareBusy || parseCustomPerms().length === 0}
              onClick={() => {
                const perms = parseCustomPerms();
                setActiveBundleId('CUSTOM');
                runCompareAllSas(perms);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md border border-amber-500/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
            >
              <span>{compareBusy ? 'Comparing All SAs...' : 'Compare All Project SAs'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Live Harvested 7d 403 PERMISSION_DENIED Audit Events */}
      {recentDenials && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.05] p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              Live 7-Day Cloud Audit Log 403 PERMISSION_DENIED Events ({recentDenials.count || 0})
            </span>
            <button
              type="button"
              onClick={() => setRecentDenials(null)}
              className="text-[10.5px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          {(!recentDenials.denials || recentDenials.denials.length === 0) ? (
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
              Zero 403 PERMISSION_DENIED audit log events recorded in {projectId} over the last 7 days.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {recentDenials.denials.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const member = d.principal.endsWith('.gserviceaccount.com')
                      ? `serviceAccount:${d.principal}`
                      : `user:${d.principal}`;
                    const perm = String(d.extractedPermission || '').trim();
                    const needsLlm = !perm;
                    setSelectedPrincipal(member);
                    setErrorText(d.message || d.methodName);
                    setPermission(perm);
                    if (d.resourceName) setResource(d.resourceName);
                    if (needsLlm) setAnalysisEngine('GEMINI_4');
                    runTroubleshoot({
                      principal: member,
                      errorText: d.message || d.methodName,
                      permission: perm,
                      resource: d.resourceName || '',
                      useAiAnalysis: needsLlm,
                    });
                  }}
                  className="w-full text-left p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-amber-500/50 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <strong className="text-red-600 dark:text-red-400">{d.principal}</strong>
                    <span className="text-zinc-500">{String(d.timestamp).slice(0, 19).replace('T', ' ')}</span>
                  </div>
                  <div className="text-[10.5px] text-zinc-600 dark:text-zinc-400 truncate">
                    <code className="font-mono">{d.methodName}</code> — {d.message}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Input Workbench */}
      <div className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 space-y-3 text-xs">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 mb-1">
            Paste Any Real GCP 403 PERMISSION_DENIED Error (Auto-Extracts Permission, Resource &amp; Principal)
          </label>
          <textarea
            rows={2}
            value={errorText}
            onChange={(e) => {
              const next = e.target.value;
              setErrorText(next);
              const extractedPerm = quickExtractPermission(next);
              if (extractedPerm) setPermission(extractedPerm);
              const resMatch = next.match(/(\/\/[a-z0-9-]+\.googleapis\.com\/[^\s'"`,)]+)/i);
              if (resMatch) setResource(resMatch[1]);
            }}
            placeholder="e.g. Error 403: Permission 'storage.objects.get' denied on resource '//storage.googleapis.com/projects/_/buckets/my-bucket'"
            className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-950 text-amber-200 font-mono text-[11px] p-2.5"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-5">
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-zinc-500">
                Live Project Principal / Service Account ({principals.length})
              </label>
              <button
                type="button"
                onClick={loadPrincipals}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 cursor-pointer"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${loadingPrincipals ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
            <select
              value={selectedPrincipal}
              onChange={(e) => setSelectedPrincipal(e.target.value)}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            >
              <option value="">(Active gcloud session caller)</option>
              {selectedPrincipal &&
                !principals.some((p) => p.member === selectedPrincipal) && (
                  <option value={selectedPrincipal}>
                    [From Log / External] {selectedPrincipal}
                  </option>
                )}
              {principals.map((p) => (
                <option key={p.member} value={p.member}>
                  {p.kind === 'SERVICE_ACCOUNT' ? '[SA] ' : '[User] '}
                  {p.email} ({p.roles.length} roles)
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-4">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Target IAM Permission
            </label>
            <input
              value={permission}
              onChange={(e) => setPermission(e.target.value)}
              placeholder="e.g. storage.objects.get"
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-[10px] font-bold text-zinc-500 mb-1">
              Full Resource Name (Optional)
            </label>
            <input
              value={resource}
              onChange={(e) => setResource(e.target.value)}
              placeholder={`//cloudresourcemanager.googleapis.com/projects/${projectId || ''}`}
              className="w-full rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Bottom Form Action Bar — Primary CTA sits naturally after choosing all options */}
        <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
            Target:{' '}
            <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
              {selectedPrincipal || '(active session caller)'}
            </code>{' '}
            ·{' '}
            <code className="font-mono font-bold text-amber-700 dark:text-amber-300">
              {permission || (errorText ? 'auto-extract from trace' : 'enter permission')}
            </code>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => runTroubleshoot()}
            data-feature-id="IAM_DEBUGGER_RUN_BTN"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50 shadow-xs shrink-0"
          >
            {analysisEngine === 'GEMINI_4' ? (
              <Sparkles className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            <span>
              {busy
                ? analysisEngine === 'GEMINI_4'
                  ? 'Tracing + Running Gemini 4...'
                  : 'Tracing Live IAM...'
                : analysisEngine === 'GEMINI_4'
                  ? 'Run Trace + Gemini 4 Analysis'
                  : 'Trace Permission Live ($0.00)'}
            </span>
          </button>
        </div>
      </div>

      {/* Live 3-Engine Trace Result */}
      {result && (
        <div className="space-y-4 text-xs">
          {/* 4-Stage Interactive Visual IAM Evaluation Pipeline */}
          {(() => {
            const rawPrincipal = String(result.input?.principal || '');
            const isActiveCaller = rawPrincipal.includes('active session caller');
            const isSa = rawPrincipal.startsWith('serviceAccount:');
            const cleanPrincipal = rawPrincipal.replace(/^(serviceAccount:|user:|group:)/, '');
            const roles = Array.isArray(result.targetRoles) ? result.targetRoles : [];
            const conditionalCount = roles.filter((r) => Boolean(r.condition)).length;
            const verifiedCount = roles.filter((r) => r.expansionStatus === 'VERIFIED').length;
            const unexpandedCount = roles.filter((r) => r.expansionStatus === 'UNEXPANDED').length;
            const totalPermsScanned = roles.reduce(
              (acc, r) => acc + (Number(r.totalPermissions) || 0),
              0
            );
            const ptLive = result.policyTroubleshooter?.status === 'LIVE_API';
            const granted =
              result.verdict?.access === 'GRANTED' ||
              result.verdict?.access === 'CALLER_GRANTED';

            const stages = [
              {
                id: 'PRINCIPAL',
                step: '1. Principal Identity',
                val: cleanPrincipal || '(active session)',
                sub: isActiveCaller
                  ? 'Active gcloud session'
                  : isSa
                    ? 'Service Account'
                    : 'User / Group',
                tone: 'ok',
                badge: isActiveCaller ? 'SESSION' : 'RESOLVED',
              },
              {
                id: 'ROLES',
                step: '2. Project Roles Bound',
                val: isActiveCaller
                  ? 'Session testIamPermissions'
                  : `${roles.length} direct role${roles.length === 1 ? '' : 's'}`,
                sub: isActiveCaller
                  ? 'Evaluated directly via live token'
                  : conditionalCount > 0
                    ? `${conditionalCount} conditional CEL binding${conditionalCount === 1 ? '' : 's'}`
                    : roles.length > 0
                      ? 'Unconditional project bindings'
                      : 'No direct project IAM roles',
                tone: isActiveCaller ? 'warn' : roles.length > 0 ? 'ok' : 'fail',
                badge: isActiveCaller ? 'LIVE TOKEN' : roles.length > 0 ? 'BOUND' : '0 ROLES',
              },
              {
                id: 'EXPANSION',
                step: '3. Role Expansion Engine',
                val: ptLive
                  ? 'Policy Troubleshooter + IAM'
                  : isActiveCaller
                    ? 'Live testIamPermissions'
                    : `${verifiedCount}/${roles.length} roles expanded`,
                sub:
                  totalPermsScanned > 0
                    ? `${totalPermsScanned.toLocaleString()} permissions inspected`
                    : unexpandedCount > 0
                      ? `${unexpandedCount} role(s) unexpanded`
                      : 'Zero permissions to expand',
                tone: unexpandedCount > 0 ? 'warn' : 'ok',
                badge: ptLive ? 'PT API' : unexpandedCount > 0 ? 'PARTIAL' : 'VERIFIED',
              },
              {
                id: 'VERDICT',
                step: '4. Access Verdict',
                val: result.verdict?.access || 'EVALUATED',
                sub: granted
                  ? result.verdict?.grantedByRole
                    ? `Via ${result.verdict.grantedByRole}`
                    : 'Allowed by live IAM'
                  : `Fix: ${result.recommendation?.role || 'least-privilege role'}`,
                tone: granted ? 'ok' : 'fail',
                badge: granted ? 'ALLOWED' : 'DENIED',
              },
            ];

            return (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
                  {stages.map((s, idx) => {
                    const isSelected = activePipelineStage === s.id;
                    const borderTone = isSelected
                      ? 'border-amber-500 ring-1 ring-amber-500/40 bg-amber-500/[0.08]'
                      : s.tone === 'ok'
                        ? 'border-emerald-500/30 bg-emerald-500/[0.05] hover:border-emerald-500/60'
                        : s.tone === 'warn'
                          ? 'border-amber-500/40 bg-amber-500/[0.05] hover:border-amber-500/70'
                          : 'border-red-500/35 bg-red-500/[0.06] hover:border-red-500/60';
                    const badgeTone =
                      s.tone === 'ok'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : s.tone === 'warn'
                          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                          : 'bg-red-500/15 text-red-700 dark:text-red-300';
                    return (
                      <div key={s.id} className="relative flex items-stretch">
                        <button
                          type="button"
                          onClick={() =>
                            setActivePipelineStage((prev) => (prev === s.id ? null : s.id))
                          }
                          title={`${s.step}: ${s.val} — Click to inspect live evidence`}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${borderTone}`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[10px] font-bold text-zinc-500">{s.step}</span>
                            <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${badgeTone}`}>
                              {s.badge}
                            </span>
                          </div>
                          <div className="font-extrabold text-zinc-900 dark:text-zinc-100 truncate mt-1">
                            {s.val}
                          </div>
                          <div className="text-[10px] text-zinc-500 truncate mt-0.5">{s.sub}</div>
                        </button>
                        {idx < stages.length - 1 && (
                          <ArrowRight className="hidden lg:block w-3.5 h-3.5 text-zinc-400 shrink-0 self-center -mx-1 z-10 pointer-events-none" />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Inline Stage X-Ray Evidence Drawer */}
                {activePipelineStage && (
                  <div className="p-3 rounded-xl border border-amber-500/35 bg-zinc-50/80 dark:bg-zinc-900/60 text-[11px] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                        Stage X-Ray Evidence ·{' '}
                        {stages.find((x) => x.id === activePipelineStage)?.step}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActivePipelineStage(null)}
                        className="text-[10px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {activePipelineStage === 'PRINCIPAL' && (
                      <div className="space-y-1 text-zinc-700 dark:text-zinc-300">
                        <div>
                          <strong>Identity:</strong>{' '}
                          <code className="font-mono">{rawPrincipal}</code>
                        </div>
                        <div>
                          <strong>Target Permission:</strong>{' '}
                          <code className="font-mono">{result.input?.permission || '(inferred via LLM)'}</code>
                        </div>
                        <div className="break-all">
                          <strong>Target Resource:</strong>{' '}
                          <code className="font-mono">{result.input?.fullResourceName}</code>
                        </div>
                      </div>
                    )}
                    {activePipelineStage === 'ROLES' && (
                      <div className="space-y-1 text-zinc-700 dark:text-zinc-300">
                        {roles.length === 0 ? (
                          <div>
                            No direct project-level IAM bindings found in <strong>{projectId}</strong>.
                            {isActiveCaller &&
                              ' Select a specific Service Account above to inspect its direct project roles.'}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {roles.map((r, i) => (
                              <span
                                key={`${r.role}-${i}`}
                                className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 font-mono text-[10px]"
                              >
                                {r.role}
                                {r.condition ? ` [CEL: ${r.condition.title || 'cond'}]` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {activePipelineStage === 'EXPANSION' && (
                      <div className="space-y-1 text-zinc-700 dark:text-zinc-300">
                        <div>
                          <strong>Policy Troubleshooter API:</strong>{' '}
                          <code className="font-mono">{result.policyTroubleshooter?.status}</code>
                          {result.policyTroubleshooter?.note && (
                            <span className="ml-1.5 text-zinc-500">
                              ({result.policyTroubleshooter.note})
                            </span>
                          )}
                        </div>
                        <div>
                          <strong>IAM Role Expansion:</strong> {verifiedCount} verified, {unexpandedCount} unexpanded ·{' '}
                          <strong>{totalPermsScanned.toLocaleString()}</strong> total permissions scanned.
                        </div>
                      </div>
                    )}
                    {activePipelineStage === 'VERDICT' && (
                      <div className="space-y-1.5 text-zinc-700 dark:text-zinc-300">
                        <div>{result.verdict?.summary}</div>
                        {result.remediation?.verifyCli && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200 dark:border-zinc-800">
                            <code className="font-mono text-[10px] break-all">
                              {result.remediation.verifyCli}
                            </code>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                data-feature-id="IAM_DEBUGGER_REVERIFY_BTN"
                                disabled={busy}
                                onClick={() => runTroubleshoot()}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-extrabold cursor-pointer disabled:opacity-50"
                              >
                                <RefreshCw className={`w-2.5 h-2.5 ${busy ? 'animate-spin' : ''}`} />
                                <span>Re-Verify Live Now</span>
                              </button>
                              {typeof onRunInShell === 'function' && (
                                <button
                                  type="button"
                                  onClick={() => onRunInShell(result.remediation.verifyCli)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold cursor-pointer"
                                >
                                  <Terminal className="w-2.5 h-2.5" />
                                  <span>Run in Shell</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => copyText(result.remediation.verifyCli, 'verify IAM CLI')}
                                className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                              >
                                Copy CLI
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Multi-Permission Workload Preflight Batch Checklist */}
          {result.batchResults && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.05] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                  Workload Preflight Readiness: {result.batchResults.grantedCount} / {result.batchResults.total} Permissions Granted
                  {result.batchResults.principalEvaluated && (
                    <span className="ml-2 text-[10.5px] font-semibold text-zinc-500">
                      · {result.batchResults.principalEvaluated}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {result.batchResults.consolidatedMissingRoles?.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 text-[10px] font-extrabold">
                      Missing {result.batchResults.consolidatedMissingRoles.length} Minimal Role(s)
                    </span>
                  )}
                  <button
                    type="button"
                    data-feature-id="IAM_DEBUGGER_COMPARE_SAS_BTN"
                    disabled={compareBusy}
                    onClick={() =>
                      runCompareAllSas(result.batchResults.checks.map((c) => c.permission))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-amber-500/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    <span>{compareBusy ? 'Comparing SAs...' : 'Compare All Project SAs'}</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {result.batchResults.checks.map((c) => (
                  <button
                    key={c.permission}
                    type="button"
                    onClick={() => {
                      setPermission(c.permission);
                      runTroubleshoot({ permission: c.permission });
                    }}
                    title={c.reason || `Inspect ${c.permission}`}
                    className={`w-full text-left flex items-center justify-between gap-2 p-2 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                      c.granted
                        ? 'border-emerald-500/35 bg-emerald-500/[0.06] hover:border-emerald-500/70'
                        : 'border-red-500/35 bg-red-500/[0.05] hover:border-red-500/70'
                    }`}
                  >
                    <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{c.permission}</code>
                    {c.granted ? (
                      <span className="text-emerald-700 dark:text-emerald-300 font-extrabold text-[10px]">GRANTED</span>
                    ) : (
                      <span className="text-red-700 dark:text-red-300 font-extrabold text-[10px]">
                        MISSING → {c.recommendedRole}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              {(result.batchResults.consolidatedFixScript || result.batchResults.ciPreflightScript) && (
                <div className="pt-1.5 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-bold text-zinc-600 dark:text-zinc-400">
                    {result.batchResults.consolidatedFixScript
                      ? `Consolidated Least-Privilege Fix (${result.batchResults.consolidatedMissingRoles.join(', ')})`
                      : 'All Required Permissions Ready — Export CI/CD Pre-Flight Gate'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {result.batchResults.consolidatedFixScript && typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(result.batchResults.consolidatedFixScript)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        <span>Run Consolidated Fix in Shell</span>
                      </button>
                    )}
                    {result.batchResults.consolidatedFixScript && (
                      <button
                        type="button"
                        onClick={() => copyText(result.batchResults.consolidatedFixScript, 'consolidated fix script')}
                        className="px-2.5 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                      >
                        Copy CLI
                      </button>
                    )}
                    {result.batchResults.consolidatedTerraformHcl && (
                      <button
                        type="button"
                        onClick={() => copyText(result.batchResults.consolidatedTerraformHcl, 'consolidated Terraform HCL')}
                        className="px-2.5 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                      >
                        Copy Terraform HCL
                      </button>
                    )}
                    {result.batchResults.ciPreflightScript && (
                      <>
                        <button
                          type="button"
                          data-feature-id="IAM_DEBUGGER_CI_GATE_BTN"
                          onClick={() => copyText(result.batchResults.ciPreflightScript, 'CI/CD pre-flight gate script')}
                          className="px-2.5 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                        >
                          Copy CI Gate .sh
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadText(`ci-iam-preflight-${projectId}.sh`, result.batchResults.ciPreflightScript);
                            if (typeof onShowToast === 'function') {
                              onShowToast('Downloaded ci-iam-preflight.sh');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-zinc-300 dark:border-zinc-700 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Download className="w-3 h-3 text-amber-500" />
                          <span>ci-preflight.sh</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Before -> After Least-Privilege Blast-Radius Comparison */}
              {result.batchResults.blastRadiusComparison && (
                <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/[0.05] flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      Before → After Blast Radius:
                    </span>
                    {result.batchResults.blastRadiusComparison.addedRoleCount === 0 ? (
                      <span className="text-zinc-700 dark:text-zinc-300">
                        Zero new roles needed — principal already satisfies all{' '}
                        <strong>{result.batchResults.total}</strong> required permissions
                      </span>
                    ) : (
                      <span className="text-zinc-700 dark:text-zinc-300">
                        <strong>{result.batchResults.blastRadiusComparison.currentRoleCount}</strong> current role(s) +{' '}
                        <strong>{result.batchResults.blastRadiusComparison.addedRoleCount}</strong> minimal role(s) ={' '}
                        <strong>{result.batchResults.blastRadiusComparison.afterRoleCount}</strong> total
                      </span>
                    )}
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold">
                    {result.batchResults.blastRadiusComparison.addedRoleCount === 0
                      ? '0% blast-radius increase'
                      : `Avoids ~${result.batchResults.blastRadiusComparison.avoidedPerms.toLocaleString()} roles/editor perms (${result.batchResults.blastRadiusComparison.reductionPct}% smaller)`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* All-SA Readiness Matrix (Rendered independently even before running a single trace) */}
        </div>
      )}

      {saMatrix && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.05] p-3.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
              All-SA Readiness Matrix ({saMatrix.readyCount} / {saMatrix.totalServiceAccounts} Service Accounts Ready for {saMatrix.permissions?.length || 0} perms)
            </span>
            <button
              type="button"
              onClick={() => setSaMatrix(null)}
              className="text-[10px] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Close Matrix
            </button>
          </div>
          <div className="space-y-1 max-h-56 overflow-y-auto">
            {(saMatrix.matrix || []).map((row) => (
              <button
                key={row.member}
                type="button"
                onClick={() => {
                  setSelectedPrincipal(row.member);
                  runTroubleshoot({
                    principal: row.member,
                    batchPermissions: saMatrix.permissions,
                  });
                }}
                className={`w-full text-left flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                  row.ready
                    ? 'border-emerald-500/35 bg-emerald-500/[0.06] hover:border-emerald-500/70'
                    : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:border-amber-500/50'
                }`}
              >
                <div className="truncate flex items-center gap-1.5">
                  <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{row.email}</code>
                  <span className="text-[10px] text-zinc-500">({row.roleCount} roles)</span>
                  {row.disabled && (
                    <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-700 dark:text-red-300 text-[9.5px] font-extrabold">
                      DISABLED SA
                    </span>
                  )}
                  {row.conditionalRoleCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold">
                      {row.conditionalRoleCount} conditional
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {row.missingRoles?.length > 0 && (
                    <span className="text-[10px] text-zinc-500">
                      Needs: {row.missingRoles.join(', ')}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      row.ready
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    {row.grantedCount}/{row.total} ({row.readinessPct}%)
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {result && (
        <div className="space-y-4 text-xs">

          {/* Engine 2: Dual-Engine Gemini 4 Deep Stack-Trace & Hidden-Blocker Analysis */}
          {analysisEngine === 'GEMINI_4' && result.aiAnalysis && (
            <div className="rounded-xl border border-amber-500/45 bg-amber-500/[0.06] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Gemini 4 Deep Stack-Trace &amp; Hidden-Blocker Analysis</span>
                </div>
                {result.aiAnalysis.ok ? (
                  <div className="flex items-center gap-1.5">
                    {result.aiAnalysis.rootCauseCategory && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                        {result.aiAnalysis.rootCauseCategory}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      {result.aiAnalysis.modelUsed}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                    Dual-Engine Setup Needed
                  </span>
                )}
              </div>

              {result.aiAnalysis.ok ? (
                <>
                  <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {result.aiAnalysis.plainEnglishDiagnosis}
                  </p>
                  {Array.isArray(result.aiAnalysis.hiddenTrapsToCheck) &&
                    result.aiAnalysis.hiddenTrapsToCheck.length > 0 && (
                      <ul className="text-[11px] text-zinc-600 dark:text-zinc-400 list-disc pl-4 space-y-0.5">
                        {result.aiAnalysis.hiddenTrapsToCheck.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    )}
                  {result.aiAnalysis.recommendedCli && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-amber-500/20">
                      <code className="font-mono text-[10.5px] text-zinc-800 dark:text-zinc-200 break-all">
                        {result.aiAnalysis.recommendedCli}
                      </code>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {typeof onRunInShell === 'function' && (
                          <button
                            type="button"
                            onClick={() => onRunInShell(result.aiAnalysis.recommendedCli)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 text-zinc-950 text-[10px] font-extrabold cursor-pointer"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>Run in Shell</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => copyText(result.aiAnalysis.recommendedCli, 'AI fix CLI')}
                          className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  {result.aiAnalysis.reason} — Enable Vertex AI or unlock a Gemini API key in the enclave bar above.
                </div>
              )}
            </div>
          )}

          {/* Verdict Banner */}
          <div
            className={`p-3.5 rounded-xl border flex flex-wrap items-start justify-between gap-3 ${
              result.verdict?.access === 'GRANTED' || result.verdict?.access === 'CALLER_GRANTED'
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-red-500/40 bg-red-500/10'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-extrabold text-zinc-900 dark:text-zinc-100">
                {result.verdict?.access === 'GRANTED' || result.verdict?.access === 'CALLER_GRANTED' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-500 shrink-0" />
                )}
                <span>Verdict: {result.verdict?.access}</span>
                <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-zinc-900/10 dark:bg-zinc-950/60">
                  {result.input?.permission}
                </code>
              </div>
              <p className="text-[11.5px] text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {result.verdict?.summary}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold text-zinc-500">Recommended Least-Privilege Role</div>
              <code className="font-mono text-xs font-extrabold text-amber-700 dark:text-amber-300">
                {result.recommendation?.role}
              </code>
            </div>
          </div>

          {/* Live Assigned Roles Expansion Table */}
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Live Role Expansion for {result.input?.principal} ({result.targetRoles?.length || 0} project roles)
              </div>
              <div className="flex items-center gap-2 text-[10.5px] text-zinc-500">
                <span>
                  Policy Troubleshooter API: <strong>{result.policyTroubleshooter?.status}</strong>
                </span>
                {result.policyTroubleshooter?.enableCli && typeof onRunInShell === 'function' && (
                  <button
                    type="button"
                    onClick={() => onRunInShell(result.policyTroubleshooter.enableCli)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold cursor-pointer"
                  >
                    <Terminal className="w-3 h-3" />
                    <span>Enable API</span>
                  </button>
                )}
              </div>
            </div>
            {(!result.targetRoles || result.targetRoles.length === 0) ? (
              <div className="text-zinc-500">
                This principal holds <strong>0 direct project-level IAM roles</strong> on {projectId}.
              </div>
            ) : (() => {
              const sortedRoles = [...result.targetRoles].sort(
                (a, b) => Number(Boolean(b.grantsTargetPermission)) - Number(Boolean(a.grantsTargetPermission))
              );
              const visibleRoles = showAllRoles ? sortedRoles : sortedRoles.slice(0, 4);
              const hiddenCount = sortedRoles.length - visibleRoles.length;
              return (
                <div className="space-y-1.5">
                  {visibleRoles.map((r, idx) => (
                    <div
                      key={`${r.role}-${idx}`}
                      className={`flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border ${
                        r.grantsTargetPermission
                          ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                          : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{r.role}</code>
                        <span className="text-[10.5px] text-zinc-500">
                          ({r.title}
                          {r.totalPermissions != null ? ` · ${r.totalPermissions} permissions` : ''})
                        </span>
                        {r.condition && (
                          <span
                            title={r.condition.expression || ''}
                            className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-[9.5px] font-bold"
                          >
                            Conditional: {r.condition.title || 'CEL'}
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          r.grantsTargetPermission
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {r.grantsTargetPermission ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            <span>GRANTS {result.input?.permission}</span>
                          </>
                        ) : r.expansionStatus === 'UNEXPANDED' ? (
                          <span>Role unexpanded (check IAM API)</span>
                        ) : (
                          <span>Does not include permission</span>
                        )}
                      </span>
                    </div>
                  ))}
                  {sortedRoles.length > 4 && (
                    <button
                      type="button"
                      onClick={() => setShowAllRoles((v) => !v)}
                      className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      {showAllRoles
                        ? 'Show fewer roles (top 4)'
                        : `Show all ${sortedRoles.length} roles (+${hiddenCount} more)`}
                    </button>
                  )}
                </div>
              );
            })()}
          </div>

          {/* CEL Expiry TTL Selector + 3-Option Least-Privilege Remediation Suite */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                Least-Privilege Remediation Options (Zero Owner/Editor)
              </span>
              {result.remediation?.expiryIso && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  Expires {String(result.remediation.expiryIso).slice(11, 16)} UTC (instant 0ms update)
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <span className="text-zinc-500 font-bold">CEL Auto-Expiry TTL:</span>
              {[
                { m: 15, label: '15m' },
                { m: 30, label: '30m' },
                { m: 120, label: '2h' },
                { m: 480, label: '8h' },
                { m: 1440, label: '24h' },
              ].map((opt) => (
                <button
                  key={opt.m}
                  type="button"
                  onClick={() => applyTtlLocally(opt.m)}
                  className={`px-2 py-0.5 rounded border font-bold cursor-pointer transition-colors ${
                    ttlMinutes === opt.m
                      ? 'border-amber-500 bg-amber-500 text-zinc-950'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {[
              {
                title: `1. Time-Bound ${result.remediation?.ttlLabel || '2h'} Auto-Expiring CEL Grant`,
                subtitle: 'Zero permanent standing privilege — auto-revokes cleanly',
                icon: Clock,
                cmd: result.remediation?.tempCelCli || '',
                shell: true,
                recommended: true,
              },
              {
                title: '2. Permanent Least-Privilege Grant',
                subtitle: result.recommendation?.reason || '',
                icon: ShieldCheck,
                cmd: result.remediation?.permanentCli || '',
                shell: true,
                recommended: false,
              },
              {
                title: '3. Terraform HCL (Time-Bound Condition)',
                subtitle: 'Commit to GitOps with exact least-privilege role',
                icon: FileCode2,
                cmd: result.remediation?.terraformHcl || '',
                shell: false,
                downloadTf: true,
                recommended: false,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className={`rounded-xl border p-3 flex flex-col justify-between space-y-2 ${
                    card.recommended
                      ? 'border-amber-500/60 bg-amber-500/[0.06] ring-1 ring-amber-500/20'
                      : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5">
                        <Icon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{card.title}</span>
                      </span>
                      {card.recommended && (
                        <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[9px] font-extrabold shrink-0">
                          RECOMMENDED
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-zinc-500">{card.subtitle}</div>
                    <pre className="p-2 rounded-lg bg-zinc-950 text-emerald-300 font-mono text-[10px] overflow-x-auto max-h-40 whitespace-pre-wrap break-all">
                      {card.cmd}
                    </pre>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    {card.shell && typeof onRunInShell === 'function' && (
                      <button
                        type="button"
                        onClick={() => onRunInShell(card.cmd)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-amber-500 text-zinc-950 text-[10.5px] font-extrabold cursor-pointer"
                      >
                        <Terminal className="w-3 h-3" />
                        <span>Run in Shell</span>
                      </button>
                    )}
                    {card.downloadTf && (
                      <button
                        type="button"
                        onClick={() => {
                          downloadText(`iam-least-privilege-${projectId}.tf`, card.cmd);
                          if (typeof onShowToast === 'function') {
                            onShowToast('Downloaded iam-least-privilege.tf');
                          }
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[10.5px] font-bold cursor-pointer"
                      >
                        <Download className="w-3 h-3 text-amber-500" />
                        <span>Export .tf</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copyText(card.cmd, card.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[10.5px] font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
