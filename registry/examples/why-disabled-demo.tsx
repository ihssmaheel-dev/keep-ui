"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import { WhyDisabled as BaseWhyDisabled } from "@/registry/components/why-disabled";
import { WhyDisabled as RadixWhyDisabled } from "@/registry/components/radix/why-disabled";
import { WhyDisabled as UISdkWhyDisabled } from "@/registry/components/ui-sdk/why-disabled";
import type { WhyDisabledBlocker } from "@/registry/lib/why-disabled";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

export function WhyDisabledDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [taxId, setTaxId] = React.useState("");
  const [billingEmail, setBillingEmail] = React.useState("ap@northwind.example");
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [mode, setMode] = React.useState<"popover" | "inline">("popover");
  const [statusMessage, setStatusMessage] = React.useState(
    "Click the disabled button to inspect blockers and jump directly to a field.",
  );

  const WhyDisabledComponent =
    primitive === "radix"
      ? RadixWhyDisabled
      : primitive === "ui-sdk"
        ? UISdkWhyDisabled
        : BaseWhyDisabled;

  const blockers: WhyDisabledBlocker[] = [
    {
      id: "tax-id",
      label: "Enter a valid VAT / Tax ID",
      targetId: "why-demo-tax-id",
      fieldLabel: "Tax ID",
      satisfied: taxId.trim().length >= 4,
    },
    {
      id: "billing-email",
      label: "Provide a valid billing contact email",
      targetId: "why-demo-email",
      fieldLabel: "Billing email",
      satisfied: billingEmail.includes("@"),
    },
    {
      id: "terms",
      label: "Accept the billing schedule confirmation",
      targetId: "why-demo-terms",
      fieldLabel: "Confirmation",
      satisfied: termsAccepted,
    },
  ];

  const controlledStatus =
    scenario === "loading"
      ? "loading"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "success"
          : undefined;

  function resetDemo() {
    setTaxId("");
    setBillingEmail("ap@northwind.example");
    setTermsAccepted(false);
    setStatusMessage("Reset invoice requirements.");
  }

  function fillAllFields() {
    setTaxId("US-94-281044");
    setBillingEmail("finance@northwind.example");
    setTermsAccepted(true);
    setStatusMessage("All requirements satisfied. Action is now enabled.");
  }

  return (
    <div className="w-full max-w-xl space-y-4">
      <div className="overflow-hidden rounded-xl border bg-card/70">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <div>
            <p className="text-xs font-medium text-foreground">
              Publish invoice INV-2026-0842
            </p>
            <p className="text-[11px] text-muted-foreground">
              Uses aria-disabled so keyboard focus and explanations stay reachable.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                setMode((prev) => (prev === "popover" ? "inline" : "popover"))
              }
            >
              Mode: {mode}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={fillAllFields}
            >
              Satisfy all
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={resetDemo}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor="why-demo-tax-id"
              className="block text-xs font-medium text-foreground"
            >
              Tax ID
            </label>
            <input
              id="why-demo-tax-id"
              type="text"
              placeholder="e.g. US-94-281044"
              value={taxId}
              onChange={(event) => setTaxId(event.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="why-demo-email"
              className="block text-xs font-medium text-foreground"
            >
              Billing email
            </label>
            <input
              id="why-demo-email"
              type="email"
              value={billingEmail}
              onChange={(event) => setBillingEmail(event.target.value)}
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-foreground">
              <input
                id="why-demo-terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(event) => setTermsAccepted(event.target.checked)}
                className="size-3.5 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
              <span>Confirm Net 30 settlement terms with Northwind</span>
            </label>
          </div>
        </div>

        <div className="border-t border-border/70 bg-muted/20 px-4 py-3">
          <WhyDisabledComponent
            label="Publish invoice"
            mode={mode}
            showSatisfied
            blockers={
              scenario === "default"
                ? blockers
                : blockers.map((b) => ({ ...b, satisfied: true }))
            }
            status={controlledStatus}
            errorMessage="Payment gateway returned 502. Retry once upstream recovers."
            onJumpToField={(blocker) =>
              setStatusMessage(`Jumped focus to "${blocker.fieldLabel}".`)
            }
            onAction={async () => {
              await new Promise((resolve) => setTimeout(resolve, 400));
              setStatusMessage("Invoice INV-2026-0842 published.");
            }}
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{statusMessage}</p>
    </div>
  );
}
