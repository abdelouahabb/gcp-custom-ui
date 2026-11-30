import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import axios from 'axios';
import {
  DollarSign,
  RefreshCw,
  Activity,
  ShieldCheck,
  TrendingUp,
  X,
  ArrowUpRight,
  Clock,
  AlertCircle,
} from 'lucide-react';

function fmtUsd(val, decimals = 2) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return '$0.00';
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.abs(num).toFixed(decimals)}`;
}

export default function LiveSpendingRadarPopover({
  projectId,
  liveBurn,
  onOpenFinOpsStudio,
  onShowToast,
}) {
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState('PROJECT'); // 'PROJECT' | 'ACCOUNT'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const containerRef = useRef(null);

  const fetchLiveSpend = useCallback(
    async (forceRefresh = true) => {
      if (!projectId) return;
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(
          `/api/project/${encodeURIComponent(projectId)}/billing-guardian${
            forceRefresh ? '?refresh=true' : ''
          }`
        );
        setData(res.data || null);
        setLastUpdated(new Date());
      } catch (err) {
        const msg =
          err.response?.data?.error ||
          err.message ||
          'Failed to fetch real-time Cloud Billing consumption.';
        setError(msg);
        if (typeof onShowToast === 'function') {
          onShowToast(`Live Spending Radar error: ${msg}`);
        }
      } finally {
        setLoading(false);
      }
    },
    [projectId, onShowToast]
  );

  // Reset cached state when project changes
  useEffect(() => {
    setData(null);
    setError('');
    setLastUpdated(null);
  }, [projectId]);

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      // Immediately query live real-time consumption from Cloud Billing API
      fetchLiveSpend(true);
    }
  };

  const rows = useMemo(() => {
    const allRows = Array.isArray(data?.liveBillingInsights?.costCreditRows)
      ? data.liveBillingInsights.costCreditRows
      : [];
    const filtered =
      scope === 'PROJECT'
        ? allRows.filter(
            (r) =>
              String(r.project_id || '').toLowerCase() ===
              String(projectId || '').toLowerCase()
          )
        : allRows;
    return [...filtered].sort(
      (a, b) => Number(b.usage_cost || 0) - Number(a.usage_cost || 0)
    );
  }, [data, scope, projectId]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.gross += Number(r.usage_cost || 0);
        acc.credits += Number(r.total_credit || 0);
        acc.net += Number(r.subtotal || 0);
        return acc;
      },
      { gross: 0, credits: 0, net: 0 }
    );
  }, [rows]);

  const allAccountTotals = useMemo(() => {
    const allRows = Array.isArray(data?.liveBillingInsights?.costCreditRows)
      ? data.liveBillingInsights.costCreditRows
      : [];
    return allRows.reduce(
      (acc, r) => {
        acc.gross += Number(r.usage_cost || 0);
        acc.credits += Number(r.total_credit || 0);
        acc.net += Number(r.subtotal || 0);
        return acc;
      },
      { gross: 0, credits: 0, net: 0 }
    );
  }, [data]);

  const billingInfo = data?.billingInfo || null;
  const budgets = Array.isArray(data?.liveBillingInsights?.billingBudgets)
    ? data.liveBillingInsights.billingBudgets
    : [];
  const consoleCredits = Array.isArray(data?.liveBillingInsights?.consoleCredits)
    ? data.liveBillingInsights.consoleCredits
    : [];
  const activeBonusSummary = useMemo(() => {
    const active = consoleCredits.filter(
      (c) => !/^expired\b/i.test(String(c.statusLabel || c.status || '').trim())
    );
    const remainingUsd = active.reduce(
      (sum, c) => sum + Math.max(0, Number(c.remainingAmountUsd ?? 0)),
      0
    );
    const initialUsd = active.reduce(
      (sum, c) => sum + Math.max(0, Number(c.initialAmountUsd ?? 0)),
      0
    );
    return { count: active.length, remainingUsd, initialUsd };
  }, [consoleCredits]);
  const temporalWindow = data?.liveBillingInsights?.temporalWindow || null;
  const hourlyBurn = Number(liveBurn?.hourly || 0);
  const monthlyBurn = Number(liveBurn?.monthly || 0);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-feature-id="BURN_RATE_TICKER"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 h-8 text-[11px] font-mono font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          open
            ? 'border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-300'
            : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-[#151a25] dark:hover:bg-[#1e2636] text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-[#262e42]'
        }`}
      >
        {loading ? (
          <RefreshCw className="w-3.5 h-3.5 text-emerald-500 animate-spin shrink-0" />
        ) : (
          <DollarSign className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
        )}
        <span>
          {data
            ? `${fmtUsd(totals.gross)} used`
            : `$${hourlyBurn.toFixed(4)}/hr`}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Live Spending Radar"
          className="absolute right-0 mt-2 w-[380px] sm:w-[420px] max-w-[92vw] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#0f1522] shadow-2xl z-[120] overflow-hidden font-mono text-xs"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141c2c] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                  Live Spending Radar
                </span>
                {loading && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold">
                    LIVE SYNC…
                  </span>
                )}
              </div>
              <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                {billingInfo?.displayName
                  ? `${billingInfo.displayName} (${billingInfo.billingAccountId || 'Linked'})`
                  : projectId || 'Active Project'}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => fetchLiveSpend(true)}
                disabled={loading}
                title="Refresh real-time Cloud Billing consumption"
                className="p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                className="p-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scope Toggle: This Project vs Billing Account */}
          <div className="px-4 pt-3 flex items-center justify-between gap-2">
            <div
              className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5 bg-zinc-100 dark:bg-zinc-900"
              data-action-toolbar="true"
            >
              <button
                type="button"
                onClick={() => setScope('PROJECT')}
                className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                  scope === 'PROJECT'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                This Project
              </button>
              <button
                type="button"
                onClick={() => setScope('ACCOUNT')}
                className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                  scope === 'ACCOUNT'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                Billing Account ({fmtUsd(allAccountTotals.gross)})
              </button>
            </div>
            {temporalWindow?.earliestMonthRaw && (
              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 shrink-0">
                {temporalWindow.earliestMonthRaw} → {temporalWindow.latestMonthRaw}
              </span>
            )}
          </div>

          {/* Main Body */}
          <div className="p-4 space-y-3">
            {error && (
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/35 text-red-700 dark:text-red-300 text-[11px] flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* 3 Headline Real-Time Consumption KPIs */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#161e2e]">
                <div className="text-[9.5px] uppercase text-zinc-500 dark:text-zinc-400 font-bold">
                  Consumed
                </div>
                <div className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 mt-0.5">
                  {loading && !data ? '…' : fmtUsd(totals.gross)}
                </div>
                <div className="text-[9.5px] text-zinc-500">Gross usage</div>
              </div>
              <div className="p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#161e2e]">
                <div className="text-[9.5px] uppercase text-zinc-500 dark:text-zinc-400 font-bold">
                  Credits
                </div>
                <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {loading && !data ? '…' : fmtUsd(totals.credits)}
                </div>
                <div className="text-[9.5px] text-zinc-500">Offsets applied</div>
              </div>
              <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10">
                <div className="text-[9.5px] uppercase text-emerald-700 dark:text-emerald-300 font-bold">
                  Net Spend
                </div>
                <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {loading && !data ? '…' : fmtUsd(totals.net)}
                </div>
                <div className="text-[9.5px] text-emerald-700/80 dark:text-emerald-300/80">
                  After credits
                </div>
              </div>
            </div>

            {/* Imported CSV Bonus Credits Strip (when available) */}
            {activeBonusSummary.count > 0 && (
              <div className="px-3 py-2 rounded-lg border border-amber-500/35 bg-amber-500/10 flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Remaining Bonus ({activeBonusSummary.count} CSV grant
                    {activeBonusSummary.count === 1 ? '' : 's'})
                  </span>
                </div>
                <div className="font-extrabold text-amber-900 dark:text-amber-200">
                  {fmtUsd(activeBonusSummary.remainingUsd)}
                  {activeBonusSummary.initialUsd > 0
                    ? ` / ${fmtUsd(activeBonusSummary.initialUsd, 0)}`
                    : ''}
                </div>
              </div>
            )}

            {/* Active Run-Rate Strip */}
            <div className="px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
                <TrendingUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Active Infra Run-Rate</span>
              </div>
              <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                ${hourlyBurn.toFixed(4)}/hr · ~${monthlyBurn.toFixed(2)}/mo
              </div>
            </div>

            {/* Service Breakdown */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-500 dark:text-zinc-400">
                <span>
                  Live Service Consumption ({rows.length})
                </span>
                <span>Gross / Net</span>
              </div>
              {loading && !data ? (
                <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-center text-[11px] text-zinc-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                  <span>Querying Cloud Billing API in real time…</span>
                </div>
              ) : rows.length === 0 ? (
                <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-[11px] text-zinc-500">
                  {scope === 'PROJECT' && allAccountTotals.gross > 0
                    ? `No billed usage recorded on "${projectId}" yet. Switch to "Billing Account" to view ${fmtUsd(allAccountTotals.gross)} across linked projects.`
                    : `No billed consumption reported for "${projectId}" in the current billing window ($0.00).`}
                </div>
              ) : (
                <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
                  {rows.slice(0, 8).map((row, idx) => (
                    <div
                      key={row.id || `${row.project_id}-${row.service_display_name}-${idx}`}
                      className="px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#161e2e] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-zinc-900 dark:text-zinc-100 truncate">
                          {row.service_display_name || 'Google Cloud Service'}
                        </div>
                        {scope === 'ACCOUNT' && (
                          <div className="text-[10px] text-zinc-500 truncate">
                            {row.project_id}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-zinc-900 dark:text-zinc-100">
                          {fmtUsd(row.usage_cost)}
                        </div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                          Net {fmtUsd(row.subtotal)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Budgets */}
            {budgets.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {budgets.slice(0, 3).map((b) => (
                  <span
                    key={b.budgetId || b.name}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[10px] text-zinc-700 dark:text-zinc-300"
                  >
                    <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>
                      {b.displayName}: {fmtUsd(b.amountUsd, 0)}/mo
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#141c2c] flex items-center justify-between gap-2 text-[10.5px]">
            <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400 truncate">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {lastUpdated
                  ? `Live · ${lastUpdated.toLocaleTimeString()}`
                  : 'cloudbilling.googleapis.com'}
              </span>
            </div>
            {typeof onOpenFinOpsStudio === 'function' && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFinOpsStudio();
                }}
                className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-bold cursor-pointer shrink-0"
              >
                <span>Full FinOps</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
