"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface WhyDisabledBlocker {
  id: string;
  label: string;
  targetId?: string;
  fieldLabel?: string;
  satisfied?: boolean;
}

export type WhyDisabledMode = "popover" | "inline";
export type WhyDisabledStatus = "idle" | "loading" | "success" | "error";
export type WhyDisabledVariant = "default" | "destructive" | "outline";

export interface WhyDisabledLabels {
  checklistHeading?: string;
  readyLabel?: string;
  goToPrefix?: string;
  close?: string;
  blockedBadge?: string;
}

export interface WhyDisabledProps {
  /** Action button text. */
  label: string;
  /** Requirements that block the action while unsatisfied. */
  blockers: readonly WhyDisabledBlocker[];
  /** Show explanation inside a popover on blocked click/Enter or always inline. */
  mode?: WhyDisabledMode;
  /** Controlled disclosure state for popover mode. */
  open?: boolean;
  /** Initial uncontrolled disclosure state for popover mode. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs when all blockers are satisfied and the user activates the button. */
  onAction: () => void | Promise<void>;
  /** Fires when user activates a blocker jump link. */
  onJumpToField?: (blocker: WhyDisabledBlocker) => void;
  /** Also show satisfied requirements inside the checklist. */
  showSatisfied?: boolean;
  /** Controlled execution status when ready. */
  status?: WhyDisabledStatus;
  /** Custom error text displayed when status is `"error"`. */
  errorMessage?: string;
  /** Button visual style. */
  variant?: WhyDisabledVariant;
  /** Optional custom heading shown above the blocker list. */
  title?: string;
  labels?: WhyDisabledLabels;
  className?: string;
}

export function jumpToBlockerTarget(blocker: WhyDisabledBlocker): boolean {
  if (typeof document === "undefined" || !blocker.targetId) return false;
  const escapedId =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(blocker.targetId)
      : blocker.targetId.replace(/"/g, '\\"');
  const el =
    document.getElementById(blocker.targetId) ??
    document.querySelector<HTMLElement>(`[data-field="${escapedId}"]`);
  if (!el) return false;

  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (typeof el.scrollIntoView === "function") {
    el.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "center",
    });
  }
  if (typeof el.focus === "function") {
    el.focus({ preventScroll: true });
  }
  return true;
}

