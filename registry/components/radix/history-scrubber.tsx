"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, Slider } from "radix-ui";
import type { DiffInput } from "@/lib/diff";
import { UnchangedRowsList } from "@/lib/diff-view";
import {
  HistoryScrubberFrame,
  useHistoryScrubberModel,
  type HistoryCompareMode,
  type HistoryRestoreStatus,
  type HistoryRevision,
  type HistoryScrubberLabels,
  type HistoryScrubberProps,
} from "@/lib/history-scrubber";

export type {
  HistoryCompareMode,
  HistoryRestoreStatus,
  HistoryRevision,
  HistoryScrubberLabels,
  HistoryScrubberProps,
};

export function HistoryScrubber<T extends DiffInput = DiffInput>({
  revisions,
  value,
  defaultValue,
  onValueChange,
  compareMode,
  onCompareModeChange,
  showDiff = true,
  renderDiff,
  onRestore,
  onRestoreSuccess,
  onRestoreError,
  showPlayback = false,
  playbackIntervalMs = 1200,
  formatValue,
  title,
  status,
  errorMessage,
  restoreResetDelayMs = 2500,
  labels,
  className,
}: HistoryScrubberProps<T>) {
  const model = useHistoryScrubberModel({
    revisions,
    value,
    defaultValue,
    onValueChange,
    compareMode,
    onCompareModeChange,
    onRestore,
    onRestoreSuccess,
    onRestoreError,
    playbackIntervalMs,
    status,
    errorMessage,
    restoreResetDelayMs,
    labels,
  });

  const maxIndex = Math.max(1, model.count - 1);
  const canScrub = model.count > 1 && model.status !== "restoring";

  return (
    <HistoryScrubberFrame
      model={model}
      revisions={revisions}
      showDiff={showDiff}
      showPlayback={showPlayback}
      renderDiff={renderDiff}
      formatValue={formatValue}
      canRestore={Boolean(onRestore)}
      title={title}
      className={className}
      sliderSlot={
        <Slider.Root
          min={0}
          max={maxIndex}
          step={1}
          value={[model.activeIndex]}
          disabled={!canScrub}
          onValueChange={([idx]) => {
            if (typeof idx === "number") {
              model.selectIndex(idx);
            }
          }}
          className="relative flex w-full touch-none items-center py-2 select-none"
        >
          <Slider.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-border">
            <Slider.Range className="absolute h-full bg-foreground/65" />
          </Slider.Track>
          <Slider.Thumb
            aria-label={model.copy.sliderLabel}
            aria-valuetext={model.ariaValueText}
            className="block size-3.5 rounded-full border-2 border-foreground bg-background shadow-sm transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
          />
        </Slider.Root>
      }
      renderUnchangedEntries={(unchangedEntries) => (
        <Collapsible.Root>
          <Collapsible.Trigger className="group inline-flex items-center gap-1.5 rounded-md border bg-background px-2.5 py-1 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none">
            <ChevronDown
              className="size-3.5 transition-transform duration-150 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
            <span>{unchangedEntries.length} unchanged</span>
          </Collapsible.Trigger>
          <Collapsible.Content>
            <UnchangedRowsList entries={unchangedEntries} />
          </Collapsible.Content>
        </Collapsible.Root>
      )}
    />
  );
}
