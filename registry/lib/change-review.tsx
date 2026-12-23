"use client";

import * as React from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import {
  computeDiffEntries,
  revertDiffPath,
  type DiffEntry,
  type DiffInput,
} from "@/lib/diff";

export type ChangeReviewStatus = "idle" | "saving" | "saved" | "error";
export type ChangeReviewPosition = "sticky" | "inline";

export interface ChangeReviewBarLabels {
  reviewChanges?: string;
  hideChanges?: string;
  save?: string;
  saving?: string;
  saved?: string;
  retry?: string;
  discard?: string;
  revertField?: string;
  noChanges?: string;
}

export interface ChangeReviewBarProps<
  T extends DiffInput = Record<string, unknown>,
> {
  /** Committed / baseline snapshot. */
  before: T;
  /** Current draft snapshot containing unsaved edits. */
  after: T;
  /** Optional friendly field labels keyed by flattened path (e.g. "billing.terms"). */
  fieldLabels?: Record<string, string>;
  /** Custom formatter applied to old and new field values. */
  formatValue?: (value: unknown, key?: string) => string;
  /** Reverts a single field path, returning the path, baseline value, and computed next draft. */
  onRevertField?: (key: string, beforeValue: unknown, nextAfter: T) => void;
  /** Reverts all changes back to `before`. */
  onDiscard?: (before: T) => void;
  /** Commits pending changes. Failures remain visible and preserve unsaved edits. */
  onSave?: (after: T, changedEntries: DiffEntry[]) => void | Promise<void>;
  /** Callback fired after `onSave` resolves. */
  onSaveSuccess?: (after: T) => void;
  /** Callback fired when `onSave` rejects. */
  onSaveError?: (error: unknown) => void;
  /** Bar layout placement: floating sticky bottom dock (default) or inline flow block. */
  position?: ChangeReviewPosition;
  /** Controlled expanded state for the field review drawer. */
  expanded?: boolean;
  /** Initial expanded state when uncontrolled. */
  defaultExpanded?: boolean;
  /** Callback fired when the field review drawer opens or closes. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Controlled status override for external state machines or demos. */
  status?: ChangeReviewStatus;
  /** Custom error message shown when saving fails. */
  errorMessage?: string;
  /** Hide the bar completely when no unsaved changes exist and status is idle. */
  hideWhenClean?: boolean;
  /** Duration in ms before `"saved"` resets to `"idle"` (0 disables auto-reset). */
  saveResetDelayMs?: number;
  /** Optional title rendered next to the change summary. */
  title?: string;
  /** Custom UI labels and accessible strings. */
  labels?: ChangeReviewBarLabels;
  className?: string;
}