export function useWhyDisabledModel({
  label,
  blockers,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  onAction,
  onJumpToField,
  showSatisfied = false,
  status: controlledStatus,
  errorMessage: customErrorMessage,
  title,
  labels,
}: Pick<
  WhyDisabledProps,
  | "label"
  | "blockers"
  | "open"
  | "defaultOpen"
  | "onOpenChange"
  | "onAction"
  | "onJumpToField"
  | "showSatisfied"
  | "status"
  | "errorMessage"
  | "title"
  | "labels"
>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [internalStatus, setInternalStatus] =
    React.useState<WhyDisabledStatus>("idle");
  const [internalError, setInternalError] = React.useState("");
  const [announcement, setAnnouncement] = React.useState("");

  const mountedRef = React.useRef(true);
  const executingRef = React.useRef(false);
  const callbacksRef = React.useRef({ onAction, onJumpToField, onOpenChange });

  React.useEffect(() => {
    callbacksRef.current = { onAction, onJumpToField, onOpenChange };
  }, [onAction, onJumpToField, onOpenChange]);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const descriptionId = React.useId();

  const unsatisfied = React.useMemo(
    () => blockers.filter((b) => !b.satisfied),
    [blockers],
  );
  const isBlocked = unsatisfied.length > 0;
  const visibleBlockers = showSatisfied ? blockers : unsatisfied;
  const isOpen = isBlocked ? (controlledOpen ?? uncontrolledOpen) : false;

  const status = controlledStatus ?? internalStatus;
  const isExecuting = status === "loading";
  const isError = status === "error";

  const copy = {
    checklistHeading:
      title ??
      labels?.checklistHeading ??
      (isBlocked
        ? `${unsatisfied.length} ${unsatisfied.length === 1 ? "requirement" : "requirements"} left before continuing`
        : "Ready to proceed"),
    readyLabel: labels?.readyLabel ?? "All requirements satisfied.",
    goToPrefix: labels?.goToPrefix ?? "Go to",
    close: labels?.close ?? "Close",
    blockedBadge:
      labels?.blockedBadge ??
      `${unsatisfied.length} ${unsatisfied.length === 1 ? "blocker" : "blockers"}`,
  };

  const screenReaderSummary = isBlocked
    ? `${label} is disabled because ${unsatisfied.length} ${unsatisfied.length === 1 ? "requirement is" : "requirements are"} incomplete: ${unsatisfied.map((b) => b.label).join("; ")}. Activate to inspect requirements.`
    : "";

  function setPopoverOpen(nextOpen: boolean) {
    if (!isBlocked && nextOpen) return;
    if (controlledOpen === undefined) {
      setUncontrolledOpen(nextOpen);
    }
    callbacksRef.current.onOpenChange?.(nextOpen);
  }

  async function handleTriggerClick() {
    if (isBlocked) {
      const next = !isOpen;
      setPopoverOpen(next);
      setAnnouncement(
        next
          ? `${copy.checklistHeading}.`
          : "Requirements checklist collapsed.",
      );
      return;
    }

    if (executingRef.current || status === "loading") return;
    executingRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("loading");
      setInternalError("");
    }

    try {
      await callbacksRef.current.onAction();
      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setInternalStatus("success");
      }
      setAnnouncement(`${label} completed.`);
    } catch (error) {
      if (!mountedRef.current) return;
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Action failed. Try again.";
      if (controlledStatus === undefined) {
        setInternalStatus("error");
        setInternalError(message);
      }
      setAnnouncement(`Action failed. ${message}`);
    } finally {
      executingRef.current = false;
    }
  }

  function handleJump(blocker: WhyDisabledBlocker) {
    const moved = jumpToBlockerTarget(blocker);
    callbacksRef.current.onJumpToField?.(blocker);
    setPopoverOpen(false);
    const targetName = blocker.fieldLabel ?? blocker.label;
    setAnnouncement(
      moved ? `Moved focus to ${targetName}.` : `Selected ${targetName}.`,
    );
  }

  const resolvedError = isError
    ? customErrorMessage || internalError || "Action failed. Try again."
    : "";

  return {
    descriptionId,
    unsatisfied,
    visibleBlockers,
    isBlocked,
    isOpen,
    setPopoverOpen,
    status,
    isExecuting,
    isError,
    resolvedError,
    screenReaderSummary,
    announcement,
    copy,
    handleTriggerClick,
    handleJump,
  };
}

export function WhyDisabledChecklist({
  blockers,
  heading,
  readyLabel,
  goToPrefix,
  onJump,
}: {
  blockers: readonly WhyDisabledBlocker[];
  heading: string;
  readyLabel: string;
  goToPrefix: string;
  onJump: (blocker: WhyDisabledBlocker) => void;
}) {
  if (blockers.length === 0) {
    return (
      <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
        <span>{readyLabel}</span>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-2">
      <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <Lock className="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
        <span>{heading}</span>
      </p>
      <ul className="divide-y divide-border/70 rounded-lg border bg-background/70">
        {blockers.map((blocker) => {
          const done = Boolean(blocker.satisfied);
          return (
            <li
              key={blocker.id}
              data-satisfied={done ? "true" : "false"}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <span className="flex min-w-0 flex-1 items-start gap-2">
                {done ? (
                  <CheckCircle2
                    className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <CircleAlert
                    className="mt-0.5 size-3.5 shrink-0 text-amber-500"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={cn(
                    "min-w-0 [overflow-wrap:anywhere]",
                    done
                      ? "text-muted-foreground line-through"
                      : "text-foreground",
                  )}
                >
                  {blocker.label}
                </span>
              </span>

              {!done && (blocker.targetId || blocker.fieldLabel) ? (
                <button
                  type="button"
                  onClick={() => onJump(blocker)}
                  className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border bg-card px-2 text-[11px] font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                >
                  <span>
                    {goToPrefix} {blocker.fieldLabel ?? "field"}
                  </span>
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function WhyDisabledStatusBanner({
  error,
}: {
  error: string;
}) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
    </div>
  );
}
