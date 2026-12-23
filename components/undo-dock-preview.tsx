import type { PrimitiveBase } from "@/components/component-doc-provider";
import { UndoDockPreviewClient } from "@/components/undo-dock-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function UndoDockPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/undo-dock.tsx"),
    radix: readRegistrySource("components/radix/undo-dock.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/undo-dock.tsx"),
  };
  return <UndoDockPreviewClient sources={sources} />;
}
