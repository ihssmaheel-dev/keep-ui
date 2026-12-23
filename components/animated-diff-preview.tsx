import type { PrimitiveBase } from "@/components/component-doc-provider";
import { AnimatedDiffPreviewClient } from "@/components/animated-diff-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function AnimatedDiffPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/animated-diff.tsx"),
    radix: readRegistrySource("components/radix/animated-diff.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/animated-diff.tsx"),
  };
  return <AnimatedDiffPreviewClient sources={sources} />;
}
