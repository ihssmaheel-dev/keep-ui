"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  computeDiffEntries,
  diffTokens,
  formatScalar,
  scalarEqual,
  type AnimatedDiffProps,
  type DiffEntry,
  type DiffGranularity,
  type ResolvedDiffViewMode,
} from "@/lib/diff";

function buildDiffSignature(
  before: unknown,
  after: unknown,
  structured: boolean,
  isMultilineString: boolean,
  entries: DiffEntry[],
  beforeText: string,
  afterText: string,
): string {
  if (!structured && !isMultilineString) {
    const equal = scalarEqual(before, after);
    return `scalar:${typeof before}:${beforeText}->${typeof after}:${afterText}:${equal ? "1" : "0"}`;
  }
  return entries
    .map((entry) => `${entry.key}:${entry.kind}:${entry.beforeText}->${entry.afterText}`)
    .join("|");
}

export function useAnimatedDiffModel({
  before,
  after,
  mode = "auto",
  defaultMode,
  animate = true,
  showUnchanged = false,
  labels,
  formatValue,
  onModeChange,
}: Pick<
  AnimatedDiffProps,
  | "before"
  | "after"
  | "mode"
  | "defaultMode"
  | "animate"
  | "showUnchanged"
  | "labels"
  | "formatValue"
  | "onModeChange"
>) {
  const beforeLabel = labels?.before ?? "Before";
  const afterLabel = labels?.after ?? "After";
  const unchangedLabel = labels?.unchanged ?? "unchanged";
  const noChangesLabel = labels?.noChanges ?? "No changes";

  const { structured, isMultilineString, entries } = React.useMemo(
    () => computeDiffEntries(before, after, formatValue),
    [after, before, formatValue],
  );

  const autoResolved: ResolvedDiffViewMode =
    structured || isMultilineString ? "unified" : "inline";

  const [pickedMode, setPickedMode] = React.useState<
    ResolvedDiffViewMode | undefined
  >(defaultMode);
  const activeMode: ResolvedDiffViewMode =
    mode === "auto" ? (pickedMode ?? autoResolved) : mode;

  const [unchangedOpen, setUnchangedOpen] = React.useState(showUnchanged);
  const [prevShowUnchanged, setPrevShowUnchanged] =
    React.useState(showUnchanged);
  if (prevShowUnchanged !== showUnchanged) {
    setPrevShowUnchanged(showUnchanged);
    setUnchangedOpen(showUnchanged);
  }

  const scalarBeforeText = formatScalar(before, undefined, formatValue);
  const scalarAfterText = formatScalar(after, undefined, formatValue);

  const signature = React.useMemo(
    () =>
      buildDiffSignature(
        before,
        after,
        structured,
        isMultilineString,
        entries,
        scalarBeforeText,
        scalarAfterText,
      ),
    [
      after,
      before,
      entries,
      isMultilineString,
      scalarAfterText,
      scalarBeforeText,
      structured,
    ],
  );

  const [prevSignature, setPrevSignature] = React.useState(signature);
  const [pulseToken, setPulseToken] = React.useState(0);
  const [animating, setAnimating] = React.useState(false);

  if (prevSignature !== signature) {
    setPrevSignature(signature);
    if (animate) {
      setPulseToken((token) => token + 1);
      setAnimating(true);
    }
  }

  React.useEffect(() => {
    if (pulseToken === 0 || !animate) return;
    const timer = setTimeout(() => {
      setAnimating(false);
    }, 240);
    return () => clearTimeout(timer);
  }, [pulseToken, animate]);

  const changedEntries = entries.filter((entry) => entry.kind !== "unchanged");
  const unchangedEntries = entries.filter(
    (entry) => entry.kind === "unchanged",
  );
  const isScalarEqual =
    !structured && !isMultilineString && scalarEqual(before, after);
  const hasNoChanges =
    isScalarEqual ||
    ((structured || isMultilineString) && changedEntries.length === 0);

  function selectMode(picked: ResolvedDiffViewMode | undefined) {
    if (!picked) return;
    setPickedMode(picked);
    onModeChange?.(picked);
  }

  return {
    beforeLabel,
    afterLabel,
    unchangedLabel,
    noChangesLabel,
    structured,
    isMultilineString,
    activeMode,
    animating,
    unchangedOpen,
    setUnchangedOpen,
    changedEntries,
    unchangedEntries,
    hasNoChanges,
    selectMode,
    scalarBeforeText,
    scalarAfterText,
    isStringScalar:
      typeof before === "string" &&
      typeof after === "string" &&
      !isMultilineString,
  };
}

