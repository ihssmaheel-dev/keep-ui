"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, ToggleGroup } from "radix-ui";
import { cn } from "@/lib/utils";
import type {
  AnimatedDiffLabels,
  AnimatedDiffProps,
  DiffGranularity,
  DiffInput,
  DiffViewMode,
  ResolvedDiffViewMode,
} from "@/lib/diff";
import {
  AnimatedDiffScalarAndEntries,
  UnchangedRowsList,
  useAnimatedDiffModel,
} from "@/lib/diff-view";

export type {
  AnimatedDiffLabels,
  AnimatedDiffProps,
  DiffGranularity,
  DiffInput,
  DiffViewMode,
  ResolvedDiffViewMode,
};

const MODES: { id: ResolvedDiffViewMode; label: string }[] = [
  { id: "inline", label: "Inline" },
  { id: "unified", label: "Unified" },
  { id: "split", label: "Split" },
];

export function AnimatedDiff({
  before,
  after,
  mode = "auto",
  defaultMode,
  showModeToggle = false,
  granularity = "word",
  animate = true,
  showUnchanged = false,
  labels,
  formatValue,
  onModeChange,
  title,
  className,
}: AnimatedDiffProps) {
  const model = useAnimatedDiffModel({
    before,
    after,
    mode,
    defaultMode,
    animate,
    showUnchanged,
    labels,
    formatValue,
    onModeChange,
  });

  return (
    <div
      role="region"
      aria-label={title ?? "Changes"}
      data-animating={model.animating ? "true" : "false"}
      data-mode={model.activeMode}
      className={cn(
        "min-w-0 max-w-full rounded-xl border bg-card text-card-foreground transition-colors duration-200 motion-reduce:transition-none",
        model.animating && "border-foreground/30",
        className,
      )}
    >
      {title || showModeToggle ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
          {title ? (
            <span className="text-xs font-medium text-foreground">{title}</span>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground">
              {model.changedEntries.length > 0
                ? `${model.changedEntries.length} changed`
                : model.hasNoChanges
                  ? model.noChangesLabel
                  : "1 changed"}
            </span>
          )}
          {showModeToggle ? (
            <ToggleGroup.Root
              type="single"
              value={model.activeMode}
              onValueChange={(next) =>
                model.selectMode((next || undefined) as ResolvedDiffViewMode | undefined)
              }
              aria-label="Diff view mode"
              className="inline-flex items-center rounded-lg border bg-muted/60 p-0.5"
            >
              {MODES.map((item) => (
                <ToggleGroup.Item
                  key={item.id}
                  value={item.id}
                  aria-label={item.label}
                  className={cn(
                    "rounded-md px-2 py-1 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                    model.activeMode === item.id
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>
          ) : null}
        </div>
      ) : null}

      <div className="p-3.5">
        <AnimatedDiffScalarAndEntries
          model={model}
          granularity={granularity}
          renderUnchanged={(unchangedEntries) => (
            <Collapsible.Root
              open={model.unchangedOpen}
              onOpenChange={model.setUnchangedOpen}
            >
              <Collapsible.Trigger className="group inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none">
                <ChevronDown
                  className="size-3.5 transition-transform duration-150 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
                <span>
                  {unchangedEntries.length} {model.unchangedLabel}
                </span>
              </Collapsible.Trigger>
              <Collapsible.Content className="transition-opacity duration-150 motion-reduce:transition-none">
                <UnchangedRowsList entries={unchangedEntries} />
              </Collapsible.Content>
            </Collapsible.Root>
          )}
        />
      </div>
    </div>
  );
}
