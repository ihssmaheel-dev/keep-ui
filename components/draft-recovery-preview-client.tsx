"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { DraftRecoveryDemo } from "@/registry/examples/draft-recovery-demo";

export function DraftRecoveryPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Draft Recovery"
      componentName="draft-recovery"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <DraftRecoveryDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
