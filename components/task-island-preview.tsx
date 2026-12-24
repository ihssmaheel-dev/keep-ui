import type { PrimitiveBase } from "@/components/component-doc-provider";
import { TaskIslandPreviewClient } from "@/components/task-island-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function TaskIslandPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/task-island.tsx"),
    radix: readRegistrySource("components/radix/task-island.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/task-island.tsx"),
  };
  return <TaskIslandPreviewClient sources={sources} />;
}
