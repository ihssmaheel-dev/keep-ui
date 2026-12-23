"use client";

import * as React from "react";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { cn } from "@/lib/utils";

export interface HighlightedCodeProps {
  code: string;
  lang: "tsx" | "ts" | "bash" | "json" | "css" | string;
  lineNumbers?: boolean;
  compact?: boolean;
  className?: string;
  maxHeightClassName?: string;
}

export function HighlightedCode({
  code,
  lang,
  lineNumbers = false,
  compact = false,
  className,
  maxHeightClassName = "max-h-96",
}: HighlightedCodeProps) {
  return (
    <DynamicCodeBlock
      lang={lang}
      code={code}
      codeblock={{
        allowCopy: false,
        "data-line-numbers": lineNumbers || undefined,
        className: cn(
          "my-0 rounded-none border-0 bg-transparent text-[0.8125rem]",
          className,
        ),
        viewportProps: {
          className: cn(compact ? "py-1.5" : "py-3.5", maxHeightClassName),
        },
      }}
    />
  );
}
