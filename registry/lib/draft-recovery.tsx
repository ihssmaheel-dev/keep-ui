"use client";

import * as React from "react";
import { ArrowRight, History } from "lucide-react";
import {
  computeDiffEntries,
  isStructured,
  type DiffEntry,
  type DiffInput,
} from "@/lib/diff";

export interface StoredDraft<T = Record<string, unknown>> {
  data: T;
  savedAt: number;
}

export interface DraftStorageAdapter {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export type DraftStorageKind = "local" | "session";
export type DraftRecoveryPosition = "inline" | "floating";
export type DraftRecoveryStatus = "idle" | "restoring" | "restored" | "error";

export interface DraftRecoveryLabels {
  heading?: string;
  restore?: string;
  restoring?: string;
  retryRestore?: string;
  discard?: string;
  preview?: string;
  hidePreview?: string;
  empty?: string;
  sensitiveNote?: string;
}

export interface DraftRecoveryProps<
  T extends DiffInput = Record<string, unknown>,
> {
  /** Unique storage key per form/record (e.g. "keep-ui:invoice:INV-2026-0842"). */
  storageKey: string;
  /** Current live form values; dirty changes auto-save (debounced) without storing sensitive keys. */
  values: T;
  /** Initial committed baseline values used to avoid saving clean drafts and compute diff previews. */
  baseline?: T;
  /** Optional controlled draft override (disables automatic storage reads when explicitly set). */
  draft?: StoredDraft<T> | null;
  /** Browser storage target or custom storage adapter (defaults to `"local"`). */
  storage?: DraftStorageKind | DraftStorageAdapter;
  /** Draft expiry window in milliseconds (defaults to 7 days). Values <= 0 disable expiry. */
  ttlMs?: number;
  /** Auto-save debounce delay in milliseconds (defaults to 400). */
  debounceMs?: number;
  /** Extra field names or dot-paths excluded from persistence alongside built-in sensitive fields. */
  excludeKeys?: readonly string[];
  /** Show an expandable diff preview before restoring a saved draft. */
  showPreview?: boolean;
  /** Optional friendly labels for preview rows keyed by dot/bracket path. */
  fieldLabels?: Record<string, string>;
  /** Custom formatter passed to preview rows. */
  formatValue?: (value: unknown, key?: string) => string;
  /** Fires when user clicks Restore draft (can be async; rejected promises stay recoverable). */
  onRestore: (
    draftData: T,
    meta: { savedAt: number },
  ) => void | Promise<void>;
  /** Fires when user discards the stored draft. */
  onDiscard?: () => void;
  /** Fires if browser storage throws (e.g. QuotaExceededError or private mode restriction). */
  onStorageError?: (error: unknown) => void;
  /** Placement: inline banner above the form (default) or floating bottom dock. */
  position?: DraftRecoveryPosition;
  /** Controlled status override. */
  status?: DraftRecoveryStatus;
  /** Custom error text shown when status is `"error"`. */
  errorMessage?: string;
  /** Hide completely when no recoverable draft exists (defaults to true). */
  hideWhenEmpty?: boolean;
  /** Optional banner headline override. */
  title?: string;
  /** Custom visible and accessible labels. */
  labels?: DraftRecoveryLabels;
  className?: string;
}

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SENSITIVE_KEY_PATTERN =
  /(^|[._-])(pass(word|code|phrase)?|pin|secret|token|api_?key|auth(orization)?|card(_?number)?|cc|cvv|cvc|expir(y|ation)|ssn|iban|routing(_?number)?|account(_?number)?|private_?key)$/i;

const listenersByKey = new Map<string, Set<() => void>>();
const snapshotCache = new Map<
  string,
  { raw: string | null; parsed: StoredDraft | null }
>();

function notifyKeyListeners(storageKey: string) {
  const listeners = listenersByKey.get(storageKey);
  if (!listeners) return;
  for (const listener of listeners) {
    listener();
  }
}

function resolveStorageAdapter(
  storage: DraftStorageKind | DraftStorageAdapter,
): DraftStorageAdapter | null {
  if (typeof storage === "object" && storage !== null) return storage;
  if (typeof window === "undefined") return null;
  try {
    return storage === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

function isSensitiveKey(
  segment: string,
  fullPath: string,
  extraExcludes: ReadonlySet<string>,
): boolean {
  if (extraExcludes.has(fullPath) || extraExcludes.has(segment)) return true;
  const normalizedSegment = segment.replace(/([a-z0-9])([A-Z])/g, "$1_$2");
  return SENSITIVE_KEY_PATTERN.test(normalizedSegment);
}

/** Recursively removes passwords, payment fields, tokens, and custom excluded paths. */
export function sanitizeDraftValue<T>(
  input: T,
  excludeKeys: readonly string[] = [],
  prefix = "",
  seen = new WeakSet<object>(),
): { sanitized: T; skippedKeys: string[] } {
  const extraExcludes = new Set(excludeKeys);
  const skippedKeys: string[] = [];

  function walk(val: unknown, path: string): unknown {
    if (val === null || typeof val !== "object") return val;
    if (val instanceof Date) return new Date(val.getTime());
    if (!isStructured(val)) return val;
    if (seen.has(val)) return undefined;
    seen.add(val);

    try {
      if (Array.isArray(val)) {
        return val.map((item, idx) => walk(item, `${path}[${idx}]`));
      }
      const nextObj: Record<string, unknown> = {};
      for (const [key, childVal] of Object.entries(val)) {
        const childPath = path ? `${path}.${key}` : key;
        if (isSensitiveKey(key, childPath, extraExcludes)) {
          skippedKeys.push(childPath);
          continue;
        }
        const cleaned = walk(childVal, childPath);
        if (cleaned !== undefined) {
          nextObj[key] = cleaned;
        }
      }
      return nextObj;
    } finally {
      seen.delete(val);
    }
  }

  return {
    sanitized: walk(input, prefix) as T,
    skippedKeys,
  };
}

function readCachedDraft<T>(
  storageKey: string,
  adapter: DraftStorageAdapter | null,
  ttlMs: number,
): StoredDraft<T> | null {
  if (!adapter) return null;
  let raw: string | null = null;
  try {
    raw = adapter.getItem(storageKey);
  } catch {
    return null;
  }

  if (raw === null) {
    snapshotCache.delete(storageKey);
    return null;
  }

  const cached = snapshotCache.get(storageKey);
  if (cached && cached.raw === raw) {
    if (
      cached.parsed &&
      ttlMs > 0 &&
      Date.now() - cached.parsed.savedAt > ttlMs
    ) {
      try {
        adapter.removeItem(storageKey);
      } catch {
        // Ignore storage removal errors
      }
      snapshotCache.delete(storageKey);
      return null;
    }
    return cached.parsed as StoredDraft<T> | null;
  }

  try {
    const parsedJson = JSON.parse(raw) as {
      version?: number;
      savedAt?: number;
      data?: unknown;
    };
    if (
      typeof parsedJson !== "object" ||
      parsedJson === null ||
      typeof parsedJson.savedAt !== "number" ||
      !("data" in parsedJson)
    ) {
      snapshotCache.set(storageKey, { raw, parsed: null });
      return null;
    }
    if (ttlMs > 0 && Date.now() - parsedJson.savedAt > ttlMs) {
      try {
        adapter.removeItem(storageKey);
      } catch {
        // Ignore removal errors
      }
      snapshotCache.delete(storageKey);
      return null;
    }
    const stored: StoredDraft<T> = {
      data: parsedJson.data as T,
      savedAt: parsedJson.savedAt,
    };
    snapshotCache.set(storageKey, {
      raw,
      parsed: stored as StoredDraft,
    });
    return stored;
  } catch {
    snapshotCache.set(storageKey, { raw, parsed: null });
    return null;
  }
}

export function clearStoredDraft(
  storageKey: string,
  storage: DraftStorageKind | DraftStorageAdapter = "local",
): void {
  const adapter = resolveStorageAdapter(storage);
  snapshotCache.delete(storageKey);
  if (adapter) {
    try {
      adapter.removeItem(storageKey);
    } catch {
      // Ignore storage removal errors
    }
  }
  notifyKeyListeners(storageKey);
}

const nowListeners = new Set<() => void>();
let cachedNowMs: number | null = null;
let nowIntervalId: ReturnType<typeof setInterval> | null = null;

function getClientNow(): number {
  const current = Date.now();
  if (cachedNowMs === null || Math.abs(current - cachedNowMs) >= 10_000) {
    cachedNowMs = current;
  }
  return cachedNowMs;
}

function subscribeNowClock(listener: () => void) {
  nowListeners.add(listener);
  if (nowIntervalId === null && typeof window !== "undefined") {
    nowIntervalId = setInterval(() => {
      cachedNowMs = Date.now();
      for (const fn of nowListeners) {
        fn();
      }
    }, 30_000);
  }
  return () => {
    nowListeners.delete(listener);
    if (nowListeners.size === 0 && nowIntervalId !== null) {
      clearInterval(nowIntervalId);
      nowIntervalId = null;
    }
  };
}

export function formatDraftAge(
  savedAt: number,
  nowMs?: number | null,
): string {
  if (nowMs === null) return "recently";
  const referenceNow =
    nowMs ?? (typeof window === "undefined" ? null : Date.now());
  if (referenceNow === null) return "recently";
  const diffSec = Math.max(0, Math.round((referenceNow - savedAt) / 1000));
  if (diffSec < 45) return "Just now";
  const mins = Math.round(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export function useDraftRecoveryModel<T extends DiffInput>({
  storageKey,
  values,
  baseline,
  draft: controlledDraft,
  storage = "local",
  ttlMs = DEFAULT_TTL_MS,
  debounceMs = 400,
  excludeKeys = [],
  showPreview = true,
  fieldLabels,
  formatValue,
  onRestore,
  onDiscard,
  onStorageError,
  status: controlledStatus,
  errorMessage: customErrorMessage,
  labels,
}: Pick<
  DraftRecoveryProps<T>,
  | "storageKey"
  | "values"
  | "baseline"
  | "draft"
  | "storage"
  | "ttlMs"
  | "debounceMs"
  | "excludeKeys"
  | "showPreview"
  | "fieldLabels"
  | "formatValue"
  | "onRestore"
  | "onDiscard"
  | "onStorageError"
  | "status"
  | "errorMessage"
  | "labels"
>) {
  const [expanded, setExpanded] = React.useState(false);
  const [internalStatus, setInternalStatus] =
    React.useState<DraftRecoveryStatus>("idle");
  const [internalError, setInternalError] = React.useState("");
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const restoringRef = React.useRef(false);
  const onStorageErrorRef = React.useRef(onStorageError);

  React.useEffect(() => {
    onStorageErrorRef.current = onStorageError;
  });

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const adapter = React.useMemo(
    () => resolveStorageAdapter(storage),
    [storage],
  );

  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      let set = listenersByKey.get(storageKey);
      if (!set) {
        set = new Set();
        listenersByKey.set(storageKey, set);
      }
      set.add(onStoreChange);

      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === storageKey) {
          snapshotCache.delete(storageKey);
          onStoreChange();
        }
      };

      if (typeof window !== "undefined") {
        window.addEventListener("storage", handleStorage);
      }

      return () => {
        listenersByKey.get(storageKey)?.delete(onStoreChange);
        if (typeof window !== "undefined") {
          window.removeEventListener("storage", handleStorage);
        }
      };
    },
    [storageKey],
  );

  const getSnapshot = React.useCallback(
    () => readCachedDraft<T>(storageKey, adapter, ttlMs),
    [adapter, storageKey, ttlMs],
  );

  const storedDraft = React.useSyncExternalStore<StoredDraft<T> | null>(
    subscribe,
    getSnapshot,
    () => null,
  );
  const clientNowMs = React.useSyncExternalStore<number | null>(
    subscribeNowClock,
    getClientNow,
    () => null,
  );

  const activeDraft =
    controlledDraft !== undefined ? controlledDraft : storedDraft;
  const ageText = activeDraft
    ? formatDraftAge(activeDraft.savedAt, clientNowMs)
    : "recently";

  const { sanitized: sanitizedValues, skippedKeys } = React.useMemo(
    () => sanitizeDraftValue(values, excludeKeys),
    [excludeKeys, values],
  );
  const { sanitized: sanitizedBaseline } = React.useMemo(
    () => sanitizeDraftValue(baseline ?? values, excludeKeys),
    [baseline, excludeKeys, values],
  );

  const isDirtyAgainstBaseline = React.useMemo(() => {
    if (baseline === undefined) return true;
    const { entries } = computeDiffEntries(
      sanitizedBaseline as DiffInput,
      sanitizedValues as DiffInput,
      formatValue,
    );
    return entries.some((entry) => entry.kind !== "unchanged");
  }, [baseline, formatValue, sanitizedBaseline, sanitizedValues]);

  React.useEffect(() => {
    if (controlledDraft !== undefined || !adapter) return;
    if (!isDirtyAgainstBaseline) return;

    const timer = setTimeout(() => {
      try {
        const payload = JSON.stringify({
          version: 1,
          savedAt: Date.now(),
          data: sanitizedValues,
        });
        adapter.setItem(storageKey, payload);
        notifyKeyListeners(storageKey);
      } catch (error) {
        onStorageErrorRef.current?.(error);
      }
    }, Math.max(0, debounceMs));

    return () => clearTimeout(timer);
  }, [
    adapter,
    controlledDraft,
    debounceMs,
    isDirtyAgainstBaseline,
    sanitizedValues,
    storageKey,
  ]);

  const diffAgainstLive = React.useMemo(() => {
    if (!activeDraft) return [];
    const { entries } = computeDiffEntries(
      sanitizedValues as DiffInput,
      activeDraft.data as DiffInput,
      formatValue,
    );
    return entries.filter((entry) => entry.kind !== "unchanged");
  }, [activeDraft, formatValue, sanitizedValues]);

  const diffAgainstBaseline = React.useMemo(() => {
    if (!activeDraft) return [];
    const { entries } = computeDiffEntries(
      sanitizedBaseline as DiffInput,
      activeDraft.data as DiffInput,
      formatValue,
    );
    return entries.filter((entry) => entry.kind !== "unchanged");
  }, [activeDraft, formatValue, sanitizedBaseline]);

  const hasRecoverableDraft =
    activeDraft !== null &&
    (controlledDraft !== undefined || diffAgainstLive.length > 0);

  const status = controlledStatus ?? internalStatus;
  const isError = status === "error";

  async function handleRestore() {
    if (!activeDraft || restoringRef.current || status === "restoring") return;

    restoringRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("restoring");
      setInternalError("");
    }

    try {
      await onRestore(activeDraft.data, { savedAt: activeDraft.savedAt });
      if (!mountedRef.current) return;
      if (controlledDraft === undefined) {
        clearStoredDraft(storageKey, storage);
      }
      if (controlledStatus === undefined) {
        setInternalStatus("restored");
      }
      setExpanded(false);
      setAnnouncement("Draft restored.");
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not restore draft. Stored copy was kept intact.";
      if (controlledStatus === undefined) {
        setInternalStatus("error");
        setInternalError(message);
      }
      setAnnouncement(`Restore failed. ${message}`);
    } finally {
      restoringRef.current = false;
    }
  }

