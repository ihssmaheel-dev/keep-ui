"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardPaste,
  HelpCircle,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type PasteFieldKind =
  | "text"
  | "email"
  | "phone"
  | "date"
  | "url"
  | "number"
  | "textarea";

export interface PasteTargetField {
  name: string;
  label: string;
  kind?: PasteFieldKind;
  aliases?: readonly string[];
  currentValue?: string;
}

export type PasteMatchConfidence = "exact" | "pattern" | "ambiguous";

export interface PasteParsedMatch {
  id: string;
  targetField: string | null;
  value: string;
  confidence: PasteMatchConfidence;
  reason: string;
  accepted: boolean;
  sourceLine: string;
}

export interface PasteParseResult {
  matches: PasteParsedMatch[];
  unmatched: string[];
}

export type PasteToFormStatus = "idle" | "applying" | "applied" | "error";

export interface PasteToFormLabels {
  pasteLabel?: string;
  pastePlaceholder?: string;
  exactBadge?: string;
  patternBadge?: string;
  ambiguousBadge?: string;
  pickField?: string;
  unmatchedHeading?: string;
  applyPrefix?: string;
  applying?: string;
  retryApply?: string;
  clear?: string;
  emptyMatches?: string;
}

export interface PasteToFormProps {
  /** Destination form field schema. */
  fields: readonly PasteTargetField[];
  /** Controlled raw pasted text. */
  pastedText?: string;
  /** Initial uncontrolled text value. */
  defaultPastedText?: string;
  onPastedTextChange?: (text: string) => void;
  /** Optional custom parser overriding built-in deterministic parsing. */
  parseText?: (
    text: string,
    fields: readonly PasteTargetField[],
  ) => PasteParseResult;
  /** Fires when user confirms applying accepted mapped fields. */
  onApply: (
    values: Record<string, string>,
    meta: { acceptedCount: number; unmatchedLines: readonly string[] },
  ) => void | Promise<void>;
  /** Fires when clearing pasted content. */
  onClear?: () => void;
  /** Renders the paste textarea input (defaults to true). */
  showPasteInput?: boolean;
  /** Controlled apply status override. */
  status?: PasteToFormStatus;
  /** Custom error text shown when status is `"error"`. */
  errorMessage?: string;
  title?: string;
  labels?: PasteToFormLabels;
  className?: string;
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

const EMAIL_RE = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const URL_RE = /^https?:\/\/[^\s,;]+$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLASH_DATE_RE = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
const MONTH_DATE_RE =
  /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}$/i;
const PHONE_CHARS_RE = /^[+]?[\d\s().-]{7,20}$/;
const NUMBER_RE = /^-?\d+(?:\.\d+)?$/;

function detectPatternKind(line: string): PasteFieldKind | null {
  const trimmed = line.trim();
  if (EMAIL_RE.test(trimmed)) return "email";
  if (URL_RE.test(trimmed)) return "url";
  if (
    ISO_DATE_RE.test(trimmed) ||
    SLASH_DATE_RE.test(trimmed) ||
    MONTH_DATE_RE.test(trimmed)
  ) {
    return "date";
  }
  if (PHONE_CHARS_RE.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length >= 7 && digits.length <= 15) return "phone";
  }
  if (NUMBER_RE.test(trimmed)) return "number";
  return null;
}

