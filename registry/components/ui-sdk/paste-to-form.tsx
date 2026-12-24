"use client";

import * as React from "react";
import { Button as UISdkButton } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { cva } from "class-variance-authority";
import { Check, ChevronDown } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import {
  PasteToFormErrorBanner,
  PasteToFormFooter,
  PasteToFormHeader,
  PasteToFormMatchRow,
  parseStructuredText,
  usePasteToFormModel,
  type PasteFieldKind,
  type PasteMatchConfidence,
  type PasteParseResult,
  type PasteParsedMatch,
  type PasteTargetField,
  type PasteToFormLabels,
  type PasteToFormProps,
  type PasteToFormStatus,
} from "@/lib/paste-to-form";
import { cn } from "@/lib/utils";

export { parseStructuredText };
export type {
  PasteFieldKind,
  PasteMatchConfidence,
  PasteParseResult,
  PasteParsedMatch,
  PasteTargetField,
  PasteToFormLabels,
  PasteToFormProps,
  PasteToFormStatus,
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

export function PasteToForm({
  fields,
  pastedText,
  defaultPastedText = "",
  onPastedTextChange,
  parseText = parseStructuredText,
  onApply,
  onClear,
  showPasteInput = true,
  status,
  errorMessage,
  title,
  labels,
  className,
}: PasteToFormProps) {
  const model = usePasteToFormModel({
    fields,
    pastedText,
    defaultPastedText,
    onPastedTextChange,
    parseText,
    onApply,
    onClear,
    status,
    errorMessage,
    labels,
  });

  return (
    <div
      role="region"
      aria-label={title ?? "Paste to form"}
      data-status={model.status}
      className={cn(
        "min-w-0 w-full overflow-hidden rounded-xl border bg-card/95 text-card-foreground shadow-sm transition-colors duration-150 motion-reduce:transition-none",
        model.isError && "border-destructive/60",
        className,
      )}
    >
      <PasteToFormHeader
        title={title}
        ambiguousCount={model.ambiguousCount}
      />

      {showPasteInput ? (
        <div className="border-b border-border/70 px-4 py-3">
          <label
            htmlFor={model.inputId}
            className="mb-1.5 block text-xs font-medium text-foreground"
          >
            {model.copy.pasteLabel}
          </label>
          <Textarea
            id={model.inputId}
            rows={4}
            placeholder={model.copy.pastePlaceholder}
            value={model.activeText}
            onChange={(event) => model.updatePastedText(event.target.value)}
            className="min-h-24 bg-background font-mono text-xs"
          />
        </div>
      ) : null}

      {model.resolvedMatches.length === 0 ? (
        <div className="px-4 py-4 text-xs text-muted-foreground">
          {model.copy.emptyMatches}
        </div>
      ) : (
        <div className="divide-y divide-border/70">
          {model.resolvedMatches.map((match) => (
            <PasteToFormMatchRow
              key={match.id}
              match={match}
              fields={fields}
              fieldMap={model.fieldMap}
              pickFieldLabel={model.copy.pickField}
              exactBadge={model.copy.exactBadge}
              patternBadge={model.copy.patternBadge}
              ambiguousBadge={model.copy.ambiguousBadge}
              isApplying={model.isApplying}
              onAssignField={model.assignTargetField}
              checkboxSlot={
                <Checkbox
                  aria-label={`Include ${match.value}`}
                  checked={match.accepted}
                  disabled={model.isApplying || match.targetField === null}
                  onCheckedChange={(next) =>
                    model.toggleAccepted(match.id, Boolean(next))
                  }
                  className={cn(
                    "flex size-4 items-center justify-center rounded-[4px] border border-input bg-background text-primary-foreground transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none",
                    match.accepted && "border-primary bg-primary",
                  )}
                >
                  <CheckboxIndicator className="flex items-center justify-center">
                    <Check className="size-3 stroke-[2.5]" aria-hidden="true" />
                  </CheckboxIndicator>
                </Checkbox>
              }
            />
          ))}
        </div>
      )}

      {model.unmatched.length > 0 ? (
        <Collapsible
          defaultOpen
          className="border-t border-border/70 bg-muted/15"
        >
          <CollapsibleTrigger className="group flex w-full items-center justify-between px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <span>
              {model.copy.unmatchedHeading} ({model.unmatched.length})
            </span>
            <ChevronDown
              className="size-3.5 transition-transform duration-150 group-data-[open]:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </CollapsibleTrigger>
          <CollapsiblePanel className="border-t border-border/70 px-4 py-2">
            <ul className="space-y-1 font-mono text-[11px] text-muted-foreground">
              {model.unmatched.map((line, idx) => (
                <li key={`${idx}-${line}`} className="[overflow-wrap:anywhere]">
                  {line}
                </li>
              ))}
            </ul>
          </CollapsiblePanel>
        </Collapsible>
      ) : null}

      <PasteToFormErrorBanner error={model.resolvedError} />

      <PasteToFormFooter
        hasText={model.activeText.trim().length > 0}
        isApplying={model.isApplying}
        isError={model.isError}
        applicableCount={model.applicableCount}
        applyPrefix={model.copy.applyPrefix}
        applyingLabel={model.copy.applying}
        retryApplyLabel={model.copy.retryApply}
        clearLabel={model.copy.clear}
        onClear={model.handleClear}
        onApply={model.handleApply}
        applyButtonSlot={({ variant, disabled, onClick, children }) => (
          <UISdkButton
            type="button"
            disabled={disabled}
            onClick={onClick}
            className={actionButtonVariants({ variant })}
          >
            {children}
          </UISdkButton>
        )}
      />

      <span className="sr-only" aria-live="polite" role="status">
        {model.announcement}
      </span>
    </div>
  );
}
