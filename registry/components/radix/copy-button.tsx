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
        icon: "size-8",
        "icon-xs": "size-6 rounded-[min(var(--radius-md),10px)]",
        "icon-sm": "size-7 rounded-[min(var(--radius-md),12px)]",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "sm",
    },
  },
);

export type CopyButtonSize = "default" | "xs" | "sm" | "lg";

const ICON_ONLY_SIZE_MAP: Record<
  CopyButtonSize,
  "icon" | "icon-xs" | "icon-sm" | "icon-lg"
> = {
  default: "icon",
  xs: "icon-xs",
  sm: "icon-sm",
  lg: "icon-lg",
};

export interface CopyButtonProps
  extends Omit<
      React.ButtonHTMLAttributes<HTMLButtonElement>,
      "onClick" | "onCopy"
    >,
    Omit<VariantProps<typeof copyButtonVariants>, "variant" | "size"> {
  asChild?: boolean;
  value: string;
  label?: string;
  copiedLabel?: string;
  errorLabel?: string;
  resetDelayMs?: number;
  size?: CopyButtonSize;
  iconOnly?: boolean;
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
  size = "sm",
  iconOnly = false,
  onCopy,
  onCopySuccess,
  onCopyError,
  status: controlledStatus,
  className,
  disabled,
  children,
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
  const resolvedSize = iconOnly ? ICON_ONLY_SIZE_MAP[size] : size;
  const sharedClassName = cn(
    copyButtonVariants({
      variant: status === "error" ? "destructive" : "outline",
      size: resolvedSize,
    }),
    "min-w-0 max-w-full",
    status === "copied" &&
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-700 dark:text-emerald-300 dark:hover:text-emerald-300",
    isCopying && "pointer-events-none opacity-80",
    className,
  );

  if (asChild && React.isValidElement(children)) {
    return (
      <Slot.Root
        onClick={handleCopy}
        data-slot="copy-button"
        data-status={status}
        aria-label={currentLabel}
        aria-disabled={disabled || isCopying || undefined}
        className={sharedClassName}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={isCopying || undefined}
      onClick={handleCopy}
      data-slot="copy-button"
      data-status={status}
      aria-label={currentLabel}
      className={sharedClassName}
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
    </button>
  );
}
