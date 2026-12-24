import type { PrimitiveBase } from "@/components/component-doc-provider";
import { WhyDisabledPreviewClient } from "@/components/why-disabled-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function WhyDisabledPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/why-disabled.tsx"),
    radix: readRegistrySource("components/radix/why-disabled.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/why-disabled.tsx"),
  };
  return <WhyDisabledPreviewClient sources={sources} />;
}
