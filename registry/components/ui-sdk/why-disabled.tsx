"use client";

import * as React from "react";
import { Button as UISdkButton } from "@ui-sdk/react/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import { cva } from "class-variance-authority";
import { HelpCircle, Loader2, Lock } from "lucide-react";
import {
  WhyDisabledChecklist,
  WhyDisabledStatusBanner,
  useWhyDisabledModel,
  type WhyDisabledBlocker,
  type WhyDisabledLabels,
  type WhyDisabledMode,
  type WhyDisabledProps,
  type WhyDisabledStatus,
  type WhyDisabledVariant,
} from "@/lib/why-disabled";
import { cn } from "@/lib/utils";

export type {
  WhyDisabledBlocker,
  WhyDisabledLabels,
  WhyDisabledMode,
  WhyDisabledProps,
  WhyDisabledStatus,
  WhyDisabledVariant,
};

const actionButtonVariants = cva(
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent px-3 text-sm font-medium whitespace-nowrap transition-all duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export function WhyDisabled({
  label,
  blockers,
  mode = "popover",
  open,
  defaultOpen = false,
  onOpenChange,
  onAction,
  onJumpToField,
  showSatisfied = false,
  status,
  errorMessage,
  variant = "default",
  title,
  labels,
  className,
}: WhyDisabledProps) {
  const model = useWhyDisabledModel({
    label,
    blockers,
    open,
    defaultOpen,
    onOpenChange,
    onAction,
    onJumpToField,
    showSatisfied,
    status,
    errorMessage,
    title,
    labels,
  });

  const triggerClasses = cn(
    actionButtonVariants({ variant }),
    model.isBlocked &&
      "cursor-not-allowed opacity-65 hover:opacity-80 focus-visible:opacity-90",
    model.isExecuting && "pointer-events-none opacity-80",
  );

  return (
    <div
      data-blocked={model.isBlocked ? "true" : "false"}
      data-mode={mode}
      data-status={model.status}
      className={cn("min-w-0 space-y-2.5", className)}
    >
      {model.screenReaderSummary ? (
        <span id={model.descriptionId} className="sr-only">
          {model.screenReaderSummary}
        </span>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {mode === "popover" ? (
          <Popover
            open={model.isOpen}
            onOpenChange={(nextOpen) => model.setPopoverOpen(nextOpen)}
          >
            <PopoverTrigger
              type="button"
              aria-disabled={
                model.isBlocked || model.isExecuting ? "true" : undefined
              }
              aria-describedby={
                model.isBlocked ? model.descriptionId : undefined
              }
              onClick={model.handleTriggerClick}
              className={triggerClasses}
            >
              {model.isExecuting ? (
                <Loader2
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : model.isBlocked ? (
                <Lock className="size-3.5" aria-hidden="true" />
              ) : null}
              <span>{label}</span>
            </PopoverTrigger>

            {model.isBlocked ? (
              <PopoverContent
                sideOffset={8}
                align="start"
                className="z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border bg-popover p-3.5 text-popover-foreground shadow-lg outline-none"
              >
                <PopoverTitle className="sr-only">
                  {model.copy.checklistHeading}
                </PopoverTitle>
                <WhyDisabledChecklist
                  blockers={model.visibleBlockers}
                  heading={model.copy.checklistHeading}
                  readyLabel={model.copy.readyLabel}
                  goToPrefix={model.copy.goToPrefix}
                  onJump={model.handleJump}
                />
              </PopoverContent>
            ) : null}
          </Popover>
        ) : (
          <UISdkButton
            type="button"
            aria-disabled={
              model.isBlocked || model.isExecuting ? "true" : undefined
            }
            aria-describedby={model.isBlocked ? model.descriptionId : undefined}
            onClick={model.handleTriggerClick}
            className={triggerClasses}
          >
            {model.isExecuting ? (
              <Loader2
                className="size-3.5 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : model.isBlocked ? (
              <Lock className="size-3.5" aria-hidden="true" />
            ) : null}
            <span>{label}</span>
          </UISdkButton>
        )}

        {model.isBlocked ? (
          <span className="inline-flex items-center gap-1 rounded-full border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            <HelpCircle className="size-3 shrink-0" aria-hidden="true" />
            <span>{model.copy.blockedBadge}</span>
          </span>
        ) : null}
      </div>

      {mode === "inline" && (model.isBlocked || showSatisfied) ? (
        <div className="rounded-xl border bg-card/80 p-3.5">
          <WhyDisabledChecklist
            blockers={model.visibleBlockers}
            heading={model.copy.checklistHeading}
            readyLabel={model.copy.readyLabel}
            goToPrefix={model.copy.goToPrefix}
            onJump={model.handleJump}
          />
        </div>
      ) : null}

      <WhyDisabledStatusBanner error={model.resolvedError} />

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
