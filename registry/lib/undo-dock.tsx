"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  Pause,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type UndoDockItemStatus =
  | "pending"
  | "committing"
  | "committed"
  | "error";

export type UndoDockPosition = "floating" | "inline";

export interface UndoDockAction<T = unknown> {
  id: string;
  /** Short primary headline, e.g. "Archive invoice INV-2026-0842". */
  title: string;
  /** Optional supporting details such as target record or amount. */
  description?: string;
  /** Arbitrary consumer payload passed back in callbacks. */
  payload?: T;
  /** Optional per-item countdown override in ms. */
  durationMs?: number;
  /** Controlled status override for external queues or demos. */
  status?: UndoDockItemStatus;
  /** Custom error text shown when status is `"error"`. */
  errorMessage?: string;
}

export interface UndoDockLabels {
  undo?: string;
  retry?: string;
  commitNow?: string;
  committing?: string;
  committed?: string;
  paused?: string;
  empty?: string;
}

export interface UndoDockProps<T = unknown> {
  /** Queue of pending or failed actions managed by the parent. */
  items: readonly UndoDockAction<T>[];
  /** Default countdown window before auto-committing (ms). */
  durationMs?: number;
  /** Dock placement: fixed bottom floating dock (default) or inline flow block. */
  position?: UndoDockPosition;
  /** Pause countdown timers while pointer hovers over the dock. */
  pauseOnHover?: boolean;
  /** Pause countdown timers while keyboard focus is inside the dock. */
  pauseOnFocus?: boolean;
  /** Warn via `beforeunload` when pending or committing actions exist. */
  warnOnUnload?: boolean;
  /** Visible reminder explaining delayed actions cancel if the tab closes. */
  unloadWarning?: string;
  /** Show an immediate "Commit now" trigger alongside Undo on pending items. */
  allowCommitNow?: boolean;
  /** Maximum visible items before collapsing extra queued items. */
  maxVisible?: number;
  /** Fired when countdown finishes or user activates Commit now / Retry. */
  onCommit: (item: UndoDockAction<T>) => void | Promise<void>;
  /** Fired when the user cancels a pending action or dismisses a failed one. */
  onUndo: (item: UndoDockAction<T>) => void;
  /** Fired after `onCommit` succeeds cleanly. */
  onCommitSuccess?: (item: UndoDockAction<T>) => void;
  /** Fired if `onCommit` throws or rejects. */
  onCommitError?: (item: UndoDockAction<T>, error: unknown) => void;
  /** Hide the dock completely when `items.length === 0`. */
  hideWhenEmpty?: boolean;
  /** Optional header caption and accessible region label. */
  title?: string;
  /** Custom UI labels. */
  labels?: UndoDockLabels;
  className?: string;
}

export interface ResolvedUndoItem<T> {
  action: UndoDockAction<T>;
  status: UndoDockItemStatus;
  totalMs: number;
  remainingMs: number;
  progressPercent: number;
  errorText: string;
}

const TICK_MS = 100;

