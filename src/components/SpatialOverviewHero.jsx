import React from 'react';
import {
  ArrowUpRight,
  PlusCircle,
  Search,
  Maximize2,
  Activity,
  Cloud,
  Layers,
  DollarSign,
} from 'lucide-react';
import {
  GcpComputeEngineIcon,
  GcpBigQueryIcon,
  GcpSecurityIcon,
  GcpBillingIcon,
} from './GcpProductIcons';

/**
 * 2026 Spatial Mission Control Hero for OVERVIEW.
 * Breaks out of nested boxes: floating editorial KPI numerals on an open canvas
 * + 4 generous, tactile Domain Portals with live GCP telemetry.
 */
export default function SpatialOverviewHero({
  projectId,
  overview,
  liveBurn,
  onNavigateTab,
  onOpenProvision,
  onOpenCommandPalette,
  onToggleZenMode,
}) {
  const vmCount =
    overview?.summary?.liveVmsCount ?? overview?.summary?.totalVms ?? 0;
  const runCount = overview?.cloudRunServices?.length || 0;
  const bucketCount =
    overview?.summary?.liveBucketsCount ?? overview?.summary?.storageBuckets ?? 0;
  const vpcCount = overview?.vpcs?.length || 0;
  const apiCount = overview?.enabledApis?.length || 0;
  const totalResources = overview?.resources?.length || 0;
  const monthlyBurn = Number(liveBurn?.monthly || 0);

  const portals = [
    {
      id: 'VM_SSH',
      title: 'Compute & Global Edge',
      tagline: 'GCE VMs, IAP SSH, Cloud Run, GKE & VPC Firewalls',
      icon: GcpComputeEngineIcon,
      accent: 'from-blue-500/10 via-transparent to-transparent',
      iconColor: 'text-blue-600 dark:text-blue-400',
      metrics: `${vmCount} VMs · ${runCount} Cloud Run · ${vpcCount} VPCs`,
      quickLinks: [
        { label: 'GCE VMs & CVEs', tab: 'VM_SSH' },
        { label: 'Cloud Run', tab: 'CLOUD_RUN' },
        { label: 'GKE Fleet', tab: 'GKE_STUDIO' },
        { label: 'VPC & Firewalls', tab: 'VPC_NETWORKS' },
      ],
    },
    {
      id: 'BIGQUERY_STUDIO',
      title: 'Data, Lakehouse & Gemini AI',
      tagline: 'BigQuery SQL & Lineage, AlloyDB, Managed Spark & Storage',
      icon: GcpBigQueryIcon,
      accent: 'from-emerald-500/10 via-transparent to-transparent',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      metrics: `${bucketCount} Buckets · Gemini 4 · Live Lineage`,
      quickLinks: [
        { label: 'BigQuery & Lineage', tab: 'BIGQUERY_STUDIO' },
        { label: 'AlloyDB Mastery', tab: 'ALLOYDB_STUDIO' },
        { label: 'Data Fabric & GQL', tab: 'DATA_ENGINEER_STUDIO' },
        { label: 'Cloud Storage', tab: 'CLOUD_STORAGE' },
      ],
    },
    {
      id: 'SRE_WAR_ROOM',
      title: 'SRE Reliability & Security',
      tagline: 'Live SLI/SLO Attainment, SCC v2 Vulnerabilities & IAM/PAM JIT',
      icon: GcpSecurityIcon,
      accent: 'from-amber-500/10 via-transparent to-transparent',
      iconColor: 'text-amber-600 dark:text-amber-400',
      metrics: 'SLI/SLO Fuel Gauge · Zero-Org SCC · PAM JIT',
      quickLinks: [
        { label: 'SLI / SLO Cockpit', tab: 'SRE_WAR_ROOM' },
        { label: 'Sovereign IAM', tab: 'SOVEREIGN_STUDIO' },
        { label: 'Cloud SOC', tab: 'CLOUD_SOC' },
      ],
    },
    {
      id: 'FINOPS',
      title: 'FinOps, Logging & Operations',
      tagline: 'Burn-Rate Guardian, Logging Spend Auditor & Idle-Zombie Executor',
      icon: GcpBillingIcon,
      accent: 'from-sky-500/10 via-transparent to-transparent',
      iconColor: 'text-sky-600 dark:text-sky-400',
      metrics: `$${monthlyBurn.toFixed(2)}/mo Run-Rate · ${apiCount} Active APIs`,
      quickLinks: [
        { label: 'FinOps & Zombies', tab: 'FINOPS' },
        { label: 'Logs & Shell', tab: 'LOGS_SHELL' },
        { label: 'Global Map', tab: 'GLOBAL_MAP' },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Live Telemetry Ribbon */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-zinc-200/80 dark:border-white/[0.08]">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
          <div
            role="button"
            tabIndex={0}
            onClick={() => onNavigateTab('VM_SSH')}
            onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('VM_SSH')}
            className="text-left group cursor-pointer rounded-lg border border-zinc-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e131e] hover:border-amber-500/50 px-3.5 py-2.5 transition-colors"
          >
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span>Active Fleet</span>
            </div>
            <div className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-white tabular-nums group-hover:text-amber-500 transition-colors">
              {totalResources}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              {vmCount} VMs · {runCount} Run · {bucketCount} GCS
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => onNavigateTab('FINOPS')}
            onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('FINOPS')}
            className="text-left group cursor-pointer rounded-lg border border-zinc-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e131e] hover:border-amber-500/50 px-3.5 py-2.5 transition-colors"
          >
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Projected Run-Rate</span>
            </div>
            <div className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-white tabular-nums group-hover:text-amber-500 transition-colors">
              ${monthlyBurn.toFixed(0)}
              <span className="text-xs font-medium text-zinc-400">/mo</span>
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              ${Number(liveBurn?.hourly || 0).toFixed(4)}/hr live burn
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => onNavigateTab('SRE_WAR_ROOM')}
            onKeyDown={(e) => e.key === 'Enter' && onNavigateTab('SRE_WAR_ROOM')}
            className="text-left group cursor-pointer rounded-lg border border-zinc-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e131e] hover:border-amber-500/50 px-3.5 py-2.5 transition-colors"
          >
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Reliability &amp; SLOs</span>
            </div>
            <div className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-white tabular-nums group-hover:text-amber-500 transition-colors">
              Live
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              Open SLI / SLO Cockpit →
            </div>
          </div>

          <div className="text-left rounded-lg border border-zinc-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e131e] px-3.5 py-2.5">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span>Enabled GCP APIs</span>
            </div>
            <div className="mt-1 text-xl font-bold tracking-tight text-zinc-950 dark:text-white tabular-nums">
              {apiCount}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono truncate">
              {projectId}
            </div>
          </div>
        </div>

        {/* Clean Action Cluster */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenProvision('COMPUTE_VM')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Provision Resource</span>
          </button>
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] hover:bg-zinc-50 dark:hover:bg-white/[0.08] text-zinc-800 dark:text-zinc-200 text-xs font-medium transition cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-zinc-400" />
            <span>Search</span>
            <kbd className="cp-kbd">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={onToggleZenMode}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-white/[0.04] hover:bg-zinc-50 dark:hover:bg-white/[0.08] text-zinc-800 dark:text-zinc-200 text-xs font-medium transition cursor-pointer"
            title="Enter Full-Bleed Zen Canvas (Alt+Z)"
          >
            <Maximize2 className="w-3.5 h-3.5 text-zinc-400" />
            <span>Zen</span>
          </button>
        </div>
      </div>

      {/* 4 Compact Domain Portal Cards (Tight 2x2 Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {portals.map((portal) => {
          const Icon = portal.icon;
          return (
            <div
              key={portal.id}
              className="group relative rounded-xl border border-zinc-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e131e] p-4 transition-all duration-150 hover:border-amber-500/45 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-zinc-100 dark:bg-white/[0.05]">
                      <Icon className={`w-4 h-4 ${portal.iconColor}`} />
                    </div>
                    <h3 className="text-sm font-bold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                      {portal.title}
                    </h3>
                  </div>
                  <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400 leading-snug">
                    {portal.tagline}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab(portal.id)}
                  className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition cursor-pointer shrink-0"
                  title={`Open ${portal.title}`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                  {portal.metrics}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {portal.quickLinks.map((ql) => (
                    <button
                      key={ql.tab}
                      type="button"
                      onClick={() => onNavigateTab(ql.tab)}
                      className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-zinc-100/90 hover:border-amber-500 hover:bg-amber-500/15 hover:text-amber-900 dark:bg-white/[0.05] dark:hover:bg-amber-500/20 dark:hover:text-amber-200 border border-transparent text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      {ql.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
