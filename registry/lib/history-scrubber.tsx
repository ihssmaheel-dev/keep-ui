"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type { DiffEntry, DiffInput } from "@/lib/diff";
import {
  AnimatedDiffScalarAndEntries,
  useAnimatedDiffModel,
} from "@/lib/diff-view";
import { cn } from "@/lib/utils";

export interface HistoryRevision<T extends DiffInput = DiffInput> {
  id: string;
  label: string;
  timestamp?: string | Date;
  author?: string;
  summary?: string;
  snapshot: T;
}

export type HistoryCompareMode = "previous" | "baseline";
export type HistoryRestoreStatus = "idle" | "restoring" | "restored" | "error";

export interface HistoryScrubberLabels {
  previous?: string;
  next?: string;
  play?: string;
  pause?: string;
  vsPrevious?: string;
  vsBaseline?: string;
  restore?: string;
  restoring?: string;
  restored?: string;
  retryRestore?: string;
  empty?: string;
  initial?: string;
  sliderLabel?: string;
}

export interface HistoryScrubberProps<T extends DiffInput = DiffInput> {
  /** Ordered list of snapshots from oldest (index 0) to newest. */
  revisions: readonly HistoryRevision<T>[];
  /** Controlled active revision index (0-based). */
  value?: number;
  /** Initial revision index when uncontrolled (defaults to latest revision). */
  defaultValue?: number;
  /** Callback fired when active revision index changes. */
  onValueChange?: (index: number, revision: HistoryRevision<T>) => void;
  /** Comparison baseline: previous revision (default) or index 0 baseline. */
  compareMode?: HistoryCompareMode;
  /** Callback fired when the compare target toggles. */
  onCompareModeChange?: (mode: HistoryCompareMode) => void;
  /** Show the built-in diff panel beneath the timeline. */
  showDiff?: boolean;
  /** Optional custom diff renderer replacing the built-in diff card. */
  renderDiff?: (context: {
    current: HistoryRevision<T>;
    baseline: HistoryRevision<T>;
    previous: HistoryRevision<T> | null;
    index: number;
  }) => React.ReactNode;
  /** Optional restore handler for jumping back to the selected revision. */
  onRestore?: (
    revision: HistoryRevision<T>,
    index: number,
  ) => void | Promise<void>;
  /** Fires after async or sync `onRestore` completes. */
  onRestoreSuccess?: (revision: HistoryRevision<T>, index: number) => void;
  /** Fires if `onRestore` throws or rejects. */
  onRestoreError?: (error: unknown) => void;
  /** Show Play / Pause controls to step forward across snapshots. */
  showPlayback?: boolean;
  /** Milliseconds between automatic steps when playing. */
  playbackIntervalMs?: number;
  /** Custom scalar/field value formatter passed through to diff output. */
  formatValue?: (value: unknown, key?: string) => string;
  /** Optional header title and accessible region label. */
  title?: string;
  /** Controlled restore status override. */
  status?: HistoryRestoreStatus;
  /** Custom error text displayed when restore fails. */
  errorMessage?: string;
  /** Duration in ms before `"restored"` status returns to `"idle"`. */
  restoreResetDelayMs?: number;
  /** Custom visible and screen-reader labels. */
  labels?: HistoryScrubberLabels;
  className?: string;
}

function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, index));
}