function InlineTokens({
  beforeText,
  afterText,
  granularity,
  animating,
}: {
  beforeText: string;
  afterText: string;
  granularity: DiffGranularity;
  animating: boolean;
}) {
  const chunks = React.useMemo(
    () => diffTokens(beforeText, afterText, granularity),
    [afterText, beforeText, granularity],
  );

  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-0.5 [overflow-wrap:anywhere]">
      {chunks.map((chunk, idx) => {
        if (chunk.kind === "equal") {
          return <span key={idx}>{chunk.value}</span>;
        }
        if (chunk.kind === "removed") {
          return (
            <del
              key={idx}
              className={cn(
                "rounded bg-red-500/15 px-1 text-red-800 line-through decoration-red-500/70 transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-red-300",
                animating && "ring-1 ring-red-500/40",
              )}
            >
              <span className="sr-only">Removed: </span>
              {chunk.value}
            </del>
          );
        }
        return (
          <ins
            key={idx}
            className={cn(
              "rounded bg-emerald-500/15 px-1 text-emerald-900 no-underline transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-emerald-300",
              animating && "ring-1 ring-emerald-500/40",
            )}
          >
            <span className="sr-only">Added: </span>
            {chunk.value}
          </ins>
        );
      })}
    </span>
  );
}

function SingleSideTokens({
  side,
  beforeText,
  afterText,
  granularity,
  animating,
}: {
  side: "before" | "after";
  beforeText: string;
  afterText: string;
  granularity: DiffGranularity;
  animating: boolean;
}) {
  const chunks = React.useMemo(
    () => diffTokens(beforeText, afterText, granularity),
    [afterText, beforeText, granularity],
  );

  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-0.5 [overflow-wrap:anywhere]">
      {chunks.map((chunk, idx) => {
        if (chunk.kind === "equal") {
          return <span key={idx}>{chunk.value}</span>;
        }
        if (side === "before" && chunk.kind === "removed") {
          return (
            <del
              key={idx}
              className={cn(
                "rounded bg-red-500/15 px-1 text-red-800 line-through decoration-red-500/70 transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-red-300",
                animating && "ring-1 ring-red-500/40",
              )}
            >
              <span className="sr-only">Removed: </span>
              {chunk.value}
            </del>
          );
        }
        if (side === "after" && chunk.kind === "added") {
          return (
            <ins
              key={idx}
              className={cn(
                "rounded bg-emerald-500/15 px-1 text-emerald-900 no-underline transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-emerald-300",
                animating && "ring-1 ring-emerald-500/40",
              )}
            >
              <span className="sr-only">Added: </span>
              {chunk.value}
            </ins>
          );
        }
        return null;
      })}
    </span>
  );
}

function isModifiedStringEntry(entry: DiffEntry): boolean {
  return (
    entry.kind === "modified" &&
    typeof entry.beforeValue === "string" &&
    typeof entry.afterValue === "string"
  );
}

