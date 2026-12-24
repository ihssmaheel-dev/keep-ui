"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { WhatIfFieldDemo } from "@/registry/examples/what-if-field-demo";

export function WhatIfFieldPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="What-If Field"
      componentName="what-if-field"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <WhatIfFieldDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
