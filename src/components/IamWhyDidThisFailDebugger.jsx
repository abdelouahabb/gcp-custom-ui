import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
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
  Terminal,
} from 'lucide-react';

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
        setSelectedPrincipal(preferred.member);
      } else {
        setSelectedPrincipal('');
      }
    } catch {
      setPrincipals([]);
    } finally {
      setLoadingPrincipals(false);
    }
  }, [projectId]);

  useEffect(() => {
    setResult(null);
    setResource('');
    loadPrincipals();
  }, [loadPrincipals]);

  const runTroubleshoot = async (overrides = {}) => {
    if (!projectId) return;
    setBusy(true);
    try {
      const { data } = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/iam-debugger/troubleshoot`,
        {
          principal: overrides.principal !== undefined ? overrides.principal : selectedPrincipal,
          permission: overrides.permission !== undefined ? overrides.permission : permission,
          resource: overrides.resource !== undefined ? overrides.resource : resource,
          errorText: overrides.errorText !== undefined ? overrides.errorText : errorText,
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
      '## Option 1: Time-Bound 2h Auto-Expiring CEL Grant (Recommended)',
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
          <button
            type="button"
            disabled={busy}
            onClick={() => runTroubleshoot()}
            data-feature-id="IAM_DEBUGGER_RUN_BTN"
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{busy ? 'Tracing Live IAM...' : 'Trace Permission Live'}</span>
          </button>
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

      {/* 6 One-Click Real 403 Error Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-bold text-zinc-500 mr-1">Common 403 Scenarios:</span>
        {REAL_403_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setErrorText(p.errorText);
              setPermission(p.permission);
              runTroubleshoot({ errorText: p.errorText, permission: p.permission });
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
      </div>

      {/* Live 3-Engine Trace Result */}
      {result && (
        <div className="space-y-4 text-xs">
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
            ) : (
              <div className="space-y-1.5">
                {result.targetRoles.map((r) => (
                  <div
                    key={r.role}
                    className={`flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg border ${
                      r.grantsTargetPermission
                        ? 'border-emerald-500/40 bg-emerald-500/[0.06]'
                        : 'border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    <div>
                      <code className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{r.role}</code>{' '}
                      <span className="text-[10.5px] text-zinc-500">
                        ({r.title}
                        {r.totalPermissions != null ? ` · ${r.totalPermissions} permissions` : ''})
                      </span>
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
              </div>
            )}
          </div>

          {/* 3-Option Least-Privilege Remediation Suite */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {[
              {
                title: '1. Time-Bound 2h Auto-Expiring CEL Grant',
                subtitle: 'Zero permanent standing privilege (recommended)',
                icon: Clock,
                cmd: result.remediation?.tempCelCli || '',
                shell: true,
              },
              {
                title: '2. Permanent Least-Privilege Grant',
                subtitle: result.recommendation?.reason || '',
                icon: ShieldCheck,
                cmd: result.remediation?.permanentCli || '',
                shell: true,
              },
              {
                title: '3. Terraform HCL (Time-Bound Condition)',
                subtitle: 'Commit to GitOps with exact least-privilege role',
                icon: FileCode2,
                cmd: result.remediation?.terraformHcl || '',
                shell: false,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3 flex flex-col justify-between space-y-2"
                >
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>{card.title}</span>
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
