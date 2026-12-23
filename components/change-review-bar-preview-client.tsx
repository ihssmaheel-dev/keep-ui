"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { ChangeReviewBarDemo } from "@/registry/examples/change-review-bar-demo";

export function ChangeReviewBarPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Change Review Bar"
      componentName="change-review-bar"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <ChangeReviewBarDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
