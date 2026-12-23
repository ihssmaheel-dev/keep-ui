"use client";

import * as React from "react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import {
  HistoryScrubber as BaseHistoryScrubber,
  type HistoryRevision,
} from "@/registry/components/history-scrubber";
import { HistoryScrubber as RadixHistoryScrubber } from "@/registry/components/radix/history-scrubber";
import { HistoryScrubber as UISdkHistoryScrubber } from "@/registry/components/ui-sdk/history-scrubber";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

const DEMO_REVISIONS: HistoryRevision<Record<string, unknown>>[] = [
  {
    id: "v1",
    label: "v1",
    author: "Ada Malin",
    timestamp: "Dec 20, 09:00 UTC",
    summary: "Created Pro invoice baseline",
    snapshot: {
      plan: "Pro Monthly",
      seats: 12,
      billing: { terms: "Net 15", currency: "USD" },
      total: "$940.00",
    },
  },
  {
    id: "v2",
    label: "v2",
    author: "Jun Seo",
    timestamp: "Dec 21, 14:15 UTC",
    summary: "Upgraded seat pack to Team Annual",
    snapshot: {
      plan: "Team Annual",
      seats: 18,
      billing: { terms: "Net 15", currency: "USD" },
      total: "$1,426.00",
    },
  },
  {
    id: "v3",
    label: "v3",
    author: "Kemi Ojo",
    timestamp: "Dec 22, 11:30 UTC",
    summary: "Adjusted payment terms to Net 30",
    snapshot: {
      plan: "Team Annual",
      seats: 18,
      billing: { terms: "Net 30", currency: "USD" },
      total: "$1,426.00",
    },
  },
  {
    id: "v4",
    label: "v4",
    author: "Rio Tanaka",
    timestamp: "Dec 23, 08:45 UTC",
    summary: "Applied 15% annual renewal credit",
    snapshot: {
      plan: "Team Annual",
      seats: 18,
      billing: { terms: "Net 30", currency: "USD" },
      total: "$1,212.10",
      creditCode: "SPRING15",
    },
  },
];

export function HistoryScrubberDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [selectedIndex, setSelectedIndex] = React.useState(2);

  const Scrubber =
    primitive === "radix"
      ? RadixHistoryScrubber
      : primitive === "ui-sdk"
        ? UISdkHistoryScrubber
        : BaseHistoryScrubber;

  const controlledStatus =
    scenario === "loading"
      ? "restoring"
      : scenario === "error"
        ? "error"
        : scenario === "success"
          ? "restored"
          : undefined;

  return (
    <div className="w-full max-w-xl">
      <Scrubber
        title="Invoice INV-2026-0842"
        revisions={DEMO_REVISIONS}
        value={selectedIndex}
        onValueChange={(idx) => setSelectedIndex(idx)}
        showPlayback
        status={controlledStatus}
        errorMessage={
          scenario === "error"
            ? "Could not restore this snapshot because newer billing charges already settled."
            : undefined
        }
        onRestore={async () => {
          await new Promise((resolve) => setTimeout(resolve, 450));
        }}
      />
    </div>
  );
}
