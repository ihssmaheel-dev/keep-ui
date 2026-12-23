"use client";

import * as React from "react";
import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCopyAction, type CopyStatus } from "@/hooks/use-copy-action";

export type { CopyStatus };

export interface CopyButtonProps
  extends Omit<React.ComponentProps<typeof Button>, "onClick" | "onCopy"> {
  /** Text value written to the clipboard on activation. */
  value: string;
  /** Default label shown while idle. */
  label?: string;
  /** Label shown after a successful copy. */
  copiedLabel?: string;
  /** Label shown when copying fails. */
  errorLabel?: string;
  /** Duration in ms before copied or error feedback resets to idle. */
  resetDelayMs?: number;
  /** Optional async copy handler; defaults to navigator.clipboard.writeText. */
  onCopy?: (value: string) => void | Promise<void>;
  /** Callback fired after a successful copy. */
  onCopySuccess?: (value: string) => void;
  /** Callback fired if copying fails. */
  onCopyError?: (error: unknown) => void;
  /** Controlled status override for previews or external state machines. */
  status?: CopyStatus;
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  errorLabel = "Copy failed",
  resetDelayMs = 2000,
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

  return (
    <>
      <Button
        type="button"
        variant={status === "error" ? "destructive" : "outline"}
        size="sm"
        disabled={disabled || status === "copying"}
        onClick={handleCopy}
        data-status={status}
        aria-label={currentLabel}
        className={cn(
          "min-w-0 max-w-full transition-colors duration-150 motion-reduce:transition-none",
          className,
        )}
        {...props}
      >
        {status === "copying" ? (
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
        <span className="truncate">{currentLabel}</span>
      </Button>
      <span className="sr-only" aria-live="polite" role="status">
        {announcement}
      </span>
    </>
  );
}
