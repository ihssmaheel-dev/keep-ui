"use client";

import * as React from "react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import { ChangeReviewBar as BaseChangeReviewBar } from "@/registry/components/change-review-bar";
import { ChangeReviewBar as RadixChangeReviewBar } from "@/registry/components/radix/change-review-bar";
import { ChangeReviewBar as UISdkChangeReviewBar } from "@/registry/components/ui-sdk/change-review-bar";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

interface AccountDraft extends Record<string, unknown> {
  plan: string;
  seats: number;
  billing: {
    terms: string;
    autoRenew: boolean;
  };
}

const BASELINE_ACCOUNT: AccountDraft = {
  plan: "Pro Monthly",
  seats: 12,
  billing: {
    terms: "Net 15",
    autoRenew: true,
  },
};

const INITIAL_EDITS: AccountDraft = {
  plan: "Team Annual",
  seats: 18,
  billing: {
    terms: "Net 30",
    autoRenew: true,
  },
};

export function ChangeReviewBarDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [baseline, setBaseline] = React.useState<AccountDraft>(BASELINE_ACCOUNT);
  const [draft, setDraft] = React.useState<AccountDraft>(INITIAL_EDITS);

  const BarComponent =
    primitive === "radix"
      ? RadixChangeReviewBar
      : primitive === "ui-sdk"
        ? UISdkChangeReviewBar
        : BaseChangeReviewBar;

  const controlledStatus =
    scenario === "loading"
      ? "saving"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "saved"
          : undefined;

  return (
    <div className="w-full max-w-xl space-y-4">
      <div className="rounded-xl border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div>
            <p className="text-xs font-medium text-foreground">
              Workspace Billing · INV-2026-0842
            </p>
            <p className="text-[11px] text-muted-foreground">
              Edit fields below, inspect the diff, or revert individual changes.
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-muted-foreground">
              Plan
            </span>
            <div className="flex flex-wrap gap-1">
              {(["Pro Monthly", "Team Annual"] as const).map((plan) => (
                <Button
                  key={plan}
                  type="button"
                  size="xs"
                  variant={draft.plan === plan ? "default" : "outline"}
                  onClick={() => setDraft((prev) => ({ ...prev, plan }))}
                >
                  {plan === "Pro Monthly" ? "Pro" : "Team"}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-muted-foreground">
              Seats ({draft.seats})
            </span>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    seats: Math.max(1, prev.seats - 2),
                  }))
                }
              >
                -2 seats
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, seats: prev.seats + 2 }))
                }
              >
                +2 seats
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-muted-foreground">
              Payment terms
            </span>
            <div className="flex flex-wrap gap-1">
              {(["Net 15", "Net 30"] as const).map((terms) => (
                <Button
                  key={terms}
                  type="button"
                  size="xs"
                  variant={draft.billing.terms === terms ? "default" : "outline"}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      billing: { ...prev.billing, terms },
                    }))
                  }
                >
                  {terms}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <BarComponent
        position="inline"
        defaultExpanded
        title="Invoice updates"
        before={baseline}
        after={draft}
        status={controlledStatus}
        errorMessage={
          scenario === "error"
            ? "Network timeout while saving. Unsaved edits stay intact so you can retry."
            : undefined
        }
        fieldLabels={{
          plan: "Plan",
          seats: "Seats",
          "billing.terms": "Payment terms",
          "billing.autoRenew": "Auto-renew",
        }}
        onRevertField={(_key, _beforeVal, nextAfter) => setDraft(nextAfter)}
        onDiscard={(orig) => setDraft(orig)}
        onSave={async (next) => {
          await new Promise((resolve) => setTimeout(resolve, 450));
          setBaseline(next);
        }}
      />
    </div>
  );
}
