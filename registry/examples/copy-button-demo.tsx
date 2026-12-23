"use client";

import * as React from "react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import {
  CopyButton as BaseCopyButton,
  type CopyStatus,
} from "@/registry/components/copy-button";
import { CopyButton as RadixCopyButton } from "@/registry/components/radix/copy-button";
import { CopyButton as UISdkCopyButton } from "@/registry/components/ui-sdk/copy-button";

export type DemoScenario = "default" | "loading" | "error" | "success";

export interface CopyButtonDemoProps {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}

export function CopyButtonDemo({
  scenario = "default",
  primitive = "base",
}: CopyButtonDemoProps) {
  const [lastOutcome, setLastOutcome] = React.useState<string>(
    "Ready to copy invoice reference.",
  );

  const invoiceRef = "INV-2026-0842";

  const forcedStatus: CopyStatus | undefined =
    scenario === "loading"
      ? "copying"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "copied"
          : undefined;

  async function handleCopy(value: string) {
    if (scenario === "error") {
      throw new Error("Clipboard permission denied.");
    }
    if (scenario === "loading") {
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
    }
  }

  const CopyComponent =
    primitive === "radix"
      ? RadixCopyButton
      : primitive === "ui-sdk"
        ? UISdkCopyButton
        : BaseCopyButton;

  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-lg border bg-card p-4 text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            Invoice reference
          </p>
          <p className="truncate font-mono text-sm font-medium">{invoiceRef}</p>
        </div>
        <CopyComponent
          value={invoiceRef}
          label="Copy ID"
          copiedLabel="Copied ID"
          status={forcedStatus}
          onCopy={handleCopy}
          onCopySuccess={(copied) =>
            setLastOutcome(`Copied ${copied} to clipboard.`)
          }
          onCopyError={() =>
            setLastOutcome(
              "Clipboard blocked. Value remains visible for manual copy.",
            )
          }
        />
      </div>
      <p className="text-xs text-muted-foreground">{lastOutcome}</p>
    </div>
  );
}
