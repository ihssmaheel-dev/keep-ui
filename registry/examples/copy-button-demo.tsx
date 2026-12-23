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
    "Click any copy trigger to test clipboard feedback.",
  );

  const invoiceRef = "INV-2026-0842";
  const webhookEndpoint = "https://api.example.com/webhooks/keep-ui";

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
    <div className="w-full max-w-lg divide-y divide-border/70 overflow-hidden rounded-xl border bg-card/70 text-card-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Invoice reference
          </p>
          <p className="truncate font-mono text-sm font-medium text-foreground">
            {invoiceRef}
          </p>
        </div>
        <CopyComponent
          value={invoiceRef}
          label="Copy ID"
          copiedLabel="Copied ID"
          status={forcedStatus}
          onCopy={handleCopy}
          onCopySuccess={(copied) =>
            setLastOutcome(`Copied "${copied}" to clipboard.`)
          }
          onCopyError={() =>
            setLastOutcome(
              "Clipboard blocked. Value stays visible so you can copy manually.",
            )
          }
        />
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-muted-foreground">
            Webhook endpoint
          </p>
          <p className="truncate font-mono text-xs text-foreground/85">
            {webhookEndpoint}
          </p>
        </div>
        <CopyComponent
          value={webhookEndpoint}
          label="Copy webhook URL"
          copiedLabel="Copied URL"
          iconOnly
          size="xs"
          status={forcedStatus}
          onCopy={handleCopy}
          onCopySuccess={(copied) =>
            setLastOutcome(`Copied "${copied}" to clipboard.`)
          }
          onCopyError={() =>
            setLastOutcome(
              "Clipboard blocked. Value stays visible so you can copy manually.",
            )
          }
        />
      </div>

      <div className="bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
        {lastOutcome}
      </div>
    </div>
  );
}
