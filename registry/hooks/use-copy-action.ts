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

function fallbackExecCopy(value: string): boolean {
  if (typeof document === "undefined" || !document.body) return false;
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";

  document.body.appendChild(textarea);
  const selection = document.getSelection();
  const previousRange =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    return typeof document.execCommand === "function"
      ? document.execCommand("copy")
      : false;
  } finally {
    document.body.removeChild(textarea);
    if (previousRange && selection) {
      selection.removeAllRanges();
      selection.addRange(previousRange);
    }
  }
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
  const copyingRef = React.useRef(false);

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
    if (copyingRef.current || status === "copying" || disabled) return;

    clearResetTimer();
    copyingRef.current = true;
    if (controlledStatus === undefined) {
      setInternalStatus("copying");
    }

    try {
      if (onCopy) {
        await onCopy(value);
      } else if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(value);
      } else if (!fallbackExecCopy(value)) {
        throw new Error("Clipboard API is unavailable in this context.");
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
    } finally {
      copyingRef.current = false;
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
