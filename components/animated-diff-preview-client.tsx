"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { AnimatedDiffDemo } from "@/registry/examples/animated-diff-demo";

export function AnimatedDiffPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Animated Diff"
      componentName="animated-diff"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <AnimatedDiffDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
