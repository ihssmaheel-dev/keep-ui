import type { PrimitiveBase } from "@/components/component-doc-provider";
import { ChangeReviewBarPreviewClient } from "@/components/change-review-bar-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function ChangeReviewBarPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/change-review-bar.tsx"),
    radix: readRegistrySource("components/radix/change-review-bar.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/change-review-bar.tsx"),
  };
  return <ChangeReviewBarPreviewClient sources={sources} />;
}
