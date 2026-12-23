"use client";

import * as React from "react";

export type CopyStatus = "idle" | "copying" | "copied" | "error";

export interface UseCopyActionOptions {
  value: string;
  label?: string;
  copiedLabel?: string;
  errorLabel?: string;
  resetDelayMs?: number;
  disabled?: boolean;
  status?: CopyStatus;
  onCopy?: (value: string) => void | Promise<void>;
  onCopySuccess?: (value: string) => void;
  onCopyError?: (error: unknown) => void;
}

export function useCopyAction({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  errorLabel = "Copy failed",
  resetDelayMs = 2000,
  disabled = false,
  status: controlledStatus,
  onCopy,
  onCopySuccess,
  onCopyError,
}: UseCopyActionOptions) {
  const [internalStatus, setInternalStatus] =
    React.useState<CopyStatus>("idle");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = React.useRef(true);

  const status = controlledStatus ?? internalStatus;

  const clearResetTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearResetTimer();
    };
  }, [clearResetTimer]);

  const scheduleReset = React.useCallback(() => {
    clearResetTimer();
    if (resetDelayMs <= 0) return;
    timerRef.current = setTimeout(() => {
      if (mountedRef.current) {
        setInternalStatus("idle");
      }
    }, resetDelayMs);
  }, [clearResetTimer, resetDelayMs]);

  async function handleCopy() {
    if (status === "copying" || disabled) return;

    clearResetTimer();
    if (controlledStatus === undefined) {
      setInternalStatus("copying");
    }

    try {
      if (onCopy) {
        await onCopy(value);
      } else {
        if (
          typeof navigator === "undefined" ||
          !navigator.clipboard?.writeText
        ) {
          throw new Error("Clipboard API is unavailable in this context.");
        }
        await navigator.clipboard.writeText(value);
      }

      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setInternalStatus("copied");
        scheduleReset();
      }
      onCopySuccess?.(value);
    } catch (error) {
      if (!mountedRef.current) return;
      if (controlledStatus === undefined) {
        setInternalStatus("error");
        scheduleReset();
      }
      onCopyError?.(error);
    }
  }

  const currentLabel =
    status === "copying"
      ? "Copying..."
      : status === "copied"
        ? copiedLabel
        : status === "error"
          ? errorLabel
          : label;

  const announcement =
    status === "copied"
      ? `${copiedLabel}.`
      : status === "error"
        ? `${errorLabel}. Try copying manually.`
        : "";

  return {
    status,
    currentLabel,
    announcement,
    handleCopy,
  };
}
