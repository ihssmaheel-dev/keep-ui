"use client";

import * as React from "react";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import { ChevronDown, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  UndoDockHeader,
  UndoDockItemRow,
  useUndoDockModel,
  type UndoDockAction,
  type UndoDockLabels,
  type UndoDockPosition,
  type UndoDockProps,
} from "@/lib/undo-dock";

export type {
  UndoDockAction,
  UndoDockLabels,
  UndoDockPosition,
  UndoDockProps,
};

export function UndoDock<T = unknown>({
  items,
  durationMs = 5000,
  position = "floating",
  pauseOnHover = true,
  pauseOnFocus = true,
  warnOnUnload = true,
  unloadWarning = "Pending actions cancel if you close this tab.",
  allowCommitNow = true,
  maxVisible = 3,
  onCommit,
  onUndo,
  onCommitSuccess,
  onCommitError,
  hideWhenEmpty = true,
  title,
  labels,
  className,
}: UndoDockProps<T>) {
  const model = useUndoDockModel({
    items,
    durationMs,
    pauseOnHover,
    pauseOnFocus,
    warnOnUnload,
    unloadWarning,
    onCommit,
    onUndo,
    onCommitSuccess,
    onCommitError,
    labels,
  });

  if (items.length === 0) {
    if (hideWhenEmpty) return null;
    return (
      <div
        role="region"
        aria-label={title ?? "Pending undo actions"}
        data-position={position}
        className={cn(
          "min-w-0 w-full rounded-xl border bg-card/95 px-4 py-3 text-xs text-muted-foreground",
          className,
        )}
      >
        {model.copy.empty}
      </div>
    );
  }

  const visibleLimit = Math.max(1, maxVisible);
  const visibleItems = model.resolvedItems.slice(0, visibleLimit);
  const overflowItems = model.resolvedItems.slice(visibleLimit);

  function renderProgress(entry: (typeof model.resolvedItems)[number]) {
    return (
      <Progress
        value={entry.progressPercent}
        max={100}
        aria-label={`${entry.action.title} countdown`}
      >
        <ProgressTrack className="h-1 w-full overflow-hidden rounded-full bg-border">
          <ProgressIndicator
            style={{ width: `${entry.progressPercent}%` }}
            className="h-full rounded-full bg-foreground/65 transition-[width] duration-100 ease-linear motion-reduce:transition-none"
          />
        </ProgressTrack>
      </Progress>
    );
  }

  return (
    <div
      role="region"
      aria-label={title ?? "Pending undo actions"}
      data-position={position}
      data-paused={model.isPaused ? "true" : "false"}
      onMouseEnter={model.onMouseEnter}
      onMouseLeave={model.onMouseLeave}
      onFocusCapture={model.onFocusCapture}
      onBlurCapture={model.onBlurCapture}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-lg backdrop-blur-sm transition-colors duration-150 motion-reduce:transition-none",
        position === "floating" && "fixed right-4 bottom-4 z-40 max-w-md",
        className,
      )}
    >
      <UndoDockHeader
        title={title}
        count={items.length}
        isPaused={model.isPaused}
        pausedLabel={model.copy.paused}
      />

      <div className="divide-y divide-border/70">
        {visibleItems.map((entry) => (
          <UndoDockItemRow
            key={entry.action.id}
            entry={entry}
            allowCommitNow={allowCommitNow}
            copy={model.copy}
            onUndo={model.handleUndo}
            onCommit={model.commitItem}
            progressSlot={renderProgress(entry)}
          />
        ))}
      </div>

      {overflowItems.length > 0 ? (
        <Collapsible className="border-t border-border/70">
          <CollapsibleTrigger className="group flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span>+{overflowItems.length} more pending</span>
            <ChevronDown
              className="size-3.5 transition-transform duration-150 group-data-[open]:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </CollapsibleTrigger>
          <CollapsiblePanel className="divide-y divide-border/70 border-t border-border/70">
            {overflowItems.map((entry) => (
              <UndoDockItemRow
                key={entry.action.id}
                entry={entry}
                allowCommitNow={allowCommitNow}
                copy={model.copy}
                onUndo={model.handleUndo}
                onCommit={model.commitItem}
                progressSlot={renderProgress(entry)}
              />
            ))}
          </CollapsiblePanel>
        </Collapsible>
      ) : null}

      {model.hasActivePending && model.unloadWarning ? (
        <div className="flex items-center gap-1.5 border-t border-border/70 bg-muted/20 px-3.5 py-1.5 text-[11px] text-muted-foreground">
          <Info className="size-3 shrink-0" aria-hidden="true" />
          <span>{model.unloadWarning}</span>
        </div>
      ) : null}

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
