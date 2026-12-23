"use client";

import * as React from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import { DraftRecovery as BaseDraftRecovery } from "@/registry/components/draft-recovery";
import { DraftRecovery as RadixDraftRecovery } from "@/registry/components/radix/draft-recovery";
import { DraftRecovery as UISdkDraftRecovery } from "@/registry/components/ui-sdk/draft-recovery";
import type { StoredDraft } from "@/registry/lib/draft-recovery";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

interface WorkspaceBillingForm {
  [key: string]: unknown;
  company: string;
  seats: number;
  billingTerms: string;
  billingEmail: string;
  apiToken: string;
}

const COMMITTED_BASELINE: WorkspaceBillingForm = {
  company: "Northwind Logistics",
  seats: 12,
  billingTerms: "Net 15",
  billingEmail: "ap@northwind.example",
  apiToken: "",
};

const INITIAL_MOCK_DRAFT: StoredDraft<WorkspaceBillingForm> = {
  savedAt: Date.UTC(2026, 11, 23, 12, 40, 0),
  data: {
    company: "Northwind Logistics",
    seats: 24,
    billingTerms: "Net 30",
    billingEmail: "finance@northwind.example",
    apiToken: "",
  },
};

export function DraftRecoveryDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [formValues, setFormValues] =
    React.useState<WorkspaceBillingForm>(COMMITTED_BASELINE);
  const [recoverableDraft, setRecoverableDraft] =
    React.useState<StoredDraft<WorkspaceBillingForm> | null>(
      INITIAL_MOCK_DRAFT,
    );
  const [note, setNote] = React.useState<string>(
    "Edit fields below or seed a mock draft. Secret inputs like API token stay out of drafts.",
  );

  const RecoveryComponent =
    primitive === "radix"
      ? RadixDraftRecovery
      : primitive === "ui-sdk"
        ? UISdkDraftRecovery
        : BaseDraftRecovery;

  const controlledStatus =
    scenario === "loading"
      ? "restoring"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "restored"
          : undefined;

  const draftForScenario =
    scenario === "default"
      ? recoverableDraft
      : recoverableDraft ?? INITIAL_MOCK_DRAFT;

  function seedDraftSnapshot() {
    setRecoverableDraft({
      savedAt: Date.now() - 90 * 1000,
      data: {
        company: "Northwind Enterprise",
        seats: 32,
        billingTerms: "Net 30",
        billingEmail: "invoices@northwind.example",
        apiToken: "",
      },
    });
    setNote("Seeded an unsaved draft from 2m ago (sensitive keys excluded).");
  }

  function resetDemo() {
    setFormValues(COMMITTED_BASELINE);
    setRecoverableDraft(INITIAL_MOCK_DRAFT);
    setNote("Reset form to baseline with mock saved draft ready.");
  }

  return (
    <div className="w-full max-w-xl space-y-4">
      <RecoveryComponent<WorkspaceBillingForm>
        storageKey="keep-ui:demo:billing-form"
        baseline={COMMITTED_BASELINE}
        values={formValues}
        draft={draftForScenario}
        status={controlledStatus}
        errorMessage="Server rejected billing terms because tax ID is missing. Your draft stays preserved."
        hideWhenEmpty={false}
        fieldLabels={{
          company: "Workspace name",
          seats: "Licensed seats",
          billingTerms: "Payment terms",
          billingEmail: "Billing contact",
        }}
        onRestore={async (data) => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          setFormValues((prev) => ({
            ...prev,
            ...data,
            apiToken: prev.apiToken,
          }));
          setRecoverableDraft(null);
          setNote("Restored unsaved draft into form fields.");
        }}
        onDiscard={() => {
          setRecoverableDraft(null);
          setNote("Discarded saved draft.");
        }}
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setRecoverableDraft(null);
          setNote("Saved workspace settings cleanly.");
        }}
        className="overflow-hidden rounded-xl border bg-card/70"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <div>
            <p className="text-xs font-medium text-foreground">
              Workspace billing settings
            </p>
            <p className="text-[11px] text-muted-foreground">
              Passwords and tokens never persist to localStorage.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={seedDraftSnapshot}
            >
              <Sparkles className="size-3" aria-hidden="true" />
              Simulate reload
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={resetDemo}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset form
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor="draft-demo-company"
              className="block text-xs font-medium text-foreground"
            >
              Workspace name
            </label>
            <input
              id="draft-demo-company"
              type="text"
              value={formValues.company}
              onChange={(event) =>
                setFormValues((prev) => ({
                  ...prev,
                  company: event.target.value,
                }))
              }
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="draft-demo-seats"
              className="block text-xs font-medium text-foreground"
            >
              Licensed seats
            </label>
            <input
              id="draft-demo-seats"
              type="number"
              min={1}
              value={formValues.seats}
              onChange={(event) =>
                setFormValues((prev) => ({
                  ...prev,
                  seats: Number(event.target.value) || 1,
                }))
              }
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="draft-demo-terms"
              className="block text-xs font-medium text-foreground"
            >
              Payment terms
            </label>
            <select
              id="draft-demo-terms"
              value={formValues.billingTerms}
              onChange={(event) =>
                setFormValues((prev) => ({
                  ...prev,
                  billingTerms: event.target.value,
                }))
              }
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 45">Net 45</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="draft-demo-email"
              className="block text-xs font-medium text-foreground"
            >
              Billing contact
            </label>
            <input
              id="draft-demo-email"
              type="email"
              value={formValues.billingEmail}
              onChange={(event) =>
                setFormValues((prev) => ({
                  ...prev,
                  billingEmail: event.target.value,
                }))
              }
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label
              htmlFor="draft-demo-token"
              className="block text-xs font-medium text-foreground"
            >
              Signing secret (auto-excluded from drafts)
            </label>
            <input
              id="draft-demo-token"
              type="password"
              placeholder="whsec_••••••••••••••••"
              value={formValues.apiToken}
              onChange={(event) =>
                setFormValues((prev) => ({
                  ...prev,
                  apiToken: event.target.value,
                }))
              }
              className="h-8 w-full rounded-md border border-input bg-background px-2.5 font-mono text-xs text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            />
          </div>
        </div>
      </form>

      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  );
}
