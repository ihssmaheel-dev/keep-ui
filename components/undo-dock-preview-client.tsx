"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { UndoDockDemo } from "@/registry/examples/undo-dock-demo";

export function UndoDockPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell title="Undo Dock" componentName="undo-dock" sources={sources}>
      {({ scenario, primitive }) => (
        <UndoDockDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
