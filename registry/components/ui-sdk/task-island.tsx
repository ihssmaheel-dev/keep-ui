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
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
} from "lucide-react";
import {
  TaskIslandEmptyCard,
  TaskIslandRow,
  clampProgress,
  useTaskIslandModel,
  type TaskIslandItem,
  type TaskIslandLabels,
  type TaskIslandPosition,
  type TaskIslandProps,
  type TaskIslandStatus,
} from "@/lib/task-island";
import { cn } from "@/lib/utils";

export type {
  TaskIslandItem,
  TaskIslandLabels,
  TaskIslandPosition,
  TaskIslandProps,
  TaskIslandStatus,
};

export function TaskIsland<T = unknown>({
  tasks,
  position = "floating",
  expanded,
  defaultExpanded = true,
  onExpandedChange,
  maxVisible = 4,
  onCancel,
  onRetry,
  onDismiss,
  onClearCompleted,
  hideWhenEmpty = true,
  title,
  labels,
  className,
}: TaskIslandProps<T>) {
  const model = useTaskIslandModel({
    tasks,
    expanded,
    defaultExpanded,
    onExpandedChange,
    maxVisible,
    onCancel,
    onRetry,
    onDismiss,
    onClearCompleted,
    labels,
  });

  if (tasks.length === 0) {
    if (hideWhenEmpty) return null;
    return (
      <TaskIslandEmptyCard
        title={title}
        emptyLabel={model.copy.empty}
        position={position}
        className={className}
      />
    );
  }

  return (
    <div
      role="region"
      aria-label={title ?? "Background tasks"}
      data-position={position}
      data-expanded={model.isExpanded ? "true" : "false"}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-lg backdrop-blur-sm transition-colors duration-150 motion-reduce:transition-none",
        position === "floating" &&
          "fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] sm:max-w-md",
        className,
      )}
    >
      <Collapsible open={model.isExpanded} onOpenChange={model.setExpanded}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {model.runningCount > 0 ? (
              <Loader2
                className="size-3.5 shrink-0 animate-spin text-foreground motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : model.failedCount > 0 ? (
              <AlertCircle
                className="size-3.5 shrink-0 text-destructive"
                aria-hidden="true"
              />
            ) : (
              <CheckCircle2
                className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {title ?? model.summaryText}
              </p>
              {title ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {model.summaryText}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {model.doneCount > 0 && onClearCompleted ? (
              <button
                type="button"
                onClick={model.handleClearCompleted}
                className="inline-flex h-6 items-center rounded-md px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {model.copy.clearDone}
              </button>
            ) : null}

            <CollapsibleTrigger
              aria-label={
                model.isExpanded ? model.copy.collapse : model.copy.expand
              }
              className="group inline-flex size-6 items-center justify-center rounded-md border bg-background text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ChevronDown
                className="size-3.5 transition-transform duration-150 group-data-[open]:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </CollapsibleTrigger>
          </div>
        </div>

        {model.activeCount > 0 && model.aggregateProgress !== null ? (
          <div className="px-4 pb-2.5">
            <Progress
              value={model.aggregateProgress}
              max={100}
              aria-label="Overall task progress"
            >
              <ProgressTrack className="h-1 w-full overflow-hidden rounded-full bg-border">
                <ProgressIndicator
                  style={{ width: `${model.aggregateProgress}%` }}
                  className="h-full rounded-full bg-foreground/75 transition-[width] duration-150 motion-reduce:transition-none"
                />
              </ProgressTrack>
            </Progress>
          </div>
        ) : null}

        <CollapsiblePanel className="divide-y divide-border/70 border-t border-border/70">
          {model.visibleTasks.map((task) => {
            const pct = clampProgress(task.progress);
            return (
              <TaskIslandRow
                key={task.id}
                task={task}
                busyState={model.busyById[task.id]}
                localError={model.localErrorById[task.id]}
                copy={model.copy}
                canCancel={Boolean(onCancel)}
                canRetry={Boolean(onRetry)}
                canDismiss={Boolean(onDismiss)}
                onCancel={model.handleCancel}
                onRetry={model.handleRetry}
                onDismiss={model.handleDismiss}
                progressSlot={
                  <Progress
                    value={pct}
                    max={100}
                    aria-label={`${task.title} progress`}
                  >
                    <ProgressTrack className="h-1 w-full overflow-hidden rounded-full bg-border">
                      <ProgressIndicator
                        style={
                          pct !== null ? { width: `${pct}%` } : { width: "40%" }
                        }
                        className={cn(
                          "h-full rounded-full bg-foreground/65 transition-[width] duration-150 motion-reduce:transition-none",
                          pct === null && "animate-pulse motion-reduce:animate-none",
                        )}
                      />
                    </ProgressTrack>
                  </Progress>
                }
              />
            );
          })}

          {model.overflowCount > 0 ? (
            <div className="px-4 py-2">
              <button
                type="button"
                onClick={() => model.setShowOverflow((prev) => !prev)}
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {model.showOverflow
                  ? "Show fewer tasks"
                  : `+${model.overflowCount} more ${model.overflowCount === 1 ? "task" : "tasks"}`}
              </button>
            </div>
          ) : null}
        </CollapsiblePanel>
      </Collapsible>

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