export function AnimatedDiffScalarAndEntries({
  model,
  granularity,
  renderUnchanged,
}: {
  model: ReturnType<typeof useAnimatedDiffModel>;
  granularity: DiffGranularity;
  renderUnchanged: (unchangedEntries: DiffEntry[]) => React.ReactNode;
}) {
  if (model.hasNoChanges) {
    return (
      <p className="text-xs text-muted-foreground">{model.noChangesLabel}</p>
    );
  }

  if (!model.structured && !model.isMultilineString) {
    if (model.activeMode === "split") {
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="min-w-0 rounded-lg border bg-background p-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {model.beforeLabel}
            </p>
            {model.isStringScalar ? (
              <div className="mt-1 font-mono text-xs text-muted-foreground">
                <SingleSideTokens
                  side="before"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <del className="mt-1 block font-mono text-xs text-red-800 line-through [overflow-wrap:anywhere] dark:text-red-300">
                <span className="sr-only">Removed: </span>
                {model.scalarBeforeText}
              </del>
            )}
          </div>
          <div className="min-w-0 rounded-lg border bg-background p-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {model.afterLabel}
            </p>
            {model.isStringScalar ? (
              <div className="mt-1 font-mono text-xs text-foreground">
                <SingleSideTokens
                  side="after"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <ins className="mt-1 block font-mono text-xs text-emerald-900 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                <span className="sr-only">Added: </span>
                {model.scalarAfterText}
              </ins>
            )}
          </div>
        </div>
      );
    }

    if (model.activeMode === "unified") {
      return (
        <div className="space-y-1.5 font-mono text-xs">
          <div className="flex items-start gap-2 rounded-md border border-red-500/25 bg-red-500/10 px-2.5 py-1.5 text-red-800 dark:text-red-300">
            <Minus className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {model.isStringScalar ? (
              <div className="min-w-0 text-foreground/85">
                <SingleSideTokens
                  side="before"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <del className="min-w-0 line-through [overflow-wrap:anywhere]">
                <span className="sr-only">Removed: </span>
                {model.scalarBeforeText}
              </del>
            )}
          </div>
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-900 dark:text-emerald-300">
            <Plus className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {model.isStringScalar ? (
              <div className="min-w-0 text-foreground">
                <SingleSideTokens
                  side="after"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <ins className="min-w-0 no-underline [overflow-wrap:anywhere]">
                <span className="sr-only">Added: </span>
                {model.scalarAfterText}
              </ins>
            )}
          </div>
        </div>
      );
    }

    if (model.isStringScalar) {
      return (
        <div className="text-sm leading-relaxed">
          <InlineTokens
            beforeText={model.scalarBeforeText}
            afterText={model.scalarAfterText}
            granularity={granularity}
            animating={model.animating}
          />
        </div>
      );
    }

    return (
      <div className="inline-flex flex-wrap items-center gap-2 font-mono text-xs">
        <del
          className={cn(
            "rounded bg-red-500/15 px-1.5 py-0.5 text-red-800 line-through transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-red-300",
            model.animating && "ring-1 ring-red-500/40",
          )}
        >
          <span className="sr-only">Previous value: </span>
          {model.scalarBeforeText}
        </del>
        <span className="text-muted-foreground" aria-hidden="true">
          →
        </span>
        <ins
          className={cn(
            "rounded bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-900 no-underline transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-emerald-300",
            model.animating && "ring-1 ring-emerald-500/40",
          )}
        >
          <span className="sr-only">New value: </span>
          {model.scalarAfterText}
        </ins>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {model.activeMode === "split" ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="min-w-0 space-y-1.5 rounded-lg border bg-background p-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {model.beforeLabel}
            </p>
            {model.changedEntries.map((entry) => (
              <div
                key={`${entry.key}-before`}
                className="rounded border border-border/60 px-2 py-1.5 text-xs"
              >
                <span className="block break-all font-mono text-[11px] text-muted-foreground">
                  {entry.key}
                </span>
                {entry.kind === "added" ? (
                  <span className="font-mono text-muted-foreground">—</span>
                ) : isModifiedStringEntry(entry) ? (
                  <div className="mt-0.5 font-mono text-muted-foreground">
                    <SingleSideTokens
                      side="before"
                      beforeText={entry.beforeText}
                      afterText={entry.afterText}
                      granularity={granularity}
                      animating={model.animating}
                    />
                  </div>
                ) : (
                  <del className="mt-0.5 block font-mono text-red-800 line-through [overflow-wrap:anywhere] dark:text-red-300">
                    <span className="sr-only">Removed: </span>
                    {entry.beforeText}
                  </del>
                )}
              </div>
            ))}
          </div>
          <div className="min-w-0 space-y-1.5 rounded-lg border bg-background p-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {model.afterLabel}
            </p>
            {model.changedEntries.map((entry) => (
              <div
                key={`${entry.key}-after`}
                className="rounded border border-border/60 px-2 py-1.5 text-xs"
              >
                <span className="block break-all font-mono text-[11px] text-muted-foreground">
                  {entry.key}
                </span>
                {entry.kind === "removed" ? (
                  <span className="font-mono text-muted-foreground">—</span>
                ) : isModifiedStringEntry(entry) ? (
                  <div className="mt-0.5 font-mono text-foreground">
                    <SingleSideTokens
                      side="after"
                      beforeText={entry.beforeText}
                      afterText={entry.afterText}
                      granularity={granularity}
                      animating={model.animating}
                    />
                  </div>
                ) : (
                  <ins className="mt-0.5 block font-mono text-emerald-900 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                    <span className="sr-only">Added: </span>
                    {entry.afterText}
                  </ins>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {model.changedEntries.map((entry) => (
            <div
              key={entry.key}
              className={cn(
                "rounded-lg border bg-background p-2.5 transition-colors duration-200 motion-reduce:transition-none",
                model.animating && "border-foreground/25",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="break-all font-mono text-xs font-medium text-foreground">
                  {entry.key}
                </span>
                <span className="font-mono text-[10px] uppercase text-muted-foreground">
                  {entry.kind}
                </span>
              </div>

              {model.activeMode === "inline" ? (
                isModifiedStringEntry(entry) ? (
                  <div className="mt-1.5 font-mono text-xs">
                    <InlineTokens
                      beforeText={entry.beforeText}
                      afterText={entry.afterText}
                      granularity={granularity}
                      animating={model.animating}
                    />
                  </div>
                ) : (
                  <div className="mt-1.5 flex flex-wrap items-baseline gap-2 font-mono text-xs">
                    {entry.kind !== "added" ? (
                      <del className="rounded bg-red-500/15 px-1 text-red-800 line-through [overflow-wrap:anywhere] dark:text-red-300">
                        <span className="sr-only">Removed: </span>
                        {entry.beforeText}
                      </del>
                    ) : null}
                    {entry.kind === "modified" ? (
                      <span
                        className="text-muted-foreground"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    ) : null}
                    {entry.kind !== "removed" ? (
                      <ins className="rounded bg-emerald-500/15 px-1 text-emerald-900 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                        <span className="sr-only">Added: </span>
                        {entry.afterText}
                      </ins>
                    ) : null}
                  </div>
                )
              ) : (
                <div className="mt-1.5 space-y-1 font-mono text-xs">
                  {entry.kind !== "added" ? (
                    <div className="flex items-start gap-1.5 rounded bg-red-500/10 px-2 py-1 text-red-800 dark:text-red-300">
                      <Minus
                        className="mt-0.5 size-3 shrink-0"
                        aria-hidden="true"
                      />
                      {isModifiedStringEntry(entry) ? (
                        <div className="min-w-0 text-foreground/85">
                          <SingleSideTokens
                            side="before"
                            beforeText={entry.beforeText}
                            afterText={entry.afterText}
                            granularity={granularity}
                            animating={model.animating}
                          />
                        </div>
                      ) : (
                        <del className="min-w-0 line-through [overflow-wrap:anywhere]">
                          <span className="sr-only">Removed: </span>
                          {entry.beforeText}
                        </del>
                      )}
                    </div>
                  ) : null}
                  {entry.kind !== "removed" ? (
                    <div className="flex items-start gap-1.5 rounded bg-emerald-500/10 px-2 py-1 text-emerald-900 dark:text-emerald-300">
                      <Plus
                        className="mt-0.5 size-3 shrink-0"
                        aria-hidden="true"
                      />
                      {isModifiedStringEntry(entry) ? (
                        <div className="min-w-0 text-foreground">
                          <SingleSideTokens
                            side="after"
                            beforeText={entry.beforeText}
                            afterText={entry.afterText}
                            granularity={granularity}
                            animating={model.animating}
                          />
                        </div>
                      ) : (
                        <ins className="min-w-0 no-underline [overflow-wrap:anywhere]">
                          <span className="sr-only">Added: </span>
                          {entry.afterText}
                        </ins>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {model.unchangedEntries.length > 0
        ? renderUnchanged(model.unchangedEntries)
        : null}
    </div>
  );
}

export function UnchangedRowsList({ entries }: { entries: DiffEntry[] }) {
  return (
    <div className="mt-2 space-y-1">
      {entries.map((entry) => (
        <div
          key={entry.key}
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed px-2.5 py-1.5 font-mono text-xs text-muted-foreground"
        >
          <span className="break-all">{entry.key}</span>
          <span className="[overflow-wrap:anywhere]">{entry.afterText}</span>
        </div>
      ))}
    </div>
  );
}
