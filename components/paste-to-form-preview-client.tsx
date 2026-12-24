"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { PasteToFormDemo } from "@/registry/examples/paste-to-form-demo";

export function PasteToFormPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Paste to Form"
      componentName="paste-to-form"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <PasteToFormDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
