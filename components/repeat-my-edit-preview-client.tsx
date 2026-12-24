"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { RepeatMyEditDemo } from "@/registry/examples/repeat-my-edit-demo";

export function RepeatMyEditPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Repeat My Edit"
      componentName="repeat-my-edit"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <RepeatMyEditDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
