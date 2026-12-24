import type { PrimitiveBase } from "@/components/component-doc-provider";
import { RepeatMyEditPreviewClient } from "@/components/repeat-my-edit-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function RepeatMyEditPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/repeat-my-edit.tsx"),
    radix: readRegistrySource("components/radix/repeat-my-edit.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/repeat-my-edit.tsx"),
  };
  return <RepeatMyEditPreviewClient sources={sources} />;
}
