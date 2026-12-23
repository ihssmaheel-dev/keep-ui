"use client";

import * as React from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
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
    .map(
      (entry) =>
        `${entry.key}:${entry.kind}:${entry.beforeText}->${entry.afterText}`,
    )
    .join("|");
}

function getNumericDelta(before: unknown, after: unknown): string | null {
  if (
    typeof before === "number" &&
    typeof after === "number" &&
    Number.isFinite(before) &&
    Number.isFinite(after) &&
    before !== after
  ) {
    const delta = Number((after - before).toPrecision(12));
    return delta > 0 ? `+${delta}` : String(delta);
  }
  return null;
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
    scalarDelta: getNumericDelta(before, after),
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
          return (
            <span key={idx} className="text-foreground/85">
              {chunk.value}
            </span>
          );
        }
        if (chunk.kind === "removed") {
          return (
            <del
              key={idx}
              className={cn(
                "rounded-sm bg-rose-500/12 px-1 py-0.25 text-rose-700 line-through decoration-rose-500/60 transition-all duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:bg-rose-500/15 dark:text-rose-300",
                animating && "bg-rose-500/25",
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
              "rounded-sm bg-emerald-500/12 px-1 py-0.25 font-medium text-emerald-700 no-underline transition-all duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:bg-emerald-500/15 dark:text-emerald-300",
              animating && "bg-emerald-500/25",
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
          return (
            <span key={idx} className="text-foreground/75">
              {chunk.value}
            </span>
          );
        }
        if (side === "before" && chunk.kind === "removed") {
          return (
            <del
              key={idx}
              className={cn(
                "rounded-sm bg-rose-500/15 px-1 text-rose-700 line-through decoration-rose-500/60 transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-rose-300",
                animating && "bg-rose-500/25",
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
                "rounded-sm bg-emerald-500/15 px-1 font-medium text-emerald-700 no-underline transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-emerald-300",
                animating && "bg-emerald-500/25",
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

function KindDot({ kind }: { kind: DiffEntry["kind"] }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full",
        kind === "added"
          ? "bg-emerald-500"
          : kind === "removed"
            ? "bg-rose-500"
            : kind === "modified"
              ? "bg-amber-500"
              : "bg-muted-foreground/40",
      )}
    />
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
      <div className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
        <span
          className="inline-block size-1.5 rounded-full bg-muted-foreground/40"
          aria-hidden="true"
        />
        <span>{model.noChangesLabel}</span>
      </div>
    );
  }

  if (!model.structured && !model.isMultilineString) {
    if (model.activeMode === "split") {
      return (
        <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-lg border bg-background/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="min-w-0 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {model.beforeLabel}
            </p>
            {model.isStringScalar ? (
              <div className="mt-1.5 font-mono text-xs">
                <SingleSideTokens
                  side="before"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <del className="mt-1.5 block font-mono text-sm text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                <span className="sr-only">Removed: </span>
                {model.scalarBeforeText}
              </del>
            )}
          </div>
          <div className="min-w-0 p-3">
            <p className="text-[11px] font-medium text-muted-foreground">
              {model.afterLabel}
            </p>
            {model.isStringScalar ? (
              <div className="mt-1.5 font-mono text-xs">
                <SingleSideTokens
                  side="after"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <ins className="mt-1.5 block font-mono text-sm font-medium text-emerald-700 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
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
        <div className="overflow-hidden rounded-lg border bg-background/60 font-mono text-xs">
          <div className="flex items-start gap-2.5 border-l-2 border-l-rose-500/70 bg-rose-500/[0.06] px-3 py-2">
            <Minus
              className="mt-0.5 size-3.5 shrink-0 text-rose-600 dark:text-rose-400"
              aria-hidden="true"
            />
            {model.isStringScalar ? (
              <div className="min-w-0">
                <SingleSideTokens
                  side="before"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <del className="min-w-0 text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                <span className="sr-only">Removed: </span>
                {model.scalarBeforeText}
              </del>
            )}
          </div>
          <div className="flex items-start gap-2.5 border-t border-l-2 border-t-border/60 border-l-emerald-500/70 bg-emerald-500/[0.06] px-3 py-2">
            <Plus
              className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            {model.isStringScalar ? (
              <div className="min-w-0">
                <SingleSideTokens
                  side="after"
                  beforeText={model.scalarBeforeText}
                  afterText={model.scalarAfterText}
                  granularity={granularity}
                  animating={model.animating}
                />
              </div>
            ) : (
              <ins className="min-w-0 font-medium text-emerald-700 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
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
      <div className="inline-flex flex-wrap items-center gap-2 font-mono text-sm">
        <del
          className={cn(
            "rounded-md bg-rose-500/10 px-2 py-0.5 text-rose-700 line-through decoration-rose-500/60 transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-rose-300",
            model.animating && "bg-rose-500/20",
          )}
        >
          <span className="sr-only">Previous value: </span>
          {model.scalarBeforeText}
        </del>
        <ArrowRight
          className="size-3.5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <ins
          className={cn(
            "rounded-md bg-emerald-500/10 px-2 py-0.5 font-medium text-emerald-700 no-underline transition-colors duration-200 [overflow-wrap:anywhere] motion-reduce:transition-none dark:text-emerald-300",
            model.animating && "bg-emerald-500/20",
          )}
        >
          <span className="sr-only">New value: </span>
          {model.scalarAfterText}
        </ins>
        {model.scalarDelta ? (
          <span className="rounded-full border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {model.scalarDelta}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {model.activeMode === "split" ? (
        <div className="overflow-hidden rounded-lg border bg-background/50">
          <div className="hidden grid-cols-2 divide-x divide-border border-b bg-muted/35 text-[11px] font-medium text-muted-foreground sm:grid">
            <div className="px-3 py-1.5">{model.beforeLabel}</div>
            <div className="px-3 py-1.5">{model.afterLabel}</div>
          </div>
          <div className="divide-y divide-border/70">
            {model.changedEntries.map((entry) => (
              <div
                key={entry.key}
                className="grid grid-cols-1 divide-y divide-border/60 sm:grid-cols-2 sm:divide-x sm:divide-y-0"
              >
                <div className="min-w-0 px-3 py-2 text-xs">
                  <div className="mb-1 flex items-center justify-between gap-2 sm:hidden">
                    <span className="break-all font-mono text-[11px] text-muted-foreground">
                      {entry.key}
                    </span>
                    <Minus
                      className="size-3 shrink-0 text-rose-600 dark:text-rose-400"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="mb-1 hidden break-all font-mono text-[11px] text-muted-foreground sm:block">
                    {entry.key}
                  </span>
                  {entry.kind === "added" ? (
                    <span className="font-mono text-muted-foreground/60">
                      —
                    </span>
                  ) : isModifiedStringEntry(entry) ? (
                    <div className="font-mono text-xs">
                      <SingleSideTokens
                        side="before"
                        beforeText={entry.beforeText}
                        afterText={entry.afterText}
                        granularity={granularity}
                        animating={model.animating}
                      />
                    </div>
                  ) : (
                    <del className="font-mono text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                      <span className="sr-only">Removed: </span>
                      {entry.beforeText}
                    </del>
                  )}
                </div>
                <div className="min-w-0 px-3 py-2 text-xs">
                  <div className="mb-1 flex items-center justify-between gap-2 sm:hidden">
                    <span className="break-all font-mono text-[11px] text-muted-foreground">
                      {entry.key}
                    </span>
                    <Plus
                      className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="mb-1 hidden break-all font-mono text-[11px] text-muted-foreground sm:block">
                    {entry.key}
                  </span>
                  {entry.kind === "removed" ? (
                    <span className="font-mono text-muted-foreground/60">
                      —
                    </span>
                  ) : isModifiedStringEntry(entry) ? (
                    <div className="font-mono text-xs">
                      <SingleSideTokens
                        side="after"
                        beforeText={entry.beforeText}
                        afterText={entry.afterText}
                        granularity={granularity}
                        animating={model.animating}
                      />
                    </div>
                  ) : (
                    <ins className="font-mono font-medium text-emerald-700 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                      <span className="sr-only">Added: </span>
                      {entry.afterText}
                    </ins>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : model.activeMode === "inline" ? (
        <div className="divide-y divide-border/70 overflow-hidden rounded-lg border bg-background/50">
          {model.changedEntries.map((entry) => {
            const delta = getNumericDelta(entry.beforeValue, entry.afterValue);
            return (
              <div
                key={entry.key}
                className={cn(
                  "flex flex-col gap-1 px-3 py-2 transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between sm:gap-3 motion-reduce:transition-none",
                  model.animating && "bg-muted/35",
                )}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <KindDot kind={entry.kind} />
                  <span className="break-all font-mono text-xs font-medium text-foreground">
                    {entry.key}
                  </span>
                </div>

                {isModifiedStringEntry(entry) ? (
                  <div className="min-w-0 font-mono text-xs sm:text-right">
                    <InlineTokens
                      beforeText={entry.beforeText}
                      afterText={entry.afterText}
                      granularity={granularity}
                      animating={model.animating}
                    />
                  </div>
                ) : (
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 font-mono text-xs sm:justify-end">
                    {entry.kind !== "added" ? (
                      <del className="rounded-sm bg-rose-500/10 px-1.5 py-0.5 text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                        <span className="sr-only">Removed: </span>
                        {entry.beforeText}
                      </del>
                    ) : null}
                    {entry.kind === "modified" ? (
                      <ArrowRight
                        className="size-3 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : null}
                    {entry.kind !== "removed" ? (
                      <ins className="rounded-sm bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                        <span className="sr-only">Added: </span>
                        {entry.afterText}
                      </ins>
                    ) : null}
                    {delta ? (
                      <span className="rounded-full border bg-muted/50 px-1.5 py-0.25 text-[10px] text-muted-foreground">
                        {delta}
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="divide-y divide-border/70 overflow-hidden rounded-lg border bg-background/50">
          {model.changedEntries.map((entry) => {
            const delta = getNumericDelta(entry.beforeValue, entry.afterValue);
            return (
              <div
                key={entry.key}
                className={cn(
                  "px-3 py-2 transition-colors duration-200 motion-reduce:transition-none",
                  model.animating && "bg-muted/35",
                )}
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <KindDot kind={entry.kind} />
                    <span className="break-all font-mono text-xs font-medium text-foreground">
                      {entry.key}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {delta ? (
                      <span className="rounded-full border bg-muted/50 px-1.5 py-0.25 font-mono text-[10px] text-muted-foreground">
                        {delta}
                      </span>
                    ) : null}
                    <span className="text-[11px] capitalize text-muted-foreground">
                      {entry.kind}
                    </span>
                  </div>
                </div>

                <div className="overflow-hidden rounded-md border border-border/60 font-mono text-xs">
                  {entry.kind !== "added" ? (
                    <div className="flex items-start gap-2 border-l-2 border-l-rose-500/70 bg-rose-500/[0.06] px-2.5 py-1">
                      <Minus
                        className="mt-0.5 size-3 shrink-0 text-rose-600 dark:text-rose-400"
                        aria-hidden="true"
                      />
                      {isModifiedStringEntry(entry) ? (
                        <div className="min-w-0">
                          <SingleSideTokens
                            side="before"
                            beforeText={entry.beforeText}
                            afterText={entry.afterText}
                            granularity={granularity}
                            animating={model.animating}
                          />
                        </div>
                      ) : (
                        <del className="min-w-0 text-rose-700 line-through decoration-rose-500/50 [overflow-wrap:anywhere] dark:text-rose-300">
                          <span className="sr-only">Removed: </span>
                          {entry.beforeText}
                        </del>
                      )}
                    </div>
                  ) : null}
                  {entry.kind !== "removed" ? (
                    <div
                      className={cn(
                        "flex items-start gap-2 border-l-2 border-l-emerald-500/70 bg-emerald-500/[0.06] px-2.5 py-1",
                        entry.kind !== "added" && "border-t border-t-border/50",
                      )}
                    >
                      <Plus
                        className="mt-0.5 size-3 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      {isModifiedStringEntry(entry) ? (
                        <div className="min-w-0">
                          <SingleSideTokens
                            side="after"
                            beforeText={entry.beforeText}
                            afterText={entry.afterText}
                            granularity={granularity}
                            animating={model.animating}
                          />
                        </div>
                      ) : (
                        <ins className="min-w-0 font-medium text-emerald-700 no-underline [overflow-wrap:anywhere] dark:text-emerald-300">
                          <span className="sr-only">Added: </span>
                          {entry.afterText}
                        </ins>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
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
    <div className="mt-2 divide-y divide-border/50 overflow-hidden rounded-lg border border-dashed bg-muted/20">
      {entries.map((entry) => (
        <div
          key={entry.key}
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 font-mono text-xs text-muted-foreground"
        >
          <span className="break-all">{entry.key}</span>
          <span className="[overflow-wrap:anywhere]">{entry.afterText}</span>
        </div>
      ))}
    </div>
  );
}
