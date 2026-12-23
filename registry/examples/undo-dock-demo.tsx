"use client";

import * as React from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import type { PrimitiveBase } from "@/components/component-doc-provider";
import { Button } from "@/components/ui/button";
import {
  UndoDock as BaseUndoDock,
  type UndoDockAction,
} from "@/registry/components/undo-dock";
import { UndoDock as RadixUndoDock } from "@/registry/components/radix/undo-dock";
import { UndoDock as UISdkUndoDock } from "@/registry/components/ui-sdk/undo-dock";
import type { DemoScenario } from "@/registry/examples/copy-button-demo";

interface WorkspaceRecord {
  id: string;
  name: string;
  detail: string;
}

const INITIAL_RECORDS: WorkspaceRecord[] = [
  {
    id: "inv-842",
    name: "Invoice INV-2026-0842",
    detail: "Acme Corp · $1,426.00",
  },
  {
    id: "tok-stage",
    name: "Staging API token",
    detail: "tok_stage_88f1 · Last used 4m ago",
  },
  {
    id: "hook-billing",
    name: "Billing webhook endpoint",
    detail: "https://api.example.com/webhooks/keep-ui",
  },
];

export function UndoDockDemo({
  scenario = "default",
  primitive = "base",
}: {
  scenario?: DemoScenario;
  primitive?: PrimitiveBase;
}) {
  const [records, setRecords] =
    React.useState<WorkspaceRecord[]>(INITIAL_RECORDS);
  const [queued, setQueued] = React.useState<UndoDockAction<WorkspaceRecord>[]>(
    [
      {
        id: "demo-seed",
        title: "Archive draft INV-2026-0819",
        description: "Northwind · $640.00",
        status: "pending",
      },
    ],
  );
  const [lastResult, setLastResult] = React.useState<string>(
    "Archive any row below to queue a reversible countdown.",
  );

  const DockComponent =
    primitive === "radix"
      ? RadixUndoDock
      : primitive === "ui-sdk"
        ? UISdkUndoDock
        : BaseUndoDock;

  const displayItems: UndoDockAction<WorkspaceRecord>[] = queued.map(
    (item, idx) => {
      if (idx !== 0) return item;
      if (scenario === "loading") return { ...item, status: "committing" };
      if (scenario === "error") {
        return {
          ...item,
          status: "error",
          errorMessage:
            "Foreign key constraint prevented deletion. Retry or undo cleanly.",
        };
      }
      if (scenario === "success") return { ...item, status: "committed" };
      return item;
    },
  );

  function queueDelete(record: WorkspaceRecord) {
    setRecords((prev) => prev.filter((r) => r.id !== record.id));
    setQueued((prev) => [
      {
        id: record.id,
        title: `Delete ${record.name}`,
        description: record.detail,
        payload: record,
      },
      ...prev,
    ]);
  }

  function restoreSamples() {
    setRecords(INITIAL_RECORDS);
    setQueued([
      {
        id: "demo-seed",
        title: "Archive draft INV-2026-0819",
        description: "Northwind · $640.00",
      },
    ]);
    setLastResult("Reset sample workspace items.");
  }

  return (
    <div className="w-full max-w-xl space-y-4">
      <div className="overflow-hidden rounded-xl border bg-card/70">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-2.5">
          <div>
            <p className="text-xs font-medium text-foreground">
              Workspace records
            </p>
            <p className="text-[11px] text-muted-foreground">
              Deleting queues an action with hover-to-pause countdown.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={restoreSamples}
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            Reset rows
          </Button>
        </div>

        {records.length === 0 ? (
          <div className="px-4 py-5 text-center text-xs text-muted-foreground">
            All visible rows queued. Click Undo in the dock or Reset rows.
          </div>
        ) : (
          <div className="divide-y divide-border/70">
            {records.map((record) => (
              <div
                key={record.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-foreground">
                    {record.name}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {record.detail}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => queueDelete(record)}
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <DockComponent
        position="inline"
        title="Pending destructive actions"
        items={displayItems}
        durationMs={6000}
        hideWhenEmpty={false}
        onCommit={async (item) => {
          await new Promise((resolve) => setTimeout(resolve, 400));
          setQueued((prev) => prev.filter((q) => q.id !== item.id));
          setLastResult(`Committed "${item.title}".`);
        }}
        onUndo={(item) => {
          setQueued((prev) => prev.filter((q) => q.id !== item.id));
          if (item.payload) {
            setRecords((prev) => [item.payload as WorkspaceRecord, ...prev]);
          }
          setLastResult(`Cancelled "${item.title}".`);
        }}
      />

      <p className="text-xs text-muted-foreground">{lastResult}</p>
    </div>
  );
}
