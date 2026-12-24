import type { PrimitiveBase } from "@/components/component-doc-provider";
import { PasteToFormPreviewClient } from "@/components/paste-to-form-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function PasteToFormPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/paste-to-form.tsx"),
    radix: readRegistrySource("components/radix/paste-to-form.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/paste-to-form.tsx"),
  };
  return <PasteToFormPreviewClient sources={sources} />;
}
