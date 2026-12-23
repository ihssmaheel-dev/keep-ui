"use client";

import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import {
  Check,
  ChevronDown,
  Monitor,
  RotateCcw,
  Smartphone,
} from "lucide-react";
import {
  STYLE_PRESETS,
  useComponentDoc,
  type PrimitiveBase,
  type StylePreset,
} from "@/components/component-doc-provider";
import { HighlightedCode } from "@/components/highlighted-code";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/components/copy-button";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

export interface DemoShellProps {
  title: string;
  componentName: string;
  sources: Record<PrimitiveBase, string>;
  children: (ctx: {
    scenario: DemoScenario;
    primitive: PrimitiveBase;
    resetKey: number;
  }) => React.ReactNode;
}

const SCENARIOS: { id: DemoScenario; label: string }[] = [
  { id: "default", label: "Interactive" },
  { id: "loading", label: "Loading" },
  { id: "error", label: "Error" },
  { id: "success", label: "Success" },
];

export function DemoShell({
  title,
  componentName,
  sources,
  children,
}: DemoShellProps) {
  const { primitive, stylePreset, setStylePreset } = useComponentDoc();
  const [scenario, setScenario] = React.useState<DemoScenario>("default");
  const [viewport, setViewport] = React.useState<"desktop" | "mobile">(
    "desktop",
  );
  const [activeTab, setActiveTab] = React.useState<"preview" | "code">(
    "preview",
  );
  const [resetKey, setResetKey] = React.useState(0);

  const activeSource = sources[primitive] ?? sources.base;
  const activeStyleLabel =
    STYLE_PRESETS.find((s) => s.id === stylePreset)?.label ?? "Luma";

  function handleReset() {
    setScenario("default");
    setResetKey((k) => k + 1);
  }

  return (
    <section
      aria-label={`${title} demo`}
      className="not-prose my-4 overflow-hidden rounded-xl border bg-card text-card-foreground"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5">
        <div
          className="inline-flex items-center gap-1"
          role="tablist"
          aria-label="Preview or source code"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "preview"}
            onClick={() => setActiveTab("preview")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === "preview"
                ? "border bg-muted/70 text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Preview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "code"}
            onClick={() => setActiveTab("code")}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activeTab === "code"
                ? "border bg-muted/70 text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Code
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <Menu.Root>
            <Menu.Trigger
              aria-label={`Style preset: ${activeStyleLabel}`}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{activeStyleLabel}</span>
              <ChevronDown
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end" sideOffset={6} className="z-50">
                <Menu.Popup className="min-w-36 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
                  <Menu.RadioGroup
                    value={stylePreset}
                    onValueChange={(val) => setStylePreset(val as StylePreset)}
                  >
                    {STYLE_PRESETS.map((preset) => (
                      <Menu.RadioItem
                        key={preset.id}
                        value={preset.id}
                        closeOnClick
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-xs font-medium outline-none select-none data-[highlighted]:bg-muted"
                      >
                        <span>{preset.label}</span>
                        <Menu.RadioItemIndicator>
                          <Check className="size-3.5" aria-hidden="true" />
                        </Menu.RadioItemIndicator>
                      </Menu.RadioItem>
                    ))}
                  </Menu.RadioGroup>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>

          <Button
            type="button"
            variant={viewport === "mobile" ? "secondary" : "ghost"}
            size="icon-xs"
            aria-label={
              viewport === "mobile"
                ? "Switch preview to desktop width"
                : "Switch preview to 320px mobile width"
            }
            onClick={() =>
              setViewport((v) => (v === "desktop" ? "mobile" : "desktop"))
            }
          >
            {viewport === "mobile" ? (
              <Monitor className="size-3.5" />
            ) : (
              <Smartphone className="size-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Reset demo"
            onClick={handleReset}
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </div>

      {activeTab === "preview" ? (
        <div
          data-preview-style={stylePreset}
          className="flex flex-col justify-between bg-background text-foreground transition-colors duration-150"
        >
          <div className="flex min-h-[340px] items-center justify-center p-6 sm:p-10">
            <div
              key={`${primitive}-${resetKey}`}
              className={cn(
                "flex w-full justify-center transition-[max-width] duration-200 motion-reduce:transition-none",
                viewport === "mobile"
                  ? "max-w-[320px] rounded-lg border border-dashed p-3"
                  : "max-w-xl",
              )}
            >
              {children({ scenario, primitive, resetKey })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/20 px-3 py-2">
            <div
              className="flex flex-wrap items-center gap-1"
              role="group"
              aria-label="State presets"
            >
              {SCENARIOS.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant={scenario === item.id ? "secondary" : "ghost"}
                  size="xs"
                  onClick={() => setScenario(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              {primitive === "base"
                ? "@base-ui/react"
                : primitive === "radix"
                  ? "radix-ui"
                  : "@ui-sdk/react"}{" "}
              · {activeStyleLabel}
            </span>
          </div>
        </div>
      ) : (
        <div className="bg-background">
          <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2">
            <span className="font-mono text-xs text-muted-foreground">
              components/{componentName}.tsx ({primitive})
            </span>
            <CopyButton
              value={activeSource}
              label="Copy source"
              copiedLabel="Copied source"
              size="xs"
            />
          </div>
          <HighlightedCode
            code={activeSource}
            lang="tsx"
            lineNumbers
            maxHeightClassName="max-h-96"
          />
        </div>
      )}
    </section>
  );
}
