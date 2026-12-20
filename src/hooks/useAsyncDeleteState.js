import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const STORAGE_PREFIX = 'cloudpulse:async-delete:';
const DELETED_FLASH_MS = 1200;

const GCP_DELETING_STATUSES = new Set([
  'STOPPING',
  'DELETING',
  'TERMINATING',
  'PENDING_DELETE',
  'PENDING_DELETION',
  'SHUTTING_DOWN',
]);

const GCP_BUSY_STATUSES = new Set([
  'PROVISIONING',
  'RECONCILING',
  'UPDATING',
  'CREATING',
  'REPAIRING',
  'STAGING',
  'STOPPING',
  'DELETING',
]);

function normalizeStatus(status) {
  if (typeof status !== 'string') return '';
  return status.trim().toUpperCase();
}

/**
 * Returns true if a live Google Cloud resource status indicates
 * that the resource is currently being torn down / deleted.
 */
export function isGcpDeletingStatus(status) {
  const normalized = normalizeStatus(status);
  return normalized ? GCP_DELETING_STATUSES.has(normalized) : false;
}

/**
 * Returns true if a live Google Cloud resource status indicates
 * an active control-plane lifecycle operation that blocks concurrent mutations.
 */
export function isGcpBusyStatus(status) {
  const normalized = normalizeStatus(status);
  return normalized ? GCP_BUSY_STATUSES.has(normalized) : false;
}

function extractErrorDetails(errOrMessage) {
  if (!errOrMessage) {
    return { message: '', httpStatus: null };
  }
  if (typeof errOrMessage === 'string') {
    return { message: errOrMessage, httpStatus: null };
  }

  const httpStatus =
    errOrMessage?.response?.status ??
    errOrMessage?.status ??
    errOrMessage?.error?.code ??
    (typeof errOrMessage?.code === 'number' ? errOrMessage.code : null);

  const candidates = [
    errOrMessage?.response?.data?.error?.message,
    typeof errOrMessage?.response?.data?.error === 'string'
      ? errOrMessage.response.data.error
      : null,
    errOrMessage?.response?.data?.message,
    errOrMessage?.response?.data?.details,
    errOrMessage?.error?.message,
    typeof errOrMessage?.error === 'string' ? errOrMessage.error : null,
    errOrMessage?.message,
  ].filter((part) => typeof part === 'string' && part.trim().length > 0);

  return {
    message: candidates.join(' | '),
    httpStatus: typeof httpStatus === 'number' ? httpStatus : null,
  };
}

/**
 * Detects Google Cloud async operation lock / 409 conflict errors
 * (e.g., GKE "Cluster is running incompatible operation operation-...",
 * "is already being deleted", "already has an active operation",
 * STOPPING / PENDING_DELETE states, or HTTP 409).
 */
export function parseGcpOperationConflict(errOrMessage) {
  const { message, httpStatus } = extractErrorDetails(errOrMessage);

  if (!message && httpStatus !== 409) {
    return {
      isIncompatibleOp: false,
      operationId: null,
      isAlreadyDeleting: false,
      friendlyMessage: '',
    };
  }

  const opMatch =
    message.match(/\b(operation-[a-zA-Z0-9_-]+)\b/i) ||
    message.match(/\/operations\/([a-zA-Z0-9_-]+)/i);
  const operationId = opMatch ? opMatch[1] : null;

  const isAlreadyDeleting =
    /\balready\s+being\s+deleted\b/i.test(message) ||
    /\balready\s+deleting\b/i.test(message) ||
    /\bmarked\s+for\s+deletion\b/i.test(message) ||
    /\bSTOPPING\b/i.test(message) ||
    /\bPENDING_DELET(?:E|ION)\b/i.test(message) ||
    /\bTERMINATING\b/i.test(message) ||
    /\bSHUTTING_DOWN\b/i.test(message);

  const hasConflictPattern =
    /\bincompatible\s+operation\b/i.test(message) ||
    /\balready\s+has\s+an\s+active\s+operation\b/i.test(message) ||
    /\boperation\s+in\s+progress\b/i.test(message) ||
    /\banother\s+operation\s+is\s+(?:already\s+)?(?:running|in\s+progress)\b/i.test(message) ||
    /\bcannot\s+be\s+deleted\s+while\b/i.test(message) ||
    /\bHTTP\s*409\b/i.test(message) ||
    /\bstatus\s*(?:code)?\s*409\b/i.test(message);

  const isIncompatibleOp = Boolean(
    isAlreadyDeleting || hasConflictPattern || httpStatus === 409
  );

  let friendlyMessage = '';
  if (isAlreadyDeleting) {
    friendlyMessage = operationId
      ? `This resource is already being deleted by Google Cloud (${operationId}). CloudPulse will continue refreshing until removal completes.`
      : 'This resource is already being deleted by Google Cloud. CloudPulse will continue refreshing until removal completes.';
  } else if (isIncompatibleOp) {
    friendlyMessage = operationId
      ? `Google Cloud is running an active operation (${operationId}) on this resource. Wait for it to finish before retrying deletion.`
      : 'Google Cloud is running an active operation on this resource (HTTP 409 conflict). Wait for it to finish before retrying.';
  }

  return {
    isIncompatibleOp,
    operationId,
    isAlreadyDeleting,
    friendlyMessage,
  };
}

