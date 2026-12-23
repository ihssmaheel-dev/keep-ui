import type { PrimitiveBase } from "@/components/component-doc-provider";
import { HistoryScrubberPreviewClient } from "@/components/history-scrubber-preview-client";
import { readRegistrySource } from "@/lib/registry-source";

export function HistoryScrubberPreview() {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource("components/history-scrubber.tsx"),
    radix: readRegistrySource("components/radix/history-scrubber.tsx"),
    "ui-sdk": readRegistrySource("components/ui-sdk/history-scrubber.tsx"),
  };
  return <HistoryScrubberPreviewClient sources={sources} />;
}
