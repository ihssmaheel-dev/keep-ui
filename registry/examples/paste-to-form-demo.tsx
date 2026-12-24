"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import { PasteToForm as BasePasteToForm } from "@/registry/components/paste-to-form";
import { PasteToForm as RadixPasteToForm } from "@/registry/components/radix/paste-to-form";
import { PasteToForm as UISdkPasteToForm } from "@/registry/components/ui-sdk/paste-to-form";
import type { PasteTargetField } from "@/registry/lib/paste-to-form";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

const SAMPLE_PASTE = [
  "Client: Northwind Logistics",
  "ap@northwind.example",
  "+1 (415) 555-0192",
  "2026-12-31",
  "Attn: Expedite Q4 renewal",
].join("\n");

export function PasteToFormDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [formState, setFormState] = React.useState({
    company: "Northwind Co.",
    billingEmail: "",
    backupEmail: "",
    phone: "",
    dueDate: "",
  });
  const [rawText, setRawText] = React.useState(SAMPLE_PASTE);
  const [note, setNote] = React.useState(
    "Emails are flagged ambiguous because two email fields exist — pick the target before applying.",
  );

  const PasteComponent =
    primitive === "radix"
      ? RadixPasteToForm
      : primitive === "ui-sdk"
        ? UISdkPasteToForm
        : BasePasteToForm;

  const targetFields: PasteTargetField[] = [
    {
      name: "company",
      label: "Company",
      aliases: ["client", "organization"],
      currentValue: formState.company,
    },
    {
      name: "billingEmail",
      label: "Billing email",
      kind: "email",
      currentValue: formState.billingEmail,
    },
    {
      name: "backupEmail",
      label: "Backup email",
      kind: "email",
      currentValue: formState.backupEmail,
    },
    {
      name: "phone",
      label: "Phone",
      kind: "phone",
      currentValue: formState.phone,
    },
    {
      name: "dueDate",
      label: "Due date",
      kind: "date",
      currentValue: formState.dueDate,
    },
  ];

  const controlledStatus =
    scenario === "loading"
      ? "applying"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "applied"
          : undefined;

  return (
    <div className="w-full max-w-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{note}</span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => {
            setFormState({
              company: "Northwind Co.",
              billingEmail: "",
              backupEmail: "",
              phone: "",
              dueDate: "",
            });
            setRawText(SAMPLE_PASTE);
            setNote(
              "Reset pasted text and form fields cleanly.",
            );
          }}
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Reset sample
        </Button>
      </div>

      <PasteComponent
        fields={targetFields}
        pastedText={rawText}
        onPastedTextChange={setRawText}
        status={controlledStatus}
        errorMessage="Server validation rejected dueDate outside current fiscal year."
        onApply={async (values, meta) => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          setFormState((prev) => ({ ...prev, ...values }));
          setNote(
            `Applied ${meta.acceptedCount} mapped fields (${meta.unmatchedLines.length} unmatched kept visible).`,
          );
        }}
      />

      <div className="rounded-xl border bg-card/60 p-3.5">
        <p className="mb-2 text-xs font-medium text-foreground">
          Live form values
        </p>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Company</dt>
            <dd className="font-mono text-foreground">{formState.company || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Phone</dt>
            <dd className="font-mono text-foreground">{formState.phone || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Billing email</dt>
            <dd className="font-mono text-foreground">
              {formState.billingEmail || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Due date</dt>
            <dd className="font-mono text-foreground">{formState.dueDate || "—"}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