function formatRevisionTimestamp(timestamp?: string | Date): string | null {
  if (!timestamp) return null;
  if (typeof timestamp === "string") return timestamp;
  return Number.isNaN(timestamp.getTime())
    ? null
    : timestamp.toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

export function useHistoryScrubberModel<T extends DiffInput>({
  revisions,
  value: controlledValue,
  defaultValue,
  onValueChange,
  compareMode: controlledCompareMode,
  onCompareModeChange,
  onRestore,
  onRestoreSuccess,
  onRestoreError,
  playbackIntervalMs = 1200,
  status: controlledStatus,
  errorMessage: customErrorMessage,
  restoreResetDelayMs = 2500,
  labels,
}: Pick<
  HistoryScrubberProps<T>,
  | "revisions"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "compareMode"
  | "onCompareModeChange"
  | "onRestore"
  | "onRestoreSuccess"
  | "onRestoreError"
  | "playbackIntervalMs"
  | "status"
  | "errorMessage"
  | "restoreResetDelayMs"
  | "labels"
>) {
  const count = revisions.length;
  const fallbackIndex =
    defaultValue !== undefined
      ? clampIndex(defaultValue, count)
      : Math.max(0, count - 1);

  const [internalIndex, setInternalIndex] = React.useState(fallbackIndex);
  const [internalCompareMode, setInternalCompareMode] =
    React.useState<HistoryCompareMode>("previous");
  const [playing, setPlaying] = React.useState(false);
  const [internalStatus, setInternalStatus] =
    React.useState<HistoryRestoreStatus>("idle");
  const [restoredForId, setRestoredForId] = React.useState<string | null>(null);
  const [internalError, setInternalError] = React.useState("");

  const mountedRef = React.useRef(true);
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const restoringRef = React.useRef(false);

  const activeIndex = clampIndex(controlledValue ?? internalIndex, count);
  const activeCompareMode = controlledCompareMode ?? internalCompareMode;
  const current = count > 0 ? revisions[activeIndex] : null;
  const baseline = count > 0 ? revisions[0] : null;
  const previous = activeIndex > 0 ? revisions[activeIndex - 1] : null;

  const statusChangedForRevision =
    internalStatus === "restored" &&
    current !== null &&
    restoredForId !== null &&
    restoredForId !== current.id;

  const status: HistoryRestoreStatus =
    controlledStatus ?? (statusChangedForRevision ? "idle" : internalStatus);

  const clearResetTimer = React.useCallback(() => {
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearResetTimer();
    };
  }, [clearResetTimer]);

  React.useEffect(() => {
    if (statusChangedForRevision) {
      clearResetTimer();
    }
  }, [clearResetTimer, statusChangedForRevision]);

  const scheduleReset = React.useCallback(() => {
    clearResetTimer();
    if (restoreResetDelayMs <= 0) return;
    resetTimerRef.current = setTimeout(() => {
      if (mountedRef.current) {
        setInternalStatus("idle");
        setRestoredForId(null);
      }
    }, restoreResetDelayMs);
  }, [clearResetTimer, restoreResetDelayMs]);

  const selectIndex = React.useCallback(
    (nextRaw: number, fromPlayback = false) => {
      if (count === 0) return;
      const next = clampIndex(nextRaw, count);
      if (!fromPlayback) {
        setPlaying(false);
      }
      if (controlledValue === undefined) {
        setInternalIndex(next);
      }
      const target = revisions[next];
      if (target) {
        onValueChange?.(next, target);
      }
    },
    [controlledValue, count, onValueChange, revisions],
  );

  React.useEffect(() => {
    if (!playing || count < 2) return;
    const interval = setInterval(() => {
      if (activeIndex >= count - 1) {
        setPlaying(false);
        return;
      }
      const next = activeIndex + 1;
      selectIndex(next, true);
      if (next >= count - 1) {
        setPlaying(false);
      }
    }, playbackIntervalMs);
    return () => clearInterval(interval);
  }, [activeIndex, count, playbackIntervalMs, playing, selectIndex]);

  function togglePlayback() {
    if (count < 2) return;
    if (playing) {
      setPlaying(false);
      return;
    }
    if (activeIndex >= count - 1) {
      selectIndex(0, true);
    }
    setPlaying(true);
  }

  function setCompareMode(next: HistoryCompareMode) {
    if (controlledCompareMode === undefined) {
      setInternalCompareMode(next);
    }
    onCompareModeChange?.(next);
  }

  async function handleRestore() {
    if (!current || restoringRef.current || status === "restoring") return;

    clearResetTimer();
    setPlaying(false);
    restoringRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("restoring");
      setRestoredForId(null);
      setInternalError("");
    }

    try {
      await onRestore?.(current, activeIndex);
      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setRestoredForId(current.id);
        setInternalStatus("restored");
        scheduleReset();
      }
      onRestoreSuccess?.(current, activeIndex);
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not restore this revision. Please retry.";
      if (controlledStatus === undefined) {
        setRestoredForId(null);
        setInternalStatus("error");
        setInternalError(message);
      }
      onRestoreError?.(error);
    } finally {
      restoringRef.current = false;
    }
  }

  const copy = {
    previous: labels?.previous ?? "Previous revision",
    next: labels?.next ?? "Next revision",
    play: labels?.play ?? "Play history",
    pause: labels?.pause ?? "Pause history",
    vsPrevious: labels?.vsPrevious ?? "vs Previous",
    vsBaseline: labels?.vsBaseline ?? "vs Initial",
    restore: labels?.restore ?? `Restore ${current?.label ?? "revision"}`,
    restoring: labels?.restoring ?? "Restoring...",
    restored: labels?.restored ?? "Restored",
    retryRestore: labels?.retryRestore ?? "Retry restore",
    empty: labels?.empty ?? "No revisions recorded",
    initial: labels?.initial ?? "Initial revision",
    sliderLabel: labels?.sliderLabel ?? "Revision timeline",
  };

  const resolvedError =
    status === "error"
      ? customErrorMessage ||
        internalError ||
        "Could not restore this revision. Please retry."
      : "";

  const announcement =
    status === "restored" && current
      ? `Restored ${current.label}.`
      : status === "error"
        ? `Restore failed. ${resolvedError}`
        : "";

  const ariaValueText = current
    ? `${current.label} (${activeIndex + 1} of ${count})${current.summary ? `: ${current.summary}` : ""}`
    : copy.empty;

  return {
    count,
    activeIndex,
    activeCompareMode,
    playing,
    status,
    current,
    baseline,
    previous,
    copy,
    resolvedError,
    announcement,
    ariaValueText,
    selectIndex,
    togglePlayback,
    setCompareMode,
    handleRestore,
  };
}

