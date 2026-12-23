"use client";

import * as React from "react";
import {
  useComponentDoc,
  type PrimitiveBase,
} from "@/components/component-doc-provider";
import { HighlightedCode } from "@/components/highlighted-code";
import { getInstallCommand } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/components/copy-button";

const PACKAGE_MANAGERS = ["npm", "pnpm", "yarn", "bun"] as const;

export function InstallTabs({
  componentName,
  dependenciesByPrimitive,
  sources,
}: {
  componentName: string;
  dependenciesByPrimitive: Record<PrimitiveBase, string>;
  sources: Record<PrimitiveBase, string>;
}) {
  const { primitive } = useComponentDoc();
  const [mode, setMode] = React.useState<"command" | "manual">("command");
  const [pm, setPm] = React.useState<(typeof PACKAGE_MANAGERS)[number]>("pnpm");

  const registryItemName =
    primitive === "base" ? componentName : `${componentName}-${primitive}`;
  const command = getInstallCommand(registryItemName, pm);
  const dependencies = dependenciesByPrimitive[primitive];
  const sourceCode = sources[primitive];

  return (
    <div className="not-prose my-4 space-y-3">
      <div className="flex items-center gap-5 border-b pb-2">
        <button
          type="button"
          onClick={() => setMode("command")}
          className={cn(
            "-mb-[9px] border-b-2 pb-2 text-sm font-medium transition-colors",
            mode === "command"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Command
        </button>
        <button
          type="button"
          onClick={() => setMode("manual")}
          className={cn(
            "-mb-[9px] border-b-2 pb-2 text-sm font-medium transition-colors",
            mode === "manual"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Manual
        </button>
      </div>

      {mode === "command" ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
            <div className="flex items-center gap-1">
              {PACKAGE_MANAGERS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPm(item)}
                  className={cn(
                    "rounded-md px-2 py-0.5 font-mono text-xs transition-colors",
                    pm === item
                      ? "bg-background font-medium text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <CopyButton
              value={command}
              label="Copy"
              copiedLabel="Copied"
              size="xs"
            />
          </div>
          <HighlightedCode
            code={command}
            lang="bash"
            maxHeightClassName="max-h-32"
          />
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-foreground">
                1. Install dependencies
              </p>
              <CopyButton
                value={`pnpm add ${dependencies}`}
                label="Copy"
                copiedLabel="Copied"
                size="xs"
              />
            </div>
            <div className="overflow-hidden rounded-lg border bg-background">
              <HighlightedCode
                code={`pnpm add ${dependencies}`}
                lang="bash"
                maxHeightClassName="max-h-24"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-foreground">
                2. Copy component source to{" "}
                <code className="font-mono">
                  components/{componentName}.tsx
                </code>
              </p>
              <CopyButton
                value={sourceCode}
                label="Copy source"
                copiedLabel="Copied"
                size="xs"
              />
            </div>
            <div className="overflow-hidden rounded-lg border bg-background">
              <HighlightedCode
                code={sourceCode}
                lang="tsx"
                lineNumbers
                maxHeightClassName="max-h-72"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
