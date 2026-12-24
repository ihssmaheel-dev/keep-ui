"use client";

import * as React from "react";
import { Button as UISdkButton } from "@ui-sdk/react/button";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { cva } from "class-variance-authority";
import { ChevronDown, Loader2 } from "lucide-react";
import {
  WhatIfFooterError,
  WhatIfHeader,
  WhatIfImpactList,
  WhatIfPresetBar,
  WhatIfResetAction,
  useWhatIfFieldModel,
  type WhatIfFieldLabels,
  type WhatIfFieldProps,
  type WhatIfFieldStatus,
  type WhatIfImpactFormat,
  type WhatIfImpactPolarity,
  type WhatIfImpactRow,
  type WhatIfPreset,
} from "@/lib/what-if-field";
import { cn } from "@/lib/utils";

export type {
  WhatIfFieldLabels,
  WhatIfFieldProps,
  WhatIfFieldStatus,
  WhatIfImpactFormat,
  WhatIfImpactPolarity,
  WhatIfImpactRow,
  WhatIfPreset,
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

export function WhatIfField({
  label,
  description,
  committedValue,
  previewValue,
  defaultPreviewValue,
  onPreviewChange,
  min,
  max,
  step = 1,
  unit,
  presets,
  impacts,
  onApply,
  onReset,
  showSlider = true,
  status,
  errorMessage,
  labels,
  className,
}: WhatIfFieldProps) {
  const model = useWhatIfFieldModel({
    label,
    committedValue,
    previewValue,
    defaultPreviewValue,
    onPreviewChange,
    min,
    max,
    step,
    unit,
    impacts,
    onApply,
    onReset,
    showSlider,
    status,
    errorMessage,
    labels,
  });

  const committedLabel = `${model.copy.currentPrefix}: ${model.committedValue}${unit ? ` ${unit}` : ""}`;

  return (
    <div
      role="region"
      aria-label={label}
      data-previewing={model.isModified ? "true" : "false"}
      data-status={model.status}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-sm transition-colors duration-150 motion-reduce:transition-none",
        model.isModified && "border-amber-500/40",
        model.isError && "border-destructive/60",
        className,
      )}
    >
      <WhatIfHeader
        label={label}
        description={description}
        committedLabel={committedLabel}
        isModified={model.isModified}
        previewBadge={model.copy.previewBadge}
        unchangedBadge={model.copy.unchangedBadge}
      />

      <div className="space-y-3 px-4 py-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <label htmlFor={model.inputId} className="sr-only">
              {label}
            </label>
            <input
              id={model.inputId}
              type="number"
              min={min}
              max={max}
              step={step}
              value={model.inputText}
              onChange={(event) => model.handleInputChange(event.target.value)}
              onBlur={model.handleInputBlur}
              className="h-8 w-28 rounded-md border border-input bg-background px-2.5 font-mono text-xs tabular-nums text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
            {unit ? (
              <span className="text-xs text-muted-foreground">{unit}</span>
            ) : null}
          </div>

          {model.canRenderSlider ? (
            <div className="min-w-[140px] flex-1">
              <Slider
                min={model.min}
                max={model.max}
                step={model.step}
                value={model.safePreview}
                onValueChange={(nextValue) => {
                  const val = Array.isArray(nextValue)
                    ? nextValue[0]
                    : nextValue;
                  if (typeof val === "number") {
                    model.setPreviewNumeric(val, true);
                  }
                }}
              >
                <SliderControl className="flex w-full touch-none items-center py-2 select-none">
                  <SliderTrack className="relative h-1.5 w-full grow rounded-full bg-border">
                    <SliderIndicator className="h-full rounded-full bg-foreground/70 transition-[width] duration-150 motion-reduce:transition-none" />
                    <SliderThumb
                      aria-label={`${label} slider`}
                      className="block size-3.5 rounded-full border-2 border-foreground bg-background shadow-sm transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                    />
                  </SliderTrack>
                </SliderControl>
              </Slider>
            </div>
          ) : null}
        </div>

        <WhatIfPresetBar
          presets={presets}
          activeValue={model.safePreview}
          onSelect={(val) => model.setPreviewNumeric(val, true)}
        />
      </div>

      <Collapsible
        open={model.breakdownOpen}
        onOpenChange={model.setBreakdownOpen}
        className="border-t border-border/70"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
          <CollapsibleTrigger className="group inline-flex items-center gap-1.5 rounded-md py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span>{model.copy.breakdown}</span>
            <ChevronDown
              className="size-3.5 transition-transform duration-150 group-data-[open]:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </CollapsibleTrigger>

          <div className="flex items-center gap-1.5">
            <WhatIfResetAction
              disabled={!model.isModified || model.isApplying}
              label={model.copy.reset}
              onReset={model.handleReset}
            />
            <UISdkButton
              type="button"
              disabled={!model.isModified}
              aria-disabled={model.isApplying || undefined}
              onClick={model.handleApply}
              className={cn(
                actionButtonVariants({
                  variant: model.isError ? "destructive" : "default",
                }),
                model.isApplying && "pointer-events-none opacity-80",
              )}
            >
              {model.isApplying ? (
                <Loader2
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              <span>
                {model.isApplying
                  ? model.copy.applying
                  : model.isError
                    ? model.copy.retryApply
                    : model.copy.apply}
              </span>
            </UISdkButton>
          </div>
        </div>

        <CollapsiblePanel>
          <WhatIfImpactList rows={model.resolvedImpacts} />
        </CollapsiblePanel>
      </Collapsible>

      <WhatIfFooterError error={model.resolvedError} />

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
