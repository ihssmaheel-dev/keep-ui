"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  CopyCheck,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { formatScalar, scalarEqual } from "@/lib/diff";
import { cn } from "@/lib/utils";

export interface RepeatMyEditSourceEdit {
  field: string;
  fieldLabel?: string;
  sourceRowId?: string;
  sourceRowLabel?: string;
  before: unknown;
  after: unknown;
}

export interface RepeatEditCandidate<T = unknown> {
  id: string;
  label: string;
  description?: string;
  currentValue: unknown;
  matchedBy?: string;
  recommended?: boolean;
  payload?: T;
}

export interface RepeatEditApplyResult {
  succeededIds?: readonly string[];
  failed?: readonly { id: string; error: string }[];
}

export type RepeatMyEditMode = "inline" | "floating";
export type RepeatMyEditStatus =
  | "idle"
  | "applying"
  | "partial"
  | "applied"
  | "error";

export interface RepeatMyEditLabels {
  applyPrefix?: string;
  applying?: string;
  retryPrefix?: string;
  discard?: string;
  selectAll?: string;
  deselectAll?: string;
  updatedBadge?: string;
  unchangedBadge?: string;
  empty?: string;
}

export interface RepeatMyEditProps<T = unknown> {
  /** The single edit just performed that can be propagated to matching rows. */
  sourceEdit: RepeatMyEditSourceEdit;
  /** Matching target rows eligible to receive the same edit. */
  candidates: readonly RepeatEditCandidate<T>[];
  /** Controlled selected candidate IDs. */
  selectedIds?: readonly string[];
  /** Initial uncontrolled selected candidate IDs (defaults to candidates where recommended !== false). */
  defaultSelectedIds?: readonly string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  /** Fires when user confirms propagating the edit to selected candidates. */
  onApply: (
    targets: readonly RepeatEditCandidate<T>[],
    edit: RepeatMyEditSourceEdit,
  ) => Promise<RepeatEditApplyResult | void> | RepeatEditApplyResult | void;
  /** Optional custom handler for retrying only failed rows (falls back to onApply). */
  onRetryFailed?: (
    failedTargets: readonly RepeatEditCandidate<T>[],
    edit: RepeatMyEditSourceEdit,
  ) => Promise<RepeatEditApplyResult | void> | RepeatEditApplyResult | void;
  /** Optional discard callback. */
  onDiscard?: () => void;
  /** Custom value formatter for before/after pills. */
  formatValue?: (value: unknown) => string;
  /** Layout placement: inline panel or floating bottom-right dock. */
  mode?: RepeatMyEditMode;
  /** Maximum visible rows before collapsing remaining rows behind an overflow drawer. */
  maxVisible?: number;
  /** Controlled status override. */
  status?: RepeatMyEditStatus;
  /** Optional custom header title. */
  title?: string;
  /** Hide component completely when candidates is empty (defaults to true). */
  hideWhenEmpty?: boolean;
  labels?: RepeatMyEditLabels;
  className?: string;
}

function resolveDefaultSelected<T>(
  candidates: readonly RepeatEditCandidate<T>[],
  afterValue: unknown,
): string[] {
  return candidates
    .filter(
      (c) => c.recommended !== false && !scalarEqual(c.currentValue, afterValue),
    )
    .map((c) => c.id);
}

