"use client";

import * as React from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TaskIslandStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type TaskIslandPosition = "floating" | "inline";

export interface TaskIslandItem<T = unknown> {
  id: string;
  title: string;
  detail?: string;
  status: TaskIslandStatus;
  progress?: number;
  cancellable?: boolean;
  retryable?: boolean;
  errorMessage?: string;
  payload?: T;
}

export interface TaskIslandLabels {
  empty?: string;
  cancel?: string;
  cancelling?: string;
  retry?: string;
  retrying?: string;
  dismiss?: string;
  clearDone?: string;
  expand?: string;
  collapse?: string;
}

export interface TaskIslandProps<T = unknown> {
  /** Ordered list of tracked background tasks or uploads. */
  tasks: readonly TaskIslandItem<T>[];
  /** Floating bottom-right island or inline card. */
  position?: TaskIslandPosition;
  /** Controlled expanded state of the task drawer. */
  expanded?: boolean;
  /** Initial uncontrolled expanded state (defaults to true). */
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Maximum visible task rows before collapsing overflow behind an expand toggle. */
  maxVisible?: number;
  /** Fires when Cancel is clicked on a queued or running task. */
  onCancel?: (task: TaskIslandItem<T>) => void | Promise<void>;
  /** Fires when Retry is clicked on a failed task; async rejections keep error visible. */
  onRetry?: (task: TaskIslandItem<T>) => void | Promise<void>;
  /** Fires when dismissing a single completed, cancelled, or failed task. */
  onDismiss?: (task: TaskIslandItem<T>) => void;
  /** Fires when clicking "Clear done" for completed/cancelled tasks. */
  onClearCompleted?: () => void;
  /** Returns null when tasks is empty (defaults to true). */
  hideWhenEmpty?: boolean;
  /** Optional custom island header title. */
  title?: string;
  labels?: TaskIslandLabels;
  className?: string;
}

