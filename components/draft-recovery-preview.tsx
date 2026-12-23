import type { PrimitiveBase } from "@/components/component-doc-provider";
import { DraftRecoveryPreviewClient } from "@/components/draft-recovery-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function DraftRecoveryPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/draft-recovery.tsx"),
    radix: readRegistrySource("components/radix/draft-recovery.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/draft-recovery.tsx"),
  };
  return <DraftRecoveryPreviewClient sources={sources} />;
}
