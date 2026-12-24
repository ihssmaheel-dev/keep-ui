"use client";

import * as React from "react";
import { RotateCcw } from "lucide-react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import {
  RepeatMyEdit as BaseRepeatMyEdit,
  type RepeatEditCandidate,
} from "@/registry/components/repeat-my-edit";
import { RepeatMyEdit as RadixRepeatMyEdit } from "@/registry/components/radix/repeat-my-edit";
import { RepeatMyEdit as UISdkRepeatMyEdit } from "@/registry/components/ui-sdk/repeat-my-edit";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

const INITIAL_CANDIDATES: RepeatEditCandidate[] = [
  {
    id: "inv-843",
    label: "INV-2026-0843 · Northwind Corp",
    description: "Same account · Open invoice ($890.00)",
    currentValue: "Net 15",
    matchedBy: "Account match",
    recommended: true,
  },
  {
    id: "inv-844",
    label: "INV-2026-0844 · Northwind Corp",
    description: "Same account · Draft invoice ($1,240.00)",
    currentValue: "Net 15",
    matchedBy: "Account match",
    recommended: true,
  },
  {
    id: "inv-845",
    label: "INV-2026-0845 · Northwind Europe",
    description: "Subsidiary · Closed fiscal period",
    currentValue: "Due on receipt",
    matchedBy: "Region match",
    recommended: false,
  },
];

export function RepeatMyEditDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [candidates, setCandidates] =
    React.useState<RepeatEditCandidate[]>(INITIAL_CANDIDATES);
  const [note, setNote] = React.useState(
    "You changed Payment terms on INV-2026-0842 from Net 15 to Net 30.",
  );

  const RepeatComponent =
    primitive === "radix"
      ? RadixRepeatMyEdit
      : primitive === "ui-sdk"
        ? UISdkRepeatMyEdit
        : BaseRepeatMyEdit;

  const controlledStatus =
    scenario === "loading"
      ? "applying"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "applied"
          : undefined;

  return (
    <div className="w-full max-w-xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{note}</span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => {
            setCandidates(INITIAL_CANDIDATES);
            setNote(
              "You changed Payment terms on INV-2026-0842 from Net 15 to Net 30.",
            );
          }}
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Reset rows
        </Button>
      </div>

      <RepeatComponent
        sourceEdit={{
          field: "paymentTerms",
          fieldLabel: "Payment terms",
          sourceRowLabel: "INV-2026-0842",
          before: "Net 15",
          after: "Net 30",
        }}
        candidates={candidates}
        status={controlledStatus}
        onApply={async (targets) => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          const succeededIds: string[] = [];
          const failed: Array<{ id: string; error: string }> = [];

          for (const target of targets) {
            if (target.id === "inv-845") {
              failed.push({
                id: target.id,
                error: "Fiscal period already closed for Northwind Europe.",
              });
            } else {
              succeededIds.push(target.id);
            }
          }

          setCandidates((prev) =>
            prev.map((c) =>
              succeededIds.includes(c.id) ? { ...c, currentValue: "Net 30" } : c,
            ),
          );
          setNote(
            failed.length > 0
              ? `Updated ${succeededIds.length} rows; ${failed.length} row failed.`
              : `Updated ${succeededIds.length} matching rows to Net 30.`,
          );
          return { succeededIds, failed };
        }}
        onRetryFailed={async (failedTargets) => {
          await new Promise((resolve) => setTimeout(resolve, 350));
          const succeededIds = failedTargets.map((t) => t.id);
          setCandidates((prev) =>
            prev.map((c) =>
              succeededIds.includes(c.id) ? { ...c, currentValue: "Net 30" } : c,
            ),
          );
          setNote("Retried failed row cleanly after period unlock.");
          return { succeededIds, failed: [] };
        }}
      />
    </div>
  );
}