function getStorageKey(scopeKey) {
  return `${STORAGE_PREFIX}${scopeKey || 'default'}`;
}

function readPersistedMap(scopeKey, ttlMs) {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return {};
  }
  try {
    const raw = window.sessionStorage.getItem(getStorageKey(scopeKey));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const now = Date.now();
    const pruned = {};
    let changed = false;

    for (const [id, entry] of Object.entries(parsed)) {
      if (
        !entry ||
        typeof entry !== 'object' ||
        entry.state !== 'DELETING' ||
        typeof entry.startedAt !== 'number' ||
        now - entry.startedAt > ttlMs
      ) {
        changed = true;
        continue;
      }
      pruned[id] = entry;
    }

    if (changed) {
      writePersistedMap(scopeKey, pruned);
    }
    return pruned;
  } catch {
    return {};
  }
}

function writePersistedMap(scopeKey, map) {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return;
  }
  try {
    const key = getStorageKey(scopeKey);
    const persistable = {};
    for (const [id, entry] of Object.entries(map || {})) {
      if (entry && entry.state === 'DELETING') {
        persistable[id] = entry;
      }
    }
    if (Object.keys(persistable).length === 0) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(persistable));
    }
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

/**
 * Shared hook for tracking asynchronous Google Cloud resource deletions across
 * tab switches and page refreshes, with automatic background polling and live-list
 * reconciliation.
 */