  function handleDiscard() {
    if (status === "restoring") return;
    if (controlledDraft === undefined) {
      clearStoredDraft(storageKey, storage);
    }
    if (controlledStatus === undefined) {
      setInternalStatus("idle");
      setInternalError("");
    }
    setExpanded(false);
    setAnnouncement("Saved draft discarded.");
    onDiscard?.();
  }

  const copy = {
    heading: labels?.heading ?? "Unsaved draft available",
    restore: labels?.restore ?? "Restore draft",
    restoring: labels?.restoring ?? "Restoring...",
    retryRestore: labels?.retryRestore ?? "Retry restore",
    discard: labels?.discard ?? "Discard",
    preview: labels?.preview ?? "Preview",
    hidePreview: labels?.hidePreview ?? "Hide preview",
    empty: labels?.empty ?? "No saved draft",
    sensitiveNote:
      labels?.sensitiveNote ??
      "Passwords and payment fields are never stored locally.",
  };

  const previewEntries =
    diffAgainstBaseline.length > 0 ? diffAgainstBaseline : diffAgainstLive;

  const resolvedError = isError
    ? customErrorMessage ||
      internalError ||
      "Could not restore draft. Stored copy was kept intact."
    : "";

  return {
    activeDraft,
    ageText,
    hasRecoverableDraft,
    showPreview: showPreview && previewEntries.length > 0,
    previewEntries,
    fieldLabels,
    skippedCount: skippedKeys.length,
    expanded,
    setExpanded,
    status,
    resolvedError,
    announcement,
    copy,
    handleRestore,
    handleDiscard,
  };
}

