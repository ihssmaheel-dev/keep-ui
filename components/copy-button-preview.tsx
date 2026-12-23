import type { PrimitiveBase } from "@/components/component-doc-provider";
import { CopyButtonPreviewClient } from "@/components/copy-button-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function CopyButtonPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/copy-button.tsx"),
    radix: readRegistrySource("components/radix/copy-button.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/copy-button.tsx"),
  };
  return <CopyButtonPreviewClient sources={sources} />;
}