export function clampProgress(value?: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function useTaskIslandModel<T = unknown>({
  tasks,
  expanded: controlledExpanded,
  defaultExpanded = true,
  onExpandedChange,
  maxVisible = 4,
  onCancel,
  onRetry,
  onDismiss,
  onClearCompleted,
  labels,
}: Pick<
  TaskIslandProps<T>,
  | "tasks"
  | "expanded"
  | "defaultExpanded"
  | "onExpandedChange"
  | "maxVisible"
  | "onCancel"
  | "onRetry"
  | "onDismiss"
  | "onClearCompleted"
  | "labels"
>) {
  const [uncontrolledExpanded, setUncontrolledExpanded] =
    React.useState(defaultExpanded);
  const [showOverflow, setShowOverflow] = React.useState(false);
  const [busyById, setBusyById] = React.useState<
    Record<string, "retrying" | "cancelling">
  >({});
  const [localErrorById, setLocalErrorById] = React.useState<
    Record<string, string>
  >({});
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const inFlightRef = React.useRef<Set<string>>(new Set());
  const callbacksRef = React.useRef({
    onCancel,
    onRetry,
    onDismiss,
    onClearCompleted,
    onExpandedChange,
  });

  React.useEffect(() => {
    callbacksRef.current = {
      onCancel,
      onRetry,
      onDismiss,
      onClearCompleted,
      onExpandedChange,
    };
  }, [onCancel, onDismiss, onClearCompleted, onExpandedChange, onRetry]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isExpanded =
    controlledExpanded !== undefined ? controlledExpanded : uncontrolledExpanded;

  function setExpanded(next: boolean) {
    if (controlledExpanded === undefined) {
      setUncontrolledExpanded(next);
    }
    callbacksRef.current.onExpandedChange?.(next);
  }

  const copy = {
    empty: labels?.empty ?? "No active tasks",
    cancel: labels?.cancel ?? "Cancel",
    cancelling: labels?.cancelling ?? "Cancelling...",
    retry: labels?.retry ?? "Retry",
    retrying: labels?.retrying ?? "Retrying...",
    dismiss: labels?.dismiss ?? "Dismiss",
    clearDone: labels?.clearDone ?? "Clear done",
    expand: labels?.expand ?? "Show tasks",
    collapse: labels?.collapse ?? "Hide tasks",
  };

  let runningCount = 0;
  let queuedCount = 0;
  let failedCount = 0;
  let completedCount = 0;
  let cancelledCount = 0;
  let progressTotal = 0;
  let progressItems = 0;

  for (const task of tasks) {
    if (task.status === "running") {
      runningCount += 1;
      const pct = clampProgress(task.progress);
      if (pct !== null) {
        progressTotal += pct;
        progressItems += 1;
      }
    } else if (task.status === "queued") {
      queuedCount += 1;
      progressTotal += 0;
      progressItems += 1;
    } else if (task.status === "failed") {
      failedCount += 1;
    } else if (task.status === "completed") {
      completedCount += 1;
      progressTotal += 100;
      progressItems += 1;
    } else if (task.status === "cancelled") {
      cancelledCount += 1;
    }
  }

  const doneCount = completedCount + cancelledCount;
  const activeCount = runningCount + queuedCount;
  const aggregateProgress =
    progressItems > 0 ? Math.round(progressTotal / progressItems) : null;

  const summaryParts: string[] = [];
  if (runningCount > 0) summaryParts.push(`${runningCount} running`);
  if (queuedCount > 0) summaryParts.push(`${queuedCount} queued`);
  if (failedCount > 0) summaryParts.push(`${failedCount} failed`);
  if (summaryParts.length === 0 && tasks.length > 0) {
    if (completedCount === tasks.length) {
      summaryParts.push(
        `All ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"} completed`,
      );
    } else {
      summaryParts.push(`${doneCount} done`);
    }
  }

  const summaryText = summaryParts.join(" · ");

  async function handleCancel(task: TaskIslandItem<T>) {
    if (!callbacksRef.current.onCancel || inFlightRef.current.has(task.id)) {
      return;
    }
    inFlightRef.current.add(task.id);
    setBusyById((prev) => ({ ...prev, [task.id]: "cancelling" }));

    try {
      await callbacksRef.current.onCancel(task);
      if (!mountedRef.current) return;
      setAnnouncement(`Cancelled ${task.title}.`);
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not cancel task.";
      setLocalErrorById((prev) => ({ ...prev, [task.id]: message }));
      setAnnouncement(`Cancel failed for ${task.title}. ${message}`);
    } finally {
      inFlightRef.current.delete(task.id);
      if (mountedRef.current) {
        setBusyById((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
      }
    }
  }

  async function handleRetry(task: TaskIslandItem<T>) {
    if (!callbacksRef.current.onRetry || inFlightRef.current.has(task.id)) {
      return;
    }
    inFlightRef.current.add(task.id);
    setBusyById((prev) => ({ ...prev, [task.id]: "retrying" }));
    setLocalErrorById((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });

    try {
      await callbacksRef.current.onRetry(task);
      if (!mountedRef.current) return;
      setAnnouncement(`Retrying ${task.title}.`);
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Retry failed. Try again.";
      setLocalErrorById((prev) => ({ ...prev, [task.id]: message }));
      setAnnouncement(`Retry failed for ${task.title}. ${message}`);
    } finally {
      inFlightRef.current.delete(task.id);
      if (mountedRef.current) {
        setBusyById((prev) => {
          const next = { ...prev };
          delete next[task.id];
          return next;
        });
      }
    }
  }

  function handleDismiss(task: TaskIslandItem<T>) {
    callbacksRef.current.onDismiss?.(task);
    setAnnouncement(`Dismissed ${task.title}.`);
  }

  function handleClearCompleted() {
    callbacksRef.current.onClearCompleted?.();
    setAnnouncement("Cleared completed tasks.");
  }

  const limit = Math.max(1, maxVisible);
  const visibleTasks = showOverflow ? tasks : tasks.slice(0, limit);
  const overflowCount = Math.max(0, tasks.length - limit);

  return {
    isExpanded,
    setExpanded,
    showOverflow,
    setShowOverflow,
    visibleTasks,
    overflowCount,
    busyById,
    localErrorById,
    runningCount,
    failedCount,
    doneCount,
    activeCount,
    aggregateProgress,
    summaryText,
    announcement,
    copy,
    handleCancel,
    handleRetry,
    handleDismiss,
    handleClearCompleted,
  };
}

export function TaskIslandEmptyCard({
  title,
  emptyLabel,
  position,
  className,
}: {
  title?: string;
  emptyLabel: string;
  position: TaskIslandPosition;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={title ?? "Background tasks"}
      data-position={position}
      className={cn(
        "min-w-0 w-full rounded-xl border bg-card/95 px-4 py-3 text-xs text-muted-foreground",
        position === "floating" &&
          "fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] sm:max-w-md shadow-lg",
        className,
      )}
    >
      {emptyLabel}
    </div>
  );
}

export function TaskIslandRow<T = unknown>({
  task,
  busyState,
  localError,
  copy,
  canCancel,
  canRetry,
  canDismiss,
  onCancel,
  onRetry,
  onDismiss,
  progressSlot,
}: {
  task: TaskIslandItem<T>;
  busyState?: "retrying" | "cancelling";
  localError?: string;
  copy: TaskIslandLabels & {
    cancel: string;
    cancelling: string;
    retry: string;
    retrying: string;
    dismiss: string;
  };
  canCancel: boolean;
  canRetry: boolean;
  canDismiss: boolean;
  onCancel: (task: TaskIslandItem<T>) => void;
  onRetry: (task: TaskIslandItem<T>) => void;
  onDismiss: (task: TaskIslandItem<T>) => void;
  progressSlot: React.ReactNode;
}) {
  const isBusy = busyState !== undefined;
  const resolvedError =
    localError || (task.status === "failed" ? task.errorMessage : undefined);
  const showCancel =
    canCancel &&
    (task.status === "running" || task.status === "queued") &&
    task.cancellable !== false;
  const showRetry =
    canRetry && task.status === "failed" && task.retryable !== false;
  const showDismiss =
    canDismiss &&
    (task.status === "completed" ||
      task.status === "cancelled" ||
      task.status === "failed");

  return (
    <div data-task-status={task.status} className="space-y-2 px-4 py-3">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2">
          {task.status === "running" || busyState === "retrying" ? (
            <Loader2
              className="mt-0.5 size-3.5 shrink-0 animate-spin text-foreground motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : task.status === "failed" ? (
            <AlertCircle
              className="mt-0.5 size-3.5 shrink-0 text-destructive"
              aria-hidden="true"
            />
          ) : task.status === "completed" ? (
            <CheckCircle2
              className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          ) : task.status === "cancelled" ? (
            <Ban
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          ) : (
            <Clock
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          )}

          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-foreground">
              {task.title}
            </p>
            {task.detail ? (
              <p className="truncate text-[11px] text-muted-foreground">
                {task.detail}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {showCancel ? (
            <button
              type="button"
              disabled={isBusy}
              aria-label={`${copy.cancel}: ${task.title}`}
              onClick={() => onCancel(task)}
              className="inline-flex h-6 items-center gap-1 rounded-md border bg-background px-2 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
            >
              {busyState === "cancelling" ? copy.cancelling : copy.cancel}
            </button>
          ) : null}

          {showRetry ? (
            <button
              type="button"
              disabled={isBusy}
              aria-label={`${copy.retry}: ${task.title}`}
              onClick={() => onRetry(task)}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-destructive/30 bg-destructive/10 px-2 text-[11px] font-medium text-destructive transition-colors duration-150 hover:bg-destructive/20 focus-visible:ring-2 focus-visible:ring-destructive/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>
                {busyState === "retrying" ? copy.retrying : copy.retry}
              </span>
            </button>
          ) : null}

          {showDismiss ? (
            <button
              type="button"
              aria-label={`${copy.dismiss}: ${task.title}`}
              onClick={() => onDismiss(task)}
              className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {task.status === "running" || task.status === "queued"
        ? progressSlot
        : null}

      {resolvedError ? (
        <div
          role="alert"
          className="flex items-start gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-[11px] text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {resolvedError}
          </span>
        </div>
      ) : null}
    </div>
  );
}
