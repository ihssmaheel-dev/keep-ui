"use client";

import * as React from "react";
import { Checkbox } from "@base-ui/react/checkbox";
import { Collapsible } from "@base-ui/react/collapsible";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatScalar, scalarEqual } from "@/lib/diff";
import {
  RepeatMyEditCandidateRow,
  RepeatMyEditErrorBanner,
  RepeatMyEditFooter,
  RepeatMyEditHeader,
  useRepeatMyEditModel,
  type RepeatEditApplyResult,
  type RepeatEditCandidate,
  type RepeatMyEditLabels,
  type RepeatMyEditMode,
  type RepeatMyEditProps,
  type RepeatMyEditSourceEdit,
  type RepeatMyEditStatus,
} from "@/lib/repeat-my-edit";
import { cn } from "@/lib/utils";

export type {
  RepeatEditApplyResult,
  RepeatEditCandidate,
  RepeatMyEditLabels,
  RepeatMyEditMode,
  RepeatMyEditProps,
  RepeatMyEditSourceEdit,
  RepeatMyEditStatus,
};

export function RepeatMyEdit<T = unknown>({
  sourceEdit,
  candidates,
  selectedIds,
  defaultSelectedIds,
  onSelectedIdsChange,
  onApply,
  onRetryFailed,
  onDiscard,
  formatValue = formatScalar,
  mode = "inline",
  maxVisible = 5,
  status,
  title,
  hideWhenEmpty = true,
  labels,
  className,
}: RepeatMyEditProps<T>) {
  const model = useRepeatMyEditModel({
    sourceEdit,
    candidates,
    selectedIds,
    defaultSelectedIds,
    onSelectedIdsChange,
    onApply,
    onRetryFailed,
    onDiscard,
    formatValue,
    maxVisible,
    status,
    labels,
  });

  if (candidates.length === 0) {
    if (hideWhenEmpty) return null;
    return (
      <div
        role="region"
        aria-label={title ?? "Repeat edit"}
        className={cn(
          "min-w-0 w-full rounded-xl border bg-card/95 px-4 py-3 text-xs text-muted-foreground",
          className,
        )}
      >
        {model.copy.empty}
      </div>
    );
  }

  function renderCandidateRow(candidate: RepeatEditCandidate<T>) {
    const isSucceeded = model.succeededIds.has(candidate.id);
    const failedError = model.failedById[candidate.id];
    const alreadyMatches = scalarEqual(
      candidate.currentValue,
      sourceEdit.after,
    );
    const checked = model.activeSelectedIds.has(candidate.id);

    return (
      <RepeatMyEditCandidateRow
        key={candidate.id}
        candidate={candidate}
        afterValue={sourceEdit.after}
        isSelected={checked}
        isSucceeded={isSucceeded}
        failedError={failedError}
        formatValue={model.formatValue}
        updatedBadge={model.copy.updatedBadge}
        unchangedBadge={model.copy.unchangedBadge}
        checkboxSlot={
          <Checkbox.Root
            aria-label={candidate.label}
            checked={checked}
            disabled={model.isApplying || isSucceeded || alreadyMatches}
            onCheckedChange={(next) =>
              model.toggleCandidate(candidate.id, Boolean(next))
            }
            className={cn(
              "flex size-4 items-center justify-center rounded-[4px] border border-input bg-background text-primary-foreground transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
              checked && "border-primary bg-primary",
            )}
          >
            <Checkbox.Indicator className="flex items-center justify-center">
              <Check className="size-3 stroke-[2.5]" aria-hidden="true" />
            </Checkbox.Indicator>
          </Checkbox.Root>
        }
      />
    );
  }

  return (
    <div
      role="region"
      aria-label={title ?? "Repeat edit across matching rows"}
      data-mode={mode}
      data-status={model.status}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-sm transition-colors duration-150 motion-reduce:transition-none",
        mode === "floating" &&
          "fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] shadow-lg backdrop-blur-sm sm:max-w-lg",
        model.failedTargets.length > 0 && "border-destructive/50",
        className,
      )}
    >
      <RepeatMyEditHeader
        title={title}
        sourceEdit={sourceEdit}
        formatValue={model.formatValue}
      />

      <div className="divide-y divide-border/70">
        {model.visibleCandidates.map(renderCandidateRow)}
      </div>

      {model.overflowCandidates.length > 0 ? (
        <Collapsible.Root className="border-t border-border/70">
          <Collapsible.Trigger className="group flex w-full items-center justify-between px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span>
              +{model.overflowCandidates.length} more{" "}
              {model.overflowCandidates.length === 1 ? "row" : "rows"}
            </span>
            <ChevronDown
              className="size-3.5 transition-transform duration-150 group-data-[panel-open]:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Collapsible.Trigger>
          <Collapsible.Panel className="divide-y divide-border/70 border-t border-border/70">
            {model.overflowCandidates.map(renderCandidateRow)}
          </Collapsible.Panel>
        </Collapsible.Root>
      ) : null}

      <RepeatMyEditErrorBanner
        errors={model.uniqueFailedErrors}
        failedCount={model.failedTargets.length}
      />

      <RepeatMyEditFooter
        eligibleCount={model.eligibleCount}
        allEligibleSelected={model.allEligibleSelected}
        selectAllLabel={model.copy.selectAll}
        deselectAllLabel={model.copy.deselectAll}
        onToggleSelectAll={model.toggleSelectAll}
        onDiscard={onDiscard ? model.handleDiscard : undefined}
        discardLabel={model.copy.discard}
        failedCount={model.failedTargets.length}
        retryPrefix={model.copy.retryPrefix}
        onRetryFailed={model.handleRetryFailed}
        selectedCount={model.pendingSelectedTargets.length}
        applyPrefix={model.copy.applyPrefix}
        applyingLabel={model.copy.applying}
        isApplying={model.isApplying}
        onApply={model.handleApply}
        applyButtonSlot={({ variant, disabled, onClick, children }) => (
          <Button
            type="button"
            size="sm"
            variant={variant}
            disabled={disabled}
            onClick={onClick}
          >
            {children}
          </Button>
        )}
      />

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