export function useChangeReviewModel<T extends DiffInput>({
  before,
  after,
  fieldLabels,
  formatValue,
  onRevertField,
  onDiscard,
  onSave,
  onSaveSuccess,
  onSaveError,
  expanded: controlledExpanded,
  defaultExpanded = false,
  onExpandedChange,
  status: controlledStatus,
  errorMessage: customErrorMessage,
  saveResetDelayMs = 2500,
  labels,
}: Pick<
  ChangeReviewBarProps<T>,
  | "before"
  | "after"
  | "fieldLabels"
  | "formatValue"
  | "onRevertField"
  | "onDiscard"
  | "onSave"
  | "onSaveSuccess"
  | "onSaveError"
  | "expanded"
  | "defaultExpanded"
  | "onExpandedChange"
  | "status"
  | "errorMessage"
  | "saveResetDelayMs"
  | "labels"
>) {
  const [internalExpanded, setInternalExpanded] =
    React.useState(defaultExpanded);
  const [internalStatus, setInternalStatus] =
    React.useState<ChangeReviewStatus>("idle");
  const [savedSnapshot, setSavedSnapshot] = React.useState<{
    before: T;
    after: T;
  } | null>(null);
  const [internalError, setInternalError] = React.useState<string>("");

  const mountedRef = React.useRef(true);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = React.useRef(false);

  const clearResetTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearResetTimer();
    };
  }, [clearResetTimer]);

  const scheduleReset = React.useCallback(() => {
    clearResetTimer();
    if (saveResetDelayMs <= 0) return;
    timerRef.current = setTimeout(() => {
      if (mountedRef.current) {
        setInternalStatus("idle");
        setSavedSnapshot(null);
      }
    }, saveResetDelayMs);
  }, [clearResetTimer, saveResetDelayMs]);

  const { entries } = React.useMemo(
    () => computeDiffEntries(before, after, formatValue),
    [after, before, formatValue],
  );
  const changedEntries = React.useMemo(
    () => entries.filter((entry) => entry.kind !== "unchanged"),
    [entries],
  );

  const editedAfterSave =
    internalStatus === "saved" &&
    changedEntries.length > 0 &&
    savedSnapshot !== null &&
    (!Object.is(savedSnapshot.before, before) ||
      !Object.is(savedSnapshot.after, after));

  const status: ChangeReviewStatus =
    controlledStatus ?? (editedAfterSave ? "idle" : internalStatus);
  const isExpanded =
    changedEntries.length > 0 && (controlledExpanded ?? internalExpanded);

  React.useEffect(() => {
    if (editedAfterSave) {
      clearResetTimer();
    }
  }, [clearResetTimer, editedAfterSave]);

  function setExpanded(next: boolean) {
    if (controlledExpanded === undefined) {
      setInternalExpanded(next);
    }
    onExpandedChange?.(next);
  }

  function handleRevertField(entry: DiffEntry) {
    if (status === "saving") return;
    const nextAfter = revertDiffPath(before, after, entry.key);
    onRevertField?.(entry.key, entry.beforeValue, nextAfter);
  }

  function handleDiscard() {
    if (status === "saving") return;
    clearResetTimer();
    if (controlledStatus === undefined) {
      setInternalStatus("idle");
      setSavedSnapshot(null);
      setInternalError("");
    }
    setExpanded(false);
    onDiscard?.(before);
  }

  async function handleSave() {
    if (savingRef.current || status === "saving") return;
    if (changedEntries.length === 0 && status !== "error") return;

    clearResetTimer();
    savingRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("saving");
      setSavedSnapshot(null);
      setInternalError("");
    }

    try {
      await onSave?.(after, changedEntries);
      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setSavedSnapshot({ before, after });
        setInternalStatus("saved");
        scheduleReset();
      }
      setExpanded(false);
      onSaveSuccess?.(after);
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not save changes. Your edits are preserved.";
      if (controlledStatus === undefined) {
        setSavedSnapshot(null);
        setInternalStatus("error");
        setInternalError(message);
      }
      onSaveError?.(error);
    } finally {
      savingRef.current = false;
    }
  }

  const copy = {
    reviewChanges: labels?.reviewChanges ?? "Review",
    hideChanges: labels?.hideChanges ?? "Hide",
    save: labels?.save ?? "Save changes",
    saving: labels?.saving ?? "Saving...",
    saved: labels?.saved ?? "Saved",
    retry: labels?.retry ?? "Retry save",
    discard: labels?.discard ?? "Discard",
    revertField: labels?.revertField ?? "Revert",
    noChanges: labels?.noChanges ?? "No unsaved changes",
  };

  const changeCountText =
    changedEntries.length === 0
      ? copy.noChanges
      : changedEntries.length === 1
        ? "1 change"
        : `${changedEntries.length} changes`;

  const resolvedError =
    status === "error"
      ? customErrorMessage ||
        internalError ||
        "Could not save changes. Your edits are preserved."
      : "";

  const announcement =
    status === "saved"
      ? "Changes saved."
      : status === "error"
        ? `Save failed. ${resolvedError}`
        : "";

  return {
    changedEntries,
    fieldLabels,
    isExpanded,
    status,
    copy,
    changeCountText,
    resolvedError,
    announcement,
    setExpanded,
    handleRevertField,
    handleDiscard,
    handleSave,
  };
}

export function ChangeReviewFieldList({
  changedEntries,
  fieldLabels,
  revertLabel,
  disabled,
  onRevertField,
}: {
  changedEntries: DiffEntry[];
  fieldLabels?: Record<string, string>;
  revertLabel: string;
  disabled: boolean;
  onRevertField: (entry: DiffEntry) => void;
}) {
  if (changedEntries.length === 0) {
    return null;
  }

  return (
    <ul className="max-h-60 divide-y divide-border/70 overflow-y-auto">
      {changedEntries.map((entry) => {
        const friendly = fieldLabels?.[entry.key];
        const displayName = friendly ?? entry.key;
        const showTechnicalPath =
          Boolean(friendly) &&
          friendly?.toLowerCase() !== entry.key.toLowerCase();

        return (
          <li
            key={entry.key}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs transition-colors hover:bg-muted/25"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={
                    entry.kind === "added"
                      ? "size-1.5 rounded-full bg-emerald-500"
                      : entry.kind === "removed"
                        ? "size-1.5 rounded-full bg-rose-500"
                        : "size-1.5 rounded-full bg-amber-500"
                  }
                />
                <span className="font-medium text-foreground [overflow-wrap:anywhere]">
                  {displayName}
                </span>
                {showTechnicalPath ? (
                  <span className="font-mono text-[11px] text-muted-foreground break-all">
                    {entry.key}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pl-3.5 font-mono text-[11px]">
                {entry.kind !== "added" ? (
                  <del className="rounded-sm bg-rose-500/10 px-1.5 py-0.5 text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                    <span className="sr-only">Removed: </span>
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
                    <span className="sr-only">Added: </span>
                    {entry.afterText}
                  </ins>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onRevertField(entry)}
              aria-label={`${revertLabel} ${displayName}`}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              <span>{revertLabel}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
