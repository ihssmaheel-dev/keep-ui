import * as React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from "fumadocs-ui/layouts/docs/page";
import { ComponentDocProvider } from "@/components/component-doc-provider";
import { siteConfig } from "@/lib/site";
import { source } from "@/lib/source";
import { getMDXComponents } from "@/mdx-components";

function DocsPageFallback() {
  return (
    <div
      className="flex flex-1 flex-col gap-4 px-4 py-8 md:px-8 md:py-12"
      aria-busy="true"
      aria-label="Loading documentation"
    >
      <div className="h-9 w-56 rounded-lg bg-muted" />
      <div className="h-5 w-96 max-w-full rounded-md bg-muted/70" />
      <div className="mt-4 h-72 w-full rounded-xl border bg-card/60" />
    </div>
  );
}

async function DocsPageContent({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const resolved = await params;
  const page = source.getPage(resolved.slug);
  if (!page) notFound();

  const { body: MDX, toc } = await page.data.load();
  const slugPath = page.slugs.join("/");
  const markdownUrl = slugPath ? `/llms.mdx/${slugPath}` : "/llms.mdx";
  const hasPropsSection = toc.some(
    (item) => item.url === "#props" || item.url === "#api-reference",
  );
  const apiHref =
    toc.find((item) => item.url === "#api-reference")?.url ?? "#props";

  return (
    <DocsPage toc={toc}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <DocsTitle>{page.data.title}</DocsTitle>
        <div className="flex flex-wrap items-center gap-2">
          {hasPropsSection ? (
            <Link
              href={apiHref}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              API
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
          <div className="inline-flex items-center overflow-hidden rounded-lg border bg-card">
            <MarkdownCopyButton
              markdownUrl={markdownUrl}
              className="h-8 rounded-none border-0 bg-transparent px-2.5 text-xs font-medium"
            />
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <ViewOptionsPopover
              markdownUrl={markdownUrl}
              githubUrl={`${siteConfig.githubUrl}/blob/main/content/docs/${page.path}`}
              className="h-8 rounded-none border-0 bg-transparent px-2 text-xs"
            />
          </div>
        </div>
      </div>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <ComponentDocProvider>
          <MDX components={getMDXComponents()} />
        </ComponentDocProvider>
      </DocsBody>
    </DocsPage>
  );
}

export default function Page(props: {
  params: Promise<{ slug?: string[] }>;
}) {
  return (
    <React.Suspense fallback={<DocsPageFallback />}>
      <DocsPageContent params={props.params} />
    </React.Suspense>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
  };
}
