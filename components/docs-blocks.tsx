"use client";

import * as React from "react";
import { HighlightedCode } from "@/components/highlighted-code";
import { getInstallCommand } from "@/lib/site";
import { cn } from "@/lib/utils";
import { CopyButton } from "@/registry/components/copy-button";

const PACKAGE_MANAGERS = ["npm", "pnpm", "yarn", "bun"] as const;

export function DataAttributesTable({
  data,
}: {
  data: {
    title: string;
    value: string | string[];
  }[];
}) {
  return (
    <div className="not-prose my-4 overflow-x-auto rounded-xl border bg-card">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b bg-muted/40 text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">Data Attribute</th>
            <th className="px-4 py-2.5 font-medium">Values</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((row) => {
            const values = Array.isArray(row.value) ? row.value : [row.value];
            return (
              <tr key={row.title}>
                <td className="px-4 py-2.5 align-top font-mono text-foreground">
                  {row.title}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {values.map((val) => (
                      <code
                        key={val}
                        className="rounded-md border bg-muted/50 px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                      >
                        {val}
                      </code>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function KeyboardShortcutsTable({
  data,
}: {
  data: {
    keys: string[];
    description: string;
  }[];
}) {
  return (
    <div className="not-prose my-4 overflow-x-auto rounded-xl border bg-card">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b bg-muted/40 text-muted-foreground">
            <th className="px-4 py-2.5 font-medium">Key</th>
            <th className="px-4 py-2.5 font-medium">Description</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((row) => (
            <tr key={`${row.keys.join("+")}-${row.description}`}>
              <td className="px-4 py-2.5 align-top whitespace-nowrap">
                <div className="inline-flex flex-wrap items-center gap-1">
                  {row.keys.map((keyName, idx) => (
                    <React.Fragment key={`${keyName}-${idx}`}>
                      {idx > 0 ? (
                        <span
                          className="text-muted-foreground"
                          aria-hidden="true"
                        >
                          +
                        </span>
                      ) : null}
                      <kbd className="inline-flex min-w-6 items-center justify-center rounded-md border bg-background px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground shadow-2xs">
                        {keyName}
                      </kbd>
                    </React.Fragment>
                  ))}
                </div>
              </td>
              <td className="px-4 py-2.5 text-muted-foreground">
                {row.description}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PackageCommand({
  componentName,
  className,
}: {
  componentName: string;
  className?: string;
}) {
  const [pm, setPm] = React.useState<(typeof PACKAGE_MANAGERS)[number]>("pnpm");
  const command = getInstallCommand(componentName, pm);

  return (
    <div
      className={cn(
        "not-prose my-4 overflow-hidden rounded-xl border bg-card",
        className,
      )}
    >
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
          label="Copy CLI"
          copiedLabel="Copied CLI"
          iconOnly
          size="xs"
        />
      </div>
      <HighlightedCode
        code={command}
        lang="bash"
        maxHeightClassName="max-h-24"
      />
    </div>
  );
}

export function ReleaseMeta({
  date,
  badge,
}: {
  date: string;
  badge?: string;
}) {
  return (
    <div className="not-prose -mt-1 mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <time>{date}</time>
      {badge ? (
        <span className="inline-flex items-center rounded-full border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-foreground">
          {badge}
        </span>
      ) : null}
    </div>
  );
}
