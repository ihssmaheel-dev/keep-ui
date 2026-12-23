"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";
import { useCopyAction, type CopyStatus } from "@/hooks/use-copy-action";

export type { CopyStatus };

const copyButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent text-sm font-medium whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
  {
    variants: {
      variant: {
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
      },
      size: {
        default: "h-8 gap-1.5 px-2.5",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem]",
        lg: "h-9 gap-1.5 px-2.5",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "sm",
    },
  },
);

export interface CopyButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onCopy">,
    Omit<VariantProps<typeof copyButtonVariants>, "variant"> {
  asChild?: boolean;
  value: string;
  label?: string;
  copiedLabel?: string;
  errorLabel?: string;
  resetDelayMs?: number;
  onCopy?: (value: string) => void | Promise<void>;
  onCopySuccess?: (value: string) => void;
  onCopyError?: (error: unknown) => void;
  status?: CopyStatus;
}

export function CopyButton({
  asChild = false,
  value,
  label = "Copy",
  copiedLabel = "Copied",
  errorLabel = "Copy failed",
  resetDelayMs = 2000,
  onCopy,
  onCopySuccess,
  onCopyError,
  status: controlledStatus,
  size = "sm",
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

  const Comp = asChild ? Slot.Root : "button";

  return (
    <>
      <Comp
        type={asChild ? undefined : "button"}
        disabled={disabled || status === "copying"}
        onClick={handleCopy}
        data-slot="copy-button"
        data-status={status}
        aria-label={currentLabel}
        className={cn(
          copyButtonVariants({
            variant: status === "error" ? "destructive" : "outline",
            size,
          }),
          "min-w-0 max-w-full",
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
      </Comp>
      <span className="sr-only" aria-live="polite" role="status">
        {announcement}
      </span>
    </>
  );
}
