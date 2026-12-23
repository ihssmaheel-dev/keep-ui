import * as React from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import {
  HomeBentoCatalog,
  HomeHeroShowcase,
} from "@/components/home-showcase";
import { ServerCodeBlock } from "@/components/server-code-block";
import { siteConfig } from "@/lib/site";
import { CopyButton } from "@/registry/components/copy-button";

const SOURCE_SNIPPET = `import { AnimatedDiff } from "@/components/animated-diff";

export function InvoiceSummary() {
  return (
    <AnimatedDiff
      title="INV-2026-0842"
      before={{ tier: "Pro", seats: 12, total: "$940.00" }}
      after={{ tier: "Team", seats: 18, total: "$1,426.00" }}
      showModeToggle
    />
  );
}`;

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="mx-auto w-full max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
        <div className="flex flex-col items-center text-center">
          <Link
            href="/docs/components/animated-diff"
            className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
              New
            </span>
            <span>
              Animated Diff — make every change visible
            </span>
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>

          <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl">
            {siteConfig.headline}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {siteConfig.tagline} {siteConfig.description}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/docs"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
            >
              Get started
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/docs/components"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border bg-card px-4 text-sm font-medium transition-colors duration-150 hover:bg-muted"
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              View components
            </Link>
          </div>
        </div>

        <HomeHeroShowcase />
      </section>

      <section
        className="border-t py-16 sm:py-20"
        aria-labelledby="catalog-heading"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mb-8 space-y-2">
            <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
              The catalog
            </p>
            <h2
              id="catalog-heading"
              className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Components for the moments where every edit matters.
            </h2>
          </div>

          <HomeBentoCatalog />
        </div>
      </section>

      <section
        className="border-t py-16 sm:py-20"
        aria-labelledby="source-heading"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mb-8 space-y-2">
            <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
              The source
            </p>
            <h2
              id="source-heading"
              className="max-w-md text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Copied into your project. Yours to customize.
            </h2>
          </div>

          <div className="grid items-start gap-8 lg:grid-cols-2">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold">Every state covered</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Loading, empty, disabled, and error states are styled and
                  recoverable. Keyboard focus and screen-reader announcements
                  work out of the box.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold">
                  Props in, callbacks out
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  No database, API key, or backend required. Pass snapshots or
                  pending edits through props and handle commits via callbacks.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold">Base UI primitives</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Built on <code className="font-mono text-xs">@base-ui/react</code>{" "}
                  and your shadcn CSS variables so installed components match
                  your theme automatically.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2.5">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                  <span className="size-2.5 rounded-full bg-foreground/15" />
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  components/invoice-row.tsx
                </span>
                <CopyButton
                  value={SOURCE_SNIPPET}
                  label="Copy"
                  copiedLabel="Copied"
                  size="xs"
                />
              </div>
              <React.Suspense
                fallback={
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-foreground">
                    <code>{SOURCE_SNIPPET}</code>
                  </pre>
                }
              >
                <ServerCodeBlock code={SOURCE_SNIPPET} lang="tsx" lineNumbers />
              </React.Suspense>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:px-6">
          <span>© 2026 {siteConfig.name}.</span>
          <span>MIT License · Built with Base UI</span>
        </div>
      </footer>
    </div>
  );
}
