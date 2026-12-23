import * as React from "react";
import { highlight } from "fumadocs-core/highlight";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { cn } from "@/lib/utils";

async function renderHighlightedCode(code: string, lang: string) {
  "use cache";
  return highlight(code, {
    lang,
    components: {
      pre: (props) => <Pre {...props} />,
    },
  });
}

export async function ServerCodeBlock({
  code,
  lang,
  lineNumbers = true,
  className,
}: {
  code: string;
  lang: string;
  lineNumbers?: boolean;
  className?: string;
}) {
  const rendered = await renderHighlightedCode(code, lang);

  return (
    <CodeBlock
      allowCopy={false}
      data-line-numbers={lineNumbers || undefined}
      className={cn("my-0 rounded-none border-0 bg-transparent", className)}
    >
      {rendered}
    </CodeBlock>
  );
}