/** Deterministic parser for labeled lines, emails, URLs, dates, phones, and numbers. */
export function parseStructuredText(
  text: string,
  fields: readonly PasteTargetField[],
): PasteParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { matches: [], unmatched: [] };
  }

  const labelLookup = new Map<string, PasteTargetField[]>();
  for (const field of fields) {
    const keys = [field.name, field.label, ...(field.aliases ?? [])];
    for (const key of keys) {
      const norm = normalizeToken(key);
      if (!norm) continue;
      const list = labelLookup.get(norm) ?? [];
      if (!list.includes(field)) list.push(field);
      labelLookup.set(norm, list);
    }
  }

  const matches: PasteParsedMatch[] = [];
  const unmatched: string[] = [];
  const claimedFields = new Set<string>();
  const pendingPatternLines: Array<{
    idx: number;
    line: string;
    kind: PasteFieldKind;
  }> = [];

  lines.forEach((line, idx) => {
    const labelMatch = /^([^:=]{1,48}?)\s*(?::|=)\s*(.+)$/.exec(line);
    if (labelMatch) {
      const rawKey = labelMatch[1].trim();
      const rawVal = labelMatch[2].trim();
      const isUrlScheme =
        (rawKey.toLowerCase() === "http" || rawKey.toLowerCase() === "https") &&
        rawVal.startsWith("//");

      if (!isUrlScheme && rawVal.length > 0) {
        const candidates = labelLookup.get(normalizeToken(rawKey)) ?? [];
        if (candidates.length === 1 && !claimedFields.has(candidates[0].name)) {
          claimedFields.add(candidates[0].name);
          matches.push({
            id: `match-${idx}`,
            targetField: candidates[0].name,
            value: rawVal,
            confidence: "exact",
            reason: `Matched label "${rawKey}"`,
            accepted: true,
            sourceLine: line,
          });
          return;
        }
        if (candidates.length > 1) {
          matches.push({
            id: `match-${idx}`,
            targetField: null,
            value: rawVal,
            confidence: "ambiguous",
            reason: `Multiple fields match "${rawKey}"`,
            accepted: false,
            sourceLine: line,
          });
          return;
        }
      }
    }

    const kind = detectPatternKind(line);
    if (kind) {
      pendingPatternLines.push({ idx, line, kind });
    } else {
      unmatched.push(line);
    }
  });

  // Count pattern occurrences per kind to avoid silent guessing when 2 values share 1 kind
  const patternCountByKind = new Map<PasteFieldKind, number>();
  for (const item of pendingPatternLines) {
    patternCountByKind.set(
      item.kind,
      (patternCountByKind.get(item.kind) ?? 0) + 1,
    );
  }

  for (const item of pendingPatternLines) {
    const totalFieldsOfKind = fields.filter((f) => f.kind === item.kind);
    const availableFields = totalFieldsOfKind.filter(
      (f) => !claimedFields.has(f.name),
    );
    const competingValues = (patternCountByKind.get(item.kind) ?? 0) > 1;

    if (
      totalFieldsOfKind.length === 1 &&
      availableFields.length === 1 &&
      !competingValues
    ) {
      claimedFields.add(availableFields[0].name);
      matches.push({
        id: `match-${item.idx}`,
        targetField: availableFields[0].name,
        value: item.line,
        confidence: "pattern",
        reason: `Unique ${item.kind} format`,
        accepted: true,
        sourceLine: item.line,
      });
    } else if (totalFieldsOfKind.length > 0) {
      matches.push({
        id: `match-${item.idx}`,
        targetField: null,
        value: item.line,
        confidence: "ambiguous",
        reason:
          totalFieldsOfKind.length > 1
            ? `${totalFieldsOfKind.length} ${item.kind} fields exist`
            : `Multiple ${item.kind} values pasted`,
        accepted: false,
        sourceLine: item.line,
      });
    } else {
      unmatched.push(item.line);
    }
  }

  // Restore original line order cleanly
  matches.sort(
    (a, b) => Number(a.id.split("-")[1]) - Number(b.id.split("-")[1]),
  );

  return { matches, unmatched };
}

