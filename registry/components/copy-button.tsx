"use client";

import * as React from "react";
import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCopyAction, type CopyStatus } from "@/hooks/use-copy-action";

export type { CopyStatus };

export type CopyButtonSize = "default" | "xs" | "sm" | "lg";

export interface CopyButtonProps
  extends Omit<
    React.ComponentProps<typeof Button>,
    "onClick" | "onCopy" | "variant" | "size"
  > {
  /** Text value written to the clipboard on activation. */
  value: string;
  /** Default label shown while idle (used for aria-label when iconOnly is true). */
  label?: string;
  /** Label shown after a successful copy. */
  copiedLabel?: string;
  /** Label shown when copying fails. */
  errorLabel?: string;
  /** Duration in ms before copied or error feedback resets to idle. */
  resetDelayMs?: number;
  /** Visual button size matching shadcn Button sizes. */
  size?: CopyButtonSize;
  /** Render a compact square icon trigger without visible text. */
  iconOnly?: boolean;
  /** Optional async copy handler; defaults to navigator.clipboard.writeText. */
  onCopy?: (value: string) => void | Promise<void>;
  /** Callback fired after a successful copy. */
  onCopySuccess?: (value: string) => void;
  /** Callback fired if copying fails. */
  onCopyError?: (error: unknown) => void;
  /** Controlled status override for previews or external state machines. */
  status?: CopyStatus;
}

const ICON_ONLY_SIZE_MAP: Record<
  CopyButtonSize,
  "icon" | "icon-xs" | "icon-sm" | "icon-lg"
> = {
  default: "icon",
  xs: "icon-xs",
  sm: "icon-sm",
  lg: "icon-lg",
};

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  errorLabel = "Copy failed",
  resetDelayMs = 2000,
  size = "sm",
  iconOnly = false,
  onCopy,
  onCopySuccess,
  onCopyError,
  status: controlledStatus,
  className,
  disabled,
  ...props
}: CopyButtonProps) {
  const { status, currentLabel, announcement, handleCopy } = useCopyAction({
    value,
    label,
    copiedLabel,
    errorLabel,
    resetDelayMs,
    disabled,
    status: controlledStatus,
    onCopy,
    onCopySuccess,
    onCopyError,
  });

  const isCopying = status === "copying";

  return (
    <Button
      type="button"
      variant={status === "error" ? "destructive" : "outline"}
      size={iconOnly ? ICON_ONLY_SIZE_MAP[size] : size}
      disabled={disabled}
      aria-disabled={isCopying || undefined}
      onClick={handleCopy}
      data-status={status}
      aria-label={currentLabel}
      className={cn(
        "min-w-0 max-w-full transition-colors duration-150 motion-reduce:transition-none",
        status === "copied" &&
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-700 dark:text-emerald-300 dark:hover:text-emerald-300",
        isCopying && "pointer-events-none opacity-80",
        className,
      )}
      {...props}
    >
      {isCopying ? (
        <Loader2
          className="size-3.5 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
      ) : status === "copied" ? (
        <Check className="size-3.5" aria-hidden="true" />
      ) : status === "error" ? (
        <AlertCircle className="size-3.5" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
      {iconOnly ? null : <span className="truncate">{currentLabel}</span>}
      <span className="sr-only" aria-live="polite" role="status">
        {announcement}
      </span>
    </Button>
  );
}
