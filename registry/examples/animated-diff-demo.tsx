"use client";

import * as React from "react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import { AnimatedDiff as BaseAnimatedDiff } from "@/registry/components/animated-diff";
import { AnimatedDiff as RadixAnimatedDiff } from "@/registry/components/radix/animated-diff";
import { AnimatedDiff as UISdkAnimatedDiff } from "@/registry/components/ui-sdk/animated-diff";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

const SNAPSHOTS = [
  {
    id: "baseline",
    label: "No changes",
    after: {
      plan: "Pro Monthly",
      seats: 12,
      billing: { terms: "Net 15", currency: "USD" },
      total: "$940.00",
    },
  },
  {
    id: "upgrade",
    label: "Upgrade to Team",
    after: {
      plan: "Team Annual",
      seats: 18,
      billing: { terms: "Net 30", currency: "USD" },
      total: "$1,426.00",
      prioritySupport: true,
    },
  },
  {
    id: "discount",
    label: "Apply 15% credit",
    after: {
      plan: "Team Annual",
      seats: 18,
      billing: { terms: "Net 30", currency: "USD" },
      total: "$1,212.10",
      creditCode: "SPRING15",
    },
  },
] as const;

const BASE_INVOICE = SNAPSHOTS[0].after;

export function AnimatedDiffDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [selectedId, setSelectedId] = React.useState<string>("upgrade");

  const activeSnapshot =
    scenario === "success"
      ? SNAPSHOTS[2]
      : SNAPSHOTS.find((s) => s.id === selectedId) ?? SNAPSHOTS[1];

  const DiffComponent =
    primitive === "radix"
      ? RadixAnimatedDiff
      : primitive === "ui-sdk"
        ? UISdkAnimatedDiff
        : BaseAnimatedDiff;

  return (
    <div className="w-full max-w-xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Proposed invoice update
        </span>
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Choose invoice snapshot"
        >
          {SNAPSHOTS.map((snap) => (
            <Button
              key={snap.id}
              type="button"
              size="xs"
              variant={activeSnapshot.id === snap.id ? "default" : "outline"}
              disabled={scenario === "loading"}
              onClick={() => setSelectedId(snap.id)}
            >
              {snap.label}
            </Button>
          ))}
        </div>
      </div>

      {scenario === "error" ? (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-800 dark:text-red-300"
        >
          Could not fetch latest server baseline. Showing last local snapshot so
          pending edits are not lost.
        </div>
      ) : null}

      {scenario === "loading" ? (
        <div className="rounded-xl border bg-card p-4 text-xs text-muted-foreground">
          Comparing draft against committed invoice baseline...
        </div>
      ) : (
        <DiffComponent
          title="INV-2026-0842"
          before={BASE_INVOICE}
          after={activeSnapshot.after}
          defaultMode="inline"
          showModeToggle
        />
      )}
    </div>
  );
}