export function useRepeatMyEditModel<T = unknown>({
  sourceEdit,
  candidates,
  selectedIds: controlledSelectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  onApply,
  onRetryFailed,
  onDiscard,
  formatValue = formatScalar,
  maxVisible = 5,
  status: controlledStatus,
  labels,
}: Pick<
  RepeatMyEditProps<T>,
  | "sourceEdit"
  | "candidates"
  | "selectedIds"
  | "defaultSelectedIds"
  | "onSelectedIdsChange"
  | "onApply"
  | "onRetryFailed"
  | "onDiscard"
  | "formatValue"
  | "maxVisible"
  | "status"
  | "labels"
>) {
  const [uncontrolledIds, setUncontrolledIds] = React.useState<string[]>(() =>
    defaultSelectedIds
      ? [...defaultSelectedIds]
      : resolveDefaultSelected(candidates, sourceEdit.after),
  );
  const [succeededIds, setSucceededIds] = React.useState<Set<string>>(
    () => new Set(),
  );
  const [failedById, setFailedById] = React.useState<Record<string, string>>(
    {},
  );
  const [internalStatus, setInternalStatus] =
    React.useState<RepeatMyEditStatus>("idle");
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const inFlightRef = React.useRef(false);
  const callbacksRef = React.useRef({
    onApply,
    onRetryFailed,
    onDiscard,
    onSelectedIdsChange,
  });

  React.useEffect(() => {
    callbacksRef.current = {
      onApply,
      onRetryFailed,
      onDiscard,
      onSelectedIdsChange,
    };
  }, [onApply, onDiscard, onRetryFailed, onSelectedIdsChange]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const candidateSignature = `${sourceEdit.field}:${formatValue(sourceEdit.after)}:${candidates.map((c) => c.id).join(",")}`;
  const [prevSig, setPrevSig] = React.useState(candidateSignature);
  if (prevSig !== candidateSignature) {
    setPrevSig(candidateSignature);
    setSucceededIds(new Set());
    setFailedById({});
    setInternalStatus("idle");
    if (controlledSelectedIds === undefined) {
      setUncontrolledIds(
        defaultSelectedIds
          ? [...defaultSelectedIds]
          : resolveDefaultSelected(candidates, sourceEdit.after),
      );
    }
  }

  const activeSelectedIds = React.useMemo(
    () => new Set(controlledSelectedIds ?? uncontrolledIds),
    [controlledSelectedIds, uncontrolledIds],
  );

  function updateSelected(nextSet: Set<string>) {
    const ordered = candidates
      .filter((c) => nextSet.has(c.id))
      .map((c) => c.id);
    if (controlledSelectedIds === undefined) {
      setUncontrolledIds(ordered);
    }
    callbacksRef.current.onSelectedIdsChange?.(ordered);
  }

  function toggleCandidate(id: string, nextChecked: boolean) {
    const next = new Set(activeSelectedIds);
    if (nextChecked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    updateSelected(next);
  }

  const eligibleCandidates = candidates.filter(
    (c) => !succeededIds.has(c.id) && !scalarEqual(c.currentValue, sourceEdit.after),
  );
  const allEligibleSelected =
    eligibleCandidates.length > 0 &&
    eligibleCandidates.every((c) => activeSelectedIds.has(c.id));

  function toggleSelectAll() {
    if (allEligibleSelected) {
      updateSelected(new Set());
    } else {
      updateSelected(new Set(eligibleCandidates.map((c) => c.id)));
    }
  }

  const pendingSelectedTargets = candidates.filter(
    (c) => activeSelectedIds.has(c.id) && !succeededIds.has(c.id),
  );
  const failedTargets = candidates.filter(
    (c) => Object.prototype.hasOwnProperty.call(failedById, c.id),
  );

  const status = controlledStatus ?? internalStatus;
  const isApplying = status === "applying";

  async function runBatch(
    targets: readonly RepeatEditCandidate<T>[],
    isRetry: boolean,
  ) {
    if (targets.length === 0 || inFlightRef.current || status === "applying") {
      return;
    }
    inFlightRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("applying");
    }

    try {
      const handler =
        isRetry && callbacksRef.current.onRetryFailed
          ? callbacksRef.current.onRetryFailed
          : callbacksRef.current.onApply;
      const result = await handler(targets, sourceEdit);
      if (!mountedRef.current) return;

      const nextSucceeded = new Set(succeededIds);
      const nextFailed: Record<string, string> = isRetry ? {} : { ...failedById };

      if (result && (result.succeededIds || result.failed)) {
        for (const okId of result.succeededIds ?? []) {
          nextSucceeded.add(okId);
          delete nextFailed[okId];
        }
        for (const fail of result.failed ?? []) {
          nextSucceeded.delete(fail.id);
          nextFailed[fail.id] = fail.error || "Update failed.";
        }
      } else {
        for (const target of targets) {
          nextSucceeded.add(target.id);
          delete nextFailed[target.id];
        }
      }

      setSucceededIds(nextSucceeded);
      setFailedById(nextFailed);

      const failCount = Object.keys(nextFailed).length;
      if (controlledStatus === undefined) {
        if (failCount === 0) {
          setInternalStatus("applied");
        } else if (nextSucceeded.size > 0) {
          setInternalStatus("partial");
        } else {
          setInternalStatus("error");
        }
      }

      setAnnouncement(
        failCount === 0
          ? `Applied edit to ${targets.length} ${targets.length === 1 ? "row" : "rows"}.`
          : `${failCount} ${failCount === 1 ? "row" : "rows"} failed to update.`,
      );
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Batch edit failed. Retry selected rows.";
      const nextFailed: Record<string, string> = { ...failedById };
      for (const target of targets) {
        nextFailed[target.id] = message;
      }
      setFailedById(nextFailed);
      if (controlledStatus === undefined) {
        setInternalStatus(succeededIds.size > 0 ? "partial" : "error");
      }
      setAnnouncement(`Batch update failed. ${message}`);
    } finally {
      inFlightRef.current = false;
    }
  }

  function handleApply() {
    return runBatch(pendingSelectedTargets, false);
  }

  function handleRetryFailed() {
    return runBatch(failedTargets, true);
  }

  function handleDiscard() {
    setSucceededIds(new Set());
    setFailedById({});
    if (controlledStatus === undefined) {
      setInternalStatus("idle");
    }
    callbacksRef.current.onDiscard?.();
    setAnnouncement("Dismissed repeat edit suggestions.");
  }

  const limit = Math.max(1, maxVisible);
  const visibleCandidates = candidates.slice(0, limit);
  const overflowCandidates = candidates.slice(limit);

  const copy = {
    applyPrefix: labels?.applyPrefix ?? "Apply to",
    applying: labels?.applying ?? "Applying...",
    retryPrefix: labels?.retryPrefix ?? "Retry",
    discard: labels?.discard ?? "Dismiss",
    selectAll: labels?.selectAll ?? "Select all",
    deselectAll: labels?.deselectAll ?? "Clear selection",
    updatedBadge: labels?.updatedBadge ?? "Updated",
    unchangedBadge: labels?.unchangedBadge ?? "Already matches",
    empty: labels?.empty ?? "No similar rows matched this edit.",
  };

  const uniqueFailedErrors = Array.from(new Set(Object.values(failedById)));

  return {
    visibleCandidates,
    overflowCandidates,
    activeSelectedIds,
    succeededIds,
    failedById,
    uniqueFailedErrors,
    pendingSelectedTargets,
    failedTargets,
    allEligibleSelected,
    eligibleCount: eligibleCandidates.length,
    status,
    isApplying,
    announcement,
    copy,
    formatValue,
    toggleCandidate,
    toggleSelectAll,
    handleApply,
    handleRetryFailed,
    handleDiscard,
  };
}

export function RepeatMyEditHeader({
  title,
  sourceEdit,
  formatValue,
}: {
  title?: string;
  sourceEdit: RepeatMyEditSourceEdit;
  formatValue: (v: unknown) => string;
}) {
  const fieldName = sourceEdit.fieldLabel ?? sourceEdit.field;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <CopyCheck
          className="size-4 shrink-0 text-foreground"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-foreground">
            {title ?? `Repeat edit to matching rows (${fieldName})`}
          </p>
          {sourceEdit.sourceRowLabel ? (
            <p className="truncate text-[11px] text-muted-foreground">
              From {sourceEdit.sourceRowLabel}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
        <del className="rounded-sm bg-rose-500/10 px-1.5 py-0.5 text-rose-700 line-through decoration-rose-500/50 dark:text-rose-300">
          {formatValue(sourceEdit.before)}
        </del>
        <ArrowRight
          className="size-3 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <ins className="rounded-sm bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 no-underline dark:text-emerald-300">
          {formatValue(sourceEdit.after)}
        </ins>
      </div>
    </div>
  );
}

export function RepeatMyEditCandidateRow<T = unknown>({
  candidate,
  afterValue,
  isSelected,
  isSucceeded,
  failedError,
  formatValue,
  updatedBadge,
  unchangedBadge,
  checkboxSlot,
}: {
  candidate: RepeatEditCandidate<T>;
  afterValue: unknown;
  isSelected: boolean;
  isSucceeded: boolean;
  failedError?: string;
  formatValue: (v: unknown) => string;
  updatedBadge: string;
  unchangedBadge: string;
  checkboxSlot: React.ReactNode;
}) {
  const alreadyMatches = scalarEqual(candidate.currentValue, afterValue);

  return (
    <div
      data-row-status={
        isSucceeded
          ? "updated"
          : failedError
            ? "failed"
            : isSelected
              ? "selected"
              : "idle"
      }
      className={cn(
        "flex flex-col gap-1.5 px-4 py-2.5 text-xs transition-colors duration-150 motion-reduce:transition-none sm:flex-row sm:items-center sm:justify-between sm:gap-3",
        failedError && "bg-destructive/5",
        isSucceeded && "bg-emerald-500/5",
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <div className="pt-0.5">{checkboxSlot}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-foreground [overflow-wrap:anywhere]">
              {candidate.label}
            </span>
            {candidate.matchedBy ? (
              <span className="rounded-sm border bg-muted/60 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {candidate.matchedBy}
              </span>
            ) : null}
          </div>
          {candidate.description ? (
            <p className="text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
              {candidate.description}
            </p>
          ) : null}
          {failedError ? (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-destructive">
              <AlertCircle className="size-3 shrink-0" aria-hidden="true" />
              <span className="[overflow-wrap:anywhere]">{failedError}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-6 font-mono text-[11px] sm:pl-0">
        {isSucceeded ? (
          <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/12 px-1.5 py-0.5 font-sans text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
            <span>{updatedBadge}</span>
          </span>
        ) : alreadyMatches ? (
          <span className="font-sans text-[11px] text-muted-foreground">
            {unchangedBadge}
          </span>
        ) : (
          <>
            <span className="text-muted-foreground line-through">
              {formatValue(candidate.currentValue)}
            </span>
            <ArrowRight
              className="size-3 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span className="font-medium text-foreground">
              {formatValue(afterValue)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function RepeatMyEditErrorBanner({
  errors,
  failedCount,
}: {
  errors: readonly string[];
  failedCount: number;
}) {
  if (errors.length === 0 || failedCount === 0) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 border-t border-border/70 bg-destructive/10 px-4 py-2 text-xs text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {failedCount} {failedCount === 1 ? "row" : "rows"} failed:{" "}
        {errors.join(" · ")}
      </span>
    </div>
  );
}

export function RepeatMyEditFooter({
  eligibleCount,
  allEligibleSelected,
  selectAllLabel,
  deselectAllLabel,
  onToggleSelectAll,
  onDiscard,
  discardLabel,
  failedCount,
  retryPrefix,
  onRetryFailed,
  selectedCount,
  applyPrefix,
  applyingLabel,
  isApplying,
  onApply,
  applyButtonSlot,
}: {
  eligibleCount: number;
  allEligibleSelected: boolean;
  selectAllLabel: string;
  deselectAllLabel: string;
  onToggleSelectAll: () => void;
  onDiscard?: () => void;
  discardLabel: string;
  failedCount: number;
  retryPrefix: string;
  onRetryFailed: () => void;
  selectedCount: number;
  applyPrefix: string;
  applyingLabel: string;
  isApplying: boolean;
  onApply: () => void;
  applyButtonSlot: (props: {
    variant: "default" | "destructive";
    disabled: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {eligibleCount > 0 ? (
          <button
            type="button"
            disabled={isApplying}
            onClick={onToggleSelectAll}
            className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
          >
            {allEligibleSelected ? deselectAllLabel : selectAllLabel}
          </button>
        ) : null}

        {onDiscard ? (
          <button
            type="button"
            disabled={isApplying}
            onClick={onDiscard}
            className="text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
          >
            {discardLabel}
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {failedCount > 0
          ? applyButtonSlot({
              variant: "destructive",
              disabled: isApplying,
              onClick: onRetryFailed,
              children: (
                <>
                  {isApplying ? (
                    <Loader2
                      className="size-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isApplying
                      ? applyingLabel
                      : `${retryPrefix} ${failedCount} failed`}
                  </span>
                </>
              ),
            })
          : null}

        {failedCount === 0 || selectedCount > failedCount
          ? applyButtonSlot({
              variant: "default",
              disabled: isApplying || selectedCount === 0,
              onClick: onApply,
              children: (
                <>
                  {isApplying ? (
                    <Loader2
                      className="size-3.5 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <Check className="size-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {isApplying
                      ? applyingLabel
                      : `${applyPrefix} ${selectedCount} ${selectedCount === 1 ? "row" : "rows"}`}
                  </span>
                </>
              ),
            })
          : null}
      </div>
    </div>
  );
}
