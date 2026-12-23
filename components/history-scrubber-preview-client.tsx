"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { HistoryScrubberDemo } from "@/registry/examples/history-scrubber-demo";

export function HistoryScrubberPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="History Scrubber"
      componentName="history-scrubber"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <HistoryScrubberDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
