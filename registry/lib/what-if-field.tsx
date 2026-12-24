"use client";

import * as React from "react";
import { AlertCircle, ArrowRight, FlaskConical, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type WhatIfImpactFormat = "number" | "currency" | "percent";
export type WhatIfImpactPolarity = "positive" | "negative" | "neutral";
export type WhatIfFieldStatus = "idle" | "applying" | "applied" | "error";

export interface WhatIfImpactRow {
  id: string;
  label: string;
  before: number;
  after: number;
  format?: WhatIfImpactFormat;
  currency?: string;
  polarity?: WhatIfImpactPolarity;
  formatter?: (value: number) => string;
}

export interface WhatIfPreset {
  label: string;
  value: number;
}

export interface WhatIfFieldLabels {
  previewBadge?: string;
  unchangedBadge?: string;
  currentPrefix?: string;
  breakdown?: string;
  reset?: string;
  apply?: string;
  applying?: string;
  retryApply?: string;
  applied?: string;
}

export interface WhatIfFieldProps {
  /** Field title and accessible input label. */
  label: string;
  /** Helper line explaining what is being modeled. */
  description?: string;
  /** Real committed value stored in parent state (never mutated while previewing). */
  committedValue: number;
  /** Optional controlled speculative value. */
  previewValue?: number;
  /** Initial uncontrolled speculative value (defaults to committedValue). */
  defaultPreviewValue?: number;
  /** Fires whenever speculative preview value changes. */
  onPreviewChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Display unit next to the numeric field (e.g. `"seats"`, `"%"`). */
  unit?: string;
  /** Optional quick-select preset scenarios. */
  presets?: readonly WhatIfPreset[];
  /** Static impact rows or pure selector deriving downstream deltas. */
  impacts:
    | readonly WhatIfImpactRow[]
    | ((
        previewValue: number,
        committedValue: number,
      ) => readonly WhatIfImpactRow[]);
  /** Explicit commit handler invoked only when user clicks Apply change. */
  onApply: (nextValue: number) => void | Promise<void>;
  /** Fires when user resets speculative preview back to committedValue. */
  onReset?: () => void;
  /** Show interactive range slider when both min and max are provided (defaults true). */
  showSlider?: boolean;
  /** Controlled status override. */
  status?: WhatIfFieldStatus;
  /** Custom error message shown when status is `"error"`. */
  errorMessage?: string;
  labels?: WhatIfFieldLabels;
  className?: string;
}

const currencyFormatters = new Map<string, Intl.NumberFormat>();
const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

function getCurrencyFormatter(currency: string): Intl.NumberFormat {
  let fmt = currencyFormatters.get(currency);
  if (!fmt) {
    fmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(currency, fmt);
  }
  return fmt;
}

export function formatWhatIfValue(
  value: number,
  format: WhatIfImpactFormat = "number",
  currency = "USD",
  customFormatter?: (v: number) => string,
): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (customFormatter) return customFormatter(safe);
  if (format === "currency") return getCurrencyFormatter(currency).format(safe);
  if (format === "percent") return `${numberFormatter.format(safe)}%`;
  return numberFormatter.format(safe);
}

export function formatWhatIfDelta(
  before: number,
  after: number,
  format: WhatIfImpactFormat = "number",
  currency = "USD",
  customFormatter?: (v: number) => string,
): string {
  const delta = (Number.isFinite(after) ? after : 0) - (Number.isFinite(before) ? before : 0);
  if (Math.abs(delta) < 1e-9) return "0";
  const sign = delta > 0 ? "+" : "-";
  const absFormatted = formatWhatIfValue(
    Math.abs(delta),
    format,
    currency,
    customFormatter,
  );
  return `${sign}${absFormatted}`;
}

export function clampWhatIfValue(
  value: number,
  min?: number,
  max?: number,
): number {
  let next = Number.isFinite(value) ? value : (min ?? 0);
  if (min !== undefined) next = Math.max(min, next);
  if (max !== undefined) next = Math.min(max, next);
  return next;
}

