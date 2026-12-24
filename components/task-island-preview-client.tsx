"use client";

import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DemoShell } from "@/components/demo-shell";
import { TaskIslandDemo } from "@/registry/examples/task-island-demo";

export function TaskIslandPreviewClient({
  sources,
}: {
  sources: Record<PrimitiveBase, string>;
}) {
  return (
    <DemoShell
      title="Task Island"
      componentName="task-island"
      sources={sources}
    >
      {({ scenario, primitive }) => (
        <TaskIslandDemo scenario={scenario} primitive={primitive} />
      )}
    </DemoShell>
  );
}