function getAuthorInitials(author?: string): string {
  if (!author) return "";
  return author
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function HistoryScrubberFrame<T extends DiffInput>({
  model,
  revisions,
  showDiff = true,
  showPlayback = false,
  renderDiff,
  formatValue,
  canRestore,
  title,
  className,
  sliderSlot,
  renderUnchangedEntries,
}: {
  model: ReturnType<typeof useHistoryScrubberModel<T>>;
  revisions: readonly HistoryRevision<T>[];
  showDiff?: boolean;
  showPlayback?: boolean;
  renderDiff?: HistoryScrubberProps<T>["renderDiff"];
  formatValue?: HistoryScrubberProps<T>["formatValue"];
  canRestore: boolean;
  title?: string;
  className?: string;
  sliderSlot: React.ReactNode;
  renderUnchangedEntries: (entries: DiffEntry[]) => React.ReactNode;
}) {
  const beforeSnapshot =
    model.activeCompareMode === "baseline"
      ? (model.baseline?.snapshot ?? null)
      : (model.previous?.snapshot ?? model.baseline?.snapshot ?? null);
  const afterSnapshot = model.current?.snapshot ?? null;

  const diffModel = useAnimatedDiffModel({
    before: beforeSnapshot,
    after: afterSnapshot,
    mode: "auto",
    animate: true,
    formatValue,
  });

  if (model.count === 0 || !model.current || !model.baseline) {
    return (
      <div
        role="region"
        aria-label={title ?? "Revision history"}
        className={cn(
          "flex min-w-0 w-full items-center gap-2 rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground",
          className,
        )}
      >
        <History className="size-4 shrink-0" aria-hidden="true" />
        <span>{model.copy.empty}</span>
      </div>
    );
  }

  const isRestoring = model.status === "restoring";
  const isError = model.status === "error";
  const isRestored = model.status === "restored";
  const formattedTime = formatRevisionTimestamp(model.current.timestamp);
  const isAtInitial = model.activeIndex === 0;

  return (
    <div
      role="region"
      aria-label={title ?? "Revision history"}
      data-index={model.activeIndex}
      data-count={model.count}
      data-status={model.status}
      className={cn(
        "min-w-0 w-full rounded-xl border bg-card text-card-foreground",
        isError && "border-destructive/60",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <History
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          {title ? (
            <span className="text-xs font-medium text-foreground">{title}</span>
          ) : null}
          <span className="rounded-md border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-foreground">
            {model.activeIndex + 1} / {model.count}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {showDiff && !renderDiff && model.count > 1 ? (
            <div
              role="group"
              aria-label="Compare target"
              className="inline-flex items-center rounded-lg border bg-muted/60 p-0.5"
            >
              {(
                [
                  { id: "previous", label: model.copy.vsPrevious },
                  { id: "baseline", label: model.copy.vsBaseline },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => model.setCompareMode(option.id)}
                  aria-pressed={model.activeCompareMode === option.id}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
                    model.activeCompareMode === option.id
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="space-y-3.5 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {model.current.author ? (
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border bg-muted/70 font-mono text-[10px] font-medium text-foreground"
              >
                {getAuthorInitials(model.current.author)}
              </span>
            ) : null}
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-foreground">
                  {model.current.label}
                </span>
                {model.current.author ? (
                  <span className="text-xs font-medium text-foreground/85">
                    {model.current.author}
                  </span>
                ) : null}
                {formattedTime ? (
                  <span className="text-[11px] text-muted-foreground">
                    {formattedTime}
                  </span>
                ) : null}
              </div>
              {model.current.summary ? (
                <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                  {model.current.summary}
                </p>
              ) : null}
            </div>
          </div>

          {canRestore ? (
            <button
              type="button"
              aria-disabled={isRestoring || undefined}
              onClick={model.handleRestore}
              className={cn(
                "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
                isError
                  ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20"
                  : isRestored
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-background text-foreground hover:bg-muted",
                isRestoring && "pointer-events-none opacity-80",
              )}
            >
              {isRestoring ? (
                <Loader2
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : isError ? (
                <AlertCircle className="size-3.5" aria-hidden="true" />
              ) : isRestored ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <RotateCcw className="size-3.5" aria-hidden="true" />
              )}
              <span>
                {isRestoring
                  ? model.copy.restoring
                  : isError
                    ? model.copy.retryRestore
                    : isRestored
                      ? model.copy.restored
                      : model.copy.restore}
              </span>
            </button>
          ) : null}
        </div>

        <div className="space-y-2 rounded-lg border bg-background/50 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={model.copy.previous}
              disabled={model.activeIndex === 0 || isRestoring}
              onClick={() => model.selectIndex(model.activeIndex - 1)}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
            </button>

            <div className="min-w-0 flex-1">{sliderSlot}</div>

            <button
              type="button"
              aria-label={model.copy.next}
              disabled={model.activeIndex >= model.count - 1 || isRestoring}
              onClick={() => model.selectIndex(model.activeIndex + 1)}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>

            {showPlayback && model.count >= 2 ? (
              <button
                type="button"
                aria-label={model.playing ? model.copy.pause : model.copy.play}
                disabled={isRestoring}
                onClick={model.togglePlayback}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border bg-card text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45"
              >
                {model.playing ? (
                  <Pause className="size-3" aria-hidden="true" />
                ) : (
                  <Play className="size-3" aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>

          {model.count > 1 ? (
            <div
              className="flex flex-wrap items-center justify-between gap-1 px-7"
              role="group"
              aria-label="Revision markers"
            >
              {revisions.map((rev, idx) => {
                const isActive = idx === model.activeIndex;
                return (
                  <button
                    key={rev.id}
                    type="button"
                    aria-label={`Jump to ${rev.label}`}
                    aria-current={isActive ? "step" : undefined}
                    disabled={isRestoring}
                    onClick={() => model.selectIndex(idx)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                      isActive
                        ? "bg-muted font-semibold text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full transition-colors",
                        isActive ? "bg-foreground" : "bg-muted-foreground/40",
                      )}
                    />
                    <span>{rev.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {isError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {model.resolvedError}
            </span>
          </div>
        ) : null}

        {renderDiff ? (
          renderDiff({
            current: model.current,
            baseline: model.baseline,
            previous: model.previous,
            index: model.activeIndex,
          })
        ) : showDiff ? (
          <div>
            {isAtInitial ? (
              <div className="rounded-lg border bg-background/50 px-3 py-2 text-xs text-muted-foreground">
                {model.copy.initial}
              </div>
            ) : (
              <AnimatedDiffScalarAndEntries
                model={diffModel}
                granularity="word"
                renderUnchanged={renderUnchangedEntries}
              />
            )}
          </div>
        ) : null}
      </div>

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
