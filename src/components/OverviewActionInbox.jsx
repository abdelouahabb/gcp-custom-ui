import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  DollarSign,
  Gauge,
  Globe,
  HardDrive,
  Key,
  Lock,
  Route,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

/**
 * Live Priority Action Inbox for Overview (/).
 * Deterministically synthesizes top actionable remediation & optimization items
 * directly from live project overview + burn-rate telemetry (zero mock data).
 */
export default function OverviewActionInbox({
  projectId,
  overview,
  liveBurn,
  onNavigateTab,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const actions = useMemo(() => {
    if (!projectId) return [];
    const items = [];
    const firewalls = Array.isArray(overview?.firewalls) ? overview.firewalls : [];
    const openFws = firewalls.filter(
      (f) =>
        !f.disabled &&
        String(f.direction || 'INGRESS').toUpperCase() === 'INGRESS' &&
        Array.isArray(f.sourceRanges) &&
        f.sourceRanges.includes('0.0.0.0/0')
    );
    if (openFws.length > 0) {
      items.push({
        id: 'OPEN_FIREWALLS',
        severity: 'CRITICAL',
        badge: 'PERIMETER',
        title: `${openFws.length} public 0.0.0.0/0 VPC ingress firewall rule${openFws.length > 1 ? 's' : ''}`,
        detail: openFws
          .slice(0, 2)
          .map((f) => f.name)
          .join(', '),
        cta: 'Inspect in SOC',
        icon: ShieldAlert,
        onClick: () => onNavigateTab?.('CLOUD_SOC', 'CUSTOM_DETECTORS', null, { skipConfirm: true }),
      });
    }

    const resources = Array.isArray(overview?.resources) ? overview.resources : [];
    const buckets = resources.filter((r) => r.type === 'Cloud Storage Bucket');
    const nonUbla = buckets.filter(
      (b) => b.details?.uniformBucketLevelAccess === false
    );
    if (nonUbla.length > 0) {
      items.push({
        id: 'NON_UBLA_BUCKETS',
        severity: 'HIGH',
        badge: 'STORAGE',
        title: `${nonUbla.length} GCS bucket${nonUbla.length > 1 ? 's' : ''} missing Uniform Bucket-Level Access`,
        detail: nonUbla
          .slice(0, 2)
          .map((b) => b.name)
          .join(', '),
        cta: 'Harden in Storage',
        icon: HardDrive,
        onClick: () => onNavigateTab?.('CLOUD_STORAGE', 'BUCKETS', null, { skipConfirm: true }),
      });
    }

    const monthlyBurn = Number(liveBurn?.monthly || 0);
    if (monthlyBurn > 0.5) {
      items.push({
        id: 'ACTIVE_BURN_RATE',
        severity: 'FINOPS',
        badge: 'FINOPS',
        title: `Active compute & residual run-rate: $${monthlyBurn.toFixed(2)}/mo`,
        detail: `${(liveBurn?.breakdown || []).length} live billable resource(s) tracked across VMs, Cloud Run & disks`,
        cta: 'Optimize in FinOps',
        icon: DollarSign,
        onClick: () => onNavigateTab?.('FINOPS', undefined, null, { skipConfirm: true }),
      });
    }

    // Always-actionable high-leverage Zero-Trust & Fleet checks
    items.push({
      id: 'HCSEC_TERRAFORM_SHIELD',
      severity: 'ZERO-TRUST',
      badge: 'HCSEC-2026-64',
      title: 'Verify Terraform state buckets, static SA keys & lockfile hashes',
      detail: `Run live Zero-Trust & Sovereign GCS audit on ${projectId}`,
      cta: 'Open Terraform Shield',
      icon: Lock,
      onClick: () => onNavigateTab?.('CLOUD_NEXUS', 'TERRAFORM_ZERO_TRUST', null, { skipConfirm: true }),
    });

    items.push({
      id: 'MULTI_PROJECT_FLEET',
      severity: 'FLEET',
      badge: 'MULTI-PROJECT',
      title: 'Compare live security posture across all accessible GCP projects',
      detail: 'Parallel 9-domain scan with posture bar chart & 1-click project switch',
      cta: 'Open Fleet Matrix',
      icon: Globe,
      onClick: () => onNavigateTab?.('OVERVIEW', 'FLEET_MATRIX', null, { skipConfirm: true }),
    });

    return items.slice(0, 4);
  }, [projectId, overview, liveBurn, onNavigateTab]);

  if (!actions.length) return null;

  const badgeTone = (sev) => {
    if (sev === 'CRITICAL')
      return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/35';
    if (sev === 'HIGH')
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35';
    if (sev === 'FINOPS')
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35';
    return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/35';
  };

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181b] p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
          <h3 className="text-xs sm:text-sm font-extrabold text-zinc-900 dark:text-zinc-100">
            Priority Action Inbox ({actions.length})
          </h3>
          <span className="text-[10.5px] text-zinc-500 hidden sm:inline">
            Live estate triage for <strong>{projectId}</strong> — 1-click jump to remediation
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-[10.5px] font-bold text-zinc-600 dark:text-zinc-300 hover:border-amber-500/40 cursor-pointer"
        >
          {collapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{collapsed ? 'Show Actions' : 'Collapse'}</span>
        </button>
      </div>

      {!collapsed && (
        <div
          className={`grid grid-cols-1 gap-2.5 ${
            actions.length <= 2
              ? 'md:grid-cols-2'
              : actions.length === 3
                ? 'md:grid-cols-3'
                : 'md:grid-cols-2 xl:grid-cols-4'
          }`}
        >
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/40 p-3 flex flex-col justify-between gap-2.5 hover:border-amber-500/45 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-extrabold ${badgeTone(
                        item.severity
                      )}`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{item.badge}</span>
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 leading-snug">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                    {item.detail}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={item.onClick}
                  className="w-full inline-flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold cursor-pointer transition-colors"
                >
                  <span>{item.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Dedicated 5-Card Live GCP Diagnostics Deck — Clean, Scannable, Zero Cramped Pills */}
      {!collapsed && (
        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Live GCP Diagnostics &amp; Pre-Flight Debuggers
            </span>
            <span className="text-[10px] text-zinc-500">
              1-click direct launch · Also pinned in Left Sidebar &amp; <kbd className="font-mono">Alt+P</kbd>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {[
              {
                label: 'IAM 403 Debugger',
                question: 'Why did this permission fail?',
                icon: Key,
                tab: 'SOVEREIGN_STUDIO',
                sub: 'IAM_DEBUGGER',
              },
              {
                label: 'VPC Path Tracer',
                question: "Why can't A reach B?",
                icon: Route,
                tab: 'VPC_NETWORKS',
                sub: 'REACHABILITY_DEBUGGER',
              },
              {
                label: 'Cloud Run Autopsy',
                question: 'Why did my revision crash?',
                icon: Activity,
                tab: 'CLOUD_RUN',
                sub: 'CRASH_AUTOPSY',
              },
              {
                label: 'GKE Pod Autopsy',
                question: 'Why is my pod Pending?',
                icon: Cpu,
                tab: 'GKE_STUDIO',
                sub: 'POD_AUTOPSY',
              },
              {
                label: 'Quota Pre-Flight',
                question: 'Will my deploy hit quota?',
                icon: Gauge,
                tab: 'FINOPS',
                sub: 'QUOTA_GUARDIAN',
              },
            ].map((sp) => {
              const SpIcon = sp.icon;
              return (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => onNavigateTab?.(sp.tab, sp.sub, null, { skipConfirm: true })}
                  className="group text-left p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 hover:border-amber-500/60 hover:bg-amber-500/[0.06] transition-all cursor-pointer flex flex-col justify-between gap-1.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                      <SpIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{sp.label}</span>
                    </span>
                    <ArrowRight className="w-3 h-3 text-zinc-400 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                    {sp.question}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
