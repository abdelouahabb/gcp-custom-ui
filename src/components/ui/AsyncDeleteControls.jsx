import React, { useState, useEffect } from 'react';
import {
  Trash2,
  Loader2,
  Clock,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import {
  isGcpDeletingStatus,
  isGcpBusyStatus,
} from '../../hooks/useAsyncDeleteState';

function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

function formatElapsedSeconds(startedAt, nowMs) {
  if (typeof startedAt !== 'number' || Number.isNaN(startedAt)) return '0s';
  const totalSeconds = Math.max(0, Math.floor((nowMs - startedAt) / 1000));
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

/**
 * Standardized async delete action button across all CloudPulse studios.
 *
 * States:
 *  - IDLE: Red subtle actionable button
 *  - DELETING: Disabled pulsing spinner + busyLabel ("Deleting…")
 *  - BUSY: Disabled amber "Busy…" button with explanatory tooltip
 *  - DELETED: Disabled emerald confirmation ("Deleted")
 */
export function AsyncDeleteButton({
  state = 'IDLE',
  onClick,
  label = 'Delete',
  busyLabel = 'Deleting…',
  disabled = false,
  title,
  dataFeatureId,
  featureId,
  compact = false,
  className = '',
  ...rest
}) {
  const normalizedState =
    state === 'DELETING' || state === 'BUSY' || state === 'DELETED'
      ? state
      : 'IDLE';

  const isLocked =
    disabled ||
    normalizedState === 'DELETING' ||
    normalizedState === 'BUSY' ||
    normalizedState === 'DELETED';

  const resolvedTitle =
    title ||
    (normalizedState === 'DELETING'
      ? 'Deletion is currently in progress on Google Cloud'
      : normalizedState === 'BUSY'
        ? 'Resource has an active Google Cloud operation in progress — wait for it to finish before deleting'
        : normalizedState === 'DELETED'
          ? 'Resource deleted'
          : undefined);

  const sizeClasses = compact
    ? 'px-2 py-1 text-[11px] gap-1'
    : 'px-2.5 py-1.5 text-xs gap-1.5';

  const iconClasses = compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0';

  let stateClasses = '';
  let iconNode = null;
  let textLabel = label;

  if (normalizedState === 'DELETING') {
    stateClasses =
      'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 opacity-85 cursor-not-allowed animate-pulse';
    iconNode = <Loader2 className={cx(iconClasses, 'animate-spin')} />;
    textLabel = busyLabel;
  } else if (normalizedState === 'BUSY') {
    stateClasses =
      'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 opacity-85 cursor-not-allowed';
    iconNode = <Clock className={iconClasses} />;
    textLabel = 'Busy…';
  } else if (normalizedState === 'DELETED') {
    stateClasses =
      'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 cursor-default';
    iconNode = <CheckCircle2 className={iconClasses} />;
    textLabel = 'Deleted';
  } else {
    stateClasses = disabled
      ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-zinc-400 dark:text-zinc-500 cursor-not-allowed'
      : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/20 hover:border-red-500/50 cursor-pointer';
    iconNode = <Trash2 className={iconClasses} />;
    textLabel = label;
  }

  return (
    <button
      type="button"
      disabled={isLocked}
      title={resolvedTitle}
      data-feature-id={dataFeatureId || featureId}
      data-async-delete-state={normalizedState}
      onClick={(e) => {
        if (isLocked) return;
        if (typeof onClick === 'function') onClick(e);
      }}
      className={cx(
        'inline-flex items-center justify-center rounded-md border font-semibold transition-colors whitespace-nowrap shrink-0',
        sizeClasses,
        stateClasses,
        className
      )}
      {...rest}
    >
      {iconNode}
      <span>{textLabel}</span>
    </button>
  );
}

/**
 * Calm, high-clarity status banner displayed whenever 1 or more resources
 * are being deleted asynchronously in Google Cloud.
 */
export function AsyncDeletingBanner({
  items = [],
  resourceLabel = 'resources',
  onRefreshNow,
  pollIntervalMs = 5000,
  refreshing = false,
  className = '',
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!items || items.length === 0) return undefined;
    setNowMs(Date.now());
    const tickId = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(tickId);
  }, [items?.length]);

  if (!items || items.length === 0) return null;

  const pollSeconds = Math.max(1, Math.round(pollIntervalMs / 1000));

  return (
    <div
      role="status"
      aria-live="polite"
      data-cp-primitive="async-deleting-banner"
      className={cx(
        'rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-zinc-800 dark:text-zinc-200',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Loader2 className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-spin shrink-0 mt-0.5" />
          <div className="min-w-0 space-y-1.5 flex-1">
            <div className="font-semibold text-zinc-900 dark:text-zinc-100">
              Deleting {items.length} {resourceLabel} asynchronously in Google Cloud
            </div>
            <ul className="space-y-1">
              {items.map((item) => {
                const displayName = item.label || item.id;
                const elapsed = formatElapsedSeconds(item.startedAt, nowMs);
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {displayName}
                    </span>
                    {item.operationId && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded border border-amber-500/30 bg-white/70 dark:bg-zinc-900/70 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                        {item.operationId}
                      </span>
                    )}
                    <span className="font-mono tabular-nums text-[11px] text-amber-800 dark:text-amber-300">
                      {elapsed}
                    </span>
                    {item.note && (
                      <span className="text-[11px] text-zinc-600 dark:text-zinc-400">
                        — {item.note}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-[11px] font-medium text-amber-900 dark:text-amber-200">
            Auto-refreshing every {pollSeconds}s
          </span>
          {typeof onRefreshNow === 'function' && (
            <button
              type="button"
              onClick={onRefreshNow}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:border-amber-500/50 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={cx(
                  'w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0',
                  refreshing && 'animate-spin'
                )}
              />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Compact inline status badge for async deletion / busy lifecycle states.
 * Renders nothing when state is IDLE and liveStatus is not busy/deleting.
 */
export function AsyncStatusPill({ state, liveStatus, className = '' }) {
  let effectiveState = state;
  if (!effectiveState || effectiveState === 'IDLE') {
    if (isGcpDeletingStatus(liveStatus)) {
      effectiveState = 'DELETING';
    } else if (isGcpBusyStatus(liveStatus)) {
      effectiveState = 'BUSY';
    }
  }

  if (effectiveState === 'DELETING') {
    return (
      <span
        title={liveStatus ? `Google Cloud status: ${liveStatus}` : 'Deletion in progress'}
        className={cx(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded border border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300 text-[11px] font-semibold whitespace-nowrap',
          className
        )}
      >
        <Loader2 className="w-3 h-3 animate-spin shrink-0" />
        <span>Deleting…</span>
      </span>
    );
  }

  if (effectiveState === 'BUSY') {
    return (
      <span
        title={liveStatus ? `Google Cloud status: ${liveStatus}` : 'Operation in progress'}
        className={cx(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-[11px] font-semibold whitespace-nowrap',
          className
        )}
      >
        <Clock className="w-3 h-3 shrink-0" />
        <span>Busy</span>
      </span>
    );
  }

  if (effectiveState === 'DELETED') {
    return (
      <span
        title="Resource deleted"
        className={cx(
          'inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold whitespace-nowrap',
          className
        )}
      >
        <CheckCircle2 className="w-3 h-3 shrink-0" />
        <span>Deleted</span>
      </span>
    );
  }

  return null;
}