export function useAsyncDeleteState({
  scopeKey = 'default',
  onPollRefresh,
  pollIntervalMs = 5000,
  ttlMs = 15 * 60 * 1000,
} = {}) {
  const [trackedMap, setTrackedMap] = useState(() =>
    readPersistedMap(scopeKey, ttlMs)
  );

  const onPollRefreshRef = useRef(onPollRefresh);
  onPollRefreshRef.current = onPollRefresh;

  const clearTimersRef = useRef(new Map());
  const pollInFlightRef = useRef(false);

  // Reload persisted entries if scopeKey changes
  useEffect(() => {
    setTrackedMap(readPersistedMap(scopeKey, ttlMs));
  }, [scopeKey, ttlMs]);

  // Keep sessionStorage synchronized with DELETING entries
  useEffect(() => {
    writePersistedMap(scopeKey, trackedMap);
  }, [scopeKey, trackedMap]);

  // Clean up any pending DELETED flash timers on unmount
  useEffect(() => {
    const timers = clearTimersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  const cancelClearTimer = useCallback((key) => {
    const existing = clearTimersRef.current.get(key);
    if (existing !== undefined) {
      clearTimeout(existing);
      clearTimersRef.current.delete(key);
    }
  }, []);

  const markDeleting = useCallback(
    (id, { label, operationId = null, note = '' } = {}) => {
      if (id === undefined || id === null || String(id).trim() === '') return;
      const key = String(id);
      cancelClearTimer(key);

      setTrackedMap((prev) => {
        const existing = prev[key];
        return {
          ...prev,
          [key]: {
            id: key,
            label: label || existing?.label || key,
            operationId: operationId ?? existing?.operationId ?? null,
            startedAt:
              existing?.state === 'DELETING' && typeof existing.startedAt === 'number'
                ? existing.startedAt
                : Date.now(),
            state: 'DELETING',
            note: note || existing?.note || '',
          },
        };
      });
    },
    [cancelClearTimer]
  );

  const clearDeleting = useCallback(
    (id) => {
      if (id === undefined || id === null) return;
      const key = String(id);
      cancelClearTimer(key);

      setTrackedMap((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [cancelClearTimer]
  );

  const markDeleted = useCallback(
    (id) => {
      if (id === undefined || id === null || String(id).trim() === '') return;
      const key = String(id);
      cancelClearTimer(key);

      setTrackedMap((prev) => {
        const existing = prev[key];
        return {
          ...prev,
          [key]: {
            id: key,
            label: existing?.label || key,
            operationId: existing?.operationId ?? null,
            startedAt: existing?.startedAt ?? Date.now(),
            state: 'DELETED',
            note: existing?.note || '',
          },
        };
      });

      const timerId = setTimeout(() => {
        clearTimersRef.current.delete(key);
        setTrackedMap((prev) => {
          if (prev[key]?.state !== 'DELETED') return prev;
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }, DELETED_FLASH_MS);

      clearTimersRef.current.set(key, timerId);
    },
    [cancelClearTimer]
  );

  const getDeleteState = useCallback(
    (id, liveGcpStatus) => {
      const key = id === undefined || id === null ? '' : String(id);
      const entry = key ? trackedMap[key] : undefined;

      if (entry?.state === 'DELETED') return 'DELETED';
      if (entry?.state === 'DELETING' || isGcpDeletingStatus(liveGcpStatus)) {
        return 'DELETING';
      }
      if (isGcpBusyStatus(liveGcpStatus)) return 'BUSY';
      return 'IDLE';
    },
    [trackedMap]
  );

  const reconcileWithLiveIds = useCallback(
    (liveIdSet) => {
      if (!liveIdSet) return;
      const normalizedSet =
        liveIdSet instanceof Set
          ? new Set(Array.from(liveIdSet, (v) => String(v)))
          : new Set(Array.from(liveIdSet, (v) => String(v)));

      setTrackedMap((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [key, entry] of Object.entries(prev)) {
          if (entry?.state === 'DELETING' && !normalizedSet.has(key)) {
            cancelClearTimer(key);
            delete next[key];
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    },
    [cancelClearTimer]
  );

  const activeDeletingItems = useMemo(() => {
    return Object.values(trackedMap)
      .filter((entry) => entry && entry.state === 'DELETING')
      .sort((a, b) => (a.startedAt || 0) - (b.startedAt || 0));
  }, [trackedMap]);

  // Auto-poll live GCP state while any tracked deletion is in progress
  useEffect(() => {
    if (activeDeletingItems.length === 0 || pollIntervalMs <= 0) {
      return undefined;
    }

    const intervalId = setInterval(async () => {
      const now = Date.now();
      setTrackedMap((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [key, entry] of Object.entries(prev)) {
          if (
            entry?.state === 'DELETING' &&
            typeof entry.startedAt === 'number' &&
            now - entry.startedAt > ttlMs
          ) {
            delete next[key];
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      const pollFn = onPollRefreshRef.current;
      if (typeof pollFn !== 'function' || pollInFlightRef.current) return;

      pollInFlightRef.current = true;
      try {
        await pollFn();
      } catch {
        // Keep polling on transient network errors
      } finally {
        pollInFlightRef.current = false;
      }
    }, pollIntervalMs);

    return () => {
      clearInterval(intervalId);
    };
  }, [activeDeletingItems.length, pollIntervalMs, ttlMs]);

  return {
    markDeleting,
    markDeleted,
    clearDeleting,
    getDeleteState,
    reconcileWithLiveIds,
    activeDeletingItems,
    trackedMap,
  };
}

export default useAsyncDeleteState;
