import type { PrimitiveBase } from "@/components/component-doc-provider";
import { WhatIfFieldPreviewClient } from "@/components/what-if-field-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function WhatIfFieldPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/what-if-field.tsx"),
    radix: readRegistrySource("components/radix/what-if-field.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/what-if-field.tsx"),
  };
  return <WhatIfFieldPreviewClient sources={sources} />;
}
