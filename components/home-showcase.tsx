"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { HighlightedCode } from "@/components/highlighted-code";
import { Button } from "@/components/ui/button";
import { getInstallCommand, registryCatalog } from "@/lib/site";
import { AnimatedDiff } from "@/registry/components/animated-diff";
import { ChangeReviewBar } from "@/registry/components/change-review-bar";
import { CopyButton } from "@/registry/components/copy-button";
import { DraftRecovery } from "@/registry/components/draft-recovery";
import { HistoryScrubber } from "@/registry/components/history-scrubber";
import { PasteToForm } from "@/registry/components/paste-to-form";
import { RepeatMyEdit } from "@/registry/components/repeat-my-edit";
import { TaskIsland } from "@/registry/components/task-island";
import { UndoDock } from "@/registry/components/undo-dock";
import { WhatIfField } from "@/registry/components/what-if-field";
import { WhyDisabled } from "@/registry/components/why-disabled";

const HERO_REVISIONS = [
  {
    id: "v2",
    label: "v2 · Upgrade to Team",
    after: {
      tier: "Team Annual",
      seats: 18,
      billing: { terms: "Net 30", currency: "USD" },
      total: "$1,426.00",
      prioritySupport: true,
    },
  },
  {
    id: "v3",
    label: "v3 · Apply credit",
    after: {
      tier: "Team Annual",
      seats: 18,
      billing: { terms: "Net 30", currency: "USD" },
      total: "$1,212.10",
      creditCode: "SPRING15",
    },
  },
  {
    id: "v1",
    label: "v1 · Baseline",
    after: {
      tier: "Pro Monthly",
      seats: 12,
      billing: { terms: "Net 15", currency: "USD" },
      total: "$940.00",
    },
  },
] as const;

const HOME_DRAFT_SNAPSHOT = {
  savedAt: Date.UTC(2026, 11, 23, 12, 40, 0),
  data: { seats: 24, terms: "Net 30" },
};

const HERO_BASELINE = HERO_REVISIONS[2].after;

export function HomeHeroShowcase() {
  const [revisionId, setRevisionId] = React.useState<string>("v2");
  const active =
    HERO_REVISIONS.find((item) => item.id === revisionId) ?? HERO_REVISIONS[0];
  const installCommand = getInstallCommand("animated-diff");

  return (
    <div className="mx-auto mt-12 w-full max-w-4xl overflow-hidden rounded-xl border bg-card/80">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          registry/components/animated-diff.tsx
        </span>
        <Link
          href="/docs/components/animated-diff"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Open component
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Preview invoice revisions"
          >
            {HERO_REVISIONS.map((rev) => (
              <Button
                key={rev.id}
                type="button"
                size="xs"
                variant={revisionId === rev.id ? "default" : "outline"}
                onClick={() => setRevisionId(rev.id)}
              >
                {rev.label}
              </Button>
            ))}
          </div>
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-1">
            <div className="hidden min-w-0 md:block">
              <HighlightedCode
                code={installCommand}
                lang="bash"
                compact
                className="text-xs"
                maxHeightClassName="max-h-10"
              />
            </div>
            <CopyButton
              value={installCommand}
              label="Copy CLI"
              copiedLabel="Copied CLI"
              size="xs"
            />
          </div>
        </div>

        <AnimatedDiff
          title="Invoice INV-2026-0842"
          before={HERO_BASELINE}
          after={active.after}
          defaultMode="inline"
          showModeToggle
        />
      </div>
    </div>
  );
}

