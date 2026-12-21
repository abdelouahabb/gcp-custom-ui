import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  Building2,
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  FolderTree,
  ChevronRight,
  RefreshCw,
  Copy,
  Check,
  Terminal,
  FileCode2,
  Pin,
  Database,
  DollarSign,
  Percent,
  Layers,
  AlertTriangle,
  Play,
  Calculator,
  Search,
  Sparkles,
  TrendingDown,
  Lock,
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

function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '$0.00';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch {
    return `${currency || 'USD'} ${num.toFixed(2)}`;
  }
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return '0 B';
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KiB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(2)} MiB`;
  return `${(n / 1024 ** 3).toFixed(3)} GiB`;
}

function statusBadgeMeta(status) {
  if (status === 'ENFORCED') {
    return {
      label: 'ENFORCED',
      icon: ShieldCheck,
      cls: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    };
  }
  if (status === 'PARTIAL_RULES') {
    return {
      label: 'PARTIAL RULES',
      icon: ShieldAlert,
      cls: 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    };
  }
  return {
    label: 'UNPROTECTED',
    icon: ShieldOff,
    cls: 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300',
  };
}

export default function OrgFinOpsAndPolicyStudio({
  projectId,
  onRunInShell,
  onShowToast,
  onShowError,
}) {
  const [activeTab, setActiveTab] = useState('POLICIES'); // POLICIES | BILLING

  // Tab 1: Org Policy Inheritance state
  const [policyData, setPolicyData] = useState(null);
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | ENFORCED | PARTIAL_RULES | UNPROTECTED | BLOCKERS
  const [expandedConstraintId, setExpandedConstraintId] = useState('');
  const [snippetMode, setSnippetMode] = useState('CLI'); // CLI | TERRAFORM
  const [copiedKey, setCopiedKey] = useState('');

  // Tab 2: Multi-Project BigQuery Billing Export state
  const [discoveredTables, setDiscoveredTables] = useState([]);
  const [tablesWarning, setTablesWarning] = useState('');
  const [datasetsScanned, setDatasetsScanned] = useState(0);
  const [loadingTables, setLoadingTables] = useState(false);

  const [billingTable, setBillingTable] = useState('');
  const [days, setDays] = useState(30); // 7 | 30 | 90
  const [dryRunResult, setDryRunResult] = useState(null);
  const [billingResult, setBillingResult] = useState(null);
  const [runningDryRun, setRunningDryRun] = useState(false);
  const [runningBilling, setRunningBilling] = useState(false);
  const [billingBreakdownTab, setBillingBreakdownTab] = useState('SERVICES'); // SERVICES | SKUS | DAILY

  const activeProjectRef = useRef(projectId);
  const policiesAbortRef = useRef(null);
  const tablesAbortRef = useRef(null);
  const billingAbortRef = useRef(null);

  const isAbortError = (err) =>
    axios.isCancel?.(err) ||
    err?.code === 'ERR_CANCELED' ||
    err?.name === 'CanceledError' ||
    err?.name === 'AbortError';

  const copyText = useCallback(
    (text, key, label) => {
      if (!text) return;
      navigator.clipboard?.writeText(text).catch(() => {});
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1800);
      if (typeof onShowToast === 'function') {
        onShowToast(`Copied ${label} to clipboard`);
      }
    },
    [onShowToast]
  );

  const pinToIncident = useCallback(
    (payload) => {
      window.dispatchEvent(
        new CustomEvent('cloudpulse:pin-incident-evidence', {
          detail: {
            sourceStudio: 'ORG_GOVERNANCE',
            projectId,
            pinnedAt: new Date().toISOString(),
            ...payload,
          },
        })
      );
      if (typeof onShowToast === 'function') {
        onShowToast(`Pinned "${payload.title}" to Incident Evidence`);
      }
    },
    [projectId, onShowToast]
  );

  const loadPolicies = useCallback(async () => {
    if (!projectId) return;
    const reqProject = projectId;
    policiesAbortRef.current?.abort();
    const controller = new AbortController();
    policiesAbortRef.current = controller;

    setLoadingPolicies(true);
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(reqProject)}/org-governance/policies`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      setPolicyData(data);
    } catch (err) {
      if (
        isAbortError(err) ||
        controller.signal.aborted ||
        activeProjectRef.current !== reqProject
      ) {
        return;
      }
      setPolicyData(null);
      if (typeof onShowError === 'function') {
        onShowError(
          err?.response?.data?.error ||
            err?.message ||
            'Failed to load Org Policy inheritance posture.'
        );
      }
    } finally {
      if (
        activeProjectRef.current === reqProject &&
        policiesAbortRef.current === controller
      ) {
        setLoadingPolicies(false);
      }
    }
  }, [projectId, onShowError]);

  const loadBillingTables = useCallback(async () => {
    if (!projectId) return;
    const reqProject = projectId;
    tablesAbortRef.current?.abort();
    const controller = new AbortController();
    tablesAbortRef.current = controller;

    setLoadingTables(true);
    setTablesWarning('');
    try {
      const { data } = await axios.get(
        `/api/project/${encodeURIComponent(reqProject)}/org-governance/billing-tables`,
        { signal: controller.signal }
      );
      if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;
      const list = Array.isArray(data?.tables) ? data.tables : [];
      setDiscoveredTables(list);
      setDatasetsScanned(Number(data?.datasetsScanned || 0));
      setTablesWarning(data?.warning || '');
      if (list.length > 0) {
        setBillingTable((prev) => prev || list[0].tableRef);
      }
    } catch (err) {
      if (
        isAbortError(err) ||
        controller.signal.aborted ||
        activeProjectRef.current !== reqProject
      ) {
        return;
      }
      setDiscoveredTables([]);
      setTablesWarning(
        err?.response?.data?.error ||
          err?.message ||
          'Unable to auto-discover BigQuery billing export tables.'
      );
    } finally {
      if (
        activeProjectRef.current === reqProject &&
        tablesAbortRef.current === controller
      ) {
        setLoadingTables(false);
      }
    }
  }, [projectId]);

  useEffect(() => {
    activeProjectRef.current = projectId;
    policiesAbortRef.current?.abort();
    tablesAbortRef.current?.abort();
    billingAbortRef.current?.abort();

    setPolicyData(null);
    setStatusFilter('ALL');
    setExpandedConstraintId('');
    setDiscoveredTables([]);
    setBillingTable('');
    setDryRunResult(null);
    setBillingResult(null);

    if (projectId) {
      loadPolicies();
      loadBillingTables();
    }

    return () => {
      policiesAbortRef.current?.abort();
      tablesAbortRef.current?.abort();
      billingAbortRef.current?.abort();
    };
  }, [projectId, loadPolicies, loadBillingTables]);

  const executeBillingQuery = useCallback(
    async ({ dryRun }) => {
      if (!projectId || !billingTable.trim()) return;
      const reqProject = projectId;
      billingAbortRef.current?.abort();
      const controller = new AbortController();
      billingAbortRef.current = controller;

      if (dryRun) {
        setRunningDryRun(true);
        setDryRunResult(null);
      } else {
        setRunningBilling(true);
      }

      try {
        const { data } = await axios.post(
          `/api/project/${encodeURIComponent(reqProject)}/org-governance/billing-export`,
          {
            billingTable: billingTable.trim(),
            days,
            dryRun,
          },
          { signal: controller.signal }
        );
        if (controller.signal.aborted || activeProjectRef.current !== reqProject) return;

        if (dryRun) {
          setDryRunResult(data);
          if (typeof onShowToast === 'function') {
            onShowToast(
              `Dry-Run: ${formatBytes(data?.totalBytesProcessed)} (~$${Number(
                data?.estimatedQueryCostUsd || 0
              ).toFixed(4)})`
            );
          }
        } else {
          setBillingResult(data);
          setDryRunResult(null);
          if (typeof onShowToast === 'function') {
            onShowToast(
              `Rolled up ${data?.projectCount || 0} project(s) — Net ${formatCurrency(
                data?.totalNetCost,
                data?.currency
              )}`
            );
          }
        }
      } catch (err) {
        if (
          isAbortError(err) ||
          controller.signal.aborted ||
          activeProjectRef.current !== reqProject
        ) {
          return;
        }
        if (typeof onShowError === 'function') {
          onShowError(
            err?.response?.data?.error ||
              err?.message ||
              (dryRun
                ? 'BigQuery billing dry-run failed.'
                : 'BigQuery billing rollup query failed.')
          );
        }
      } finally {
        if (
          activeProjectRef.current === reqProject &&
          billingAbortRef.current === controller
        ) {
          setRunningDryRun(false);
          setRunningBilling(false);
        }
      }
    },
    [projectId, billingTable, days, onShowToast, onShowError]
  );

  const filteredConstraints = useMemo(() => {
    const list = Array.isArray(policyData?.constraints) ? policyData.constraints : [];
    if (statusFilter === 'ALL') return list;
    if (statusFilter === 'BLOCKERS') {
      return list.filter((c) => c.activeDeployBlocker || c.activeIamBlocker);
    }
    return list.filter((c) => c.status === statusFilter);
  }, [policyData, statusFilter]);

  const complianceTone = useMemo(() => {
    const score = Number(policyData?.complianceScore || 0);
    if (score >= 75) return 'success';
    if (score >= 40) return 'warning';
    return 'danger';
  }, [policyData]);

  return (
    <StudioShell>
      <StudioHeader
        icon={Building2}
        title="Org Governance & Multi-Project Billing Rollup"
        badge="Org Policy v2 + BQ Billing Export"
        subtitle="Inspect inherited Organization Policy guardrails and aggregate real multi-project invoice spend, CUD/SUD credits, and top SKUs from BigQuery Billing Export."
        guideTitle="How Org Governance & Multi-Project Billing Rollup works"
        guide={
          <div className="space-y-1.5">
            <p>
              <strong>Tab 1 (Org Policy Inheritance)</strong> queries{' '}
              <code className="font-mono">orgpolicy.googleapis.com/v2</code> and{' '}
              <code className="font-mono">cloudresourcemanager.googleapis.com/v1:getAncestry</code>{' '}
              to score 8 critical security guardrails, surface active deploy/IAM blockers, and
              compile copyable <code className="font-mono">gcloud</code> + Terraform HCL fixes.
            </p>
            <p>
              <strong>Tab 2 (Multi-Project Billing Export)</strong> auto-discovers{' '}
              <code className="font-mono">gcp_billing_export*</code> tables in BigQuery and runs
              bounded, SQL-injection-hardened rollups (with a <code className="font-mono">$0.00</code>{' '}
              Dry-Run byte/cost check) across all projects billed to your organization.
            </p>
          </div>
        }
        actions={
          <>
            <SecondaryButton
              icon={RefreshCw}
              loading={activeTab === 'POLICIES' ? loadingPolicies : loadingTables}
              onClick={activeTab === 'POLICIES' ? loadPolicies : loadBillingTables}
            >
              {activeTab === 'POLICIES' ? 'Refresh Policies' : 'Scan BQ Tables'}
            </SecondaryButton>
            {activeTab === 'POLICIES' && policyData && (
              <SecondaryButton
                icon={Pin}
                onClick={() =>
                  pinToIncident({
                    title: `Org Policy Posture (${policyData.complianceScore}% compliance)`,
                    category: 'ORG_POLICY',
                    severity: policyData.complianceScore < 50 ? 'HIGH' : 'MEDIUM',
                    summary: `Project ${projectId}: ${policyData.counts?.enforced || 0}/${
                      policyData.counts?.total || 8
                    } enforced, ${policyData.counts?.unprotected || 0} unprotected, ${
                      policyData.counts?.activeBlockers || 0
                    } active deploy/IAM blockers.`,
                    command: '',
                    meta: {
                      ancestry: policyData.ancestry,
                      complianceScore: policyData.complianceScore,
                      deployBlockers: policyData.deployBlockers,
                      iamBlockers: policyData.iamBlockers,
                    },
                  })
                }
              >
                Pin to Incident
              </SecondaryButton>
            )}
          </>
        }
      />

      <SegmentedToggle
        ariaLabel="Org Governance and Billing Studio Tabs"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          {
            value: 'POLICIES',
            label: 'Org Policy Inheritance & Guardrails',
            icon: ShieldCheck,
            badge: policyData ? `${policyData.complianceScore}%` : null,
          },
          {
            value: 'BILLING',
            label: 'Multi-Project BigQuery Billing Export (CUD/SUD)',
            icon: DollarSign,
            badge: discoveredTables.length > 0 ? `${discoveredTables.length} table${discoveredTables.length === 1 ? '' : 's'}` : null,
          },
        ]}
        hint={
          activeTab === 'POLICIES'
            ? 'Live orgpolicy.googleapis.com/v2 + project ancestry'
            : 'Live gcp_billing_export_v1 multi-project rollup'
        }
      />

      {/* =====================================================================
          TAB 1: ORG POLICY INHERITANCE & GUARDRAILS
         ===================================================================== */}
      {activeTab === 'POLICIES' && (
        <div className="space-y-5">
          {/* Ancestry Breadcrumb Card */}
          <StudioCard
            variant="subtle"
            padding="sm"
            icon={FolderTree}
            title="Resource Hierarchy & Inheritance Path"
            badge={
              policyData?.hasOrganization
                ? `Org ${policyData.organizationId}`
                : 'Standalone Project (No Org)'
            }
          >
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(policyData?.ancestry?.length
                ? policyData.ancestry
                : [{ type: 'project', id: projectId || '—' }]
              ).map((node, idx, arr) => (
                <React.Fragment key={`${node.type}-${node.id}-${idx}`}>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-xs text-zinc-800 dark:text-zinc-200">
                    <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                      {node.type}
                    </span>
                    <span>{node.id}</span>
                  </span>
                  {idx < arr.length - 1 && (
                    <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  )}
                </React.Fragment>
              ))}
            </div>

            {Array.isArray(policyData?.apiWarnings) && policyData.apiWarnings.length > 0 && (
              <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                {policyData.apiWarnings.map((w, idx) => (
                  <div key={`${w.source}-${idx}`} className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {w.source} ({w.status}): {w.message}
                      </div>
                      {w.hint && (
                        <div className="text-[11px] text-amber-800/90 dark:text-amber-300/90">
                          {w.hint}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </StudioCard>

          {/* 4-KPI Strip */}
          <KpiStrip columns={4}>
            <KpiTile
              label="Compliance Score"
              value={policyData ? `${policyData.complianceScore}%` : '—'}
              sublabel="8 critical GCP guardrails"
              icon={ShieldCheck}
              tone={policyData ? complianceTone : 'neutral'}
              active={statusFilter === 'ALL'}
              onClick={() => setStatusFilter('ALL')}
            />
            <KpiTile
              label="Enforced"
              value={policyData ? String(policyData.counts?.enforced ?? 0) : '—'}
              sublabel={
                policyData?.counts?.partial
                  ? `+${policyData.counts.partial} conditional`
                  : 'Unconditional guardrails'
              }
              icon={Lock}
              tone="success"
              active={statusFilter === 'ENFORCED'}
              onClick={() =>
                setStatusFilter((prev) => (prev === 'ENFORCED' ? 'ALL' : 'ENFORCED'))
              }
            />
            <KpiTile
              label="Unprotected Gaps"
              value={policyData ? String(policyData.counts?.unprotected ?? 0) : '—'}
              sublabel="Click to filter gaps"
              icon={ShieldOff}
              tone={
                (policyData?.counts?.unprotected ?? 0) > 0 ? 'danger' : 'success'
              }
              active={statusFilter === 'UNPROTECTED'}
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'UNPROTECTED' ? 'ALL' : 'UNPROTECTED'
                )
              }
            />
            <KpiTile
              label="Deploy / IAM Blockers"
              value={policyData ? String(policyData.counts?.activeBlockers ?? 0) : '—'}
              sublabel="Active policies that can deny ops"
              icon={AlertTriangle}
              tone={
                (policyData?.counts?.activeBlockers ?? 0) > 0 ? 'warning' : 'neutral'
              }
              active={statusFilter === 'BLOCKERS'}
              onClick={() =>
                setStatusFilter((prev) => (prev === 'BLOCKERS' ? 'ALL' : 'BLOCKERS'))
              }
            />
          </KpiStrip>

          {/* 8-Constraint Matrix */}
          <StudioCard
            icon={ShieldCheck}
            title="Critical Org Policy Guardrail Matrix"
            badge={`${filteredConstraints.length} of ${
              policyData?.constraints?.length || 8
            } shown`}
            subtitle="Click any constraint to inspect its remediation CLI (gcloud org-policies set-policy) and Terraform google_org_policy_policy HCL, or pin a finding to Incident Evidence."
          >
            {loadingPolicies && !policyData ? (
              <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                Querying live Org Policy v2 &amp; project ancestry...
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredConstraints.map((c) => {
                  const meta = statusBadgeMeta(c.status);
                  const StatusIcon = meta.icon;
                  const isExpanded = expandedConstraintId === c.id;
                  const activeSnippet =
                    snippetMode === 'CLI' ? c.gcloudCli : c.terraformHcl;

                  return (
                    <div
                      key={c.id}
                      className="rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#141925] overflow-hidden"
                    >
                      <div className="p-3.5 flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${meta.cls}`}
                            >
                              <StatusIcon className="w-3 h-3 shrink-0" />
                              <span>{meta.label}</span>
                            </span>
                            <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              {c.title}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                              {c.category}
                            </span>
                            {c.activeDeployBlocker && (
                              <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                                Can Block Deploys
                              </span>
                            )}
                            {c.activeIamBlocker && (
                              <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                                Can Block IAM / Keys
                              </span>
                            )}
                          </div>

                          <div className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                            constraints/{c.id}
                          </div>

                          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                            {c.summary}{' '}
                            <span className="text-zinc-500 dark:text-zinc-500">
                              — {c.blockReason}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <SecondaryButton
                            size="sm"
                            icon={FileCode2}
                            active={isExpanded}
                            onClick={() =>
                              setExpandedConstraintId((prev) =>
                                prev === c.id ? '' : c.id
                              )
                            }
                          >
                            {isExpanded ? 'Hide Fix' : 'CLI / HCL'}
                          </SecondaryButton>
                          <SecondaryButton
                            size="sm"
                            icon={Pin}
                            onClick={() =>
                              pinToIncident({
                                title: `Org Policy: ${c.id} (${c.status})`,
                                category: 'ORG_POLICY',
                                severity:
                                  c.status === 'UNPROTECTED' ? c.severity : 'INFO',
                                resource: `constraints/${c.id}`,
                                summary: `${c.title} is ${c.status}. ${c.summary} ${c.blockReason}`,
                                command: c.gcloudCli || '',
                                meta: {
                                  constraint: c.id,
                                  status: c.status,
                                  gcloudCli: c.gcloudCli,
                                  terraformHcl: c.terraformHcl,
                                },
                              })
                            }
                          >
                            Pin to Incident
                          </SecondaryButton>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-3.5 pb-3.5 pt-3 border-t border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#0d111a] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <SegmentedToggle
                              size="sm"
                              ariaLabel={`Remediation format for ${c.id}`}
                              value={snippetMode}
                              onChange={setSnippetMode}
                              options={[
                                { value: 'CLI', label: 'gcloud CLI', icon: Terminal },
                                {
                                  value: 'TERRAFORM',
                                  label: 'Terraform HCL',
                                  icon: FileCode2,
                                },
                              ]}
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <SecondaryButton
                                size="sm"
                                icon={
                                  copiedKey === `${c.id}-${snippetMode}`
                                    ? Check
                                    : Copy
                                }
                                onClick={() =>
                                  copyText(
                                    activeSnippet,
                                    `${c.id}-${snippetMode}`,
                                    snippetMode === 'CLI'
                                      ? `gcloud CLI for ${c.id}`
                                      : `Terraform HCL for ${c.id}`
                                  )
                                }
                              >
                                {copiedKey === `${c.id}-${snippetMode}`
                                  ? 'Copied'
                                  : 'Copy'}
                              </SecondaryButton>
                              {snippetMode === 'CLI' &&
                                typeof onRunInShell === 'function' && (
                                  <SecondaryButton
                                    size="sm"
                                    icon={Terminal}
                                    onClick={() => onRunInShell(c.gcloudCli)}
                                  >
                                    Run in Shell
                                  </SecondaryButton>
                                )}
                            </div>
                          </div>

                          <pre className="p-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#07090f] font-mono text-xs text-zinc-800 dark:text-zinc-200 overflow-x-auto leading-relaxed">
                            {activeSnippet}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </StudioCard>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MULTI-PROJECT BIGQUERY BILLING EXPORT (CUD / SUD)
         ===================================================================== */}
      {activeTab === 'BILLING' && (
        <div className="space-y-5">
          <StudioCard
            icon={Database}
            title="BigQuery Billing Export Query Builder"
            badge={
              discoveredTables.length > 0
                ? `${discoveredTables.length} export table(s) found`
                : `${datasetsScanned} dataset(s) scanned`
            }
            subtitle="Select an auto-discovered gcp_billing_export_v1 table or enter any cross-project table reference you have BigQuery Data Viewer access to."
          >
            {discoveredTables.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Auto-Discovered Billing Export Tables (1-Click Select)
                </div>
                <div className="flex flex-wrap gap-2">
                  {discoveredTables.map((t) => {
                    const active = billingTable.trim() === t.tableRef;
                    return (
                      <button
                        key={t.tableRef}
                        type="button"
                        onClick={() => {
                          setBillingTable(t.tableRef);
                          setDryRunResult(null);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border font-mono text-xs cursor-pointer transition-colors ${
                          active
                            ? 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200 font-semibold'
                            : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 hover:border-amber-500/50'
                        }`}
                      >
                        <Database className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>{t.tableRef}</span>
                        {t.isResourceLevel && (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-200/80 dark:bg-zinc-800 font-sans text-[11px] font-semibold">
                            Resource
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {tablesWarning && (
              <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>{tablesWarning}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 items-end">
              <div className="lg:col-span-2 space-y-1.5">
                <label
                  htmlFor="org-billing-table-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  BigQuery Billing Export Table (`project.dataset.table`)
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="org-billing-table-input"
                    type="text"
                    value={billingTable}
                    onChange={(e) => {
                      setBillingTable(e.target.value);
                      setDryRunResult(null);
                    }}
                    placeholder="billing-project.billing_export.gcp_billing_export_v1_XXXXXX_XXXXXX_XXXXXX"
                    className="w-full pl-8 pr-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#07090d] font-mono text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Lookback Window
                </div>
                <SegmentedToggle
                  ariaLabel="Billing lookback window"
                  value={days}
                  onChange={(v) => {
                    setDays(v);
                    setDryRunResult(null);
                  }}
                  options={[
                    { value: 7, label: '7d' },
                    { value: 30, label: '30d' },
                    { value: 90, label: '90d' },
                  ]}
                />
              </div>
            </div>

            {dryRunResult && (
              <div className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>$0.00 Dry-Run Estimate:</strong> Query will scan{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {formatBytes(dryRunResult.totalBytesProcessed)}
                    </span>{' '}
                    ({dryRunResult.estimatedGib} GiB) — estimated on-demand BigQuery
                    cost{' '}
                    <span className="font-mono font-bold tabular-nums">
                      ${Number(dryRunResult.estimatedQueryCostUsd || 0).toFixed(4)}
                    </span>
                    .
                  </span>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider">
                  Last {dryRunResult.days}d bounded
                </span>
              </div>
            )}

            <ActionFooter
              hint="Strictly validated table ref (zero SQL injection) · Partition-bounded by usage_start_time · Max 500 aggregated rows"
              secondaryActions={
                <SecondaryButton
                  icon={Calculator}
                  loading={runningDryRun}
                  disabled={!billingTable.trim() || runningBilling}
                  onClick={() => executeBillingQuery({ dryRun: true })}
                >
                  $0 Dry-Run Estimate
                </SecondaryButton>
              }
              primaryAction={
                <PrimaryButton
                  icon={Play}
                  loading={runningBilling}
                  disabled={!billingTable.trim() || runningDryRun}
                  onClick={() => executeBillingQuery({ dryRun: false })}
                >
                  Run Live Rollup
                </PrimaryButton>
              }
            />
          </StudioCard>

          {billingResult && (
            <>
              {/* 4-KPI Strip */}
              <KpiStrip columns={4}>
                <KpiTile
                  label="Gross Spend"
                  value={formatCurrency(
                    billingResult.totalGrossCost,
                    billingResult.currency
                  )}
                  sublabel={`Last ${billingResult.days}d · ${billingResult.projectCount} project(s)`}
                  icon={DollarSign}
                  tone="neutral"
                />
                <KpiTile
                  label="CUD / SUD Credits"
                  value={formatCurrency(
                    billingResult.totalCredits,
                    billingResult.currency
                  )}
                  sublabel={`CUD ${formatCurrency(
                    billingResult.creditBreakdown?.cud || 0,
                    billingResult.currency
                  )} · SUD ${formatCurrency(
                    billingResult.creditBreakdown?.sud || 0,
                    billingResult.currency
                  )}`}
                  icon={TrendingDown}
                  tone="success"
                />
                <KpiTile
                  label="Net Spend"
                  value={formatCurrency(
                    billingResult.totalNetCost,
                    billingResult.currency
                  )}
                  sublabel={`Scanned ${formatBytes(billingResult.totalBytesProcessed)}`}
                  icon={Layers}
                  tone="info"
                />
                <KpiTile
                  label="Effective Discount"
                  value={`${billingResult.creditSavingsPct ?? 0}%`}
                  sublabel="CUD + SUD + Promo savings"
                  icon={Percent}
                  tone={
                    (billingResult.creditSavingsPct ?? 0) >= 15
                      ? 'success'
                      : 'warning'
                  }
                />
              </KpiStrip>

              {/* Multi-Project Spend Table */}
              <StudioCard
                icon={Building2}
                title="Multi-Project Spend Rollup"
                badge={`${billingResult.byProject?.length || 0} project(s)`}
                subtitle={`Sorted descending by Net Spend from ${billingResult.billingTable}.`}
                actions={
                  <SecondaryButton
                    size="sm"
                    icon={Pin}
                    onClick={() =>
                      pinToIncident({
                        title: `Multi-Project Billing Rollup (${billingResult.days}d): ${formatCurrency(
                          billingResult.totalNetCost,
                          billingResult.currency
                        )} Net`,
                        category: 'FINOPS_BILLING',
                        severity: 'INFO',
                        resource: billingResult.billingTable || '',
                        summary: `Gross ${formatCurrency(
                          billingResult.totalGrossCost,
                          billingResult.currency
                        )}, Credits ${formatCurrency(
                          billingResult.totalCredits,
                          billingResult.currency
                        )} (${billingResult.creditSavingsPct}% effective discount) across ${
                          billingResult.projectCount
                        } projects.`,
                        command: '',
                        meta: {
                          billingTable: billingResult.billingTable,
                          topProjects: (billingResult.byProject || []).slice(0, 5),
                        },
                      })
                    }
                  >
                    Pin to Incident
                  </SecondaryButton>
                }
              >
                {billingResult.byProject?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          <th className="py-2 pr-3">Project</th>
                          <th className="py-2 px-3 text-right">Gross Spend</th>
                          <th className="py-2 px-3 text-right">CUD / SUD Credits</th>
                          <th className="py-2 px-3 text-right">Net Spend</th>
                          <th className="py-2 px-3 text-right">Discount %</th>
                          <th className="py-2 pl-3 text-right">Share %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 text-xs">
                        {billingResult.byProject.map((p) => (
                          <tr
                            key={p.projectId}
                            className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                          >
                            <td className="py-2.5 pr-3">
                              <div className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                                {p.projectId}
                              </div>
                              {p.projectName && p.projectName !== p.projectId && (
                                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  {p.projectName}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                              {formatCurrency(p.grossCost, billingResult.currency)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                              {formatCurrency(p.credits, billingResult.currency)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {formatCurrency(p.netCost, billingResult.currency)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                              {p.savingsPct}%
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                              {p.sharePct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
                    No billing rows found in the selected {billingResult.days}-day window.
                  </div>
                )}
              </StudioCard>

              {/* Top Services / SKUs / Daily Trend Breakdown */}
              <StudioCard
                icon={Sparkles}
                title="Service, SKU & Daily Spend Breakdown"
                actions={
                  <SegmentedToggle
                    size="sm"
                    ariaLabel="Billing breakdown view"
                    value={billingBreakdownTab}
                    onChange={setBillingBreakdownTab}
                    options={[
                      {
                        value: 'SERVICES',
                        label: 'Top Services',
                        badge: billingResult.byService?.length || 0,
                      },
                      {
                        value: 'SKUS',
                        label: 'Top SKUs',
                        badge: billingResult.topSkus?.length || 0,
                      },
                      {
                        value: 'DAILY',
                        label: 'Daily Trend',
                        badge: billingResult.dailyTrend?.length || 0,
                      },
                    ]}
                  />
                }
              >
                {billingBreakdownTab === 'SERVICES' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          <th className="py-2 pr-3">GCP Service</th>
                          <th className="py-2 px-3 text-right">Gross</th>
                          <th className="py-2 px-3 text-right">Credits</th>
                          <th className="py-2 px-3 text-right">Net Spend</th>
                          <th className="py-2 pl-3 text-right">Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 text-xs">
                        {(billingResult.byService || []).map((s) => (
                          <tr key={s.service}>
                            <td className="py-2 pr-3 font-semibold text-zinc-800 dark:text-zinc-200">
                              {s.service}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                              {formatCurrency(s.grossCost, billingResult.currency)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                              {formatCurrency(s.credits, billingResult.currency)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {formatCurrency(s.netCost, billingResult.currency)}
                            </td>
                            <td className="py-2 pl-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                              {s.sharePct}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {billingBreakdownTab === 'SKUS' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          <th className="py-2 pr-3">SKU Description</th>
                          <th className="py-2 px-3">Service</th>
                          <th className="py-2 px-3 text-right">Gross</th>
                          <th className="py-2 px-3 text-right">Credits</th>
                          <th className="py-2 pl-3 text-right">Net Spend</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 text-xs">
                        {(billingResult.topSkus || []).map((k, idx) => (
                          <tr key={`${k.service}-${k.sku}-${idx}`}>
                            <td className="py-2 pr-3 font-medium text-zinc-800 dark:text-zinc-200">
                              {k.sku}
                            </td>
                            <td className="py-2 px-3 text-zinc-500 dark:text-zinc-400">
                              {k.service}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                              {formatCurrency(k.grossCost, billingResult.currency)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                              {formatCurrency(k.credits, billingResult.currency)}
                            </td>
                            <td className="py-2 pl-3 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {formatCurrency(k.netCost, billingResult.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {billingBreakdownTab === 'DAILY' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          <th className="py-2 pr-3">Date (UTC)</th>
                          <th className="py-2 px-3 text-right">Gross</th>
                          <th className="py-2 px-3 text-right">Credits</th>
                          <th className="py-2 pl-3 text-right">Net Spend</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 text-xs">
                        {(billingResult.dailyTrend || []).map((d) => (
                          <tr key={d.date}>
                            <td className="py-2 pr-3 font-mono text-zinc-800 dark:text-zinc-200">
                              {d.date}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                              {formatCurrency(d.grossCost, billingResult.currency)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                              {formatCurrency(d.credits, billingResult.currency)}
                            </td>
                            <td className="py-2 pl-3 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {formatCurrency(d.netCost, billingResult.currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </StudioCard>
            </>
          )}

          <CollapsibleStrip
            icon={Database}
            label="How to enable BigQuery Billing Export in Google Cloud"
            summary="Billing -> Billing export -> Standard usage cost"
            defaultOpen={false}
          >
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              In Google Cloud Console, open <strong>Billing → Billing export → BigQuery export</strong>{' '}
              and enable <strong>Standard usage cost</strong> (creates{' '}
              <code className="font-mono">gcp_billing_export_v1_*</code>) or{' '}
              <strong>Detailed usage cost</strong> (creates{' '}
              <code className="font-mono">gcp_billing_export_resource_v1_*</code>). Grant your
              identity <code className="font-mono">roles/bigquery.dataViewer</code> on the export
              dataset and <code className="font-mono">roles/bigquery.jobUser</code> on the active
              project.
            </p>
          </CollapsibleStrip>
        </div>
      )}
    </StudioShell>
  );
}