export function usePasteToFormModel({
  fields,
  pastedText: controlledText,
  defaultPastedText = "",
  onPastedTextChange,
  parseText = parseStructuredText,
  onApply,
  onClear,
  status: controlledStatus,
  errorMessage: customErrorMessage,
  labels,
}: Pick<
  PasteToFormProps,
  | "fields"
  | "pastedText"
  | "defaultPastedText"
  | "onPastedTextChange"
  | "parseText"
  | "onApply"
  | "onClear"
  | "status"
  | "errorMessage"
  | "labels"
>) {
  const [uncontrolledText, setUncontrolledText] =
    React.useState(defaultPastedText);
  const [overridesById, setOverridesById] = React.useState<
    Record<string, { targetField?: string | null; accepted?: boolean }>
  >({});
  const [internalStatus, setInternalStatus] =
    React.useState<PasteToFormStatus>("idle");
  const [internalError, setInternalError] = React.useState("");
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const applyingRef = React.useRef(false);
  const callbacksRef = React.useRef({
    onApply,
    onClear,
    onPastedTextChange,
    parseText,
  });

  React.useEffect(() => {
    callbacksRef.current = {
      onApply,
      onClear,
      onPastedTextChange,
      parseText,
    };
  }, [onApply, onClear, onPastedTextChange, parseText]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const inputId = React.useId();
  const activeText =
    controlledText !== undefined ? controlledText : uncontrolledText;

  const [lastParsedInput, setLastParsedInput] = React.useState(activeText);
  if (activeText !== lastParsedInput) {
    setLastParsedInput(activeText);
    setOverridesById({});
    if (controlledStatus === undefined && internalStatus !== "idle") {
      setInternalStatus("idle");
      setInternalError("");
    }
  }

  const parsedResult = React.useMemo(
    () => parseText(activeText, fields),
    [activeText, fields, parseText],
  );

  const resolvedMatches = React.useMemo(() => {
    return parsedResult.matches.map((match) => {
      const ov = overridesById[match.id];
      if (!ov) return match;
      return {
        ...match,
        targetField:
          ov.targetField !== undefined ? ov.targetField : match.targetField,
        accepted: ov.accepted !== undefined ? ov.accepted : match.accepted,
      };
    });
  }, [overridesById, parsedResult.matches]);

  const fieldMap = React.useMemo(() => {
    const map = new Map<string, PasteTargetField>();
    for (const f of fields) map.set(f.name, f);
    return map;
  }, [fields]);

  const applicableMatches = resolvedMatches.filter(
    (m) => m.accepted && m.targetField !== null,
  );
  const ambiguousCount = resolvedMatches.filter(
    (m) => m.confidence === "ambiguous" && m.targetField === null,
  ).length;

  const status = controlledStatus ?? internalStatus;
  const isApplying = status === "applying";
  const isError = status === "error";

  function updatePastedText(next: string) {
    if (controlledText === undefined) {
      setUncontrolledText(next);
    }
    callbacksRef.current.onPastedTextChange?.(next);
  }

  function toggleAccepted(id: string, accepted: boolean) {
    setOverridesById((prev) => ({
      ...prev,
      [id]: { ...prev[id], accepted },
    }));
  }

  function assignTargetField(id: string, fieldName: string) {
    const nextField = fieldName || null;
    setOverridesById((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        targetField: nextField,
        accepted: nextField !== null,
      },
    }));
  }

  function handleClear() {
    if (isApplying) return;
    if (controlledText === undefined) {
      setUncontrolledText("");
    }
    setOverridesById({});
    if (controlledStatus === undefined) {
      setInternalStatus("idle");
      setInternalError("");
    }
    callbacksRef.current.onPastedTextChange?.("");
    callbacksRef.current.onClear?.();
    setAnnouncement("Cleared pasted text.");
  }

  async function handleApply() {
    if (
      applicableMatches.length === 0 ||
      applyingRef.current ||
      status === "applying"
    ) {
      return;
    }

    const values: Record<string, string> = {};
    for (const m of applicableMatches) {
      if (m.targetField) {
        values[m.targetField] = m.value;
      }
    }

    applyingRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("applying");
      setInternalError("");
    }

    try {
      await callbacksRef.current.onApply(values, {
        acceptedCount: applicableMatches.length,
        unmatchedLines: parsedResult.unmatched,
      });
      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setInternalStatus("applied");
      }
      setAnnouncement(
        `Applied ${applicableMatches.length} ${applicableMatches.length === 1 ? "field" : "fields"} from pasted text.`,
      );
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Could not apply pasted fields.";
      if (controlledStatus === undefined) {
        setInternalStatus("error");
        setInternalError(message);
      }
      setAnnouncement(`Apply failed. ${message}`);
    } finally {
      applyingRef.current = false;
    }
  }

  const copy = {
    pasteLabel: labels?.pasteLabel ?? "Paste text to map fields",
    pastePlaceholder:
      labels?.pastePlaceholder ??
      "Paste contact details, labeled lines (Company: Acme), dates, emails, or phone numbers...",
    exactBadge: labels?.exactBadge ?? "Exact label",
    patternBadge: labels?.patternBadge ?? "Pattern match",
    ambiguousBadge: labels?.ambiguousBadge ?? "Ambiguous — needs pick",
    pickField: labels?.pickField ?? "Select target field...",
    unmatchedHeading:
      labels?.unmatchedHeading ?? "Unrecognized lines (kept visible)",
    applyPrefix: labels?.applyPrefix ?? "Apply",
    applying: labels?.applying ?? "Applying...",
    retryApply: labels?.retryApply ?? "Retry apply",
    clear: labels?.clear ?? "Clear",
    emptyMatches:
      labels?.emptyMatches ??
      "Paste structured text above to preview field mappings before filling.",
  };

  const resolvedError = isError
    ? customErrorMessage || internalError || "Could not apply pasted fields."
    : "";

  return {
    inputId,
    activeText,
    resolvedMatches,
    unmatched: parsedResult.unmatched,
    fieldMap,
    applicableCount: applicableMatches.length,
    ambiguousCount,
    status,
    isApplying,
    isError,
    resolvedError,
    announcement,
    copy,
    updatePastedText,
    toggleAccepted,
    assignTargetField,
    handleClear,
    handleApply,
  };
}

