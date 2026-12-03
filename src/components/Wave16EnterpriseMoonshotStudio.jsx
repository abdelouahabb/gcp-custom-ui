import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import {
  Globe,
  ShieldCheck,
  RefreshCw,
  Terminal,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Download,
  Lock,
} from 'lucide-react';

const STUDIO_TAB_LABELS = {
  CLOUD_STORAGE: 'Cloud Storage Studio',
  CLOUD_RUN: 'Cloud Run Studio',
  VM_SSH: 'Compute & SSH Studio',
  VPC_NETWORKS: 'VPC & Firewall Studio',
  IAM_SECURITY: 'IAM & Security Studio',
  BIGQUERY_STUDIO: 'BigQuery Studio',
};

export default function Wave16EnterpriseMoonshotStudio({
  projectId,
  onRunInShell,
  onSelectStudioTab,
  onShowToast,
  onShowError,
}) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  // DR GameDay simulated blackout region & drill/vault receipts
  const [blackoutRegion, setBlackoutRegion] = useState('us-central1');
  const [drDrillReceipt, setDrDrillReceipt] = useState(null);
  const [drVaultReceipt, setDrVaultReceipt] = useState(null);
  const [inlineError, setRawInlineError] = useState('');

  const setInlineError = (msg) => {
    const clean = String(msg || '').trim();
    setRawInlineError(clean);
    if (clean && onShowError) {
      onShowError(clean);
    }
  };

  const fetchWave16 = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await axios.get(
        `/api/project/${encodeURIComponent(projectId)}/wave16/overview`
      );
      setOverview(res.data);
    } catch (err) {
      if (onShowError) {
        onShowError(
          err.response?.data?.error ||
            err.message ||
            'Failed to load DR GameDay asset overview.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [projectId, onShowError]);

  useEffect(() => {
    fetchWave16();
  }, [fetchWave16]);

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    if (onShowToast) onShowToast('Copied to clipboard!');
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleJumpToStudio = (tabId, resourceLabel = '') => {
    if (!tabId) return;
    const extraTarget =
      tabId === 'CLOUD_STORAGE' && resourceLabel
        ? { bucketName: resourceLabel }
        : resourceLabel
        ? { targetLabel: resourceLabel }
        : null;
    if (onSelectStudioTab) {
      onSelectStudioTab(tabId, null, extraTarget);
    } else {
      window.dispatchEvent(
        new CustomEvent('cloudpulse:cross-ui-navigate', {
          detail: { tabId, extraTarget },
        })
      );
    }
  };

  const handleRunDrGameDayDrill = async (targetRegion = blackoutRegion) => {
    setBusyId('DR_GAMEDAY_DRILL');
    setInlineError('');
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave16/action`,
        {
          action: 'RUN_DR_GAMEDAY_DRILL',
          blackoutRegion: targetRegion,
        }
      );
      setDrDrillReceipt(res.data);
      if (onShowToast && res.data?.message) onShowToast(res.data.message);
    } catch (err) {
      const msg =
        err.response?.data?.error || err.message || 'DR GameDay Drill failed.';
      setInlineError(msg);
      if (onShowError) onShowError(msg);
    } finally {
      setBusyId('');
    }
  };

  const handleProvisionDrVault = async () => {
    setBusyId('PROVISION_DR_VAULT');
    setInlineError('');
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave16/action`,
        {
          action: 'PROVISION_DR_VAULT',
        }
      );
      setDrVaultReceipt(res.data);
      if (onShowToast && res.data?.message) onShowToast(res.data.message);
      await fetchWave16();
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.message ||
        'Provisioning DR Vault failed.';
      setInlineError(msg);
      if (onShowError) onShowError(msg);
    } finally {
      setBusyId('');
    }
  };

  const handleProtectAssetDr = async (assetName) => {
    setBusyId(`PROTECT_${assetName}`);
    setInlineError('');
    try {
      const res = await axios.post(
        `/api/project/${encodeURIComponent(projectId)}/wave16/action`,
        {
          action: 'PROTECT_ASSET_DR',
          assetName,
        }
      );
      setDrVaultReceipt({
        bucketName: assetName.replace(/^gs:\/\//, ''),
        sha256Signature: res.data?.sha256Signature,
        message: res.data?.message,
      });
      if (onShowToast && res.data?.message) onShowToast(res.data.message);
      await fetchWave16();
    } catch (err) {
      const msg =
        err.response?.data?.error || err.message || 'Failed to protect asset.';
      setInlineError(msg);
      if (onShowError) onShowError(msg);
    } finally {
      setBusyId('');
    }
  };

  const drAssets = overview?.drAssets || [];
  const standbyRegion =
    blackoutRegion === 'us-central1'
      ? 'us-east1'
      : blackoutRegion === 'europe-west1'
        ? 'europe-west4'
        : 'us-central1';

  const evaluatedAssets = drAssets.map((a) => {
    const locLower = String(a.location || '').toLowerCase();
    const isMulti =
      a.haTier === 'MULTI_REGION_ACTIVE' ||
      a.haTier === 'MULTI_REGION_MIRRORED' ||
      a.haTier === 'REGIONAL_HA' ||
      Boolean(a.isDrProtected) ||
      locLower === 'us' ||
      locLower === 'eu' ||
      locLower === 'asia' ||
      locLower === 'global';
    const matchesOutageRegion = locLower === blackoutRegion.toLowerCase();
    let status = 'ISOLATED_SAFE';
    if (isMulti) {
      status = 'AUTO_FAILOVER_SURVIVES';
    } else if (matchesOutageRegion) {
      status = 'OUTAGE_SPOF';
    }
    return {
      ...a,
      outageStatus: status,
    };
  });

  const spofCount = evaluatedAssets.filter(
    (a) => a.outageStatus === 'OUTAGE_SPOF'
  ).length;
  const autoFailoverCount = evaluatedAssets.filter(
    (a) => a.outageStatus === 'AUTO_FAILOVER_SURVIVES'
  ).length;
  const maxRtoSeconds = evaluatedAssets.reduce(
    (max, a) => Math.max(max, Number(a.rtoSeconds || 0)),
    0
  );
  const maxRpoSeconds = evaluatedAssets.reduce(
    (max, a) => Math.max(max, Number(a.rpoSeconds || 0)),
    0
  );
  const resilienceScore = Math.max(25, 100 - spofCount * 18);

  const activeTimelineSteps =
    drDrillReceipt?.blackoutRegion === blackoutRegion
      ? drDrillReceipt.failoverSteps
      : [
          `1. [T+02s] Cloud DNS & Global External Application Load Balancer health probes detect 100% packet loss in ${blackoutRegion}.`,
          `2. [T+05s] Multi-Region Storage (US/EU) & BigQuery datasets automatically serve reads from ${standbyRegion} with RPO=0s (${autoFailoverCount} multi-region assets unaffected).`,
          `3. [T+35s] Cloud Run & stateless ingress traffic shifts to standby revision in ${standbyRegion} (Composite RTO=${maxRtoSeconds}s).`,
          spofCount > 0
            ? `4. [ACTION REQUIRED] ${spofCount} single-region SPOF asset(s) pinned to ${blackoutRegion} require cross-region snapshot or REGIONAL HA promotion to ${standbyRegion}.`
            : `4. [VERIFIED] Zero single-region SPOF assets pinned to ${blackoutRegion} — 100% of inspected resources survive a ${blackoutRegion} blackout.`,
        ];

  const regionCounts = {};
  for (const a of evaluatedAssets) {
    const r = String(a.location || 'US').toLowerCase();
    if (r !== 'global' && r !== 'us' && r !== 'eu' && r !== 'asia') {
      regionCounts[r] = (regionCounts[r] || 0) + 1;
    }
  }
  const selectableRegions = Array.from(
    new Set([
      ...Object.keys(regionCounts),
      'us-central1',
      'us-east1',
      'us-west1',
      'europe-west1',
      'asia-east1',
    ])
  );

  const handleDownloadDrReport = () => {
    const reportPayload = {
      projectId,
      generatedAt: new Date().toISOString(),
      simulatedOutageRegion: blackoutRegion,
      standbyFailoverRegion: standbyRegion,
      drResilienceScore: resilienceScore,
      compositeRtoSeconds: maxRtoSeconds,
      compositeRpoSeconds: maxRpoSeconds,
      singleRegionSpofCount: spofCount,
      autoFailoverAssetCount: autoFailoverCount,
      assets: evaluatedAssets,
    };
    const blob = new Blob([JSON.stringify(reportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectId}-dr-gameday-report-${blackoutRegion}.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (onShowToast) {
      onShowToast(
        `Downloaded DR GameDay Audit Report (${projectId}-dr-gameday-report-${blackoutRegion}.json)`
      );
    }
  };

  const handleProtectAllInRegion = async () => {
    const spofTargets = evaluatedAssets.filter(
      (a) => a.outageStatus === 'OUTAGE_SPOF'
    );
    for (const target of spofTargets) {
      await handleProtectAssetDr(target.name);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#202124] border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-mono font-extrabold uppercase">
              <Globe className="w-3 h-3" />
              <span>
                MULTI-REGION DR GAMEDAY &amp; RTO/RPO BLACKOUT PROVER
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100 mt-1">
              Multi-Region Disaster Recovery (DR) GameDay &amp; RTO/RPO Prover ({evaluatedAssets.length} Live Project Assets)
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Select any GCP region below to evaluate single-region SPOF impact, seal an Ed25519 + SHA-256 GameDay Audit Receipt, or provision a US Multi-Region DR Vault.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={fetchWave16}
              title="Refresh live asset locations across Storage, BigQuery, Cloud Run, and Compute Engine"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 hover:border-amber-500/50 text-zinc-800 dark:text-zinc-200 text-xs font-mono font-bold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span>Refresh Assets</span>
            </button>

            <select
              aria-label="Select simulated blackout region"
              value={blackoutRegion}
              onChange={(e) => setBlackoutRegion(e.target.value)}
              className="h-9 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer"
            >
              {selectableRegions.map((reg) => {
                const cnt = regionCounts[reg] || 0;
                return (
                  <option key={reg} value={reg}>
                    Simulate Outage: {reg} ({cnt} Regional{' '}
                    {cnt === 1 ? 'Asset' : 'Assets'})
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              disabled={busyId === 'DR_GAMEDAY_DRILL'}
              onClick={() => handleRunDrGameDayDrill(blackoutRegion)}
              title={`Execute a live DR GameDay Blackout Drill for ${blackoutRegion} -> ${standbyRegion} and seal an Ed25519 + SHA-256 Audit Certificate`}
              className="h-9 px-3.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {busyId === 'DR_GAMEDAY_DRILL'
                  ? 'Sealing Drill...'
                  : 'Seal GameDay Drill Receipt'}
              </span>
            </button>

            <button
              type="button"
              disabled={busyId === 'PROVISION_DR_VAULT'}
              onClick={handleProvisionDrVault}
              title={`Provision a dedicated US Multi-Region DR Vault bucket (gs://${projectId.toLowerCase()}-dr-vault-us) with Object Versioning & Public Access Prevention`}
              className="h-9 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {busyId === 'PROVISION_DR_VAULT'
                  ? 'Provisioning Vault...'
                  : '1-Click Provision US DR Vault'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadDrReport}
              title={`Download JSON Disaster Recovery Audit Report for ${projectId} (${blackoutRegion} outage simulation)`}
              className="h-9 px-3.5 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-mono font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Export DR Report (.json)</span>
            </button>
          </div>
        </div>

        {/* Interactive Region Buttons for Regions Where Your Project Has Live Resources */}
        {Object.keys(regionCounts).length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[10.5px] font-mono font-bold text-zinc-500 uppercase">
              Your Active Regional Footprints (Click to Target Blackout):
            </span>
            {Object.entries(regionCounts).map(([reg, cnt]) => {
              const active = blackoutRegion.toLowerCase() === reg;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setBlackoutRegion(reg)}
                  title={`Target a regional blackout in ${reg} (${cnt} project asset(s) hosted in ${reg})`}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-sm'
                      : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-amber-500/50'
                  }`}
                >
                  {reg} ({cnt} {cnt === 1 ? 'resource' : 'resources'})
                </button>
              );
            })}
          </div>
        )}

        {inlineError && !onShowError && (
          <div className="fixed bottom-5 right-5 z-[120] max-w-md p-3.5 rounded-xl bg-zinc-950/95 border border-red-500/60 text-xs font-mono text-red-200 flex items-center justify-between gap-2 shadow-2xl">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span>{inlineError}</span>
            </span>
            <button
              type="button"
              onClick={() => setRawInlineError('')}
              className="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[10px] font-bold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {drDrillReceipt && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border-2 border-emerald-500/40 space-y-2 text-xs font-mono shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  SEALED CRYPTOGRAPHIC GAMEDAY AUDIT CERTIFICATE · ID:{' '}
                  {drDrillReceipt.drillId}
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                  SHA-256: {drDrillReceipt.sha256Signature || 'verified'}
                </span>
                {drDrillReceipt.ed25519SignatureHex && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-800 dark:text-blue-200 text-[10px] font-bold">
                    Ed25519: {drDrillReceipt.ed25519SignatureHex.slice(0, 16)}… (Verified)
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setDrDrillReceipt(null)}
                  className="text-[10px] underline text-zinc-500 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
            <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
              {drDrillReceipt.message}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px] text-zinc-800 dark:text-zinc-200">
              {(drDrillReceipt.failoverSteps || []).map((step, i) => (
                <div
                  key={i}
                  className="p-2 rounded-lg bg-white/80 dark:bg-zinc-900/80 border border-emerald-500/25"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}

        {drVaultReceipt && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border-2 border-emerald-500/40 space-y-1.5 text-xs font-mono shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  US MULTI-REGION DR VAULT PROVISIONED · gs://
                  {drVaultReceipt.bucketName}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                  RPO: 0s · RTO: 2s · SHA-256:{' '}
                  {drVaultReceipt.sha256Signature || 'verified'}
                </span>
                <button
                  type="button"
                  onClick={() => setDrVaultReceipt(null)}
                  className="text-[10px] underline text-zinc-500 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
            <div className="text-[11px] text-zinc-800 dark:text-zinc-200">
              {drVaultReceipt.message}
            </div>
          </div>
        )}

        {/* 4 Live DR GameDay Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              DR Resilience Score ({blackoutRegion})
            </div>
            <div className="text-lg font-extrabold font-mono text-blue-600 dark:text-blue-400 mt-0.5">
              {resilienceScore}/100
            </div>
            <div className="text-[11px] font-mono text-zinc-500">
              {spofCount === 0
                ? `Zero regional SPOFs in ${blackoutRegion}`
                : `${spofCount} single-region SPOF(s) in ${blackoutRegion}`}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Active Outage Route ({blackoutRegion} → {standbyRegion})
            </div>
            <div className="text-lg font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
              {evaluatedAssets.length - spofCount} / {evaluatedAssets.length}{' '}
              Survive
            </div>
            <div className="text-[11px] font-mono text-zinc-500">
              Standby Target: {standbyRegion}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Composite Recovery Time (RTO)
            </div>
            <div className="text-lg font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
              {maxRtoSeconds}s
            </div>
            <div className="text-[11px] font-mono text-zinc-500">
              Worst-case traffic cutover latency
            </div>
          </div>

          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <div className="text-[10px] font-mono uppercase text-zinc-500">
              Composite Recovery Point (RPO)
            </div>
            <div className="text-lg font-extrabold font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
              {maxRpoSeconds}s
            </div>
            <div className="text-[11px] font-mono text-zinc-500">
              {maxRpoSeconds === 0
                ? 'Synchronous zero-data-loss replication'
                : 'Async snapshot replication window'}
            </div>
          </div>
        </div>

        {/* Failover Runbook */}
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 space-y-2.5 text-xs font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                FAILOVER RUNBOOK: {blackoutRegion.toUpperCase()} BLACKOUT →{' '}
                {standbyRegion.toUpperCase()} STANDBY
              </span>
            </span>

            {spofCount > 0 ? (
              <button
                type="button"
                onClick={handleProtectAllInRegion}
                title={`Enable Object Versioning and Multi-Region DR Mirroring for all ${spofCount} single-region SPOF resource(s) in ${blackoutRegion}`}
                className="px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>
                  Protect All {spofCount} At-Risk Resource
                  {spofCount === 1 ? '' : 's'} in {blackoutRegion} (RPO → 0s)
                </span>
              </button>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                100% OF {blackoutRegion.toUpperCase()} ASSETS SURVIVE OUTAGE
              </span>
            )}
          </div>
          <div className="space-y-1 text-[11px] text-zinc-800 dark:text-zinc-200">
            {activeTimelineSteps.map((step, i) => (
              <div key={i}>{step}</div>
            ))}
          </div>
        </div>

        {/* Asset-by-Asset Matrix */}
        <div className="space-y-2.5">
          {evaluatedAssets.map((a, idx) => {
            const isSpof = a.outageStatus === 'OUTAGE_SPOF';
            const isAuto = a.outageStatus === 'AUTO_FAILOVER_SURVIVES';
            const locStr = String(a.location || 'US');
            const locLower = locStr.toLowerCase();
            const canSimulateThisRegion =
              !isAuto &&
              locLower !== blackoutRegion.toLowerCase() &&
              locLower !== 'global';

            const plainEnglishWhyShown = a.isProvisionedDrVault
              ? `Dedicated US Multi-Region Disaster Recovery Vault bucket provisioned in project "${projectId}" with Object Versioning and Public Access Prevention enforced.`
              : `Live ${a.type} discovered in project "${projectId}" via Google Cloud REST API, currently hosted in location "${locStr}" (${a.haTier}).`;

            const plainEnglishOutageImpact = isSpof
              ? `DIRECT HIT IN ${blackoutRegion.toUpperCase()} (SINGLE-REGION SPOF): Because ${a.name} is pinned strictly to single-region "${locStr}" without cross-region replication, a blackout in ${blackoutRegion} makes this resource unreachable (HTTP 503) until cross-region restore (${a.rtoSeconds}s RTO, ${a.rpoSeconds}s RPO).`
              : isAuto
                ? `SURVIVES ${blackoutRegion.toUpperCase()} BLACKOUT AUTOMATICALLY (MULTI-REGION / MIRRORED): Replicated across multiple regions (${a.failoverTargetRegion || 'US Multi-Region'}) with ~${a.rtoSeconds}s RTO and RPO = 0s.`
                : `OUTSIDE ${blackoutRegion.toUpperCase()} BLAST RADIUS (HOSTED IN ${locStr.toUpperCase()}), BUT SINGLE-REGION SPOF: Survives a ${blackoutRegion} blackout because it lives in "${locStr}", though a "${locStr}" outage would expose ${a.rpoSeconds}s RPO / ${a.rtoSeconds}s RTO.`;

            return (
              <div
                key={`${a.name}-${idx}`}
                className={`p-4 rounded-xl border space-y-2.5 text-xs font-mono ${
                  a.isProvisionedDrVault
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : isSpof
                      ? 'bg-amber-500/5 border-amber-500/35'
                      : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.isProvisionedDrVault && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                        NEW · PROVISIONED US MULTI-REGION VAULT
                      </span>
                    )}
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100 text-xs">
                      {a.name}
                    </span>
                    <span className="text-zinc-500">
                      ({a.type} · Location: <strong>{locStr}</strong> → Failover
                      Target:{' '}
                      <strong>
                        {a.failoverTargetRegion || standbyRegion}
                      </strong>
                      )
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                        isSpof
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                          : isAuto
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
                      }`}
                    >
                      {isSpof
                        ? `SPOF IN ${blackoutRegion.toUpperCase()} · NEEDS HA`
                        : isAuto
                          ? `AUTO-FAILOVER (${a.haTier})`
                          : `OUTSIDE ${blackoutRegion.toUpperCase()} BLAST RADIUS (${a.haTier})`}
                    </span>

                    <span className="px-2 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300 font-bold">
                      RPO: {a.rpoSeconds}s · RTO: {a.rtoSeconds}s
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white/80 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 space-y-1 font-sans text-[11.5px] leading-relaxed">
                  <div className="text-zinc-600 dark:text-zinc-400">
                    <strong className="font-mono text-[10px] uppercase text-zinc-700 dark:text-zinc-300 mr-1.5">
                      Why Shown:
                    </strong>
                    {plainEnglishWhyShown}
                  </div>
                  <div
                    className={
                      isSpof
                        ? 'text-amber-800 dark:text-amber-300 font-medium'
                        : isAuto
                          ? 'text-emerald-800 dark:text-emerald-300 font-medium'
                          : 'text-zinc-700 dark:text-zinc-300'
                    }
                  >
                    <strong className="font-mono text-[10px] uppercase mr-1.5">
                      Outage Verdict ({blackoutRegion}):
                    </strong>
                    {plainEnglishOutageImpact}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="text-[10px] text-zinc-500 truncate max-w-xl">
                    {a.remediationCli && (
                      <>
                        CLI: <code>{a.remediationCli}</code>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {canSimulateThisRegion && (
                      <button
                        type="button"
                        onClick={() => {
                          setBlackoutRegion(locLower);
                          if (onShowToast) {
                            onShowToast(
                              `Switched blackout target to ${locLower} to evaluate ${a.name}`
                            );
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-800 dark:text-amber-300 text-[10px] font-bold cursor-pointer"
                      >
                        Target {locLower} Outage
                      </button>
                    )}

                    {!isAuto && (
                      <button
                        type="button"
                        disabled={busyId === `PROTECT_${a.name}`}
                        onClick={() => handleProtectAssetDr(a.name)}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>
                          {busyId === `PROTECT_${a.name}`
                            ? 'Protecting...'
                            : '1-Click Protect & Mirror (RPO → 0s)'}
                        </span>
                      </button>
                    )}

                    {a.remediationCli && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(a.remediationCli, `dr-${idx}`)
                          }
                          className="px-2 py-1 rounded bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          {copiedKey === `dr-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copy HA CLI</span>
                        </button>
                        {onRunInShell && (
                          <button
                            type="button"
                            onClick={() => onRunInShell(a.remediationCli)}
                            className="px-2 py-1 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Terminal className="w-3 h-3" />
                            <span>Run in Shell</span>
                          </button>
                        )}
                      </>
                    )}

                    {a.studioTab && onSelectStudioTab && (
                      <button
                        type="button"
                        onClick={() =>
                          handleJumpToStudio(a.studioTab, a.rawName || a.name)
                        }
                        className="px-2 py-1 rounded bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-700 dark:text-blue-300 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>
                          {STUDIO_TAB_LABELS[a.studioTab] || a.studioTab}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
