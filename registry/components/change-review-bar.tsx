"use client";

import * as React from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DiffInput } from "@/lib/diff";
import {
  ChangeReviewFieldList,
  useChangeReviewModel,
  type ChangeReviewBarLabels,
  type ChangeReviewBarProps,
  type ChangeReviewPosition,
  type ChangeReviewStatus,
} from "@/lib/change-review";

export type {
  ChangeReviewBarLabels,
  ChangeReviewBarProps,
  ChangeReviewPosition,
  ChangeReviewStatus,
};

export function ChangeReviewBar<
  T extends DiffInput = Record<string, unknown>,
>({
  before,
  after,
  fieldLabels,
  formatValue,
  onRevertField,
  onDiscard,
  onSave,
  onSaveSuccess,
  onSaveError,
  position = "sticky",
  expanded,
  defaultExpanded = false,
  onExpandedChange,
  status,
  errorMessage,
  hideWhenClean = false,
  saveResetDelayMs = 2500,
  title,
  labels,
  className,
}: ChangeReviewBarProps<T>) {
  const model = useChangeReviewModel({
    before,
    after,
    fieldLabels,
    formatValue,
    onRevertField,
    onDiscard,
    onSave,
    onSaveSuccess,
    onSaveError,
    expanded,
    defaultExpanded,
    onExpandedChange,
    status,
    errorMessage,
    saveResetDelayMs,
    labels,
  });

  const isClean = model.changedEntries.length === 0;
  if (hideWhenClean && isClean && model.status === "idle") {
    return null;
  }

  const isSaving = model.status === "saving";
  const isError = model.status === "error";
  const isSaved = model.status === "saved";
  const hasActions = !isClean || isError || isSaving;

  const saveLabel = isSaving
    ? model.copy.saving
    : isError
      ? model.copy.retry
      : isSaved
        ? model.copy.saved
        : model.copy.save;

  return (
    <div
      role="region"
      aria-label={title ?? "Pending changes"}
      data-status={model.status}
      data-position={position}
      onKeyDown={(event) => {
        if (event.key === "Escape" && model.isExpanded) {
          event.stopPropagation();
          model.setExpanded(false);
        }
      }}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-md backdrop-blur-sm transition-colors duration-200 motion-reduce:transition-none",
        position === "sticky" && "sticky bottom-4 z-20",
        isError && "border-destructive/60",
        className,
      )}
    >
      <Collapsible.Root
        open={!isClean && model.isExpanded}
        onOpenChange={model.setExpanded}
      >
        {!isClean ? (
          <Collapsible.Panel className="border-b border-border/70 bg-background/40">
            <ChangeReviewFieldList
              changedEntries={model.changedEntries}
              fieldLabels={model.fieldLabels}
              revertLabel={model.copy.revertField}
              disabled={isSaving}
              onRevertField={model.handleRevertField}
            />
          </Collapsible.Panel>
        ) : null}

        {isError ? (
          <div
            role="alert"
            className="flex items-start gap-2 border-b bg-destructive/10 px-4 py-2 text-xs text-destructive"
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

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                isError
                  ? "bg-destructive"
                  : isSaved
                    ? "bg-emerald-500"
                    : !isClean
                      ? "bg-amber-500"
                      : "bg-muted-foreground/35",
              )}
            />
            {title ? (
              <span className="text-xs font-medium text-foreground">
                {title}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              {isSaved ? (
                <Check
                  className="size-3.5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : null}
              <span>{isSaved ? model.copy.saved : model.changeCountText}</span>
            </span>
            {!isClean ? (
              <Collapsible.Trigger className="group inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none">
                <span>
                  {model.isExpanded
                    ? model.copy.hideChanges
                    : model.copy.reviewChanges}
                </span>
                <ChevronDown
                  className="size-3.5 transition-transform duration-150 group-data-[panel-open]:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Collapsible.Trigger>
            ) : null}
          </div>

          {hasActions ? (
            <div className="flex flex-wrap items-center gap-2">
              {!isClean ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSaving}
                  onClick={model.handleDiscard}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>{model.copy.discard}</span>
                </Button>
              ) : null}
              <Button
                type="button"
                variant={isError ? "destructive" : "default"}
                size="sm"
                aria-disabled={isSaving || undefined}
                onClick={model.handleSave}
                className={cn(isSaving && "pointer-events-none opacity-80")}
              >
                {isSaving ? (
                  <Loader2
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : isError ? (
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                ) : isSaved ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : null}
                <span>{saveLabel}</span>
              </Button>
            </div>
          ) : null}
        </div>
      </Collapsible.Root>

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