export function useWhatIfFieldModel({
  label,
  committedValue,
  previewValue: controlledPreview,
  defaultPreviewValue,
  onPreviewChange,
  min,
  max,
  step = 1,
  unit,
  impacts,
  onApply,
  onReset,
  showSlider = true,
  status: controlledStatus,
  errorMessage: customErrorMessage,
  labels,
}: Pick<
  WhatIfFieldProps,
  | "label"
  | "committedValue"
  | "previewValue"
  | "defaultPreviewValue"
  | "onPreviewChange"
  | "min"
  | "max"
  | "step"
  | "unit"
  | "impacts"
  | "onApply"
  | "onReset"
  | "showSlider"
  | "status"
  | "errorMessage"
  | "labels"
>) {
  const initialPreview = defaultPreviewValue ?? committedValue;
  const [uncontrolledPreview, setUncontrolledPreview] =
    React.useState<number>(initialPreview);
  const [inputText, setInputText] = React.useState<string>(() =>
    String(controlledPreview ?? initialPreview),
  );
  const [internalStatus, setInternalStatus] =
    React.useState<WhatIfFieldStatus>("idle");
  const [internalError, setInternalError] = React.useState("");
  const [breakdownOpen, setBreakdownOpen] = React.useState(true);
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const applyingRef = React.useRef(false);
  const callbacksRef = React.useRef({ onPreviewChange, onApply, onReset });

  React.useEffect(() => {
    callbacksRef.current = { onPreviewChange, onApply, onReset };
  }, [onPreviewChange, onApply, onReset]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const inputId = React.useId();

  const resolvedPreview =
    controlledPreview !== undefined ? controlledPreview : uncontrolledPreview;

  // Keep input text synced when controlled previewValue changes externally
  const [lastControlled, setLastControlled] = React.useState(controlledPreview);
  if (controlledPreview !== lastControlled) {
    setLastControlled(controlledPreview);
    if (controlledPreview !== undefined) {
      setInputText(String(controlledPreview));
    }
  }

  const safePreview = Number.isFinite(resolvedPreview)
    ? resolvedPreview
    : committedValue;
  const isModified = Math.abs(safePreview - committedValue) > 1e-9;

  const resolvedImpacts = React.useMemo(() => {
    const raw =
      typeof impacts === "function"
        ? impacts(safePreview, committedValue)
        : impacts;
    return raw;
  }, [committedValue, impacts, safePreview]);

  const status = controlledStatus ?? internalStatus;
  const isApplying = status === "applying";
  const isError = status === "error";

  const canRenderSlider =
    showSlider && min !== undefined && max !== undefined && max > min;

  const copy = {
    previewBadge: labels?.previewBadge ?? "What-if preview",
    unchangedBadge: labels?.unchangedBadge ?? "No change",
    currentPrefix: labels?.currentPrefix ?? "Current",
    breakdown: labels?.breakdown ?? "Projected impact",
    reset: labels?.reset ?? "Reset",
    apply: labels?.apply ?? "Apply change",
    applying: labels?.applying ?? "Applying...",
    retryApply: labels?.retryApply ?? "Retry apply",
    applied: labels?.applied ?? "Applied",
  };

  function setPreviewNumeric(nextValue: number, syncText = true) {
    const clamped = clampWhatIfValue(nextValue, min, max);
    if (controlledPreview === undefined) {
      setUncontrolledPreview(clamped);
    }
    if (syncText) {
      setInputText(String(clamped));
    }
    if (controlledStatus === undefined && internalStatus !== "idle") {
      setInternalStatus("idle");
      setInternalError("");
    }
    callbacksRef.current.onPreviewChange?.(clamped);
  }

  function handleInputChange(raw: string) {
    setInputText(raw);
    if (raw.trim() === "" || raw === "-" || raw === ".") {
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      setPreviewNumeric(parsed, false);
    }
  }

  function handleInputBlur() {
    const parsed = Number(inputText);
    const fallback = Number.isFinite(parsed) ? parsed : committedValue;
    const clamped = clampWhatIfValue(fallback, min, max);
    setInputText(String(clamped));
    if (clamped !== safePreview) {
      setPreviewNumeric(clamped, true);
    }
  }

  function handleReset() {
    if (isApplying) return;
    if (controlledPreview === undefined) {
      setUncontrolledPreview(committedValue);
    }
    setInputText(String(committedValue));
    if (controlledStatus === undefined) {
      setInternalStatus("idle");
      setInternalError("");
    }
    callbacksRef.current.onPreviewChange?.(committedValue);
    callbacksRef.current.onReset?.();
    setAnnouncement(`${label} reset to ${committedValue}${unit ? ` ${unit}` : ""}.`);
  }

  async function handleApply() {
    if (!isModified || applyingRef.current || status === "applying") return;
    applyingRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("applying");
      setInternalError("");
    }

    try {
      await callbacksRef.current.onApply(safePreview);
      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setInternalStatus("applied");
      }
      setAnnouncement(
        `Applied ${label}: ${safePreview}${unit ? ` ${unit}` : ""}.`,
      );
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not apply change. Your preview values were kept.";
      if (controlledStatus === undefined) {
        setInternalStatus("error");
        setInternalError(message);
      }
      setAnnouncement(`Apply failed. ${message}`);
    } finally {
      applyingRef.current = false;
    }
  }

  const resolvedError = isError
    ? customErrorMessage ||
      internalError ||
      "Could not apply change. Your preview values were kept."
    : "";

  return {
    inputId,
    inputText,
    safePreview,
    committedValue,
    isModified,
    resolvedImpacts,
    status,
    isApplying,
    isError,
    resolvedError,
    breakdownOpen,
    setBreakdownOpen,
    canRenderSlider,
    min: min ?? 0,
    max: max ?? 100,
    step,
    unit,
    announcement,
    copy,
    setPreviewNumeric,
    handleInputChange,
    handleInputBlur,
    handleReset,
    handleApply,
  };
}

