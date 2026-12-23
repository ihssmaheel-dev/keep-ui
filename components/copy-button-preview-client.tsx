"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { CopyButtonDemo } from "@/registry/examples/copy-button-demo";

export function CopyButtonPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Copy Button"
      componentName="copy-button"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <CopyButtonDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
