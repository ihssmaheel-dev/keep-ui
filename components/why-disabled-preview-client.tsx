"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { WhyDisabledDemo } from "@/registry/examples/why-disabled-demo";

export function WhyDisabledPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Why Disabled"
      componentName="why-disabled"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <WhyDisabledDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