export function WhatIfHeader({
  label,
  description,
  committedLabel,
  isModified,
  previewBadge,
  unchangedBadge,
}: {
  label: string;
  description?: string;
  committedLabel: string;
  isModified: boolean;
  previewBadge: string;
  unchangedBadge: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 px-4 py-3">
      <div className="min-w-0 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-foreground">{label}</span>
          {isModified ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              <FlaskConical className="size-3 shrink-0" aria-hidden="true" />
              <span>{previewBadge}</span>
            </span>
          ) : (
            <span className="rounded-full border bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground">
              {unchangedBadge}
            </span>
          )}
        </div>
        {description ? (
          <p className="text-[11px] text-muted-foreground">{description}</p>
        ) : null}
      </div>

      <span className="font-mono text-[11px] text-muted-foreground">
        {committedLabel}
      </span>
    </div>
  );
}

export function WhatIfImpactList({
  rows,
}: {
  rows: readonly WhatIfImpactRow[];
}) {
  return (
    <ul className="divide-y divide-border/70 border-t border-border/70 bg-background/40">
      {rows.map((row) => {
        const format = row.format ?? "number";
        const currency = row.currency ?? "USD";
        const beforeText = formatWhatIfValue(
          row.before,
          format,
          currency,
          row.formatter,
        );
        const afterText = formatWhatIfValue(
          row.after,
          format,
          currency,
          row.formatter,
        );
        const delta = row.after - row.before;
        const deltaText = formatWhatIfDelta(
          row.before,
          row.after,
          format,
          currency,
          row.formatter,
        );
        const hasDelta = Math.abs(delta) >= 1e-9;

        const isPositiveTone =
          (row.polarity === "positive" && delta > 0) ||
          (row.polarity === "negative" && delta < 0);
        const isNegativeTone =
          (row.polarity === "positive" && delta < 0) ||
          (row.polarity === "negative" && delta > 0);

        return (
          <li
            key={row.id}
            className="flex flex-col gap-1 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <span className="font-medium text-foreground [overflow-wrap:anywhere]">
              {row.label}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
              {hasDelta ? (
                <>
                  <span className="text-muted-foreground line-through">
                    {beforeText}
                  </span>
                  <ArrowRight
                    className="size-3 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-foreground">
                    {afterText}
                  </span>
                  <span
                    className={cn(
                      "rounded-sm px-1.5 py-0.5 text-[10px] font-medium",
                      isPositiveTone &&
                        "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                      isNegativeTone &&
                        "bg-rose-500/12 text-rose-700 dark:text-rose-300",
                      !isPositiveTone &&
                        !isNegativeTone &&
                        "bg-muted text-foreground",
                    )}
                  >
                    {deltaText}
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">{afterText}</span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function WhatIfFooterError({
  error,
}: {
  error: string;
}) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 border-t border-border/70 bg-destructive/10 px-4 py-2 text-xs text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
    </div>
  );
}

export function WhatIfPresetBar({
  presets,
  activeValue,
  onSelect,
}: {
  presets?: readonly WhatIfPreset[];
  activeValue: number;
  onSelect: (val: number) => void;
}) {
  if (!presets || presets.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {presets.map((preset) => {
        const active = Math.abs(preset.value - activeValue) < 1e-9;
        return (
          <button
            key={preset.label}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(preset.value)}
            className={cn(
              "inline-flex h-6 items-center rounded-md border px-2 text-[11px] font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
              active
                ? "border-foreground/40 bg-accent text-foreground"
                : "bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}

export function WhatIfResetAction({
  disabled,
  label,
  onReset,
}: {
  disabled: boolean;
  label: string;
  onReset: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onReset}
      className="inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45 motion-reduce:transition-none"
    >
      <RotateCcw className="size-3" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