export function DraftRecoveryPreviewList({
  entries,
  fieldLabels,
}: {
  entries: DiffEntry[];
  fieldLabels?: Record<string, string>;
}) {
  return (
    <ul className="max-h-52 divide-y divide-border/70 overflow-y-auto">
      {entries.map((entry) => {
        const displayName = fieldLabels?.[entry.key] ?? entry.key;
        return (
          <li
            key={entry.key}
            className="flex flex-col gap-1 px-4 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <span className="font-medium text-foreground [overflow-wrap:anywhere]">
              {displayName}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              {entry.kind !== "added" ? (
                <del className="rounded-sm bg-rose-500/10 px-1.5 py-0.5 text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                  <span className="sr-only">Current: </span>
                  {entry.beforeText}
                </del>
              ) : null}
              {entry.kind === "modified" ? (
                <ArrowRight
                  className="size-3 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
              {entry.kind !== "removed" ? (
                <ins className="rounded-sm bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                  <span className="sr-only">Draft: </span>
                  {entry.afterText}
                </ins>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function DraftRecoveryEmptyState({
  title,
  emptyLabel,
  className,
}: {
  title?: string;
  emptyLabel: string;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={title ?? "Draft recovery"}
      className={className}
    >
      <div className="flex items-center gap-2 rounded-xl border bg-card/60 px-4 py-2.5 text-xs text-muted-foreground">
        <History className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{emptyLabel}</span>
      </div>
    </div>
  );
}
