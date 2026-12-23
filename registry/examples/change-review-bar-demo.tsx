"use client";

import * as React from "react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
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
      <div className="rounded-xl border bg-card/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
          <div>
            <p className="text-sm font-medium text-foreground">
              Workspace Billing
            </p>
            <p className="text-xs text-muted-foreground">
              Modify any setting below, then revert individual rows or save.
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            INV-2026-0842
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-muted-foreground">
              Plan
            </span>
            <select
              value={draft.plan}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, plan: event.target.value }))
              }
              className="h-8 w-full rounded-lg border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="Pro Monthly">Pro Monthly</option>
              <option value="Team Annual">Team Annual</option>
              <option value="Enterprise">Enterprise</option>
            </select>
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-muted-foreground">
              Seats
            </span>
            <input
              type="number"
              min={1}
              max={500}
              value={draft.seats}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                if (!Number.isNaN(parsed) && parsed >= 1) {
                  setDraft((prev) => ({ ...prev, seats: parsed }));
                }
              }}
              className="h-8 w-full rounded-lg border bg-background px-2.5 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-xs font-medium text-muted-foreground">
              Payment terms
            </span>
            <select
              value={draft.billing.terms}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  billing: { ...prev.billing, terms: event.target.value },
                }))
              }
              className="h-8 w-full rounded-lg border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 45">Net 45</option>
            </select>
          </label>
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