export function HomeBentoCatalog() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {registryCatalog.map((item, idx) => (
        <article
          key={item.slug}
          className={
            idx === registryCatalog.length - 1 &&
            registryCatalog.length % 2 === 1
              ? "flex flex-col justify-between rounded-xl border bg-card p-5 text-card-foreground md:col-span-2"
              : "flex flex-col justify-between rounded-xl border bg-card p-5 text-card-foreground"
          }
        >
          <div>
            <div className="flex items-center justify-between gap-2 border-b pb-3">
              <span className="font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {item.group}
              </span>
              <Link
                href={item.docsPath}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <span>
                  Docs<span className="sr-only"> for {item.name}</span>
                </span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <h3 className="mt-4 text-base font-semibold">
              <Link
                href={item.docsPath}
                className="underline-offset-4 hover:underline"
              >
                {item.name}
              </Link>
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {item.description}
            </p>
          </div>

          {item.slug === "animated-diff" ? (
            <div className="mt-5">
              <AnimatedDiff
                before="Payment terms: Net 15"
                after="Payment terms: Net 30"
              />
            </div>
          ) : item.slug === "change-review-bar" ? (
            <div className="mt-5">
              <ChangeReviewBar
                position="inline"
                before={{ seats: 12, terms: "Net 15" }}
                after={{ seats: 18, terms: "Net 30" }}
              />
            </div>
          ) : item.slug === "history-scrubber" ? (
            <div className="mt-5">
              <HistoryScrubber
                showDiff={false}
                revisions={[
                  {
                    id: "v1",
                    label: "v1",
                    summary: "Initial Pro invoice",
                    snapshot: { seats: 12 },
                  },
                  {
                    id: "v2",
                    label: "v2",
                    summary: "Upgraded to 18 Team seats",
                    snapshot: { seats: 18 },
                  },
                  {
                    id: "v3",
                    label: "v3",
                    summary: "Switched billing to Net 30",
                    snapshot: { seats: 18, terms: "Net 30" },
                  },
                ]}
              />
            </div>
          ) : item.slug === "undo-dock" ? (
            <div className="mt-5">
              <UndoDock
                position="inline"
                title="Pending destructive actions"
                items={[
                  {
                    id: "home-inv",
                    title: "Archive draft INV-2026-0819",
                    description: "Northwind · $640.00",
                    status: "pending",
                  },
                ]}
                onCommit={() => {}}
                onUndo={() => {}}
              />
            </div>
          ) : item.slug === "draft-recovery" ? (
            <div className="mt-5">
              <DraftRecovery
                storageKey="keep-ui:home-preview"
                baseline={{ seats: 12, terms: "Net 15" }}
                values={{ seats: 12, terms: "Net 15" }}
                draft={HOME_DRAFT_SNAPSHOT}
                showPreview={false}
                onRestore={() => {}}
                onDiscard={() => {}}
              />
            </div>
          ) : item.slug === "why-disabled" ? (
            <div className="mt-5">
              <WhyDisabled
                label="Publish invoice"
                mode="inline"
                blockers={[
                  {
                    id: "tax",
                    label: "Add company VAT / Tax ID",
                    fieldLabel: "Tax ID",
                    satisfied: false,
                  },
                ]}
                onAction={() => {}}
              />
            </div>
          ) : item.slug === "what-if-field" ? (
            <div className="mt-5">
              <WhatIfField
                label="Licensed seats"
                committedValue={18}
                defaultPreviewValue={25}
                min={5}
                max={60}
                unit="seats"
                showSlider={false}
                impacts={(preview, current) => [
                  {
                    id: "monthly",
                    label: "Monthly total",
                    before: current * 29,
                    after: preview * 29,
                    format: "currency",
                  },
                ]}
                onApply={() => {}}
              />
            </div>
          ) : item.slug === "task-island" ? (
            <div className="mt-5">
              <TaskIsland
                position="inline"
                title="Background jobs"
                defaultExpanded
                tasks={[
                  {
                    id: "home-export",
                    title: "Export Q4 ledger CSV",
                    detail: "70% complete",
                    status: "running",
                    progress: 70,
                    cancellable: true,
                  },
                ]}
                onCancel={() => {}}
              />
            </div>
          ) : item.slug === "repeat-my-edit" ? (
            <div className="mt-5">
              <RepeatMyEdit
                sourceEdit={{
                  field: "terms",
                  fieldLabel: "Terms",
                  before: "Net 15",
                  after: "Net 30",
                }}
                candidates={[
                  {
                    id: "home-r1",
                    label: "INV-2026-0843 · Northwind",
                    currentValue: "Net 15",
                  },
                ]}
                onApply={() => {}}
              />
            </div>
          ) : item.slug === "paste-to-form" ? (
            <div className="mt-5">
              <PasteToForm
                showPasteInput={false}
                fields={[
                  { name: "company", label: "Company" },
                  { name: "billingEmail", label: "Billing email", kind: "email" },
                  { name: "backupEmail", label: "Backup email", kind: "email" },
                ]}
                defaultPastedText={
                  "Company: Northwind\nap@northwind.example"
                }
                onApply={() => {}}
              />
            </div>
          ) : (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border bg-background px-3.5 py-2.5">
              <span className="truncate font-mono text-xs text-muted-foreground">
                INV-2026-0842
              </span>
              <CopyButton
                value="INV-2026-0842"
                label="Copy ID"
                copiedLabel="Copied ID"
                size="xs"
              />
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