export function useUndoDockModel<T>({
  items,
  durationMs = 5000,
  pauseOnHover = true,
  pauseOnFocus = true,
  warnOnUnload = true,
  unloadWarning = "Pending actions cancel if you close this tab.",
  onCommit,
  onUndo,
  onCommitSuccess,
  onCommitError,
  labels,
}: Pick<
  UndoDockProps<T>,
  | "items"
  | "durationMs"
  | "pauseOnHover"
  | "pauseOnFocus"
  | "warnOnUnload"
  | "unloadWarning"
  | "onCommit"
  | "onUndo"
  | "onCommitSuccess"
  | "onCommitError"
  | "labels"
>) {
  const safeDefaultMs = Math.max(100, durationMs);
  const [remainingById, setRemainingById] = React.useState<
    Record<string, number>
  >(() => {
    const init: Record<string, number> = {};
    for (const item of items) {
      init[item.id] = Math.max(100, item.durationMs ?? safeDefaultMs);
    }
    return init;
  });
  const [statusById, setStatusById] = React.useState<
    Record<string, UndoDockItemStatus>
  >({});
  const [errorById, setErrorById] = React.useState<Record<string, string>>({});
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const committingRef = React.useRef<Set<string>>(new Set());
  const itemsRef = React.useRef(items);
  const remainingRef = React.useRef(remainingById);
  const statusRef = React.useRef(statusById);
  const callbacksRef = React.useRef({
    onCommit,
    onUndo,
    onCommitSuccess,
    onCommitError,
  });

  const idsSignature = items
    .map((item) => `${item.id}:${item.durationMs ?? safeDefaultMs}`)
    .join("|");
  const [prevIdsSig, setPrevIdsSig] = React.useState(idsSignature);

  if (prevIdsSig !== idsSignature) {
    setPrevIdsSig(idsSignature);
    const nextRemaining: Record<string, number> = {};
    const nextStatus: Record<string, UndoDockItemStatus> = {};
    const nextError: Record<string, string> = {};

    for (const item of items) {
      nextRemaining[item.id] =
        remainingById[item.id] ??
        Math.max(100, item.durationMs ?? safeDefaultMs);
      if (statusById[item.id]) {
        nextStatus[item.id] = statusById[item.id];
      }
      if (errorById[item.id]) {
        nextError[item.id] = errorById[item.id];
      }
    }

    setRemainingById(nextRemaining);
    setStatusById(nextStatus);
    setErrorById(nextError);
    if (items.length === 0) {
      setHovered(false);
      setFocused(false);
    }
  }

  React.useEffect(() => {
    const activeIds = new Set(items.map((item) => item.id));
    for (const id of committingRef.current) {
      if (!activeIds.has(id)) {
        committingRef.current.delete(id);
      }
    }
    itemsRef.current = items;
    remainingRef.current = remainingById;
    statusRef.current = statusById;
    callbacksRef.current = {
      onCommit,
      onUndo,
      onCommitSuccess,
      onCommitError,
    };
  });

  React.useEffect(() => {
    mountedRef.current = true;
    const activeCommits = committingRef.current;
    return () => {
      mountedRef.current = false;
      activeCommits.clear();
    };
  }, []);

  const resolvedItems: ResolvedUndoItem<T>[] = items.map((action) => {
    const totalMs = Math.max(100, action.durationMs ?? safeDefaultMs);
    const status = action.status ?? statusById[action.id] ?? "pending";
    const remainingMs =
      status === "committed"
        ? 0
        : status === "committing"
          ? 0
          : (remainingById[action.id] ?? totalMs);
    const progressPercent = Math.max(
      0,
      Math.min(100, Math.round((remainingMs / totalMs) * 100)),
    );
    const errorText =
      status === "error"
        ? action.errorMessage ||
          errorById[action.id] ||
          "Action failed. Retry or undo to cancel."
        : "";

    return {
      action,
      status,
      totalMs,
      remainingMs,
      progressPercent,
      errorText,
    };
  });

  const hasActivePending = resolvedItems.some(
    (entry) => entry.status === "pending",
  );
  const hasBlockingWork = resolvedItems.some(
    (entry) => entry.status === "pending" || entry.status === "committing",
  );
  const isPaused =
    hasActivePending && ((pauseOnHover && hovered) || (pauseOnFocus && focused));

  const commitItem = React.useCallback(async (action: UndoDockAction<T>) => {
    if (committingRef.current.has(action.id)) return;
    committingRef.current.add(action.id);

    if (action.status === undefined) {
      setStatusById((prev) => ({ ...prev, [action.id]: "committing" }));
      setErrorById((prev) => {
        if (!prev[action.id]) return prev;
        const next = { ...prev };
        delete next[action.id];
        return next;
      });
    }

    try {
      await callbacksRef.current.onCommit(action);
      if (!mountedRef.current) return;
      if (action.status === undefined) {
        setStatusById((prev) => ({ ...prev, [action.id]: "committed" }));
        setRemainingById((prev) => ({ ...prev, [action.id]: 0 }));
      }
      setAnnouncement(`${action.title} completed.`);
      callbacksRef.current.onCommitSuccess?.(action);
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Action failed. Retry or undo to cancel.";
      if (action.status === undefined) {
        setStatusById((prev) => ({ ...prev, [action.id]: "error" }));
        setErrorById((prev) => ({ ...prev, [action.id]: message }));
      }
      setAnnouncement(`${action.title} failed. ${message}`);
      callbacksRef.current.onCommitError?.(action, error);
    } finally {
      committingRef.current.delete(action.id);
    }
  }, []);

  React.useEffect(() => {
    if (!hasActivePending || isPaused) return;

    const timer = setInterval(() => {
      const dueItems: UndoDockAction<T>[] = [];
      const currentRemaining = remainingRef.current;
      const currentStatuses = statusRef.current;
      const nextRemaining = { ...currentRemaining };
      let changed = false;

      for (const action of itemsRef.current) {
        const effStatus =
          action.status ?? currentStatuses[action.id] ?? "pending";
        if (effStatus !== "pending") continue;
        if (action.status !== undefined) continue;

        const baseTotal = Math.max(100, action.durationMs ?? safeDefaultMs);
        const currentVal = currentRemaining[action.id] ?? baseTotal;
        const nextVal = Math.max(0, currentVal - TICK_MS);
        nextRemaining[action.id] = nextVal;
        changed = true;
        if (nextVal <= 0) {
          dueItems.push(action);
        }
      }

      if (changed) {
        remainingRef.current = nextRemaining;
        setRemainingById(nextRemaining);
      }

      for (const due of dueItems) {
        void commitItem(due);
      }
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [commitItem, hasActivePending, isPaused, safeDefaultMs]);

  React.useEffect(() => {
    if (!warnOnUnload || !hasBlockingWork) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasBlockingWork, warnOnUnload]);

  function handleUndo(action: UndoDockAction<T>) {
    if (committingRef.current.has(action.id)) return;
    setAnnouncement(`Undid ${action.title}.`);
    callbacksRef.current.onUndo(action);
  }

  const copy = {
    undo: labels?.undo ?? "Undo",
    retry: labels?.retry ?? "Retry",
    commitNow: labels?.commitNow ?? "Commit now",
    committing: labels?.committing ?? "Committing...",
    committed: labels?.committed ?? "Done",
    paused: labels?.paused ?? "Paused",
    empty: labels?.empty ?? "No pending actions",
  };

  return {
    resolvedItems,
    hasActivePending,
    isPaused,
    unloadWarning,
    announcement,
    copy,
    commitItem,
    handleUndo,
    onMouseEnter: () => {
      if (pauseOnHover) setHovered(true);
    },
    onMouseLeave: () => {
      if (pauseOnHover) setHovered(false);
    },
    onFocusCapture: () => {
      if (pauseOnFocus) setFocused(true);
    },
    onBlurCapture: (event: React.FocusEvent<HTMLDivElement>) => {
      if (
        pauseOnFocus &&
        !event.currentTarget.contains(event.relatedTarget as Node | null)
      ) {
        setFocused(false);
      }
    },
  };
}

export function UndoDockItemRow<T>({
  entry,
  allowCommitNow,
  copy,
  onUndo,
  onCommit,
  progressSlot,
}: {
  entry: ResolvedUndoItem<T>;
  allowCommitNow: boolean;
  copy: ReturnType<typeof useUndoDockModel<T>>["copy"];
  onUndo: (action: UndoDockAction<T>) => void;
  onCommit: (action: UndoDockAction<T>) => void;
  progressSlot: React.ReactNode;
}) {
  const { action, status, remainingMs, errorText } = entry;
  const seconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const isCommitting = status === "committing";
  const isError = status === "error";
  const isCommitted = status === "committed";
  const isPending = status === "pending";

  return (
    <div
      data-item-status={status}
      className={cn(
        "space-y-2 px-3.5 py-2.5 transition-colors duration-150 motion-reduce:transition-none",
        isError && "bg-destructive/[0.06]",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "mt-1.5 size-1.5 shrink-0 rounded-full",
              isError
                ? "bg-destructive"
                : isCommitted
                  ? "bg-emerald-500"
                  : isCommitting
                    ? "bg-foreground"
                    : "bg-amber-500",
            )}
          />
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-medium text-foreground [overflow-wrap:anywhere]">
                {action.title}
              </p>
              {isPending ? (
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {seconds}s
                </span>
              ) : null}
            </div>
            {action.description ? (
              <p className="text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
                {action.description}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {isError ? (
            <button
              type="button"
              aria-label={`${copy.retry} ${action.title}`}
              onClick={() => onCommit(action)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <AlertCircle className="size-3" aria-hidden="true" />
              <span>{copy.retry}</span>
            </button>
          ) : null}

          {isPending && allowCommitNow ? (
            <button
              type="button"
              aria-label={`${copy.commitNow}: ${action.title}`}
              onClick={() => onCommit(action)}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span>{copy.commitNow}</span>
            </button>
          ) : null}

          {isCommitting ? (
            <button
              type="button"
              aria-disabled="true"
              aria-label={copy.committing}
              className="pointer-events-none inline-flex h-7 items-center gap-1.5 rounded-md border bg-muted/60 px-2 text-xs font-medium text-muted-foreground opacity-85"
            >
              <Loader2
                className="size-3 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span>{copy.committing}</span>
            </button>
          ) : isCommitted ? (
            <span className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <Check className="size-3" aria-hidden="true" />
              <span>{copy.committed}</span>
            </span>
          ) : (
            <button
              type="button"
              aria-label={`${copy.undo} ${action.title}`}
              onClick={() => onUndo(action)}
              className="inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>{copy.undo}</span>
            </button>
          )}
        </div>
      </div>

      {isPending ? progressSlot : null}

      {isError ? (
        <div
          role="alert"
          className="flex items-start gap-1.5 pl-3.5 text-[11px] text-destructive"
        >
          <AlertCircle
            className="mt-0.5 size-3 shrink-0"
            aria-hidden="true"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">{errorText}</span>
        </div>
      ) : null}
    </div>
  );
}

export function UndoDockHeader({
  title,
  count,
  isPaused,
  pausedLabel,
}: {
  title?: string;
  count: number;
  isPaused: boolean;
  pausedLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/25 px-3.5 py-2">
      <div className="flex items-center gap-2">
        <Clock
          className="size-3.5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <span className="text-xs font-medium text-foreground">
          {title ?? `${count} pending ${count === 1 ? "action" : "actions"}`}
        </span>
      </div>
      {isPaused ? (
        <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
          <Pause className="size-2.5" aria-hidden="true" />
          <span>{pausedLabel}</span>
        </span>
      ) : null}
    </div>
  );
}
