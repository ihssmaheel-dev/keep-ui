"use client";

import * as React from "react";
import { Button as UISdkButton } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { cva } from "class-variance-authority";
import {
  AlertCircle,
  ChevronDown,
  History,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { DiffInput } from "@/lib/diff";
import {
  DraftRecoveryEmptyState,
  DraftRecoveryPreviewList,
  useDraftRecoveryModel,
  type DraftRecoveryLabels,
  type DraftRecoveryPosition,
  type DraftRecoveryProps,
  type DraftRecoveryStatus,
  type DraftStorageAdapter,
  type DraftStorageKind,
  type StoredDraft,
} from "@/lib/draft-recovery";
import { cn } from "@/lib/utils";

export type {
  DraftRecoveryLabels,
  DraftRecoveryPosition,
  DraftRecoveryProps,
  DraftRecoveryStatus,
  DraftStorageAdapter,
  DraftStorageKind,
  StoredDraft,
};

const actionButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1 rounded-[min(var(--radius-md),12px)] border border-transparent h-7 px-2.5 text-[0.8rem] font-medium whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        ghost: "hover:bg-muted hover:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export function DraftRecovery<
  T extends DiffInput = Record<string, unknown>,
>({
  storageKey,
  values,
  baseline,
  draft,
  storage = "local",
  ttlMs = 7 * 24 * 60 * 60 * 1000,
  debounceMs = 400,
  excludeKeys = [],
  showPreview = true,
  fieldLabels,
  formatValue,
  onRestore,
  onDiscard,
  onStorageError,
  position = "inline",
  status,
  errorMessage,
  hideWhenEmpty = true,
  title,
  labels,
  className,
}: DraftRecoveryProps<T>) {
  const model = useDraftRecoveryModel({
    storageKey,
    values,
    baseline,
    draft,
    storage,
    ttlMs,
    debounceMs,
    excludeKeys,
    showPreview,
    fieldLabels,
    formatValue,
    onRestore,
    onDiscard,
    onStorageError,
    status,
    errorMessage,
    labels,
  });

  if (!model.hasRecoverableDraft || !model.activeDraft) {
    if (hideWhenEmpty) return null;
    return (
      <DraftRecoveryEmptyState
        title={title}
        emptyLabel={model.copy.empty}
        className={className}
      />
    );
  }

  const isRestoring = model.status === "restoring";
  const isError = model.status === "error";
  const { ageText } = model;

  return (
    <div
      role="region"
      aria-label={title ?? "Draft recovery"}
      data-status={model.status}
      data-position={position}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-sm transition-colors duration-150 motion-reduce:transition-none",
        position === "floating" &&
          "fixed right-4 bottom-4 z-30 max-w-lg shadow-lg backdrop-blur-sm",
        isError && "border-destructive/60",
        className,
      )}
    >
      <Collapsible open={model.expanded} onOpenChange={model.setExpanded}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <History
              className="mt-0.5 size-4 shrink-0 text-amber-500"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-foreground">
                  {title ?? model.copy.heading}
                </p>
                <span className="font-mono text-[11px] text-muted-foreground">
                  Saved {ageText}
                </span>
              </div>
              {model.skippedCount > 0 ? (
                <p className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
                  <span>{model.copy.sensitiveNote}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {model.showPreview ? (
              <CollapsibleTrigger className="group inline-flex h-7 items-center gap-1 rounded-md border bg-background px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <span>
                  {model.expanded
                    ? model.copy.hidePreview
                    : model.copy.preview}
                </span>
                <ChevronDown
                  className="size-3.5 transition-transform duration-150 group-data-[open]:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </CollapsibleTrigger>
            ) : null}

            <UISdkButton
              type="button"
              disabled={isRestoring}
              onClick={model.handleDiscard}
              className={actionButtonVariants({ variant: "ghost" })}
            >
              {model.copy.discard}
            </UISdkButton>

            <UISdkButton
              type="button"
              aria-disabled={isRestoring || undefined}
              onClick={model.handleRestore}
              className={cn(
                actionButtonVariants({
                  variant: isError ? "destructive" : "default",
                }),
                isRestoring && "pointer-events-none opacity-80",
              )}
            >
              {isRestoring ? (
                <Loader2
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <RotateCcw className="size-3.5" aria-hidden="true" />
              )}
              <span>
                {isRestoring
                  ? model.copy.restoring
                  : isError
                    ? model.copy.retryRestore
                    : model.copy.restore}
              </span>
            </UISdkButton>
          </div>
        </div>

        {isError ? (
          <div
            role="alert"
            className="flex items-start gap-2 border-t border-border/70 bg-destructive/10 px-4 py-2 text-xs text-destructive"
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

        {model.showPreview ? (
          <CollapsiblePanel className="border-t border-border/70 bg-background/40">
            <DraftRecoveryPreviewList
              entries={model.previewEntries}
              fieldLabels={model.fieldLabels}
            />
          </CollapsiblePanel>
        ) : null}
      </Collapsible>

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