export function PasteToFormMatchRow({
  match,
  fields,
  fieldMap,
  pickFieldLabel,
  exactBadge,
  patternBadge,
  ambiguousBadge,
  isApplying,
  onAssignField,
  checkboxSlot,
}: {
  match: PasteParsedMatch;
  fields: readonly PasteTargetField[];
  fieldMap: ReadonlyMap<string, PasteTargetField>;
  pickFieldLabel: string;
  exactBadge: string;
  patternBadge: string;
  ambiguousBadge: string;
  isApplying: boolean;
  onAssignField: (id: string, target: string) => void;
  checkboxSlot: React.ReactNode;
}) {
  const targetMeta = match.targetField
    ? fieldMap.get(match.targetField)
    : undefined;
  const isAmbiguous = match.confidence === "ambiguous" && !match.targetField;

  const badgeText =
    match.confidence === "exact"
      ? exactBadge
      : isAmbiguous
        ? ambiguousBadge
        : patternBadge;

  return (
    <div
      data-confidence={match.confidence}
      data-accepted={match.accepted ? "true" : "false"}
      className={cn(
        "space-y-2 px-4 py-3 text-xs transition-colors duration-150 motion-reduce:transition-none",
        isAmbiguous && "bg-amber-500/5",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="pt-0.5">{checkboxSlot}</div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "rounded-sm px-1.5 py-0.5 text-[10px] font-medium",
                  match.confidence === "exact" &&
                    "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                  match.confidence === "pattern" &&
                    "bg-muted text-foreground",
                  match.confidence === "ambiguous" &&
                    !match.targetField &&
                    "bg-amber-500/15 text-amber-800 dark:text-amber-300",
                  match.confidence === "ambiguous" &&
                    match.targetField &&
                    "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                )}
              >
                {badgeText}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {match.reason}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              {targetMeta?.currentValue ? (
                <>
                  <span className="text-muted-foreground line-through">
                    {targetMeta.currentValue}
                  </span>
                  <ArrowRight
                    className="size-3 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </>
              ) : null}
              <span className="font-medium text-foreground [overflow-wrap:anywhere]">
                {match.value}
              </span>
            </div>
          </div>
        </div>

        <div className="w-full pl-6 sm:w-auto sm:pl-0">
          <select
            aria-label={`Target field for ${match.value}`}
            disabled={isApplying}
            value={match.targetField ?? ""}
            onChange={(event) => onAssignField(match.id, event.target.value)}
            className="h-7 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:w-44"
          >
            <option value="">{pickFieldLabel}</option>
            {fields.map((f) => (
              <option key={f.name} value={f.name}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export function PasteToFormHeader({
  title,
  ambiguousCount,
}: {
  title?: string;
  ambiguousCount: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <ClipboardPaste
          className="size-4 shrink-0 text-foreground"
          aria-hidden="true"
        />
        <span className="truncate text-xs font-medium text-foreground">
          {title ?? "Paste to form"}
        </span>
      </div>

      {ambiguousCount > 0 ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
          <HelpCircle className="size-3 shrink-0" aria-hidden="true" />
          <span>
            {ambiguousCount} {ambiguousCount === 1 ? "needs pick" : "need pick"}
          </span>
        </span>
      ) : null}
    </div>
  );
}

export function PasteToFormErrorBanner({ error }: { error: string }) {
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

export function PasteToFormFooter({
  hasText,
  isApplying,
  isError,
  applicableCount,
  applyPrefix,
  applyingLabel,
  retryApplyLabel,
  clearLabel,
  onClear,
  onApply,
  applyButtonSlot,
}: {
  hasText: boolean;
  isApplying: boolean;
  isError: boolean;
  applicableCount: number;
  applyPrefix: string;
  applyingLabel: string;
  retryApplyLabel: string;
  clearLabel: string;
  onClear: () => void;
  onApply: () => void;
  applyButtonSlot: (props: {
    variant: "default" | "destructive";
    disabled: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-4 py-2.5">
      <button
        type="button"
        disabled={!hasText || isApplying}
        onClick={onClear}
        className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45"
      >
        <RotateCcw className="size-3" aria-hidden="true" />
        <span>{clearLabel}</span>
      </button>

      {applyButtonSlot({
        variant: isError ? "destructive" : "default",
        disabled: applicableCount === 0 || isApplying,
        onClick: onApply,
        children: (
          <>
            {isApplying ? (
              <Loader2
                className="size-3.5 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Check className="size-3.5" aria-hidden="true" />
            )}
            <span>
              {isApplying
                ? applyingLabel
                : isError
                  ? retryApplyLabel
                  : `${applyPrefix} ${applicableCount} ${applicableCount === 1 ? "field" : "fields"}`}
            </span>
          </>
        ),
      })}
    </div>
  );
}
