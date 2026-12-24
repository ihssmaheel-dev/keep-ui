"use client";

import * as React from "react";
import { Popover } from "@base-ui/react/popover";
import { HelpCircle, Loader2, Lock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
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
    buttonVariants({ variant }),
    "transition-all duration-150 motion-reduce:transition-none",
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
          <Popover.Root
            open={model.isOpen}
            onOpenChange={(nextOpen) => model.setPopoverOpen(nextOpen)}
          >
            <Popover.Trigger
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
            </Popover.Trigger>

            {model.isBlocked ? (
              <Popover.Portal>
                <Popover.Positioner sideOffset={8} align="start" className="z-50">
                  <Popover.Popup className="w-[min(22rem,calc(100vw-2rem))] rounded-xl border bg-popover p-3.5 text-popover-foreground shadow-lg outline-none">
                    <Popover.Title className="sr-only">
                      {model.copy.checklistHeading}
                    </Popover.Title>
                    <WhyDisabledChecklist
                      blockers={model.visibleBlockers}
                      heading={model.copy.checklistHeading}
                      readyLabel={model.copy.readyLabel}
                      goToPrefix={model.copy.goToPrefix}
                      onJump={model.handleJump}
                    />
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            ) : null}
          </Popover.Root>
        ) : (
          <button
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
          </button>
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
