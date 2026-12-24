"use client";

import * as React from "react";
import { Button as UISdkButton } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { cva } from "class-variance-authority";
import { Check, ChevronDown } from "lucide-react";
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

const actionButtonVariants = cva(
  "inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-[min(var(--radius-md),12px)] border border-transparent px-2.5 text-[0.8rem] font-medium whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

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
          <Checkbox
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
            <CheckboxIndicator className="flex items-center justify-center">
              <Check className="size-3 stroke-[2.5]" aria-hidden="true" />
            </CheckboxIndicator>
          </Checkbox>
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
        <Collapsible className="border-t border-border/70">
          <CollapsibleTrigger className="group flex w-full items-center justify-between px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span>
              +{model.overflowCandidates.length} more{" "}
              {model.overflowCandidates.length === 1 ? "row" : "rows"}
            </span>
            <ChevronDown
              className="size-3.5 transition-transform duration-150 group-data-[open]:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </CollapsibleTrigger>
          <CollapsiblePanel className="divide-y divide-border/70 border-t border-border/70">
            {model.overflowCandidates.map(renderCandidateRow)}
          </CollapsiblePanel>
        </Collapsible>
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
          <UISdkButton
            type="button"
            disabled={disabled}
            onClick={onClick}
            className={actionButtonVariants({ variant })}
          >
            {children}
          </UISdkButton>
        )}
      />

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
