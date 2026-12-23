import type { PrimitiveBase } from "@/components/component-doc-provider";
import { InstallTabs } from "@/components/install-tabs";
import { readRegistrySource } from "@/lib/registry-source";

export function ComponentInstall({
  componentName,
}: {
  componentName: string;
}) {
  const sources: Record<PrimitiveBase, string> = {
    base: readRegistrySource(`components/${componentName}.tsx`),
    radix: readRegistrySource(`components/radix/${componentName}.tsx`),
    "ui-sdk": readRegistrySource(`components/ui-sdk/${componentName}.tsx`),
  };

  const dependenciesByPrimitive: Record<PrimitiveBase, string> = {
    base: "@base-ui/react lucide-react",
    radix: "radix-ui lucide-react",
    "ui-sdk": "@ui-sdk/react lucide-react",
  };

  return (
    <InstallTabs
      componentName={componentName}
      dependenciesByPrimitive={dependenciesByPrimitive}
      sources={sources}
    />
  );
}
